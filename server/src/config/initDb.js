const prisma = require('../prisma');

let isInitialized = false;
let initPromise = null;

async function ensureInitialSeedAdmin() {
  const adminCount = await prisma.user.count({ where: { role: 'admin' } });
  if (adminCount === 0) {
    await prisma.$executeRawUnsafe(`
      INSERT INTO "User" ("username", "password", "name", "role", "isInitial")
      VALUES ('admin', '$2b$10$MBwPC9BT/J6T9bJfEfUcNu4.3k5Aegp5ra4Fd7OKbQzyPwgyeOPbS', 'Administrator (Seed)', 'admin', true)
      ON CONFLICT ("username") DO NOTHING;
    `);
    console.log('Automated seed admin created successfully');
  }
}

async function ensureTablesExist() {
  if (isInitialized) return;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    try {
      // Fast-path: check tables and new ownership columns in a single lightweight query
      const [schemaCheck] = await prisma.$queryRawUnsafe(`
        SELECT
          to_regclass('public."User"')::text AS "userTable",
          to_regclass('public."Item"')::text AS "itemTable",
          to_regclass('public."QuickLink"')::text AS "quickLinkTable",
          to_regclass('public."Group"')::text AS "groupTable",
          to_regclass('public."GroupMember"')::text AS "groupMemberTable",
          to_regclass('public."FileNote"')::text AS "fileNoteTable",
          EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_schema = 'public' AND table_name = 'Item' AND column_name = 'ownerId'
          ) AS "hasItemOwnerId",
          EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_schema = 'public' AND table_name = 'Item' AND column_name = 'groupId'
          ) AS "hasItemGroupId",
          EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_schema = 'public' AND table_name = 'QuickLink' AND column_name = 'userId'
          ) AS "hasQuickLinkUserId",
          EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_schema = 'public' AND table_name = 'QuickLink' AND column_name = 'isPrivate'
          ) AS "hasQuickLinkIsPrivate",
          EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_schema = 'public' AND table_name = 'QuickLink' AND column_name = 'groupId'
          ) AS "hasQuickLinkGroupId";
      `);

      if (
        schemaCheck &&
        schemaCheck.userTable &&
        schemaCheck.itemTable &&
        schemaCheck.quickLinkTable &&
        schemaCheck.groupTable &&
        schemaCheck.groupMemberTable &&
        schemaCheck.fileNoteTable &&
        schemaCheck.hasItemOwnerId &&
        schemaCheck.hasItemGroupId &&
        schemaCheck.hasQuickLinkUserId &&
        schemaCheck.hasQuickLinkIsPrivate &&
        schemaCheck.hasQuickLinkGroupId
      ) {
        await ensureInitialSeedAdmin();
        isInitialized = true;
        return;
      }

      // 1. Create User table
      if (!schemaCheck || !schemaCheck.userTable) {
        await prisma.$executeRawUnsafe(`
          CREATE TABLE IF NOT EXISTS "User" (
            "id" SERIAL PRIMARY KEY,
            "username" TEXT UNIQUE NOT NULL,
            "password" TEXT NOT NULL,
            "name" TEXT,
            "role" TEXT NOT NULL DEFAULT 'user',
            "isInitial" BOOLEAN NOT NULL DEFAULT false,
            "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
          );
        `);
      }

      // 2. Create Item table (with ownerId & groupId)
      if (!schemaCheck || !schemaCheck.itemTable) {
        await prisma.$executeRawUnsafe(`
          CREATE TABLE IF NOT EXISTS "Item" (
            "id" SERIAL PRIMARY KEY,
            "title" TEXT NOT NULL,
            "url" TEXT NOT NULL,
            "creator" TEXT DEFAULT 'Anonim',
            "ownerId" INTEGER,
            "sourceEmail" TEXT,
            "isPrivate" BOOLEAN NOT NULL DEFAULT false,
            "sharedWith" TEXT,
            "groupId" INTEGER,
            "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
          );
        `);
      } else {
        if (!schemaCheck.hasItemOwnerId) {
          await prisma.$executeRawUnsafe(`
            ALTER TABLE "Item" ADD COLUMN IF NOT EXISTS "ownerId" INTEGER;
          `);
        }
        if (!schemaCheck.hasItemGroupId) {
          await prisma.$executeRawUnsafe(`
            ALTER TABLE "Item" ADD COLUMN IF NOT EXISTS "groupId" INTEGER;
          `);
        }
      }

      // 3. Create QuickLink table (with userId, fail-closed isPrivate default, and groupId)
      if (!schemaCheck || !schemaCheck.quickLinkTable) {
        await prisma.$executeRawUnsafe(`
          CREATE TABLE IF NOT EXISTS "QuickLink" (
            "id" SERIAL PRIMARY KEY,
            "content" TEXT NOT NULL,
            "userId" INTEGER,
            "isPrivate" BOOLEAN NOT NULL DEFAULT true,
            "groupId" INTEGER,
            "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
          );
        `);
      } else {
        if (!schemaCheck.hasQuickLinkUserId) {
          await prisma.$executeRawUnsafe(`
            ALTER TABLE "QuickLink" ADD COLUMN IF NOT EXISTS "userId" INTEGER;
          `);
        }
        if (!schemaCheck.hasQuickLinkIsPrivate) {
          // Default true so pre-existing account notes never leak publicly on upgrade
          await prisma.$executeRawUnsafe(`
            ALTER TABLE "QuickLink" ADD COLUMN IF NOT EXISTS "isPrivate" BOOLEAN NOT NULL DEFAULT true;
          `);
        }
        if (!schemaCheck.hasQuickLinkGroupId) {
          await prisma.$executeRawUnsafe(`
            ALTER TABLE "QuickLink" ADD COLUMN IF NOT EXISTS "groupId" INTEGER;
          `);
        }
      }

      // 3b. Create Group, GroupMember, and FileNote tables
      if (!schemaCheck || !schemaCheck.groupTable) {
        await prisma.$executeRawUnsafe(`
          CREATE TABLE IF NOT EXISTS "Group" (
            "id" SERIAL PRIMARY KEY,
            "name" TEXT NOT NULL,
            "code" TEXT UNIQUE NOT NULL,
            "passwordHash" TEXT NOT NULL,
            "ownerId" INTEGER NOT NULL,
            "allowMemberCreate" BOOLEAN NOT NULL DEFAULT true,
            "allowMemberManageAll" BOOLEAN NOT NULL DEFAULT false,
            "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
          );
        `);
      }

      if (!schemaCheck || !schemaCheck.groupMemberTable) {
        await prisma.$executeRawUnsafe(`
          CREATE TABLE IF NOT EXISTS "GroupMember" (
            "id" SERIAL PRIMARY KEY,
            "groupId" INTEGER NOT NULL REFERENCES "Group"("id") ON DELETE CASCADE,
            "userId" INTEGER NOT NULL,
            "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            UNIQUE ("groupId", "userId")
          );
        `);
      }

      if (!schemaCheck || !schemaCheck.fileNoteTable) {
        await prisma.$executeRawUnsafe(`
          CREATE TABLE IF NOT EXISTS "FileNote" (
            "id" SERIAL PRIMARY KEY,
            "title" TEXT NOT NULL,
            "originalName" TEXT NOT NULL,
            "storedName" TEXT UNIQUE NOT NULL,
            "mimeType" TEXT NOT NULL,
            "sizeBytes" INTEGER NOT NULL,
            "ownerId" INTEGER,
            "creator" TEXT DEFAULT 'Anonim',
            "isPrivate" BOOLEAN NOT NULL DEFAULT false,
            "groupId" INTEGER,
            "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
          );
        `);
      }

      // 4. Create indexes (best-effort)
      const indexStatements = [
        `CREATE INDEX IF NOT EXISTS idx_item_created_at ON "Item"("createdAt" DESC);`,
        `CREATE INDEX IF NOT EXISTS idx_item_is_private ON "Item"("isPrivate");`,
        `CREATE INDEX IF NOT EXISTS idx_item_owner_id ON "Item"("ownerId");`,
        `CREATE INDEX IF NOT EXISTS idx_item_group_id ON "Item"("groupId");`,
        `CREATE INDEX IF NOT EXISTS idx_user_role ON "User"("role");`,
        `CREATE INDEX IF NOT EXISTS idx_quick_link_created_at ON "QuickLink"("createdAt" DESC);`,
        `CREATE INDEX IF NOT EXISTS idx_quick_link_user_id ON "QuickLink"("userId");`,
        `CREATE INDEX IF NOT EXISTS idx_quick_link_is_private ON "QuickLink"("isPrivate");`,
        `CREATE INDEX IF NOT EXISTS idx_quick_link_group_id ON "QuickLink"("groupId");`,
        `CREATE INDEX IF NOT EXISTS idx_group_owner_id ON "Group"("ownerId");`,
        `CREATE INDEX IF NOT EXISTS idx_group_member_group_id ON "GroupMember"("groupId");`,
        `CREATE INDEX IF NOT EXISTS idx_group_member_user_id ON "GroupMember"("userId");`,
        `CREATE INDEX IF NOT EXISTS idx_file_note_created_at ON "FileNote"("createdAt" DESC);`,
        `CREATE INDEX IF NOT EXISTS idx_file_note_owner_id ON "FileNote"("ownerId");`,
        `CREATE INDEX IF NOT EXISTS idx_file_note_is_private ON "FileNote"("isPrivate");`,
        `CREATE INDEX IF NOT EXISTS idx_file_note_group_id ON "FileNote"("groupId");`,
      ];

      for (const sql of indexStatements) {
        try {
          await prisma.$executeRawUnsafe(sql);
        } catch (idxErr) {
          console.warn('Index creation warning:', idxErr.message);
        }
      }

      // 5. Ensure seed admin exists if zero admins exist
      await ensureInitialSeedAdmin();

      isInitialized = true;
    } catch (err) {
      console.error('ensureTablesExist error:', err.message);
      throw err;
    } finally {
      initPromise = null;
    }
  })();

  return initPromise;
}

module.exports = { ensureTablesExist, ensureInitialSeedAdmin };
