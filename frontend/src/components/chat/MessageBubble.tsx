import { memo, useRef, useState, type TouchEvent } from 'react';
import type { Message } from '../../types/chat';

interface MessageBubbleProps {
  message: Message;
  isOutgoing: boolean;
  onReply?: (message: Message) => void;
  onEdit?: (message: Message) => void;
  onDelete?: (message: Message, scope: 'me' | 'everyone') => void;
  onReact?: (message: Message, emoji: string) => void;
}

const REACTION_CHOICES = ['👍', '❤️', '😂', '🎉', '🔥'];

export const MessageBubble = memo(function MessageBubble({
  message,
  isOutgoing,
  onReply,
  onEdit,
  onDelete,
  onReact,
}: MessageBubbleProps) {
  const [showMenu, setShowMenu] = useState(false);
  const [swipeX, setSwipeX] = useState(0);
  const touchStartX = useRef<number | null>(null);

  const handleTouchStart = (event: TouchEvent) => {
    if (message.deletedForEveryone || !onReply) return;
    touchStartX.current = event.touches[0]?.clientX ?? null;
  };

  const handleTouchMove = (event: TouchEvent) => {
    if (touchStartX.current === null) return;
    const currentX = event.touches[0]?.clientX ?? touchStartX.current;
    const delta = currentX - touchStartX.current;
    if (delta > 0 && delta <= 72) {
      setSwipeX(delta);
    }
  };

  const handleTouchEnd = () => {
    if (swipeX >= 56 && onReply) {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(15);
      }
      onReply(message);
    }
    touchStartX.current = null;
    setSwipeX(0);
  };

  const renderReceiptIcon = () => {
    if (!isOutgoing) return null;
    switch (message.status) {
      case 'sending':
        return (
          <span
            className="material-symbols-outlined text-[13px] opacity-80"
            aria-label="Sending"
          >
            schedule
          </span>
        );
      case 'sent':
        return (
          <span className="material-symbols-outlined text-[13px]" aria-label="Sent">
            done
          </span>
        );
      case 'delivered':
        return (
          <span className="material-symbols-outlined text-[13px]" aria-label="Delivered">
            done_all
          </span>
        );
      case 'read':
        return (
          <span
            className="material-symbols-outlined text-[13px] text-sky-300"
            aria-label="Read"
          >
            done_all
          </span>
        );
      case 'failed':
        return (
          <span
            className="material-symbols-outlined text-[13px] text-error"
            aria-label="Failed to send"
          >
            error
          </span>
        );
      default:
        return null;
    }
  };

  const isImage = message.type === 'image';

  return (
    <div
      id={`msg-${message.id}`}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      style={swipeX > 0 ? { transform: `translateX(${swipeX}px)` } : undefined}
      className={`group relative flex items-end gap-1.5 transition-transform ${
        isOutgoing ? 'justify-end' : 'justify-start'
      }`}
    >
      {/* Action Menu Toggle */}
      {!message.deletedForEveryone && (
        <div
          className={`relative flex shrink-0 items-center ${
            isOutgoing ? 'order-first' : 'order-last'
          }`}
        >
          <button
            type="button"
            aria-label="Message actions"
            onClick={() => setShowMenu((prev) => !prev)}
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-on-surface-variant opacity-0 transition hover:bg-surface-container hover:text-on-surface focus:opacity-100 group-hover:opacity-100"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              more_vert
            </span>
          </button>

          {showMenu && (
            <div
              role="menu"
              className={`absolute bottom-8 z-20 min-w-[160px] rounded-xl border border-outline-variant bg-surface-lowest p-1.5 shadow-lg ${
                isOutgoing ? 'right-0' : 'left-0'
              }`}
            >
              {onReact && (
                <div className="mb-1 flex items-center justify-between border-b border-outline-variant/60 pb-1">
                  {REACTION_CHOICES.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => {
                        onReact(message, emoji);
                        setShowMenu(false);
                      }}
                      className="rounded-md px-1.5 py-0.5 text-sm hover:bg-surface-container"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              )}
              {onReply && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onReply(message);
                    setShowMenu(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-on-surface hover:bg-surface-container"
                >
                  <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                    reply
                  </span>
                  Reply
                </button>
              )}
              {isOutgoing && onEdit && message.type === 'text' && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onEdit(message);
                    setShowMenu(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-on-surface hover:bg-surface-container"
                >
                  <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                    edit
                  </span>
                  Edit
                </button>
              )}
              {onDelete && (
                <>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onDelete(message, 'me');
                      setShowMenu(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-on-surface hover:bg-surface-container"
                  >
                    <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                      delete_outline
                    </span>
                    Delete for me
                  </button>
                  {isOutgoing && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        onDelete(message, 'everyone');
                        setShowMenu(false);
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-error hover:bg-error-container/50"
                    >
                      <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                        delete_forever
                      </span>
                      Delete for everyone
                    </button>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      )}

      <div
        className={`max-w-[82%] rounded-2xl sm:max-w-[70%] ${
          isImage ? 'p-1.5' : 'px-3.5 py-2.5'
        } ${
          isOutgoing
            ? 'cta-primary rounded-br-sm bg-primary text-on-primary'
            : 'rounded-bl-sm border border-outline-variant bg-surface-lowest text-on-surface'
        }`}
      >
        {message.replyTo && !message.deletedForEveryone && (
          <button
            type="button"
            onClick={() => {
              const target = document.getElementById(`msg-${message.replyTo?.id}`);
              target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }}
            className={`mb-1.5 block w-full rounded-lg border-l-2 px-2.5 py-1 text-left text-xs transition ${
              isOutgoing
                ? 'border-white/70 bg-white/15 text-on-primary/90 hover:bg-white/25'
                : 'border-primary bg-surface-low text-on-surface-variant hover:bg-surface-container'
            }`}
          >
            <span className="line-clamp-1 italic">{message.replyTo.text}</span>
          </button>
        )}

        {message.deletedForEveryone ? (
          <p className="text-sm italic opacity-75">This message was deleted</p>
        ) : isImage ? (
          <a
            href={message.text}
            target="_blank"
            rel="noopener noreferrer"
            className="block overflow-hidden rounded-xl"
          >
            <img
              src={message.text}
              alt="Shared image attachment"
              loading="lazy"
              decoding="async"
              className="max-h-64 w-auto rounded-xl object-cover"
            />
          </a>
        ) : message.mimeType?.startsWith('audio/') ? (
          <audio
            controls
            preload="metadata"
            src={message.text}
            className="h-9 max-w-[240px]"
          >
            Your browser does not support audio playback.
          </audio>
        ) : message.type === 'file' ? (
          <a
            href={`/api/conversations/${message.conversationId}/uploads/download/${message.id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-lg text-sm font-medium underline-offset-2 hover:underline"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              description
            </span>
            <span className="truncate">{message.originalName || 'Download attachment'}</span>
          </a>
        ) : (
          <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
            {message.text}
          </p>
        )}

        <div
          className={`mt-1 flex items-center justify-end gap-1 font-mono text-[10px] ${
            isImage ? 'px-1 pb-0.5' : ''
          } ${isOutgoing ? 'text-on-primary/80' : 'text-on-surface-variant'}`}
        >
          {message.editedAt && !message.deletedForEveryone && <span>edited ·</span>}
          <span>{message.timestamp}</span>
          {renderReceiptIcon()}
        </div>

        {message.reactions && message.reactions.length > 0 && (
          <div className="mt-1.5 flex flex-wrap gap-1">
            {Array.from(
              message.reactions.reduce((acc, r) => {
                acc.set(r.emoji, (acc.get(r.emoji) ?? 0) + 1);
                return acc;
              }, new Map<string, number>()),
            ).map(([emoji, count]) => (
              <button
                key={emoji}
                type="button"
                onClick={() => onReact?.(message, emoji)}
                className="inline-flex items-center gap-0.5 rounded-full border border-outline-variant/60 bg-surface-lowest/90 px-1.5 py-0.5 text-[11px] text-on-surface hover:bg-surface-container"
              >
                <span>{emoji}</span>
                {count > 1 && <span className="font-mono text-[10px]">{count}</span>}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
});
