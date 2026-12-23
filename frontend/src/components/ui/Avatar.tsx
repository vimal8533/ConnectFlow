import { memo } from 'react';
import type { PresenceStatus } from '../../types/chat';

interface AvatarProps {
  src: string;
  alt: string;
  size?: 'sm' | 'md' | 'lg';
  status?: PresenceStatus;
  showStatus?: boolean;
}

const SIZE_CLASSES: Record<NonNullable<AvatarProps['size']>, string> = {
  sm: 'h-9 w-9',
  md: 'h-11 w-11',
  lg: 'h-12 w-12',
};

const STATUS_COLORS: Record<PresenceStatus, string> = {
  online: 'bg-success',
  away: 'bg-warning',
  offline: 'bg-outline',
};

export const Avatar = memo(function Avatar({
  src,
  alt,
  size = 'md',
  status = 'offline',
  showStatus = false,
}: AvatarProps) {
  return (
    <div className={`relative shrink-0 ${SIZE_CLASSES[size]}`}>
      <img
        src={src}
        alt={alt}
        width={48}
        height={48}
        loading="lazy"
        decoding="async"
        className="h-full w-full rounded-full border border-outline-variant/60 object-cover"
      />
      {showStatus && (
        <span
          aria-label={`Status: ${status}`}
          className={`absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-surface-lowest ${STATUS_COLORS[status]}`}
        />
      )}
    </div>
  );
});
