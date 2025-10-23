const express = require('express');
const router = express.Router();
const protect = require('../middleware/authMiddleware');
const {
  sendFriendRequest,
  acceptFriendRequest,
  getFriendList
} = require('../controllers/userController');

// Send friend request
router.post('/friend-request/:id', protect, sendFriendRequest);

// Accept friend request
router.post('/accept-request/:id', protect, acceptFriendRequest);

// Get friend list
router.get('/friends', protect, getFriendList);

module.exports = router;
