import type { Conversation, Message, User } from '../types/chat';

export const CURRENT_USER: User = {
  id: 'me',
  name: 'Akansha Sharma',
  avatar: '/avatars/avatar-1.webp',
  status: 'online',
  role: 'Senior Frontend Engineer',
};

export const MOCK_CONTACTS: User[] = [
  {
    id: 'u-elena',
    name: 'Elena Vance',
    avatar: '/avatars/avatar-3.webp',
    status: 'online',
    role: 'Product Designer',
  },
  {
    id: 'u-marcus',
    name: 'Marcus Chen',
    avatar: '/avatars/avatar-4.webp',
    status: 'away',
    role: 'Backend Engineer',
  },
  {
    id: 'u-priya',
    name: 'Priya Nair',
    avatar: '/avatars/avatar-1.webp',
    status: 'offline',
    role: 'QA Lead',
  },
  {
    id: 'u-david',
    name: 'David Kim',
    avatar: '/avatars/avatar-2.webp',
    status: 'online',
    role: 'Mobile Engineer',
  },
  {
    id: 'u-sofia',
    name: 'Sofia Patel',
    avatar: '/avatars/avatar-5.webp',
    status: 'online',
    role: 'Frontend Architect',
  },
];

export const INITIAL_CONVERSATIONS: Conversation[] = [
  {
    id: 'conv-1',
    name: 'Product Design Team',
    avatar: '/avatars/avatar-2.webp',
    isGroup: true,
    status: 'online',
    memberCount: 6,
    lastMessage: 'The new Stitch shimmer tokens look super crisp!',
    lastMessageTime: '2m',
    unreadCount: 3,
    pinned: true,
  },
  {
    id: 'conv-2',
    name: 'Elena Vance',
    avatar: '/avatars/avatar-3.webp',
    isGroup: false,
    status: 'online',
    subtitle: 'Active now',
    lastMessage: 'Let me push the updated WebP assets to staging.',
    lastMessageTime: '14m',
    unreadCount: 0,
    isTyping: true,
  },
  {
    id: 'conv-3',
    name: 'Marcus Chen',
    avatar: '/avatars/avatar-4.webp',
    isGroup: false,
    status: 'away',
    subtitle: 'Last seen 1h ago',
    lastMessage: 'Socket.IO event contract looks good on our end.',
    lastMessageTime: '1h',
    unreadCount: 1,
  },
  {
    id: 'conv-4',
    name: 'Frontend Architecture',
    avatar: '/avatars/avatar-5.webp',
    isGroup: true,
    status: 'online',
    memberCount: 12,
    lastMessage: 'Vite build dropped below 120ms for HMR.',
    lastMessageTime: '3h',
    unreadCount: 0,
  },
  {
    id: 'conv-5',
    name: 'Priya Nair',
    avatar: '/avatars/avatar-1.webp',
    isGroup: false,
    status: 'offline',
    subtitle: 'Last seen yesterday',
    lastMessage: 'Thanks for reviewing the accessibility checklist!',
    lastMessageTime: 'Yesterday',
    unreadCount: 0,
  },
];

export const INITIAL_MESSAGES: Record<string, Message[]> = {
  'conv-1': [
    {
      id: 'm-1',
      conversationId: 'conv-1',
      senderId: 'u-elena',
      text: 'Hey team! I just reviewed the dark and light Stitch screens side by side.',
      timestamp: '10:12 AM',
    },
    {
      id: 'm-2',
      conversationId: 'conv-1',
      senderId: 'me',
      text: 'Awesome! I deduplicated the 63 embedded base64 images down to 5 WebP avatars.',
      timestamp: '10:14 AM',
      status: 'read',
    },
    {
      id: 'm-3',
      conversationId: 'conv-1',
      senderId: 'u-marcus',
      text: 'That is a massive performance win. The mobile master-detail layout feels super smooth too.',
      timestamp: '10:16 AM',
    },
    {
      id: 'm-4',
      conversationId: 'conv-1',
      senderId: 'u-elena',
      text: 'The new Stitch shimmer tokens look super crisp!',
      timestamp: '10:18 AM',
    },
  ],
  'conv-2': [
    {
      id: 'm-201',
      conversationId: 'conv-2',
      senderId: 'u-elena',
      text: 'Are the skeleton states independent from shimmer mode?',
      timestamp: '9:45 AM',
    },
    {
      id: 'm-202',
      conversationId: 'conv-2',
      senderId: 'me',
      text: 'Yes! They use their own CSS variables and respect prefers-reduced-motion.',
      timestamp: '9:47 AM',
      status: 'read',
    },
    {
      id: 'm-203',
      conversationId: 'conv-2',
      senderId: 'u-elena',
      text: 'Let me push the updated WebP assets to staging.',
      timestamp: '9:50 AM',
    },
  ],
  'conv-3': [
    {
      id: 'm-301',
      conversationId: 'conv-3',
      senderId: 'u-marcus',
      text: 'Socket.IO event contract looks good on our end.',
      timestamp: '8:30 AM',
    },
  ],
  'conv-4': [
    {
      id: 'm-401',
      conversationId: 'conv-4',
      senderId: 'u-priya',
      text: 'Vite build dropped below 120ms for HMR.',
      timestamp: 'Yesterday',
    },
  ],
  'conv-5': [
    {
      id: 'm-501',
      conversationId: 'conv-5',
      senderId: 'u-priya',
      text: 'Thanks for reviewing the accessibility checklist!',
      timestamp: 'Yesterday',
    },
  ],
};
