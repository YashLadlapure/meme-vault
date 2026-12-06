const jwt = require('jsonwebtoken');
const { jwtSecret, isProd } = require('../config');
const { HttpError } = require('./errors');

const COOKIE_NAME = 'mv_session';
const SESSION_DAYS = 7;
const ISSUER = 'meme-vault';

const cookieOptions = {
  httpOnly: true,
  secure: isProd,
  sameSite: 'strict',
  path: '/api',
};

function signToken(user) {
  return jwt.sign({}, jwtSecret, {
    algorithm: 'HS256',
    subject: String(user._id),
    issuer: ISSUER,
    expiresIn: `${SESSION_DAYS}d`,
  });
}

function readCookie(req, name) {
  const header = req.headers.cookie;
  if (!header) return null;
  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index === -1) continue;
    if (part.slice(0, index).trim() === name) {
      try {
        return decodeURIComponent(part.slice(index + 1).trim());
      } catch {
        return null;
      }
    }
  }
  return null;
}

function startSession(res, user) {
  res.cookie(COOKIE_NAME, signToken(user), {
    ...cookieOptions,
    maxAge: SESSION_DAYS * 24 * 60 * 60 * 1000,
  });
}

function endSession(res) {
  res.clearCookie(COOKIE_NAME, cookieOptions);
}

function verifySession(req) {
  const token = readCookie(req, COOKIE_NAME);
  if (!token) return null;
  try {
    return jwt.verify(token, jwtSecret, { algorithms: ['HS256'], issuer: ISSUER }).sub;
  } catch {
    return undefined;
  }
}

function requireAuth(req, res, next) {
  const userId = verifySession(req);
  if (userId) {
    req.userId = userId;
    return next();
  }
  if (userId === undefined) endSession(res);
  next(new HttpError(401, userId === undefined ? 'Your session has expired' : 'Sign in to continue'));
}

// SameSite=Strict already keeps the cookie off cross-site requests. Requiring a
// custom header on anything that changes state adds a second layer, because a
// browser will not let another origin send one without a CORS preflight.
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function requireCsrfHeader(req, res, next) {
  if (SAFE_METHODS.has(req.method)) return next();
  if (req.headers['x-requested-with'] !== 'fetch') {
    return next(new HttpError(403, 'Request blocked'));
  }
  next();
}

module.exports = { startSession, endSession, requireAuth, requireCsrfHeader, verifySession };
