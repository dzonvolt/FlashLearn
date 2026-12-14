import { RouterProvider } from 'react-router';
import { LoaderCircle, RotateCw, WifiOff } from 'lucide-react';
import { useEffect } from 'react';
import { toast } from 'sonner';
import { router } from './routes';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { SettingsProvider, useSettings } from './contexts/SettingsContext';
import { FlashcardProvider } from './contexts/FlashcardContext';
import { Welcome } from './components/Welcome';
import { errorMessage } from './dataRepository';
import { Button } from './components/ui/button';
import { Login } from './components/Login';
import { Toaster } from './components/ui/sonner';

function AppContent() {
  const { user, isFirstTime, checking, sessionError, retrySession } = useAuth();
  const { t } = useSettings();
  useEffect(() => {
    if (sessionError) toast.error(errorMessage(sessionError, t));
  }, [sessionError, t]);
  if (checking || sessionError) {
    return (
      <main className="grid min-h-dvh place-items-center bg-gradient-to-br from-blue-50 to-purple-50 p-6">
        {checking ? (
          <div role="status" className="grid size-20 place-items-center rounded-3xl border border-gray-200 bg-white shadow-sm">
            <LoaderCircle aria-hidden="true" className="size-9 text-blue-600 motion-safe:animate-spin" />
            <span className="sr-only">{t('api.loading')}</span>
          </div>
        ) : (
          <section className="w-full max-w-sm rounded-3xl border border-gray-200 bg-white p-6 text-center shadow-sm">
            <div className="mx-auto mb-4 grid size-14 place-items-center rounded-2xl bg-blue-50 text-blue-600">
              <WifiOff aria-hidden="true" className="size-7" />
            </div>
            <Button className="min-h-11 w-full" onClick={retrySession}>
              <RotateCw aria-hidden="true" />{t('api.retry')}
            </Button>
          </section>
        )}
      </main>
    );
  }

  // Show welcome screen for first-time users
  if (isFirstTime && !user) {
    return <Welcome />;
  }

  // Show login screen if not authenticated
  if (!user) {
    return <Login />;
  }

  // Show main app if authenticated
  return (
    <FlashcardProvider key={user.username}>
      <RouterProvider router={router} />
    </FlashcardProvider>
  );
}

function App() {
  return (
    <AuthProvider>
      <AccountContent />
    </AuthProvider>
  );
}

function AccountContent() {
  const { user } = useAuth();
  return (
    <SettingsProvider key={user ? `account:${user.username}` : 'guest'}>
      <Toaster position="top-center" />
      <AppContent />
    </SettingsProvider>
  );
}

export default App;
