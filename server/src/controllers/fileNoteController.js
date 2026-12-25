const fs = require('node:fs');
const prisma = require('../prisma');
const { LIMITS, parsePositiveId, parsePaginationQuery } = require('../utils/validators');
const {
  isPreviewableMime,
  sanitizeOriginalName,
  buildContentDisposition,
  resolveSafePath,
  safeUnlink,
} = require('../config/fileStorage');
const {
  getUserGroupIds,
  getGroupAccess,
  resolveVisibilityInput,
  canViewGroupScopedRecord,
  canManageGroupScopedRecord,
  attachGroupInfo,
  buildGroupScopedFilter,
} = require('../services/groupAccess');

function buildFileVisibilityWhere(authUser, userGroupIds = []) {
  if (!authUser) return { isPrivate: false, groupId: null };
  if (authUser.role === 'admin') return {};

  const clauses = [{ isPrivate: false, groupId: null }, { isPrivate: true, ownerId: authUser.id }];
  if (userGroupIds.length > 0) {
    clauses.push({ groupId: { in: userGroupIds } });
  }
  return { OR: clauses };
}

async function listFiles(req, res, next) {
  try {
    const authUser = req.user;
    const isAdmin = Boolean(authUser && authUser.role === 'admin');
    const userGroupIds = await getUserGroupIds(authUser);

    const groupFilter = buildGroupScopedFilter(req.query?.groupId, userGroupIds, isAdmin);
    if (groupFilter.invalid) return res.status(400).json({ error: 'ID grup tidak valid' });
    if (groupFilter.forbidden) return res.status(403).json({ error: 'Anda bukan anggota grup tersebut' });

    let whereClause = buildFileVisibilityWhere(authUser, userGroupIds);
    const visibility = typeof req.query?.visibility === 'string' ? req.query.visibility.toLowerCase() : 'all';

    if (groupFilter.filterGroupId) {
      whereClause = { groupId: groupFilter.filterGroupId };
    } else if (visibility === 'public') {
      whereClause = { isPrivate: false, groupId: null };
    } else if (visibility === 'private') {
      if (!authUser) return res.json({ items: [], total: 0, limit: 50, offset: 0, hasMore: false, hasAnyPrivate: false });
      whereClause = isAdmin ? { isPrivate: true, groupId: null } : { isPrivate: true, ownerId: authUser.id, groupId: null };
    } else if (visibility === 'group') {
      if (!authUser) return res.json({ items: [], total: 0, limit: 50, offset: 0, hasMore: false, hasAnyPrivate: false });
      whereClause = isAdmin
        ? { groupId: { not: null } }
        : userGroupIds.length > 0
          ? { groupId: { in: userGroupIds } }
          : { id: -1 };
    }

    const q = typeof req.query?.q === 'string' ? req.query.q.trim() : '';
    if (q) {
      whereClause = {
        AND: [
          whereClause,
          {
            OR: [
              { title: { contains: q, mode: 'insensitive' } },
              { originalName: { contains: q, mode: 'insensitive' } },
            ],
          },
        ],
      };
    }

    const pagination = parsePaginationQuery(req.query) || { limit: 50, offset: 0 };
    const privateWhere = authUser
      ? isAdmin
        ? { isPrivate: true, groupId: null }
        : { isPrivate: true, ownerId: authUser.id, groupId: null }
      : null;

    const [rows, total, firstPrivate] = await Promise.all([
      prisma.fileNote.findMany({
        where: whereClause,
        orderBy: { createdAt: 'desc' },
        take: pagination.limit,
        skip: pagination.offset,
      }),
      prisma.fileNote.count({ where: whereClause }),
      privateWhere ? prisma.fileNote.findFirst({ where: privateWhere, select: { id: true } }) : Promise.resolve(null),
    ]);

    const enriched = await attachGroupInfo(rows, authUser);
    const items = enriched.map(({ storedName: _omit, ...rest }) => ({
      ...rest,
      canPreview: isPreviewableMime(rest.mimeType),
      canManage: canManageGroupScopedRecord({
        record: rest,
        ownerId: rest.ownerId,
        authUser,
        groupAccess: rest.group,
      }),
    }));

    return res.json({
      items,
      total,
      limit: pagination.limit,
      offset: pagination.offset,
      hasMore: pagination.offset + items.length < total,
      hasAnyPrivate: Boolean(firstPrivate),
    });
  } catch (error) {
    next(error);
  }
}

async function uploadFile(req, res, next) {
  const uploaded = req.file;
  try {
    if (!uploaded) {
      return res.status(400).json({ error: 'Pilih file yang akan diunggah' });
    }

    const authUser = req.user;
    const rawTitle = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const cleanOriginalName = sanitizeOriginalName(uploaded.originalname);
    const finalTitle = (rawTitle || cleanOriginalName).slice(0, LIMITS.TITLE_MAX);

    const vis = await resolveVisibilityInput({
      isPrivate: req.body?.isPrivate,
      groupId: req.body?.groupId,
      authUser,
    });
    if (vis.error) {
      safeUnlink(uploaded.filename);
      return res.status(vis.status || 400).json({ error: vis.error });
    }

    const created = await prisma.fileNote.create({
      data: {
        title: finalTitle,
        originalName: cleanOriginalName,
        storedName: uploaded.filename,
        mimeType: String(uploaded.mimetype || 'application/octet-stream').slice(0, 120),
        sizeBytes: Number(uploaded.size) || 0,
        ownerId: authUser.id,
        creator: String(authUser.name || authUser.username || 'Pengguna').slice(0, LIMITS.CREATOR_MAX),
        isPrivate: vis.isPrivate,
        groupId: vis.groupId,
      },
    });

    const [enriched] = await attachGroupInfo([created], authUser);
    const { storedName: _omit, ...safeRecord } = enriched;
    return res.status(201).json({
      ...safeRecord,
      canPreview: isPreviewableMime(safeRecord.mimeType),
      canManage: true,
    });
  } catch (error) {
    if (uploaded?.filename) safeUnlink(uploaded.filename);
    next(error);
  }
}

