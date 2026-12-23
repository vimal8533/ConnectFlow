import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { ConversationListSkeleton } from './components/chat/skeletons/ConversationListSkeleton';
import { ChatPaneSkeleton } from './components/chat/skeletons/ChatPaneSkeleton';
import { AuthPageSkeleton } from './components/auth/AuthPageSkeleton';
import { useAuth } from './context/AuthContext';

type RoutePath = '/' | '/login' | '/register' | '/settings';

const ChatDashboard = lazy(() =>
  import('./components/chat/ChatDashboard').then((module) => ({
    default: module.ChatDashboard,
  })),
);

const LoginPage = lazy(() =>
  import('./components/auth/LoginPage').then((module) => ({
    default: module.LoginPage,
  })),
);

const RegisterPage = lazy(() =>
  import('./components/auth/RegisterPage').then((module) => ({
    default: module.RegisterPage,
  })),
);

const ProfileSettingsPage = lazy(() =>
  import('./components/profile/ProfileSettingsPage').then((module) => ({
    default: module.ProfileSettingsPage,
  })),
);

function parseHashRoute(): RoutePath {
  const hash = window.location.hash.replace(/^#/, '');
  if (hash === '/login' || hash === '/register' || hash === '/settings' || hash === '/') {
    return hash;
  }
  return '/';
}

function AppShellSkeleton() {
  return (
    <div className="flex h-screen w-full overflow-hidden bg-surface">
      <div className="flex h-full w-full md:w-auto">
        <ConversationListSkeleton />
      </div>
      <ChatPaneSkeleton />
    </div>
  );
}

export default function App() {
  const { isAuthenticated, isLoading } = useAuth();
  const [route, setRoute] = useState<RoutePath>(parseHashRoute);

  useEffect(() => {
    const handleHashChange = () => setRoute(parseHashRoute());
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const navigate = useCallback((next: RoutePath) => {
    window.location.hash = next === '/' ? '' : next;
    setRoute(next);
  }, []);

  if (isLoading) {
    return <AuthPageSkeleton />;
  }

  if (route === '/register') {
    return (
      <Suspense fallback={<AuthPageSkeleton />}>
        <RegisterPage
          onNavigateLogin={() => navigate('/login')}
          onSuccess={() => navigate('/')}
        />
      </Suspense>
    );
  }

  if (route === '/login' || !isAuthenticated) {
    return (
      <Suspense fallback={<AuthPageSkeleton />}>
        <LoginPage
          onNavigateRegister={() => navigate('/register')}
          onSuccess={() => navigate('/')}
        />
      </Suspense>
    );
  }

  if (route === '/settings') {
    return (
      <Suspense fallback={<AuthPageSkeleton />}>
        <ProfileSettingsPage onBack={() => navigate('/')} />
      </Suspense>
    );
  }

  return (
    <Suspense fallback={<AppShellSkeleton />}>
      <ChatDashboard />
    </Suspense>
  );
}
