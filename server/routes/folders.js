const express = require('express');
const mongoose = require('mongoose');
const { z } = require('zod');
const { Folder, Meme } = require('../models');
const { destroyAsset } = require('../cloudinary');
const { HttpError, asyncHandler } = require('../middleware/errors');

const router = express.Router();

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');

const folderSchema = z.object({
  name: z.string().trim().min(1, 'Give the folder a name').max(60, 'Use 60 characters or fewer'),
  description: z.string().trim().max(200, 'Use 200 characters or fewer').optional().default(''),
  color: z
    .string()
    .regex(/^#[0-9a-f]{6}$/i, 'Pick a valid colour')
    .optional()
    .default('#0071e3'),
});

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const userId = new mongoose.Types.ObjectId(req.userId);
    const [folders, stats] = await Promise.all([
      Folder.find({ userId }).sort({ createdAt: -1 }).lean(),
      Meme.aggregate([
        { $match: { userId } },
        { $sort: { createdAt: -1 } },
        { $group: { _id: '$folderId', count: { $sum: 1 }, cover: { $first: '$imageUrl' } } },
      ]),
    ]);
    const byFolder = new Map(stats.map((s) => [String(s._id), s]));
    res.json({
      folders: folders.map((f) => {
        const s = byFolder.get(String(f._id));
        return { ...f, memeCount: s ? s.count : 0, cover: s ? s.cover : null };
      }),
    });
  })
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const input = folderSchema.parse(req.body);
    const folder = await Folder.create({ ...input, userId: req.userId });
    res.status(201).json({ ...folder.toObject(), memeCount: 0, cover: null });
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = objectId.parse(req.params.id);
    const folder = await Folder.findOne({ _id: id, userId: req.userId });
    if (!folder) throw new HttpError(404, 'Folder not found');

    const memes = await Meme.find({ folderId: id }).select('publicId').lean();
    await Promise.allSettled(memes.map((m) => destroyAsset(m.publicId)));
    await Meme.deleteMany({ folderId: id });
    await folder.deleteOne();
    res.json({ ok: true });
  })
);

module.exports = router;
