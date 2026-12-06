require('dotenv').config();

const PLACEHOLDER_SECRETS = new Set([
  'your_super_secret_key_here_change_this_in_production',
  'your_secret_key_change_in_production',
  'replace-with-a-long-random-string',
  'changeme',
  'secret',
]);

const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret || jwtSecret.length < 16 || PLACEHOLDER_SECRETS.has(jwtSecret)) {
  throw new Error('JWT_SECRET must be a unique random string of at least 16 characters');
}

module.exports = {
  jwtSecret,
  mongoUri: process.env.MONGODB_URI,
  isProd: process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL),
  // Only trust X-Forwarded-For when a known proxy sits in front, otherwise
  // clients could spoof their address and sidestep the rate limiter.
  trustProxy: process.env.VERCEL ? 1 : false,
  cloudinary: {
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  },
};
