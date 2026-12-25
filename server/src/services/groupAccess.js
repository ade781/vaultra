const prisma = require('../prisma');
const { parsePositiveId, toBoolean } = require('../utils/validators');

const GROUP_PASSWORD_MIN = 6;
const GROUP_PASSWORD_MAX = 128;
const GROUP_NAME_MAX = 80;
const GROUP_CODE_MAX = 40;

function validateGroupName(rawName) {
  if (typeof rawName !== 'string') {
    return { error: 'Nama grup wajib diisi' };
  }
  const clean = rawName.trim();
  if (!clean) {
    return { error: 'Nama grup wajib diisi' };
  }
  if (clean.length > GROUP_NAME_MAX) {
    return { error: `Nama grup maksimal ${GROUP_NAME_MAX} karakter` };
  }
  return { value: clean };
}

function validateGroupPassword(rawPassword) {
  if (typeof rawPassword !== 'string' || rawPassword.length < GROUP_PASSWORD_MIN) {
    return { error: `Password grup minimal ${GROUP_PASSWORD_MIN} karakter` };
  }
  if (rawPassword.length > GROUP_PASSWORD_MAX) {
    return { error: `Password grup maksimal ${GROUP_PASSWORD_MAX} karakter` };
  }
  return { value: rawPassword };
}

function normalizeGroupCode(rawName, rawCode = '') {
  const source = typeof rawCode === 'string' && rawCode.trim() ? rawCode : rawName;
  const slug = String(source || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, GROUP_CODE_MAX);
  return slug || `grup-${Math.random().toString(36).slice(2, 6)}`;
}

async function getUserGroupIds(authUser) {
  if (!authUser || authUser.id == null) return [];
  const [owned, memberships] = await Promise.all([
    prisma.group.findMany({ where: { ownerId: authUser.id }, select: { id: true } }),
    prisma.groupMember.findMany({ where: { userId: authUser.id }, select: { groupId: true } }),
  ]);
  const ids = new Set();
  for (const g of owned) ids.add(g.id);
  for (const m of memberships) ids.add(m.groupId);
  return Array.from(ids);
}

async function getGroupAccessMap(groupIds, authUser) {
  const cleanIds = Array.from(new Set((groupIds || []).filter((id) => Number.isInteger(id) && id > 0)));
  if (cleanIds.length === 0) return new Map();

  const [groups, memberships] = await Promise.all([
    prisma.group.findMany({
      where: { id: { in: cleanIds } },
      select: {
        id: true,
        name: true,
        code: true,
        ownerId: true,
        allowMemberCreate: true,
        allowMemberManageAll: true,
      },
    }),
    authUser && authUser.id != null
      ? prisma.groupMember.findMany({
          where: { groupId: { in: cleanIds }, userId: authUser.id },
          select: { groupId: true },
        })
      : Promise.resolve([]),
  ]);

  const memberSet = new Set(memberships.map((m) => m.groupId));
  const isAdmin = Boolean(authUser && authUser.role === 'admin');
  const map = new Map();

  for (const g of groups) {
    const isOwner = Boolean(authUser && authUser.id != null && g.ownerId === authUser.id);
    const isMember = isOwner || memberSet.has(g.id);
    map.set(g.id, {
      ...g,
      isOwner,
      isMember,
      canCreate: Boolean(isAdmin || isOwner || (isMember && g.allowMemberCreate)),
      canManageAll: Boolean(isAdmin || isOwner || (isMember && g.allowMemberManageAll)),
    });
  }
  return map;
}

async function getGroupAccess(groupId, authUser) {
  const id = parsePositiveId(groupId);
  if (!id) return null;
  const map = await getGroupAccessMap([id], authUser);
  return map.get(id) || null;
}

function evaluateVisibilitySelection({ isPrivate, groupId, authUser, targetGroup = null, isMovingToGroup = true }) {
  const requestedGroupId = groupId === null || groupId === '' || groupId === undefined ? null : parsePositiveId(groupId);
  if (groupId !== null && groupId !== '' && groupId !== undefined && !requestedGroupId) {
    return { error: 'ID grup tidak valid', status: 400 };
  }

  const requestedPrivate = toBoolean(isPrivate);

  if (!authUser) {
    if (requestedPrivate || requestedGroupId) {
      return {
        error: 'Masuk ke akun terlebih dahulu untuk menyimpan konten privat atau ke grup',
        status: 401,
      };
    }
    return { isPrivate: false, groupId: null };
  }

  if (requestedGroupId) {
    if (!targetGroup) {
      return { error: 'Grup tidak ditemukan', status: 404 };
    }
    if (!targetGroup.isMember && authUser.role !== 'admin') {
      return { error: 'Anda bukan anggota grup tersebut', status: 403 };
    }
    if (isMovingToGroup && !targetGroup.canCreate) {
      return { error: 'Grup ini tidak mengizinkan anggota menambahkan item baru', status: 403 };
    }
    return { isPrivate: false, groupId: requestedGroupId };
  }

  return { isPrivate: requestedPrivate, groupId: null };
}

