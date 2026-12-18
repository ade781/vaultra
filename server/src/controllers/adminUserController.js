const bcrypt = require('bcryptjs');
const prisma = require('../prisma');
const {
  LIMITS,
  parsePositiveId,
  validateUsername,
  validatePassword,
  parseSharedWithList,
} = require('../utils/validators');
const { buildSharedWithMatchClauses } = require('../services/itemAccess');

const USER_PUBLIC_SELECT = {
  id: true,
  username: true,
  name: true,
  role: true,
  isInitial: true,
  createdAt: true,
};

async function createUserByAdmin(req, res, next) {
  try {
    const { username, name, password, role } = req.body || {};

    const usernameCheck = validateUsername(username, { allowAdmin: false });
    if (!usernameCheck.valid) {
      return res.status(400).json({ error: usernameCheck.error });
    }
    const passwordCheck = validatePassword(password);
    if (!passwordCheck.valid) {
      return res.status(400).json({ error: passwordCheck.error });
    }

    const safeRole = role === 'admin' ? 'admin' : 'user';
    const cleanName =
      typeof name === 'string' && name.trim() ? name.trim().slice(0, LIMITS.NAME_MAX) : null;

    const existing = await prisma.user.findUnique({
      where: { username: usernameCheck.value },
    });
    if (existing) {
      return res.status(409).json({
        error: `Username @${usernameCheck.value} sudah digunakan.`,
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const created = await prisma.user.create({
      data: {
        username: usernameCheck.value,
        name: cleanName,
        password: hashedPassword,
        role: safeRole,
        isInitial: false,
      },
      select: USER_PUBLIC_SELECT,
    });

    return res.status(201).json(created);
  } catch (error) {
    next(error);
  }
}

async function resetUserPasswordByAdmin(req, res, next) {
  try {
    const targetId = parsePositiveId(req.params.id);
    if (!targetId) {
      return res.status(400).json({ error: 'ID pengguna tidak valid' });
    }

    const { password } = req.body || {};
    const passwordCheck = validatePassword(password);
    if (!passwordCheck.valid) {
      return res.status(400).json({ error: passwordCheck.error });
    }

    const existing = await prisma.user.findUnique({ where: { id: targetId } });
    if (!existing) {
      return res.status(404).json({ error: 'Pengguna tidak ditemukan' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    await prisma.user.update({
      where: { id: targetId },
      data: { password: hashedPassword },
    });

    return res.json({ success: true, message: `Kata sandi @${existing.username} berhasil diperbarui.` });
  } catch (error) {
    next(error);
  }
}

async function deleteUserByAdmin(req, res, next) {
  try {
    const targetId = parsePositiveId(req.params.id);
    if (!targetId) {
      return res.status(400).json({ error: 'ID pengguna tidak valid' });
    }

    if (targetId === req.user.id) {
      return res.status(400).json({ error: 'Anda tidak dapat menghapus akun sendiri yang sedang aktif.' });
    }

    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.user.findUnique({ where: { id: targetId } });
      if (!existing) {
        return { errorStatus: 404, error: 'Pengguna tidak ditemukan' };
      }

      if (existing.role === 'admin') {
        const adminCount = await tx.user.count({ where: { role: 'admin' } });
        if (adminCount <= 1) {
          return { errorStatus: 400, error: 'Tidak dapat menghapus satu-satunya akun administrator.' };
        }
      }

      const uname = String(existing.username || '').trim().toLowerCase();

      // 1. Delete user's PRIVATE QuickLinks and detach PUBLIC QuickLinks so shared notes stay intact
      await tx.quickLink.deleteMany({ where: { userId: targetId, isPrivate: true } });
      await tx.quickLink.updateMany({
        where: { userId: targetId, isPrivate: false },
        data: { userId: null },
      });

      // 2. Delete user's PRIVATE items (including any legacy ownerId=null rows created under this exact username)
      await tx.item.deleteMany({
        where: {
          isPrivate: true,
          OR: [
            { ownerId: targetId },
            ...(uname ? [{ ownerId: null, creator: { equals: uname, mode: 'insensitive' } }] : []),
          ],
        },
      });

      // 3. Detach user's PUBLIC items so community links remain intact without dangling ownerId
      await tx.item.updateMany({
        where: { ownerId: targetId, isPrivate: false },
        data: { ownerId: null },
      });

      // 4. Scrub deleted username from all other items' sharedWith lists
      if (uname) {
        const sharedItems = await tx.item.findMany({
          where: {
            OR: buildSharedWithMatchClauses(uname),
          },
          select: { id: true, sharedWith: true },
        });

        await Promise.all(
          sharedItems.map((it) => {
            const remaining = parseSharedWithList(it.sharedWith).filter((u) => u !== uname);
            const updatedShared = remaining.length > 0 ? remaining.join(',') : null;
            return tx.item.update({
              where: { id: it.id },
              data: { sharedWith: updatedShared },
            });
          })
        );
      }

      // 5. Finally delete the user record
      await tx.user.delete({ where: { id: targetId } });
      return { username: existing.username };
    });

    if (result.error) {
      return res.status(result.errorStatus).json({ error: result.error });
    }

    return res.json({ success: true, id: targetId, message: `Pengguna @${result.username} berhasil dihapus.` });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  USER_PUBLIC_SELECT,
  createUserByAdmin,
  resetUserPasswordByAdmin,
  deleteUserByAdmin,
};
