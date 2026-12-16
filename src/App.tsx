import React, { useCallback, useEffect, useState } from 'react';
import {
  Bell,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  ReceiptText,
  Ticket as TicketIcon,
  Wallet,
} from 'lucide-react';
import { BalanceScreen } from './components/BalanceAndDepositScreen';
import { DashboardScreen } from './components/DashboardScreen';
import { LoginScreen } from './components/LoginScreen';
import { MoreScreen } from './components/MoreScreen';
import { NotificationsModal, TicketsModal } from './components/TicketsAndNotifications';
import { TransactionsScreen } from './components/TransactionsAndSessionsScreen';
import { ConfirmDialog } from './components/UI';
import { VouchersScreen } from './components/VouchersScreen';
import { agentApi, getToken } from './services/api';
import type { DashboardPayload, ThemeMode } from './types';

type TabKey = 'home' | 'vouchers' | 'transactions' | 'balance' | 'more';

const THEME_STORAGE_KEY = 'salfanet_theme_mode';

export function App() {
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return saved === 'light' || saved === 'dark' || saved === 'system' ? saved : 'system';
  });

  const [booting, setBooting] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [tab, setTab] = useState<TabKey>('home');
  const [voucherInitialStatus, setVoucherInitialStatus] = useState('ALL');
  const [generateSignal, setGenerateSignal] = useState(0);
  const [topUpSignal, setTopUpSignal] = useState(0);

  const [dashboard, setDashboard] = useState<DashboardPayload | null>(null);
  const [loadingDash, setLoadingDash] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const [notifOpen, setNotifOpen] = useState(false);
  const [ticketsOpen, setTicketsOpen] = useState(false);
  const [logoutConfirm, setLogoutConfirm] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  // Apply theme class
  useEffect(() => {
    localStorage.setItem(THEME_STORAGE_KEY, themeMode);
    const root = document.documentElement;
    const apply = () => {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      const isDark = themeMode === 'dark' || (themeMode === 'system' && prefersDark);
      root.classList.toggle('dark', isDark);
    };
    apply();
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [themeMode]);

  const loadDashboard = useCallback(async () => {
    setLoadingDash(true);
    try {
      const [dash, notif] = await Promise.all([
        agentApi.getDashboard({ limit: 20 }),
        agentApi.getNotifications().catch(() => ({ unreadCount: 0, notifications: [] })),
      ]);
      setDashboard(dash);
      setUnreadCount(notif.unreadCount);
      setAuthenticated(true);
    } catch {
      setAuthenticated(false);
    } finally {
      setLoadingDash(false);
      setBooting(false);
    }
  }, []);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      const t = setTimeout(() => setBooting(false), 600);
      return () => clearTimeout(t);
    }
    loadDashboard();
  }, [loadDashboard]);

  const handleOpenTab = (
    nextTab: TabKey,
    opts?: { generate?: boolean; status?: string },
  ) => {
    if (opts?.status) setVoucherInitialStatus(opts.status);
    else if (nextTab === 'vouchers') setVoucherInitialStatus('ALL');
    setTab(nextTab);
    if (opts?.generate) {
      setGenerateSignal((n) => n + 1);
    }
  };

  const handleLogout = async () => {
    setLogoutConfirm(false);
    await agentApi.signOut();
    setAuthenticated(false);
    setDashboard(null);
    setTab('home');
  };

  if (booting) {
    return (
      <div className="min-h-screen bg-[var(--bg)] flex flex-col items-center justify-center px-6">
        <div className="flex h-20 w-20 items-center justify-center rounded-[18px] bg-white shadow-md border border-[var(--border)]">
          <img src="/assets/icon/icon.png" alt="Salfanet Agen" className="h-12 w-12 object-contain" />
        </div>
        <h1 className="mt-5 text-[20px] font-extrabold text-[var(--text)]">Salfanet Agen</h1>
        <p className="mt-1 text-[13px] text-[var(--text-muted)]">Jual voucher dari saldo Anda</p>
        <div className="mt-6 h-1 w-32 overflow-hidden rounded-full bg-[var(--surface-muted)]">
          <div className="h-full w-2/3 animate-pulse rounded-full bg-[#047857]" />
        </div>
        <p className="fixed bottom-6 text-[11px] tracking-wide text-[var(--text-muted)]">
          Powered by Salfanet Radius
        </p>
      </div>
    );
  }

  if (!authenticated) {
    return (
      <>
        <LoginScreen onLoggedIn={loadDashboard} showToast={showToast} />
        {toast && <ToastBanner message={toast} />}
      </>
    );
  }

  const navItems: Array<{ key: TabKey; label: string; icon: React.ReactNode }> = [
    { key: 'home', label: 'Beranda', icon: <LayoutDashboard className="h-5 w-5" /> },
    { key: 'vouchers', label: 'Voucher', icon: <TicketIcon className="h-5 w-5" /> },
    { key: 'transactions', label: 'Transaksi', icon: <ReceiptText className="h-5 w-5" /> },
    { key: 'balance', label: 'Saldo', icon: <Wallet className="h-5 w-5" /> },
    { key: 'more', label: 'Akun', icon: <LayoutGrid className="h-5 w-5" /> },
  ];

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] flex flex-col md:flex-row no-print">
      {/* Desktop Navigation Rail */}
      <aside className="hidden md:flex md:w-60 md:flex-col md:border-r md:border-[var(--border)] md:bg-[var(--surface)] md:sticky md:top-0 md:h-screen">
        <div className="flex items-center gap-3 border-b border-[var(--border)] px-4 py-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-[9px] bg-[#047857]/10 border border-[var(--border)] bg-white">
            <img src="/assets/icon/icon.png" alt="Logo" className="h-6 w-6 object-contain" />
          </div>
          <div className="min-w-0">
            <div className="truncate text-[14.5px] font-extrabold text-[var(--text)]">
              Salfanet Agen
            </div>
            <div className="truncate text-[11.5px] text-[var(--text-muted)]">
              {dashboard?.agent?.name || 'Portal Agen'}
            </div>
          </div>
        </div>
        <nav className="flex-1 space-y-1 p-3">
          {navItems.map((item) => {
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => handleOpenTab(item.key)}
                className={`flex w-full items-center gap-3 rounded-[9px] px-3 py-2.5 text-[13.5px] transition cursor-pointer ${
                  active
                    ? 'bg-[var(--primary-container)] font-bold text-[var(--on-primary-container)]'
                    : 'font-medium text-[var(--text-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)]'
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            );
          })}
        </nav>
        <div className="border-t border-[var(--border)] p-3">
          <button
            type="button"
            onClick={() => setLogoutConfirm(true)}
            className="flex w-full items-center gap-3 rounded-[9px] px-3 py-2.5 text-[13.5px] font-semibold text-[#B91C1C] dark:text-[#F87171] hover:bg-[#B91C1C]/10 cursor-pointer"
          >
            <LogOut className="h-5 w-5" />
            Keluar
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Top Header */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[var(--border)] bg-[var(--surface)]/95 px-4 backdrop-blur-sm">
          <div className="flex items-center gap-2.5 md:hidden">
            <div className="flex h-8 w-8 items-center justify-center rounded-[8px] border border-[var(--border)] bg-white">
              <img src="/assets/icon/icon.png" alt="Logo" className="h-5 w-5 object-contain" />
            </div>
            <span className="text-[15px] font-extrabold text-[var(--text)]">Salfanet Agen</span>
          </div>
          <div className="hidden md:block text-[14px] font-bold text-[var(--text-muted)]">
            {navItems.find((n) => n.key === tab)?.label}
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setNotifOpen(true)}
              aria-label="Notifikasi"
              className="relative rounded-[8px] p-2 text-[var(--text-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)] cursor-pointer"
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#B91C1C] px-1 text-[10px] font-extrabold text-white">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setLogoutConfirm(true)}
              aria-label="Keluar"
              className="rounded-[8px] p-2 text-[var(--text-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)] md:hidden cursor-pointer"
            >
              <LogOut className="h-5 w-5" />
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-3xl flex-1 px-4 pt-4 pb-24 md:pb-8">
          {tab === 'home' && (
            <DashboardScreen
              data={dashboard}
              loading={loadingDash}
              onRefresh={loadDashboard}
              onOpenTab={(t, opts) => handleOpenTab(t, opts)}
              onOpenTopUp={() => {
                setTab('balance');
                setTopUpSignal((n) => n + 1);
              }}
              onOpenVoucherListSold={() => handleOpenTab('vouchers', { status: 'SOLD' })}
            />
          )}

          {tab === 'vouchers' && (
            <VouchersScreen
              initialStatus={voucherInitialStatus}
              generateSignal={generateSignal}
              agentId={dashboard?.agent?.id ?? ''}
              onDataChanged={loadDashboard}
              showToast={showToast}
            />
          )}

          {tab === 'transactions' && (
            <TransactionsScreen
              onOpenSoldVouchers={() => handleOpenTab('vouchers', { status: 'SOLD' })}
            />
          )}

          {tab === 'balance' && (
            <BalanceScreen
              data={dashboard}
              loading={loadingDash}
              onRefresh={loadDashboard}
              openTopUpSignal={topUpSignal}
              showToast={showToast}
            />
          )}

          {tab === 'more' && (
            <MoreScreen
              user={dashboard?.agent ?? null}
              themeMode={themeMode}
              onChangeTheme={setThemeMode}
              onOpenTickets={() => setTicketsOpen(true)}
              onOpenNotifications={() => setNotifOpen(true)}
              onServerSaved={loadDashboard}
              onRequestLogout={() => setLogoutConfirm(true)}
              showToast={showToast}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-[var(--border)] bg-[var(--surface)] md:hidden">
        {navItems.map((item) => {
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => handleOpenTab(item.key)}
              className="flex flex-col items-center justify-center gap-0.5 py-2 cursor-pointer"
            >
              <span
                className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${
                  active
                    ? 'bg-[var(--primary-container)] text-[var(--on-primary-container)]'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                {item.icon}
              </span>
              <span
                className={`text-[11px] ${
                  active
                    ? 'font-bold text-[var(--on-primary-container)] dark:text-[var(--primary)]'
                    : 'font-medium text-[var(--text-muted)]'
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Modals */}
      <NotificationsModal
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        onChanged={loadDashboard}
        showToast={showToast}
      />

      <TicketsModal
        open={ticketsOpen}
        onClose={() => setTicketsOpen(false)}
        showToast={showToast}
      />

      <ConfirmDialog
        open={logoutConfirm}
        title="Keluar?"
        message="Anda harus masuk kembali untuk mengakses akun agen."
        confirmLabel="Keluar"
        destructive
        onCancel={() => setLogoutConfirm(false)}
        onConfirm={handleLogout}
      />

      {toast && <ToastBanner message={toast} />}
    </div>
  );
}

const ToastBanner: React.FC<{ message: string }> = ({ message }) => (
  <div className="fixed bottom-20 md:bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-[8px] bg-[#0F172A] px-4 py-2.5 text-[12.5px] font-semibold text-white shadow-lg dark:bg-[#E2E8F0] dark:text-[#0F172A] animate-fade-slide">
    {message}
  </div>
);

export default App;
