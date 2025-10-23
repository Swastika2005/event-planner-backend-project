const Chat = require('../models/Chat');
const User = require('../models/User');

exports.accessChat = async (req, res) => {
  try {
    const userId = req.user._id.toString();
    const otherUserId = req.params.userId;

    if (userId === otherUserId) {
      return res.status(400).json({ message: "You can't start a chat with yourself." });
    }

    // --- NEW: check if otherUser is a friend ---
    const user = await User.findById(userId);
    if (!user.friends.includes(otherUserId)) {
      return res.status(403).json({ message: "You can only chat with your friends." });
    }

    // Check existing chat
    let chat = await Chat.findOne({ 
      participants: { $all: [userId, otherUserId], $size: 2 } 
    }).populate('participants', 'name email profilePic')
      .populate({ path: 'lastMessage', populate: { path: 'sender', select: 'name email' } });

    if (chat) return res.json(chat);

    // Create new chat
    chat = await Chat.create({ participants: [userId, otherUserId] });
    chat = await Chat.findById(chat._id).populate('participants', 'name email profilePic');

    return res.status(201).json(chat);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: err.message });
  }
};
