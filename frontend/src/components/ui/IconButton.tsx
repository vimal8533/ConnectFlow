import { memo, type ButtonHTMLAttributes } from 'react';

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: string;
  label: string;
  active?: boolean;
  size?: 'sm' | 'md';
}

export const IconButton = memo(function IconButton({
  icon,
  label,
  active = false,
  size = 'md',
  className = '',
  type = 'button',
  ...props
}: IconButtonProps) {
  const sizeClass = size === 'sm' ? 'h-8 w-8' : 'h-9 w-9 sm:h-10 sm:w-10';
  const iconClass = size === 'sm' ? 'text-[18px]' : 'text-[20px]';

  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={`inline-flex shrink-0 items-center justify-center rounded-xl transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${sizeClass} ${
        active
          ? 'bg-primary-container text-on-primary-container'
          : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
      } ${className}`}
      {...props}
    >
      <span className={`material-symbols-outlined ${iconClass}`} aria-hidden="true">
        {icon}
      </span>
    </button>
  );
});
