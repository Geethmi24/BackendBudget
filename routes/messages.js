const express = require('express');
const router = express.Router();
const controller = require('../controllers/messageController');

router.get('/:userId', controller.getUserMessages);
router.patch('/:id/read', controller.markAsRead);

module.exports = router;
