import React, { useEffect, useState } from 'react';
import { AlertCircle, KeyRound, Phone, Server, ShieldCheck } from 'lucide-react';
import { agentApi, getServerUrl, isDemoMode } from '../services/api';
import { ServerSettingsModal } from './ServerSettingsModal';

export const LoginScreen: React.FC<{
  onLoggedIn: () => void;
  showToast: (msg: string) => void;
}> = ({ onLoggedIn, showToast }) => {
  const [phone, setPhone] = useState('081234567890');
  const [otp, setOtp] = useState('');
  const [otpStep, setOtpStep] = useState(false);
  const [otpPhone, setOtpPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [companyName, setCompanyName] = useState('KAMNET.ID');
  const [serverOpen, setServerOpen] = useState(false);

  const loadBrand = () => {
    if (isDemoMode()) {
      setCompanyName('KAMNET.ID');
      return;
    }
    agentApi.getPublicCompany().then((c) => {
      if (c.name) setCompanyName(c.name);
    });
  };

  useEffect(() => {
    loadBrand();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (!otpStep) {
        const cleaned = phone.trim();
        if (cleaned.length < 8) {
          setError('Isi nomor HP yang terdaftar sebagai agen.');
          return;
        }
        const res = await agentApi.requestLogin(cleaned);
        if (res.requireOTP) {
          setOtpPhone(cleaned);
          setOtpStep(true);
        } else {
          onLoggedIn();
        }
      } else {
        const code = otp.trim();
        if (code.length < 4) {
          setError('Isi kode OTP dari WhatsApp.');
          return;
        }
        await agentApi.verifyOtp(otpPhone || phone.trim(), code);
        onLoggedIn();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal masuk.');
    } finally {
      setLoading(false);
    }
  };

  const serverLabel = isDemoMode()
    ? 'Mode Demo (Lokal)'
    : (() => {
        try {
          return new URL(getServerUrl()).host;
        } catch {
          return 'Pengaturan Server';
        }
      })();

  return (
    <div className="min-h-screen bg-[var(--bg)] flex flex-col lg:flex-row">
      {/* Left / Top Brand Panel */}
      <div className="bg-gradient-to-br from-[#064E3B] via-[#047857] to-[#059669] px-6 py-10 text-white lg:w-[44%] lg:min-h-screen lg:flex lg:flex-col lg:justify-center lg:px-12">
        <div className="mx-auto w-full max-w-md">
          <div className="flex h-16 w-16 items-center justify-center rounded-[16px] bg-white shadow-lg">
            <img
              src="/assets/icon/icon.png"
              alt="Salfanet Agen"
              className="h-11 w-11 object-contain"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
              }}
            />
          </div>
          <p className="mt-6 text-[12px] font-bold uppercase tracking-wider text-emerald-200">
            Aplikasi Agen
          </p>
          <h1 className="mt-1 text-[26px] font-extrabold leading-tight tracking-[-0.02em]">
            {companyName}
          </h1>
          <div className="mt-5 space-y-2.5 text-[14px] text-emerald-50/90">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#F2B01E]" />
              <span>Pantau pelanggan dan penjualan Anda dengan mudah</span>
            </div>
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#F2B01E]" />
              <span>Masuk cukup dengan nomor HP terdaftar</span>
            </div>
          </div>
        </div>
      </div>

      {/* Right / Bottom Form Panel */}
      <div className="flex flex-1 items-center justify-center px-5 py-8 lg:px-12">
        <div className="w-full max-w-md rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8 shadow-sm">
          <h2 className="text-[20px] font-extrabold text-[var(--text)]">
            {otpStep ? 'Kode OTP' : 'Masuk'}
          </h2>
          <p className="mt-1.5 text-[13.5px] text-[var(--text-muted)]">
            {otpStep
              ? `Kode 6 digit dikirim ke WhatsApp ${otpPhone}.`
              : 'Masuk dengan nomor HP yang didaftarkan admin sebagai agen.'}
          </p>

          {error && (
            <div className="mt-4 flex items-center gap-2 rounded-[8px] bg-[#B91C1C]/10 px-3.5 py-2.5 text-[13px] font-semibold text-[#B91C1C] dark:text-[#F87171]">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {!otpStep ? (
              <div>
                <label className="mb-1.5 block text-[12.5px] font-semibold text-[var(--text)]">
                  Nomor HP
                </label>
                <div className="relative">
                  <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="08xxxxxxxxxx"
                    className="w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface)] py-3 pl-10 pr-3.5 text-[14px] text-[var(--text)] outline-none focus:border-[var(--primary)] focus:ring-2 focus:ring-[var(--primary)]/20"
                  />
                </div>
                {isDemoMode() && (
                  <p className="mt-1.5 text-[11.5px] text-[var(--text-muted)]">
                    Demo: pakai nomor apa saja (atau <code className="font-semibold">081200000000</code> untuk simulasi langkah OTP).
                  </p>
                )}
              </div>
            ) : (
              <div>
                <label className="mb-1.5 block text-[12.5px] font-semibold text-[var(--text)]">
                  Kode OTP
                </label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={8}
                    autoFocus
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    placeholder="Masukkan 6 digit OTP"
                    className="w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface)] py-3 pl-10 pr-3.5 text-[14px] tracking-widest text-[var(--text)] outline-none focus:border-[var(--primary)] focus:ring-2 focus:ring-[var(--primary)]/20"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setOtpStep(false);
                    setOtp('');
                    setError(null);
                  }}
                  className="mt-2 text-[12.5px] font-bold text-[var(--primary)] hover:underline cursor-pointer"
                >
                  Ganti nomor / kirim ulang kode
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-[8px] bg-[#047857] py-3 text-[13.5px] font-bold text-white transition hover:bg-[#065F46] disabled:opacity-60 cursor-pointer"
            >
              {loading ? 'Memproses...' : otpStep ? 'Verifikasi' : 'Kirim kode / Masuk'}
            </button>
          </form>

          <div className="mt-5 flex justify-center">
            <button
              type="button"
              onClick={() => setServerOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-[12.5px] font-semibold text-[var(--text-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)] cursor-pointer"
            >
              <Server className="h-3.5 w-3.5" />
              {serverLabel}
            </button>
          </div>
        </div>
      </div>

      <ServerSettingsModal
        open={serverOpen}
        onClose={() => setServerOpen(false)}
        onSaved={loadBrand}
        showToast={showToast}
      />
    </div>
  );
};
