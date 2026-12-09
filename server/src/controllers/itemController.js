const prisma = require('../prisma');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'vaultra_jwt_secret_wood_key_2026';

function parsePositiveId(raw) {
  if (typeof raw !== 'string' && typeof raw !== 'number') return null;
  const str = String(raw).trim();
  if (!/^\d+$/.test(str)) return null;
  const id = Number(str);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function toBoolean(value) {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') return value.trim().toLowerCase() === 'true';
  return Boolean(value);
}

function normalizeAndValidateUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) {
    return { valid: false, value: null, error: 'URL tautan wajib diisi' };
  }
  const trimmed = rawUrl.trim();
  if (/^(javascript|data|vbscript|file|blob|mailto|tel):/i.test(trimmed)) {
    return { valid: false, value: null, error: 'Protokol tautan tidak didukung. Gunakan http:// atau https://' };
  }

  let candidate = trimmed;
  if (!/^https?:\/\//i.test(candidate)) {
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(candidate)) {
      return { valid: false, value: null, error: 'Protokol tautan harus http:// atau https://' };
    }
    candidate = candidate.startsWith('//') ? `https:${candidate}` : `https://${candidate}`;
  }

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { valid: false, value: null, error: 'Protokol tautan harus http:// atau https://' };
    }
    return { valid: true, value: candidate, error: null };
  } catch {
    return { valid: false, value: null, error: 'Format URL tautan tidak valid' };
  }
}

function isItemOwner(item, authUser) {
  if (!authUser || !item || typeof item.creator !== 'string') return false;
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

function getAuthenticatedUser(req) {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      return jwt.verify(token, JWT_SECRET);
    }
  } catch {
    // Ignore invalid token
  }
  return null;
}

async function getItems(req, res, next) {
  try {
    const authUser = getAuthenticatedUser(req);

    let whereClause = {};

    if (!authUser) {
      // Guest: Hanya item publik
      whereClause = { isPrivate: false };
    } else if (authUser.role === 'admin') {
      // Admin: Melihat seluruh item
      whereClause = {};
    } else {
      // User login: Publik + privat milik user atau dishare ke user
      const cleanUsername = typeof authUser.username === 'string' ? authUser.username.trim() : '';
      const cleanName = typeof authUser.name === 'string' ? authUser.name.trim() : '';
      const privateConditions = [];
      if (cleanUsername) {
        privateConditions.push({ creator: { equals: cleanUsername, mode: 'insensitive' } });
        privateConditions.push({ sharedWith: { equals: cleanUsername, mode: 'insensitive' } });
      }
      if (cleanName && cleanName.toLowerCase() !== cleanUsername.toLowerCase()) {
        privateConditions.push({ creator: { equals: cleanName, mode: 'insensitive' } });
      }

      whereClause =
        privateConditions.length > 0
          ? {
              OR: [
                { isPrivate: false },
                {
                  isPrivate: true,
                  OR: privateConditions,
                },
              ],
            }
          : { isPrivate: false };
    }

    const items = await prisma.item.findMany({
      where: whereClause,
      orderBy: {
        createdAt: 'desc',
      },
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

    const item = await prisma.item.findUnique({
      where: { id },
    });
    if (!item) {
      return res.status(404).json({ error: 'Tautan tidak ditemukan' });
    }

    if (item.isPrivate) {
      const authUser = getAuthenticatedUser(req);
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

    const urlCheck = normalizeAndValidateUrl(url);
    if (!urlCheck.valid) {
      return res.status(400).json({ error: urlCheck.error });
    }

    const finalUrl = urlCheck.value;
    const authUser = getAuthenticatedUser(req);
    const requestedPrivate = toBoolean(isPrivate);

    if (requestedPrivate && !authUser) {
      return res.status(401).json({
        error: 'Masuk ke akun terlebih dahulu untuk menyimpan tautan privat',
      });
    }

    let finalCreator = 'Anonim';

    if (authUser) {
      // Jika user sudah login, otomatis isi dengan nama atau username akun yang login
      const dbUser = await prisma.user.findUnique({ where: { id: authUser.id } });
      finalCreator = (dbUser && (dbUser.name || dbUser.username)) || authUser.name || authUser.username || 'Pengguna';
    } else {
      // Jika user BELUM login, dia WAJIB mengisi nama pembuat
      if (!creator || typeof creator !== 'string' || !creator.trim() || creator.trim().toLowerCase() === 'anonim') {
        return res.status(400).json({ error: 'Nama pembuat wajib diisi karena Anda belum login' });
      }
      finalCreator = creator.trim();
    }

    const finalIsPrivate = authUser ? requestedPrivate : false;
    const finalSharedWith =
      finalIsPrivate && sharedWith && typeof sharedWith === 'string' && sharedWith.trim()
        ? sharedWith.trim().toLowerCase()
        : null;

    const finalSourceEmail =
      sourceEmail && typeof sourceEmail === 'string' && sourceEmail.trim()
        ? sourceEmail.trim()
        : null;

    const item = await prisma.item.create({
      data: {
        title: title.trim(),
        url: finalUrl,
        creator: finalCreator,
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

    const authUser = getAuthenticatedUser(req);
    const isAdmin = Boolean(authUser && authUser.role === 'admin');
    const isOwner = isItemOwner(existingItem, authUser);

    if (!isAdmin && !isOwner) {
      return res.status(403).json({
        error: 'Akses ditolak: Hanya pemilik tautan atau admin yang dapat mengubah item ini',
      });
    }

    const { title, url, creator, sourceEmail, isPrivate, sharedWith } = req.body || {};

    // Title validation
    let finalTitle = existingItem.title;
    if (title !== undefined) {
      if (!title || typeof title !== 'string' || !title.trim()) {
        return res.status(400).json({ error: 'Judul tautan wajib diisi' });
      }
      finalTitle = title.trim();
    }

    // URL validation (always required for Link Vault items)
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

    // Creator logic (admin only can reassign)
    let finalCreator = existingItem.creator;
    if (isAdmin && creator && typeof creator === 'string' && creator.trim()) {
      finalCreator = creator.trim();
    }

    const finalIsPrivate = isPrivate !== undefined ? toBoolean(isPrivate) : existingItem.isPrivate;
    const finalSharedWith = finalIsPrivate
      ? sharedWith !== undefined
        ? sharedWith && typeof sharedWith === 'string' && sharedWith.trim()
          ? sharedWith.trim().toLowerCase()
          : null
        : existingItem.sharedWith
      : null;

    const finalSourceEmail =
      sourceEmail !== undefined
        ? sourceEmail && typeof sourceEmail === 'string' && sourceEmail.trim()
          ? sourceEmail.trim()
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

    const existingItem = await prisma.item.findUnique({
      where: { id },
    });

    if (!existingItem) {
      return res.status(404).json({ error: 'Tautan tidak ditemukan' });
    }

    const authUser = getAuthenticatedUser(req);
    const isAdmin = Boolean(authUser && authUser.role === 'admin');
    const isOwner = isItemOwner(existingItem, authUser);

    if (!isAdmin && !isOwner) {
      return res.status(403).json({
        error: 'Akses ditolak: Hanya pemilik tautan atau admin yang dapat menghapus item ini',
      });
    }

    await prisma.item.delete({
      where: { id },
    });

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
