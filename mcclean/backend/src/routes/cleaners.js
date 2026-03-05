const router = require('express').Router();
const db = require('../db');
const { authenticate } = require('../middleware/auth');

// Search cleaners
router.get('/search', async (req, res) => {
  const { service_id, city, lat, lng, page = 1, limit = 12, sort = 'rating' } = req.query;
  const offset = (page - 1) * limit;

  try {
    let params = [];
    let conditions = ['cp.is_available = true', 'u.is_active = true'];

    if (service_id) {
      conditions.push(`EXISTS (SELECT 1 FROM cleaner_services cs WHERE cs.cleaner_id = cp.id AND cs.service_id = $${params.length + 1})`);
      params.push(service_id);
    }

    if (city) {
      conditions.push(`LOWER(cp.city) LIKE $${params.length + 1}`);
      params.push(`%${city.toLowerCase()}%`);
    }

    const whereClause = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';
    const sortMap = {
      rating: 'cp.avg_rating DESC',
      price: 'cp.hourly_rate ASC',
      jobs: 'cp.total_jobs DESC'
    };
    const orderBy = sortMap[sort] || sortMap.rating;

    const result = await db.query(
      `SELECT u.id, u.first_name, u.last_name, u.avatar_url,
              cp.bio, cp.hourly_rate, cp.avg_rating, cp.total_reviews,
              cp.total_jobs, cp.is_insured, cp.is_background_checked, cp.city,
              ARRAY_AGG(DISTINCT s.name) FILTER (WHERE s.id IS NOT NULL) as services
       FROM cleaner_profiles cp
       JOIN users u ON u.id = cp.user_id
       LEFT JOIN cleaner_services cs2 ON cs2.cleaner_id = cp.id
       LEFT JOIN services s ON s.id = cs2.service_id
       ${whereClause}
       GROUP BY u.id, u.first_name, u.last_name, u.avatar_url,
                cp.bio, cp.hourly_rate, cp.avg_rating, cp.total_reviews,
                cp.total_jobs, cp.is_insured, cp.is_background_checked, cp.city
       ORDER BY ${orderBy}
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset]
    );

    res.json({ cleaners: result.rows, page: parseInt(page) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Search failed' });
  }
});

// Get cleaner profile
router.get('/:id', async (req, res) => {
  try {
    const result = await db.query(
      `SELECT u.id, u.first_name, u.last_name, u.avatar_url, u.created_at as member_since,
              cp.bio, cp.hourly_rate, cp.avg_rating, cp.total_reviews, cp.total_jobs,
              cp.is_insured, cp.is_background_checked, cp.city, cp.service_radius_km, cp.is_available,
              COALESCE(
                JSON_AGG(DISTINCT jsonb_build_object('id', s.id, 'name', s.name, 'icon', s.icon,
                  'rate', COALESCE(cs.custom_rate, cp.hourly_rate)))
                FILTER (WHERE s.id IS NOT NULL), '[]'
              ) as services
       FROM cleaner_profiles cp
       JOIN users u ON u.id = cp.user_id
       LEFT JOIN cleaner_services cs ON cs.cleaner_id = cp.id
       LEFT JOIN services s ON s.id = cs.service_id
       WHERE u.id = $1 AND u.is_active = true
       GROUP BY u.id, u.first_name, u.last_name, u.avatar_url, u.created_at,
                cp.bio, cp.hourly_rate, cp.avg_rating, cp.total_reviews, cp.total_jobs,
                cp.is_insured, cp.is_background_checked, cp.city, cp.service_radius_km, cp.is_available`,
      [req.params.id]
    );

    if (!result.rows[0]) return res.status(404).json({ error: 'Cleaner not found' });

    // Get recent reviews
    const reviews = await db.query(
      `SELECT r.rating, r.comment, r.created_at, u.first_name, u.last_name, u.avatar_url
       FROM reviews r
       JOIN users u ON u.id = r.reviewer_id
       WHERE r.reviewee_id = $1 ORDER BY r.created_at DESC LIMIT 10`,
      [req.params.id]
    );
    result.rows[0].reviews = reviews.rows;

    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch cleaner' });
  }
});

// All services
router.get('/services/all', async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM services WHERE is_active = true ORDER BY name');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch services' });
  }
});

module.exports = router;
