const cloudinary = require('cloudinary').v2;
const config = require('./config');

cloudinary.config({ ...config.cloudinary, secure: true });

function uploadBuffer(buffer) {
  return new Promise((resolve, reject) => {
    cloudinary.uploader
      .upload_stream(
        {
          folder: 'meme-vault',
          resource_type: 'image',
          allowed_formats: ['jpg', 'png', 'gif', 'webp'],
        },
        (err, result) => {
          if (err) reject(err);
          else resolve(result);
        }
      )
      .end(buffer);
  });
}

function destroyAsset(publicId) {
  return cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
}

module.exports = { uploadBuffer, destroyAsset };
