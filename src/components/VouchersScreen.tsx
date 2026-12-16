import React, { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Filter,
  MessageCircle,
  Plus,
  Printer,
  Search,
  Share2,
  Ticket as TicketIcon,
} from 'lucide-react';
import { agentApi } from '../services/api';
import type { AgentProfile, Voucher } from '../types';
import {
  formatCurrency,
  formatDateTime,
  voucherLabel,
  voucherShareText,
  voucherTone,
} from '../utils/formatters';
import { EmptyState, Modal, StatusPill, toneClasses, UnderlineTabs } from './UI';
import { VoucherPrintModal } from './VoucherPrintModal';

const STATUS_TABS = [
  { value: 'ALL', label: 'Semua' },
  { value: 'WAITING', label: 'Menunggu' },
  { value: 'SOLD', label: 'Terjual' },
  { value: 'ACTIVE', label: 'Aktif' },
  { value: 'EXPIRED', label: 'Expired' },
];

const CODE_TYPES = [
  { value: 'alpha-upper', label: 'Huruf besar (ABCD)' },
  { value: 'alpha-lower', label: 'Huruf kecil (abcd)' },
  { value: 'alpha-mixed', label: 'Huruf campuran (AbCd)' },
  { value: 'numeric', label: 'Angka (1234)' },
  { value: 'alphanumeric-upper', label: 'Huruf besar + angka (AB12)' },
  { value: 'alphanumeric-lower', label: 'Huruf kecil + angka (ab12)' },
  { value: 'alphanumeric-mixed', label: 'Campuran + angka (Ab12)' },
];

