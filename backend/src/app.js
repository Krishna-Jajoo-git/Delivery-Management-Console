const express = require('express');
const cors = require('cors');
const { env } = require('./config/env');
const authRoutes = require('./routes/authRoutes');
const storeRoutes = require('./routes/storeRoutes');
const orderRoutes = require('./routes/orderRoutes');
const ridersRoutes = require('./routes/ridersRoutes');
const riderSelfRoutes = require('./routes/riderSelfRoutes');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

app.use(
  cors({
    origin: env.corsOrigin,
    credentials: true,
  })
);
app.use(express.json());

app.get('/health', (_req, res) => {
  res.status(200).json({ ok: true, status: 'up' });
});

app.use('/api/auth', authRoutes);
app.use('/api/stores', storeRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/riders', ridersRoutes);
app.use('/api/rider', riderSelfRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
