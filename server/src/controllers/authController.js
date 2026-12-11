const bcrypt = require('bcryptjs');
const prisma = require('../prisma');
const { signToken } = require('../middlewares/auth');
const {
  LIMITS,
  parsePositiveId,
  validateUsername,
  validatePassword,
  parseSharedWithList,
} = require('../utils/validators');

const USER_PUBLIC_SELECT = {
  id: true,
  username: true,
  name: true,
  role: true,
  isInitial: true,
  createdAt: true,
};

async function register(req, res, next) {
  try {
    const { username, name, password } = req.body || {};

    const usernameCheck = validateUsername(username, { allowAdmin: false });
    if (!usernameCheck.valid) {
      return res.status(400).json({ error: usernameCheck.error });
    }
    const passwordCheck = validatePassword(password);
    if (!passwordCheck.valid) {
      return res.status(400).json({ error: passwordCheck.error });
    }

    const cleanName =
      typeof name === 'string' && name.trim() ? name.trim().slice(0, LIMITS.NAME_MAX) : null;

    const existing = await prisma.user.findUnique({
      where: { username: usernameCheck.value },
    });

    if (existing) {
      return res.status(409).json({
        error: `Username @${usernameCheck.value} sudah digunakan. Silakan pilih username lain.`,
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = await prisma.user.create({
      data: {
        username: usernameCheck.value,
        name: cleanName,
        password: hashedPassword,
        role: 'user',
        isInitial: false,
      },
      select: USER_PUBLIC_SELECT,
    });

    return res.status(201).json({
      token: signToken(newUser, hashedPassword),
      user: newUser,
    });
  } catch (error) {
    next(error);
  }
}

async function login(req, res, next) {
  try {
    const { username, password } = req.body || {};

    if (!username || typeof username !== 'string' || !username.trim()) {
      return res.status(400).json({ error: 'Username wajib diisi' });
    }
    if (!password || typeof password !== 'string' || !password.length) {
      return res.status(400).json({ error: 'Password wajib diisi' });
    }

    const cleanUsername = username.trim().toLowerCase();
    const user = await prisma.user.findUnique({
      where: { username: cleanUsername },
    });

    if (!user) {
      return res.status(401).json({ error: 'Username atau password salah' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Username atau password salah' });
    }

    return res.json({
      token: signToken(user, user.password),
      user: {
        id: user.id,
        username: user.username,
        name: user.name,
        role: user.role || 'user',
        isInitial: Boolean(user.isInitial),
      },
      isInitialAdmin: Boolean(user.isInitial && user.role === 'admin'),
    });
  } catch (error) {
    next(error);
  }
}

async function getMe(req, res, next) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: USER_PUBLIC_SELECT,
    });

    if (!user) {
      return res.status(404).json({ error: 'User tidak ditemukan' });
    }

    return res.json(user);
  } catch (error) {
    next(error);
  }
}

async function updateMe(req, res, next) {
  try {
    const authUser = req.user;
    if (!authUser || !authUser.id) {
      return res.status(401).json({ error: 'Autentikasi diperlukan. Silakan masuk terlebih dahulu.' });
    }

    const { name, currentPassword, newPassword } = req.body || {};

    const dbUser = await prisma.user.findUnique({
      where: { id: authUser.id },
    });
    if (!dbUser) {
      return res.status(404).json({ error: 'User tidak ditemukan' });
    }

    const updateData = {};

    if (name !== undefined) {
      if (typeof name !== 'string') {
        return res.status(400).json({ error: 'Nama tampilan wajib diisi' });
      }
      const cleanName = name.trim().slice(0, LIMITS.NAME_MAX);
      if (!cleanName) {
        return res.status(400).json({ error: 'Nama tampilan wajib diisi' });
      }
      updateData.name = cleanName;
    }

    if (newPassword !== undefined && newPassword !== '') {
      if (typeof currentPassword !== 'string' || !currentPassword.length) {
        return res.status(400).json({ error: 'Kata sandi saat ini wajib diisi untuk mengganti sandi' });
      }

      const isCurrentValid = await bcrypt.compare(currentPassword, dbUser.password);
      if (!isCurrentValid) {
        return res.status(400).json({ error: 'Kata sandi saat ini tidak sesuai' });
      }

      const passwordCheck = validatePassword(newPassword);
      if (!passwordCheck.valid) {
        return res.status(400).json({ error: passwordCheck.error });
      }

      updateData.password = await bcrypt.hash(newPassword, 10);
    }

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({ error: 'Tidak ada perubahan yang dikirim' });
    }

    const updatedUser = await prisma.$transaction(async (tx) => {
      const userRecord = await tx.user.update({
        where: { id: dbUser.id },
        data: updateData,
        select: USER_PUBLIC_SELECT,
      });

      if (updateData.name !== undefined) {
        await tx.item.updateMany({
          where: { ownerId: dbUser.id },
          data: { creator: updateData.name.slice(0, LIMITS.CREATOR_MAX) },
        });
      }

      return userRecord;
    });

    const publicUser = {
      ...updatedUser,
      role: updatedUser.role || 'user',
      isInitial: Boolean(updatedUser.isInitial),
    };

    const freshToken = signToken(publicUser, updateData.password || dbUser.password);

    return res.json({
      message: 'Profil akun berhasil diperbarui',
      user: publicUser,
      token: freshToken,
    });
  } catch (error) {
    next(error);
  }
}

