import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { CURRENT_USER } from '../../data/mockChatData';
import { useAuth } from '../../context/AuthContext';
import {
  useTheme,
  type ThemePreference,
  type VisualMode,
} from '../../theme/ThemeContext';
import { Avatar } from '../ui/Avatar';
import { IconButton } from '../ui/IconButton';

interface ProfileSettingsPageProps {
  onBack: () => void;
}

const THEME_OPTIONS: { id: ThemePreference; label: string; icon: string }[] = [
  { id: 'light', label: 'Light', icon: 'light_mode' },
  { id: 'dark', label: 'Dark', icon: 'dark_mode' },
  { id: 'system', label: 'System', icon: 'desktop_windows' },
];

const VISUAL_OPTIONS: { id: VisualMode; label: string; description: string }[] = [
  {
    id: 'standard',
    label: 'Standard',
    description: 'Clean flat Material surface hierarchy.',
  },
  {
    id: 'shimmer',
    label: 'Shimmer',
    description: 'Aurora gradients and glass panels (Stitch Shimmer Edition).',
  },
];

export function ProfileSettingsPage({ onBack }: ProfileSettingsPageProps) {
  const { user, updateProfile, updateAvatar } = useAuth();
  const { theme, visualMode, setTheme, setVisualMode } = useTheme();
  const activeUser = user ?? CURRENT_USER;

  const [name, setName] = useState(activeUser.name);
  const [role, setRole] = useState(activeUser.role ?? '');
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  const handleAvatarChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setErrorMessage('Avatar image must be under 5 MB.');
      return;
    }
    setUploadingAvatar(true);
    setErrorMessage(null);
    setSavedMessage(null);
    try {
      await updateAvatar(file);
      setSavedMessage('Profile picture updated.');
      window.setTimeout(() => setSavedMessage(null), 2500);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to upload avatar.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);
    setSavedMessage(null);
    try {
      await updateProfile({ name, role });
      setSavedMessage('Profile changes saved.');
      window.setTimeout(() => setSavedMessage(null), 2500);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to update profile.');
    }
  };

  return (
    <div className="min-h-screen w-full bg-surface">
      <header className="surface-panel sticky top-0 z-10 flex h-16 items-center justify-between border-b border-outline-variant bg-surface-lowest px-4 md:px-8">
        <div className="flex items-center gap-2">
          <IconButton icon="arrow_back" label="Back to chats" onClick={onBack} />
          <h1 className="font-display text-lg font-bold text-on-surface">
            Profile &amp; Settings
          </h1>
        </div>
      </header>

      <main className="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-8 md:px-6">
        {/* Profile Card */}
        <section className="surface-panel rounded-2xl border border-outline-variant bg-surface-lowest p-6">
          <div className="flex items-center gap-4">
            <div className="relative">
              <Avatar
                src={activeUser.avatar}
                alt={activeUser.name}
                size="lg"
                status={activeUser.status}
                showStatus
              />
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) => void handleAvatarChange(event)}
                className="hidden"
                aria-hidden="true"
              />
              <button
                type="button"
                disabled={uploadingAvatar}
                onClick={() => avatarInputRef.current?.click()}
                aria-label="Change profile picture"
                className="absolute -bottom-1 -right-1 inline-flex h-7 w-7 items-center justify-center rounded-full border border-outline-variant bg-surface-lowest text-on-surface shadow-sm hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-60"
              >
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                  photo_camera
                </span>
              </button>
            </div>
            <div>
              <h2 className="font-display text-lg font-semibold text-on-surface">
                {activeUser.name}
              </h2>
              <p className="text-xs text-on-surface-variant">
                {uploadingAvatar ? 'Uploading photo…' : activeUser.role || 'ConnectFlow Member'}
              </p>
            </div>
          </div>

          <form onSubmit={handleSave} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="profile-name"
                className="mb-1.5 block text-xs font-medium text-on-surface"
              >
                Display name
              </label>
              <input
                id="profile-name"
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="w-full rounded-xl border border-outline-variant bg-surface-low px-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div>
              <label
                htmlFor="profile-role"
                className="mb-1.5 block text-xs font-medium text-on-surface"
              >
                Role / Status
              </label>
              <input
                id="profile-role"
                type="text"
                value={role}
                onChange={(event) => setRole(event.target.value)}
                placeholder="e.g. Senior Frontend Engineer"
                className="w-full rounded-xl border border-outline-variant bg-surface-low px-3.5 py-2.5 text-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div className="flex items-center gap-3 pt-1">
              <button
                type="submit"
                className="cta-primary rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary transition hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                Save changes
              </button>
              {savedMessage && (
                <span role="status" className="text-xs font-medium text-success">
                  {savedMessage}
                </span>
              )}
              {errorMessage && (
                <span role="alert" className="text-xs font-medium text-error">
                  {errorMessage}
                </span>
              )}
            </div>
          </form>
        </section>

        {/* Appearance Card */}
        <section className="surface-panel rounded-2xl border border-outline-variant bg-surface-lowest p-6">
          <h2 className="font-display text-base font-semibold text-on-surface">
            Appearance
          </h2>
          <p className="mt-1 text-xs text-on-surface-variant">
            Preferences are saved automatically in your browser.
          </p>

          <div className="mt-5 space-y-5">
            <div>
              <span className="mb-2 block text-xs font-medium text-on-surface">Theme</span>
              <div className="grid grid-cols-3 gap-2" role="group" aria-label="Theme">
                {THEME_OPTIONS.map((option) => {
                  const isActive = theme === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => setTheme(option.id)}
                      aria-pressed={isActive}
                      className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                        isActive
                          ? 'cta-primary border-primary bg-primary text-on-primary'
                          : 'border-outline-variant bg-surface-low text-on-surface hover:bg-surface-container'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        {option.icon}
                      </span>
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="mb-2 block text-xs font-medium text-on-surface">
                Visual mode
              </span>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2" role="group" aria-label="Visual mode">
                {VISUAL_OPTIONS.map((option) => {
                  const isActive = visualMode === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => setVisualMode(option.id)}
                      aria-pressed={isActive}
                      className={`rounded-xl border p-3.5 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                        isActive
                          ? 'border-primary bg-primary-container/60 text-on-surface'
                          : 'border-outline-variant bg-surface-low text-on-surface hover:bg-surface-container'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold">{option.label}</span>
                        {isActive && (
                          <span
                            className="material-symbols-outlined text-[18px] text-primary"
                            aria-hidden="true"
                          >
                            check_circle
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-on-surface-variant">
                        {option.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
