const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { allowedOrigins } = require('./config');
const { connectDB } = require('./db');
const { requireAuth } = require('./middleware/auth');
const { asyncHandler, notFound, errorHandler } = require('./middleware/errors');

const app = express();

app.set('trust proxy', 1);
app.use(helmet());
app.use(cors({ origin: allowedOrigins.length ? allowedOrigins : false }));
app.use(express.json({ limit: '50kb' }));

app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

app.get(
  '/api/health',
  asyncHandler(async (req, res) => {
    try {
      await connectDB();
      res.json({ ok: true, db: 'up' });
    } catch (err) {
      console.error('health check: database unreachable', err);
      const reason = err.message === 'MONGODB_URI is not set' ? err.message : err.name;
      res.status(503).json({ ok: false, db: 'down', reason });
    }
  })
);

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many attempts. Try again in a few minutes.' },
});

const withDb = asyncHandler(async (req, res, next) => {
  await connectDB();
  next();
});

app.use('/api/auth', authLimiter, withDb, require('./routes/auth'));
app.use('/api/folders', requireAuth, withDb, require('./routes/folders'));
app.use('/api', requireAuth, withDb, require('./routes/memes'));

app.use(notFound);
app.use(errorHandler);

module.exports = app;
