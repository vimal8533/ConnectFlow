import { Types } from 'mongoose';
import { AppError } from '../middleware/errorHandler.js';
import {
  Conversation,
  Message,
  type IConversation,
  type IMessage,
  type MessageType,
} from '../models/index.js';
import { isValidObjectId } from '../utils/pagination.js';

export interface PersistMessageInput {
  conversationId: string;
  senderId: string;
  content: unknown;
  type?: unknown;
  clientMessageId?: unknown;
  originalName?: unknown;
  mimeType?: unknown;
  replyTo?: unknown;
  forwardedFrom?: unknown;
}

export interface PersistMessageResult {
  message: IMessage | Record<string, unknown>;
  deduplicated: boolean;
}

export async function assertConversationMember(
  conversationId: string,
  userId: string,
): Promise<IConversation> {
  if (!isValidObjectId(conversationId)) {
    throw new AppError('Invalid conversation ID.', 400);
  }
  const conversation = await Conversation.findById(conversationId);
  if (!conversation) {
    throw new AppError('Conversation not found.', 404);
  }
  const isMember = conversation.members.some((id) => id.toString() === userId);
  if (!isMember) {
    throw new AppError('You are not a member of this conversation.', 403);
  }
  return conversation;
}

export async function persistMessage(
  input: PersistMessageInput,
): Promise<PersistMessageResult> {
  const {
    conversationId,
    senderId,
    content,
    type,
    clientMessageId,
    originalName,
    mimeType,
    replyTo,
    forwardedFrom,
  } = input;

  const conversation = await assertConversationMember(conversationId, senderId);

  if (typeof content !== 'string' || content.trim().length === 0 || content.length > 4000) {
    throw new AppError('Message content must be between 1 and 4000 characters.', 400);
  }

  const validTypes: MessageType[] = ['text', 'image', 'file', 'system'];
  const msgType: MessageType =
    typeof type === 'string' && validTypes.includes(type as MessageType)
      ? (type as MessageType)
      : 'text';

  const dedupeId =
    typeof clientMessageId === 'string' && clientMessageId.trim().length > 0
      ? clientMessageId.trim().slice(0, 128)
      : undefined;

  if (dedupeId) {
    const existing = await Message.findOne({
      conversationId,
      senderId,
      clientMessageId: dedupeId,
    }).lean();
    if (existing) {
      return { message: existing, deduplicated: true };
    }
  }

  const message = await Message.create({
    conversationId: new Types.ObjectId(conversationId),
    senderId: new Types.ObjectId(senderId),
    content: content.trim(),
    type: msgType,
    status: 'sent',
    clientMessageId: dedupeId,
    originalName:
      typeof originalName === 'string' && originalName.trim().length > 0
        ? originalName.trim().slice(0, 255)
        : undefined,
    mimeType:
      typeof mimeType === 'string' && mimeType.trim().length > 0
        ? mimeType.trim().slice(0, 128)
        : undefined,
    replyTo:
      typeof replyTo === 'string' && isValidObjectId(replyTo)
        ? new Types.ObjectId(replyTo)
        : undefined,
    forwardedFrom:
      typeof forwardedFrom === 'string' && isValidObjectId(forwardedFrom)
        ? new Types.ObjectId(forwardedFrom)
        : undefined,
  });

  conversation.lastMessage = message._id;
  conversation.lastMessageAt = message.createdAt;
  await conversation.save();

  if (message.replyTo) {
    await message.populate('replyTo', 'content deletedForEveryone senderId');
  }

  return { message, deduplicated: false };
}
