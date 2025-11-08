const express = require('express');
const pool = require('./db');
const { authMiddleware } = require('./auth');
const router = express.Router();

// POST /api/orders { meal_id, quantity }
router.post('/', authMiddleware, async (req, res) => {
  const { meal_id, quantity } = req.body;
  if (!meal_id || !quantity) return res.status(400).json({error:'Meal/qty required'});
  try {
    // Insert into orders
    await pool.query('INSERT INTO orders (user_id, meal_id, quantity) VALUES (?, ?, ?)', [req.user.id, meal_id, quantity]);
    // Fetch meal nutrition to log
    const [meals] = await pool.query('SELECT calories, protein, carbs, fats FROM meals WHERE id=?', [meal_id]);
    if (!meals.length) return res.status(400).json({error:'Meal not found'});
    // Update user's today log
    const today = new Date().toISOString().slice(0,10);
    const [logs] = await pool.query('SELECT * FROM daily_logs WHERE user_id=? AND log_date=?', [req.user.id, today]);
    if (!logs.length) return res.status(400).json({error:'Log missing'});
    const log = logs[0];
    await pool.query('UPDATE daily_logs SET calories_consumed=?, protein=?, carbs=?, fats=? WHERE id=?', [
      (log.calories_consumed||0)+meals[0].calories*quantity,
      (log.protein||0)+meals[0].protein*quantity,
      (log.carbs||0)+meals[0].carbs*quantity,
      (log.fats||0)+meals[0].fats*quantity,
      log.id
    ]);
    res.json({success:true});
  } catch (err) {
    res.status(500).json({error:'Order error'});
  }
});

module.exports = router;
