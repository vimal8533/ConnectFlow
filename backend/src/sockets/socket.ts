import type { Server as HttpServer } from 'node:http';
import { Server, type Socket } from 'socket.io';
import { env } from '../config/env.js';
import { Message, User } from '../models/index.js';
import { assertConversationMember, persistMessage } from '../services/message.service.js';
import { verifyAuthToken, type AuthTokenPayload } from '../utils/jwt.js';
import { isValidObjectId } from '../utils/pagination.js';
import { PresenceTracker } from './presence.js';

interface AuthenticatedSocket extends Socket {
  data: {
    auth?: AuthTokenPayload;
  };
}

interface AckResponse {
  status: 'ok' | 'error';
  message?: unknown;
  deduplicated?: boolean;
  error?: string;
}

const RATE_WINDOW_MS = 10_000;
const RATE_MAX_MESSAGES = 20;
const TYPING_TIMEOUT_MS = 5_000;

function parseCookieHeader(header: string | undefined): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (!header) return cookies;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    cookies[key] = val;
  }
  return cookies;
}

export function attachSocketServer(httpServer: HttpServer): Server {
  const io = new Server(httpServer, {
    cors: {
      origin: env.corsOrigin,
      credentials: true,
    },
  });

  const presence = new PresenceTracker();

  io.use((socket: AuthenticatedSocket, next) => {
    const cookies = parseCookieHeader(socket.handshake.headers.cookie);
    const token = cookies[env.cookieName];
    if (!token) {
      next(new Error('Authentication required'));
      return;
    }
    try {
      socket.data.auth = verifyAuthToken(token);
      next();
    } catch {
      next(new Error('Invalid or expired session'));
    }
  });

  io.on('connection', (socket: AuthenticatedSocket) => {
    const userId = socket.data.auth?.sub;
    if (!userId) {
      socket.disconnect(true);
      return;
    }

    const messageTimestamps: number[] = [];
    const typingTimers = new Map<string, NodeJS.Timeout>();

    const checkRateLimit = (): boolean => {
      const now = Date.now();
      while (messageTimestamps.length > 0 && now - (messageTimestamps[0] ?? 0) > RATE_WINDOW_MS) {
        messageTimestamps.shift();
      }
      if (messageTimestamps.length >= RATE_MAX_MESSAGES) return false;
      messageTimestamps.push(now);
      return true;
    };

    const clearTypingTimer = (conversationId: string, emitStop = false) => {
      const existing = typingTimers.get(conversationId);
      if (existing) {
        clearTimeout(existing);
        typingTimers.delete(conversationId);
      }
      if (emitStop) {
        socket
          .to(`conv:${conversationId}`)
          .emit('user_stopped_typing', { conversationId, userId });
      }
    };

    // Multi-tab presence: only write to DB & broadcast on 0 -> 1 transition
    if (presence.addConnection(userId, socket.id)) {
      const now = new Date();
      void User.findByIdAndUpdate(userId, { status: 'online', lastSeen: now }).catch(() => {});
      io.emit('presence_update', { userId, status: 'online', lastSeen: now.toISOString() });
    }

    socket.on(
      'join_conversation',
      async (conversationId: unknown, ack?: (res: AckResponse) => void) => {
        try {
          if (typeof conversationId !== 'string') {
            ack?.({ status: 'error', error: 'Invalid conversation ID.' });
            return;
          }
          await assertConversationMember(conversationId, userId);
          await socket.join(`conv:${conversationId}`);
          ack?.({ status: 'ok' });
        } catch (error) {
          ack?.({
            status: 'error',
            error: error instanceof Error ? error.message : 'Unable to join conversation.',
          });
        }
      },
    );

    socket.on('send_message', async (payload: unknown, ack?: (res: AckResponse) => void) => {
      try {
        if (!checkRateLimit()) {
          ack?.({ status: 'error', error: 'Rate limit exceeded. Slow down.' });
          return;
        }
        if (typeof payload !== 'object' || payload === null) {
          ack?.({ status: 'error', error: 'Invalid message payload.' });
          return;
        }

        const {
          conversationId,
          content,
          type,
          clientMessageId,
          originalName,
          mimeType,
          replyTo,
          forwardedFrom,
        } = payload as {
          conversationId?: unknown;
          content?: unknown;
          type?: unknown;
          clientMessageId?: unknown;
          originalName?: unknown;
          mimeType?: unknown;
          replyTo?: unknown;
          forwardedFrom?: unknown;
        };

        if (typeof conversationId !== 'string') {
          ack?.({ status: 'error', error: 'conversationId is required.' });
          return;
        }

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

        clearTypingTimer(conversationId, true);
        io.to(`conv:${conversationId}`).emit('new_message', result.message);

        ack?.({
          status: 'ok',
          message: result.message,
          deduplicated: result.deduplicated,
        });
      } catch (error) {
        ack?.({
          status: 'error',
          error: error instanceof Error ? error.message : 'Failed to send message.',
        });
      }
    });

    socket.on('typing_start', async (conversationId: unknown) => {
      if (typeof conversationId !== 'string' || !socket.rooms.has(`conv:${conversationId}`)) {
        return;
      }
      clearTypingTimer(conversationId, false);
      socket.to(`conv:${conversationId}`).emit('user_typing', { conversationId, userId });
      const timer = setTimeout(() => {
        clearTypingTimer(conversationId, true);
      }, TYPING_TIMEOUT_MS);
      typingTimers.set(conversationId, timer);
    });

    socket.on('typing_stop', (conversationId: unknown) => {
      if (typeof conversationId === 'string') {
        clearTypingTimer(conversationId, true);
      }
    });

    // Real-time sync for message edit, delete-for-everyone, and reactions (server-verified DB state)
    socket.on('message_updated', async (payload: unknown) => {
      try {
        if (typeof payload !== 'object' || payload === null) return;
        const { conversationId, messageId } = payload as {
          conversationId?: unknown;
          messageId?: unknown;
        };
        if (
          typeof conversationId !== 'string' ||
          typeof messageId !== 'string' ||
          !isValidObjectId(messageId) ||
          !socket.rooms.has(`conv:${conversationId}`)
        ) {
          return;
        }
        const verified = await Message.findOne({ _id: messageId, conversationId })
          .populate('replyTo', 'content deletedForEveryone senderId')
          .lean();
        if (verified) {
          socket.to(`conv:${conversationId}`).emit('message_updated', verified);
        }
      } catch {
        // Ignore invalid sync payloads
      }
    });

    socket.on('mark_delivered', async (payload: unknown) => {
      try {
        if (typeof payload !== 'object' || payload === null) return;
        const { conversationId, messageId } = payload as {
          conversationId?: unknown;
          messageId?: unknown;
        };
        if (
          typeof conversationId !== 'string' ||
          typeof messageId !== 'string' ||
          !isValidObjectId(messageId)
        ) {
          return;
        }
        await assertConversationMember(conversationId, userId);

        const updated = await Message.findOneAndUpdate(
          { _id: messageId, conversationId, senderId: { $ne: userId }, status: 'sent' },
          { $set: { status: 'delivered' } },
          { new: true },
        ).lean();

        if (updated) {
          io.to(`conv:${conversationId}`).emit('receipt_updated', {
            conversationId,
            messageId,
            status: 'delivered',
            userId,
          });
        }
      } catch {
        // Ignore invalid receipt payloads
      }
    });

    socket.on('mark_read', async (payload: unknown) => {
      try {
        if (typeof payload !== 'object' || payload === null) return;
        const { conversationId, messageId } = payload as {
          conversationId?: unknown;
          messageId?: unknown;
        };
        if (
          typeof conversationId !== 'string' ||
          typeof messageId !== 'string' ||
          !isValidObjectId(messageId)
        ) {
          return;
        }
        await assertConversationMember(conversationId, userId);

        const updated = await Message.findOneAndUpdate(
          {
            _id: messageId,
            conversationId,
            senderId: { $ne: userId },
            readBy: { $ne: userId },
          },
          { $addToSet: { readBy: userId }, $set: { status: 'read' } },
          { new: true },
        ).lean();

        if (updated) {
          io.to(`conv:${conversationId}`).emit('receipt_updated', {
            conversationId,
            messageId,
            status: 'read',
            userId,
          });
        }
      } catch {
        // Ignore invalid receipt payloads
      }
    });

    // Batched seen receipt: marks all unread messages up to lastReadMessageId in one DB query
    socket.on('mark_read_up_to', async (payload: unknown) => {
      try {
        if (typeof payload !== 'object' || payload === null) return;
        const { conversationId, lastReadMessageId } = payload as {
          conversationId?: unknown;
          lastReadMessageId?: unknown;
        };
        if (
          typeof conversationId !== 'string' ||
          typeof lastReadMessageId !== 'string' ||
          !isValidObjectId(lastReadMessageId)
        ) {
          return;
        }
        await assertConversationMember(conversationId, userId);

        const anchor = await Message.findOne({ _id: lastReadMessageId, conversationId })
          .select('createdAt')
          .lean();
        if (!anchor) return;

        const result = await Message.updateMany(
          {
            conversationId,
            senderId: { $ne: userId },
            createdAt: { $lte: anchor.createdAt },
            readBy: { $ne: userId },
          },
          { $addToSet: { readBy: userId }, $set: { status: 'read' } },
        );

        if (result.modifiedCount > 0) {
          io.to(`conv:${conversationId}`).emit('receipt_updated_batch', {
            conversationId,
            upToCreatedAt: anchor.createdAt.toISOString(),
            status: 'read',
            userId,
          });
        }
      } catch {
        // Ignore invalid batch receipt payloads
      }
    });

    // WebRTC Call Signaling (scoped to verified conversation room members)
    socket.on('call_offer', (payload: unknown) => {
      if (typeof payload !== 'object' || payload === null) return;
      const { conversationId, offer, mode } = payload as {
        conversationId?: unknown;
        offer?: unknown;
        mode?: unknown;
      };
      if (typeof conversationId !== 'string' || !socket.rooms.has(`conv:${conversationId}`)) {
        return;
      }
      socket.to(`conv:${conversationId}`).emit('call_incoming', {
        conversationId,
        callerId: userId,
        offer,
        mode: mode === 'video' ? 'video' : 'audio',
      });
    });

    socket.on('call_answer', (payload: unknown) => {
      if (typeof payload !== 'object' || payload === null) return;
      const { conversationId, answer } = payload as {
        conversationId?: unknown;
        answer?: unknown;
      };
      if (typeof conversationId !== 'string' || !socket.rooms.has(`conv:${conversationId}`)) {
        return;
      }
      socket.to(`conv:${conversationId}`).emit('call_answered', {
        conversationId,
        answer,
      });
    });

    socket.on('call_ice_candidate', (payload: unknown) => {
      if (typeof payload !== 'object' || payload === null) return;
      const { conversationId, candidate } = payload as {
        conversationId?: unknown;
        candidate?: unknown;
      };
      if (typeof conversationId !== 'string' || !socket.rooms.has(`conv:${conversationId}`)) {
        return;
      }
      socket.to(`conv:${conversationId}`).emit('call_ice_candidate', {
        conversationId,
        candidate,
      });
    });

    socket.on('call_reject', (payload: unknown) => {
      if (typeof payload !== 'object' || payload === null) return;
      const { conversationId } = payload as { conversationId?: unknown };
      if (typeof conversationId !== 'string' || !socket.rooms.has(`conv:${conversationId}`)) {
        return;
      }
      socket.to(`conv:${conversationId}`).emit('call_rejected', { conversationId, userId });
    });

    socket.on('call_end', (payload: unknown) => {
      if (typeof payload !== 'object' || payload === null) return;
      const { conversationId } = payload as { conversationId?: unknown };
      if (typeof conversationId !== 'string' || !socket.rooms.has(`conv:${conversationId}`)) {
        return;
      }
      socket.to(`conv:${conversationId}`).emit('call_ended', { conversationId, userId });
    });

    socket.on('disconnect', () => {
      for (const convId of typingTimers.keys()) {
        clearTypingTimer(convId, true);
      }
      messageTimestamps.length = 0;

      // Multi-tab presence: only write to DB & broadcast on 1 -> 0 transition
      if (presence.removeConnection(userId, socket.id)) {
        const lastSeen = new Date();
        void User.findByIdAndUpdate(userId, { status: 'offline', lastSeen }).catch(() => {});
        io.emit('presence_update', {
          userId,
          status: 'offline',
          lastSeen: lastSeen.toISOString(),
        });
      }
    });
  });

  return io;
}
