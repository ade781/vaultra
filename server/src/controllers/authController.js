const bcrypt = require('bcryptjs');
const prisma = require('../prisma');
const { signToken } = require('../middlewares/auth');
const {
  LIMITS,
  validateUsername,
  validatePassword,
} = require('../utils/validators');
const {
  USER_PUBLIC_SELECT,
  createUserByAdmin,
  resetUserPasswordByAdmin,
  deleteUserByAdmin,
} = require('./adminUserController');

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
      const isSameRecord = Boolean(existing && existing.id === currentUser.id);
      const adminData = {
        username: usernameCheck.value,
        name: cleanNewName,
        password: hashedNewPassword,
        role: 'admin',
        isInitial: false,
      };

      const newAdmin = isSameRecord
        ? await tx.user.update({
            where: { id: currentUser.id },
            data: adminData,
            select: USER_PUBLIC_SELECT,
          })
        : await tx.user.create({
            data: adminData,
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

      if (!isSameRecord) {
        await tx.user.delete({ where: { id: currentUser.id } });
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
