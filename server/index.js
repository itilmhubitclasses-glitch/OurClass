import crypto from 'node:crypto';
import dns from 'node:dns';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import mongoose from 'mongoose';
import multer from 'multer';
import { Photo } from './models/Photo.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env'), quiet: true });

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

function sha256(value) {
  return crypto.createHash('sha256').update(String(value)).digest('hex');
}

function safeEqual(a, b) {
  const bufA = crypto.createHash('sha256').update(String(a)).digest();
  const bufB = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(bufA, bufB);
}

function getAdminConfig() {
  const username = process.env.ADMIN_USERNAME?.trim() ?? '';
  const password = process.env.ADMIN_PASSWORD ?? '';
  if (!username || !password) {
    return null;
  }
  const secret =
    process.env.ADMIN_TOKEN_SECRET?.trim() ||
    sha256(`${username}:${password}:ourschool-token-secret`);
  return { username, password, secret };
}

function signAdminToken(username, secret) {
  const payload = Buffer.from(
    JSON.stringify({ role: 'admin', username, iat: Date.now() }),
    'utf8',
  ).toString('base64url');
  const signature = crypto
    .createHmac('sha256', secret)
    .update(payload)
    .digest('base64url');
  return `${payload}.${signature}`;
}

function verifyAdminToken(token) {
  const config = getAdminConfig();
  if (!config || !token || typeof token !== 'string') {
    return null;
  }

  const parts = token.split('.');
  if (parts.length !== 2) {
    return null;
  }

  const [payload, signature] = parts;
  if (!payload || !signature) {
    return null;
  }

  const expectedSignature = crypto
    .createHmac('sha256', config.secret)
    .update(payload)
    .digest('base64url');

  if (!safeEqual(signature, expectedSignature)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (
      parsed?.role === 'admin' &&
      typeof parsed?.username === 'string' &&
      safeEqual(parsed.username, config.username)
    ) {
      return { username: config.username };
    }
    return null;
  } catch {
    return null;
  }
}

function getRequestContext(req) {
  const authHeader = req.get('authorization') ?? '';
  const bearerMatch = authHeader.match(/^Bearer\s+(.+)$/i);
  const bearerToken = bearerMatch?.[1]?.trim() ?? '';
  const admin = bearerToken ? verifyAdminToken(bearerToken) : null;

  const rawGuestId = (req.get('x-guest-id') ?? '').trim();
  const validGuestId =
    rawGuestId.length >= 8 && rawGuestId.length <= 128 ? rawGuestId : '';
  const guestHash = validGuestId ? sha256(validGuestId) : null;

  const likerKey =
    guestHash ||
    (admin ? `admin:${sha256(admin.username)}` : null) ||
    `ip:${sha256(req.ip || req.socket?.remoteAddress || 'anonymous')}`;

  return {
    isAdmin: Boolean(admin),
    adminUsername: admin?.username ?? null,
    hasInvalidAuthHeader: Boolean(bearerToken && !admin),
    guestHash,
    likerKey,
  };
}

function serializePhoto(
  doc,
  authContext = { isAdmin: false, guestHash: null, likerKey: null },
) {
  const id = doc._id.toString();
  const canDelete =
    authContext.isAdmin ||
    Boolean(
      authContext.guestHash &&
        doc.ownerTokenHash &&
        doc.ownerTokenHash === authContext.guestHash,
    );
  const liked = Boolean(
    authContext.likerKey &&
      Array.isArray(doc.likedBy) &&
      doc.likedBy.includes(authContext.likerKey),
  );

  return {
    id,
    imageUrl: `/api/photos/${id}/image`,
    photoDate: doc.photoDate,
    caption: doc.caption ?? '',
    likes: Math.max(0, doc.likes ?? 0),
    liked,
    canDelete,
    createdAt: doc.createdAt,
  };
}

