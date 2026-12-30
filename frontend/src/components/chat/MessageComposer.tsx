import {
  memo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import { IconButton } from '../ui/IconButton';

interface MessageComposerProps {
  onSendMessage: (text: string) => void;
  onSelectFile?: (file: File) => void;
  onOpenAi?: () => void;
}

const QUICK_EMOJIS = ['👍', '❤️', '😂', '🎉', '🚀', '✅', '🙏', '🔥'];

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const MessageComposer = memo(function MessageComposer({
  onSendMessage,
  onSelectFile,
  onOpenAi,
}: MessageComposerProps) {
  const [text, setText] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [micError, setMicError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const stopTracks = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setIsRecording(false);
  };

  const startRecording = async () => {
    setMicError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };

      recorder.onstop = () => {
        const mimeType = recorder.mimeType || 'audio/webm';
        if (chunksRef.current.length > 0) {
          const blob = new Blob(chunksRef.current, { type: mimeType });
          const file = new File([blob], `voice-note-${Date.now()}.webm`, { type: mimeType });
          setSelectedFile(file);
        }
        chunksRef.current = [];
        stopTracks();
      };

      setRecordSeconds(0);
      setIsRecording(true);
      recorder.start();
      timerRef.current = window.setInterval(() => {
        setRecordSeconds((prev) => prev + 1);
      }, 1000);
    } catch {
      setMicError('Microphone access denied.');
      stopTracks();
    }
  };

  const finishRecording = () => {
    recorderRef.current?.stop();
  };

  const cancelRecording = () => {
    chunksRef.current = [];
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.onstop = null;
      recorderRef.current.stop();
    }
    stopTracks();
    setRecordSeconds(0);
  };

  const canSend = text.trim().length > 0 || selectedFile !== null;

  const submit = () => {
    if (selectedFile) {
      onSelectFile?.(selectedFile);
      setSelectedFile(null);
    }
    const trimmed = text.trim();
    if (trimmed) {
      onSendMessage(trimmed);
      setText('');
    }
    setShowEmojiPicker(false);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    submit();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      submit();
    }
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setSelectedFile(file);
  };

  return (
    <div className="surface-panel relative shrink-0 border-t border-outline-variant bg-surface-lowest pb-[env(safe-area-inset-bottom)]">
      {/* Quick Emoji Picker */}
      {showEmojiPicker && (
        <div
          role="menu"
          aria-label="Quick emojis"
          className="absolute bottom-full left-3 mb-2 flex items-center gap-1 rounded-xl border border-outline-variant bg-surface-lowest p-1.5 shadow-lg md:left-5"
        >
          {QUICK_EMOJIS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => setText((prev) => `${prev}${emoji}`)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-base transition hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              {emoji}
            </button>
          ))}
        </div>
      )}

      {/* Attachment Preview Chip */}
      {selectedFile && (
        <div className="flex items-center justify-between gap-2 border-b border-outline-variant/60 px-4 py-2 text-xs">
          <div className="flex min-w-0 items-center gap-2 text-on-surface">
            <span className="material-symbols-outlined text-[16px] text-primary" aria-hidden="true">
              attach_file
            </span>
            <span className="truncate font-medium">{selectedFile.name}</span>
            <span className="shrink-0 font-mono text-[11px] text-on-surface-variant">
              {formatFileSize(selectedFile.size)}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSelectedFile(null)}
            className="shrink-0 font-medium text-error hover:underline"
          >
            Remove
          </button>
        </div>
      )}

      {/* Mic Error */}
      {micError && (
        <div role="alert" className="border-b border-error/30 bg-error-container px-4 py-1.5 text-xs text-on-error-container">
          {micError}
        </div>
      )}

      {/* Recording Bar */}
      {isRecording && (
        <div className="flex items-center justify-between gap-2 border-b border-outline-variant/60 bg-error-container/30 px-4 py-2 text-xs">
          <span className="font-mono font-medium text-error">
            Recording… {Math.floor(recordSeconds / 60)}:
            {String(recordSeconds % 60).padStart(2, '0')}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={cancelRecording}
              className="font-medium text-on-surface-variant hover:underline"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={finishRecording}
              className="rounded-lg bg-primary px-2.5 py-1 font-semibold text-on-primary"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* Composer Row */}
      <form onSubmit={handleSubmit} className="flex items-center gap-2 px-3 py-3 md:px-5">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,audio/*,.pdf,.doc,.docx,.txt"
          onChange={handleFileChange}
          className="hidden"
          aria-hidden="true"
        />
        <IconButton
          icon="add_circle"
          label="Attach file"
          onClick={() => fileInputRef.current?.click()}
        />
        <IconButton
          icon={isRecording ? 'stop_circle' : 'mic'}
          label={isRecording ? 'Stop recording' : 'Record voice note'}
          active={isRecording}
          onClick={() => (isRecording ? finishRecording() : void startRecording())}
        />
        <IconButton
          icon="mood"
          label="Insert emoji"
          active={showEmojiPicker}
          onClick={() => setShowEmojiPicker((prev) => !prev)}
          className="hidden sm:inline-flex"
        />
        {onOpenAi && (
          <IconButton
            icon="auto_awesome"
            label="AI Assistant"
            onClick={onOpenAi}
            className="text-primary"
          />
        )}

        <label className="min-w-0 flex-1">
          <span className="sr-only">Type a message</span>
          <input
            id="message-composer-input"
            name="message"
            type="text"
            value={text}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Write a message…"
            className="w-full rounded-xl border border-outline-variant bg-surface-low px-4 py-2.5 text-base text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 sm:text-sm"
          />
        </label>

        <button
          type="submit"
          disabled={!canSend}
          aria-label="Send message"
          title="Send message"
          className="cta-primary inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-on-primary transition hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-45"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            send
          </span>
        </button>
      </form>
    </div>
  );
});
