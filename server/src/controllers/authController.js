const prisma = require('../prisma');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'vaultra_jwt_secret_wood_key_2026';

function signToken(user) {
  return jwt.sign(
    {
      id: user.id,
      username: user.username,
      name: user.name,
      role: user.role || 'user',
      isInitial: Boolean(user.isInitial),
    },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

const USERNAME_PATTERN = /^[a-z0-9._-]+$/;

async function register(req, res, next) {
  try {
    const { username, name, password } = req.body || {};

    if (!username || typeof username !== 'string' || !username.trim()) {
      return res.status(400).json({ error: 'Username wajib diisi' });
    }

    const cleanUsername = username.trim().toLowerCase();
    if (cleanUsername.length < 3 || cleanUsername.length > 30) {
      return res.status(400).json({ error: 'Username harus terdiri dari 3 hingga 30 karakter' });
    }
    if (!USERNAME_PATTERN.test(cleanUsername)) {
      return res.status(400).json({
        error: 'Username hanya boleh berisi huruf kecil, angka, titik (.), garis bawah (_), atau tanda hubung (-)',
      });
    }
    if (cleanUsername === 'admin') {
      return res.status(400).json({ error: 'Username "admin" dicadangkan oleh sistem' });
    }

    if (!password || typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ error: 'Kata sandi minimal 6 karakter' });
    }
    if (password.length > 128) {
      return res.status(400).json({ error: 'Kata sandi maksimal 128 karakter' });
    }

    const cleanName =
      typeof name === 'string' && name.trim() ? name.trim().slice(0, 60) : null;

    const existing = await prisma.user.findUnique({
      where: { username: cleanUsername },
    });

    if (existing) {
      return res.status(409).json({
        error: `Username @${cleanUsername} sudah digunakan. Silakan pilih username lain.`,
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = await prisma.user.create({
      data: {
        username: cleanUsername,
        name: cleanName,
        password: hashedPassword,
        role: 'user',
        isInitial: false,
      },
    });

    const token = signToken(newUser);

    return res.status(201).json({
      token,
      user: {
        id: newUser.id,
        username: newUser.username,
        name: newUser.name,
        role: newUser.role,
        isInitial: false,
      },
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

    const token = signToken(user);

    return res.json({
      token,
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
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Token tidak ditemukan' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, JWT_SECRET);

    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: {
        id: true,
        username: true,
        name: true,
        role: true,
        isInitial: true,
        createdAt: true,
      },
    });

    if (!user) {
      return res.status(404).json({ error: 'User tidak ditemukan' });
    }

    return res.json(user);
  } catch (error) {
    return res.status(401).json({ error: 'Sesi kedaluwarsa atau token tidak valid' });
  }
}

async function getUsers(req, res, next) {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        username: true,
        name: true,
        role: true,
        isInitial: true,
        createdAt: true,
      },
      orderBy: [
        { role: 'asc' },
        { username: 'asc' },
      ],
    });
    return res.json(users);
  } catch (error) {
    next(error);
  }
}

/**
 * Replace temporary initial seed admin with a new permanent admin.
 * When the new admin is created, the temporary seed admin is deleted immediately.
 */
async function replaceInitialAdmin(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Autentikasi admin diperlukan' });
    }

    const token = authHeader.split(' ')[1];
    let decoded;
    try {
      decoded = jwt.verify(token, JWT_SECRET);
    } catch {
      return res.status(401).json({ error: 'Sesi kedaluwarsa atau token tidak valid' });
    }

    const currentUser = await prisma.user.findUnique({
      where: { id: decoded.id },
    });

    if (!currentUser || currentUser.role !== 'admin') {
      return res.status(403).json({ error: 'Hanya admin yang dapat melakukan aksi ini' });
    }

    const { newUsername, newName, newPassword } = req.body || {};

    if (!newUsername || typeof newUsername !== 'string' || !newUsername.trim()) {
      return res.status(400).json({ error: 'Username admin baru wajib diisi' });
    }
    const cleanNewUsername = newUsername.trim().toLowerCase();

    if (cleanNewUsername.length < 3) {
      return res.status(400).json({ error: 'Username minimal 3 karakter' });
    }

    if (!newPassword || typeof newPassword !== 'string' || newPassword.length < 6) {
      return res.status(400).json({ error: 'Password baru minimal 6 karakter' });
    }

    // Check if new username already taken by another active user
    const existing = await prisma.user.findUnique({
      where: { username: cleanNewUsername },
    });

    if (existing && existing.id !== currentUser.id) {
      return res.status(400).json({ error: `Username @${cleanNewUsername} sudah digunakan` });
    }

    const hashedNewPassword = await bcrypt.hash(newPassword, 10);
    const cleanNewName = typeof newName === 'string' && newName.trim() ? newName.trim() : 'Administrator';

    // Transaction: Create new admin and delete the temporary initial seed admin
    const result = await prisma.$transaction(async (tx) => {
      // 1. Create or update the new admin
      let newAdmin;
      if (existing && existing.id === currentUser.id) {
        // If current user is just updating themselves to non-initial
        newAdmin = await tx.user.update({
          where: { id: currentUser.id },
          data: {
            username: cleanNewUsername,
            name: cleanNewName,
            password: hashedNewPassword,
            role: 'admin',
            isInitial: false,
          },
        });
      } else {
        newAdmin = await tx.user.create({
          data: {
            username: cleanNewUsername,
            name: cleanNewName,
            password: hashedNewPassword,
            role: 'admin',
            isInitial: false,
          },
        });

        // 2. Immediately delete the temporary initial seed admin
        await tx.user.delete({
          where: { id: currentUser.id },
        });
      }

      return newAdmin;
    });

    const newToken = signToken(result);

    return res.status(201).json({
      success: true,
      message: 'Admin baru berhasil dibuat! Akun seed admin sementara telah dihapus.',
      token: newToken,
      user: {
        id: result.id,
        username: result.username,
        name: result.name,
        role: result.role,
        isInitial: false,
      },
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  register,
  login,
  getMe,
  getUsers,
  replaceInitialAdmin,
};