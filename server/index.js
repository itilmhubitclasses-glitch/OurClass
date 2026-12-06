import dns from 'node:dns';
import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import mongoose from 'mongoose';
import multer from 'multer';
import { Photo } from './models/Photo.js';

dotenv.config();

const app = express();
const port = Number(process.env.PORT) || 5000;

app.use(cors());
app.use(express.json());

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 4 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype.startsWith('image/')) {
      cb(new Error('Only image files are allowed'));
      return;
    }
    cb(null, true);
  },
});

let connectionPromise = null;

async function connectMongo() {
  if (mongoose.connection.readyState === 1) return;

  const mongoUri = process.env.MONGODB_URI?.trim();
  if (!mongoUri) {
    throw new Error('MONGODB_URI is not set');
  }

  if (!connectionPromise) {
    connectionPromise = (async () => {
      try {
        await mongoose.connect(mongoUri);
      } catch (err) {
        if (/querySrv|ENOTFOUND|ECONNREFUSED|ETIMEOUT/i.test(err.message)) {
          dns.setServers(['8.8.8.8', '1.1.1.1']);
          await mongoose.connect(mongoUri);
          return;
        }
        throw err;
      }
    })().catch((err) => {
      connectionPromise = null;
      throw err;
    });
  }

  await connectionPromise;
}

async function ensureDatabase(_req, res, next) {
  try {
    await connectMongo();
    next();
  } catch (err) {
    res.status(503).json({
      error: err.message || 'MongoDB is not connected',
    });
  }
}

function serializePhoto(doc) {
  const id = doc._id.toString();
  return {
    id,
    imageUrl: `/api/photos/${id}/image`,
    photoDate: doc.photoDate,
    caption: doc.caption ?? '',
    createdAt: doc.createdAt,
  };
}

app.get('/api/health', async (_req, res) => {
  try {
    await connectMongo();
    res.json({ ok: true, dbConnected: true });
  } catch (err) {
    res.json({ ok: true, dbConnected: false, error: err.message });
  }
});

app.get('/api/photos', ensureDatabase, async (_req, res, next) => {
  try {
    const docs = await Photo.find({ imageData: { $exists: true, $ne: null } })
      .select('photoDate caption createdAt')
      .sort({ photoDate: -1, createdAt: -1 });
    res.json(docs.map(serializePhoto));
  } catch (err) {
    next(err);
  }
});

app.get('/api/photos/:id/image', ensureDatabase, async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      res.status(400).json({ error: 'Invalid photo id' });
      return;
    }

    const doc = await Photo.findById(id).select('imageData contentType');
    if (!doc || !doc.imageData) {
      res.status(404).json({ error: 'Image not found' });
      return;
    }

    res.setHeader('Content-Type', doc.contentType || 'image/jpeg');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.send(doc.imageData);
  } catch (err) {
    next(err);
  }
});

app.post(
  '/api/photos',
  ensureDatabase,
  upload.single('image'),
  async (req, res, next) => {
    try {
      if (!req.file) {
        res.status(400).json({ error: 'Image file is required' });
        return;
      }

      const photoDate = String(req.body.photoDate ?? '').trim();
      if (!photoDate) {
        res.status(400).json({ error: 'Photo date is required' });
        return;
      }

      const caption = String(req.body.caption ?? '').trim();
      const doc = await Photo.create({
        imageData: req.file.buffer,
        contentType: req.file.mimetype || 'image/jpeg',
        photoDate,
        caption,
      });

      res.status(201).json(serializePhoto(doc));
    } catch (err) {
      next(err);
    }
  },
);

app.delete('/api/photos/:id', ensureDatabase, async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      res.status(400).json({ error: 'Invalid photo id' });
      return;
    }

    const deleted = await Photo.findByIdAndDelete(id);
    if (!deleted) {
      res.status(404).json({ error: 'Photo not found' });
      return;
    }

    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

app.use((err, _req, res, _next) => {
  const status = err instanceof multer.MulterError ? 400 : 500;
  res.status(status).json({ error: err.message || 'Server error' });
});

if (!process.env.VERCEL) {
  connectMongo()
    .then(() => console.log('Connected to MongoDB'))
    .catch((err) => console.error('MongoDB connection error:', err.message));

  app.listen(port, () => {
    console.log(`Server running on http://localhost:${port}`);
  });
}

export default app;
