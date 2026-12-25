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
const {
  isItemOwner,
  isItemSharedWith,
  buildVisibilityWhere,
  buildPrivateOnlyWhere,
  sanitizeAndVerifySharedWith,
} = require('../services/itemAccess');
const {
  getUserGroupIds,
  getGroupAccess,
  resolveVisibilityInput,
  canManageGroupScopedRecord,
  attachGroupInfo,
  buildGroupScopedFilter,
} = require('../services/groupAccess');

const MAX_IMPORT_ITEMS = 100;

async function getItems(req, res, next) {
  try {
    const authUser = req.user;
    const isAdmin = Boolean(authUser && authUser.role === 'admin');
    const userGroupIds = await getUserGroupIds(authUser);

    const groupFilter = buildGroupScopedFilter(req.query?.groupId, userGroupIds, isAdmin);
    if (groupFilter.invalid) return res.status(400).json({ error: 'ID grup tidak valid' });
    if (groupFilter.forbidden) return res.status(403).json({ error: 'Anda bukan anggota grup tersebut' });

    const whereClause = groupFilter.filterGroupId
      ? { groupId: groupFilter.filterGroupId }
      : buildVisibilityWhere(authUser, userGroupIds);
    const pagination = parsePaginationQuery(req.query);

    if (pagination) {
      const privateOnlyWhere = buildPrivateOnlyWhere(authUser);
      const [rows, total, firstPrivate] = await Promise.all([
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

    const rows = await prisma.item.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
    });
    const items = await attachGroupInfo(rows, authUser);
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

    if (item.groupId) {
      const authUser = req.user;
      if (!authUser) {
        return res.status(403).json({ error: 'Tautan ini khusus anggota grup' });
      }
      const isAdmin = authUser.role === 'admin';
      const groupAccess = await getGroupAccess(item.groupId, authUser);
      if (!isAdmin && !isItemOwner(item, authUser) && !(groupAccess && groupAccess.isMember)) {
        return res.status(403).json({ error: 'Akses ditolak ke tautan grup ini' });
      }
    } else if (item.isPrivate) {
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

    const [enriched] = await attachGroupInfo([item], req.user);
    return res.json(enriched);
  } catch (error) {
    next(error);
  }
}

async function createItem(req, res, next) {
  try {
    const { title, url, creator, sourceEmail, isPrivate, sharedWith, groupId } = req.body || {};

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
    const vis = await resolveVisibilityInput({ isPrivate, groupId, authUser });
    if (vis.error) {
      return res.status(vis.status || 400).json({ error: vis.error });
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

    const finalIsPrivate = vis.isPrivate;
    const finalGroupId = vis.groupId;
    const finalSharedWith =
      finalIsPrivate && !finalGroupId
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
        groupId: finalGroupId,
      },
    });

    const [enriched] = await attachGroupInfo([item], authUser);
    return res.status(201).json(enriched);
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
    const existingGroupAccess = existingItem.groupId
      ? await getGroupAccess(existingItem.groupId, authUser)
      : null;
    const canManage =
      isAdmin ||
      isOwner ||
      canManageGroupScopedRecord({
        record: existingItem,
        ownerId: existingItem.ownerId,
        authUser,
        groupAccess: existingGroupAccess,
      });

    if (!canManage) {
      return res.status(403).json({
        error: 'Akses ditolak: Anda tidak memiliki izin untuk mengubah item ini',
      });
    }

    const { title, url, creator, sourceEmail, isPrivate, sharedWith, groupId } = req.body || {};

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

    let finalIsPrivate = existingItem.isPrivate;
    let finalGroupId = existingItem.groupId;

    if (isPrivate !== undefined || groupId !== undefined) {
      const vis = await resolveVisibilityInput({
        isPrivate: isPrivate !== undefined ? isPrivate : existingItem.isPrivate,
        groupId: groupId !== undefined ? groupId : existingItem.groupId,
        authUser,
        existingGroupId: existingItem.groupId,
      });
      if (vis.error) {
        return res.status(vis.status || 400).json({ error: vis.error });
      }
      finalIsPrivate = vis.isPrivate;
      finalGroupId = vis.groupId;
    }

    let finalSharedWith = null;
    if (finalIsPrivate && !finalGroupId) {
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
        groupId: finalGroupId,
      },
    });

    const [enriched] = await attachGroupInfo([item], authUser);
    return res.json(enriched);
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
    const existingGroupAccess = existingItem.groupId
      ? await getGroupAccess(existingItem.groupId, authUser)
      : null;
    const canDelete =
      isAdmin ||
      isOwner ||
      canManageGroupScopedRecord({
        record: existingItem,
        ownerId: existingItem.ownerId,
        authUser,
        groupAccess: existingGroupAccess,
      });

    if (!canDelete) {
      return res.status(403).json({
        error: 'Akses ditolak: Anda tidak memiliki izin untuk menghapus item ini',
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
