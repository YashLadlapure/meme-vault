const { ZodError } = require('zod');
const multer = require('multer');
const { isProd } = require('../config');

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function notFound(req, res) {
  res.status(404).json({ message: 'Route not found' });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err instanceof ZodError) {
    const fieldErrors = {};
    for (const issue of err.issues) {
      const key = issue.path.join('.') || 'form';
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return res.status(400).json({ message: 'Please check the highlighted fields', fieldErrors });
  }

  if (err instanceof multer.MulterError) {
    const message = err.code === 'LIMIT_FILE_SIZE' ? 'Image is larger than 4 MB' : 'Upload failed';
    return res.status(400).json({ message });
  }

  if (err && err.code === 11000) {
    return res.status(409).json({ message: 'That already exists' });
  }

  if (err instanceof HttpError) {
    return res.status(err.status).json({ message: err.message });
  }

  // body-parser errors (malformed JSON, payload too large)
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Malformed request body' });
  }
  if (err && err.type === 'entity.too.large') {
    return res.status(413).json({ message: 'Request body is too large' });
  }

  console.error(err);
  res.status(500).json({ message: isProd ? 'Something went wrong' : err.message });
}

module.exports = { HttpError, asyncHandler, notFound, errorHandler };
