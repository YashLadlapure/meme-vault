const express = require('express');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { trustProxy } = require('./config');
const { connectDB } = require('./db');
const { requireAuth, requireCsrfHeader } = require('./middleware/auth');
const { asyncHandler, notFound, errorHandler } = require('./middleware/errors');

const app = express();

// The client and API share an origin (Vercel rewrites /api to this app), so
// no CORS headers are sent and other origins cannot read responses.
app.set('trust proxy', trustProxy);
app.disable('x-powered-by');
app.use(helmet());
app.use(express.json({ limit: '20kb' }));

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

app.use(
  '/api',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 600,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: 'Too many requests. Slow down for a moment.' },
  }),
  requireCsrfHeader
);

const withDb = asyncHandler(async (req, res, next) => {
  await connectDB();
  next();
});

app.use('/api/auth', withDb, require('./routes/auth'));
app.use('/api/folders', requireAuth, withDb, require('./routes/folders'));
app.use('/api', requireAuth, withDb, require('./routes/memes'));

app.use(notFound);
app.use(errorHandler);

module.exports = app;