async function getUsers(req, res, next) {
  try {
    const isAdmin = req.user?.role === 'admin' && !req.user?.isInitial;
    const users = await prisma.user.findMany({
      where: isAdmin ? undefined : { isInitial: false },
      select: isAdmin
        ? USER_PUBLIC_SELECT
        : { id: true, username: true, name: true },
      orderBy: [{ role: 'asc' }, { username: 'asc' }],
    });
    return res.json(users);
  } catch (error) {
    next(error);
  }
}

/**
 * Replace temporary initial seed admin with a new permanent admin.
 */
async function replaceInitialAdmin(req, res, next) {
  try {
    const currentUser = await prisma.user.findUnique({
      where: { id: req.user.id },
    });

    if (!currentUser || currentUser.role !== 'admin') {
      return res.status(403).json({ error: 'Hanya admin yang dapat melakukan aksi ini' });
    }
    if (!currentUser.isInitial) {
      return res.status(400).json({ error: 'Akun admin permanen sudah aktif.' });
    }

    const { newUsername, newName, newPassword } = req.body || {};

    const usernameCheck = validateUsername(newUsername, { allowAdmin: false });
    if (!usernameCheck.valid) {
      return res.status(400).json({ error: usernameCheck.error });
    }
    const passwordCheck = validatePassword(newPassword);
    if (!passwordCheck.valid) {
      return res.status(400).json({ error: passwordCheck.error });
    }

    const existing = await prisma.user.findUnique({
      where: { username: usernameCheck.value },
    });

    if (existing && existing.id !== currentUser.id) {
      return res.status(409).json({ error: `Username @${usernameCheck.value} sudah digunakan` });
    }

    const hashedNewPassword = await bcrypt.hash(newPassword, 10);
    const cleanNewName =
      typeof newName === 'string' && newName.trim()
        ? newName.trim().slice(0, LIMITS.NAME_MAX)
        : 'Administrator';

    const result = await prisma.$transaction(async (tx) => {
      let newAdmin;
      if (existing && existing.id === currentUser.id) {
        newAdmin = await tx.user.update({
          where: { id: currentUser.id },
          data: {
            username: usernameCheck.value,
            name: cleanNewName,
            password: hashedNewPassword,
            role: 'admin',
            isInitial: false,
          },
          select: USER_PUBLIC_SELECT,
        });

        await tx.item.updateMany({
          where: { ownerId: currentUser.id },
          data: { ownerId: newAdmin.id, creator: cleanNewName },
        });
        await tx.quickLink.updateMany({
          where: { userId: currentUser.id },
          data: { userId: newAdmin.id },
        });
      } else {
        newAdmin = await tx.user.create({
          data: {
            username: usernameCheck.value,
            name: cleanNewName,
            password: hashedNewPassword,
            role: 'admin',
            isInitial: false,
          },
          select: USER_PUBLIC_SELECT,
        });

        await tx.item.updateMany({
          where: { ownerId: currentUser.id },
          data: { ownerId: newAdmin.id, creator: cleanNewName },
        });
        await tx.quickLink.updateMany({
          where: { userId: currentUser.id },
          data: { userId: newAdmin.id },
        });

        await tx.user.delete({
          where: { id: currentUser.id },
        });
      }

      return newAdmin;
    });

    return res.status(201).json({
      success: true,
      message: 'Admin baru berhasil dibuat! Akun seed admin sementara telah dihapus.',
      token: signToken(result, hashedNewPassword),
      user: result,
    });
  } catch (error) {
    next(error);
  }
}

// --- Admin User Management Endpoints ---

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

    const existing = await prisma.user.findUnique({ where: { id: targetId } });
    if (!existing) {
      return res.status(404).json({ error: 'Pengguna tidak ditemukan' });
    }

    if (existing.role === 'admin') {
      const adminCount = await prisma.user.count({ where: { role: 'admin' } });
      if (adminCount <= 1) {
        return res.status(400).json({ error: 'Tidak dapat menghapus satu-satunya akun administrator.' });
      }
    }

    const uname = String(existing.username || '').trim().toLowerCase();

    await prisma.$transaction(async (tx) => {
      // 1. Delete user's QuickLinks
      await tx.quickLink.deleteMany({ where: { userId: targetId } });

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
            OR: [
              { sharedWith: { equals: uname, mode: 'insensitive' } },
              { sharedWith: { startsWith: `${uname},`, mode: 'insensitive' } },
              { sharedWith: { endsWith: `,${uname}`, mode: 'insensitive' } },
              { sharedWith: { contains: `,${uname},`, mode: 'insensitive' } },
            ],
          },
          select: { id: true, sharedWith: true },
        });

        for (const it of sharedItems) {
          const remaining = parseSharedWithList(it.sharedWith).filter((u) => u !== uname);
          const updatedShared = remaining.length > 0 ? remaining.join(',') : null;
          await tx.item.update({
            where: { id: it.id },
            data: { sharedWith: updatedShared },
          });
        }
      }

      // 5. Finally delete the user record
      await tx.user.delete({ where: { id: targetId } });
    });

    return res.json({ success: true, id: targetId, message: `Pengguna @${existing.username} berhasil dihapus.` });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  register,
  login,
  getMe,
  updateMe,
  getUsers,
  replaceInitialAdmin,
  createUserByAdmin,
  resetUserPasswordByAdmin,
  deleteUserByAdmin,
};
