const prisma = require('../prisma');
const { LIMITS, parsePositiveId, parsePaginationQuery, toBoolean } = require('../utils/validators');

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

function buildQuickLinkVisibilityWhere(authUser) {
  if (!authUser) return { isPrivate: false };
  if (authUser.role === 'admin') {
    return {
      OR: [{ isPrivate: false }, { userId: authUser.id }, { userId: null }],
    };
  }
  return {
    OR: [{ isPrivate: false }, { isPrivate: true, userId: authUser.id }],
  };
}

function buildQuickLinkPrivateOnlyWhere(authUser) {
  if (!authUser) return null;
  if (authUser.role === 'admin') {
    return { isPrivate: true, OR: [{ userId: authUser.id }, { userId: null }] };
  }
  return { isPrivate: true, userId: authUser.id };
}

function canManageQuickLink(entry, user) {
  if (!entry || !user) return false;
  if (entry.userId != null && entry.userId === user.id) return true;
  // Admin can moderate public notes (guest or user) and legacy userId=null rows, without touching other users' private notes
  if (user.role === 'admin' && (!entry.isPrivate || entry.userId == null)) return true;
  return false;
}

function canChangeQuickLinkPrivacy(entry, user) {
  if (!entry || !user) return false;
  if (entry.userId != null && entry.userId === user.id) return true;
  if (entry.userId == null && user.role === 'admin') return true;
  return false;
}

async function getQuickLinks(req, res, next) {
  try {
    const whereClause = buildQuickLinkVisibilityWhere(req.user);

    const pagination = parsePaginationQuery(req.query);
    if (pagination) {
      const privateOnlyWhere = buildQuickLinkPrivateOnlyWhere(req.user);
      const [items, total, firstPrivate] = await Promise.all([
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
      return res.json({
        items,
        total,
        limit: pagination.limit,
        offset: pagination.offset,
        hasMore: pagination.offset + items.length < total,
        hasAnyPrivate: Boolean(firstPrivate),
      });
    }

    const items = await prisma.quickLink.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
    });
    return res.json(items);
  } catch (error) {
    next(error);
  }
}

async function createQuickLink(req, res, next) {
  try {
    const { content, isPrivate } = req.body || {};
    const validated = validateContent(content);
    if (validated.error) {
      return res.status(400).json({ error: validated.error });
    }

    const authUser = req.user;
    const requestedPrivate = toBoolean(isPrivate);
    if (requestedPrivate && !authUser) {
      return res.status(401).json({
        error: 'Masuk ke akun terlebih dahulu untuk menyimpan catatan privat',
      });
    }

    const created = await prisma.quickLink.create({
      data: {
        content: validated.value,
        userId: authUser ? authUser.id : null,
        isPrivate: authUser ? requestedPrivate : false,
      },
    });

    return res.status(201).json(created);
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

    const { content, isPrivate } = req.body || {};
    const validated = validateContent(content);
    if (validated.error) {
      return res.status(400).json({ error: validated.error });
    }

    const existing = await prisma.quickLink.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ error: 'Catatan tidak ditemukan' });
    }

    if (!canManageQuickLink(existing, req.user)) {
      return res.status(403).json({ error: 'Akses ditolak: Anda tidak dapat mengubah catatan ini' });
    }

    const nextIsPrivate = isPrivate !== undefined ? toBoolean(isPrivate) : existing.isPrivate;
    if (nextIsPrivate !== existing.isPrivate && !canChangeQuickLinkPrivacy(existing, req.user)) {
      return res.status(403).json({
        error: 'Hanya pemilik catatan yang dapat mengubah status privasi catatan ini',
      });
    }

    const updated = await prisma.quickLink.update({
      where: { id },
      data: { content: validated.value, isPrivate: nextIsPrivate },
    });

    return res.json(updated);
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

    if (!canManageQuickLink(existing, req.user)) {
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
