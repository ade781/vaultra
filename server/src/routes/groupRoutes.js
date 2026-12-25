const express = require('express');
const router = express.Router();
const groupController = require('../controllers/groupController');
const { requireAuth } = require('../middlewares/auth');
const { authRateLimit, writeRateLimit } = require('../middlewares/rateLimit');

router.get('/', requireAuth, groupController.listGroups);
router.post('/', writeRateLimit, requireAuth, groupController.createGroup);
router.post('/join', authRateLimit, requireAuth, groupController.joinGroup);
router.get('/:id/members', requireAuth, groupController.getGroupMembers);
router.post('/:id/members', writeRateLimit, requireAuth, groupController.addGroupMember);
router.delete('/:id/members/:userId', writeRateLimit, requireAuth, groupController.removeGroupMember);
router.put('/:id', writeRateLimit, requireAuth, groupController.updateGroup);
router.delete('/:id', writeRateLimit, requireAuth, groupController.deleteGroup);

module.exports = router;
