const express = require('express');
const router = express.Router();
const protect = require('../middleware/authMiddleware');
const { accessChat, fetchChats } = require('../controllers/chatController');

router.post('/:userId', protect, accessChat); // create/get chat with userId
router.get('/', protect, fetchChats); // get all chats for logged-in user

module.exports = router;
