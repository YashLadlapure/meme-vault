const mongoose = require('mongoose');

const { Schema } = mongoose;
const ref = (model) => ({ type: Schema.Types.ObjectId, ref: model, required: true });

const userSchema = new Schema(
  {
    username: { type: String, required: true, unique: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
  },
  { timestamps: true }
);

const folderSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '', trim: true },
    color: { type: String, default: '#0071e3' },
    userId: ref('User'),
  },
  { timestamps: true }
);
folderSchema.index({ userId: 1, createdAt: -1 });

const memeSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    imageUrl: { type: String, required: true },
    publicId: { type: String, required: true },
    width: Number,
    height: Number,
    folderId: ref('Folder'),
    userId: ref('User'),
  },
  { timestamps: true }
);
memeSchema.index({ folderId: 1, createdAt: -1 });
memeSchema.index({ userId: 1, createdAt: -1 });

module.exports = {
  User: mongoose.models.User || mongoose.model('User', userSchema),
  Folder: mongoose.models.Folder || mongoose.model('Folder', folderSchema),
  Meme: mongoose.models.Meme || mongoose.model('Meme', memeSchema),
};
