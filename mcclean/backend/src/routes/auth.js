const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const { query } = require('../db');
const { authenticate } = require('../middleware/auth');

const generateToken = (userId) =>
  jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: '7d' });

// Register
router.post('/register', [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 8 }),
  body('first_name').trim().notEmpty(),
  body('last_name').trim().notEmpty(),
  body('role').isIn(['customer', 'cleaner']),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const { email, password, first_name, last_name, role, phone } = req.body;

  try {
    const existing = await query('SELECT id FROM users WHERE email = $1', [email]);
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: 'Email already in use' });
    }

    const password_hash = await bcrypt.hash(password, 12);
    const result = await query(
      `INSERT INTO users (email, password_hash, first_name, last_name, role, phone)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, email, role, first_name, last_name`,
      [email, password_hash, first_name, last_name, role, phone || null]
    );
    const user = result.rows[0];

    // Create cleaner profile if role is cleaner
    if (role === 'cleaner') {
      await query('INSERT INTO cleaner_profiles (user_id) VALUES ($1)', [user.id]);
    }

    const token = generateToken(user.id);
    res.status(201).json({ token, user });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Registration failed' });
  }
});

// Login
router.post('/login', [
  body('email').isEmail().normalizeEmail(),
  body('password').notEmpty(),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const { email, password } = req.body;
  try {
    const result = await query(
      'SELECT id, email, password_hash, role, first_name, last_name, avatar_url, is_active FROM users WHERE email = $1',
      [email]
    );
    const user = result.rows[0];
    if (!user || !user.is_active) return res.status(401).json({ error: 'Invalid credentials' });

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) return res.status(401).json({ error: 'Invalid credentials' });

    const { password_hash, ...userWithoutPassword } = user;
    const token = generateToken(user.id);
    res.json({ token, user: userWithoutPassword });
  } catch (err) {
    res.status(500).json({ error: 'Login failed' });
  }
});

// Get current user
router.get('/me', authenticate, async (req, res) => {
  try {
    const result = await query(
      `SELECT u.id, u.email, u.role, u.first_name, u.last_name, u.phone, u.avatar_url, u.language,
              cp.id as cleaner_profile_id, cp.bio, cp.hourly_rate, cp.avg_rating,
              cp.total_reviews, cp.total_jobs, cp.is_insured, cp.is_background_checked, cp.is_available
       FROM users u
       LEFT JOIN cleaner_profiles cp ON cp.user_id = u.id
       WHERE u.id = $1`,
      [req.user.id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

// Update profile
router.put('/me', authenticate, [
  body('first_name').optional().trim().notEmpty(),
  body('last_name').optional().trim().notEmpty(),
  body('phone').optional(),
  body('language').optional().isLength({ min: 2, max: 5 }),
], async (req, res) => {
  const { first_name, last_name, phone, language } = req.body;
  try {
    await query(
      `UPDATE users SET first_name = COALESCE($1, first_name),
       last_name = COALESCE($2, last_name), phone = COALESCE($3, phone),
       language = COALESCE($4, language) WHERE id = $5`,
      [first_name, last_name, phone, language, req.user.id]
    );

    // Update cleaner profile if exists
    if (req.user.role === 'cleaner') {
      const { bio, hourly_rate, service_radius_km, city, is_available } = req.body;
      await query(
        `UPDATE cleaner_profiles SET
         bio = COALESCE($1, bio), hourly_rate = COALESCE($2, hourly_rate),
         service_radius_km = COALESCE($3, service_radius_km), city = COALESCE($4, city),
         is_available = COALESCE($5, is_available)
         WHERE user_id = $6`,
        [bio, hourly_rate, service_radius_km, city, is_available, req.user.id]
      );
    }

    res.json({ message: 'Profile updated' });
  } catch (err) {
    res.status(500).json({ error: 'Update failed' });
  }
});

// Change password
router.put('/change-password', authenticate, [
  body('current_password').notEmpty(),
  body('new_password').isLength({ min: 8 }),
], async (req, res) => {
  const { current_password, new_password } = req.body;
  try {
    const result = await query('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
    const valid = await bcrypt.compare(current_password, result.rows[0].password_hash);
    if (!valid) return res.status(400).json({ error: 'Current password is incorrect' });

    const hash = await bcrypt.hash(new_password, 12);
    await query('UPDATE users SET password_hash = $1 WHERE id = $2', [hash, req.user.id]);
    res.json({ message: 'Password changed' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to change password' });
  }
});

module.exports = router;
