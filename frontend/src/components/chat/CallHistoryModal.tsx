import { useEffect, useState } from 'react';
import { apiFetch } from '../../services/api';
import { IconButton } from '../ui/IconButton';

interface CallLogItem {
  _id: string;
  type: 'audio' | 'video';
  status: 'completed' | 'missed' | 'rejected' | 'cancelled';
  durationSeconds: number;
  createdAt: string;
  callerId?: { _id: string; name: string };
  conversationId?: { _id: string; name?: string; type: 'direct' | 'group' };
}

interface CallHistoryModalProps {
  currentUserId: string;
  onClose: () => void;
  onCallback: (conversationId: string, mode: 'audio' | 'video') => void;
}

export function CallHistoryModal({
  currentUserId,
  onClose,
  onCallback,
}: CallHistoryModalProps) {
  const [calls, setCalls] = useState<CallLogItem[]>([]);
  const [loading, setLoading] = useState(true);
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
    apiFetch<{ status: string; calls: CallLogItem[] }>('/calls?limit=30')
      .then((res) => {
        if (active) setCalls(res.calls);
      })
      .catch(() => {
        if (active) setError('Unable to load call history.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const formatDuration = (seconds: number) => {
    if (seconds <= 0) return '—';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${String(secs).padStart(2, '0')}`;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="call-history-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="surface-panel flex max-h-[85vh] w-full max-w-md flex-col rounded-2xl border border-outline-variant bg-surface-lowest">
        <div className="flex items-center justify-between border-b border-outline-variant px-5 py-4">
          <h2 id="call-history-title" className="font-display text-lg font-bold text-on-surface">
            Call History
          </h2>
          <IconButton icon="close" label="Close modal" onClick={onClose} />
        </div>

        <div className="flex-1 space-y-1 overflow-y-auto px-4 py-3">
          {loading ? (
            <p className="py-8 text-center text-xs text-on-surface-variant">Loading calls…</p>
          ) : error ? (
            <p role="alert" className="py-8 text-center text-xs text-error">
              {error}
            </p>
          ) : calls.length === 0 ? (
            <p className="py-8 text-center text-xs text-on-surface-variant">
              No call history yet.
            </p>
          ) : (
            calls.map((call) => {
              const isOutgoing = call.callerId?._id === currentUserId;
              const isMissed = call.status === 'missed' || call.status === 'rejected';
              const convId = call.conversationId?._id;
              const title =
                call.conversationId?.name || call.callerId?.name || 'Conversation';
              return (
                <div
                  key={call._id}
                  className="flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 hover:bg-surface-container/60"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`material-symbols-outlined text-[18px] ${
                        isMissed ? 'text-error' : 'text-success'
                      }`}
                      aria-hidden="true"
                    >
                      {isOutgoing ? 'call_made' : isMissed ? 'call_missed' : 'call_received'}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-on-surface">{title}</p>
                      <p className="font-mono text-[11px] text-on-surface-variant">
                        {call.status} · {formatDuration(call.durationSeconds)} ·{' '}
                        {new Date(call.createdAt).toLocaleTimeString([], {
                          hour: 'numeric',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                  </div>
                  {convId && (
                    <IconButton
                      icon={call.type === 'video' ? 'videocam' : 'call'}
                      label={`Call back (${call.type})`}
                      size="sm"
                      onClick={() => {
                        onCallback(convId, call.type);
                        onClose();
                      }}
                    />
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
