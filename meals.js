const express = require('express');
const pool = require('./db');
const { authMiddleware } = require('./auth');
const router = express.Router();

// GET /api/meals?min=cal&max=cal&diet=tag -- filter by macros/diet
router.get('/', async (req, res) => {
  const { min, max, diet } = req.query;
  let q = 'SELECT * FROM meals WHERE available=1';
  const vals = [];
  if (min) { q += ' AND calories>=?'; vals.push(Number(min)); }
  if (max) { q += ' AND calories<=?'; vals.push(Number(max)); }
  if (diet) { q += ' AND dietary LIKE ?'; vals.push('%'+diet+'%'); }
  q += ' ORDER BY calories ASC';
  try {
    const [meals] = await pool.query(q, vals);
    res.json(meals);
  } catch (err) { res.status(500).json({error:'DB error'}); }
});

// POST /api/meals -- add meal (admin only, for demo any logged user for now)
router.post('/', authMiddleware, async (req, res) => {
  const { name, description, calories, protein, carbs, fats, dietary, image_url } = req.body;
  try {
    await pool.query(
      'INSERT INTO meals (name, description, calories, protein, carbs, fats, dietary, image_url) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [name, description, calories, protein, carbs, fats, dietary || '', image_url || '']
    );
    res.json({success:true});
  } catch (err) { res.status(500).json({error:'Add meal error'}); }
});

module.exports = router;
