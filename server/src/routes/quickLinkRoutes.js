const express = require('express');
const router = express.Router();
const quickLinkController = require('../controllers/quickLinkController');

router.get('/', quickLinkController.getQuickLinks);
router.post('/', quickLinkController.createQuickLink);
router.put('/:id', quickLinkController.updateQuickLink);
router.delete('/:id', quickLinkController.deleteQuickLink);

module.exports = router;
