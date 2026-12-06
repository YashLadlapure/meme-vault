const express = require('express');
const bcrypt = require('bcryptjs');
const { z } = require('zod');
const { User } = require('../models');
const { signToken } = require('../middleware/auth');
const { HttpError, asyncHandler } = require('../middleware/errors');

const router = express.Router();

const registerSchema = z.object({
  username: z.string().trim().min(3, 'Use at least 3 characters').max(30, 'Use 30 characters or fewer'),
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(8, 'Use at least 8 characters').max(72, 'Use 72 characters or fewer'),
});

const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(1, 'Enter your password'),
});

const publicUser = (u) => ({ id: u._id, username: u.username, email: u.email });

router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const { username, email, password } = registerSchema.parse(req.body);
    const taken = await User.findOne({ $or: [{ email: email.toLowerCase() }, { username }] }).lean();
    if (taken) throw new HttpError(409, 'An account with that email or username already exists');

    const user = await User.create({
      username,
      email,
      password: await bcrypt.hash(password, 12),
    });
    res.status(201).json({ token: signToken(user), user: publicUser(user) });
  })
);

router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { email, password } = loginSchema.parse(req.body);
    const user = await User.findOne({ email: email.toLowerCase() });
    const valid = user && (await bcrypt.compare(password, user.password));
    if (!valid) throw new HttpError(401, 'Incorrect email or password');
    res.json({ token: signToken(user), user: publicUser(user) });
  })
);

module.exports = router;
