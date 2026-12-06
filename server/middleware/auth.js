const jwt = require('jsonwebtoken');
const { jwtSecret } = require('../config');
const { HttpError } = require('./errors');

function signToken(user) {
  return jwt.sign({ userId: String(user._id) }, jwtSecret, { expiresIn: '7d' });
}

function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    return next(new HttpError(401, 'Sign in to continue'));
  }
  try {
    const payload = jwt.verify(header.slice(7), jwtSecret);
    req.userId = payload.userId;
    next();
  } catch {
    next(new HttpError(401, 'Your session has expired'));
  }
}

module.exports = { signToken, requireAuth };
