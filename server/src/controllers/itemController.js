const prisma = require('../prisma');
const {
  LIMITS,
  parsePositiveId,
  toBoolean,
  normalizeAndValidateUrl,
  parsePaginationQuery,
  parseSharedWithList,
  normalizeSharedWith,
} = require('../utils/validators');

const MAX_IMPORT_ITEMS = 100;

function isItemOwner(item, authUser) {
  if (!authUser || !item) return false;
  // Primary: stable numeric ownerId check (strictly immune to display name or username spoofing)
  if (item.ownerId != null) {
    return authUser.id != null && item.ownerId === authUser.id;
  }
  // Legacy fallback ONLY when ownerId is null: match immutable username ONLY (never display name!)
  if (typeof item.creator !== 'string') return false;
  const normalizedCreator = item.creator.trim().toLowerCase();
  if (!normalizedCreator) return false;

  const username = typeof authUser.username === 'string' ? authUser.username.trim().toLowerCase() : '';
  return Boolean(username) && normalizedCreator === username;
}

function isItemSharedWith(item, authUser) {
  if (!authUser || !item || !item.sharedWith) return false;
  const username = typeof authUser.username === 'string' ? authUser.username.trim().toLowerCase() : '';
  if (!username) return false;
  return parseSharedWithList(item.sharedWith).includes(username);
}

function buildPrivateConditions(authUser) {
  if (!authUser) return [];
  const cleanUsername = typeof authUser.username === 'string' ? authUser.username.trim() : '';
  const privateConditions = [];

  if (authUser.id != null) {
    privateConditions.push({ ownerId: authUser.id });
  }
  if (cleanUsername) {
    privateConditions.push({
      ownerId: null,
      creator: { equals: cleanUsername, mode: 'insensitive' },
    });
    privateConditions.push(
      { sharedWith: { equals: cleanUsername, mode: 'insensitive' } },
      { sharedWith: { startsWith: `${cleanUsername},`, mode: 'insensitive' } },
      { sharedWith: { endsWith: `,${cleanUsername}`, mode: 'insensitive' } },
      { sharedWith: { contains: `,${cleanUsername},`, mode: 'insensitive' } }
    );
  }

  return privateConditions;
}

function buildVisibilityWhere(authUser) {
  if (!authUser) return { isPrivate: false };
  if (authUser.role === 'admin') return {};

  const privateConditions = buildPrivateConditions(authUser);

  return privateConditions.length > 0
    ? {
        OR: [{ isPrivate: false }, { isPrivate: true, OR: privateConditions }],
      }
    : { isPrivate: false };
}

function buildPrivateOnlyWhere(authUser) {
  if (!authUser) return null;
  if (authUser.role === 'admin') return { isPrivate: true };
  const privateConditions = buildPrivateConditions(authUser);
  if (privateConditions.length === 0) return null;
  return { isPrivate: true, OR: privateConditions };
}

async function sanitizeAndVerifySharedWith(rawSharedWith, ownerUsername) {
  const candidates = parseSharedWithList(rawSharedWith, { excludeUsername: ownerUsername });
  if (candidates.length === 0) return null;

  const existingUsers = await prisma.user.findMany({
    where: {
      username: { in: candidates },
      isInitial: false,
    },
    select: { username: true },
  });

  const existingSet = new Set(
    existingUsers.map((u) => String(u.username || '').trim().toLowerCase())
  );
  const validList = candidates.filter((uname) => existingSet.has(uname));
  return normalizeSharedWith(validList, { excludeUsername: ownerUsername });
}

