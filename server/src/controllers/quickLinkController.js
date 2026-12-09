const prisma = require('../prisma');
const { LIMITS, parsePositiveId, parsePaginationQuery } = require('../utils/validators');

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

function canManageQuickLink(entry, user) {
  if (!entry || !user) return false;
  if (entry.userId === user.id) return true;
  // Legacy rows created before userId isolation are manageable by admin only
  if (entry.userId == null && user.role === 'admin') return true;
  return false;
}

async function getQuickLinks(req, res, next) {
  try {
    const isAdmin = req.user.role === 'admin';
    const whereClause = isAdmin
      ? { OR: [{ userId: req.user.id }, { userId: null }] }
      : { userId: req.user.id };

    const pagination = parsePaginationQuery(req.query);
    if (pagination) {
      const [items, total] = await Promise.all([
        prisma.quickLink.findMany({
          where: whereClause,
          orderBy: { createdAt: 'desc' },
          take: pagination.limit,
          skip: pagination.offset,
        }),
        prisma.quickLink.count({ where: whereClause }),
      ]);
      return res.json({
        items,
        total,
        limit: pagination.limit,
        offset: pagination.offset,
        hasMore: pagination.offset + items.length < total,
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
    const { content } = req.body || {};
    const validated = validateContent(content);
    if (validated.error) {
      return res.status(400).json({ error: validated.error });
    }

    const created = await prisma.quickLink.create({
      data: {
        content: validated.value,
        userId: req.user.id,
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

    const { content } = req.body || {};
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

    const updated = await prisma.quickLink.update({
      where: { id },
      data: { content: validated.value },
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
  getQuickLinks,
  createQuickLink,
  updateQuickLink,
  deleteQuickLink,
};
