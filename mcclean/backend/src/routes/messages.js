const router = require('express').Router();
const db = require('../db');
const { authenticate } = require('../middleware/auth');

// Get user's conversations
router.get('/conversations', authenticate, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT c.id, c.booking_id, c.created_at,
              b.scheduled_at, b.status as booking_status,
              s.name as service_name,
              cu.first_name || ' ' || cu.last_name as customer_name, cu.avatar_url as customer_avatar,
              cl.first_name || ' ' || cl.last_name as cleaner_name, cl.avatar_url as cleaner_avatar,
              (SELECT content FROM messages m WHERE m.conversation_id = c.id ORDER BY m.created_at DESC LIMIT 1) as last_message,
              (SELECT created_at FROM messages m WHERE m.conversation_id = c.id ORDER BY m.created_at DESC LIMIT 1) as last_message_at,
              (SELECT COUNT(*) FROM messages m WHERE m.conversation_id = c.id AND m.sender_id != $1 AND m.is_read = false) as unread_count
       FROM conversations c
       JOIN bookings b ON b.id = c.booking_id
       JOIN services s ON s.id = b.service_id
       JOIN users cu ON cu.id = c.customer_id
       JOIN users cl ON cl.id = c.cleaner_id
       WHERE c.customer_id = $1 OR c.cleaner_id = $1
       ORDER BY last_message_at DESC NULLS LAST`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch conversations' });
  }
});

// Get messages in conversation
router.get('/conversations/:id', authenticate, async (req, res) => {
  try {
    // Check access
    const conv = await db.query(
      'SELECT * FROM conversations WHERE id = $1 AND (customer_id = $2 OR cleaner_id = $2)',
      [req.params.id, req.user.id]
    );
    if (!conv.rows[0]) return res.status(404).json({ error: 'Conversation not found' });

    const messages = await db.query(
      `SELECT m.*, u.first_name, u.last_name, u.avatar_url
       FROM messages m
       JOIN users u ON u.id = m.sender_id
       WHERE m.conversation_id = $1
       ORDER BY m.created_at ASC`,
      [req.params.id]
    );

    // Mark as read
    await db.query(
      `UPDATE messages SET is_read = true
       WHERE conversation_id = $1 AND sender_id != $2`,
      [req.params.id, req.user.id]
    );

    res.json({ conversation: conv.rows[0], messages: messages.rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch messages' });
  }
});

// Send message (also handled via socket)
router.post('/conversations/:id/messages', authenticate, async (req, res) => {
  const { content } = req.body;
  if (!content?.trim()) return res.status(400).json({ error: 'Content required' });

  try {
    const conv = await db.query(
      'SELECT * FROM conversations WHERE id = $1 AND (customer_id = $2 OR cleaner_id = $2)',
      [req.params.id, req.user.id]
    );
    if (!conv.rows[0]) return res.status(404).json({ error: 'Not found' });

    const result = await db.query(
      `INSERT INTO messages (conversation_id, sender_id, content)
       VALUES ($1, $2, $3) RETURNING *`,
      [req.params.id, req.user.id, content.trim()]
    );

    const msgWithUser = await db.query(
      `SELECT m.*, u.first_name, u.last_name, u.avatar_url
       FROM messages m JOIN users u ON u.id = m.sender_id WHERE m.id = $1`,
      [result.rows[0].id]
    );

    res.status(201).json(msgWithUser.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to send message' });
  }
});

module.exports = router;
