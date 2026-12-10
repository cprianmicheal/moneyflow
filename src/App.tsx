import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { AdminLoginModal } from './components/AdminLoginModal';
import { AdminPortal } from './components/AdminPortal';
import { ClientPortal } from './components/ClientPortal';
import { CurrencySplashLoader } from './components/CurrencySplashLoader';
import { LandingAuthPage, type ClientAuthPayload } from './components/LandingAuthPage';
import {
  apiRequest,
  clearOfflineDashboardCache,
  loadOfflineDashboardCache,
  NetworkOfflineError,
  saveOfflineDashboardCache,
} from './lib/api';

type ThemeMode = 'dark' | 'light';
const CLIENT_TAB_ACTIVE_KEY = 'cash_client_tab_active';
const ADMIN_TAB_SESSION_KEY = 'cash_admin_tab_session_v1';

interface AdminSession {
  token: string;
  admin: { id: number | null; email: string; role: string };
}

function isAdminUrlEntry(): boolean {
  const hash = window.location.hash.trim().toLowerCase();
  const pathname = window.location.pathname.trim().toLowerCase();
  return (
    hash === '#admin' ||
    hash === '#/admin' ||
    hash.startsWith('#admin?') ||
    hash.startsWith('#/admin/') ||
    pathname === '/admin' ||
    pathname.startsWith('/admin/')
  );
}

function clearAdminUrlEntry(): void {
  const hash = window.location.hash.trim().toLowerCase();
  const pathname = window.location.pathname.trim().toLowerCase();
  if (hash.includes('admin') || pathname === '/admin' || pathname.startsWith('/admin/')) {
    const cleanPath = pathname === '/admin' || pathname.startsWith('/admin/') ? '/' : window.location.pathname || '/';
    window.history.replaceState(null, '', cleanPath + window.location.search);
  }
}

