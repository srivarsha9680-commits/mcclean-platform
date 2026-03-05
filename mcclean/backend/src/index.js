require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const path = require('path');
const jwt = require('jsonwebtoken');
const db = require('./db');

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    methods: ['GET', 'POST'],
    credentials: true
  }
});

// ── Security & Middleware ──────────────────────────────────────────
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(compression());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 100, standardHeaders: true });
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 10 });
app.use('/api/', limiter);
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);

// Static uploads
const UPLOAD_DIR = process.env.UPLOAD_DIR || '/app/uploads';
app.use('/uploads', express.static(UPLOAD_DIR));

// ── Routes ────────────────────────────────────────────────────────
app.use('/api/auth', require('./routes/auth'));
app.use('/api/bookings', require('./routes/bookings'));
app.use('/api/cleaners', require('./routes/cleaners'));
app.use('/api/messages', require('./routes/messages'));
app.use('/api/reviews', require('./routes/reviews'));
app.use('/api/uploads', require('./routes/uploads'));
app.use('/api/notifications', require('./routes/notifications'));

app.get('/api/health', (req, res) => res.json({ status: 'ok', ts: new Date() }));

// ── Socket.io ─────────────────────────────────────────────────────
io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth.token;
    if (!token) return next(new Error('No token'));
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const result = await db.query('SELECT id, role, first_name, last_name FROM users WHERE id = $1', [payload.userId]);
    if (!result.rows[0]) return next(new Error('User not found'));
    socket.user = result.rows[0];
    next();
  } catch (e) {
    next(new Error('Authentication error'));
  }
});

io.on('connection', (socket) => {
  console.log(`User connected: ${socket.user.id}`);
  socket.join(`user:${socket.user.id}`);

  // Join conversation room
  socket.on('join_conversation', (conversationId) => {
    socket.join(`conv:${conversationId}`);
  });

  // Send message via socket
  socket.on('send_message', async (data) => {
    const { conversation_id, content } = data;
    try {
      const conv = await db.query(
        'SELECT * FROM conversations WHERE id = $1 AND (customer_id = $2 OR cleaner_id = $2)',
        [conversation_id, socket.user.id]
      );
      if (!conv.rows[0]) return;

      const msg = await db.query(
        `INSERT INTO messages (conversation_id, sender_id, content)
         VALUES ($1, $2, $3) RETURNING *`,
        [conversation_id, socket.user.id, content.trim()]
      );

      const full = await db.query(
        `SELECT m.*, u.first_name, u.last_name, u.avatar_url
         FROM messages m JOIN users u ON u.id = m.sender_id WHERE m.id = $1`,
        [msg.rows[0].id]
      );

      io.to(`conv:${conversation_id}`).emit('new_message', full.rows[0]);

      // Notify recipient
      const c = conv.rows[0];
      const recipientId = socket.user.id === c.customer_id ? c.cleaner_id : c.customer_id;
      io.to(`user:${recipientId}`).emit('notification', {
        type: 'message',
        from: `${socket.user.first_name} ${socket.user.last_name}`,
        preview: content.substring(0, 80)
      });
    } catch (err) {
      socket.emit('error', 'Failed to send message');
    }
  });

  // Cleaner location update
  socket.on('update_location', async (data) => {
    const { booking_id, latitude, longitude } = data;
    try {
      await db.query(
        `UPDATE bookings SET cleaner_lat = $1, cleaner_lng = $2, cleaner_last_seen = NOW()
         WHERE id = $3 AND cleaner_id = $4`,
        [latitude, longitude, booking_id, socket.user.id]
      );
      const booking = await db.query('SELECT customer_id FROM bookings WHERE id = $1', [booking_id]);
      if (booking.rows[0]) {
        io.to(`user:${booking.rows[0].customer_id}`).emit('cleaner_location', {
          booking_id, latitude, longitude
        });
      }
    } catch (e) {}
  });

  socket.on('disconnect', () => {
    console.log(`User disconnected: ${socket.user.id}`);
  });
});

// ── Start ─────────────────────────────────────────────────────────
const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`✅ McClean API running on port ${PORT}`);
});

module.exports = { app, io };
