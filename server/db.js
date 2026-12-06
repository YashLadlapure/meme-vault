const mongoose = require('mongoose');
const { mongoUri } = require('./config');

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

module.exports = { connectDB };
