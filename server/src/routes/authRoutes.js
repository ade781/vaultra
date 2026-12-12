const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const adminUserController = require('../controllers/adminUserController');
const {
  requireAuth,
  requireAuthAllowInitial,
  requireAdmin,
  requireAdminAllowInitial,
} = require('../middlewares/auth');
const { authRateLimit, writeRateLimit } = require('../middlewares/rateLimit');

router.post('/register', authRateLimit, authController.register);
router.post('/login', authRateLimit, authController.login);
router.get('/me', requireAuthAllowInitial, authController.getMe);
router.put('/me', writeRateLimit, requireAuth, authController.updateMe);
router.get('/users', requireAuth, authController.getUsers);
router.post(
  '/replace-initial-admin',
  authRateLimit,
  requireAuthAllowInitial,
  requireAdminAllowInitial,
  authController.replaceInitialAdmin
);

// Admin User Management
router.post('/users', writeRateLimit, requireAuth, requireAdmin, adminUserController.createUserByAdmin);
router.patch('/users/:id/password', writeRateLimit, requireAuth, requireAdmin, adminUserController.resetUserPasswordByAdmin);
router.delete('/users/:id', writeRateLimit, requireAuth, requireAdmin, adminUserController.deleteUserByAdmin);

module.exports = router;
