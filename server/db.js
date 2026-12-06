const mongoose = require('mongoose');
const { mongoUri } = require('./config');

// Anything shaped like { $ne: ... } inside a query value is wrapped as a
// literal instead of being run as an operator.
mongoose.set('sanitizeFilter', true);
mongoose.set('strictQuery', true);

// Serverless instances are reused between invocations, so keep one pending
// connection around instead of reconnecting on every request.
let pending = null;

function connectDB() {
  if (mongoose.connection.readyState === 1) return Promise.resolve();
  if (!mongoUri) return Promise.reject(new Error('MONGODB_URI is not set'));
  if (!pending) {
    pending = mongoose
      .connect(mongoUri, { maxPoolSize: 10, serverSelectionTimeoutMS: 5000 })
      .catch((err) => {
        pending = null;
        throw err;
      });
  }
  return pending;
}

// Plain-language cause for a failed connection. Safe to expose: it never
// includes the URI, host name or credentials.
function describeDbError(err) {
  if (err.message === 'MONGODB_URI is not set') return 'MONGODB_URI is not set';
  if (err.name === 'MongoParseError') return 'MONGODB_URI is malformed';
  if (err.syscall === 'querySrv' || err.code === 'ENOTFOUND' || err.code === 'ENODATA') {
    return 'The host in MONGODB_URI could not be found (check the cluster address)';
  }
  if (err.code === 18 || err.code === 8000 || /auth/i.test(err.message || '')) {
    return 'MongoDB rejected the username or password in MONGODB_URI';
  }
  if (err.name === 'MongooseServerSelectionError') {
    return 'Could not reach the cluster (Atlas Network Access must allow connections from Vercel, e.g. 0.0.0.0/0)';
  }
  return `Connection failed (${err.name || 'Error'}${err.code ? `, ${err.code}` : ''})`;
}

module.exports = { connectDB, describeDbError };
