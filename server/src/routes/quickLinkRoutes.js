const express = require('express');
const router = express.Router();
const quickLinkController = require('../controllers/quickLinkController');
const { requireAuth } = require('../middlewares/auth');
const { writeRateLimit } = require('../middlewares/rateLimit');

router.get('/', requireAuth, quickLinkController.getQuickLinks);
router.post('/', writeRateLimit, requireAuth, quickLinkController.createQuickLink);
router.put('/:id', writeRateLimit, requireAuth, quickLinkController.updateQuickLink);
router.delete('/:id', writeRateLimit, requireAuth, quickLinkController.deleteQuickLink);

module.exports = router;