async function resolveVisibilityInput({ isPrivate, groupId, authUser, existingGroupId = null }) {
  const parsedGroupId = groupId === null || groupId === '' || groupId === undefined ? null : parsePositiveId(groupId);
  if (groupId !== null && groupId !== '' && groupId !== undefined && !parsedGroupId) {
    return { error: 'ID grup tidak valid', status: 400 };
  }

  let targetGroup = null;
  if (parsedGroupId && authUser) {
    targetGroup = await getGroupAccess(parsedGroupId, authUser);
  }

  const isMovingToGroup = parsedGroupId !== null && parsedGroupId !== existingGroupId;
  return evaluateVisibilitySelection({
    isPrivate,
    groupId: parsedGroupId,
    authUser,
    targetGroup,
    isMovingToGroup,
  });
}

function canViewGroupScopedRecord({ record, ownerId, authUser, groupAccess = null }) {
  if (!record) return false;
  if (!record.groupId) {
    if (!record.isPrivate) return true;
    if (!authUser) return false;
    if (authUser.role === 'admin') return true;
    return ownerId != null && authUser.id === ownerId;
  }
  if (!authUser) return false;
  if (authUser.role === 'admin') return true;
  if (ownerId != null && authUser.id === ownerId) return true;
  return Boolean(groupAccess && groupAccess.isMember);
}

function canManageGroupScopedRecord({ record, ownerId, authUser, groupAccess = null, allowAdminPublic = false }) {
  if (!record || !authUser) return false;
  if (ownerId != null && authUser.id === ownerId) return true;
  if (record.groupId) {
    if (authUser.role === 'admin') return true;
    return Boolean(groupAccess && (groupAccess.isOwner || groupAccess.canManageAll));
  }
  if (authUser.role === 'admin') {
    if (allowAdminPublic) return !record.isPrivate || ownerId == null;
    return true;
  }
  return false;
}

async function attachGroupInfo(records, authUser) {
  if (!Array.isArray(records) || records.length === 0) return [];
  const groupIds = records.map((r) => r?.groupId).filter((id) => Number.isInteger(id) && id > 0);
  const accessMap = await getGroupAccessMap(groupIds, authUser);

  return records.map((rec) => {
    const g = rec?.groupId ? accessMap.get(rec.groupId) : null;
    return {
      ...rec,
      group: g
        ? {
            id: g.id,
            name: g.name,
            code: g.code,
            allowMemberCreate: g.allowMemberCreate,
            allowMemberManageAll: g.allowMemberManageAll,
            isOwner: g.isOwner,
            canManageAll: g.canManageAll,
          }
        : null,
    };
  });
}

function buildGroupScopedFilter(rawGroupId, userGroupIds, isAdmin) {
  if (rawGroupId === undefined || rawGroupId === null || rawGroupId === '') {
    return { filterGroupId: null, forbidden: false };
  }
  const parsed = parsePositiveId(rawGroupId);
  if (!parsed) return { filterGroupId: null, invalid: true };
  if (!isAdmin && !userGroupIds.includes(parsed)) {
    return { filterGroupId: parsed, forbidden: true };
  }
  return { filterGroupId: parsed, forbidden: false };
}

module.exports = {
  GROUP_PASSWORD_MIN,
  GROUP_PASSWORD_MAX,
  GROUP_NAME_MAX,
  GROUP_CODE_MAX,
  validateGroupName,
  validateGroupPassword,
  normalizeGroupCode,
  getUserGroupIds,
  getGroupAccessMap,
  getGroupAccess,
  evaluateVisibilitySelection,
  resolveVisibilityInput,
  canViewGroupScopedRecord,
  canManageGroupScopedRecord,
  attachGroupInfo,
  buildGroupScopedFilter,
};