async function downloadFile(req, res, next) {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) return res.status(400).json({ error: 'ID file tidak valid' });

    const fileNote = await prisma.fileNote.findUnique({ where: { id } });
    if (!fileNote) return res.status(404).json({ error: 'File tidak ditemukan' });

    const groupAccess = fileNote.groupId ? await getGroupAccess(fileNote.groupId, req.user) : null;
    const canView = canViewGroupScopedRecord({
      record: fileNote,
      ownerId: fileNote.ownerId,
      authUser: req.user,
      groupAccess,
    });

    if (!canView) {
      return res.status(403).json({ error: 'Akses ditolak ke file ini' });
    }

    const diskPath = resolveSafePath(fileNote.storedName);
    if (!diskPath || !fs.existsSync(diskPath)) {
      return res.status(404).json({ error: 'Berkas fisik tidak ditemukan di server' });
    }

    const wantsPreview = String(req.query?.preview || '') === '1';
    const allowInline = wantsPreview && isPreviewableMime(fileNote.mimeType);

    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Type', allowInline ? fileNote.mimeType : 'application/octet-stream');
    res.setHeader('Content-Disposition', buildContentDisposition(fileNote.originalName, { inline: allowInline }));
    if (fileNote.isPrivate || fileNote.groupId) {
      res.setHeader('Cache-Control', 'private, no-store');
    } else {
      res.setHeader('Cache-Control', 'public, max-age=300');
    }

    return fs.createReadStream(diskPath).pipe(res);
  } catch (error) {
    next(error);
  }
}

async function updateFile(req, res, next) {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) return res.status(400).json({ error: 'ID file tidak valid' });

    const existing = await prisma.fileNote.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ error: 'File tidak ditemukan' });

    const currentGroupAccess = existing.groupId ? await getGroupAccess(existing.groupId, req.user) : null;
    if (
      !canManageGroupScopedRecord({
        record: existing,
        ownerId: existing.ownerId,
        authUser: req.user,
        groupAccess: currentGroupAccess,
      })
    ) {
      return res.status(403).json({ error: 'Akses ditolak: Anda tidak dapat mengubah file ini' });
    }

    const { title, isPrivate, groupId } = req.body || {};
    let finalTitle = existing.title;
    if (title !== undefined) {
      const cleaned = typeof title === 'string' ? title.trim() : '';
      if (!cleaned) return res.status(400).json({ error: 'Judul file wajib diisi' });
      finalTitle = cleaned.slice(0, LIMITS.TITLE_MAX);
    }

    let finalIsPrivate = existing.isPrivate;
    let finalGroupId = existing.groupId;

    if (isPrivate !== undefined || groupId !== undefined) {
      const vis = await resolveVisibilityInput({
        isPrivate: isPrivate !== undefined ? isPrivate : existing.isPrivate,
        groupId: groupId !== undefined ? groupId : existing.groupId,
        authUser: req.user,
        existingGroupId: existing.groupId,
      });
      if (vis.error) return res.status(vis.status || 400).json({ error: vis.error });
      finalIsPrivate = vis.isPrivate;
      finalGroupId = vis.groupId;
    }

    const updated = await prisma.fileNote.update({
      where: { id },
      data: {
        title: finalTitle,
        isPrivate: finalIsPrivate,
        groupId: finalGroupId,
      },
    });

    const [enriched] = await attachGroupInfo([updated], req.user);
    const { storedName: _omit, ...safeRecord } = enriched;
    return res.json({
      ...safeRecord,
      canPreview: isPreviewableMime(safeRecord.mimeType),
      canManage: true,
    });
  } catch (error) {
    next(error);
  }
}

async function deleteFile(req, res, next) {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) return res.status(400).json({ error: 'ID file tidak valid' });

    const existing = await prisma.fileNote.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ error: 'File tidak ditemukan' });

    const groupAccess = existing.groupId ? await getGroupAccess(existing.groupId, req.user) : null;
    if (
      !canManageGroupScopedRecord({
        record: existing,
        ownerId: existing.ownerId,
        authUser: req.user,
        groupAccess,
      })
    ) {
      return res.status(403).json({ error: 'Akses ditolak: Anda tidak dapat menghapus file ini' });
    }

    await prisma.fileNote.delete({ where: { id } });
    safeUnlink(existing.storedName);
    return res.json({ success: true, id });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  buildFileVisibilityWhere,
  listFiles,
  uploadFile,
  downloadFile,
  updateFile,
  deleteFile,
};
