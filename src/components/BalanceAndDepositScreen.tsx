import React, { useEffect, useState } from 'react';
import { CreditCard, Upload, Wallet } from 'lucide-react';
import { agentApi } from '../services/api';
import type { BankAccount, DashboardPayload, PaymentGateway, PaymentMethod } from '../types';
import { formatCurrency, formatDateTime } from '../utils/formatters';
import { EntityTile, Modal, SectionHeader, StatusPill } from './UI';

export const BalanceScreen: React.FC<{
  data: DashboardPayload | null;
  loading: boolean;
  onRefresh: () => void;
  openTopUpSignal?: number;
  showToast: (msg: string) => void;
}> = ({ data, loading, onRefresh, openTopUpSignal = 0, showToast }) => {
  const [depositOpen, setDepositOpen] = useState(false);

  useEffect(() => {
    if (openTopUpSignal > 0) {
      setDepositOpen(true);
    }
  }, [openTopUpSignal]);

  const agent = data?.agent;
  const balance = agent?.balance ?? 0;
  const minBalance = agent?.minBalance ?? 0;
  const low = minBalance > 0 && balance < minBalance;
  const deposits = data?.deposits ?? [];

  return (
    <div className="space-y-5 animate-fade-slide">
      <h1 className="text-[18px] font-extrabold text-[var(--text)]">Saldo</h1>

      <div className="rounded-[16px] bg-gradient-to-br from-[#064E3B] via-[#047857] to-[#059669] p-5 text-white shadow-sm">
        <div className="text-[12.5px] text-white/80">Saldo saat ini</div>
        <div className="mt-1 text-[26px] font-extrabold tracking-tight text-[#F2B01E] tabular-nums">
          {formatCurrency(balance)}
        </div>
        {minBalance > 0 && (
          <div
            className={`mt-2 text-[12.5px] ${
              low ? 'font-bold text-[#FFB4A8]' : 'font-medium text-white/80'
            }`}
          >
            {low
              ? `Di bawah saldo minimum ${formatCurrency(minBalance)}`
              : `Saldo minimum ${formatCurrency(minBalance)}`}
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={() => setDepositOpen(true)}
        className="flex w-full items-center justify-center gap-2 rounded-[8px] bg-[#047857] py-3.5 text-[13.5px] font-bold text-white shadow-sm transition hover:bg-[#065F46] cursor-pointer"
      >
        <CreditCard className="h-4 w-4" />
        Isi saldo
      </button>

      <div>
        <SectionHeader title="Riwayat deposit" />
        {loading && !data ? (
          <div className="space-y-2">
            {[1, 2].map((i) => (
              <div key={i} className="h-16 animate-pulse rounded-[10px] bg-[var(--surface-muted)]" />
            ))}
          </div>
        ) : deposits.length === 0 ? (
          <div className="rounded-[10px] border border-[var(--border)] bg-[var(--surface)] p-6 text-center text-[13px] text-[var(--text-muted)]">
            Belum ada deposit.
          </div>
        ) : (
          <div className="space-y-2">
            {deposits.map((d) => (
              <EntityTile
                key={d.id}
                icon={<Wallet className="h-5 w-5" />}
                tone="primary"
                title={formatCurrency(d.amount)}
                subtitle={formatDateTime(d.createdAt)}
                meta={d.paymentMethod ? `${d.paymentMethod}${d.gateway ? ` · ${d.gateway.toUpperCase()}` : ''}` : undefined}
                trailing={<StatusPill status={d.status} />}
              />
            ))}
          </div>
        )}
      </div>

      <DepositModal
        open={depositOpen}
        agentId={agent?.id ?? ''}
        gateways={data?.paymentGateways ?? []}
        onClose={() => setDepositOpen(false)}
        onSuccess={(msg) => {
          setDepositOpen(false);
          showToast(msg);
          onRefresh();
        }}
      />
    </div>
  );
};

const QUICK_AMOUNTS = [50000, 100000, 200000, 500000];

export const DepositModal: React.FC<{
  open: boolean;
  agentId: string;
  gateways: PaymentGateway[];
  onClose: () => void;
  onSuccess: (msg: string) => void;
}> = ({ open, agentId, gateways, onClose, onSuccess }) => {
  const [mode, setMode] = useState<'gateway' | 'manual'>('gateway');
  const [amount, setAmount] = useState('100000');
  const [gateway, setGateway] = useState('');
  const [methods, setMethods] = useState<PaymentMethod[]>([]);
  const [method, setMethod] = useState('');
  const [loadingMethods, setLoadingMethods] = useState(false);

  const [banks, setBanks] = useState<BankAccount[]>([]);
  const [bankIdx, setBankIdx] = useState(0);
  const [senderName, setSenderName] = useState('');
  const [senderNumber, setSenderNumber] = useState('');
  const [note, setNote] = useState('');
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [proofPreview, setProofPreview] = useState<string | null>(null);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const value = parseInt(amount.replace(/[^0-9]/g, ''), 10) || 0;

  useEffect(() => {
    if (!open) return;
    if (gateways.length > 0 && !gateway) {
      setGateway(gateways[0].provider);
    }
    agentApi.getCompanyBanks().then(setBanks).catch(() => {});
  }, [open, gateways, gateway]);

  useEffect(() => {
    if (!open || mode !== 'gateway' || !gateway || value < 10000) {
      setMethods([]);
      setMethod('');
      return;
    }
    setLoadingMethods(true);
    agentApi
      .getPaymentMethods(gateway, value)
      .then((list) => {
        setMethods(list);
        setMethod(list[0]?.code ?? '');
      })
      .catch(() => {
        setMethods([]);
      })
      .finally(() => setLoadingMethods(false));
  }, [open, mode, gateway, value]);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 5 * 1024 * 1024) {
      setError('Ukuran bukti transfer maksimal 5 MB.');
      return;
    }
    setProofFile(f);
    setProofPreview(URL.createObjectURL(f));
    setError(null);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (value < 10000) return setError('Minimal deposit Rp 10.000.');

    setBusy(true);
    try {
      if (mode === 'gateway') {
        if (!gateway) return setError('Pilih metode pembayaran.');
        const res = await agentApi.createGatewayDeposit({
          agentId,
          amount: value,
          gateway,
          paymentMethod: method || undefined,
        });
        onSuccess(
          res.newBalance != null
            ? `Pembayaran berhasil. Saldo sekarang ${formatCurrency(res.newBalance)}.`
            : 'Permintaan pembayaran dibuat.',
        );
      } else {
        const bank = banks[bankIdx];
        if (!bank) return setError('Rekening admin belum tersedia.');
        if (!senderName.trim()) return setError('Isi nama pemilik rekening pengirim.');
        if (!proofFile) return setError('Unggah bukti transfer.');
        await agentApi.createManualDeposit({
          amount: value,
          targetBankName: bank.bankName,
          targetBankAccountNumber: bank.accountNumber,
          targetBankAccountName: bank.accountName,
          senderAccountName: senderName.trim(),
          senderAccountNumber: senderNumber.trim() || undefined,
          note: note.trim() || undefined,
          proofFile,
        });
        onSuccess('Permintaan dikirim. Saldo bertambah setelah admin menyetujui.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memproses deposit.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Isi Saldo">
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-2 gap-2">
          {([
            ['gateway', 'Bayar online'],
            ['manual', 'Transfer manual'],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setMode(key);
                setError(null);
              }}
              className={`rounded-[8px] border py-2.5 text-[12.5px] font-bold transition cursor-pointer ${
                mode === key
                  ? 'border-[var(--primary)] bg-[var(--primary-container)] text-[var(--on-primary-container)]'
                  : 'border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div>
          <label className="mb-1 block text-[12.5px] font-semibold text-[var(--text)]">
            Jumlah deposit
          </label>
          <div className="relative">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[13.5px] font-semibold text-[var(--text-muted)]">
              Rp
            </span>
            <input
              type="number"
              min={10000}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Minimal 10.000"
              className="w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface)] py-2.5 pl-10 pr-3 text-[14px] font-bold text-[var(--text)] outline-none focus:border-[var(--primary)]"
            />
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {QUICK_AMOUNTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => setAmount(String(q))}
                className="rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-1 text-[12px] font-semibold text-[var(--text)] hover:bg-[var(--surface-muted)] cursor-pointer"
              >
                {formatCurrency(q)}
              </button>
            ))}
          </div>
        </div>

        {mode === 'gateway' ? (
          <>
            <div>
              <label className="mb-1 block text-[12.5px] font-semibold text-[var(--text)]">
                Metode pembayaran
              </label>
              {gateways.length === 0 ? (
                <p className="text-[12.5px] text-[#B91C1C]">
                  Belum ada payment gateway aktif. Gunakan transfer manual.
                </p>
              ) : (
                <select
                  value={gateway}
                  onChange={(e) => setGateway(e.target.value)}
                  className="w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2.5 text-[13.5px] text-[var(--text)] outline-none focus:border-[var(--primary)]"
                >
                  {gateways.map((g) => (
                    <option key={g.provider} value={g.provider}>
                      {g.name || g.provider}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {loadingMethods && (
              <div className="h-2 w-full animate-pulse rounded bg-[var(--primary-container)]" />
            )}

            {methods.length > 0 && (
              <div>
                <label className="mb-1 block text-[12.5px] font-semibold text-[var(--text)]">
                  Pilih channel
                </label>
                <select
                  value={method}
                  onChange={(e) => setMethod(e.target.value)}
                  className="w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2.5 text-[13.5px] text-[var(--text)] outline-none focus:border-[var(--primary)]"
                >
                  {methods.map((m) => (
                    <option key={m.code} value={m.code}>
                      {m.name}
                      {m.totalFee > 0 ? ` · biaya ${formatCurrency(m.totalFee)}` : ''}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </>
        ) : (
          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-[12.5px] font-semibold text-[var(--text)]">
                Transfer ke rekening admin
              </label>
              {banks.length === 0 ? (
                <p className="text-[12.5px] text-[#B91C1C]">
                  Rekening admin belum diisi. Hubungi admin.
                </p>
              ) : (
                <select
                  value={bankIdx}
                  onChange={(e) => setBankIdx(Number(e.target.value))}
                  className="w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2.5 text-[13.5px] text-[var(--text)] outline-none focus:border-[var(--primary)]"
                >
                  {banks.map((b, i) => (
                    <option key={`${b.bankName}-${b.accountNumber}`} value={i}>
                      {b.bankName} · {b.accountNumber} (a/n {b.accountName})
                    </option>
                  ))}
                </select>
              )}
            </div>

            <input
              type="text"
              value={senderName}
              onChange={(e) => setSenderName(e.target.value)}
              placeholder="Nama pemilik rekening pengirim"
              className="w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2.5 text-[13.5px] text-[var(--text)] outline-none focus:border-[var(--primary)]"
            />

            <input
              type="text"
              value={senderNumber}
              onChange={(e) => setSenderNumber(e.target.value)}
              placeholder="Nomor rekening (opsional)"
              className="w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2.5 text-[13.5px] text-[var(--text)] outline-none focus:border-[var(--primary)]"
            />

            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Catatan (opsional)"
              className="w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2.5 text-[13.5px] text-[var(--text)] outline-none focus:border-[var(--primary)]"
            />

            <div>
              <label className="mb-1 block text-[12.5px] font-semibold text-[var(--text)]">
                Bukti transfer
              </label>
              {proofPreview && (
                <img
                  src={proofPreview}
                  alt="Bukti transfer"
                  className="mb-2 h-36 w-full rounded-[8px] object-cover border border-[var(--border)]"
                />
              )}
              <label className="flex w-full items-center justify-center gap-2 rounded-[8px] border border-dashed border-[var(--border-strong)] bg-[var(--surface-muted)] py-3 text-[13px] font-semibold text-[var(--text)] hover:bg-[var(--surface)] cursor-pointer">
                <Upload className="h-4 w-4" />
                {proofFile ? proofFile.name : 'Pilih foto bukti transfer'}
                <input type="file" accept="image/*" onChange={handleFile} className="hidden" />
              </label>
              <p className="mt-1 text-[11.5px] text-[var(--text-muted)]">
                Admin akan memeriksa bukti lalu menambah saldo Anda.
              </p>
            </div>
          </div>
        )}

        {error && (
          <p className="text-[12.5px] font-semibold text-[#B91C1C] dark:text-[#F87171]">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-[8px] bg-[#047857] py-3 text-[13.5px] font-bold text-white transition hover:bg-[#065F46] disabled:opacity-60 cursor-pointer"
        >
          {busy
            ? 'Memproses...'
            : mode === 'manual'
              ? 'Kirim permintaan'
              : value >= 10000
                ? `Bayar ${formatCurrency(value)}`
                : 'Bayar'}
        </button>
      </form>
    </Modal>
  );
};
