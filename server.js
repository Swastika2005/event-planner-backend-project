const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const connectDB = require('./config/db');
const http = require('http');
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const Chat = require('./models/Chat');
const Message = require('./models/Message');
const User = require('./models/User'); // <-- added for friendship check

// Load env vars
dotenv.config();

// Connect to DB
connectDB();

// Initialize app
const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/events', require('./routes/event'));
app.use('/api/users', require('./routes/user'));
app.use('/api/chats', require('./routes/chat'));
app.use('/api/messages', require('./routes/message'));

// Simple route to test
app.get('/', (req, res) => {
  res.send('API is running...');
});

// Create HTTP server
const server = http.createServer(app);

// Setup Socket.io
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] }
});

// Online users map: userId → Set(socketIds)
const onlineUsers = new Map();

// Socket auth middleware
io.use((socket, next) => {
  try {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error('Authentication error: token missing'));
    const decoded = jwt.verify(token, process.env.JWT_SECRET || process.env.WT_SECRET || 'secret');
    socket.userId = decoded.id || decoded._id;
    return next();
  } catch (err) {
    console.error('Socket auth error', err);
    return next(new Error('Authentication error'));
  }
});

io.on('connection', (socket) => {
  const userId = socket.userId.toString();
  console.log('Socket connected:', userId, socket.id);

  // Track multiple sockets per user
  if (!onlineUsers.has(userId)) onlineUsers.set(userId, new Set());
  onlineUsers.get(userId).add(socket.id);

  // Join/leave chat rooms
  socket.on('joinChat', (chatId) => {
    socket.join(chatId);
    console.log(`${userId} joined chat ${chatId}`);
  });
  socket.on('leaveChat', (chatId) => socket.leave(chatId));

  // Typing indicators
  socket.on('typing', ({ chatId }) => socket.to(chatId).emit('typing', { userId }));
  socket.on('stopTyping', ({ chatId }) => socket.to(chatId).emit('stopTyping', { userId }));

  // Send message with friendship check
  socket.on('sendMessage', async ({ chatId, content }) => {
    try {
      if (!content || !content.trim()) return;

      // Fetch chat and participants
      const chat = await Chat.findById(chatId).populate('participants');
      if (!chat) return socket.emit('error', { message: 'Chat not found' });

      const senderId = socket.userId.toString();

      // --- FRIENDSHIP CHECK ---
      const recipient = chat.participants.find(p => p._id.toString() !== senderId);
      const sender = await User.findById(senderId);

      if (!sender.friends.includes(recipient._id.toString())) {
        return socket.emit('error', { message: 'You can only message your friends.' });
      }

      // Create message
      const message = await Message.create({
        chat: chatId,
        sender: senderId,
        content: content.trim(),
      });

      await Chat.findByIdAndUpdate(chatId, { lastMessage: message._id, updatedAt: Date.now() });

      const populated = await Message.findById(message._id).populate('sender', 'name email profilePic');

      io.to(chatId).emit('newMessage', populated);

      // Notify participants not in chat
      chat.participants.forEach((p) => {
        const pid = p._id.toString();
        if (pid !== senderId && onlineUsers.has(pid)) {
          onlineUsers.get(pid).forEach((sid) => {
            io.to(sid).emit('notification', { chatId, message: populated });
          });
        }
      });

    } catch (err) {
      console.error('sendMessage error', err);
      socket.emit('error', { message: 'Message send failed' });
    }
  });

  // Disconnect cleanup
  socket.on('disconnect', () => {
    const s = onlineUsers.get(userId);
    if (s) {
      s.delete(socket.id);
      if (s.size === 0) onlineUsers.delete(userId);
    }
    console.log('Socket disconnected:', userId, socket.id);
  });
});

// PORT
const PORT = process.env.PORT || 7000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
