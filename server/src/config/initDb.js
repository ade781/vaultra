const prisma = require('../prisma');

let isInitialized = false;
let initPromise = null;

async function ensureTablesExist() {
  if (isInitialized) return;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    try {
      // 1. Create User table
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

      // 2. Create Item table
      await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS "Item" (
          "id" SERIAL PRIMARY KEY,
          "title" TEXT NOT NULL,
          "url" TEXT,
          "type" TEXT NOT NULL DEFAULT 'link',
          "metadata" JSONB,
          "creator" TEXT DEFAULT 'Anonim',
          "sourceEmail" TEXT,
          "isPrivate" BOOLEAN NOT NULL DEFAULT false,
          "sharedWith" TEXT,
          "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
      `);

      // 2b. Safe schema migrations for existing Item table
      await prisma.$executeRawUnsafe(`
        ALTER TABLE "Item" ADD COLUMN IF NOT EXISTS "type" TEXT NOT NULL DEFAULT 'link';
      `);
      await prisma.$executeRawUnsafe(`
        ALTER TABLE "Item" ADD COLUMN IF NOT EXISTS "metadata" JSONB;
      `);
      await prisma.$executeRawUnsafe(`
        ALTER TABLE "Item" ALTER COLUMN "url" DROP NOT NULL;
      `);

      // 2c. Create QuickLink table (Catatan Link / Text Notes)
      await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS "QuickLink" (
          "id" SERIAL PRIMARY KEY,
          "content" TEXT NOT NULL,
          "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
      `);

      // 2d. Safe index creation for performance & scalability
      await prisma.$executeRawUnsafe(`
        CREATE INDEX IF NOT EXISTS idx_item_created_at ON "Item"("createdAt" DESC);
      `);
      await prisma.$executeRawUnsafe(`
        CREATE INDEX IF NOT EXISTS idx_item_type ON "Item"("type");
      `);
      await prisma.$executeRawUnsafe(`
        CREATE INDEX IF NOT EXISTS idx_item_is_private ON "Item"("isPrivate");
      `);
      try {
        await prisma.$executeRawUnsafe(`
          CREATE INDEX IF NOT EXISTS idx_item_metadata_gin ON "Item" USING gin (metadata);
        `);
      } catch (ginErr) {
        console.warn('GIN index creation warning:', ginErr.message);
      }
      await prisma.$executeRawUnsafe(`
        CREATE INDEX IF NOT EXISTS idx_user_role ON "User"("role");
      `);
      await prisma.$executeRawUnsafe(`
        CREATE INDEX IF NOT EXISTS idx_quick_link_created_at ON "QuickLink"("createdAt" DESC);
      `);

      // 3. Ensure seed admin exists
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
