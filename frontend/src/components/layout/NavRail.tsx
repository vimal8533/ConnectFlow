import { memo } from 'react';
import { useTheme } from '../../theme/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { Avatar } from '../ui/Avatar';
import { IconButton } from '../ui/IconButton';

interface NavRailProps {
  onOpenNewChat: () => void;
  onOpenCreateGroup: () => void;
  onOpenCallHistory: () => void;
  onOpenAi: () => void;
  unreadTotal: number;
}

export const NavRail = memo(function NavRail({
  onOpenNewChat,
  onOpenCreateGroup,
  onOpenCallHistory,
  onOpenAi,
  unreadTotal,
}: NavRailProps) {
  const { user, logout } = useAuth();
  const { resolvedTheme, visualMode, setTheme, setVisualMode } = useTheme();

  const handleLogout = async () => {
    await logout();
    window.location.hash = '/login';
  };

  return (
    <nav
      aria-label="Workspace navigation"
      className="surface-panel hidden h-full w-16 shrink-0 flex-col items-center justify-between border-r border-outline-variant bg-surface-low py-4 md:flex"
    >
      {/* Top: Brand + Primary Workspace Actions */}
      <div className="flex flex-col items-center gap-2">
        <div
          className="cta-primary mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-on-primary shadow-sm"
          title="ConnectFlow"
        >
          <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
            forum
          </span>
        </div>

        <div className="relative">
          <IconButton icon="chat" label="Chats" active size="sm" />
          {unreadTotal > 0 && (
            <span
              aria-label={`${unreadTotal} unread messages`}
              className="absolute -right-1 -top-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 font-mono text-[10px] font-bold text-on-primary"
            >
              {unreadTotal > 9 ? '9+' : unreadTotal}
            </span>
          )}
        </div>

        <IconButton icon="person_add" label="New direct chat" size="sm" onClick={onOpenNewChat} />
        <IconButton
          icon="group_add"
          label="New group"
          size="sm"
          onClick={onOpenCreateGroup}
        />
        <IconButton icon="call" label="Call history" size="sm" onClick={onOpenCallHistory} />
        <IconButton
          icon="auto_awesome"
          label="AI Assistant"
          size="sm"
          onClick={onOpenAi}
          className="text-primary"
        />
      </div>

      {/* Bottom: Appearance, Settings, User Profile */}
      <div className="flex flex-col items-center gap-2">
        <IconButton
          icon={visualMode === 'shimmer' ? 'auto_awesome' : 'layers'}
          label={`Switch to ${visualMode === 'shimmer' ? 'standard' : 'shimmer'} mode`}
          active={visualMode === 'shimmer'}
          size="sm"
          onClick={() => setVisualMode(visualMode === 'shimmer' ? 'standard' : 'shimmer')}
        />
        <IconButton
          icon={resolvedTheme === 'dark' ? 'light_mode' : 'dark_mode'}
          label={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} theme`}
          size="sm"
          onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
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
          icon="logout"
          label="Sign out"
          size="sm"
          onClick={() => void handleLogout()}
        />

        {user && (
          <button
            type="button"
            title={`${user.name} (Online)`}
            onClick={() => {
              window.location.hash = '/settings';
            }}
            className="mt-1 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Avatar src={user.avatar} alt={user.name} size="sm" status="online" showStatus />
          </button>
        )}
      </div>
    </nav>
  );
});
