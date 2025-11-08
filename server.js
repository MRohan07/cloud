// NutriFit Express backend
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const app = express();
const authRoutes = require('./auth');
const userRoutes = require('./user');
app.use('/api/user', userRoutes);
const logRoutes = require('./log');
app.use('/api/log', logRoutes);
const mealsRoutes = require('./meals');
app.use('/api/meals', mealsRoutes);
const ordersRoutes = require('./orders');
app.use('/api/orders', ordersRoutes);

app.use(cors());
app.use(helmet());
app.use(express.json());
app.use('/api/auth', authRoutes);

// TODO: connect to MySQL & configure auth, routes

app.get('/api', (req, res) => {
  res.json({ message: 'NutriFit API running.' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server started on port ${PORT}`);
});
