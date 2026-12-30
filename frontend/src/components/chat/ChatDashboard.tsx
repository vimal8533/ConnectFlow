import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import {
  type BackendMessage,
  createDirectConversation,
  createGroupConversation,
  deleteMessageApi,
  editMessageApi,
  fetchConversations,
  fetchMessages,
  mapConversation,
  mapMessage,
  sendMessageApi,
  toggleReactionApi,
  updateConversationPreferencesApi,
  uploadAttachment,
} from '../../services/chatApi';
import type { Conversation, ConversationFilter, Message } from '../../types/chat';
import { ConversationList } from './ConversationList';
import { ChatHeader } from './ChatHeader';
import { MessageList } from './MessageList';
import { MessageComposer } from './MessageComposer';
import { NavRail } from '../layout/NavRail';
import { ConversationListSkeleton } from './skeletons/ConversationListSkeleton';
import { MessageListSkeleton } from './skeletons/ChatPaneSkeleton';

const CreateGroupModal = lazy(() =>
  import('../groups/CreateGroupModal').then((module) => ({
    default: module.CreateGroupModal,
  })),
);

const NewChatModal = lazy(() =>
  import('./NewChatModal').then((module) => ({
    default: module.NewChatModal,
  })),
);

const CallModal = lazy(() =>
  import('./CallModal').then((module) => ({
    default: module.CallModal,
  })),
);

const CallHistoryModal = lazy(() =>
  import('./CallHistoryModal').then((module) => ({
    default: module.CallHistoryModal,
  })),
);

const AiAssistantModal = lazy(() =>
  import('./AiAssistantModal').then((module) => ({
    default: module.AiAssistantModal,
  })),
);

const iceServers: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
];
const turnUrl = import.meta.env.VITE_TURN_URL as string | undefined;
const turnUsername = import.meta.env.VITE_TURN_USERNAME as string | undefined;
const turnCredential = import.meta.env.VITE_TURN_CREDENTIAL as string | undefined;
if (turnUrl && turnUsername && turnCredential) {
  iceServers.push({ urls: turnUrl, username: turnUsername, credential: turnCredential });
}

const RTC_CONFIG: RTCConfiguration = { iceServers };

