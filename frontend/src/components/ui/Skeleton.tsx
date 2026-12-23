import { memo } from 'react';

interface SkeletonProps {
  className?: string;
  rounded?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full';
}

const ROUNDED_CLASSES: Record<NonNullable<SkeletonProps['rounded']>, string> = {
  sm: 'rounded-sm',
  md: 'rounded-md',
  lg: 'rounded-lg',
  xl: 'rounded-xl',
  '2xl': 'rounded-2xl',
  full: 'rounded-full',
};

/**
 * Lightweight, layout-safe skeleton primitive.
 * Uses independent CSS pulse tokens in index.css (decoupled from visualMode)
 * and automatically stops animating under prefers-reduced-motion.
 */
export const Skeleton = memo(function Skeleton({
  className = '',
  rounded = 'md',
}: SkeletonProps) {
  return <div aria-hidden="true" className={`skeleton ${ROUNDED_CLASSES[rounded]} ${className}`} />;
});
