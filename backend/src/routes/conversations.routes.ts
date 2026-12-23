import { Router } from 'express';
import { Types } from 'mongoose';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';
import { Conversation } from '../models/index.js';
import { isValidObjectId } from '../utils/pagination.js';

export const conversationsRouter = Router();

conversationsRouter.use(requireAuth);

conversationsRouter.get('/', async (req: AuthenticatedRequest, res, next) => {
  try {
    const userId = req.auth?.sub;
    if (!userId) throw new AppError('Authentication required.', 401);

    const conversations = await Conversation.find({ members: userId })
      .sort({ lastMessageAt: -1, updatedAt: -1 })
      .populate('members', 'name email avatar status lastSeen')
      .populate('lastMessage', 'content type senderId status createdAt')
      .lean();

    res.status(200).json({ status: 'ok', conversations });
  } catch (error) {
    next(error);
  }
});

conversationsRouter.post('/direct', async (req: AuthenticatedRequest, res, next) => {
  try {
    const userId = req.auth?.sub;
    if (!userId) throw new AppError('Authentication required.', 401);

    const { recipientId } = req.body as { recipientId?: unknown };
    if (typeof recipientId !== 'string' || !isValidObjectId(recipientId)) {
      throw new AppError('Valid recipientId is required.', 400);
    }
    if (recipientId === userId) {
      throw new AppError('Cannot create a direct conversation with yourself.', 400);
    }

    const sorted = [userId, recipientId].sort();
    const directKey = `${sorted[0]}:${sorted[1]}`;

    const existing = await Conversation.findOne({ type: 'direct', directKey })
      .populate('members', 'name email avatar status lastSeen')
      .lean();

    if (existing) {
      res.status(200).json({ status: 'ok', conversation: existing, created: false });
      return;
    }

    const conversation = await Conversation.create({
      type: 'direct',
      members: [new Types.ObjectId(userId), new Types.ObjectId(recipientId)],
    });

    await conversation.populate('members', 'name email avatar status lastSeen');
    res.status(201).json({ status: 'ok', conversation, created: true });
  } catch (error) {
    next(error);
  }
});

conversationsRouter.post('/group', async (req: AuthenticatedRequest, res, next) => {
  try {
    const userId = req.auth?.sub;
    if (!userId) throw new AppError('Authentication required.', 401);

    const { name, memberIds } = req.body as { name?: unknown; memberIds?: unknown };
    if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 100) {
      throw new AppError('Group name must be between 2 and 100 characters.', 400);
    }
    if (!Array.isArray(memberIds)) {
      throw new AppError('memberIds must be an array.', 400);
    }

    const uniqueIds = new Set<string>([userId]);
    for (const id of memberIds) {
      if (typeof id === 'string' && isValidObjectId(id)) {
        uniqueIds.add(id);
      }
    }

    if (uniqueIds.size < 2) {
      throw new AppError('A group requires at least 2 distinct members.', 400);
    }

    const conversation = await Conversation.create({
      type: 'group',
      name: name.trim(),
      members: Array.from(uniqueIds, (id) => new Types.ObjectId(id)),
      admins: [new Types.ObjectId(userId)],
    });

    await conversation.populate('members', 'name email avatar status lastSeen');
    res.status(201).json({ status: 'ok', conversation });
  } catch (error) {
    next(error);
  }
});

conversationsRouter.patch('/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const userId = req.auth?.sub;
    const rawId = req.params.id;
    const conversationId = typeof rawId === 'string' ? rawId : '';
    if (!userId) throw new AppError('Authentication required.', 401);
    if (!conversationId || !isValidObjectId(conversationId)) {
      throw new AppError('Invalid conversation ID.', 400);
    }

    const conversation = await Conversation.findById(conversationId);
    if (!conversation) throw new AppError('Conversation not found.', 404);
    if (conversation.type !== 'group') {
      throw new AppError('Only group conversations can be updated.', 400);
    }

    const isAdmin = conversation.admins.some((id) => id.toString() === userId);
    if (!isAdmin) {
      throw new AppError('Only group admins can update this group.', 403);
    }

    const { name } = req.body as { name?: unknown };
    if (typeof name === 'string' && name.trim().length >= 2 && name.trim().length <= 100) {
      conversation.name = name.trim();
    }

    await conversation.save();
    await conversation.populate('members', 'name email avatar status lastSeen');
    res.status(200).json({ status: 'ok', conversation });
  } catch (error) {
    next(error);
  }
});

conversationsRouter.patch('/:id/preferences', async (req: AuthenticatedRequest, res, next) => {
  try {
    const userId = req.auth?.sub;
    const rawId = req.params.id;
    const conversationId = typeof rawId === 'string' ? rawId : '';
    if (!userId) throw new AppError('Authentication required.', 401);
    if (!conversationId || !isValidObjectId(conversationId)) {
      throw new AppError('Invalid conversation ID.', 400);
    }

    const conversation = await Conversation.findById(conversationId);
    if (!conversation) throw new AppError('Conversation not found.', 404);
    const isMember = conversation.members.some((id) => id.toString() === userId);
    if (!isMember) throw new AppError('You are not a member of this conversation.', 403);

    const { pinned, archived, muted } = req.body as {
      pinned?: unknown;
      archived?: unknown;
      muted?: unknown;
    };

    const toggleList = (list: Types.ObjectId[], enabled: boolean) => {
      const idx = list.findIndex((id) => id.toString() === userId);
      if (enabled && idx === -1) list.push(new Types.ObjectId(userId));
      if (!enabled && idx >= 0) list.splice(idx, 1);
    };

    if (typeof pinned === 'boolean') toggleList(conversation.pinnedBy, pinned);
    if (typeof archived === 'boolean') toggleList(conversation.archivedBy, archived);
    if (typeof muted === 'boolean') toggleList(conversation.mutedBy, muted);

    await conversation.save();
    res.status(200).json({
      status: 'ok',
      preferences: {
        pinned: conversation.pinnedBy.some((id) => id.toString() === userId),
        archived: conversation.archivedBy.some((id) => id.toString() === userId),
        muted: conversation.mutedBy.some((id) => id.toString() === userId),
      },
    });
  } catch (error) {
    next(error);
  }
});
