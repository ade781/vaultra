const prisma = require('../prisma');

let isInitialized = false;
let initPromise = null;

async function ensureTablesExist() {
  if (isInitialized) return;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    try {
      // Fast-path: check table existence first so cold starts skip DDL locks on ready databases
      const [tableCheck] = await prisma.$queryRawUnsafe(`
        SELECT
          to_regclass('public."User"')::text AS "userTable",
          to_regclass('public."Item"')::text AS "itemTable",
          to_regclass('public."QuickLink"')::text AS "quickLinkTable";
      `);

      if (tableCheck && tableCheck.userTable && tableCheck.itemTable && tableCheck.quickLinkTable) {
        isInitialized = true;
        return;
      }

      // 1. Create User table
      if (!tableCheck || !tableCheck.userTable) {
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

      // 2. Create Item table (clean Link Vault schema)
      if (!tableCheck || !tableCheck.itemTable) {
        await prisma.$executeRawUnsafe(`
          CREATE TABLE IF NOT EXISTS "Item" (
            "id" SERIAL PRIMARY KEY,
            "title" TEXT NOT NULL,
            "url" TEXT NOT NULL,
            "creator" TEXT DEFAULT 'Anonim',
            "sourceEmail" TEXT,
            "isPrivate" BOOLEAN NOT NULL DEFAULT false,
            "sharedWith" TEXT,
            "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
          );
        `);
      }

      // 3. Create QuickLink table (Catatan Link / Text Notes)
      if (!tableCheck || !tableCheck.quickLinkTable) {
        await prisma.$executeRawUnsafe(`
          CREATE TABLE IF NOT EXISTS "QuickLink" (
            "id" SERIAL PRIMARY KEY,
            "content" TEXT NOT NULL,
            "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
          );
        `);
      }

      // 4. Create indexes for newly initialized schema (best-effort)
      const indexStatements = [
        `CREATE INDEX IF NOT EXISTS idx_item_created_at ON "Item"("createdAt" DESC);`,
        `CREATE INDEX IF NOT EXISTS idx_item_is_private ON "Item"("isPrivate");`,
        `CREATE INDEX IF NOT EXISTS idx_user_role ON "User"("role");`,
        `CREATE INDEX IF NOT EXISTS idx_quick_link_created_at ON "QuickLink"("createdAt" DESC);`,
      ];

      for (const sql of indexStatements) {
        try {
          await prisma.$executeRawUnsafe(sql);
        } catch (idxErr) {
          console.warn('Index creation warning:', idxErr.message);
        }
      }

      // 5. Ensure seed admin exists if zero admins exist
      const adminCount = await prisma.user.count({ where: { role: 'admin' } });
      if (adminCount === 0) {
        await prisma.$executeRawUnsafe(`
          INSERT INTO "User" ("username", "password", "name", "role", "isInitial")
          VALUES ('admin', '$2b$10$MBwPC9BT/J6T9bJfEfUcNu4.3k5Aegp5ra4Fd7OKbQzyPwgyeOPbS', 'Administrator (Seed)', 'admin', true)
          ON CONFLICT ("username") DO NOTHING;
        `);
        console.log('Automated seed admin created successfully');
      }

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

module.exports = { ensureTablesExist };