async function getItems(req, res, next) {
  try {
    const whereClause = buildVisibilityWhere(req.user);
    const pagination = parsePaginationQuery(req.query);

    if (pagination) {
      const privateOnlyWhere = buildPrivateOnlyWhere(req.user);
      const [items, total, firstPrivate] = await Promise.all([
        prisma.item.findMany({
          where: whereClause,
          orderBy: { createdAt: 'desc' },
          take: pagination.limit,
          skip: pagination.offset,
        }),
        prisma.item.count({ where: whereClause }),
        privateOnlyWhere
          ? prisma.item.findFirst({ where: privateOnlyWhere, select: { id: true } })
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
      finalCreator = String(authUser.name || authUser.username || 'Pengguna').slice(
        0,
        LIMITS.CREATOR_MAX
      );
      finalOwnerId = authUser.id;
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
    const finalSharedWith = finalIsPrivate
      ? await sanitizeAndVerifySharedWith(sharedWith, authUser?.username)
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

async function importItemsBatch(req, res, next) {
  try {
    const { items, guestCreator } = req.body || {};

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Daftar tautan impor tidak boleh kosong' });
    }
    if (items.length > MAX_IMPORT_ITEMS) {
      return res.status(400).json({
        error: `Maksimal ${MAX_IMPORT_ITEMS} tautan dapat diimpor sekaligus`,
      });
    }

    const authUser = req.user;
    const ownerUsername = authUser?.username || '';
    const topGuestCreator =
      typeof guestCreator === 'string' &&
      guestCreator.trim() &&
      guestCreator.trim().toLowerCase() !== 'anonim'
        ? guestCreator.trim().slice(0, LIMITS.CREATOR_MAX)
        : '';

    // Pre-collect all referenced sharedWith usernames across private items in ONE single query (zero N+1)
    let verifiedUsernamesSet = new Set();
    if (authUser) {
      const allCandidates = new Set();
      for (const rawItem of items) {
        if (rawItem && typeof rawItem === 'object' && toBoolean(rawItem.isPrivate)) {
          const parsedList = parseSharedWithList(rawItem.sharedWith, {
            excludeUsername: ownerUsername,
          });
          for (const uname of parsedList) {
            allCandidates.add(uname);
          }
        }
      }

      if (allCandidates.size > 0) {
        const existingUsers = await prisma.user.findMany({
          where: {
            username: { in: Array.from(allCandidates) },
            isInitial: false,
          },
          select: { username: true },
        });
        verifiedUsernamesSet = new Set(
          existingUsers.map((u) => String(u.username || '').trim().toLowerCase())
        );
      }
    }

    const validRows = [];
    let failedCount = 0;

    for (const rawItem of items) {
      if (!rawItem || typeof rawItem !== 'object') {
        failedCount += 1;
        continue;
      }

      const rawTitle = typeof rawItem.title === 'string' ? rawItem.title.trim() : '';
      if (!rawTitle || rawTitle.length > LIMITS.TITLE_MAX) {
        failedCount += 1;
        continue;
      }

      const urlCheck = normalizeAndValidateUrl(rawItem.url);
      if (!urlCheck.valid) {
        failedCount += 1;
        continue;
      }

      let rowCreator = 'Anonim';
      let rowOwnerId = null;

      if (authUser) {
        rowCreator = String(authUser.name || authUser.username || 'Pengguna').slice(
          0,
          LIMITS.CREATOR_MAX
        );
        rowOwnerId = authUser.id;
      } else {
        const itemCreator =
          typeof rawItem.creator === 'string' &&
          rawItem.creator.trim() &&
          rawItem.creator.trim().toLowerCase() !== 'anonim'
            ? rawItem.creator.trim().slice(0, LIMITS.CREATOR_MAX)
            : '';
        rowCreator = topGuestCreator || itemCreator;
        if (!rowCreator) {
          failedCount += 1;
          continue;
        }
      }

      const rowIsPrivate = authUser ? toBoolean(rawItem.isPrivate) : false;
      let rowSharedWith = null;
      if (rowIsPrivate && rawItem.sharedWith) {
        const candidates = parseSharedWithList(rawItem.sharedWith, {
          excludeUsername: ownerUsername,
        }).filter((uname) => verifiedUsernamesSet.has(uname));
        rowSharedWith = normalizeSharedWith(candidates, { excludeUsername: ownerUsername });
      }

      const rowSourceEmail =
        typeof rawItem.sourceEmail === 'string' && rawItem.sourceEmail.trim()
          ? rawItem.sourceEmail.trim().slice(0, LIMITS.EMAIL_MAX)
          : null;

      validRows.push({
        title: rawTitle,
        url: urlCheck.value,
        creator: rowCreator,
        ownerId: rowOwnerId,
        sourceEmail: rowSourceEmail,
        isPrivate: rowIsPrivate,
        sharedWith: rowSharedWith,
      });
    }

    if (validRows.length > 0) {
      await prisma.item.createMany({ data: validRows });
    }

    return res.status(201).json({
      importedCount: validRows.length,
      failedCount,
    });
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
    let finalOwnerId = existingItem.ownerId;

    if (isAdmin && creator && typeof creator === 'string' && creator.trim()) {
      finalCreator = creator.trim().slice(0, LIMITS.CREATOR_MAX);
    } else if (isOwner && authUser) {
      finalCreator = String(
        authUser.name || authUser.username || existingItem.creator || 'Pengguna'
      ).slice(0, LIMITS.CREATOR_MAX);
      if (existingItem.ownerId == null && authUser.id != null) {
        finalOwnerId = authUser.id;
      }
    }

    const finalIsPrivate = isPrivate !== undefined ? toBoolean(isPrivate) : existingItem.isPrivate;

    let finalSharedWith = null;
    if (finalIsPrivate) {
      if (sharedWith !== undefined) {
        let ownerUsernameToExclude = isOwner ? authUser?.username || '' : '';
        if (!isOwner && existingItem.ownerId != null) {
          const ownerRecord = await prisma.user.findUnique({
            where: { id: existingItem.ownerId },
            select: { username: true },
          });
          ownerUsernameToExclude = ownerRecord?.username || '';
        }
        finalSharedWith = await sanitizeAndVerifySharedWith(sharedWith, ownerUsernameToExclude);
      } else {
        finalSharedWith = existingItem.sharedWith;
      }
    }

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
        ownerId: finalOwnerId,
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
  isItemOwner,
  isItemSharedWith,
  buildVisibilityWhere,
  getItems,
  getItemById,
  createItem,
  importItemsBatch,
  updateItem,
  deleteItem,
};
