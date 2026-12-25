const bcrypt = require('bcryptjs');
const prisma = require('../prisma');
const { parsePositiveId, toBoolean } = require('../utils/validators');
const {
  validateGroupName,
  validateGroupPassword,
  normalizeGroupCode,
  getGroupAccess,
} = require('../services/groupAccess');

const BCRYPT_ROUNDS = 10;

async function ensureUniqueCode(baseCode, excludeGroupId = null) {
  let candidate = baseCode;
  for (let i = 0; i < 6; i += 1) {
    const existing = await prisma.group.findUnique({ where: { code: candidate }, select: { id: true } });
    if (!existing || (excludeGroupId && existing.id === excludeGroupId)) return candidate;
    const suffix = Math.random().toString(36).slice(2, 6);
    candidate = `${baseCode.slice(0, 35)}-${suffix}`;
  }
  return `${baseCode.slice(0, 31)}-${Date.now().toString(36).slice(-8)}`;
}

async function listGroups(req, res, next) {
  try {
    const authUser = req.user;
    const isAdmin = authUser.role === 'admin';

    const where = isAdmin
      ? {}
      : {
          OR: [
            { ownerId: authUser.id },
            { members: { some: { userId: authUser.id } } },
          ],
        };

    const groups = await prisma.group.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        code: true,
        ownerId: true,
        allowMemberCreate: true,
        allowMemberManageAll: true,
        createdAt: true,
        updatedAt: true,
        _count: { select: { members: true } },
      },
    });

    const ownerIds = Array.from(new Set(groups.map((g) => g.ownerId).filter(Boolean)));
    const owners =
      ownerIds.length > 0
        ? await prisma.user.findMany({
            where: { id: { in: ownerIds } },
            select: { id: true, username: true, name: true },
          })
        : [];
    const ownerMap = new Map(owners.map((u) => [u.id, u]));

    return res.json(
      groups.map((g) => {
        const isOwner = g.ownerId === authUser.id;
        const owner = ownerMap.get(g.ownerId);
        return {
          id: g.id,
          name: g.name,
          code: g.code,
          ownerId: g.ownerId,
          ownerName: owner ? owner.name || owner.username : 'Pengguna',
          ownerUsername: owner ? owner.username : '',
          allowMemberCreate: g.allowMemberCreate,
          allowMemberManageAll: g.allowMemberManageAll,
          memberCount: g._count?.members || 0,
          isOwner,
          canCreate: Boolean(isAdmin || isOwner || g.allowMemberCreate),
          canManageAll: Boolean(isAdmin || isOwner || g.allowMemberManageAll),
          createdAt: g.createdAt,
          updatedAt: g.updatedAt,
        };
      })
    );
  } catch (error) {
    next(error);
  }
}

async function createGroup(req, res, next) {
  try {
    const { name, code, password, allowMemberCreate, allowMemberManageAll } = req.body || {};

    const nameCheck = validateGroupName(name);
    if (nameCheck.error) return res.status(400).json({ error: nameCheck.error });

    const passwordCheck = validateGroupPassword(password);
    if (passwordCheck.error) return res.status(400).json({ error: passwordCheck.error });

    const rawBaseCode = normalizeGroupCode(nameCheck.value, code);
    const finalCode = await ensureUniqueCode(rawBaseCode);
    const passwordHash = await bcrypt.hash(passwordCheck.value, BCRYPT_ROUNDS);

    const created = await prisma.$transaction(async (tx) => {
      const group = await tx.group.create({
        data: {
          name: nameCheck.value,
          code: finalCode,
          passwordHash,
          ownerId: req.user.id,
          allowMemberCreate: allowMemberCreate === undefined ? true : toBoolean(allowMemberCreate),
          allowMemberManageAll: toBoolean(allowMemberManageAll),
        },
        select: {
          id: true,
          name: true,
          code: true,
          ownerId: true,
          allowMemberCreate: true,
          allowMemberManageAll: true,
          createdAt: true,
          updatedAt: true,
        },
      });
      await tx.groupMember.create({
        data: { groupId: group.id, userId: req.user.id },
      });
      return group;
    });

    return res.status(201).json({
      ...created,
      ownerName: req.user.name || req.user.username,
      ownerUsername: req.user.username,
      memberCount: 1,
      isOwner: true,
      canCreate: true,
      canManageAll: true,
    });
  } catch (error) {
    next(error);
  }
}

