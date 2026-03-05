const router = require('express').Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const db = require('../db');
const { authenticate } = require('../middleware/auth');

const UPLOAD_DIR = process.env.UPLOAD_DIR || '/app/uploads';

// Ensure upload directory exists
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(UPLOAD_DIR, req.params.type || 'misc');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${uuidv4()}${ext}`);
  }
});

const fileFilter = (req, file, cb) => {
  const allowed = ['.jpg', '.jpeg', '.png', '.webp'];
  const ext = path.extname(file.originalname).toLowerCase();
  cb(null, allowed.includes(ext));
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB
});

// Upload avatar
router.post('/avatar', authenticate, upload.single('avatar'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  const url = `/uploads/misc/${req.file.filename}`;
  await db.query('UPDATE users SET avatar_url = $1 WHERE id = $2', [url, req.user.id]);
  res.json({ url });
});

// Upload booking photo
router.post('/booking/:booking_id/:type', authenticate, upload.single('photo'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  const { booking_id, type } = req.params;
  if (!['before', 'after', 'issue'].includes(type)) return res.status(400).json({ error: 'Invalid type' });

  try {
    const booking = await db.query(
      'SELECT * FROM bookings WHERE id = $1 AND (customer_id = $2 OR cleaner_id = $2)',
      [booking_id, req.user.id]
    );
    if (!booking.rows[0]) return res.status(404).json({ error: 'Booking not found' });

    const url = `/uploads/${type}/${req.file.filename}`;
    const result = await db.query(
      `INSERT INTO booking_photos (booking_id, uploader_id, photo_type, url)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [booking_id, req.user.id, type, url]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Upload failed' });
  }
});

module.exports = router;
