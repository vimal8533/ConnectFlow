import { Router } from 'express';
import multer from 'multer';
import { cloudinary, isCloudinaryConfigured } from '../config/cloudinary.js';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';
import { User, type UserStatus } from '../models/index.js';
import { parsePageLimit } from '../utils/pagination.js';

const AVATAR_MAX_BYTES = 5 * 1024 * 1024; // 5 MB
const AVATAR_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

const avatarUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: AVATAR_MAX_BYTES },
  fileFilter(_req, file, cb) {
    if (!AVATAR_MIME_TYPES.has(file.mimetype)) {
      cb(new AppError('Avatar must be a JPEG, PNG, or WebP image.', 400));
      return;
    }
    cb(null, true);
  },
});

export const usersRouter = Router();

usersRouter.use(requireAuth);

usersRouter.get('/', async (req: AuthenticatedRequest, res, next) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const limit = parsePageLimit(req.query.limit, 20, 50);

    const filter: Record<string, unknown> = {
      _id: { $ne: req.auth?.sub },
    };

    if (search.length > 0) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { name: { $regex: escaped, $options: 'i' } },
        { email: { $regex: escaped, $options: 'i' } },
      ];
    }

    const users = await User.find(filter)
      .select('name email avatar status lastSeen')
      .limit(limit)
      .lean();

    res.status(200).json({ status: 'ok', users });
  } catch (error) {
    next(error);
  }
});

usersRouter.patch('/me', async (req: AuthenticatedRequest, res, next) => {
  try {
    const userId = req.auth?.sub;
    if (!userId) throw new AppError('Authentication required.', 401);

    const { name, avatar, status } = req.body as {
      name?: unknown;
      avatar?: unknown;
      status?: unknown;
    };

    const updates: Record<string, unknown> = {};
    if (name !== undefined) {
      if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 80) {
        throw new AppError('Name must be between 2 and 80 characters.', 400);
      }
      updates.name = name.trim();
    }
    if (avatar !== undefined) {
      if (typeof avatar !== 'string' || avatar.trim().length === 0) {
        throw new AppError('Avatar must be a non-empty string.', 400);
      }
      updates.avatar = avatar.trim();
    }
    if (status !== undefined) {
      const validStatuses: UserStatus[] = ['online', 'away', 'offline'];
      if (typeof status !== 'string' || !validStatuses.includes(status as UserStatus)) {
        throw new AppError('Invalid status value.', 400);
      }
      updates.status = status;
    }

    const user = await User.findByIdAndUpdate(userId, updates, {
      new: true,
      runValidators: true,
    });
    if (!user) throw new AppError('User not found.', 404);

    res.status(200).json({ status: 'ok', user: user.toJSON() });
  } catch (error) {
    next(error);
  }
});

usersRouter.post(
  '/me/avatar',
  avatarUpload.single('avatar'),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const userId = req.auth?.sub;
      if (!userId) throw new AppError('Authentication required.', 401);
      if (!isCloudinaryConfigured) {
        throw new AppError('Avatar storage is not configured on the server.', 503);
      }

      const file = req.file;
      if (!file) throw new AppError('No image file provided.', 400);

      const uploadResult = await new Promise<{ secure_url: string }>((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: 'connectflow/avatars',
            resource_type: 'image',
            public_id: `user_${userId}_${Date.now()}`,
            transformation: [
              { width: 256, height: 256, crop: 'fill', gravity: 'face' },
              { format: 'webp', quality: 'auto' },
            ],
          },
          (error, result) => {
            if (error || !result) {
              reject(error ?? new Error('Avatar upload failed'));
              return;
            }
            resolve({ secure_url: result.secure_url });
          },
        );
        stream.end(file.buffer);
      });

      const user = await User.findByIdAndUpdate(
        userId,
        { avatar: uploadResult.secure_url },
        { new: true, runValidators: true },
      );
      if (!user) throw new AppError('User not found.', 404);

      res.status(200).json({ status: 'ok', user: user.toJSON() });
    } catch (error) {
      next(error);
    }
  },
);