app.post('/api/auth/login', (req, res) => {
  const config = getAdminConfig();
  if (!config) {
    res.status(503).json({
      error: 'Admin credentials are not configured on the server',
    });
    return;
  }

  const username = String(req.body?.username ?? '').trim();
  const password = String(req.body?.password ?? '');

  if (
    !username ||
    !password ||
    !safeEqual(username, config.username) ||
    !safeEqual(password, config.password)
  ) {
    res.status(401).json({ error: 'Invalid login or password' });
    return;
  }

  const token = signAdminToken(config.username, config.secret);
  res.json({
    role: 'admin',
    username: config.username,
    token,
  });
});

app.get('/api/auth/me', (req, res) => {
  const authContext = getRequestContext(req);
  if (authContext.hasInvalidAuthHeader) {
    res.status(401).json({ error: 'Invalid or expired admin session' });
    return;
  }

  if (authContext.isAdmin) {
    res.json({ role: 'admin', username: authContext.adminUsername });
    return;
  }

  res.json({ role: 'guest' });
});

app.get('/api/health', async (_req, res) => {
  try {
    await connectMongo();
    res.json({ ok: true, dbConnected: true });
  } catch (err) {
    res.json({ ok: true, dbConnected: false, error: err.message });
  }
});

app.get('/api/photos', ensureDatabase, async (req, res, next) => {
  try {
    const authContext = getRequestContext(req);
    const docs = await Photo.find({ imageData: { $exists: true, $ne: null } })
      .select('photoDate caption likes likedBy ownerTokenHash createdAt')
      .sort({ photoDate: -1, createdAt: -1 });
    res.json(docs.map((doc) => serializePhoto(doc, authContext)));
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

      const authContext = getRequestContext(req);
      const caption = String(req.body.caption ?? '').trim();
      const doc = await Photo.create({
        imageData: req.file.buffer,
        contentType: req.file.mimetype || 'image/jpeg',
        photoDate,
        caption,
        ownerTokenHash: authContext.guestHash || '',
      });

      res.status(201).json(serializePhoto(doc, authContext));
    } catch (err) {
      next(err);
    }
  },
);

app.post('/api/photos/:id/like', ensureDatabase, async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      res.status(400).json({ error: 'Invalid photo id' });
      return;
    }

    const authContext = getRequestContext(req);
    const { likerKey } = authContext;
    const projection = 'photoDate caption likes likedBy ownerTokenHash createdAt';

    let updated = await Photo.findOneAndUpdate(
      { _id: id, likedBy: likerKey },
      {
        $pull: { likedBy: likerKey },
        $inc: { likes: -1 },
      },
      { returnDocument: 'after' },
    ).select(projection);

    if (!updated) {
      updated = await Photo.findOneAndUpdate(
        { _id: id, likedBy: { $ne: likerKey } },
        {
          $addToSet: { likedBy: likerKey },
          $inc: { likes: 1 },
        },
        { returnDocument: 'after' },
      ).select(projection);
    }

    if (!updated) {
      updated = await Photo.findById(id).select(projection);
    }

    if (!updated) {
      res.status(404).json({ error: 'Photo not found' });
      return;
    }

    if (updated.likes < 0) {
      updated = await Photo.findByIdAndUpdate(
        id,
        { $set: { likes: 0 } },
        { returnDocument: 'after' },
      ).select(projection);
    }

    res.json(serializePhoto(updated, authContext));
  } catch (err) {
    next(err);
  }
});

app.delete('/api/photos/:id', ensureDatabase, async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      res.status(400).json({ error: 'Invalid photo id' });
      return;
    }

    const authContext = getRequestContext(req);
    const doc = await Photo.findById(id).select('ownerTokenHash');
    if (!doc) {
      res.status(404).json({ error: 'Photo not found' });
      return;
    }

    const canDelete =
      authContext.isAdmin ||
      Boolean(
        authContext.guestHash &&
          doc.ownerTokenHash &&
          doc.ownerTokenHash === authContext.guestHash,
      );

    if (!canDelete) {
      res.status(403).json({ error: 'Permission denied' });
      return;
    }

    await doc.deleteOne();
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// eslint-disable-next-line no-unused-vars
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
