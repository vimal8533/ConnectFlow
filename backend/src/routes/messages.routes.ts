import { Router } from 'express';
import { Types } from 'mongoose';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';
import { Message } from '../models/index.js';
import { assertConversationMember, persistMessage } from '../services/message.service.js';
import {
  decodeCursor,
  encodeCursor,
  isValidObjectId,
  parsePageLimit,
} from '../utils/pagination.js';

export const messagesRouter = Router({ mergeParams: true });

messagesRouter.use(requireAuth);

messagesRouter.get('/search', async (req: AuthenticatedRequest, res, next) => {
  try {
    const userId = req.auth?.sub;
    const conversationId = (req.params as { id?: string }).id ?? '';
    if (!userId) throw new AppError('Authentication required.', 401);

    await assertConversationMember(conversationId, userId);

    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const limit = parsePageLimit(req.query.limit, 20, 50);
    if (!q) {
      res.status(200).json({ status: 'ok', messages: [] });
      return;
    }

    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const messages = await Message.find({
      conversationId,
      deletedFor: { $ne: new Types.ObjectId(userId) },
      deletedForEveryone: { $ne: true },
      content: { $regex: escaped, $options: 'i' },
    })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    res.status(200).json({ status: 'ok', messages });
  } catch (error) {
    next(error);
  }
});

messagesRouter.get('/', async (req: AuthenticatedRequest, res, next) => {
  try {
    const userId = req.auth?.sub;
    const conversationId = (req.params as { id?: string }).id ?? '';
    if (!userId) throw new AppError('Authentication required.', 401);

    await assertConversationMember(conversationId, userId);

    const limit = parsePageLimit(req.query.limit, 30, 100);
    const filter: Record<string, unknown> = {
      conversationId,
      deletedFor: { $ne: new Types.ObjectId(userId) },
    };

    if (typeof req.query.cursor === 'string' && req.query.cursor.length > 0) {
      const cursor = decodeCursor(req.query.cursor);
      if (!cursor) throw new AppError('Invalid pagination cursor.', 400);
      filter.$or = [
        { createdAt: { $lt: cursor.createdAt } },
        { createdAt: cursor.createdAt, _id: { $lt: new Types.ObjectId(cursor.id) } },
      ];
    }

    const rows = await Message.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .limit(limit + 1)
      .populate('replyTo', 'content deletedForEveryone senderId')
      .lean();

    const hasMore = rows.length > limit;
    const items = hasMore ? rows.slice(0, limit) : rows;
    const last = items[items.length - 1];
    const nextCursor =
      hasMore && last ? encodeCursor(last.createdAt, last._id.toString()) : null;

    res.status(200).json({
      status: 'ok',
      messages: items,
      nextCursor,
      hasMore,
    });
  } catch (error) {
    next(error);
  }
});

messagesRouter.post('/', async (req: AuthenticatedRequest, res, next) => {
  try {
    const userId = req.auth?.sub;
    const conversationId = (req.params as { id?: string }).id ?? '';
    if (!userId) throw new AppError('Authentication required.', 401);

    const { content, type, clientMessageId, originalName, mimeType, replyTo, forwardedFrom } =
      req.body as {
        content?: unknown;
        type?: unknown;
        clientMessageId?: unknown;
        originalName?: unknown;
        mimeType?: unknown;
        replyTo?: unknown;
        forwardedFrom?: unknown;
      };

    const result = await persistMessage({
      conversationId,
      senderId: userId,
      content,
      type,
      clientMessageId,
      originalName,
      mimeType,
      replyTo,
      forwardedFrom,
    });

    res.status(result.deduplicated ? 200 : 201).json({
      status: 'ok',
      message: result.message,
      deduplicated: result.deduplicated,
    });
  } catch (error) {
    next(error);
  }
});

messagesRouter.patch('/:messageId', async (req: AuthenticatedRequest, res, next) => {
  try {
    const userId = req.auth?.sub;
    const params = req.params as { id?: string; messageId?: string };
    const conversationId = params.id ?? '';
    const messageId = params.messageId ?? '';
    if (!userId) throw new AppError('Authentication required.', 401);
    if (!isValidObjectId(messageId)) throw new AppError('Invalid message ID.', 400);

    await assertConversationMember(conversationId, userId);

    const { content } = req.body as { content?: unknown };
    if (typeof content !== 'string' || content.trim().length === 0 || content.length > 4000) {
      throw new AppError('Message content must be between 1 and 4000 characters.', 400);
    }

    const message = await Message.findOne({ _id: messageId, conversationId });
    if (!message) throw new AppError('Message not found.', 404);
    if (message.senderId.toString() !== userId) {
      throw new AppError('You can only edit your own messages.', 403);
    }
    if (message.deletedForEveryone) {
      throw new AppError('Cannot edit a deleted message.', 400);
    }

    message.content = content.trim();
    message.editedAt = new Date();
    await message.save();

    res.status(200).json({ status: 'ok', message });
  } catch (error) {
    next(error);
  }
});

messagesRouter.delete('/:messageId', async (req: AuthenticatedRequest, res, next) => {
  try {
    const userId = req.auth?.sub;
    const params = req.params as { id?: string; messageId?: string };
    const conversationId = params.id ?? '';
    const messageId = params.messageId ?? '';
    const scope = req.query.scope === 'everyone' ? 'everyone' : 'me';

    if (!userId) throw new AppError('Authentication required.', 401);
    if (!isValidObjectId(messageId)) throw new AppError('Invalid message ID.', 400);

    await assertConversationMember(conversationId, userId);

    const message = await Message.findOne({ _id: messageId, conversationId });
    if (!message) throw new AppError('Message not found.', 404);

    if (scope === 'everyone') {
      if (message.senderId.toString() !== userId) {
        throw new AppError('Only the sender can delete for everyone.', 403);
      }
      message.deletedForEveryone = true;
      message.content = 'This message was deleted';
      await message.save();
    } else {
      const uid = new Types.ObjectId(userId);
      if (!message.deletedFor.some((id) => id.toString() === userId)) {
        message.deletedFor.push(uid);
        await message.save();
      }
    }

    res.status(200).json({ status: 'ok', scope, message });
  } catch (error) {
    next(error);
  }
});

messagesRouter.post('/:messageId/reactions', async (req: AuthenticatedRequest, res, next) => {
  try {
    const userId = req.auth?.sub;
    const params = req.params as { id?: string; messageId?: string };
    const conversationId = params.id ?? '';
    const messageId = params.messageId ?? '';
    if (!userId) throw new AppError('Authentication required.', 401);
    if (!isValidObjectId(messageId)) throw new AppError('Invalid message ID.', 400);

    await assertConversationMember(conversationId, userId);

    const { emoji } = req.body as { emoji?: unknown };
    if (typeof emoji !== 'string' || emoji.trim().length === 0 || emoji.length > 16) {
      throw new AppError('Valid emoji is required.', 400);
    }

    const message = await Message.findOne({ _id: messageId, conversationId });
    if (!message) throw new AppError('Message not found.', 404);

    const cleanEmoji = emoji.trim();
    const existingIdx = message.reactions.findIndex(
      (r) => r.emoji === cleanEmoji && r.userId.toString() === userId,
    );
    if (existingIdx >= 0) {
      message.reactions.splice(existingIdx, 1);
    } else {
      message.reactions.push({ emoji: cleanEmoji, userId: new Types.ObjectId(userId) });
    }
    await message.save();

    res.status(200).json({ status: 'ok', message });
  } catch (error) {
    next(error);
  }
});
