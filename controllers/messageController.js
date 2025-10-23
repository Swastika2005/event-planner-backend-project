const Message = require('../models/Message');
const Chat = require('../models/Chat');

// Send a message via REST (useful for testing without sockets)
exports.sendMessage = async (req, res) => {
  try {
    const { content } = req.body;
    const { chatId } = req.params;

    if (!content || !content.trim()) return res.status(400).json({ message: 'Message cannot be empty' });

    const message = await Message.create({
      chat: chatId,
      sender: req.user._id,
      content: content.trim(),
    });

    // update chat lastMessage & updatedAt
    await Chat.findByIdAndUpdate(chatId, { lastMessage: message._id, updatedAt: Date.now() });

    const populated = await Message.findById(message._id).populate('sender', 'name email profilePic');

    res.status(201).json(populated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
};

// Get messages (paginated) for a chat
exports.getMessages = async (req, res) => {
  try {
    const { chatId } = req.params;
    const limit = Math.min(parseInt(req.query.limit) || 50, 200); // cap
    const skip = parseInt(req.query.skip) || 0;

    const messages = await Message.find({ chat: chatId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('sender', 'name email profilePic');

    // return chronological order
    res.json(messages.reverse());
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
};
