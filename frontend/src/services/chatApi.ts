import { apiFetch } from './api';
import type { Conversation, Message, PresenceStatus, User } from '../types/chat';

export interface BackendUser {
  _id: string;
  name: string;
  email: string;
  avatar?: string;
  status?: PresenceStatus;
  lastSeen?: string;
}

export interface BackendMessage {
  _id: string;
  conversationId: string;
  senderId: string;
  content: string;
  type: 'text' | 'image' | 'file' | 'system';
  originalName?: string;
  mimeType?: string;
  status?: 'sent' | 'delivered' | 'read';
  editedAt?: string;
  deletedForEveryone?: boolean;
  reactions?: Array<{ emoji: string; userId: string }>;
  replyTo?:
    | {
        _id: string;
        content: string;
        senderId: string;
        deletedForEveryone?: boolean;
      }
    | string;
  createdAt: string;
}

export interface BackendConversation {
  _id: string;
  type: 'direct' | 'group';
  name?: string;
  members: BackendUser[];
  lastMessage?: BackendMessage;
  lastMessageAt?: string;
  updatedAt: string;
}

function formatShortTime(iso?: string): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export function mapUser(raw: BackendUser): User {
  return {
    id: raw._id,
    name: raw.name,
    avatar: raw.avatar || '/avatars/avatar-1.webp',
    status: raw.status || 'offline',
    role: raw.email,
  };
}

export function mapConversation(raw: BackendConversation, currentUserId: string): Conversation {
  const isGroup = raw.type === 'group';
  const otherMember = !isGroup
    ? raw.members.find((member) => member._id !== currentUserId) ?? raw.members[0]
    : undefined;

  return {
    id: raw._id,
    name: isGroup ? raw.name || 'Untitled Group' : otherMember?.name || 'Direct Message',
    avatar: isGroup ? '/avatars/avatar-2.webp' : otherMember?.avatar || '/avatars/avatar-1.webp',
    isGroup,
    status: isGroup ? 'online' : otherMember?.status || 'offline',
    memberCount: isGroup ? raw.members.length : undefined,
    otherUserId: otherMember?._id,
    lastMessage: raw.lastMessage?.content || 'No messages yet',
    lastMessageTime: formatShortTime(raw.lastMessageAt || raw.updatedAt),
    unreadCount: 0,
  };
}

export function mapMessage(raw: BackendMessage): Message {
  const replyObj =
    raw.replyTo && typeof raw.replyTo === 'object' ? raw.replyTo : undefined;
  return {
    id: raw._id,
    conversationId: raw.conversationId,
    senderId: raw.senderId,
    text: raw.content,
    timestamp: formatShortTime(raw.createdAt),
    type: raw.type,
    originalName: raw.originalName,
    mimeType: raw.mimeType,
    status: raw.status,
    editedAt: raw.editedAt,
    deletedForEveryone: raw.deletedForEveryone,
    reactions: raw.reactions,
    replyTo: replyObj
      ? {
          id: replyObj._id,
          text: replyObj.deletedForEveryone
            ? 'Original message deleted'
            : replyObj.content,
          senderId: replyObj.senderId,
          deletedForEveryone: replyObj.deletedForEveryone,
        }
      : undefined,
  };
}

export async function fetchConversations(): Promise<BackendConversation[]> {
  const res = await apiFetch<{ status: string; conversations: BackendConversation[] }>(
    '/conversations',
  );
  return res.conversations;
}

export async function searchUsers(query: string): Promise<BackendUser[]> {
  const params = new URLSearchParams();
  if (query.trim()) params.set('search', query.trim());
  params.set('limit', '20');
  const res = await apiFetch<{ status: string; users: BackendUser[] }>(
    `/users?${params.toString()}`,
  );
  return res.users;
}

export async function createDirectConversation(
  recipientId: string,
): Promise<BackendConversation> {
  const res = await apiFetch<{ status: string; conversation: BackendConversation }>(
    '/conversations/direct',
    {
      method: 'POST',
      body: { recipientId },
    },
  );
  return res.conversation;
}

export async function createGroupConversation(
  name: string,
  memberIds: string[],
): Promise<BackendConversation> {
  const res = await apiFetch<{ status: string; conversation: BackendConversation }>(
    '/conversations/group',
    {
      method: 'POST',
      body: { name, memberIds },
    },
  );
  return res.conversation;
}

