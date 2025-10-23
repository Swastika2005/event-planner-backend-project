const User = require('../models/User');

// Send a friend request
const sendFriendRequest = async (req, res) => {
  try {
    const senderId = req.user._id;
    const receiverId = req.params.id;

    if (senderId.toString() === receiverId) {
      return res.status(400).json({ message: "You can't send a request to yourself" });
    }

    const receiver = await User.findById(receiverId);
    if (!receiver) return res.status(404).json({ message: 'User not found' });

    if (receiver.friendRequests.includes(senderId)) {
      return res.status(400).json({ message: 'Friend request already sent' });
    }

    if (receiver.friends.includes(senderId)) {
      return res.status(400).json({ message: 'User is already your friend' });
    }

    receiver.friendRequests.push(senderId);
    await receiver.save();

    res.status(200).json({ message: 'Friend request sent' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Accept a friend request
const acceptFriendRequest = async (req, res) => {
  try {
    const userId = req.user._id;
    const requesterId = req.params.id;

    const user = await User.findById(userId);
    const requester = await User.findById(requesterId);

    if (!user || !requester) return res.status(404).json({ message: 'User not found' });
    if (!user.friendRequests.includes(requesterId)) {
      return res.status(400).json({ message: 'No friend request from this user' });
    }

    // Add each other as friends
    user.friends.push(requesterId);
    requester.friends.push(userId);

    // Remove request
    user.friendRequests = user.friendRequests.filter(id => id.toString() !== requesterId);

    await user.save();
    await requester.save();

    res.status(200).json({ message: 'Friend request accepted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Get friend list
const getFriendList = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate('friends', 'name email profilePic');
    res.status(200).json(user.friends);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { sendFriendRequest, acceptFriendRequest, getFriendList };
