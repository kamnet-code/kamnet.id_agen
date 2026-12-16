import React, { useEffect, useState } from 'react';
import { ChevronRight, ReceiptText, RefreshCw, Search, Wifi, WifiOff } from 'lucide-react';
import { agentApi } from '../services/api';
import type { ActiveSession } from '../types';
import { EmptyState, EntityTile, StatusPill } from './UI';

export const TransactionsScreen: React.FC<{
  onOpenSoldVouchers: () => void;
}> = ({ onOpenSoldVouchers }) => {
  const [view, setView] = useState<'menu' | 'sessions'>('menu');
  const [sessions, setSessions] = useState<ActiveSession[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadSessions = async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await agentApi.getSessions();
      setSessions(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat sesi aktif.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (view === 'sessions') {
      loadSessions();
    }
  }, [view]);

  if (view === 'sessions') {
    const q = query.trim().toLowerCase();
    const shown = q
      ? sessions.filter((s) =>
          `${s.username} ${s.framedIpAddress} ${s.callingStationId} ${s.profileName}`
            .toLowerCase()
            .includes(q),
        )
      : sessions;

    return (
      <div className="space-y-4 animate-fade-slide">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setView('menu')}
              className="rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-[12.5px] font-bold text-[var(--text)] hover:bg-[var(--surface-muted)] cursor-pointer"
            >
              ← Kembali
            </button>
            <h1 className="text-[18px] font-extrabold text-[var(--text)]">Sesi Aktif</h1>
          </div>
          <button
            type="button"
            onClick={loadSessions}
            className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-[12px] font-semibold text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Segarkan
          </button>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari kode, IP, atau MAC"
            className="w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface)] py-2.5 pl-9 pr-3 text-[13.5px] text-[var(--text)] outline-none focus:border-[var(--primary)]"
          />
        </div>

        {error ? (
          <div className="rounded-[10px] border border-[#B91C1C]/30 bg-[#B91C1C]/10 p-4 text-center text-[13px] font-semibold text-[#B91C1C] dark:text-[#F87171]">
            {error}
          </div>
        ) : loading && sessions.length === 0 ? (
          <div className="space-y-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-20 animate-pulse rounded-[10px] bg-[var(--surface-muted)]" />
            ))}
          </div>
        ) : shown.length === 0 ? (
          <EmptyState
            icon={<WifiOff className="h-6 w-6" />}
            title="Tidak ada sesi aktif"
            hint="Voucher Anda yang sedang dipakai akan tampil di sini."
          />
        ) : (
          <div className="space-y-2">
            <p className="text-[12.5px] text-[var(--text-muted)]">{shown.length} sesi online</p>
            {shown.map((s) => (
              <EntityTile
                key={s.id}
                icon={<Wifi className="h-5 w-5" />}
                tone="success"
                title={s.username}
                subtitle={[s.profileName, s.framedIpAddress, s.callingStationId]
                  .filter(Boolean)
                  .join(' · ')}
                meta={[
                  s.durationFormatted ? `Online ${s.durationFormatted}` : null,
                  s.downloadFormatted ? `↓ ${s.downloadFormatted}` : null,
                  s.uploadFormatted ? `↑ ${s.uploadFormatted}` : null,
                ]
                  .filter(Boolean)
                  .join('  ')}
                trailing={<StatusPill label="Online" tone="success" />}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-fade-slide">
      <h1 className="text-[18px] font-extrabold text-[var(--text)]">Transaksi</h1>
      <div className="overflow-hidden rounded-[10px] border border-[var(--border)] bg-[var(--surface)] divide-y divide-[var(--border)]">
        <button
          type="button"
          onClick={onOpenSoldVouchers}
          className="flex w-full items-center gap-3.5 p-4 text-left transition hover:bg-[var(--surface-muted)] cursor-pointer"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-[8px] bg-[#047857]/10 text-[#047857] dark:bg-[#34D399]/15 dark:text-[#34D399]">
            <ReceiptText className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[14px] font-bold text-[var(--text)]">Riwayat Penjualan</div>
            <div className="text-[12.5px] text-[var(--text-muted)]">
              Lihat voucher terjual dan statusnya
            </div>
          </div>
          <ChevronRight className="h-4 w-4 text-[var(--text-muted)]" />
        </button>

        <button
          type="button"
          onClick={() => setView('sessions')}
          className="flex w-full items-center gap-3.5 p-4 text-left transition hover:bg-[var(--surface-muted)] cursor-pointer"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-[8px] bg-[#047857]/10 text-[#047857] dark:bg-[#34D399]/15 dark:text-[#34D399]">
            <Wifi className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[14px] font-bold text-[var(--text)]">Sesi Aktif</div>
            <div className="text-[12.5px] text-[var(--text-muted)]">
              Lihat voucher yang sedang dipakai
            </div>
          </div>
          <ChevronRight className="h-4 w-4 text-[var(--text-muted)]" />
        </button>
      </div>
    </div>
  );
};
