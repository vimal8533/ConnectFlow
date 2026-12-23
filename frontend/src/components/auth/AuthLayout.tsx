import type { ReactNode } from 'react';
import { IconButton } from '../ui/IconButton';
import { useTheme } from '../../theme/ThemeContext';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  const { resolvedTheme, visualMode, setTheme, setVisualMode } = useTheme();

  return (
    <div className="flex min-h-screen w-full flex-col bg-surface">
      {/* Top Bar Controls */}
      <header className="flex items-center justify-between px-4 py-4 md:px-8">
        <div className="flex items-center gap-2.5">
          <div className="cta-primary flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-on-primary">
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              forum
            </span>
          </div>
          <span className="font-display text-lg font-bold text-on-surface">ConnectFlow</span>
        </div>

        <div className="flex items-center gap-1">
          <IconButton
            icon={visualMode === 'shimmer' ? 'auto_awesome' : 'layers'}
            label={`Switch to ${visualMode === 'shimmer' ? 'standard' : 'shimmer'} mode`}
            active={visualMode === 'shimmer'}
            onClick={() => setVisualMode(visualMode === 'shimmer' ? 'standard' : 'shimmer')}
          />
          <IconButton
            icon={resolvedTheme === 'dark' ? 'light_mode' : 'dark_mode'}
            label={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} theme`}
            onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
          />
        </div>
      </header>

      {/* Centered Card */}
      <main className="flex flex-1 items-center justify-center px-4 pb-10 pt-2">
        <div className="surface-panel w-full max-w-md rounded-2xl border border-outline-variant bg-surface-lowest p-6 sm:p-8">
          <div className="mb-6 text-center">
            <h1 className="font-display text-2xl font-bold text-on-surface">{title}</h1>
            <p className="mt-1.5 text-sm text-on-surface-variant">{subtitle}</p>
          </div>

          {children}
        </div>
      </main>
    </div>
  );
}
