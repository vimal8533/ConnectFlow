export type PresenceStatus = 'online' | 'away' | 'offline';

export interface User {
  id: string;
  name: string;
  avatar: string;
  status: PresenceStatus;
  role?: string;
}

export type MessageStatus = 'sending' | 'sent' | 'delivered' | 'read' | 'failed';

export interface MessageReaction {
  emoji: string;
  userId: string;
}

export interface ReplyPreview {
  id: string;
  text: string;
  senderId: string;
  deletedForEveryone?: boolean;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  text: string;
  timestamp: string;
  type?: 'text' | 'image' | 'file' | 'system';
  originalName?: string;
  mimeType?: string;
  status?: MessageStatus;
  editedAt?: string;
  deletedForEveryone?: boolean;
  reactions?: MessageReaction[];
  replyTo?: ReplyPreview;
}

export interface Conversation {
  id: string;
  name: string;
  avatar: string;
  isGroup: boolean;
  status: PresenceStatus;
  subtitle?: string;
  lastMessage: string;
  lastMessageTime: string;
  unreadCount: number;
  pinned?: boolean;
  archived?: boolean;
  muted?: boolean;
  isTyping?: boolean;
  memberCount?: number;
  otherUserId?: string;
}

export type ConversationFilter = 'all' | 'online' | 'unread' | 'groups' | 'archived';
