import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  ChevronRight,
  PlusCircle,
  Printer,
  ReceiptText,
  RefreshCw,
  Ticket as TicketIcon,
  Wallet,
} from 'lucide-react';
import { agentApi } from '../services/api';
import type { DashboardPayload, PromoBanner } from '../types';
import { formatCurrency, formatDateTime } from '../utils/formatters';
import { EntityTile, SectionHeader, StatusPill, UnderlineTabs } from './UI';

export const DashboardScreen: React.FC<{
  data: DashboardPayload | null;
  loading: boolean;
  onRefresh: () => void;
  onOpenTab: (tab: 'home' | 'vouchers' | 'transactions' | 'balance' | 'more', opts?: { generate?: boolean }) => void;
  onOpenTopUp: () => void;
  onOpenVoucherListSold: () => void;
}> = ({ data, loading, onRefresh, onOpenTab, onOpenTopUp, onOpenVoucherListSold }) => {
  const [period, setPeriod] = useState<'today' | 'month' | 'all'>('today');
  const [banners, setBanners] = useState<PromoBanner[]>([]);
  const [bannerIdx, setBannerIdx] = useState(0);

  useEffect(() => {
    agentApi.getPromoBanners().then(setBanners);
  }, []);

  useEffect(() => {
    if (banners.length <= 1) return;
    const t = setInterval(() => {
      setBannerIdx((i) => (i + 1) % banners.length);
    }, 5000);
    return () => clearInterval(t);
  }, [banners.length]);

  if (loading && !data) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-6 w-40 rounded bg-[var(--surface-muted)]" />
        <div className="h-44 rounded-[16px] bg-[var(--surface-muted)]" />
        <div className="h-24 rounded-[10px] bg-[var(--surface-muted)]" />
      </div>
    );
  }

  const agent = data?.agent;
  const stats = data?.stats;
  const balance = agent?.balance ?? 0;
  const minBalance = agent?.minBalance ?? 0;
  const lowBalance = minBalance > 0 && balance < minBalance;
  const periodData =
    period === 'today'
      ? stats?.today
      : period === 'month'
        ? stats?.currentMonth
        : stats?.allTime;

  const recentVouchers = (data?.vouchers ?? []).slice(0, 3);
  const recentDeposits = (data?.deposits ?? []).slice(0, 3);

  return (
    <div className="space-y-5 animate-fade-slide">
      <div className="flex items-center justify-between gap-3">
        <h1 className="truncate text-[17px] font-bold text-[var(--text)]">
          Halo, {agent?.name || 'Agen'}
        </h1>
        <button
          type="button"
          onClick={onRefresh}
          title="Muat ulang"
          className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-[12px] font-semibold text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Muat ulang
        </button>
      </div>

      {/* Promo Carousel */}
      {banners.length > 0 && (
        <div>
          <div
            className="relative overflow-hidden rounded-[14px] p-5 text-white shadow-sm transition-all"
            style={{
              background:
                banners[bannerIdx]?.gradient ||
                'linear-gradient(135deg, #064E3B 0%, #047857 100%)',
            }}
          >
            <div className="max-w-lg">
              <span className="inline-block rounded-full bg-white/15 px-2.5 py-0.5 text-[10.5px] font-bold uppercase tracking-wider text-emerald-100">
                Promo Agen
              </span>
              <h3 className="mt-2 text-[16px] font-extrabold leading-snug">
                {banners[bannerIdx]?.title}
              </h3>
              {banners[bannerIdx]?.subtitle && (
                <p className="mt-1 text-[12.5px] text-white/85">
                  {banners[bannerIdx]?.subtitle}
                </p>
              )}
            </div>
          </div>
          {banners.length > 1 && (
            <div className="mt-2 flex justify-center gap-1.5">
              {banners.map((b, idx) => (
                <button
                  key={b.id}
                  type="button"
                  aria-label={`Banner ${idx + 1}`}
                  onClick={() => setBannerIdx(idx)}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    idx === bannerIdx ? 'w-5 bg-[var(--primary)]' : 'w-1.5 bg-[var(--border-strong)]'
                  }`}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Hero Balance Card */}
      <div className="rounded-[16px] bg-gradient-to-br from-[#064E3B] via-[#047857] to-[#059669] p-5 text-white shadow-sm">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="text-[12.5px] font-medium text-white/85">Saldo Agen</div>
            <div className="mt-1 text-[26px] font-extrabold tracking-tight text-[#F2B01E] tabular-nums">
              {formatCurrency(balance)}
            </div>
            {lowBalance && (
              <div className="mt-1.5 inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#FDE68A]">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                <span>Saldo di bawah minimum {formatCurrency(minBalance)}</span>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={onOpenTopUp}
            className="shrink-0 rounded-[8px] bg-white px-4 py-2.5 text-[12.5px] font-bold text-[#064E3B] shadow-sm transition hover:bg-emerald-50 cursor-pointer"
          >
            Top Up
          </button>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-3 border-t border-white/15 pt-3.5">
          <div>
            <div className="text-[16px] font-bold tabular-nums">{stats?.waiting ?? 0}</div>
            <div className="text-[12px] text-white/85">Stok</div>
          </div>
          <div>
            <div className="text-[16px] font-bold tabular-nums">{stats?.generated ?? 0}</div>
            <div className="text-[12px] text-white/85">Dibuat</div>
          </div>
          <div>
            <div className="text-[16px] font-bold tabular-nums">{stats?.used ?? 0}</div>
            <div className="text-[12px] text-white/85">Terpakai</div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div>
        <SectionHeader title="Aksi Cepat" />
        <div className="grid grid-cols-4 gap-2 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] p-2">
          <QuickAction
            icon={<PlusCircle className="h-5 w-5" />}
            label="Buat Voucher"
            colorClass="bg-[#047857]/10 text-[#047857] dark:bg-[#34D399]/15 dark:text-[#34D399]"
            onClick={() => onOpenTab('vouchers', { generate: true })}
          />
          <QuickAction
            icon={<ReceiptText className="h-5 w-5" />}
            label="Riwayat Penjualan"
            colorClass="bg-[#7E22CE]/10 text-[#7E22CE] dark:bg-[#C084FC]/15 dark:text-[#C084FC]"
            onClick={onOpenVoucherListSold}
          />
          <QuickAction
            icon={<Wallet className="h-5 w-5" />}
            label="Deposit"
            colorClass="bg-[#047857]/10 text-[#047857] dark:bg-[#34D399]/15 dark:text-[#34D399]"
            onClick={onOpenTopUp}
          />
          <QuickAction
            icon={<Printer className="h-5 w-5" />}
            label="Cetak Voucher"
            colorClass="bg-[#AB4F09]/10 text-[#AB4F09] dark:bg-[#FBBF24]/15 dark:text-[#FBBF24]"
            onClick={() => onOpenTab('vouchers')}
          />
        </div>
      </div>

      {/* Sales Statistics */}
      <div>
        <SectionHeader title="Statistik Penjualan" />
        <UnderlineTabs
          options={[
            { value: 'today', label: 'Hari ini' },
            { value: 'month', label: 'Bulan ini' },
            { value: 'all', label: 'Semua' },
          ]}
          selected={period}
          onSelected={(v) => setPeriod(v as 'today' | 'month' | 'all')}
        />
        <div className="mt-3 grid grid-cols-2 gap-2.5">
          <div className="rounded-[10px] border border-[var(--border)] bg-[var(--surface)] p-3.5">
            <div className="flex items-center gap-2 text-[#047253] dark:text-[#34D399]">
              <TicketIcon className="h-4 w-4" />
              <span className="text-[12px] font-semibold text-[var(--text-muted)]">
                Voucher terjual
              </span>
            </div>
            <div className="mt-1.5 text-[20px] font-extrabold text-[var(--text)] tabular-nums">
              {periodData?.count ?? 0}
            </div>
          </div>
          <div className="rounded-[10px] border border-[var(--border)] bg-[var(--surface)] p-3.5">
            <div className="flex items-center gap-2 text-[#047857] dark:text-[#34D399]">
              <Banknote className="h-4 w-4" />
              <span className="text-[12px] font-semibold text-[var(--text-muted)]">
                Penjualan
              </span>
            </div>
            <div className="mt-1.5 text-[20px] font-extrabold text-[var(--text)] tabular-nums">
              {formatCurrency(periodData?.income ?? 0)}
            </div>
          </div>
        </div>
        <div className="mt-2 flex items-center justify-between border-b border-[var(--border)] py-3">
          <span className="text-[13.5px] text-[var(--text-muted)]">Komisi</span>
          <span className="text-[16px] font-extrabold text-[#047857] dark:text-[#34D399] tabular-nums">
            {formatCurrency(periodData?.total ?? 0)}
          </span>
        </div>
      </div>

      {/* Recent Vouchers */}
      {recentVouchers.length > 0 && (
        <div>
          <SectionHeader
            title="Voucher Terbaru"
            action="Lihat Semua"
            onAction={() => onOpenTab('vouchers')}
          />
          <div className="space-y-2">
            {recentVouchers.map((v) => (
              <EntityTile
                key={v.id}
                icon={<TicketIcon className="h-5 w-5" />}
                tone="primary"
                title={v.code}
                subtitle={v.profileName}
                trailing={<StatusPill status={v.status} />}
                onClick={() => onOpenTab('vouchers')}
              />
            ))}
          </div>
        </div>
      )}

      {/* Recent Deposits */}
      <div>
        <SectionHeader
          title="Deposit terakhir"
          action="Lihat Semua"
          onAction={() => onOpenTab('balance')}
        />
        {recentDeposits.length === 0 ? (
          <div className="rounded-[10px] border border-[var(--border)] bg-[var(--surface)] p-5 text-center text-[13px] text-[var(--text-muted)]">
            Belum ada deposit.
          </div>
        ) : (
          <div className="space-y-2">
            {recentDeposits.map((d) => (
              <EntityTile
                key={d.id}
                icon={<Wallet className="h-5 w-5" />}
                tone="primary"
                title={formatCurrency(d.amount)}
                subtitle={formatDateTime(d.createdAt)}
                trailing={
                  <div className="flex items-center gap-1.5">
                    <StatusPill status={d.status} />
                    <ChevronRight className="h-4 w-4 text-[var(--text-muted)]" />
                  </div>
                }
                onClick={() => onOpenTab('balance')}
              />
            ))}
          </div>
        )}
      </div>

      <p className="pb-2 text-center text-[12px] text-[var(--text-muted)]">
        Saldo bertambah otomatis setelah pembayaran lunas atau disetujui admin.
      </p>
    </div>
  );
};

const QuickAction: React.FC<{
  icon: React.ReactNode;
  label: string;
  colorClass: string;
  onClick: () => void;
}> = ({ icon, label, colorClass, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="flex flex-col items-center gap-1.5 rounded-[8px] px-1 py-2.5 text-center transition hover:bg-[var(--surface-muted)] cursor-pointer"
  >
    <div className={`flex h-10 w-10 items-center justify-center rounded-[10px] ${colorClass}`}>
      {icon}
    </div>
    <span className="text-[11.5px] font-semibold leading-tight text-[var(--text)]">{label}</span>
  </button>
);