export const VouchersScreen: React.FC<{
  initialStatus?: string;
  generateSignal?: number;
  agentId: string;
  onDataChanged: () => void;
  showToast: (msg: string) => void;
}> = ({ initialStatus = 'ALL', generateSignal = 0, agentId, onDataChanged, showToast }) => {
  const [status, setStatus] = useState(initialStatus);
  const [search, setSearch] = useState('');
  const [profileFilter, setProfileFilter] = useState('');
  const [items, setItems] = useState<Voucher[]>([]);
  const [profiles, setProfiles] = useState<AgentProfile[]>([]);
  const [balance, setBalance] = useState(0);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedVoucher, setSelectedVoucher] = useState<Voucher | null>(null);
  const [generateOpen, setGenerateOpen] = useState(false);
  const [printVouchers, setPrintVouchers] = useState<Voucher[] | null>(null);
  const [waMessage, setWaMessage] = useState<string | null>(null);
  const [generatedResult, setGeneratedResult] = useState<{
    vouchers: Voucher[];
    profileName: string;
    batchCode: string;
    cost: number;
    newBalance: number;
  } | null>(null);

  useEffect(() => {
    setStatus(initialStatus);
  }, [initialStatus]);

  useEffect(() => {
    if (generateSignal > 0) {
      setGenerateOpen(true);
    }
  }, [generateSignal]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await agentApi.getDashboard({
        limit: 100,
        status: status !== 'ALL' ? status : undefined,
        search: search.trim() || undefined,
        profileId: profileFilter || undefined,
      });
      setItems(res.vouchers ?? []);
      setProfiles(res.profiles ?? []);
      setBalance(res.agent?.balance ?? 0);
      setTotal(res.pagination?.total ?? res.vouchers?.length ?? 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat voucher.');
    } finally {
      setLoading(false);
    }
  }, [status, search, profileFilter]);

  useEffect(() => {
    const t = setTimeout(load, search ? 250 : 0);
    return () => clearTimeout(t);
  }, [load, search]);

  const copyText = async (txt: string, msg: string) => {
    try {
      await navigator.clipboard.writeText(txt);
      showToast(msg);
    } catch {
      showToast('Gagal menyalin ke clipboard.');
    }
  };

  const shareText = async (txt: string) => {
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Voucher WiFi', text: txt });
        return;
      } catch {
        // fallback to copy
      }
    }
    await copyText(txt, 'Detail voucher disalin untuk dibagikan');
  };

  return (
    <div className="space-y-4 animate-fade-slide">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-[18px] font-extrabold text-[var(--text)]">Voucher</h1>
        <button
          type="button"
          onClick={() => setGenerateOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#047857] px-3.5 py-2 text-[12.5px] font-bold text-white shadow-sm transition hover:bg-[#065F46] cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Buat Voucher
        </button>
      </div>

      {/* Search & Package Filter */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kode voucher"
            className="w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface)] py-2.5 pl-9 pr-3 text-[13.5px] text-[var(--text)] outline-none focus:border-[var(--primary)]"
          />
        </div>
        {profiles.length > 0 && (
          <div className="relative">
            <Filter className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <select
              value={profileFilter}
              onChange={(e) => setProfileFilter(e.target.value)}
              className="w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface)] py-2.5 pl-9 pr-3 text-[13.5px] text-[var(--text)] outline-none focus:border-[var(--primary)]"
            >
              <option value="">Semua paket</option>
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <UnderlineTabs options={STATUS_TABS} selected={status} onSelected={setStatus} />

      <div className="text-[12.5px] text-[var(--text-muted)] tabular-nums">
        {total} voucher · saldo {formatCurrency(balance)}
      </div>

      {error ? (
        <div className="rounded-[10px] border border-[#B91C1C]/30 bg-[#B91C1C]/10 p-4 text-center">
          <p className="text-[13px] font-semibold text-[#B91C1C] dark:text-[#F87171]">{error}</p>
          <button
            type="button"
            onClick={load}
            className="mt-2 text-[12.5px] font-bold text-[var(--primary)] hover:underline cursor-pointer"
          >
            Coba lagi
          </button>
        </div>
      ) : loading ? (
        <div className="space-y-2.5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-20 animate-pulse rounded-[10px] bg-[var(--surface-muted)]" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<TicketIcon className="h-6 w-6" />}
          title="Belum ada voucher"
          hint={
            search || status !== 'ALL' || profileFilter
              ? 'Coba ubah pencarian atau filter.'
              : 'Tekan Buat Voucher untuk membuat stok voucher.'
          }
          action={
            <button
              type="button"
              onClick={() => setGenerateOpen(true)}
              className="rounded-[8px] bg-[#047857] px-4 py-2 text-[12.5px] font-bold text-white cursor-pointer"
            >
              Buat Voucher
            </button>
          }
        />
      ) : (
        <div className="space-y-2">
          {items.map((v) => {
            const tone = voucherTone(v.status);
            const cls = toneClasses(tone);
            const shortBatch =
              v.batchCode && v.batchCode.length > 6
                ? v.batchCode.slice(-6)
                : v.batchCode;
            const created = formatDateTime(v.createdAt)?.split(',').shift();
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => setSelectedVoucher(v)}
                className="flex w-full overflow-hidden rounded-[10px] border border-[var(--border)] bg-[var(--surface)] text-left transition hover:border-[var(--border-strong)] cursor-pointer"
              >
                <div className={`w-1.5 shrink-0 ${cls.dot}`} />
                <div className="flex flex-1 items-start justify-between gap-3 p-3.5">
                  <div className="min-w-0">
                    <div className="font-mono text-[15px] font-extrabold tracking-wider text-[var(--text)] tabular-nums">
                      {v.code}
                    </div>
                    <div className="mt-0.5 truncate text-[13px] text-[var(--text)]">
                      {v.profileName}
                    </div>
                    <div className="mt-1 text-[12px] text-[var(--text-muted)]">
                      {[created, shortBatch ? `batch ${shortBatch}` : null]
                        .filter(Boolean)
                        .join(', ')}
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="text-[15px] font-extrabold text-[var(--text)] tabular-nums">
                      {formatCurrency(v.sellingPrice)}
                    </div>
                    <div className={`mt-1.5 inline-flex items-center gap-1.5 text-[12px] font-bold ${cls.text}`}>
                      <span className={`h-2 w-2 rounded-full ${cls.dot}`} />
                      {voucherLabel(v.status)}
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Voucher Detail Modal */}
      <Modal
        open={Boolean(selectedVoucher)}
        onClose={() => setSelectedVoucher(null)}
        title={selectedVoucher?.code ?? 'Detail Voucher'}
        subtitle={selectedVoucher?.profileName}
      >
        {selectedVoucher && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[20px] font-extrabold tracking-wider text-[var(--text)]">
                {selectedVoucher.code}
              </span>
              <StatusPill
                label={voucherLabel(selectedVoucher.status)}
                tone={voucherTone(selectedVoucher.status)}
              />
            </div>

            <div className="space-y-1.5 rounded-[10px] border border-[var(--border)] bg-[var(--surface-muted)] p-3.5 text-[13px]">
              <KV label="Paket" value={selectedVoucher.profileName} />
              {selectedVoucher.password && selectedVoucher.password !== selectedVoucher.code && (
                <KV label="Password" value={selectedVoucher.password} />
              )}
              <KV label="Masa aktif" value={selectedVoucher.validity} />
              <KV label="Kecepatan" value={selectedVoucher.speed} />
              <KV label="Kuota" value={selectedVoucher.usageQuota} />
              <KV label="Harga jual" value={formatCurrency(selectedVoucher.sellingPrice)} />
              <KV label="Komisi" value={formatCurrency(selectedVoucher.resellerFee)} />
              <KV label="Batch" value={selectedVoucher.batchCode} />
              <KV label="Router" value={selectedVoucher.routerName} />
              <KV label="Dibuat" value={formatDateTime(selectedVoucher.createdAt)} />
              <KV label="Pertama dipakai" value={formatDateTime(selectedVoucher.firstLoginAt)} />
              <KV label="Kedaluwarsa" value={formatDateTime(selectedVoucher.expiresAt)} />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  copyText(selectedVoucher.code, 'Kode disalin');
                  setSelectedVoucher(null);
                }}
                className="flex items-center justify-center gap-1.5 rounded-[8px] border border-[var(--border-strong)] py-2.5 text-[13px] font-bold text-[var(--text)] hover:bg-[var(--surface-muted)] cursor-pointer"
              >
                <Copy className="h-4 w-4" />
                Salin
              </button>
              <button
                type="button"
                onClick={() => shareText(voucherShareText([selectedVoucher]))}
                className="flex items-center justify-center gap-1.5 rounded-[8px] bg-[#047857] py-2.5 text-[13px] font-bold text-white hover:bg-[#065F46] cursor-pointer"
              >
                <Share2 className="h-4 w-4" />
                Bagikan
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                const target = selectedVoucher;
                setSelectedVoucher(null);
                setPrintVouchers([target]);
              }}
              className="flex w-full items-center justify-center gap-1.5 rounded-[8px] border border-[var(--border-strong)] py-2.5 text-[13px] font-bold text-[var(--text)] hover:bg-[var(--surface-muted)] cursor-pointer"
            >
              <Printer className="h-4 w-4" />
              Cetak voucher
            </button>

            <button
              type="button"
              onClick={() => {
                const msg = voucherShareText([selectedVoucher]);
                setSelectedVoucher(null);
                setWaMessage(msg);
              }}
              className="flex w-full items-center justify-center gap-1.5 rounded-[8px] border border-[var(--border-strong)] py-2.5 text-[13px] font-bold text-[var(--text)] hover:bg-[var(--surface-muted)] cursor-pointer"
            >
              <MessageCircle className="h-4 w-4" />
              Kirim ke WhatsApp pembeli
            </button>
          </div>
        )}
      </Modal>

      {/* Generate Vouchers Modal */}
      <GenerateVoucherModal
        open={generateOpen}
        profiles={profiles}
        balance={balance}
        agentId={agentId}
        onClose={() => setGenerateOpen(false)}
        onGenerated={(res) => {
          setGenerateOpen(false);
          setGeneratedResult(res);
          load();
          onDataChanged();
        }}
      />

      {/* Generated Result Modal */}
      <Modal
        open={Boolean(generatedResult)}
        onClose={() => setGeneratedResult(null)}
        title="Voucher Dibuat"
        subtitle={
          generatedResult
            ? `${generatedResult.vouchers.length} voucher berhasil dibuat`
            : undefined
        }
        maxWidthClass="max-w-xl"
      >
        {generatedResult && (
          <div className="space-y-4">
            <div className="space-y-1.5 rounded-[10px] border border-[var(--border)] bg-[var(--surface-muted)] p-3.5 text-[13px]">
              <KV label="Paket" value={generatedResult.profileName} />
              <KV label="Batch" value={generatedResult.batchCode} />
              <KV
                label="Saldo dipotong"
                value={formatCurrency(generatedResult.cost)}
                bold
              />
              <KV
                label="Saldo sekarang"
                value={formatCurrency(generatedResult.newBalance)}
                bold
              />
            </div>

            <button
              type="button"
              onClick={() => setPrintVouchers(generatedResult.vouchers)}
              className="flex w-full items-center justify-center gap-2 rounded-[8px] bg-[#047857] py-2.5 text-[13px] font-bold text-white hover:bg-[#065F46] cursor-pointer"
            >
              <Printer className="h-4 w-4" />
              Cetak voucher
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  const codes = generatedResult.vouchers
                    .map((v) =>
                      v.password && v.password !== v.code
                        ? `${v.code} / ${v.password}`
                        : v.code,
                    )
                    .join('\n');
                  copyText(codes, 'Daftar kode disalin');
                }}
                className="flex items-center justify-center gap-1.5 rounded-[8px] border border-[var(--border-strong)] py-2.5 text-[13px] font-bold text-[var(--text)] hover:bg-[var(--surface-muted)] cursor-pointer"
              >
                <Copy className="h-4 w-4" />
                Salin
              </button>
              <button
                type="button"
                onClick={() =>
                  shareText(
                    voucherShareText(
                      generatedResult.vouchers,
                      generatedResult.profileName,
                    ),
                  )
                }
                className="flex items-center justify-center gap-1.5 rounded-[8px] border border-[var(--border-strong)] py-2.5 text-[13px] font-bold text-[var(--text)] hover:bg-[var(--surface-muted)] cursor-pointer"
              >
                <Share2 className="h-4 w-4" />
                Bagikan
              </button>
            </div>

            <button
              type="button"
              onClick={() =>
                setWaMessage(
                  voucherShareText(
                    generatedResult.vouchers,
                    generatedResult.profileName,
                  ),
                )
              }
              className="flex w-full items-center justify-center gap-1.5 rounded-[8px] border border-[var(--border-strong)] py-2.5 text-[13px] font-bold text-[var(--text)] hover:bg-[var(--surface-muted)] cursor-pointer"
            >
              <MessageCircle className="h-4 w-4" />
              Kirim ke WhatsApp pembeli
            </button>

            <div className="max-h-52 space-y-1.5 overflow-y-auto">
              {generatedResult.vouchers.map((v) => (
                <div
                  key={v.id}
                  className="flex items-center justify-between rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-3 py-2"
                >
                  <div>
                    <div className="font-mono text-[14px] font-extrabold tracking-wider text-[var(--text)]">
                      {v.code}
                    </div>
                    {v.password && v.password !== v.code && (
                      <div className="text-[12px] text-[var(--text-muted)]">
                        Password: {v.password}
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setPrintVouchers([v])}
                    className="rounded-[6px] p-1.5 text-[var(--text-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)] cursor-pointer"
                    title="Cetak"
                  >
                    <Printer className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>

      {/* Print Modal */}
      <VoucherPrintModal
        open={Boolean(printVouchers)}
        vouchers={printVouchers ?? []}
        onClose={() => setPrintVouchers(null)}
        showToast={showToast}
      />

      {/* WhatsApp Buyer Modal */}
      <WhatsAppModal
        message={waMessage}
        onClose={() => setWaMessage(null)}
        onSent={(link) => {
          copyText(waMessage ?? '', 'Pesan disalin. Link WhatsApp siap dibuka.');
          setWaMessage(null);
          showToast(`Siap kirim ke ${link.replace('https://wa.me/', '').split('?')[0]}`);
        }}
      />
    </div>
  );
};

const KV: React.FC<{ label: string; value?: string | null; bold?: boolean }> = ({
  label,
  value,
  bold,
}) => {
  if (!value) return null;
  return (
    <div className="flex items-start gap-2 py-0.5">
      <span className="w-28 shrink-0 text-[var(--text-muted)]">{label}</span>
      <span className={`flex-1 text-[var(--text)] ${bold ? 'font-extrabold' : 'font-semibold'}`}>
        {value}
      </span>
    </div>
  );
};

const GenerateVoucherModal: React.FC<{
  open: boolean;
  profiles: AgentProfile[];
  balance: number;
  agentId: string;
  onClose: () => void;
  onGenerated: (res: {
    vouchers: Voucher[];
    profileName: string;
    batchCode: string;
    cost: number;
    newBalance: number;
  }) => void;
}> = ({ open, profiles, balance, agentId, onClose, onGenerated }) => {
  const [profileId, setProfileId] = useState('');
  const [voucherType, setVoucherType] = useState<'same' | 'different'>('same');
  const [qty, setQty] = useState('1');
  const [len, setLen] = useState('6');
  const [codeType, setCodeType] = useState('alphanumeric-upper');
  const [prefix, setPrefix] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open && profiles.length > 0 && !profileId) {
      setProfileId(profiles[0].id);
    }
  }, [open, profiles, profileId]);

  const selectedProfile = profiles.find((p) => p.id === profileId);
  const qtyNum = parseInt(qty, 10) || 0;
  const totalCost = selectedProfile && qtyNum > 0 ? selectedProfile.sellingPrice * qtyNum : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const lengthNum = parseInt(len, 10) || 0;
    if (!profileId) return setError('Pilih paket voucher.');
    if (qtyNum < 1 || qtyNum > 500) return setError('Jumlah voucher 1 sampai 500.');
    if (lengthNum < 4 || lengthNum > 32) return setError('Panjang kode 4 sampai 32 karakter.');

    setBusy(true);
    try {
      const res = await agentApi.generateVouchers({
        agentId,
        profileId,
        quantity: qtyNum,
        codeLength: lengthNum,
        codeType,
        voucherType,
        prefix: prefix.trim(),
      });
      onGenerated({
        vouchers: res.vouchers,
        profileName: selectedProfile?.name ?? '',
        batchCode: res.batchCode,
        cost: res.cost,
        newBalance: res.newBalance,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat voucher.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Buat Voucher"
      subtitle={`Saldo ${formatCurrency(balance)} — dipotong sesuai paket dan jumlah.`}
    >
      <form onSubmit={handleSubmit} className="space-y-3.5">
        {profiles.length === 0 ? (
          <p className="text-[13px] font-semibold text-[#B91C1C]">
            Belum ada paket voucher yang dibuka untuk agen. Hubungi admin.
          </p>
        ) : (
          <div>
            <label className="mb-1 block text-[12.5px] font-semibold text-[var(--text)]">
              Paket
            </label>
            <select
              value={profileId}
              onChange={(e) => setProfileId(e.target.value)}
              className="w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2.5 text-[13.5px] text-[var(--text)] outline-none focus:border-[var(--primary)]"
            >
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} · {formatCurrency(p.sellingPrice)}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label className="mb-1 block text-[12.5px] font-semibold text-[var(--text)]">
            Tipe voucher
          </label>
          <select
            value={voucherType}
            onChange={(e) => setVoucherType(e.target.value as 'same' | 'different')}
            className="w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2.5 text-[13.5px] text-[var(--text)] outline-none focus:border-[var(--primary)]"
          >
            <option value="same">Username = Password</option>
            <option value="different">Username ≠ Password</option>
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-[12.5px] font-semibold text-[var(--text)]">
              Jumlah
            </label>
            <input
              type="number"
              min={1}
              max={500}
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              className="w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2.5 text-[13.5px] text-[var(--text)] outline-none focus:border-[var(--primary)]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[12.5px] font-semibold text-[var(--text)]">
              Panjang kode
            </label>
            <input
              type="number"
              min={4}
              max={32}
              value={len}
              onChange={(e) => setLen(e.target.value)}
              className="w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2.5 text-[13.5px] text-[var(--text)] outline-none focus:border-[var(--primary)]"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-[12.5px] font-semibold text-[var(--text)]">
            Jenis kode
          </label>
          <select
            value={codeType}
            onChange={(e) => setCodeType(e.target.value)}
            className="w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2.5 text-[13.5px] text-[var(--text)] outline-none focus:border-[var(--primary)]"
          >
            {CODE_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-[12.5px] font-semibold text-[var(--text)]">
            Awalan kode (opsional)
          </label>
          <input
            type="text"
            maxLength={10}
            value={prefix}
            onChange={(e) => setPrefix(e.target.value)}
            placeholder="Mis. SLF"
            className="w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2.5 text-[13.5px] text-[var(--text)] outline-none focus:border-[var(--primary)]"
          />
          <p className="mt-1 text-[11.5px] text-[var(--text-muted)]">
            Panjang kode sudah termasuk awalan.
          </p>
        </div>

        {totalCost > 0 && (
          <div>
            <div className="flex items-center justify-between rounded-[8px] bg-[var(--surface-muted)] px-3.5 py-2.5">
              <span className="text-[13px] text-[var(--text-muted)]">Total biaya</span>
              <span
                className={`text-[15px] font-extrabold tabular-nums ${
                  totalCost > balance
                    ? 'text-[#B91C1C] dark:text-[#F87171]'
                    : 'text-[var(--text)]'
                }`}
              >
                {formatCurrency(totalCost)}
              </span>
            </div>
            {totalCost > balance && (
              <p className="mt-1 text-[12px] text-[#B91C1C] dark:text-[#F87171]">
                Saldo tidak cukup. Isi saldo dulu.
              </p>
            )}
          </div>
        )}

        {error && (
          <p className="text-[12.5px] font-semibold text-[#B91C1C] dark:text-[#F87171]">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={busy || profiles.length === 0}
          className="w-full rounded-[8px] bg-[#047857] py-3 text-[13.5px] font-bold text-white transition hover:bg-[#065F46] disabled:opacity-60 cursor-pointer"
        >
          {busy ? 'Membuat voucher...' : 'Buat Voucher'}
        </button>
      </form>
    </Modal>
  );
};

const WhatsAppModal: React.FC<{
  message: string | null;
  onClose: () => void;
  onSent: (url: string) => void;
}> = ({ message, onClose, onSent }) => {
  const [phone, setPhone] = useState('');
  if (!message) return null;

  const buildUrl = () => {
    let n = phone.replace(/[^0-9]/g, '');
    if (n.startsWith('0')) n = `62${n.slice(1)}`;
    return `https://wa.me/${n}?text=${encodeURIComponent(message)}`;
  };

  const valid = phone.replace(/[^0-9]/g, '').length >= 8;

  return (
    <Modal open={Boolean(message)} onClose={onClose} title="Kirim ke WhatsApp">
      <div className="space-y-4">
        <div>
          <label className="mb-1.5 block text-[12.5px] font-semibold text-[var(--text)]">
            Nomor WhatsApp pembeli
          </label>
          <input
            type="tel"
            autoFocus
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="08xxxxxxxxxx"
            className="w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2.5 text-[14px] text-[var(--text)] outline-none focus:border-[var(--primary)]"
          />
        </div>
        <div className="rounded-[8px] border border-[var(--border)] bg-[var(--surface-muted)] p-3 text-[12px] whitespace-pre-wrap text-[var(--text-muted)] max-h-40 overflow-y-auto">
          {message}
        </div>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-[8px] border border-[var(--border-strong)] px-4 py-2 text-[13px] font-semibold text-[var(--text)] cursor-pointer"
          >
            Batal
          </button>
          {valid ? (
            <a
              href={buildUrl()}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onSent(buildUrl())}
              className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#047857] px-4 py-2 text-[13px] font-bold text-white hover:bg-[#065F46]"
            >
              <Check className="h-4 w-4" />
              Kirim
            </a>
          ) : (
            <button
              type="button"
              disabled
              className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#047857]/50 px-4 py-2 text-[13px] font-bold text-white cursor-not-allowed"
            >
              Kirim
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
};