export function ChatDashboard() {
  const { user } = useAuth();
  const { socket, connectionState } = useSocket();
  const currentUserId = user?.id ?? '';

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loadingConversations, setLoadingConversations] = useState(true);
  const [conversationsError, setConversationsError] = useState<string | null>(null);

  const [messagesByConv, setMessagesByConv] = useState<Record<string, Message[]>>({});
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [cursorByConv, setCursorByConv] = useState<Record<string, string | null>>({});
  const [hasMoreByConv, setHasMoreByConv] = useState<Record<string, boolean>>({});

  const [activeId, setActiveId] = useState<string | null>(null);
  const [mobileShowChat, setMobileShowChat] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<ConversationFilter>('all');
  const [isNewChatModalOpen, setIsNewChatModalOpen] = useState(false);
  const [isGroupModalOpen, setIsGroupModalOpen] = useState(false);
  const [isCallHistoryOpen, setIsCallHistoryOpen] = useState(false);
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [isInfoOpen, setIsInfoOpen] = useState(false);
  const [replyingTo, setReplyingTo] = useState<Message | null>(null);

  const [callState, setCallState] = useState<{
    open: boolean;
    mode: 'audio' | 'video';
    isIncoming: boolean;
    conversationId: string;
    offer?: RTCSessionDescriptionInit;
  } | null>(null);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const peerRef = useRef<RTCPeerConnection | null>(null);

  const activeRequestRef = useRef<string | null>(null);
  const conversationsRef = useRef<Conversation[]>([]);
  conversationsRef.current = conversations;

  const loadConversations = useCallback(async () => {
    if (!currentUserId) return;
    setLoadingConversations(true);
    setConversationsError(null);
    try {
      const raw = await fetchConversations();
      const mapped = raw.map((conv) => mapConversation(conv, currentUserId));
      setConversations(mapped);
      setActiveId((prev) => prev ?? mapped[0]?.id ?? null);
    } catch (err) {
      setConversationsError(
        err instanceof Error ? err.message : 'Unable to load conversations.',
      );
    } finally {
      setLoadingConversations(false);
    }
  }, [currentUserId]);

  useEffect(() => {
    void loadConversations();
  }, [loadConversations]);

  // Join active conversation room & handle real-time messages with deduplication
  useEffect(() => {
    if (!socket || !activeId || connectionState !== 'connected') return;

    socket.emit('join_conversation', activeId);

    const handleNewMessage = (raw: BackendMessage) => {
      const mapped = mapMessage(raw);
      const isActive = mapped.conversationId === activeId;
      setMessagesByConv((prev) => {
        const list = prev[mapped.conversationId] ?? [];
        if (list.some((item) => item.id === mapped.id)) return prev;
        return { ...prev, [mapped.conversationId]: [...list, mapped] };
      });
      setConversations((prev) => {
        const updated = prev.map((conv) =>
          conv.id === mapped.conversationId
            ? {
                ...conv,
                lastMessage: mapped.text,
                lastMessageTime: mapped.timestamp,
                unreadCount:
                  !isActive && raw.senderId !== currentUserId && !conv.muted
                    ? conv.unreadCount + 1
                    : conv.unreadCount,
              }
            : conv,
        );
        const target = updated.find((conv) => conv.id === mapped.conversationId);
        return target
          ? [target, ...updated.filter((c) => c.id !== mapped.conversationId)]
          : updated;
      });
      if (raw.senderId !== currentUserId) {
        socket.emit('mark_delivered', {
          conversationId: mapped.conversationId,
          messageId: mapped.id,
        });
        if (isActive && document.visibilityState === 'visible') {
          socket.emit('mark_read', {
            conversationId: mapped.conversationId,
            messageId: mapped.id,
          });
        }
      }
      if (
        raw.senderId !== currentUserId &&
        document.visibilityState !== 'visible' &&
        typeof Notification !== 'undefined' &&
        Notification.permission === 'granted'
      ) {
        const conv = conversationsRef.current.find((c) => c.id === mapped.conversationId);
        if (!conv?.muted) {
          new Notification(conv?.name || 'New message', { body: mapped.text });
        }
      }
    };

    const handlePresence = (payload: {
      userId: string;
      status: 'online' | 'offline';
    }) => {
      setConversations((prev) =>
        prev.map((conv) =>
          !conv.isGroup && conv.otherUserId === payload.userId
            ? { ...conv, status: payload.status }
            : conv,
        ),
      );
    };

    const handleTyping = (payload: { conversationId: string; userId: string }) => {
      if (payload.userId === currentUserId) return;
      setConversations((prev) =>
        prev.map((conv) =>
          conv.id === payload.conversationId ? { ...conv, isTyping: true } : conv,
        ),
      );
    };

    const handleStoppedTyping = (payload: { conversationId: string; userId: string }) => {
      if (payload.userId === currentUserId) return;
      setConversations((prev) =>
        prev.map((conv) =>
          conv.id === payload.conversationId ? { ...conv, isTyping: false } : conv,
        ),
      );
    };

    const handleReceipt = (payload: {
      conversationId: string;
      messageId: string;
      status: 'delivered' | 'read';
    }) => {
      setMessagesByConv((prev) => {
        const list = prev[payload.conversationId];
        if (!list) return prev;
        return {
          ...prev,
          [payload.conversationId]: list.map((msg) =>
            msg.id === payload.messageId ? { ...msg, status: payload.status } : msg,
          ),
        };
      });
    };

    const handleReceiptBatch = (payload: {
      conversationId: string;
      status: 'read';
      userId: string;
    }) => {
      if (payload.userId === currentUserId) return;
      setMessagesByConv((prev) => {
        const list = prev[payload.conversationId];
        if (!list) return prev;
        return {
          ...prev,
          [payload.conversationId]: list.map((msg) =>
            msg.senderId === currentUserId ? { ...msg, status: payload.status } : msg,
          ),
        };
      });
    };

    const handleReconnect = () => {
      void loadConversations();
      socket.emit('join_conversation', activeId);
    };

    const cleanupCall = () => {
      peerRef.current?.close();
      peerRef.current = null;
      setLocalStream((prev) => {
        prev?.getTracks().forEach((t) => t.stop());
        return null;
      });
      setRemoteStream(null);
      setCallState(null);
    };

    const handleCallIncoming = (payload: {
      conversationId: string;
      mode: 'audio' | 'video';
      offer: RTCSessionDescriptionInit;
    }) => {
      setCallState({
        open: true,
        mode: payload.mode,
        isIncoming: true,
        conversationId: payload.conversationId,
        offer: payload.offer,
      });
    };

    const handleCallAnswered = async (payload: { answer: RTCSessionDescriptionInit }) => {
      if (peerRef.current && payload.answer) {
        await peerRef.current.setRemoteDescription(payload.answer);
      }
    };

    const handleIceCandidate = async (payload: { candidate: RTCIceCandidateInit }) => {
      if (peerRef.current && payload.candidate) {
        await peerRef.current.addIceCandidate(payload.candidate);
      }
    };

    const handleMessageUpdated = (raw: BackendMessage) => {
      const mapped = mapMessage(raw);
      setMessagesByConv((prev) => {
        const list = prev[mapped.conversationId];
        if (!list) return prev;
        return {
          ...prev,
          [mapped.conversationId]: list.map((m) => (m.id === mapped.id ? mapped : m)),
        };
      });
    };

    socket.on('new_message', handleNewMessage);
    socket.on('message_updated', handleMessageUpdated);
    socket.on('presence_update', handlePresence);
    socket.on('user_typing', handleTyping);
    socket.on('user_stopped_typing', handleStoppedTyping);
    socket.on('receipt_updated', handleReceipt);
    socket.on('receipt_updated_batch', handleReceiptBatch);
    socket.on('call_incoming', handleCallIncoming);
    socket.on('call_answered', handleCallAnswered);
    socket.on('call_ice_candidate', handleIceCandidate);
    socket.on('call_rejected', cleanupCall);
    socket.on('call_ended', cleanupCall);
    socket.io.on('reconnect', handleReconnect);

    return () => {
      socket.off('new_message', handleNewMessage);
      socket.off('message_updated', handleMessageUpdated);
      socket.off('presence_update', handlePresence);
      socket.off('user_typing', handleTyping);
      socket.off('user_stopped_typing', handleStoppedTyping);
      socket.off('receipt_updated', handleReceipt);
      socket.off('receipt_updated_batch', handleReceiptBatch);
      socket.off('call_incoming', handleCallIncoming);
      socket.off('call_answered', handleCallAnswered);
      socket.off('call_ice_candidate', handleIceCandidate);
      socket.off('call_rejected', cleanupCall);
      socket.off('call_ended', cleanupCall);
      socket.io.off('reconnect', handleReconnect);
    };
  }, [socket, activeId, connectionState, currentUserId, loadConversations]);

  const endCall = useCallback(() => {
    if (socket && callState) {
      socket.emit('call_end', { conversationId: callState.conversationId });
    }
    peerRef.current?.close();
    peerRef.current = null;
    localStream?.getTracks().forEach((t) => t.stop());
    setLocalStream(null);
    setRemoteStream(null);
    setCallState(null);
  }, [socket, callState, localStream]);

  const startCall = useCallback(
    async (mode: 'audio' | 'video') => {
      if (!socket || !activeId) return;
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: mode === 'video',
      });
      setLocalStream(stream);
      const pc = new RTCPeerConnection(RTC_CONFIG);
      peerRef.current = pc;
      stream.getTracks().forEach((track) => pc.addTrack(track, stream));
      pc.ontrack = (event) => setRemoteStream(event.streams[0] ?? null);
      pc.onicecandidate = (event) => {
        if (event.candidate) {
          socket.emit('call_ice_candidate', {
            conversationId: activeId,
            candidate: event.candidate,
          });
        }
      };
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      setCallState({ open: true, mode, isIncoming: false, conversationId: activeId });
      socket.emit('call_offer', { conversationId: activeId, offer, mode });
    },
    [socket, activeId],
  );

  const acceptCall = useCallback(async () => {
    if (!socket || !callState?.offer) return;
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: true,
      video: callState.mode === 'video',
    });
    setLocalStream(stream);
    const pc = new RTCPeerConnection(RTC_CONFIG);
    peerRef.current = pc;
    stream.getTracks().forEach((track) => pc.addTrack(track, stream));
    pc.ontrack = (event) => setRemoteStream(event.streams[0] ?? null);
    pc.onicecandidate = (event) => {
      if (event.candidate) {
        socket.emit('call_ice_candidate', {
          conversationId: callState.conversationId,
          candidate: event.candidate,
        });
      }
    };
    await pc.setRemoteDescription(callState.offer);
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    socket.emit('call_answer', { conversationId: callState.conversationId, answer });
  }, [socket, callState]);

  useEffect(() => {
    if (!activeId) return;
    activeRequestRef.current = activeId;
    setLoadingMessages(true);
    fetchMessages(activeId, 30)
      .then((res) => {
        if (activeRequestRef.current !== activeId) return;
        const chronological = res.messages.map(mapMessage).reverse();
        setMessagesByConv((prev) => ({ ...prev, [activeId]: chronological }));
        setCursorByConv((prev) => ({ ...prev, [activeId]: res.nextCursor }));
        setHasMoreByConv((prev) => ({ ...prev, [activeId]: res.hasMore }));
      })
      .catch(() => {
        // Keep UI stable on transient fetch errors
      })
      .finally(() => {
        if (activeRequestRef.current === activeId) {
          setLoadingMessages(false);
        }
      });
  }, [activeId]);

  const handleLoadEarlier = useCallback(async () => {
    if (!activeId || !hasMoreByConv[activeId]) return;
    const cursor = cursorByConv[activeId];
    if (!cursor) return;
    const res = await fetchMessages(activeId, 30, cursor);
    const older = res.messages.map(mapMessage).reverse();
    setMessagesByConv((prev) => ({
      ...prev,
      [activeId]: [...older, ...(prev[activeId] ?? [])],
    }));
    setCursorByConv((prev) => ({ ...prev, [activeId]: res.nextCursor }));
    setHasMoreByConv((prev) => ({ ...prev, [activeId]: res.hasMore }));
  }, [activeId, cursorByConv, hasMoreByConv]);

  const filteredConversations = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const list = conversations.filter((conv) => {
      if (filter === 'archived') return Boolean(conv.archived);
      if (conv.archived) return false;
      if (filter === 'online' && conv.status !== 'online') return false;
      if (filter === 'unread' && conv.unreadCount === 0) return false;
      if (filter === 'groups' && !conv.isGroup) return false;
      if (!query) return true;
      return (
        conv.name.toLowerCase().includes(query) ||
        conv.lastMessage.toLowerCase().includes(query)
      );
    });
    return [...list].sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));
  }, [conversations, filter, searchQuery]);

  const activeConversation = useMemo(
    () => conversations.find((conv) => conv.id === activeId) ?? null,
    [conversations, activeId],
  );

  const activeMessages = useMemo(
    () => (activeId ? (messagesByConv[activeId] ?? []) : []),
    [messagesByConv, activeId],
  );

  const handleSelectConversation = useCallback((id: string) => {
    setActiveId(id);
    setMobileShowChat(true);
    setConversations((prev) =>
      prev.map((conv) => (conv.id === id ? { ...conv, unreadCount: 0 } : conv)),
    );
  }, []);

  const handleBackToList = useCallback(() => {
    setMobileShowChat(false);
  }, []);

  const handleOpenNewChat = useCallback(() => {
    setIsNewChatModalOpen(true);
  }, []);

  const handleCloseNewChat = useCallback(() => {
    setIsNewChatModalOpen(false);
  }, []);

  const handleStartDirectChat = useCallback(
    async (recipientId: string) => {
      const created = await createDirectConversation(recipientId);
      const mapped = mapConversation(created, currentUserId);
      setConversations((prev) => {
        if (prev.some((conv) => conv.id === mapped.id)) return prev;
        return [mapped, ...prev];
      });
      setActiveId(mapped.id);
      setMobileShowChat(true);
    },
    [currentUserId],
  );

  const handleOpenCreateGroup = useCallback(() => {
    setIsGroupModalOpen(true);
  }, []);

  const handleCloseCreateGroup = useCallback(() => {
    setIsGroupModalOpen(false);
  }, []);

  const handleCreateGroup = useCallback(
    async (name: string, memberIds: string[]) => {
      const created = await createGroupConversation(name, memberIds);
      const mapped = mapConversation(created, currentUserId);
      setConversations((prev) => [mapped, ...prev]);
      setActiveId(mapped.id);
      setMobileShowChat(true);
    },
    [currentUserId],
  );

  const handleSendFile = useCallback(
    (file: File) => {
      if (!activeId) return;
      if (file.size > 10 * 1024 * 1024) return;
      const clientMessageId =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `file-${Date.now()}`;

      void uploadAttachment(activeId, file).then((asset) => {
        const msgType = asset.mimeType.startsWith('image/') ? 'image' : 'file';
        if (socket && connectionState === 'connected') {
          socket.emit('send_message', {
            conversationId: activeId,
            content: asset.url,
            type: msgType,
            originalName: asset.originalName,
            mimeType: asset.mimeType,
            clientMessageId,
          });
        } else {
          void sendMessageApi(activeId, asset.url, clientMessageId);
        }
      });
    },
    [activeId, socket, connectionState],
  );

  const handleEditMessage = useCallback(
    (message: Message) => {
      const nextText = window.prompt('Edit message:', message.text);
      if (!nextText || nextText.trim() === '' || nextText.trim() === message.text) return;
      void editMessageApi(message.conversationId, message.id, nextText.trim()).then((saved) => {
        const mapped = mapMessage(saved);
        socket?.emit('message_updated', {
          conversationId: message.conversationId,
          messageId: saved._id,
        });
        setMessagesByConv((prev) => {
          const list = prev[mapped.conversationId];
          if (!list) return prev;
          return {
            ...prev,
            [mapped.conversationId]: list.map((m) => (m.id === mapped.id ? mapped : m)),
          };
        });
      });
    },
    [socket],
  );

  const handleDeleteMessage = useCallback(
    (message: Message, scope: 'me' | 'everyone') => {
      void deleteMessageApi(message.conversationId, message.id, scope).then((saved) => {
        setMessagesByConv((prev) => {
          const list = prev[message.conversationId];
          if (!list) return prev;
          if (scope === 'me') {
            return {
              ...prev,
              [message.conversationId]: list.filter((m) => m.id !== message.id),
            };
          }
          socket?.emit('message_updated', {
            conversationId: message.conversationId,
            messageId: saved._id,
          });
          const mapped = mapMessage(saved);
          return {
            ...prev,
            [message.conversationId]: list.map((m) => (m.id === mapped.id ? mapped : m)),
          };
        });
      });
    },
    [socket],
  );

  const handleReactMessage = useCallback(
    (message: Message, emoji: string) => {
      void toggleReactionApi(message.conversationId, message.id, emoji).then((saved) => {
        const mapped = mapMessage(saved);
        socket?.emit('message_updated', {
          conversationId: message.conversationId,
          messageId: saved._id,
        });
        setMessagesByConv((prev) => {
          const list = prev[mapped.conversationId];
          if (!list) return prev;
          return {
            ...prev,
            [mapped.conversationId]: list.map((m) => (m.id === mapped.id ? mapped : m)),
          };
        });
      });
    },
    [socket],
  );

  const handleTogglePreference = useCallback(
    (key: 'pinned' | 'archived' | 'muted') => {
      if (!activeConversation) return;
      const nextValue = !activeConversation[key];
      void updateConversationPreferencesApi(activeConversation.id, {
        [key]: nextValue,
      }).then((prefs) => {
        setConversations((prev) =>
          prev.map((c) => (c.id === activeConversation.id ? { ...c, ...prefs } : c)),
        );
      });
    },
    [activeConversation],
  );

  const handleSendMessage = useCallback(
    (text: string) => {
      if (!activeId) return;
      const clientMessageId =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `msg-${Date.now()}`;

      const appendSaved = (saved: BackendMessage) => {
        const mapped = mapMessage(saved);
        setMessagesByConv((prev) => {
          const list = prev[activeId] ?? [];
          if (list.some((item) => item.id === mapped.id)) return prev;
          return { ...prev, [activeId]: [...list, mapped] };
        });
        setConversations((prev) => {
          const updated = prev.map((conv) =>
            conv.id === activeId
              ? { ...conv, lastMessage: mapped.text, lastMessageTime: mapped.timestamp }
              : conv,
          );
          const target = updated.find((conv) => conv.id === activeId);
          return target ? [target, ...updated.filter((c) => c.id !== activeId)] : updated;
        });
      };

      if (socket && connectionState === 'connected') {
        socket.emit(
          'send_message',
          {
            conversationId: activeId,
            content: text,
            type: 'text',
            clientMessageId,
            replyTo: replyingTo?.id,
          },
          (ack?: { status: string; message?: BackendMessage }) => {
            if (ack?.status === 'ok' && ack.message) {
              appendSaved(ack.message);
            }
          },
        );
      } else {
        void sendMessageApi(activeId, text, clientMessageId, replyingTo?.id).then(appendSaved);
      }
      setReplyingTo(null);
    },
    [activeId, socket, connectionState, replyingTo],
  );

  const unreadTotal = useMemo(
    () => conversations.reduce((sum, conv) => sum + conv.unreadCount, 0),
    [conversations],
  );

  return (
    <div className="fixed inset-0 flex h-[100dvh] w-full max-w-full overflow-hidden bg-surface">
      <NavRail
        onOpenNewChat={handleOpenNewChat}
        onOpenCreateGroup={handleOpenCreateGroup}
        onOpenCallHistory={() => setIsCallHistoryOpen(true)}
        onOpenAi={() => setIsAiModalOpen(true)}
        unreadTotal={unreadTotal}
      />
      <div
        className={`${mobileShowChat ? 'hidden md:flex' : 'flex'} h-full w-full min-w-0 max-w-full overflow-hidden md:w-auto`}
      >
        {loadingConversations ? (
          <ConversationListSkeleton />
        ) : conversationsError ? (
          <aside className="surface-panel flex h-full w-full flex-col items-center justify-center gap-3 border-r border-outline-variant bg-surface-lowest p-6 text-center md:w-80 lg:w-[340px]">
            <p className="text-sm text-error">{conversationsError}</p>
            <button
              type="button"
              onClick={() => void loadConversations()}
              className="cta-primary rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary"
            >
              Retry
            </button>
          </aside>
        ) : (
          <ConversationList
            conversations={filteredConversations}
            activeId={activeId}
            searchQuery={searchQuery}
            filter={filter}
            onSearchChange={setSearchQuery}
            onFilterChange={setFilter}
            onSelectConversation={handleSelectConversation}
            onOpenNewChat={handleOpenNewChat}
            onOpenCreateGroup={handleOpenCreateGroup}
            onOpenCallHistory={() => setIsCallHistoryOpen(true)}
          />
        )}
      </div>

      <main
        className={`${mobileShowChat ? 'flex' : 'hidden md:flex'} h-full min-w-0 flex-1 flex-col`}
      >
        {activeConversation ? (
          <>
            <ChatHeader
              conversation={activeConversation}
              onBack={handleBackToList}
              onToggleInfo={() => setIsInfoOpen((prev) => !prev)}
              onStartCall={(mode) => void startCall(mode)}
            />
            {isInfoOpen && (
              <div className="surface-panel flex items-center justify-between border-b border-outline-variant bg-surface-low px-5 py-3 text-xs">
                <div>
                  <p className="font-display text-sm font-semibold text-on-surface">
                    {activeConversation.name}
                  </p>
                  <p className="text-on-surface-variant">
                    {activeConversation.isGroup
                      ? `Group · ${activeConversation.memberCount ?? 0} members`
                      : `Direct chat · ${activeConversation.status}`}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsAiModalOpen(true)}
                    className="rounded-lg border border-primary/40 bg-primary-container/50 px-2 py-1 font-medium text-on-primary-container hover:bg-primary-container"
                  >
                    AI
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTogglePreference('pinned')}
                    className="rounded-lg border border-outline-variant px-2 py-1 text-on-surface hover:bg-surface-container"
                  >
                    {activeConversation.pinned ? 'Unpin' : 'Pin'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTogglePreference('muted')}
                    className="rounded-lg border border-outline-variant px-2 py-1 text-on-surface hover:bg-surface-container"
                  >
                    {activeConversation.muted ? 'Unmute' : 'Mute'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTogglePreference('archived')}
                    className="rounded-lg border border-outline-variant px-2 py-1 text-on-surface hover:bg-surface-container"
                  >
                    {activeConversation.archived ? 'Unarchive' : 'Archive'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsInfoOpen(false)}
                    className="font-medium text-primary hover:underline"
                  >
                    Close
                  </button>
                </div>
              </div>
            )}
            {connectionState === 'reconnecting' && (
              <div
                role="status"
                className="bg-warning/15 px-4 py-1.5 text-center text-xs font-medium text-on-surface"
              >
                Reconnecting to real-time server…
              </div>
            )}
            {loadingMessages && activeMessages.length === 0 ? (
              <MessageListSkeleton />
            ) : (
              <>
                {hasMoreByConv[activeConversation.id] && (
                  <div className="flex justify-center pt-3">
                    <button
                      type="button"
                      onClick={() => void handleLoadEarlier()}
                      className="rounded-full border border-outline-variant bg-surface-lowest px-3 py-1 text-xs font-medium text-on-surface-variant hover:bg-surface-container"
                    >
                      Load earlier messages
                    </button>
                  </div>
                )}
                <MessageList
                  messages={activeMessages}
                  currentUserId={currentUserId}
                  isTyping={activeConversation.isTyping}
                  onReply={(msg) => setReplyingTo(msg)}
                  onEdit={handleEditMessage}
                  onDelete={handleDeleteMessage}
                  onReact={handleReactMessage}
                />
                {replyingTo && (
                  <div className="flex items-center justify-between gap-2 border-t border-outline-variant bg-surface-low px-4 py-2 text-xs">
                    <div className="min-w-0">
                      <span className="font-semibold text-primary">Replying to: </span>
                      <span className="truncate text-on-surface-variant">{replyingTo.text}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setReplyingTo(null)}
                      className="shrink-0 font-medium text-on-surface-variant hover:text-on-surface"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </>
            )}
            <MessageComposer
              onSendMessage={handleSendMessage}
              onSelectFile={handleSendFile}
              onOpenAi={() => setIsAiModalOpen(true)}
            />
          </>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
            <span
              className="material-symbols-outlined text-5xl text-on-surface-variant/60"
              aria-hidden="true"
            >
              chat_bubble_outline
            </span>
            <p className="mt-3 font-display text-lg font-semibold text-on-surface">
              No conversation selected
            </p>
            <p className="mt-1 text-sm text-on-surface-variant">
              Create a group or select a thread from the sidebar.
            </p>
          </div>
        )}
      </main>

      {isNewChatModalOpen && (
        <Suspense fallback={null}>
          <NewChatModal
            onClose={handleCloseNewChat}
            onSelectUser={handleStartDirectChat}
          />
        </Suspense>
      )}

      {callState?.open && (
        <Suspense fallback={null}>
          <CallModal
            peerName={activeConversation?.name ?? 'Call'}
            mode={callState.mode}
            isIncoming={callState.isIncoming}
            localStream={localStream}
            remoteStream={remoteStream}
            onAccept={() => void acceptCall()}
            onReject={endCall}
            onEnd={endCall}
          />
        </Suspense>
      )}

      {isAiModalOpen && (
        <Suspense fallback={null}>
          <AiAssistantModal
            recentMessages={activeMessages.slice(-20).map((m) => m.text)}
            onClose={() => setIsAiModalOpen(false)}
            onUseText={(text) => handleSendMessage(text)}
          />
        </Suspense>
      )}

      {isCallHistoryOpen && (
        <Suspense fallback={null}>
          <CallHistoryModal
            currentUserId={currentUserId}
            onClose={() => setIsCallHistoryOpen(false)}
            onCallback={(convId, mode) => {
              setActiveId(convId);
              setMobileShowChat(true);
              void startCall(mode);
            }}
          />
        </Suspense>
      )}

      {isGroupModalOpen && (
        <Suspense fallback={null}>
          <CreateGroupModal
            onClose={handleCloseCreateGroup}
            onCreateGroup={handleCreateGroup}
          />
        </Suspense>
      )}
    </div>
  );
}
