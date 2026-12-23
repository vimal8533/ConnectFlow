import { useEffect, useState } from 'react';
import { mapUser, searchUsers } from '../../services/chatApi';
import type { User } from '../../types/chat';
import { Avatar } from '../ui/Avatar';
import { IconButton } from '../ui/IconButton';

interface NewChatModalProps {
  onClose: () => void;
  onSelectUser: (recipientId: string) => Promise<void>;
}

export function NewChatModal({ onClose, onSelectUser }: NewChatModalProps) {
  const [query, setQuery] = useState('');
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [creatingId, setCreatingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      setLoading(true);
      searchUsers(query)
        .then((res) => {
          if (active) setUsers(res.map(mapUser));
        })
        .catch(() => {
          if (active) setError('Unable to search users.');
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 200);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [query]);

  const handleSelect = async (recipientId: string) => {
    setCreatingId(recipientId);
    setError(null);
    try {
      await onSelectUser(recipientId);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start conversation.');
    } finally {
      setCreatingId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-chat-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="surface-panel flex max-h-[85vh] w-full max-w-md flex-col rounded-2xl border border-outline-variant bg-surface-lowest">
        <div className="flex items-center justify-between border-b border-outline-variant px-5 py-4">
          <h2 id="new-chat-title" className="font-display text-lg font-bold text-on-surface">
            New Chat
          </h2>
          <IconButton icon="close" label="Close modal" onClick={onClose} />
        </div>

        <div className="space-y-4 overflow-y-auto px-5 py-4">
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-error/30 bg-error-container px-3.5 py-2.5 text-xs font-medium text-on-error-container"
            >
              {error}
            </div>
          )}

          <div>
            <label htmlFor="new-chat-search" className="sr-only">
              Search users by name or email
            </label>
            <input
              id="new-chat-search"
              type="search"
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search users by name or email…"
              className="w-full rounded-xl border border-outline-variant bg-surface-low px-3.5 py-2.5 text-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div className="space-y-1">
            {loading ? (
              <p className="py-6 text-center text-xs text-on-surface-variant">
                Searching users…
              </p>
            ) : users.length === 0 ? (
              <p className="py-6 text-center text-xs text-on-surface-variant">
                No users found.
              </p>
            ) : (
              users.map((user) => (
                <button
                  key={user.id}
                  type="button"
                  disabled={creatingId !== null}
                  onClick={() => void handleSelect(user.id)}
                  className="flex w-full items-center gap-3 rounded-xl border border-transparent px-3 py-2 text-left transition hover:bg-surface-container/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-60"
                >
                  <Avatar
                    src={user.avatar}
                    alt={user.name}
                    size="sm"
                    status={user.status}
                    showStatus
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-on-surface">{user.name}</p>
                    <p className="truncate text-xs text-on-surface-variant">{user.role}</p>
                  </div>
                  <span
                    className="material-symbols-outlined text-[18px] text-primary"
                    aria-hidden="true"
                  >
                    chat
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
