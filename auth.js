const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('./db');

const JWT_SECRET = 'fitplate_secret'; // Change in production!
const router = express.Router();

// Register
router.post('/register', async (req, res) => {
  const { email, password, name } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password required.' });
  }
  try {
    const [exist] = await pool.query('SELECT id FROM users WHERE email=?', [email]);
    if (exist.length) return res.status(409).json({ error: 'User exists.' });
    const hash = await bcrypt.hash(password, 10);
    await pool.query('INSERT INTO users (email, password_hash, name) VALUES (?, ?, ?)', [email, hash, name || '']);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Registration error.' });
  }
});

// Login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password required.' });
  }
  try {
    const [rows] = await pool.query('SELECT id, password_hash, name FROM users WHERE email=?', [email]);
    if (!rows.length) return res.status(401).json({ error: 'Invalid credentials.' });
    const user = rows[0];
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) return res.status(401).json({ error: 'Invalid credentials.' });
    const token = jwt.sign({ id: user.id, email }, JWT_SECRET, { expiresIn: '2h' });
    res.json({ token, name: user.name });
  } catch (err) {
    res.status(500).json({ error: 'Login error.' });
  }
});

// Google OAuth login (demo/simulated for now - can be enhanced with real Google OAuth)
router.post('/google', async (req, res) => {
  // For demo purposes, this simulates Google OAuth
  // In production, you would:
  // 1. Verify the Google ID token from the client
  // 2. Extract user info from Google
  // 3. Create or find user in database
  // 4. Return JWT token
  
  try {
    const { credential, email, name, google_id, access_token } = req.body;
    
    // If we have credential (ID token), we could verify it with Google
    // For now, we trust the client-side decoded data
    // In production: verify credential with Google's token verification endpoint
    
    let userEmail = email;
    let userName = name;
    let userGoogleId = google_id;
    
    // If we have access_token, fetch user info from Google
    if (access_token) {
      try {
        const https = require('https');
        const url = require('url');
        const userInfoUrl = 'https://www.googleapis.com/oauth2/v2/userinfo';
        
        // Simple fetch using https module
        const response = await new Promise((resolve, reject) => {
          const req = https.get(userInfoUrl, {
            headers: { 'Authorization': `Bearer ${access_token}` }
          }, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => resolve({ ok: res.statusCode === 200, data: JSON.parse(data) }));
          });
          req.on('error', reject);
        });
        
        if (response.ok) {
          userEmail = response.data.email || userEmail;
          userName = response.data.name || userName;
          userGoogleId = response.data.id || userGoogleId;
        }
      } catch (fetchError) {
        console.log('Could not fetch from Google API, using provided data');
      }
    }
    
    if (!userEmail) {
      return res.status(400).json({ error: 'Email required from Google account.' });
    }
    
    // Check if user exists
    const [existing] = await pool.query('SELECT id, name, email FROM users WHERE email=?', [userEmail]);
    
    let user;
    if (existing.length > 0) {
      user = existing[0];
      // Update name if different and from Google
      if (userName && userName !== user.name) {
        await pool.query('UPDATE users SET name=? WHERE id=?', [userName, user.id]);
        user.name = userName;
      }
    } else {
      // Create new user with Google account
      const hash = await bcrypt.hash('google_' + Date.now() + userEmail, 10);
      const [result] = await pool.query(
        'INSERT INTO users (email, password_hash, name) VALUES (?, ?, ?)',
        [userEmail, hash, userName || 'Google User']
      );
      const [newUser] = await pool.query('SELECT id, name, email FROM users WHERE id=?', [result.insertId]);
      user = newUser[0];
    }
    
    const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '2h' });
    res.json({ 
      token, 
      user: { 
        id: user.id, 
        name: user.name, 
        email: user.email,
        google_id: userGoogleId
      } 
    });
  } catch (err) {
    console.error('Google auth error:', err);
    res.status(500).json({ error: 'Google authentication error.' });
  }
});

function authMiddleware(req, res, next) {
  const auth = req.headers['authorization'];
  if(!auth || !auth.startsWith('Bearer ')) return res.status(401).json({error:'Unauthorized'});
  const token = auth.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) { res.status(401).json({error:'Invalid token'}); }
}

module.exports = router;
module.exports.authMiddleware = authMiddleware;
