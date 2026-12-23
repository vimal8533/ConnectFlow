import { Router } from 'express';
import multer from 'multer';
import { cloudinary, isCloudinaryConfigured } from '../config/cloudinary.js';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';
import { Message } from '../models/index.js';
import { assertConversationMember } from '../services/message.service.js';
import { isValidObjectId } from '../utils/pagination.js';

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'application/pdf',
  'text/plain',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'audio/webm',
  'audio/ogg',
  'audio/mpeg',
  'audio/mp4',
  'audio/wav',
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE_BYTES },
  fileFilter(_req, file, cb) {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(new AppError(`Unsupported file type: ${file.mimetype}`, 400));
      return;
    }
    cb(null, true);
  },
});

export const uploadsRouter = Router({ mergeParams: true });

uploadsRouter.use(requireAuth);

uploadsRouter.post('/', upload.single('file'), async (req: AuthenticatedRequest, res, next) => {
  try {
    const userId = req.auth?.sub;
    const conversationId = (req.params as { id?: string }).id ?? '';
    if (!userId) throw new AppError('Authentication required.', 401);

    await assertConversationMember(conversationId, userId);

    if (!isCloudinaryConfigured) {
      throw new AppError('File storage is not configured on the server.', 503);
    }

    const file = req.file;
    if (!file) {
      throw new AppError('No file provided.', 400);
    }

    const isImage = file.mimetype.startsWith('image/');
    const isAudio = file.mimetype.startsWith('audio/');
    const resourceType = isImage ? 'image' : isAudio ? 'video' : 'raw';

    const result = await new Promise<{
      secure_url: string;
      public_id: string;
      resource_type: string;
      format?: string;
      bytes: number;
    }>((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: `connectflow/${conversationId}`,
          resource_type: resourceType,
        },
        (error, uploadResult) => {
          if (error || !uploadResult) {
            reject(error ?? new Error('Upload failed'));
            return;
          }
          resolve({
            secure_url: uploadResult.secure_url,
            public_id: uploadResult.public_id,
            resource_type: uploadResult.resource_type,
            format: uploadResult.format,
            bytes: uploadResult.bytes,
          });
        },
      );
      stream.end(file.buffer);
    });

    res.status(201).json({
      status: 'ok',
      asset: {
        url: result.secure_url,
        publicId: result.public_id,
        resourceType: result.resource_type,
        format: result.format,
        bytes: result.bytes,
        originalName: file.originalname,
        mimeType: file.mimetype,
      },
    });
  } catch (error) {
    next(error);
  }
});

// Authenticated download bound strictly to a stored attachment in the authorized conversation
uploadsRouter.get('/download/:messageId', async (req: AuthenticatedRequest, res, next) => {
  try {
    const userId = req.auth?.sub;
    const params = req.params as { id?: string; messageId?: string };
    const conversationId = params.id ?? '';
    const messageId = params.messageId ?? '';
    if (!userId) throw new AppError('Authentication required.', 401);
    if (!isValidObjectId(messageId)) throw new AppError('Invalid message ID.', 400);

    await assertConversationMember(conversationId, userId);

    const message = await Message.findOne({
      _id: messageId,
      conversationId,
      type: { $in: ['image', 'file'] },
    }).lean();

    if (!message || !message.content.startsWith('https://res.cloudinary.com/')) {
      throw new AppError('Attachment not found in this conversation.', 404);
    }

    const parsed = new URL(message.content);
    const segments = parsed.pathname.split('/').filter(Boolean);
    const resourceType = segments[1] === 'raw' ? 'raw' : 'image';
    const uploadIdx = segments.indexOf('upload');
    const afterUpload = uploadIdx >= 0 ? segments.slice(uploadIdx + 1) : [];
    const withoutVersion =
      afterUpload[0] && /^v\d+$/.test(afterUpload[0]) ? afterUpload.slice(1) : afterUpload;
    const publicId = decodeURIComponent(withoutVersion.join('/'));

    const downloadUrl =
      resourceType === 'raw' && isCloudinaryConfigured
        ? cloudinary.utils.private_download_url(publicId, '', {
            resource_type: 'raw',
            type: 'upload',
            expires_at: Math.floor(Date.now() / 1000) + 60,
            attachment: true,
          })
        : message.content;

    const upstream = await fetch(downloadUrl);
    if (!upstream.ok) {
      throw new AppError(`Storage refused file delivery (HTTP ${upstream.status}).`, upstream.status);
    }

    const contentType = upstream.headers.get('content-type') || 'application/octet-stream';
    const lowerType = contentType.toLowerCase();
    if (lowerType.includes('text/html') || lowerType.includes('application/json')) {
      throw new AppError('Invalid attachment content received from storage.', 502);
    }

    const buffer = Buffer.from(await upstream.arrayBuffer());
    const isPdf =
      lowerType.includes('application/pdf') ||
      publicId.toLowerCase().endsWith('.pdf');
    if (isPdf && buffer.subarray(0, 5).toString('ascii') !== '%PDF-') {
      throw new AppError('Downloaded file is not a valid PDF.', 502);
    }

    const rawFileName =
      message.originalName ||
      publicId.split('/').pop() ||
      (isPdf ? 'document.pdf' : 'attachment');
    let fileName = rawFileName.replace(/[^a-zA-Z0-9._-]/g, '_') || 'attachment';
    if (isPdf && !fileName.toLowerCase().endsWith('.pdf')) {
      fileName = `${fileName}.pdf`;
    }
    res.setHeader('Content-Type', isPdf ? 'application/pdf' : contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.status(200).send(buffer);
  } catch (error) {
    next(error);
  }
});
