import { useEffect, useState } from 'react';
import { apiFetch } from '../../services/api';
import { IconButton } from '../ui/IconButton';

interface AiAssistantModalProps {
  recentMessages: string[];
  onClose: () => void;
  onUseText: (text: string) => void;
}

type AiTab = 'replies' | 'summarize' | 'translate' | 'rewrite';

export function AiAssistantModal({
  recentMessages,
  onClose,
  onUseText,
}: AiAssistantModalProps) {
  const [consented, setConsented] = useState(
    () => window.localStorage.getItem('connectflow.aiConsent') === 'true',
  );
  const [tab, setTab] = useState<AiTab>('replies');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [replies, setReplies] = useState<string[]>([]);
  const [summary, setSummary] = useState<string | null>(null);
  const [inputText, setInputText] = useState('');
  const [language, setLanguage] = useState('Spanish');
  const [tone, setTone] = useState('professional and polite');
  const [outputText, setOutputText] = useState<string | null>(null);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleConsent = () => {
    window.localStorage.setItem('connectflow.aiConsent', 'true');
    setConsented(true);
  };

  const runSmartReplies = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{ replies: string[] }>('/ai/smart-replies', {
        method: 'POST',
        body: { messages: recentMessages },
      });
      setReplies(res.replies);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate replies.');
    } finally {
      setLoading(false);
    }
  };

  const runSummarize = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{ summary: string }>('/ai/summarize', {
        method: 'POST',
        body: { messages: recentMessages },
      });
      setSummary(res.summary);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to summarize conversation.');
    } finally {
      setLoading(false);
    }
  };

  const runTranslate = async () => {
    if (!inputText.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{ translation: string }>('/ai/translate', {
        method: 'POST',
        body: { text: inputText, targetLanguage: language },
      });
      setOutputText(res.translation);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to translate text.');
    } finally {
      setLoading(false);
    }
  };

  const runRewrite = async () => {
    if (!inputText.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{ rewritten: string }>('/ai/rewrite', {
        method: 'POST',
        body: { text: inputText, tone },
      });
      setOutputText(res.rewritten);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to rewrite text.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-modal-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="surface-panel flex max-h-[85vh] w-full max-w-md flex-col rounded-2xl border border-outline-variant bg-surface-lowest">
        <div className="flex items-center justify-between border-b border-outline-variant px-5 py-4">
          <h2 id="ai-modal-title" className="font-display text-lg font-bold text-on-surface">
            AI Assistant
          </h2>
          <IconButton icon="close" label="Close modal" onClick={onClose} />
        </div>

        {!consented ? (
          <div className="space-y-4 p-6 text-sm text-on-surface-variant">
            <p>
              AI features send selected text or recent messages to the configured Gemini API to
              generate suggestions. Nothing is ever sent automatically.
            </p>
            <button
              type="button"
              onClick={handleConsent}
              className="cta-primary w-full rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-on-primary"
            >
              Enable AI Assistant
            </button>
          </div>
        ) : (
          <div className="flex flex-1 flex-col overflow-hidden">
            <div className="flex gap-1 border-b border-outline-variant px-4 py-2.5">
              {(
                [
                  ['replies', 'Replies'],
                  ['summarize', 'Summary'],
                  ['translate', 'Translate'],
                  ['rewrite', 'Rewrite'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setTab(id);
                    setError(null);
                    setOutputText(null);
                  }}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                    tab === id
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-low text-on-surface-variant hover:bg-surface-container'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-5">
              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-error/30 bg-error-container px-3 py-2 text-xs text-on-error-container"
                >
                  {error}
                </div>
              )}

              {tab === 'replies' && (
                <div className="space-y-2">
                  <button
                    type="button"
                    disabled={loading || recentMessages.length === 0}
                    onClick={() => void runSmartReplies()}
                    className="cta-primary w-full rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary disabled:opacity-50"
                  >
                    {loading ? 'Generating…' : 'Suggest Smart Replies'}
                  </button>
                  {replies.map((reply) => (
                    <button
                      key={reply}
                      type="button"
                      onClick={() => {
                        onUseText(reply);
                        onClose();
                      }}
                      className="block w-full rounded-xl border border-outline-variant bg-surface-low px-3 py-2 text-left text-xs text-on-surface hover:bg-surface-container"
                    >
                      {reply}
                    </button>
                  ))}
                </div>
              )}

              {tab === 'summarize' && (
                <div className="space-y-3">
                  <button
                    type="button"
                    disabled={loading || recentMessages.length === 0}
                    onClick={() => void runSummarize()}
                    className="cta-primary w-full rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary disabled:opacity-50"
                  >
                    {loading ? 'Summarizing…' : 'Summarize Recent Chat'}
                  </button>
                  {summary && (
                    <p className="whitespace-pre-wrap rounded-xl border border-outline-variant bg-surface-low p-3 text-xs text-on-surface">
                      {summary}
                    </p>
                  )}
                </div>
              )}

              {(tab === 'translate' || tab === 'rewrite') && (
                <div className="space-y-3">
                  <textarea
                    rows={3}
                    value={inputText}
                    onChange={(event) => setInputText(event.target.value)}
                    placeholder="Enter text…"
                    className="w-full rounded-xl border border-outline-variant bg-surface-low p-3 text-xs text-on-surface focus:border-primary focus:outline-none"
                  />
                  {tab === 'translate' ? (
                    <input
                      type="text"
                      value={language}
                      onChange={(event) => setLanguage(event.target.value)}
                      placeholder="Target language (e.g. Spanish)"
                      className="w-full rounded-xl border border-outline-variant bg-surface-low px-3 py-2 text-xs text-on-surface"
                    />
                  ) : (
                    <input
                      type="text"
                      value={tone}
                      onChange={(event) => setTone(event.target.value)}
                      placeholder="Tone (e.g. professional and concise)"
                      className="w-full rounded-xl border border-outline-variant bg-surface-low px-3 py-2 text-xs text-on-surface"
                    />
                  )}
                  <button
                    type="button"
                    disabled={loading || !inputText.trim()}
                    onClick={() => void (tab === 'translate' ? runTranslate() : runRewrite())}
                    className="cta-primary w-full rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary disabled:opacity-50"
                  >
                    {loading
                      ? 'Working…'
                      : tab === 'translate'
                        ? 'Translate'
                        : 'Rewrite'}
                  </button>
                  {outputText && (
                    <div className="space-y-2 rounded-xl border border-outline-variant bg-surface-low p-3 text-xs text-on-surface">
                      <p className="whitespace-pre-wrap">{outputText}</p>
                      <button
                        type="button"
                        onClick={() => {
                          onUseText(outputText);
                          onClose();
                        }}
                        className="font-semibold text-primary hover:underline"
                      >
                        Use in chat
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
