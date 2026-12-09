const prisma = require('../prisma');
const {
  LIMITS,
  parsePositiveId,
  toBoolean,
  normalizeAndValidateUrl,
  parsePaginationQuery,
} = require('../utils/validators');

function isItemOwner(item, authUser) {
  if (!authUser || !item) return false;
  // Primary: stable numeric ownerId check (immune to display name changes)
  if (item.ownerId != null && authUser.id != null) {
    return item.ownerId === authUser.id;
  }
  // Fallback for legacy rows without ownerId
  if (typeof item.creator !== 'string') return false;
  const normalizedCreator = item.creator.trim().toLowerCase();
  if (!normalizedCreator) return false;

  const username = typeof authUser.username === 'string' ? authUser.username.trim().toLowerCase() : '';
  const name = typeof authUser.name === 'string' ? authUser.name.trim().toLowerCase() : '';

  return (Boolean(username) && normalizedCreator === username) || (Boolean(name) && normalizedCreator === name);
}

function isItemSharedWith(item, authUser) {
  if (!authUser || !item || typeof item.sharedWith !== 'string') return false;
  const normalizedShared = item.sharedWith.trim().toLowerCase();
  const username = typeof authUser.username === 'string' ? authUser.username.trim().toLowerCase() : '';
  return Boolean(normalizedShared) && Boolean(username) && normalizedShared === username;
}

function buildVisibilityWhere(authUser) {
  if (!authUser) return { isPrivate: false };
  if (authUser.role === 'admin') return {};

  const cleanUsername = typeof authUser.username === 'string' ? authUser.username.trim() : '';
  const cleanName = typeof authUser.name === 'string' ? authUser.name.trim() : '';
  const privateConditions = [];

  if (authUser.id != null) {
    privateConditions.push({ ownerId: authUser.id });
  }
  if (cleanUsername) {
    privateConditions.push({ creator: { equals: cleanUsername, mode: 'insensitive' } });
    privateConditions.push({ sharedWith: { equals: cleanUsername, mode: 'insensitive' } });
  }
  if (cleanName && cleanName.toLowerCase() !== cleanUsername.toLowerCase()) {
    privateConditions.push({ creator: { equals: cleanName, mode: 'insensitive' } });
  }

  return privateConditions.length > 0
    ? {
        OR: [{ isPrivate: false }, { isPrivate: true, OR: privateConditions }],
      }
    : { isPrivate: false };
}

async function getItems(req, res, next) {
  try {
    const whereClause = buildVisibilityWhere(req.user);
    const pagination = parsePaginationQuery(req.query);

    if (pagination) {
      const [items, total] = await Promise.all([
        prisma.item.findMany({
          where: whereClause,
          orderBy: { createdAt: 'desc' },
          take: pagination.limit,
          skip: pagination.offset,
        }),
        prisma.item.count({ where: whereClause }),
      ]);
      return res.json({
        items,
        total,
        limit: pagination.limit,
        offset: pagination.offset,
        hasMore: pagination.offset + items.length < total,
      });
    }

    const items = await prisma.item.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
    });
    return res.json(items);
  } catch (error) {
    next(error);
  }
}

async function getItemById(req, res, next) {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      return res.status(400).json({ error: 'ID tidak valid' });
    }

    const item = await prisma.item.findUnique({ where: { id } });
    if (!item) {
      return res.status(404).json({ error: 'Tautan tidak ditemukan' });
    }

    if (item.isPrivate) {
      const authUser = req.user;
      if (!authUser) {
        return res.status(403).json({ error: 'Tautan ini bersifat privat' });
      }
      const isAdmin = authUser.role === 'admin';
      const isOwnerOrShared = isItemOwner(item, authUser) || isItemSharedWith(item, authUser);

      if (!isAdmin && !isOwnerOrShared) {
        return res.status(403).json({ error: 'Akses ditolak ke tautan privat ini' });
      }
    }

    return res.json(item);
  } catch (error) {
    next(error);
  }
}