async function joinGroup(req, res, next) {
  try {
    const { identifier, password } = req.body || {};
    const cleanId = typeof identifier === 'string' ? identifier.trim() : '';
    if (!cleanId) {
      return res.status(400).json({ error: 'Nama atau kode grup wajib diisi' });
    }
    const passwordCheck = validateGroupPassword(password);
    if (passwordCheck.error) return res.status(400).json({ error: passwordCheck.error });

    const normalizedCode = cleanId.toLowerCase();
    const candidates = await prisma.group.findMany({
      where: {
        OR: [
          { code: normalizedCode },
          { name: { equals: cleanId, mode: 'insensitive' } },
        ],
      },
      take: 5,
    });

    if (candidates.length === 0) {
      return res.status(404).json({ error: 'Grup tidak ditemukan atau password salah' });
    }

    let matchedGroup = null;
    for (const g of candidates) {
      const ok = await bcrypt.compare(passwordCheck.value, g.passwordHash);
      if (ok) {
        matchedGroup = g;
        break;
      }
    }

    if (!matchedGroup) {
      return res.status(401).json({ error: 'Grup tidak ditemukan atau password salah' });
    }

    await prisma.groupMember.upsert({
      where: {
        groupId_userId: { groupId: matchedGroup.id, userId: req.user.id },
      },
      create: { groupId: matchedGroup.id, userId: req.user.id },
      update: {},
    });

    const memberCount = await prisma.groupMember.count({ where: { groupId: matchedGroup.id } });
    const isOwner = matchedGroup.ownerId === req.user.id;
    return res.json({
      id: matchedGroup.id,
      name: matchedGroup.name,
      code: matchedGroup.code,
      ownerId: matchedGroup.ownerId,
      allowMemberCreate: matchedGroup.allowMemberCreate,
      allowMemberManageAll: matchedGroup.allowMemberManageAll,
      memberCount,
      isOwner,
      canCreate: Boolean(req.user.role === 'admin' || isOwner || matchedGroup.allowMemberCreate),
      canManageAll: Boolean(req.user.role === 'admin' || isOwner || matchedGroup.allowMemberManageAll),
    });
  } catch (error) {
    next(error);
  }
}

async function getGroupMembers(req, res, next) {
  try {
    const groupId = parsePositiveId(req.params.id);
    if (!groupId) return res.status(400).json({ error: 'ID grup tidak valid' });

    const access = await getGroupAccess(groupId, req.user);
    if (!access) return res.status(404).json({ error: 'Grup tidak ditemukan' });
    if (!access.isMember && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Akses ditolak: Anda bukan anggota grup ini' });
    }

    const memberships = await prisma.groupMember.findMany({
      where: { groupId },
      orderBy: { createdAt: 'asc' },
      select: { userId: true, createdAt: true },
    });

    const userIds = Array.from(new Set([access.ownerId, ...memberships.map((m) => m.userId)]));
    const users = await prisma.user.findMany({
      where: { id: { in: userIds } },
      select: { id: true, username: true, name: true, role: true },
    });
    const userMap = new Map(users.map((u) => [u.id, u]));
    const joinedAtMap = new Map(memberships.map((m) => [m.userId, m.createdAt]));

    const members = userIds
      .map((uid) => {
        const u = userMap.get(uid);
        if (!u) return null;
        return {
          id: u.id,
          username: u.username,
          name: u.name || u.username,
          isOwner: uid === access.ownerId,
          joinedAt: joinedAtMap.get(uid) || null,
        };
      })
      .filter(Boolean);

    return res.json(members);
  } catch (error) {
    next(error);
  }
}

async function addGroupMember(req, res, next) {
  try {
    const groupId = parsePositiveId(req.params.id);
    if (!groupId) return res.status(400).json({ error: 'ID grup tidak valid' });

    const access = await getGroupAccess(groupId, req.user);
    if (!access) return res.status(404).json({ error: 'Grup tidak ditemukan' });
    if (!access.isOwner && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Hanya pemilik grup atau admin yang dapat menambah anggota' });
    }

    const rawUsername = typeof req.body?.username === 'string' ? req.body.username.trim().replace(/^@/, '').toLowerCase() : '';
    if (!rawUsername) return res.status(400).json({ error: 'Username wajib diisi' });

    const targetUser = await prisma.user.findFirst({
      where: { username: { equals: rawUsername, mode: 'insensitive' }, isInitial: false },
      select: { id: true, username: true, name: true },
    });
    if (!targetUser) return res.status(404).json({ error: `Pengguna @${rawUsername} tidak ditemukan` });

    await prisma.groupMember.upsert({
      where: { groupId_userId: { groupId, userId: targetUser.id } },
      create: { groupId, userId: targetUser.id },
      update: {},
    });

    return res.status(201).json({
      id: targetUser.id,
      username: targetUser.username,
      name: targetUser.name || targetUser.username,
      isOwner: targetUser.id === access.ownerId,
    });
  } catch (error) {
    next(error);
  }
}

