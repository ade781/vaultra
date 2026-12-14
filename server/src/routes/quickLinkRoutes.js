const express = require('express');
const router = express.Router();
const quickLinkController = require('../controllers/quickLinkController');
const { optionalAuth, requireAuth } = require('../middlewares/auth');
const { writeRateLimit } = require('../middlewares/rateLimit');

router.get('/', optionalAuth, quickLinkController.getQuickLinks);
router.post('/', writeRateLimit, optionalAuth, quickLinkController.createQuickLink);
router.put('/:id', writeRateLimit, requireAuth, quickLinkController.updateQuickLink);
router.delete('/:id', writeRateLimit, requireAuth, quickLinkController.deleteQuickLink);

module.exports = router;
