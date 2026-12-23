import { memo } from 'react';
import type { Conversation } from '../../types/chat';
import { Avatar } from '../ui/Avatar';
import { IconButton } from '../ui/IconButton';

interface ChatHeaderProps {
  conversation: Conversation;
  onBack?: () => void;
  onToggleInfo?: () => void;
  onStartCall?: (mode: 'audio' | 'video') => void;
}

export const ChatHeader = memo(function ChatHeader({
  conversation,
  onBack,
  onToggleInfo,
  onStartCall,
}: ChatHeaderProps) {
  const statusText = conversation.isTyping
    ? 'Typing…'
    : conversation.isGroup
      ? `${conversation.memberCount ?? 0} members`
      : conversation.subtitle ??
        (conversation.status === 'online'
          ? 'Online'
          : conversation.status === 'away'
            ? 'Away'
            : 'Offline');

  const statusColor = conversation.isTyping
    ? 'text-primary font-medium'
    : conversation.isGroup
      ? 'text-on-surface-variant'
      : conversation.status === 'online'
        ? 'text-success font-medium'
        : conversation.status === 'away'
          ? 'text-warning font-medium'
          : 'text-on-surface-variant';

  return (
    <header className="surface-panel flex h-16 shrink-0 items-center justify-between gap-3 border-b border-outline-variant bg-surface-lowest px-3 md:px-5">
      <div className="flex min-w-0 items-center gap-2.5">
        {onBack && (
          <IconButton
            icon="arrow_back"
            label="Back to conversations"
            size="sm"
            onClick={onBack}
            className="md:hidden"
          />
        )}
        <Avatar
          src={conversation.avatar}
          alt={conversation.name}
          size="sm"
          status={conversation.status}
          showStatus={!conversation.isGroup}
        />
        <div className="min-w-0">
          <h2 className="truncate font-display text-sm font-semibold text-on-surface md:text-base">
            {conversation.name}
          </h2>
          <p className={`truncate text-xs ${statusColor}`}>{statusText}</p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <IconButton
          icon="call"
          label="Start voice call"
          size="sm"
          onClick={() => onStartCall?.('audio')}
        />
        <IconButton
          icon="videocam"
          label="Start video call"
          size="sm"
          onClick={() => onStartCall?.('video')}
        />
        <IconButton
          icon="info"
          label="Conversation details"
          size="sm"
          onClick={onToggleInfo}
        />
      </div>
    </header>
  );
});
