import { Router } from 'express';
import { Types } from 'mongoose';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';
import { CallLog, Conversation, type CallStatus, type CallType } from '../models/index.js';
import { assertConversationMember } from '../services/message.service.js';
import { parsePageLimit } from '../utils/pagination.js';

export const callsRouter = Router();

callsRouter.use(requireAuth);

callsRouter.get('/', async (req: AuthenticatedRequest, res, next) => {
  try {
    const userId = req.auth?.sub;
    if (!userId) throw new AppError('Authentication required.', 401);

    const limit = parsePageLimit(req.query.limit, 30, 100);
    const userConversations = await Conversation.find({ members: userId })
      .select('_id')
      .lean();
    const convIds = userConversations.map((c) => c._id);

    const calls = await CallLog.find({ conversationId: { $in: convIds } })
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate('callerId', 'name avatar')
      .populate('conversationId', 'name type')
      .lean();

    res.status(200).json({ status: 'ok', calls });
  } catch (error) {
    next(error);
  }
});

callsRouter.post('/', async (req: AuthenticatedRequest, res, next) => {
  try {
    const userId = req.auth?.sub;
    if (!userId) throw new AppError('Authentication required.', 401);

    const { conversationId, type, status, durationSeconds } = req.body as {
      conversationId?: unknown;
      type?: unknown;
      status?: unknown;
      durationSeconds?: unknown;
    };

    if (typeof conversationId !== 'string') {
      throw new AppError('conversationId is required.', 400);
    }
    await assertConversationMember(conversationId, userId);

    const validTypes: CallType[] = ['audio', 'video'];
    const validStatuses: CallStatus[] = ['completed', 'missed', 'rejected', 'cancelled'];
    const callType: CallType =
      typeof type === 'string' && validTypes.includes(type as CallType)
        ? (type as CallType)
        : 'audio';
    const callStatus: CallStatus =
      typeof status === 'string' && validStatuses.includes(status as CallStatus)
        ? (status as CallStatus)
        : 'missed';
    const duration =
      typeof durationSeconds === 'number' && Number.isFinite(durationSeconds) && durationSeconds >= 0
        ? Math.floor(durationSeconds)
        : 0;

    const call = await CallLog.create({
      conversationId: new Types.ObjectId(conversationId),
      callerId: new Types.ObjectId(userId),
      type: callType,
      status: callStatus,
      durationSeconds: duration,
    });

    res.status(201).json({ status: 'ok', call });
  } catch (error) {
    next(error);
  }
});