function readStoredAdminSession(): AdminSession | null {
  if (typeof window === 'undefined' || !window.sessionStorage) return null;
  try {
    const raw = window.sessionStorage.getItem(ADMIN_TAB_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AdminSession;
    if (parsed?.token && parsed?.admin) return parsed;
    return null;
  } catch {
    return null;
  }
}

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>('light');
  const [adminModalOpen, setAdminModalOpen] = useState(() => isAdminUrlEntry() && !readStoredAdminSession());
  const [showSplash, setShowSplash] = useState(true);
  const [sessionReady, setSessionReady] = useState(false);

  const [clientSession, setClientSession] = useState<ClientAuthPayload | null>(null);
  const [adminSession, setAdminSession] = useState<AdminSession | null>(null);

  const restoreSessions = useCallback(async () => {
    const savedAdmin = readStoredAdminSession();
    if (savedAdmin) {
      try {
        await apiRequest('/api/admin/security-summary', { token: savedAdmin.token });
        setAdminSession(savedAdmin);
        setAdminModalOpen(false);
        setSessionReady(true);
        return;
      } catch (err) {
        if (err instanceof NetworkOfflineError) {
          setAdminSession(savedAdmin);
          setAdminModalOpen(false);
          setSessionReady(true);
          return;
        }
        if (typeof window !== 'undefined' && window.sessionStorage) {
          window.sessionStorage.removeItem(ADMIN_TAB_SESSION_KEY);
        }
      }
    }

    const hasActiveTabSession =
      typeof window !== 'undefined' && window.sessionStorage?.getItem(CLIENT_TAB_ACTIVE_KEY) === '1';
    if (!hasActiveTabSession) {
      clearOfflineDashboardCache();
      setSessionReady(true);
      return;
    }
    try {
      const payload = await apiRequest<ClientAuthPayload>('/api/auth/session');
      setClientSession(payload);
      saveOfflineDashboardCache(payload);
    } catch (err) {
      if (err instanceof NetworkOfflineError) {
        const cached = loadOfflineDashboardCache<Omit<ClientAuthPayload, 'token'>>();
        if (cached?.data?.user) {
          setClientSession({ ...cached.data, token: '' });
        }
      }
    } finally {
      setSessionReady(true);
    }
  }, []);

  useEffect(() => {
    void restoreSessions();
  }, [restoreSessions]);

  useEffect(() => {
    const handleOnline = () => {
      if (clientSession && !clientSession.token) {
        void restoreSessions();
      }
    };
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('online', handleOnline);
    };
  }, [clientSession, restoreSessions]);

  useEffect(() => {
    const syncAdminFromUrl = () => {
      if (isAdminUrlEntry() && !adminSession) {
        setAdminModalOpen(true);
      }
    };
    syncAdminFromUrl();
    window.addEventListener('hashchange', syncAdminFromUrl);
    window.addEventListener('popstate', syncAdminFromUrl);
    return () => {
      window.removeEventListener('hashchange', syncAdminFromUrl);
      window.removeEventListener('popstate', syncAdminFromUrl);
    };
  }, [adminSession]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleClientAuthenticated = (payload: ClientAuthPayload) => {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.setItem(CLIENT_TAB_ACTIVE_KEY, '1');
    }
    saveOfflineDashboardCache(payload);
    setClientSession(payload);
  };

  const handleClientLogout = () => {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.removeItem(CLIENT_TAB_ACTIVE_KEY);
    }
    if (clientSession) {
      void apiRequest('/api/auth/logout', { method: 'POST', token: clientSession.token || undefined }).catch(() => {});
    }
    clearOfflineDashboardCache();
    setClientSession(null);
  };

  const handleAdminAuthenticated = (token: string, admin: AdminSession['admin']) => {
    const nextSession: AdminSession = { token, admin };
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.setItem(ADMIN_TAB_SESSION_KEY, JSON.stringify(nextSession));
    }
    setAdminSession(nextSession);
    setAdminModalOpen(false);
  };

  const handleAdminLogout = () => {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.removeItem(ADMIN_TAB_SESSION_KEY);
    }
    if (adminSession) {
      void apiRequest('/api/admin/logout', { method: 'POST', token: adminSession.token }).catch(() => {});
    }
    setAdminSession(null);
    setAdminModalOpen(false);
    clearAdminUrlEntry();
  };

  const handleCloseAdminModal = () => {
    setAdminModalOpen(false);
    clearAdminUrlEntry();
  };

  return (
    <>
      <AnimatePresence>
        {(showSplash || !sessionReady) && (
          <CurrencySplashLoader onComplete={() => setShowSplash(false)} />
        )}
      </AnimatePresence>

      {adminSession ? (
        <AdminPortal
          token={adminSession.token}
          admin={adminSession.admin}
          theme={theme}
          onToggleTheme={toggleTheme}
          onLogout={handleAdminLogout}
        />
      ) : (
        <>
          {clientSession ? (
            <ClientPortal
              token={clientSession.token}
              initialData={{
                user: clientSession.user,
                balances: clientSession.balances,
                transactions: clientSession.transactions,
                loadingRequests: clientSession.loadingRequests,
                withdrawalRequests: clientSession.withdrawalRequests,
                notifications: clientSession.notifications,
                feeSettings: clientSession.feeSettings,
                feePayments: clientSession.feePayments,
                chatMessages: clientSession.chatMessages,
                chatState: clientSession.chatState,
                publicPayoutStats: clientSession.publicPayoutStats,
              }}
              theme={theme}
              onToggleTheme={toggleTheme}
              onLogout={handleClientLogout}
            />
          ) : (
            <LandingAuthPage
              theme={theme}
              onToggleTheme={toggleTheme}
              onClientAuthenticated={handleClientAuthenticated}
            />
          )}

          <AdminLoginModal
            open={adminModalOpen}
            onClose={handleCloseAdminModal}
            onAuthenticated={handleAdminAuthenticated}
          />
        </>
      )}
    </>
  );
}
