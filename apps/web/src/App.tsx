import { useEffect, useState } from 'react';
import { api, loadSession, saveSession, type AuthSession } from './api/client';
import { Footer } from './components/Footer';
import { Navbar, type PageId } from './components/Navbar';
import { DashboardPage } from './pages/DashboardPage';
import { DownloadPage } from './pages/DownloadPage';
import { HomePage } from './pages/HomePage';

export function App() {
  const [activePage, setActivePage] = useState<PageId>('home');
  const [apiOnline, setApiOnline] = useState<boolean | null>(null);
  const [session, setSession] = useState<AuthSession | null>(() => loadSession());

  useEffect(() => {
    api
      .health()
      .then((res) => setApiOnline(res.status === 'ok'))
      .catch(() => setApiOnline(false));
  }, []);

  const handleSessionChange = (next: AuthSession | null) => {
    saveSession(next);
    setSession(next);
    if (next?.user.approvalStatus === 'APPROVED') {
      setActivePage('home');
    }
  };

  const handleLogout = async () => {
    if (session?.refreshToken) {
      await api.logout(session.refreshToken).catch(() => undefined);
    }
    handleSessionChange(null);
  };

  const isApproved = session?.user.approvalStatus === 'APPROVED';
  const isAdmin = session?.user.role === 'ADMIN';

  return (
    <div className="dobby-grid-bg flex min-h-screen flex-col text-neutral-100">
      <Navbar
        activePage={activePage}
        onNavigate={setActivePage}
        apiOnline={apiOnline}
        isLoggedIn={Boolean(session)}
        isApproved={isApproved}
        isAdmin={isAdmin}
        onLogout={handleLogout}
      />

      <main className="flex-1">
        {!session || !isApproved ? (
          <DashboardPage
            session={session}
            onSessionChange={handleSessionChange}
            refreshTrigger={0}
          />
        ) : activePage === 'dashboard' && isAdmin ? (
          <DashboardPage
            session={session}
            onSessionChange={handleSessionChange}
            refreshTrigger={0}
          />
        ) : activePage === 'download' ? (
          <DownloadPage onOpenDashboard={() => setActivePage(isAdmin ? 'dashboard' : 'home')} />
        ) : (
          <HomePage />
        )}
      </main>

      <Footer />
    </div>
  );
}

export default App;
