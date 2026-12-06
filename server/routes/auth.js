const express = require('express');
const bcrypt = require('bcryptjs');
const rateLimit = require('express-rate-limit');
const { z } = require('zod');
const { User } = require('../models');
const { startSession, endSession, verifySession } = require('../middleware/auth');
const { HttpError, asyncHandler } = require('../middleware/errors');

const router = express.Router();

// A real hash to compare against when the account doesn't exist, so a login
// for an unknown email takes as long as one for a known email.
const TIMING_HASH = '$2a$12$z6ZKb.fRxrbwthUcFx79gOoVW7k4WQ5e2y3h/dH1mPMIO.xChSZ2e';

const credentialsLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many attempts. Try again in a few minutes.' },
});

// bcrypt only reads the first 72 bytes, so reject anything longer instead of truncating it quietly
const password = z
  .string()
  .min(8, 'Use at least 8 characters')
  .refine((value) => Buffer.byteLength(value, 'utf8') <= 72, 'Use a shorter password (72 bytes max)');

const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, 'Use at least 3 characters')
    .max(30, 'Use 30 characters or fewer')
    .regex(/^[A-Za-z0-9_.-]+$/, 'Letters, numbers, dots, dashes and underscores only'),
  email: z.string().trim().max(254).email('Enter a valid email address'),
  password,
});

const loginSchema = z.object({
  email: z.string().trim().max(254).email('Enter a valid email address'),
  password: z.string().min(1, 'Enter your password').max(200),
});

const publicUser = (u) => ({ id: u._id, username: u.username, email: u.email });
const caseInsensitive = { locale: 'en', strength: 2 };

router.post(
  '/register',
  credentialsLimiter,
  asyncHandler(async (req, res) => {
    const { username, email, password: plain } = registerSchema.parse(req.body);
    const lowered = email.toLowerCase();

    const taken = await User.findOne({ $or: [{ email: lowered }, { username }] })
      .collation(caseInsensitive)
      .lean();
    if (taken) throw new HttpError(409, 'An account with that email or username already exists');

    const user = await User.create({
      username,
      email: lowered,
      password: await bcrypt.hash(plain, 12),
    });
    startSession(res, user);
    res.status(201).json({ user: publicUser(user) });
  })
);

router.post(
  '/login',
  credentialsLimiter,
  asyncHandler(async (req, res) => {
    const { email, password: plain } = loginSchema.parse(req.body);
    const user = await User.findOne({ email: email.toLowerCase() });
    const valid = await bcrypt.compare(plain, user ? user.password : TIMING_HASH);
    if (!user || !valid) throw new HttpError(401, 'Incorrect email or password');
    startSession(res, user);
    res.json({ user: publicUser(user) });
  })
);

// Answers 200 with `user: null` when signed out, so loading the app while
// logged out doesn't show up as a failed request in the browser console.
router.get(
  '/me',
  asyncHandler(async (req, res) => {
    const userId = verifySession(req);
    const user = userId ? await User.findById(userId).lean() : null;
    if (!user) {
      if (userId !== null) endSession(res);
      return res.json({ user: null });
    }
    res.json({ user: publicUser(user) });
  })
);

router.post('/logout', (req, res) => {
  endSession(res);
  res.json({ ok: true });
});

module.exports = router;
