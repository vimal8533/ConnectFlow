import { memo } from 'react';
import { Skeleton } from '../../ui/Skeleton';

/**
 * Layout-matched skeleton for MessageList.
 */
export const MessageListSkeleton = memo(function MessageListSkeleton() {
  return (
    <div
      aria-label="Loading messages"
      aria-busy="true"
      className="flex-1 space-y-3 overflow-hidden px-4 py-5 md:px-6"
    >
      <div className="flex justify-center">
        <Skeleton className="h-6 w-16" rounded="full" />
      </div>

      <div className="flex justify-start">
        <Skeleton className="h-14 w-3/5 max-w-md rounded-bl-sm" rounded="2xl" />
      </div>
      <div className="flex justify-end">
        <Skeleton className="h-16 w-2/3 max-w-md rounded-br-sm" rounded="2xl" />
      </div>
      <div className="flex justify-start">
        <Skeleton className="h-12 w-1/2 max-w-sm rounded-bl-sm" rounded="2xl" />
      </div>
      <div className="flex justify-end">
        <Skeleton className="h-12 w-2/5 max-w-xs rounded-br-sm" rounded="2xl" />
      </div>
    </div>
  );
});

/**
 * Layout-matched skeleton for the full active Chat pane (Header + Messages + Composer).
 */
export const ChatPaneSkeleton = memo(function ChatPaneSkeleton() {
  return (
    <div
      aria-label="Loading active conversation"
      aria-busy="true"
      className="hidden h-full min-w-0 flex-1 flex-col md:flex"
    >
      {/* Header */}
      <div className="surface-panel flex h-16 shrink-0 items-center justify-between gap-3 border-b border-outline-variant bg-surface-lowest px-5">
        <div className="flex items-center gap-2.5">
          <Skeleton className="h-9 w-9" rounded="full" />
          <div className="space-y-1.5">
            <Skeleton className="h-3.5 w-32" rounded="md" />
            <Skeleton className="h-3 w-20" rounded="md" />
          </div>
        </div>
        <div className="flex items-center gap-1">
          <Skeleton className="h-10 w-10" rounded="xl" />
          <Skeleton className="h-10 w-10" rounded="xl" />
          <Skeleton className="h-10 w-10" rounded="xl" />
        </div>
      </div>

      <MessageListSkeleton />

      {/* Composer */}
      <div className="surface-panel flex shrink-0 items-center gap-2 border-t border-outline-variant bg-surface-lowest px-5 py-3">
        <Skeleton className="h-10 w-10" rounded="xl" />
        <Skeleton className="h-10 w-10" rounded="xl" />
        <Skeleton className="h-10 flex-1" rounded="xl" />
        <Skeleton className="h-10 w-10" rounded="xl" />
      </div>
    </div>
  );
});
