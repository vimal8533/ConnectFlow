import { useEffect, useState, type FormEvent } from 'react';
import { mapUser, searchUsers } from '../../services/chatApi';
import type { User } from '../../types/chat';
import { Avatar } from '../ui/Avatar';
import { IconButton } from '../ui/IconButton';

interface CreateGroupModalProps {
  onClose: () => void;
  onCreateGroup: (name: string, memberIds: string[]) => Promise<void>;
}

export function CreateGroupModal({ onClose, onCreateGroup }: CreateGroupModalProps) {
  const [groupName, setGroupName] = useState('');
  const [query, setQuery] = useState('');
  const [contacts, setContacts] = useState<User[]>([]);
  const [loadingContacts, setLoadingContacts] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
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
      setLoadingContacts(true);
      searchUsers(query)
        .then((users) => {
          if (active) setContacts(users.map(mapUser));
        })
        .catch(() => {
          if (active) setError('Unable to load contacts.');
        })
        .finally(() => {
          if (active) setLoadingContacts(false);
        });
    }, 200);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [query]);

  const toggleMember = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
    setError(null);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const trimmedName = groupName.trim();
    if (trimmedName.length < 2) {
      setError('Group name must be at least 2 characters.');
      return;
    }
    if (selectedIds.length < 1) {
      setError('Select at least 1 other member to create a group.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await onCreateGroup(trimmedName, selectedIds);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create group.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-group-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="surface-panel flex max-h-[88vh] w-full max-w-md flex-col rounded-2xl border border-outline-variant bg-surface-lowest">
        <div className="flex items-center justify-between border-b border-outline-variant px-5 py-4">
          <h2
            id="create-group-title"
            className="font-display text-lg font-bold text-on-surface"
          >
            New Group
          </h2>
          <IconButton icon="close" label="Close modal" onClick={onClose} />
        </div>

        <form onSubmit={handleSubmit} noValidate className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-error/30 bg-error-container px-3.5 py-2.5 text-xs font-medium text-on-error-container"
              >
                {error}
              </div>
            )}

            <div>
              <label
                htmlFor="group-name-input"
                className="mb-1.5 block text-xs font-medium text-on-surface"
              >
                Group name
              </label>
              <input
                id="group-name-input"
                type="text"
                autoFocus
                value={groupName}
                onChange={(event) => {
                  setGroupName(event.target.value);
                  setError(null);
                }}
                placeholder="e.g. Design Systems Guild"
                className="w-full rounded-xl border border-outline-variant bg-surface-low px-3.5 py-2.5 text-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div>
              <label
                htmlFor="member-search-input"
                className="mb-1.5 block text-xs font-medium text-on-surface"
              >
                Add members ({selectedIds.length} selected)
              </label>
              <input
                id="member-search-input"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search users…"
                className="w-full rounded-xl border border-outline-variant bg-surface-low px-3.5 py-2 text-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div className="space-y-1">
              {loadingContacts ? (
                <p className="py-6 text-center text-xs text-on-surface-variant">
                  Loading users…
                </p>
              ) : contacts.length === 0 ? (
                <p className="py-6 text-center text-xs text-on-surface-variant">
                  No users found.
                </p>
              ) : (
                contacts.map((contact) => {
                  const isSelected = selectedIds.includes(contact.id);
                  return (
                    <button
                      key={contact.id}
                      type="button"
                      onClick={() => toggleMember(contact.id)}
                      aria-pressed={isSelected}
                      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                        isSelected
                          ? 'border border-primary/40 bg-primary-container/60'
                          : 'border border-transparent hover:bg-surface-container/60'
                      }`}
                    >
                      <Avatar
                        src={contact.avatar}
                        alt={contact.name}
                        size="sm"
                        status={contact.status}
                        showStatus
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-on-surface">
                          {contact.name}
                        </p>
                        <p className="truncate text-xs text-on-surface-variant">
                          {contact.role}
                        </p>
                      </div>
                      <span
                        className={`material-symbols-outlined text-[20px] ${
                          isSelected ? 'text-primary' : 'text-on-surface-variant/50'
                        }`}
                        aria-hidden="true"
                      >
                        {isSelected ? 'check_circle' : 'radio_button_unchecked'}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-outline-variant px-5 py-3.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-outline-variant bg-surface-low px-4 py-2 text-sm font-medium text-on-surface transition hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="cta-primary rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-on-primary transition hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-60"
            >
              {submitting ? 'Creating…' : 'Create Group'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
