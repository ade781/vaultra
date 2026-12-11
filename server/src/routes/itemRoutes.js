const express = require('express');
const router = express.Router();
const itemController = require('../controllers/itemController');
const { optionalAuth, requireAuth } = require('../middlewares/auth');
const { writeRateLimit } = require('../middlewares/rateLimit');

router.get('/', optionalAuth, itemController.getItems);
router.post('/import', writeRateLimit, optionalAuth, itemController.importItemsBatch);
router.get('/:id', optionalAuth, itemController.getItemById);
router.post('/', writeRateLimit, optionalAuth, itemController.createItem);
router.put('/:id', writeRateLimit, requireAuth, itemController.updateItem);
router.delete('/:id', writeRateLimit, requireAuth, itemController.deleteItem);

module.exports = router;
