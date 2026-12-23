import { memo } from 'react';
import { Skeleton } from '../ui/Skeleton';

/**
 * Layout-matched skeleton loader for Login and Register pages.
 */
export const AuthPageSkeleton = memo(function AuthPageSkeleton() {
  return (
    <div
      aria-label="Loading authentication page"
      aria-busy="true"
      className="flex min-h-screen w-full flex-col bg-surface"
    >
      <div className="flex items-center justify-between px-4 py-4 md:px-8">
        <div className="flex items-center gap-2.5">
          <Skeleton className="h-9 w-9" rounded="xl" />
          <Skeleton className="h-5 w-28" rounded="md" />
        </div>
        <div className="flex items-center gap-1">
          <Skeleton className="h-10 w-10" rounded="xl" />
          <Skeleton className="h-10 w-10" rounded="xl" />
        </div>
      </div>

      <div className="flex flex-1 items-center justify-center px-4 pb-10 pt-2">
        <div className="surface-panel w-full max-w-md rounded-2xl border border-outline-variant bg-surface-lowest p-6 sm:p-8">
          <div className="mb-6 flex flex-col items-center gap-2">
            <Skeleton className="h-7 w-40" rounded="md" />
            <Skeleton className="h-4 w-56" rounded="md" />
          </div>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Skeleton className="h-3.5 w-20" rounded="sm" />
              <Skeleton className="h-11 w-full" rounded="xl" />
            </div>
            <div className="space-y-1.5">
              <Skeleton className="h-3.5 w-20" rounded="sm" />
              <Skeleton className="h-11 w-full" rounded="xl" />
            </div>
            <Skeleton className="mt-2 h-11 w-full" rounded="xl" />
          </div>
        </div>
      </div>
    </div>
  );
});