export async function fetchMessages(
  conversationId: string,
  limit = 30,
  cursor?: string | null,
): Promise<{ messages: BackendMessage[]; nextCursor: string | null; hasMore: boolean }> {
  const params = new URLSearchParams({ limit: String(limit) });
  if (cursor) params.set('cursor', cursor);
  const res = await apiFetch<{
    status: string;
    messages: BackendMessage[];
    nextCursor: string | null;
    hasMore: boolean;
  }>(`/conversations/${conversationId}/messages?${params.toString()}`);
  return {
    messages: res.messages,
    nextCursor: res.nextCursor,
    hasMore: res.hasMore,
  };
}

export interface UploadedAsset {
  url: string;
  publicId: string;
  resourceType: string;
  format?: string;
  bytes: number;
  originalName: string;
  mimeType: string;
}

export function uploadAttachment(
  conversationId: string,
  file: File,
  onProgress?: (percent: number) => void,
): Promise<UploadedAsset> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const formData = new FormData();
    formData.append('file', file);

    xhr.open('POST', `/api/conversations/${conversationId}/uploads`);
    xhr.withCredentials = true;

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      try {
        const data = JSON.parse(xhr.responseText) as {
          asset?: UploadedAsset;
          message?: string;
        };
        if (xhr.status >= 200 && xhr.status < 300 && data.asset) {
          resolve(data.asset);
        } else {
          reject(new Error(data.message || `Upload failed (${xhr.status})`));
        }
      } catch {
        reject(new Error('Invalid upload response from server.'));
      }
    };

    xhr.onerror = () => reject(new Error('Network error during file upload.'));
    xhr.send(formData);
  });
}

export async function sendMessageApi(
  conversationId: string,
  content: string,
  clientMessageId: string,
  replyTo?: string,
): Promise<BackendMessage> {
  const res = await apiFetch<{ status: string; message: BackendMessage }>(
    `/conversations/${conversationId}/messages`,
    {
      method: 'POST',
      body: { content, type: 'text', clientMessageId, ...(replyTo ? { replyTo } : {}) },
    },
  );
  return res.message;
}

export async function editMessageApi(
  conversationId: string,
  messageId: string,
  content: string,
): Promise<BackendMessage> {
  const res = await apiFetch<{ status: string; message: BackendMessage }>(
    `/conversations/${conversationId}/messages/${messageId}`,
    {
      method: 'PATCH',
      body: { content },
    },
  );
  return res.message;
}

export async function deleteMessageApi(
  conversationId: string,
  messageId: string,
  scope: 'me' | 'everyone',
): Promise<BackendMessage> {
  const res = await apiFetch<{ status: string; message: BackendMessage }>(
    `/conversations/${conversationId}/messages/${messageId}?scope=${scope}`,
    { method: 'DELETE' },
  );
  return res.message;
}

export async function toggleReactionApi(
  conversationId: string,
  messageId: string,
  emoji: string,
): Promise<BackendMessage> {
  const res = await apiFetch<{ status: string; message: BackendMessage }>(
    `/conversations/${conversationId}/messages/${messageId}/reactions`,
    {
      method: 'POST',
      body: { emoji },
    },
  );
  return res.message;
}

export async function searchMessagesApi(
  conversationId: string,
  query: string,
): Promise<BackendMessage[]> {
  const params = new URLSearchParams({ q: query.trim(), limit: '20' });
  const res = await apiFetch<{ status: string; messages: BackendMessage[] }>(
    `/conversations/${conversationId}/messages/search?${params.toString()}`,
  );
  return res.messages;
}

export async function updateConversationPreferencesApi(
  conversationId: string,
  prefs: { pinned?: boolean; archived?: boolean; muted?: boolean },
): Promise<{ pinned: boolean; archived: boolean; muted: boolean }> {
  const res = await apiFetch<{
    status: string;
    preferences: { pinned: boolean; archived: boolean; muted: boolean };
  }>(`/conversations/${conversationId}/preferences`, {
    method: 'PATCH',
    body: prefs,
  });
  return res.preferences;
}
