const prisma = require('../prisma');
const { LIMITS, parsePositiveId, parsePaginationQuery, toBoolean } = require('../utils/validators');
const {
  getUserGroupIds,
  getGroupAccess,
  resolveVisibilityInput,
  canManageGroupScopedRecord,
  attachGroupInfo,
  buildGroupScopedFilter,
} = require('../services/groupAccess');

function validateContent(content) {
  if (typeof content !== 'string') {
    return { error: 'Isi catatan atau tautan wajib diisi' };
  }
  const trimmed = content.trim();
  if (!trimmed.length) {
    return { error: 'Isi catatan atau tautan wajib diisi' };
  }
  if (trimmed.length > LIMITS.QUICKLINK_MAX) {
    return { error: `Isi catatan maksimal ${LIMITS.QUICKLINK_MAX} karakter` };
  }
  return { value: trimmed };
}

function buildQuickLinkVisibilityWhere(authUser, userGroupIds = []) {
  if (!authUser) return { isPrivate: false, groupId: null };
  if (authUser.role === 'admin') {
    const orClauses = [{ isPrivate: false, groupId: null }, { userId: authUser.id }, { userId: null }, { groupId: { not: null } }];
    return { OR: orClauses };
  }
  const orClauses = [{ isPrivate: false, groupId: null }, { isPrivate: true, groupId: null, userId: authUser.id }];
  if (Array.isArray(userGroupIds) && userGroupIds.length > 0) {
    orClauses.push({ groupId: { in: userGroupIds } });
  }
  return { OR: orClauses };
}

function buildQuickLinkPrivateOnlyWhere(authUser) {
  if (!authUser) return null;
  if (authUser.role === 'admin') {
    return { isPrivate: true, groupId: null, OR: [{ userId: authUser.id }, { userId: null }] };
  }
  return { isPrivate: true, groupId: null, userId: authUser.id };
}

function canManageQuickLink(entry, user, groupAccess = null) {
  return canManageGroupScopedRecord({
    record: entry,
    ownerId: entry?.userId ?? null,
    authUser: user,
    groupAccess,
    allowAdminPublic: true,
  });
}

function canChangeQuickLinkPrivacy(entry, user) {
  if (!entry || !user) return false;
  if (entry.userId != null && entry.userId === user.id) return true;
  if (entry.userId == null && user.role === 'admin') return true;
  return false;
}

async function getQuickLinks(req, res, next) {
  try {
    const authUser = req.user;
    const isAdmin = Boolean(authUser && authUser.role === 'admin');
    const userGroupIds = await getUserGroupIds(authUser);

    const groupFilter = buildGroupScopedFilter(req.query?.groupId, userGroupIds, isAdmin);
    if (groupFilter.invalid) return res.status(400).json({ error: 'ID grup tidak valid' });
    if (groupFilter.forbidden) return res.status(403).json({ error: 'Anda bukan anggota grup tersebut' });

    const whereClause = groupFilter.filterGroupId
      ? { groupId: groupFilter.filterGroupId }
      : buildQuickLinkVisibilityWhere(authUser, userGroupIds);

    const pagination = parsePaginationQuery(req.query);
    if (pagination) {
      const privateOnlyWhere = buildQuickLinkPrivateOnlyWhere(authUser);
      const [rows, total, firstPrivate] = await Promise.all([
        prisma.quickLink.findMany({
          where: whereClause,
          orderBy: { createdAt: 'desc' },
          take: pagination.limit,
          skip: pagination.offset,
        }),
        prisma.quickLink.count({ where: whereClause }),
        privateOnlyWhere
          ? prisma.quickLink.findFirst({ where: privateOnlyWhere, select: { id: true } })
          : Promise.resolve(null),
      ]);
      const items = await attachGroupInfo(rows, authUser);
      return res.json({
        items,
        total,
        limit: pagination.limit,
        offset: pagination.offset,
        hasMore: pagination.offset + items.length < total,
        hasAnyPrivate: Boolean(firstPrivate),
      });
    }

    const rows = await prisma.quickLink.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
    });
    const items = await attachGroupInfo(rows, authUser);
    return res.json(items);
  } catch (error) {
    next(error);
  }
}