async function createItem(req, res, next) {
  try {
    const { title, url, creator, sourceEmail, isPrivate, sharedWith } = req.body || {};

    if (!title || typeof title !== 'string' || !title.trim()) {
      return res.status(400).json({ error: 'Judul tautan wajib diisi' });
    }
    const cleanTitle = title.trim();
    if (cleanTitle.length > LIMITS.TITLE_MAX) {
      return res.status(400).json({ error: `Judul tautan maksimal ${LIMITS.TITLE_MAX} karakter` });
    }

    const urlCheck = normalizeAndValidateUrl(url);
    if (!urlCheck.valid) {
      return res.status(400).json({ error: urlCheck.error });
    }

    const authUser = req.user;
    const requestedPrivate = toBoolean(isPrivate);

    if (requestedPrivate && !authUser) {
      return res.status(401).json({
        error: 'Masuk ke akun terlebih dahulu untuk menyimpan tautan privat',
      });
    }

    let finalCreator = 'Anonim';
    let finalOwnerId = null;

    if (authUser) {
      const dbUser = await prisma.user.findUnique({ where: { id: authUser.id } });
      finalCreator =
        (dbUser && (dbUser.name || dbUser.username)) ||
        authUser.name ||
        authUser.username ||
        'Pengguna';
      finalOwnerId = dbUser ? dbUser.id : authUser.id;
    } else {
      if (
        !creator ||
        typeof creator !== 'string' ||
        !creator.trim() ||
        creator.trim().toLowerCase() === 'anonim'
      ) {
        return res.status(400).json({ error: 'Nama pembuat wajib diisi karena Anda belum login' });
      }
      finalCreator = creator.trim().slice(0, LIMITS.CREATOR_MAX);
    }

    const finalIsPrivate = authUser ? requestedPrivate : false;
    const finalSharedWith =
      finalIsPrivate && sharedWith && typeof sharedWith === 'string' && sharedWith.trim()
        ? sharedWith.trim().toLowerCase().slice(0, LIMITS.SHARED_WITH_MAX)
        : null;

    const finalSourceEmail =
      sourceEmail && typeof sourceEmail === 'string' && sourceEmail.trim()
        ? sourceEmail.trim().slice(0, LIMITS.EMAIL_MAX)
        : null;

    const item = await prisma.item.create({
      data: {
        title: cleanTitle,
        url: urlCheck.value,
        creator: finalCreator,
        ownerId: finalOwnerId,
        sourceEmail: finalSourceEmail,
        isPrivate: finalIsPrivate,
        sharedWith: finalSharedWith,
      },
    });

    return res.status(201).json(item);
  } catch (error) {
    next(error);
  }
}

async function updateItem(req, res, next) {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      return res.status(400).json({ error: 'ID tidak valid' });
    }

    const existingItem = await prisma.item.findUnique({ where: { id } });
    if (!existingItem) {
      return res.status(404).json({ error: 'Tautan tidak ditemukan' });
    }

    const authUser = req.user;
    const isAdmin = Boolean(authUser && authUser.role === 'admin');
    const isOwner = isItemOwner(existingItem, authUser);

    if (!isAdmin && !isOwner) {
      return res.status(403).json({
        error: 'Akses ditolak: Hanya pemilik tautan atau admin yang dapat mengubah item ini',
      });
    }

    const { title, url, creator, sourceEmail, isPrivate, sharedWith } = req.body || {};

    let finalTitle = existingItem.title;
    if (title !== undefined) {
      if (!title || typeof title !== 'string' || !title.trim()) {
        return res.status(400).json({ error: 'Judul tautan wajib diisi' });
      }
      finalTitle = title.trim();
      if (finalTitle.length > LIMITS.TITLE_MAX) {
        return res.status(400).json({ error: `Judul tautan maksimal ${LIMITS.TITLE_MAX} karakter` });
      }
    }

    let finalUrl = existingItem.url;
    if (url !== undefined) {
      const urlCheck = normalizeAndValidateUrl(url);
      if (!urlCheck.valid) {
        return res.status(400).json({ error: urlCheck.error });
      }
      finalUrl = urlCheck.value;
    } else if (!finalUrl || !String(finalUrl).trim()) {
      return res.status(400).json({ error: 'URL tautan wajib diisi' });
    }

    let finalCreator = existingItem.creator;
    if (isAdmin && creator && typeof creator === 'string' && creator.trim()) {
      finalCreator = creator.trim().slice(0, LIMITS.CREATOR_MAX);
    }

    const finalIsPrivate = isPrivate !== undefined ? toBoolean(isPrivate) : existingItem.isPrivate;
    const finalSharedWith = finalIsPrivate
      ? sharedWith !== undefined
        ? sharedWith && typeof sharedWith === 'string' && sharedWith.trim()
          ? sharedWith.trim().toLowerCase().slice(0, LIMITS.SHARED_WITH_MAX)
          : null
        : existingItem.sharedWith
      : null;

    const finalSourceEmail =
      sourceEmail !== undefined
        ? sourceEmail && typeof sourceEmail === 'string' && sourceEmail.trim()
          ? sourceEmail.trim().slice(0, LIMITS.EMAIL_MAX)
          : null
        : existingItem.sourceEmail;

    const item = await prisma.item.update({
      where: { id },
      data: {
        title: finalTitle,
        url: finalUrl,
        creator: finalCreator,
        sourceEmail: finalSourceEmail,
        isPrivate: finalIsPrivate,
        sharedWith: finalSharedWith,
      },
    });

    return res.json(item);
  } catch (error) {
    next(error);
  }
}

async function deleteItem(req, res, next) {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      return res.status(400).json({ error: 'ID tidak valid' });
    }

    const existingItem = await prisma.item.findUnique({ where: { id } });
    if (!existingItem) {
      return res.status(404).json({ error: 'Tautan tidak ditemukan' });
    }

    const authUser = req.user;
    const isAdmin = Boolean(authUser && authUser.role === 'admin');
    const isOwner = isItemOwner(existingItem, authUser);

    if (!isAdmin && !isOwner) {
      return res.status(403).json({
        error: 'Akses ditolak: Hanya pemilik tautan atau admin yang dapat menghapus item ini',
      });
    }

    await prisma.item.delete({ where: { id } });
    return res.json({ success: true, message: 'Tautan berhasil dihapus' });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getItems,
  getItemById,
  createItem,
  updateItem,
  deleteItem,
};
