const router = require('express').Router();
const { body, validationResult } = require('express-validator');
const db = require('../db');
const { authenticate, requireRole } = require('../middleware/auth');

// Create review (customer only, after completed booking)
router.post('/', authenticate, requireRole('customer'), [
  body('booking_id').isUUID(),
  body('rating').isInt({ min: 1, max: 5 }),
  body('comment').optional().trim(),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const { booking_id, rating, comment } = req.body;
  try {
    const booking = await db.query(
      `SELECT * FROM bookings WHERE id = $1 AND customer_id = $2 AND status = 'completed'`,
      [booking_id, req.user.id]
    );
    if (!booking.rows[0]) return res.status(400).json({ error: 'Booking not found or not completed' });

    const b = booking.rows[0];
    const result = await db.query(
      `INSERT INTO reviews (booking_id, reviewer_id, reviewee_id, rating, comment)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [booking_id, req.user.id, b.cleaner_id, rating, comment]
    );

    // Update cleaner avg rating
    await db.query(
      `UPDATE cleaner_profiles SET
       avg_rating = (SELECT ROUND(AVG(rating)::numeric, 2) FROM reviews WHERE reviewee_id = $1),
       total_reviews = (SELECT COUNT(*) FROM reviews WHERE reviewee_id = $1)
       WHERE user_id = $1`,
      [b.cleaner_id]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'Already reviewed' });
    res.status(500).json({ error: 'Failed to create review' });
  }
});

// Get reviews for a user
router.get('/user/:id', async (req, res) => {
  const { page = 1, limit = 10 } = req.query;
  try {
    const result = await db.query(
      `SELECT r.rating, r.comment, r.created_at,
              u.first_name, u.last_name, u.avatar_url,
              s.name as service_name
       FROM reviews r
       JOIN users u ON u.id = r.reviewer_id
       JOIN bookings b ON b.id = r.booking_id
       JOIN services s ON s.id = b.service_id
       WHERE r.reviewee_id = $1
       ORDER BY r.created_at DESC
       LIMIT $2 OFFSET $3`,
      [req.params.id, limit, (page - 1) * limit]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch reviews' });
  }
});

module.exports = router;
