const express = require('express');
const pool = require('./db');
const { authMiddleware } = require('./auth');
const router = express.Router();

// Get or create today's log
router.get('/today', authMiddleware, async (req, res) => {
  const today = new Date().toISOString().slice(0,10);
  try {
    const [rows] = await pool.query(
      'SELECT * FROM daily_logs WHERE user_id=? AND log_date=?', [req.user.id, today]
    );
    if (rows.length) return res.json(rows[0]);
    // If none, create one
    const [result] = await pool.query(
      'INSERT INTO daily_logs (user_id, log_date) VALUES (?, ?)', [req.user.id, today]
    );
    const [newLogRows] = await pool.query('SELECT * FROM daily_logs WHERE id=?', [result.insertId]);
    res.json(newLogRows[0]);
  } catch (err) { res.status(500).json({error:'Log fetch error'}); }
});

// Update today's log
router.post('/today', authMiddleware, async (req, res) => {
  const today = new Date().toISOString().slice(0,10);
  const { calories_consumed, protein, carbs, fats, water_ml, activity } = req.body;
  try {
    // Ensures a daily log exists already
    const [rows] = await pool.query(
      'SELECT id FROM daily_logs WHERE user_id=? AND log_date=?', [req.user.id, today]
    );
    if (!rows.length) return res.status(400).json({error:'Daily log missing'});
    await pool.query(
      'UPDATE daily_logs SET calories_consumed=?, protein=?, carbs=?, fats=?, water_ml=?, activity=? WHERE id=?',
      [calories_consumed, protein, carbs, fats, water_ml, activity, rows[0].id]
    );
    res.json({success:true});
  } catch (err) { res.status(500).json({error:'Log update error'}); }
});

module.exports = router;
