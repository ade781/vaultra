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
          EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_schema = 'public' AND table_name = 'Item' AND column_name = 'ownerId'
          ) AS "hasItemOwnerId",
          EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_schema = 'public' AND table_name = 'QuickLink' AND column_name = 'userId'
          ) AS "hasQuickLinkUserId",
          EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_schema = 'public' AND table_name = 'QuickLink' AND column_name = 'isPrivate'
          ) AS "hasQuickLinkIsPrivate";
      `);

      if (
        schemaCheck &&
        schemaCheck.userTable &&
        schemaCheck.itemTable &&
        schemaCheck.quickLinkTable &&
        schemaCheck.hasItemOwnerId &&
        schemaCheck.hasQuickLinkUserId &&
        schemaCheck.hasQuickLinkIsPrivate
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

      // 2. Create Item table (with ownerId)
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
            "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
          );
        `);
      } else if (!schemaCheck.hasItemOwnerId) {
        await prisma.$executeRawUnsafe(`
          ALTER TABLE "Item" ADD COLUMN IF NOT EXISTS "ownerId" INTEGER;
        `);
      }

      // 3. Create QuickLink table (with userId & fail-closed isPrivate default)
      if (!schemaCheck || !schemaCheck.quickLinkTable) {
        await prisma.$executeRawUnsafe(`
          CREATE TABLE IF NOT EXISTS "QuickLink" (
            "id" SERIAL PRIMARY KEY,
            "content" TEXT NOT NULL,
            "userId" INTEGER,
            "isPrivate" BOOLEAN NOT NULL DEFAULT true,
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
      }

      // 4. Create indexes (best-effort)
      const indexStatements = [
        `CREATE INDEX IF NOT EXISTS idx_item_created_at ON "Item"("createdAt" DESC);`,
        `CREATE INDEX IF NOT EXISTS idx_item_is_private ON "Item"("isPrivate");`,
        `CREATE INDEX IF NOT EXISTS idx_item_owner_id ON "Item"("ownerId");`,
        `CREATE INDEX IF NOT EXISTS idx_user_role ON "User"("role");`,
        `CREATE INDEX IF NOT EXISTS idx_quick_link_created_at ON "QuickLink"("createdAt" DESC);`,
        `CREATE INDEX IF NOT EXISTS idx_quick_link_user_id ON "QuickLink"("userId");`,
        `CREATE INDEX IF NOT EXISTS idx_quick_link_is_private ON "QuickLink"("isPrivate");`,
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
