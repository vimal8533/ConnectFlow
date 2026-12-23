import { useEffect } from 'react';
import type { Conversation, Message } from '../../types/chat';
import { Avatar } from '../ui/Avatar';
import { IconButton } from '../ui/IconButton';

interface ForwardModalProps {
  message: Message;
  conversations: Conversation[];
  onClose: () => void;
  onForward: (targetConversationId: string) => void;
}

export function ForwardModal({
  message,
  conversations,
  onClose,
  onForward,
}: ForwardModalProps) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="forward-modal-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="surface-panel flex max-h-[80vh] w-full max-w-md flex-col rounded-2xl border border-outline-variant bg-surface-lowest">
        <div className="flex items-center justify-between border-b border-outline-variant px-5 py-4">
          <h2 id="forward-modal-title" className="font-display text-lg font-bold text-on-surface">
            Forward message
          </h2>
          <IconButton icon="close" label="Close modal" onClick={onClose} />
        </div>

        <div className="border-b border-outline-variant/60 bg-surface-low px-5 py-2.5 text-xs text-on-surface-variant">
          <span className="line-clamp-2 italic">{message.originalName || message.text}</span>
        </div>

        <div className="flex-1 space-y-1 overflow-y-auto px-3 py-3">
          {conversations.map((conv) => (
            <button
              key={conv.id}
              type="button"
              onClick={() => {
                onForward(conv.id);
                onClose();
              }}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Avatar
                src={conv.avatar}
                alt={conv.name}
                size="sm"
                status={conv.status}
                showStatus={!conv.isGroup}
              />
              <span className="min-w-0 flex-1 truncate text-sm font-medium text-on-surface">
                {conv.name}
              </span>
              <span className="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">
                forward
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
