import { useEffect, useRef, useState } from 'react';
import { IconButton } from '../ui/IconButton';

export type CallMode = 'audio' | 'video';

interface CallModalProps {
  peerName: string;
  mode: CallMode;
  isIncoming: boolean;
  onAccept?: () => void;
  onReject?: () => void;
  onEnd: () => void;
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
}

export function CallModal({
  peerName,
  mode,
  isIncoming,
  onAccept,
  onReject,
  onEnd,
  localStream,
  remoteStream,
}: CallModalProps) {
  const [micMuted, setMicMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(mode === 'audio');
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream;
    }
  }, [localStream]);

  useEffect(() => {
    if (remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.srcObject = remoteStream;
    }
  }, [remoteStream]);

  // Lightweight Web Audio API incoming ringtone with automatic cleanup
  useEffect(() => {
    if (!isIncoming || remoteStream) return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    let ctx: AudioContext | null = null;
    try {
      ctx = new AudioCtx();
    } catch {
      return;
    }

    const playTone = () => {
      if (!ctx || ctx.state === 'closed') return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.65);
    };

    playTone();
    const interval = window.setInterval(playTone, 2000);

    return () => {
      window.clearInterval(interval);
      void ctx?.close();
    };
  }, [isIncoming, remoteStream]);

  const toggleMic = () => {
    if (!localStream) return;
    const nextMuted = !micMuted;
    localStream.getAudioTracks().forEach((track) => {
      track.enabled = !nextMuted;
    });
    setMicMuted(nextMuted);
  };

  const toggleCamera = () => {
    if (!localStream) return;
    const nextOff = !cameraOff;
    localStream.getVideoTracks().forEach((track) => {
      track.enabled = !nextOff;
    });
    setCameraOff(nextOff);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`${mode === 'video' ? 'Video' : 'Voice'} call with ${peerName}`}
    >
      <div className="surface-panel flex w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-outline-variant bg-surface-lowest">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-outline-variant px-5 py-3.5">
          <div>
            <h2 className="font-display text-base font-bold text-on-surface">{peerName}</h2>
            <p className="text-xs text-on-surface-variant">
              {isIncoming && !remoteStream
                ? `Incoming ${mode} call…`
                : remoteStream
                  ? `Connected (${mode})`
                  : `Calling…`}
            </p>
          </div>
          <IconButton icon="close" label="End call" onClick={onEnd} />
        </div>

        {/* Media Preview */}
        <div className="relative flex aspect-video w-full items-center justify-center bg-dark-surface-container-lowest">
          {remoteStream ? (
            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex flex-col items-center gap-2 text-on-surface-variant">
              <span className="material-symbols-outlined text-5xl" aria-hidden="true">
                {mode === 'video' ? 'videocam' : 'call'}
              </span>
              <span className="text-sm font-medium">{peerName}</span>
            </div>
          )}

          {localStream && mode === 'video' && (
            <video
              ref={localVideoRef}
              autoPlay
              playsInline
              muted
              className="absolute bottom-3 right-3 h-24 w-32 rounded-xl border border-white/20 object-cover shadow-lg"
            />
          )}
        </div>

        {/* Controls */}
        <div className="flex items-center justify-center gap-3 px-5 py-4">
          {isIncoming && !remoteStream ? (
            <>
              <button
                type="button"
                onClick={onReject}
                className="inline-flex h-12 items-center gap-2 rounded-full bg-error px-5 text-sm font-semibold text-white hover:opacity-90"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  call_end
                </span>
                Decline
              </button>
              <button
                type="button"
                onClick={onAccept}
                className="inline-flex h-12 items-center gap-2 rounded-full bg-success px-5 text-sm font-semibold text-white hover:opacity-90"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  call
                </span>
                Accept
              </button>
            </>
          ) : (
            <>
              <IconButton
                icon={micMuted ? 'mic_off' : 'mic'}
                label={micMuted ? 'Unmute microphone' : 'Mute microphone'}
                active={micMuted}
                onClick={toggleMic}
              />
              {mode === 'video' && (
                <IconButton
                  icon={cameraOff ? 'videocam_off' : 'videocam'}
                  label={cameraOff ? 'Turn camera on' : 'Turn camera off'}
                  active={cameraOff}
                  onClick={toggleCamera}
                />
              )}
              <button
                type="button"
                onClick={onEnd}
                aria-label="End call"
                className="inline-flex h-11 items-center gap-1.5 rounded-full bg-error px-5 text-sm font-semibold text-white hover:opacity-90"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  call_end
                </span>
                End
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
