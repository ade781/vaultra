const prisma = require('../prisma');
const { parseSharedWithList, normalizeSharedWith } = require('../utils/validators');

function isItemOwner(item, authUser) {
  if (!authUser || !item) return false;
  // Primary: stable numeric ownerId check (strictly immune to display name or username spoofing)
  if (item.ownerId != null) {
    return authUser.id != null && item.ownerId === authUser.id;
  }
  // Legacy fallback ONLY for private items with ownerId=null: match immutable username ONLY (never guest public items or display names)
  if (!item.isPrivate || typeof item.creator !== 'string') return false;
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

function buildSharedWithMatchClauses(username) {
  const clean = typeof username === 'string' ? username.trim() : '';
  if (!clean) return [];
  return [
    { sharedWith: { equals: clean, mode: 'insensitive' } },
    { sharedWith: { startsWith: `${clean},`, mode: 'insensitive' } },
    { sharedWith: { endsWith: `,${clean}`, mode: 'insensitive' } },
    { sharedWith: { contains: `,${clean},`, mode: 'insensitive' } },
  ];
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
    privateConditions.push(...buildSharedWithMatchClauses(cleanUsername));
  }

  return privateConditions;
}

function buildVisibilityWhere(authUser, userGroupIds = []) {
  if (!authUser) return { isPrivate: false, groupId: null };
  if (authUser.role === 'admin') return {};

  const privateConditions = buildPrivateConditions(authUser);
  const orClauses = [{ isPrivate: false, groupId: null }];
  if (privateConditions.length > 0) {
    orClauses.push({ isPrivate: true, groupId: null, OR: privateConditions });
  }
  if (Array.isArray(userGroupIds) && userGroupIds.length > 0) {
    orClauses.push({ groupId: { in: userGroupIds } });
  }

  return orClauses.length === 1 ? orClauses[0] : { OR: orClauses };
}

function buildPrivateOnlyWhere(authUser) {
  if (!authUser) return null;
  if (authUser.role === 'admin') return { isPrivate: true, groupId: null };
  const privateConditions = buildPrivateConditions(authUser);
  if (privateConditions.length === 0) return null;
  return { isPrivate: true, groupId: null, OR: privateConditions };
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

module.exports = {
  isItemOwner,
  isItemSharedWith,
  buildSharedWithMatchClauses,
  buildPrivateConditions,
  buildVisibilityWhere,
  buildPrivateOnlyWhere,
  sanitizeAndVerifySharedWith,
};