async function createQuickLink(req, res, next) {
  try {
    const { content, isPrivate, groupId } = req.body || {};
    const validated = validateContent(content);
    if (validated.error) {
      return res.status(400).json({ error: validated.error });
    }

    const authUser = req.user;
    const vis = await resolveVisibilityInput({ isPrivate, groupId, authUser });
    if (vis.error) {
      return res.status(vis.status || 400).json({ error: vis.error });
    }

    const created = await prisma.quickLink.create({
      data: {
        content: validated.value,
        userId: authUser ? authUser.id : null,
        isPrivate: vis.isPrivate,
        groupId: vis.groupId,
      },
    });

    const [enriched] = await attachGroupInfo([created], authUser);
    return res.status(201).json(enriched);
  } catch (error) {
    next(error);
  }
}

async function updateQuickLink(req, res, next) {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      return res.status(400).json({ error: 'ID tidak valid' });
    }

    const { content, isPrivate, groupId } = req.body || {};
    const validated = validateContent(content);
    if (validated.error) {
      return res.status(400).json({ error: validated.error });
    }

    const existing = await prisma.quickLink.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ error: 'Catatan tidak ditemukan' });
    }

    const existingGroupAccess = existing.groupId ? await getGroupAccess(existing.groupId, req.user) : null;
    if (!canManageQuickLink(existing, req.user, existingGroupAccess)) {
      return res.status(403).json({ error: 'Akses ditolak: Anda tidak dapat mengubah catatan ini' });
    }

    let nextIsPrivate = existing.isPrivate;
    let nextGroupId = existing.groupId;

    if (isPrivate !== undefined || groupId !== undefined) {
      const requestedPrivate = isPrivate !== undefined ? toBoolean(isPrivate) : existing.isPrivate;
      const requestedGroupId = groupId !== undefined ? groupId : existing.groupId;
      const isPrivacyChanging = requestedPrivate !== existing.isPrivate || (requestedGroupId || null) !== (existing.groupId || null);

      if (isPrivacyChanging && !canChangeQuickLinkPrivacy(existing, req.user) && !(existingGroupAccess && existingGroupAccess.isOwner)) {
        return res.status(403).json({
          error: 'Hanya pemilik catatan atau pemilik grup yang dapat mengubah visibilitas catatan ini',
        });
      }

      const vis = await resolveVisibilityInput({
        isPrivate: requestedPrivate,
        groupId: requestedGroupId,
        authUser: req.user,
        existingGroupId: existing.groupId,
      });
      if (vis.error) {
        return res.status(vis.status || 400).json({ error: vis.error });
      }
      nextIsPrivate = vis.isPrivate;
      nextGroupId = vis.groupId;
    }

    const updated = await prisma.quickLink.update({
      where: { id },
      data: { content: validated.value, isPrivate: nextIsPrivate, groupId: nextGroupId },
    });

    const [enriched] = await attachGroupInfo([updated], req.user);
    return res.json(enriched);
  } catch (error) {
    next(error);
  }
}

async function deleteQuickLink(req, res, next) {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      return res.status(400).json({ error: 'ID tidak valid' });
    }

    const existing = await prisma.quickLink.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ error: 'Catatan tidak ditemukan' });
    }

    const existingGroupAccess = existing.groupId ? await getGroupAccess(existing.groupId, req.user) : null;
    if (!canManageQuickLink(existing, req.user, existingGroupAccess)) {
      return res.status(403).json({ error: 'Akses ditolak: Anda tidak dapat menghapus catatan ini' });
    }

    await prisma.quickLink.delete({ where: { id } });
    return res.json({ success: true, id });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  buildQuickLinkVisibilityWhere,
  buildQuickLinkPrivateOnlyWhere,
  canManageQuickLink,
  canChangeQuickLinkPrivacy,
  getQuickLinks,
  createQuickLink,
  updateQuickLink,
  deleteQuickLink,
};
