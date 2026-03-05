const router = require('express').Router();
const { body, query: qv, validationResult } = require('express-validator');
const db = require('../db');
const { authenticate, requireRole } = require('../middleware/auth');

// Create booking (customer)
router.post('/', authenticate, requireRole('customer'), [
  body('cleaner_id').isUUID(),
  body('service_id').isUUID(),
  body('scheduled_at').isISO8601(),
  body('duration_hours').isFloat({ min: 1 }),
  body('address').notEmpty(),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const { cleaner_id, service_id, scheduled_at, duration_hours, address, latitude, longitude, city, notes } = req.body;
  try {
    // Get cleaner's rate
    const svcResult = await db.query(
      `SELECT COALESCE(cs.custom_rate, cp.hourly_rate, s.base_price_per_hour) as rate
       FROM services s
       JOIN cleaner_profiles cp ON cp.user_id = $1
       LEFT JOIN cleaner_services cs ON cs.cleaner_id = cp.id AND cs.service_id = s.id
       WHERE s.id = $2`,
      [cleaner_id, service_id]
    );
    const rate = svcResult.rows[0]?.rate || 25;
    const total_price = (parseFloat(rate) * parseFloat(duration_hours)).toFixed(2);

    const result = await db.query(
      `INSERT INTO bookings (customer_id, cleaner_id, service_id, scheduled_at, duration_hours, address, latitude, longitude, city, notes, total_price)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING *`,
      [req.user.id, cleaner_id, service_id, scheduled_at, duration_hours, address, latitude, longitude, city, notes, total_price]
    );
    const booking = result.rows[0];

    // Create conversation
    await db.query(
      `INSERT INTO conversations (booking_id, customer_id, cleaner_id) VALUES ($1, $2, $3)`,
      [booking.id, req.user.id, cleaner_id]
    );

    // Notify cleaner
    await db.query(
      `INSERT INTO notifications (user_id, type, title, body, data) VALUES ($1, $2, $3, $4, $5)`,
      [cleaner_id, 'new_booking', 'New Booking Request', `You have a new booking request for ${new Date(scheduled_at).toLocaleDateString()}`, JSON.stringify({ booking_id: booking.id })]
    );

    res.status(201).json(booking);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create booking' });
  }
});

// List bookings (for current user)
router.get('/', authenticate, async (req, res) => {
  const { status, page = 1, limit = 10 } = req.query;
  const offset = (page - 1) * limit;
  try {
    let whereClause = req.user.role === 'customer' ? 'b.customer_id = $1' : 'b.cleaner_id = $1';
    const params = [req.user.id];

    if (status) {
      whereClause += ` AND b.status = $${params.length + 1}`;
      params.push(status);
    }

    const result = await db.query(
      `SELECT b.*, s.name as service_name, s.icon as service_icon,
              cu.first_name || ' ' || cu.last_name as customer_name, cu.avatar_url as customer_avatar,
              cl.first_name || ' ' || cl.last_name as cleaner_name, cl.avatar_url as cleaner_avatar,
              cp.avg_rating as cleaner_rating
       FROM bookings b
       JOIN services s ON s.id = b.service_id
       JOIN users cu ON cu.id = b.customer_id
       JOIN users cl ON cl.id = b.cleaner_id
       LEFT JOIN cleaner_profiles cp ON cp.user_id = b.cleaner_id
       WHERE ${whereClause}
       ORDER BY b.created_at DESC
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset]
    );

    const countResult = await db.query(
      `SELECT COUNT(*) FROM bookings b WHERE ${whereClause}`,
      [req.user.id, ...(status ? [status] : [])]
    );

    res.json({
      bookings: result.rows,
      total: parseInt(countResult.rows[0].count),
      page: parseInt(page),
      pages: Math.ceil(countResult.rows[0].count / limit)
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch bookings' });
  }
});

// Get single booking
router.get('/:id', authenticate, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT b.*, s.name as service_name, s.icon as service_icon,
              cu.first_name || ' ' || cu.last_name as customer_name, cu.avatar_url as customer_avatar, cu.phone as customer_phone,
              cl.first_name || ' ' || cl.last_name as cleaner_name, cl.avatar_url as cleaner_avatar, cl.phone as cleaner_phone,
              cp.avg_rating as cleaner_rating, cp.is_insured, cp.is_background_checked,
              conv.id as conversation_id
       FROM bookings b
       JOIN services s ON s.id = b.service_id
       JOIN users cu ON cu.id = b.customer_id
       JOIN users cl ON cl.id = b.cleaner_id
       LEFT JOIN cleaner_profiles cp ON cp.user_id = b.cleaner_id
       LEFT JOIN conversations conv ON conv.booking_id = b.id
       WHERE b.id = $1 AND (b.customer_id = $2 OR b.cleaner_id = $2)`,
      [req.params.id, req.user.id]
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Booking not found' });

    // Get photos
    const photos = await db.query(
      'SELECT * FROM booking_photos WHERE booking_id = $1 ORDER BY created_at',
      [req.params.id]
    );
    result.rows[0].photos = photos.rows;

    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch booking' });
  }
});

// Update booking status
router.patch('/:id/status', authenticate, [
  body('status').isIn(['confirmed', 'in_progress', 'completed', 'cancelled'])
], async (req, res) => {
  const { status } = req.body;
  try {
    const booking = await db.query(
      'SELECT * FROM bookings WHERE id = $1', [req.params.id]
    );
    if (!booking.rows[0]) return res.status(404).json({ error: 'Not found' });

    const b = booking.rows[0];
    const isCleaner = req.user.id === b.cleaner_id;
    const isCustomer = req.user.id === b.customer_id;

    // Permission check
    if (status === 'confirmed' && !isCleaner) return res.status(403).json({ error: 'Only cleaner can confirm' });
    if (status === 'in_progress' && !isCleaner) return res.status(403).json({ error: 'Only cleaner can start job' });
    if (status === 'completed' && !isCleaner) return res.status(403).json({ error: 'Only cleaner can complete job' });
    if (status === 'cancelled' && !isCleaner && !isCustomer) return res.status(403).json({ error: 'Not authorized' });

    await db.query('UPDATE bookings SET status = $1 WHERE id = $2', [status, req.params.id]);

    // Notify the other party
    const notifyUserId = isCleaner ? b.customer_id : b.cleaner_id;
    const statusMessages = {
      confirmed: 'Your booking has been confirmed!',
      in_progress: 'Your cleaner has started the job',
      completed: 'Job completed!',
      cancelled: 'A booking has been cancelled'
    };
    await db.query(
      `INSERT INTO notifications (user_id, type, title, data) VALUES ($1, $2, $3, $4)`,
      [notifyUserId, `booking_${status}`, statusMessages[status], JSON.stringify({ booking_id: b.id })]
    );

    res.json({ message: 'Status updated', status });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update status' });
  }
});

// Update cleaner location (real-time tracking)
router.patch('/:id/location', authenticate, requireRole('cleaner'), async (req, res) => {
  const { latitude, longitude } = req.body;
  try {
    await db.query(
      `UPDATE bookings SET cleaner_lat = $1, cleaner_lng = $2, cleaner_last_seen = NOW()
       WHERE id = $3 AND cleaner_id = $4`,
      [latitude, longitude, req.params.id, req.user.id]
    );
    res.json({ message: 'Location updated' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update location' });
  }
});

module.exports = router;
