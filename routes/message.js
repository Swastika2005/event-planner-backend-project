const express = require('express');
const router = express.Router();
const protect = require('../middleware/authMiddleware');
const { sendMessage, getMessages } = require('../controllers/messageController');

router.post('/:chatId', protect, sendMessage); // send message via REST
router.get('/:chatId', protect, getMessages); // get messages (paginated)

module.exports = router;
