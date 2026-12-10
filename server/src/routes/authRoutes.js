const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { requireAuth, requireAdmin } = require('../middlewares/auth');
const { authRateLimit, writeRateLimit } = require('../middlewares/rateLimit');

router.post('/register', authRateLimit, authController.register);
router.post('/login', authRateLimit, authController.login);
router.get('/me', requireAuth, authController.getMe);
router.put('/me', writeRateLimit, requireAuth, authController.updateMe);
router.get('/users', requireAuth, authController.getUsers);
router.post('/replace-initial-admin', authRateLimit, requireAuth, requireAdmin, authController.replaceInitialAdmin);

// Admin User Management
router.post('/users', writeRateLimit, requireAuth, requireAdmin, authController.createUserByAdmin);
router.patch('/users/:id/password', writeRateLimit, requireAuth, requireAdmin, authController.resetUserPasswordByAdmin);
router.delete('/users/:id', writeRateLimit, requireAuth, requireAdmin, authController.deleteUserByAdmin);

module.exports = router;
