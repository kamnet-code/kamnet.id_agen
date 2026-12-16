import React, { useState } from 'react';
import {
  Bell,
  Headphones,
  LogOut,
  Moon,
  Server,
  Sun,
  Monitor,
} from 'lucide-react';
import { getServerUrl, isDemoMode } from '../services/api';
import type { AgentUser, ThemeMode } from '../types';
import { ServerSettingsModal } from './ServerSettingsModal';
import { EntityTile, Modal } from './UI';

export const MoreScreen: React.FC<{
  user: AgentUser | null;
  themeMode: ThemeMode;
  onChangeTheme: (m: ThemeMode) => void;
  onOpenTickets: () => void;
  onOpenNotifications: () => void;
  onServerSaved: () => void;
  onRequestLogout: () => void;
  showToast: (msg: string) => void;
}> = ({
  user,
  themeMode,
  onChangeTheme,
  onOpenTickets,
  onOpenNotifications,
  onServerSaved,
  onRequestLogout,
  showToast,
}) => {
  const [serverOpen, setServerOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);

  const initial = (user?.name?.[0] || '?').toUpperCase();
  const serverSubtitle = isDemoMode() ? 'Mode Demo (Lokal)' : getServerUrl();
  const themeSubtitle =
    themeMode === 'light'
      ? 'Terang'
      : themeMode === 'dark'
        ? 'Gelap'
        : 'Ikuti sistem';

  return (
    <div className="space-y-5 animate-fade-slide">
      <h1 className="text-[18px] font-extrabold text-[var(--text)]">Akun</h1>

      {/* Profile Card */}
      <div className="flex items-center gap-3.5 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] p-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--primary-container)] text-[17px] font-extrabold text-[var(--on-primary-container)]">
          {initial}
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[15px] font-bold text-[var(--text)]">
            {user?.name || 'Agen'}
          </div>
          <div className="truncate text-[13px] text-[var(--text-muted)]">
            {user?.phone || '-'}
          </div>
        </div>
      </div>

      {/* Akun Section */}
      <div className="space-y-2">
        <div className="text-[12px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
          Akun
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <EntityTile
            icon={<Headphones className="h-5 w-5" />}
            tone="accent"
            title="Tiket Bantuan"
            subtitle="Laporkan kendala ke admin"
            onClick={onOpenTickets}
          />
          <EntityTile
            icon={<Bell className="h-5 w-5" />}
            tone="neutral"
            title="Notifikasi"
            subtitle="Info voucher, deposit, dan saldo"
            onClick={onOpenNotifications}
          />
        </div>
      </div>

      {/* Pengaturan Section */}
      <div className="space-y-2">
        <div className="text-[12px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
          Pengaturan
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <EntityTile
            icon={<Server className="h-5 w-5" />}
            tone="neutral"
            title="Server"
            subtitle={serverSubtitle}
            onClick={() => setServerOpen(true)}
          />
          <EntityTile
            icon={
              themeMode === 'dark' ? (
                <Moon className="h-5 w-5" />
              ) : themeMode === 'light' ? (
                <Sun className="h-5 w-5" />
              ) : (
                <Monitor className="h-5 w-5" />
              )
            }
            tone="neutral"
            title="Tema"
            subtitle={themeSubtitle}
            onClick={() => setThemeOpen(true)}
          />
        </div>
      </div>

      {/* Sesi Section */}
      <div className="space-y-2">
        <div className="text-[12px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
          Sesi
        </div>
        <EntityTile
          icon={<LogOut className="h-5 w-5" />}
          tone="danger"
          title="Keluar"
          subtitle="Akhiri sesi di perangkat ini"
          onClick={onRequestLogout}
        />
      </div>

      <p className="pt-2 text-center text-[12px] text-[var(--text-muted)]">
        Salfanet Agen · v2.0.23
      </p>

      <ServerSettingsModal
        open={serverOpen}
        onClose={() => setServerOpen(false)}
        onSaved={onServerSaved}
        showToast={showToast}
      />

      <Modal open={themeOpen} onClose={() => setThemeOpen(false)} title="Pilih Tema">
        <div className="space-y-1.5">
          {([
            ['system', 'Ikuti sistem', <Monitor key="sys" className="h-4 w-4" />],
            ['light', 'Terang', <Sun key="lgt" className="h-4 w-4" />],
            ['dark', 'Gelap', <Moon key="drk" className="h-4 w-4" />],
          ] as const).map(([val, label, icon]) => (
            <button
              key={val}
              type="button"
              onClick={() => {
                onChangeTheme(val);
                setThemeOpen(false);
              }}
              className={`flex w-full items-center justify-between rounded-[8px] border px-3.5 py-3 text-[13.5px] font-semibold transition cursor-pointer ${
                themeMode === val
                  ? 'border-[var(--primary)] bg-[var(--primary-container)] text-[var(--on-primary-container)]'
                  : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-muted)]'
              }`}
            >
              <span className="flex items-center gap-2.5">
                {icon}
                {label}
              </span>
              {themeMode === val && <span className="text-[12px] font-bold">Aktif</span>}
            </button>
          ))}
        </div>
      </Modal>
    </div>
  );
};
