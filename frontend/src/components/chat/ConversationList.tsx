import { memo } from 'react';
import type { Conversation, ConversationFilter } from '../../types/chat';
import { ConversationItem } from './ConversationItem';
import { IconButton } from '../ui/IconButton';
import { useTheme } from '../../theme/ThemeContext';
import { useAuth } from '../../context/AuthContext';

interface ConversationListProps {
  conversations: Conversation[];
  activeId: string | null;
  searchQuery: string;
  filter: ConversationFilter;
  onSearchChange: (value: string) => void;
  onFilterChange: (filter: ConversationFilter) => void;
  onSelectConversation: (id: string) => void;
  onOpenNewChat: () => void;
  onOpenCreateGroup: () => void;
  onOpenCallHistory: () => void;
}

const FILTER_TABS: { id: ConversationFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'online', label: 'Online' },
  { id: 'unread', label: 'Unread' },
  { id: 'groups', label: 'Groups' },
  { id: 'archived', label: 'Archived' },
];

export const ConversationList = memo(function ConversationList({
  conversations,
  activeId,
  searchQuery,
  filter,
  onSearchChange,
  onFilterChange,
  onSelectConversation,
  onOpenNewChat,
  onOpenCreateGroup,
  onOpenCallHistory,
}: ConversationListProps) {
  const { resolvedTheme, visualMode, setTheme, setVisualMode } = useTheme();
  const { user, isAuthenticated, logout } = useAuth();

  const toggleTheme = () => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark');
  const toggleVisual = () => setVisualMode(visualMode === 'shimmer' ? 'standard' : 'shimmer');
  const handleAuthAction = async () => {
    if (isAuthenticated) await logout();
    window.location.hash = '/login';
  };

  return (
    <aside
      aria-label="Conversations"
      className="surface-panel flex h-full w-full min-w-0 max-w-full flex-col overflow-hidden border-r border-outline-variant bg-surface-lowest md:w-80 lg:w-[340px]"
    >
      {/* Top Header: Brand + Primary Chat Actions (never overlaps) */}
      <div className="flex items-center justify-between gap-2 px-4 pb-3 pt-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="cta-primary flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-on-primary shadow-sm">
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              forum
            </span>
          </div>
          <h1 className="truncate font-display text-lg font-bold tracking-tight text-on-surface">
            ConnectFlow
          </h1>
        </div>

        <div className="flex shrink-0 items-center gap-1 md:hidden">
          <IconButton
            icon="chat_add_on"
            label="New direct chat"
            size="sm"
            onClick={onOpenNewChat}
          />
          <IconButton
            icon="group_add"
            label="Create new group"
            size="sm"
            onClick={onOpenCreateGroup}
          />
        </div>
      </div>

      {/* Search */}
      <div className="px-4 pb-3">
        <label className="relative block">
          <span className="sr-only">Search conversations</span>
          <span
            className="material-symbols-outlined pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[18px] text-on-surface-variant"
            aria-hidden="true"
          >
            search
          </span>
          <input
            id="conversation-search"
            name="conversationSearch"
            type="search"
            value={searchQuery}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search conversations…"
            className="w-full rounded-xl border border-outline-variant bg-surface-low py-2 pl-9 pr-3 text-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </label>
      </div>

      {/* Filter Tabs (never clipped at narrow widths) */}
      <div
        role="tablist"
        aria-label="Filter conversations"
        className="flex flex-wrap gap-1.5 px-4 pb-3"
      >
        {FILTER_TABS.map((tab) => {
          const isSelected = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => onFilterChange(tab.id)}
              className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                isSelected
                  ? 'cta-primary bg-primary text-on-primary'
                  : 'bg-surface-low text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Conversation List */}
      <div className="flex-1 space-y-1 overflow-y-auto px-2 pb-3">
        {conversations.length === 0 ? (
          <div className="px-4 py-10 text-center text-sm text-on-surface-variant">
            No conversations yet. Start a new chat above.
          </div>
        ) : (
          conversations.map((conversation) => (
            <ConversationItem
              key={conversation.id}
              conversation={conversation}
              isActive={conversation.id === activeId}
              onSelect={onSelectConversation}
            />
          ))
        )}
      </div>

      {/* Bottom Utility Footer (mobile only; desktop uses NavRail to avoid duplication) */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-t border-outline-variant px-3 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] md:hidden">
        <div className="min-w-0 flex-1 px-1">
          <p className="truncate text-xs font-semibold text-on-surface">
            {user?.name || 'Account'}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          <IconButton
            icon="history"
            label="Call history"
            size="sm"
            onClick={onOpenCallHistory}
          />
          <IconButton
            icon={visualMode === 'shimmer' ? 'auto_awesome' : 'layers'}
            label={`Switch to ${visualMode === 'shimmer' ? 'standard' : 'shimmer'} mode`}
            active={visualMode === 'shimmer'}
            size="sm"
            onClick={toggleVisual}
          />
          <IconButton
            icon={resolvedTheme === 'dark' ? 'light_mode' : 'dark_mode'}
            label={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} theme`}
            size="sm"
            onClick={toggleTheme}
          />
          <IconButton
            icon="settings"
            label="Profile and settings"
            size="sm"
            onClick={() => {
              window.location.hash = '/settings';
            }}
          />
          <IconButton
            icon={isAuthenticated ? 'logout' : 'login'}
            label={isAuthenticated ? 'Sign out' : 'Sign in'}
            size="sm"
            onClick={() => void handleAuthAction()}
          />
        </div>
      </div>
    </aside>
  );
});
