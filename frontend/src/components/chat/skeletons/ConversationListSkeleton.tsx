import { memo } from 'react';
import { Skeleton } from '../../ui/Skeleton';

const PLACEHOLDER_ROWS = [0, 1, 2, 3, 4];

/**
 * Layout-matched skeleton for ConversationList to prevent CLS while loading.
 */
export const ConversationListSkeleton = memo(function ConversationListSkeleton() {
  return (
    <aside
      aria-label="Loading conversations"
      aria-busy="true"
      className="surface-panel flex h-full w-full flex-col border-r border-outline-variant bg-surface-lowest md:w-80 lg:w-[340px]"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 px-4 pb-3 pt-4">
        <div className="flex items-center gap-2">
          <Skeleton className="h-9 w-9" rounded="xl" />
          <Skeleton className="h-5 w-28" rounded="md" />
        </div>
        <div className="flex items-center gap-1">
          <Skeleton className="h-10 w-10" rounded="xl" />
          <Skeleton className="h-10 w-10" rounded="xl" />
        </div>
      </div>

      {/* Search */}
      <div className="px-4 pb-3">
        <Skeleton className="h-10 w-full" rounded="xl" />
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-1.5 px-4 pb-3">
        <Skeleton className="h-7 w-12" rounded="lg" />
        <Skeleton className="h-7 w-16" rounded="lg" />
        <Skeleton className="h-7 w-16" rounded="lg" />
      </div>

      {/* Conversation Rows */}
      <div className="flex-1 space-y-1 overflow-hidden px-2 pb-4">
        {PLACEHOLDER_ROWS.map((row) => (
          <div key={row} className="flex items-center gap-3 rounded-xl px-3 py-2.5">
            <Skeleton className="h-11 w-11 shrink-0" rounded="full" />
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Skeleton className="h-3.5 w-32" rounded="md" />
                <Skeleton className="h-3 w-8" rounded="md" />
              </div>
              <Skeleton className="h-3 w-4/5" rounded="md" />
            </div>
          </div>
        ))}
      </div>
    </aside>
  );
});
