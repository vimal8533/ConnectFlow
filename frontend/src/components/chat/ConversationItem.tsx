import { memo } from 'react';
import type { Conversation } from '../../types/chat';
import { Avatar } from '../ui/Avatar';

interface ConversationItemProps {
  conversation: Conversation;
  isActive: boolean;
  onSelect: (id: string) => void;
}

export const ConversationItem = memo(function ConversationItem({
  conversation,
  isActive,
  onSelect,
}: ConversationItemProps) {
  return (
    <button
      type="button"
      onClick={() => onSelect(conversation.id)}
      aria-current={isActive ? 'true' : undefined}
      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
        isActive
          ? 'border border-primary/40 bg-primary-container/80 text-on-surface shadow-sm'
          : 'border border-transparent hover:bg-surface-container/60'
      }`}
    >
      <Avatar
        src={conversation.avatar}
        alt={conversation.name}
        status={conversation.status}
        showStatus={!conversation.isGroup}
      />

      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate font-display text-sm font-semibold text-on-surface">
            {conversation.name}
          </span>
          <div className="flex shrink-0 items-center gap-1">
            {conversation.pinned && (
              <span
                className="material-symbols-outlined text-[13px] text-primary"
                aria-label="Pinned"
                title="Pinned"
              >
                push_pin
              </span>
            )}
            {conversation.muted && (
              <span
                className="material-symbols-outlined text-[13px] text-on-surface-variant"
                aria-label="Muted"
                title="Muted"
              >
                notifications_off
              </span>
            )}
            <span className="font-mono text-[11px] text-on-surface-variant">
              {conversation.lastMessageTime}
            </span>
          </div>
        </div>

        <div className="mt-0.5 flex items-center justify-between gap-2">
          <p
            className={`truncate text-xs ${
              conversation.isTyping
                ? 'font-medium text-primary'
                : conversation.unreadCount > 0
                  ? 'font-medium text-on-surface'
                  : 'text-on-surface-variant'
            }`}
          >
            {conversation.isTyping ? 'Typing…' : conversation.lastMessage}
          </p>

          {conversation.unreadCount > 0 && (
            <span
              aria-label={`${conversation.unreadCount} unread messages`}
              className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-primary px-1.5 font-mono text-[11px] font-medium text-on-primary"
            >
              {conversation.unreadCount}
            </span>
          )}
        </div>
      </div>
    </button>
  );
});
