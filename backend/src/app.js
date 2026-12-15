const express = require('express');
const cors = require('cors');
const { env } = require('./config/env');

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

module.exports = app;
