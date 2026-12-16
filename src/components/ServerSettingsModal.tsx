import React, { useState } from 'react';
import { CheckCircle2, RotateCcw, Server } from 'lucide-react';
import {
  agentApi,
  clearSession,
  DEFAULT_SERVER_URL,
  getServerUrl,
  isDemoMode,
  resetDemoData,
  setDemoMode,
  setServerUrl,
} from '../services/api';
import { Modal } from './UI';

export const ServerSettingsModal: React.FC<{
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  showToast: (msg: string) => void;
}> = ({ open, onClose, onSaved, showToast }) => {
  const [demo, setDemo] = useState(isDemoMode());
  const [url, setUrl] = useState(getServerUrl());
  const [testing, setTesting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successName, setSuccessName] = useState<string | null>(null);

  const normalize = (raw: string): string | null => {
    let val = raw.trim();
    if (!val) return null;
    if (!val.startsWith('http://') && !val.startsWith('https://')) {
      val = `https://${val}`;
    }
    val = val.replace(/\/+$/, '');
    try {
      const parsed = new URL(val);
      return parsed.hostname ? val : null;
    } catch {
      return null;
    }
  };

  const handleSave = async () => {
    setError(null);
    setSuccessName(null);
    if (demo) {
      setDemoMode(true);
      setSuccessName('Mode Demo Lokal');
      onSaved();
      onClose();
      showToast('Mode Demo aktif');
      return;
    }

    const normalized = normalize(url);
    if (!normalized) {
      setError('Masukkan alamat server yang valid, mis. radius.nama-isp-anda.id');
      return;
    }

    setTesting(true);
    try {
      const res = await agentApi.testServerConnection(normalized);
      setDemoMode(false);
      setServerUrl(normalized);
      clearSession();
      setSuccessName(res.companyName);
      onSaved();
      setTimeout(() => {
        onClose();
      }, 650);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Tidak dapat terhubung ke server tersebut. Periksa alamat dan koneksi.',
      );
    } finally {
      setTesting(false);
    }
  };

  const handleResetDemo = () => {
    resetDemoData();
    showToast('Data demo dikembalikan ke awal.');
    onSaved();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Pengaturan Server"
      subtitle="Pilih Mode Demo atau arahkan ke domain server Salfanet Radius ISP Anda."
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              setDemo(true);
              setError(null);
            }}
            className={`rounded-[8px] border px-3 py-2.5 text-left transition-colors cursor-pointer ${
              demo
                ? 'border-[var(--primary)] bg-[var(--primary-container)] text-[var(--on-primary-container)]'
                : 'border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text)]'
            }`}
          >
            <div className="text-[12.5px] font-bold">Mode Demo</div>
            <div className="text-[11px] opacity-80">Simulasi offline lengkap</div>
          </button>
          <button
            type="button"
            onClick={() => {
              setDemo(false);
              setError(null);
            }}
            className={`rounded-[8px] border px-3 py-2.5 text-left transition-colors cursor-pointer ${
              !demo
                ? 'border-[var(--primary)] bg-[var(--primary-container)] text-[var(--on-primary-container)]'
                : 'border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text)]'
            }`}
          >
            <div className="text-[12.5px] font-bold">Server Langsung</div>
            <div className="text-[11px] opacity-80">API kamnet Radius</div>
          </button>
        </div>

        {!demo ? (
          <div>
            <label className="mb-1.5 block text-[12.5px] font-semibold text-[var(--text)]">
              Alamat Server
            </label>
            <div className="relative">
              <Server className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder={DEFAULT_SERVER_URL}
                className="w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface)] py-2.5 pl-9 pr-3 text-[13.5px] text-[var(--text)] outline-none focus:border-[var(--primary)] focus:ring-2 focus:ring-[var(--primary)]/20"
              />
            </div>
            <p className="mt-1.5 text-[11.5px] text-[var(--text-muted)]">
              Pastikan server mengizinkan akses CORS dari domain web ini.
            </p>
          </div>
        ) : (
          <div className="rounded-[8px] border border-[var(--border)] bg-[var(--surface-muted)] p-3 text-[12.5px] text-[var(--text-muted)]">
            <p>
              Mode Demo berjalan penuh di browser dengan data contoh (saldo, stok voucher, cetak A4/thermal, deposit, sesi aktif, dan tiket).
            </p>
            <button
              type="button"
              onClick={handleResetDemo}
              className="mt-2.5 inline-flex items-center gap-1.5 text-[12px] font-bold text-[var(--primary)] hover:underline cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset data demo ke awal
            </button>
          </div>
        )}

        {error && (
          <div className="rounded-[8px] bg-[#B91C1C]/10 px-3 py-2 text-[12.5px] font-semibold text-[#B91C1C] dark:text-[#F87171]">
            {error}
          </div>
        )}

        {successName && (
          <div className="flex items-center gap-2 rounded-[8px] bg-[#047857]/10 px-3 py-2 text-[12.5px] font-semibold text-[#047857] dark:text-[#34D399]">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            Terhubung ke {successName}
          </div>
        )}

        <button
          type="button"
          disabled={testing}
          onClick={handleSave}
          className="w-full rounded-[8px] bg-[#047857] py-3 text-[13px] font-bold text-white transition hover:bg-[#065F46] disabled:opacity-60 cursor-pointer"
        >
          {testing ? 'Menguji koneksi...' : demo ? 'Simpan Mode Demo' : 'Uji Koneksi & Simpan'}
        </button>
      </div>
    </Modal>
  );
};
