const express = require('express');
const multer = require('multer');
const rateLimit = require('express-rate-limit');
const { z } = require('zod');
const { detectImageType } = require('../lib/imageType');
const { Folder, Meme } = require('../models');
const { uploadBuffer, destroyAsset } = require('../cloudinary');
const { HttpError, asyncHandler } = require('../middleware/errors');

const router = express.Router();

const uploadLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many uploads. Try again in a few minutes.' },
});

const MAX_BYTES = 4 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_BYTES, files: 1, fields: 4, fieldSize: 2048, parts: 6 },
  fileFilter: (req, file, cb) => {
    if (ALLOWED_TYPES.includes(file.mimetype)) return cb(null, true);
    cb(new HttpError(400, 'Only JPG, PNG, GIF and WebP images are supported'));
  },
});

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');

const pageQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(60).default(24),
});

const searchQuery = z.object({
  q: z.string().trim().min(1).max(50),
});

const uploadBody = z.object({
  folderId: objectId,
  title: z.string().trim().min(1, 'Add a title').max(100, 'Use 100 characters or fewer'),
  description: z.string().trim().max(300).optional().default(''),
});

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

router.get(
  '/folders/:folderId/memes',
  asyncHandler(async (req, res) => {
    const folderId = objectId.parse(req.params.folderId);
    const { page, limit } = pageQuery.parse(req.query);

    const folder = await Folder.findOne({ _id: folderId, userId: req.userId }).lean();
    if (!folder) throw new HttpError(404, 'Folder not found');

    const [memes, total] = await Promise.all([
      Meme.find({ folderId })
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Meme.countDocuments({ folderId }),
    ]);

    res.json({ memes, folder, total, page, hasMore: page * limit < total });
  })
);

router.get(
  '/memes',
  asyncHandler(async (req, res) => {
    const { q } = searchQuery.parse(req.query);
    const memes = await Meme.find({
      userId: req.userId,
      title: new RegExp(escapeRegex(q), 'i'),
    })
      .sort({ createdAt: -1 })
      .limit(8)
      .lean();
    res.json({ memes });
  })
);

router.post(
  '/memes',
  uploadLimiter,
  upload.single('image'),
  asyncHandler(async (req, res) => {
    if (!req.file) throw new HttpError(400, 'Choose an image to upload');
    if (!detectImageType(req.file.buffer)) {
      throw new HttpError(400, 'That file is not a valid JPG, PNG, GIF or WebP image');
    }
    const body = uploadBody.parse(req.body);

    // check ownership before anything is sent to Cloudinary
    const folder = await Folder.exists({ _id: body.folderId, userId: req.userId });
    if (!folder) throw new HttpError(404, 'Folder not found');

    const asset = await uploadBuffer(req.file.buffer);
    try {
      const meme = await Meme.create({
        ...body,
        imageUrl: asset.secure_url,
        publicId: asset.public_id,
        width: asset.width,
        height: asset.height,
        userId: req.userId,
      });
      res.status(201).json({ meme });
    } catch (err) {
      await destroyAsset(asset.public_id).catch(() => {});
      throw err;
    }
  })
);

router.delete(
  '/memes/:id',
  asyncHandler(async (req, res) => {
    const id = objectId.parse(req.params.id);
    const meme = await Meme.findOne({ _id: id, userId: req.userId });
    if (!meme) throw new HttpError(404, 'Meme not found');

    await destroyAsset(meme.publicId).catch((err) => console.error('asset cleanup failed', err));
    await meme.deleteOne();
    res.json({ ok: true });
  })
);

module.exports = router;
