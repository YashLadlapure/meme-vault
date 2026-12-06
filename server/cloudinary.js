const cloudinary = require('cloudinary').v2;
const config = require('./config');

cloudinary.config(config.cloudinary);

function uploadBuffer(buffer) {
  return new Promise((resolve, reject) => {
    cloudinary.uploader
      .upload_stream({ folder: 'meme-vault', resource_type: 'image' }, (err, result) => {
        if (err) reject(err);
        else resolve(result);
      })
      .end(buffer);
  });
}

function destroyAsset(publicId) {
  return cloudinary.uploader.destroy(publicId);
}

module.exports = { uploadBuffer, destroyAsset };
