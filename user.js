const express = require('express');
const pool = require('./db');
const { authMiddleware } = require('./auth');
const router = express.Router();

// Get user profile (weight, height, goal)
router.get('/profile', authMiddleware, async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT name, height_cm, weight_kg, goal_calories FROM users WHERE id=?',
      [req.user.id]
    );
    if(!rows.length) return res.status(404).json({error:'Profile not found'});
    res.json(rows[0]);
  } catch (err) { res.status(500).json({error:'DB error'}); }
});

// Update user profile
router.post('/profile', authMiddleware, async (req, res) => {
  const { name, height_cm, weight_kg, goal_calories } = req.body;
  try {
    await pool.query(
      'UPDATE users SET name=?, height_cm=?, weight_kg=?, goal_calories=? WHERE id=?',
      [name, height_cm, weight_kg, goal_calories, req.user.id]
    );
    res.json({success:true});
  } catch (err) { res.status(500).json({error:'Update error'}); }
});

module.exports = router;
