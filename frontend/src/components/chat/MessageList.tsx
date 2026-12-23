import { useEffect, useRef } from 'react';
import type { Message } from '../../types/chat';
import { MessageBubble } from './MessageBubble';

interface MessageListProps {
  messages: Message[];
  currentUserId: string;
  isTyping?: boolean;
  onReply?: (message: Message) => void;
  onEdit?: (message: Message) => void;
  onDelete?: (message: Message, scope: 'me' | 'everyone') => void;
  onReact?: (message: Message, emoji: string) => void;
}

export function MessageList({
  messages,
  currentUserId,
  isTyping = false,
  onReply,
  onEdit,
  onDelete,
  onReact,
}: MessageListProps) {
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, isTyping]);

  return (
    <div
      role="log"
      aria-live="polite"
      aria-label="Message history"
      className="flex-1 space-y-3 overflow-y-auto px-4 py-5 md:px-6"
    >
      <div className="flex justify-center">
        <span className="rounded-full border border-outline-variant bg-surface-lowest/80 px-3 py-1 font-mono text-[11px] text-on-surface-variant">
          Today
        </span>
      </div>

      {messages.map((message) => (
        <MessageBubble
          key={message.id}
          message={message}
          isOutgoing={message.senderId === currentUserId}
          onReply={onReply}
          onEdit={onEdit}
          onDelete={onDelete}
          onReact={onReact}
        />
      ))}

      {isTyping && (
        <div className="flex justify-start">
          <div className="inline-flex items-center gap-1 rounded-2xl rounded-bl-sm border border-outline-variant bg-surface-lowest px-4 py-2.5 text-xs text-on-surface-variant">
            <span>Typing</span>
            <span className="h-1.5 w-1.5 rounded-full bg-primary/70" />
            <span className="h-1.5 w-1.5 rounded-full bg-primary/50" />
            <span className="h-1.5 w-1.5 rounded-full bg-primary/30" />
          </div>
        </div>
      )}

      <div ref={bottomRef} />
    </div>
  );
}