async function removeGroupMember(req, res, next) {
  try {
    const groupId = parsePositiveId(req.params.id);
    const targetUserId = parsePositiveId(req.params.userId);
    if (!groupId || !targetUserId) return res.status(400).json({ error: 'ID tidak valid' });

    const access = await getGroupAccess(groupId, req.user);
    if (!access) return res.status(404).json({ error: 'Grup tidak ditemukan' });

    const isSelf = targetUserId === req.user.id;
    if (!isSelf && !access.isOwner && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Hanya pemilik grup atau admin yang dapat mengeluarkan anggota' });
    }
    if (targetUserId === access.ownerId) {
      return res.status(400).json({ error: 'Pemilik grup tidak dapat keluar. Hapus grup jika ingin membubarkan.' });
    }

    await prisma.groupMember.deleteMany({ where: { groupId, userId: targetUserId } });
    return res.json({ success: true, groupId, userId: targetUserId });
  } catch (error) {
    next(error);
  }
}

async function updateGroup(req, res, next) {
  try {
    const groupId = parsePositiveId(req.params.id);
    if (!groupId) return res.status(400).json({ error: 'ID grup tidak valid' });

    const access = await getGroupAccess(groupId, req.user);
    if (!access) return res.status(404).json({ error: 'Grup tidak ditemukan' });
    if (!access.isOwner && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Hanya pemilik grup atau admin yang dapat mengubah pengaturan grup' });
    }

    const { name, password, allowMemberCreate, allowMemberManageAll } = req.body || {};
    const data = {};

    if (name !== undefined) {
      const nameCheck = validateGroupName(name);
      if (nameCheck.error) return res.status(400).json({ error: nameCheck.error });
      data.name = nameCheck.value;
    }

    if (password !== undefined && password !== '') {
      const passwordCheck = validateGroupPassword(password);
      if (passwordCheck.error) return res.status(400).json({ error: passwordCheck.error });
      data.passwordHash = await bcrypt.hash(passwordCheck.value, BCRYPT_ROUNDS);
    }

    if (allowMemberCreate !== undefined) {
      data.allowMemberCreate = toBoolean(allowMemberCreate);
    }

    if (allowMemberManageAll !== undefined) {
      data.allowMemberManageAll = toBoolean(allowMemberManageAll);
    }

    const updated = await prisma.group.update({
      where: { id: groupId },
      data,
      select: {
        id: true,
        name: true,
        code: true,
        ownerId: true,
        allowMemberCreate: true,
        allowMemberManageAll: true,
        createdAt: true,
        updatedAt: true,
        _count: { select: { members: true } },
      },
    });

    const isOwner = updated.ownerId === req.user.id;
    return res.json({
      id: updated.id,
      name: updated.name,
      code: updated.code,
      ownerId: updated.ownerId,
      allowMemberCreate: updated.allowMemberCreate,
      allowMemberManageAll: updated.allowMemberManageAll,
      memberCount: updated._count?.members || 0,
      isOwner,
      canCreate: Boolean(req.user.role === 'admin' || isOwner || updated.allowMemberCreate),
      canManageAll: Boolean(req.user.role === 'admin' || isOwner || updated.allowMemberManageAll),
      createdAt: updated.createdAt,
      updatedAt: updated.updatedAt,
    });
  } catch (error) {
    next(error);
  }
}

async function deleteGroup(req, res, next) {
  try {
    const groupId = parsePositiveId(req.params.id);
    if (!groupId) return res.status(400).json({ error: 'ID grup tidak valid' });

    const access = await getGroupAccess(groupId, req.user);
    if (!access) return res.status(404).json({ error: 'Grup tidak ditemukan' });
    if (!access.isOwner && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Hanya pemilik grup atau admin yang dapat menghapus grup' });
    }

    // Fail-closed: convert former group items/links/files to private instead of leaking them publicly
    await prisma.$transaction([
      prisma.item.updateMany({
        where: { groupId },
        data: { groupId: null, isPrivate: true },
      }),
      prisma.quickLink.updateMany({
        where: { groupId },
        data: { groupId: null, isPrivate: true },
      }),
      prisma.fileNote.updateMany({
        where: { groupId },
        data: { groupId: null, isPrivate: true },
      }),
      prisma.group.delete({ where: { id: groupId } }),
    ]);

    return res.json({ success: true, id: groupId });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  listGroups,
  createGroup,
  joinGroup,
  getGroupMembers,
  addGroupMember,
  removeGroupMember,
  updateGroup,
  deleteGroup,
};
