import React, { useEffect, useState } from 'react';
import { FileText, Printer, ReceiptText, Type } from 'lucide-react';
import { agentApi } from '../services/api';
import type { Voucher, VoucherTemplate } from '../types';
import { formatCurrency } from '../utils/formatters';
import { Modal } from './UI';

type PrintMode = 'a4' | 'thermalTheme' | 'thermalText';

export const VoucherPrintModal: React.FC<{
  open: boolean;
  vouchers: Voucher[];
  onClose: () => void;
  showToast: (msg: string) => void;
}> = ({ open, vouchers, onClose, showToast }) => {
  const [templates, setTemplates] = useState<VoucherTemplate[]>([]);
  const [templateId, setTemplateId] = useState('');
  const [mode, setMode] = useState<PrintMode>('a4');
  const [paper, setPaper] = useState<'58' | '80'>('58');
  const [loadingTpl, setLoadingTpl] = useState(true);

  useEffect(() => {
    if (!open) return;
    setLoadingTpl(true);
    agentApi
      .getVoucherTemplates()
      .then((list) => {
        setTemplates(list);
        const def = list.find((t) => t.isDefault) ?? list[0];
        if (def) setTemplateId(def.id);
      })
      .finally(() => setLoadingTpl(false));
  }, [open]);

  const handlePrint = () => {
    if (vouchers.length === 0) return;
    showToast(`Menyiapkan cetak ${vouchers.length} voucher...`);
    setTimeout(() => {
      window.print();
    }, 100);
  };

  const selectedTpl = templates.find((t) => t.id === templateId);

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title="Cetak Voucher"
        subtitle={`${vouchers.length} voucher`}
        maxWidthClass="max-w-xl"
      >
        <div className="space-y-4">
          {loadingTpl ? (
            <div className="h-10 animate-pulse rounded-[8px] bg-[var(--surface-muted)]" />
          ) : templates.length > 0 ? (
            <div>
              <label className="mb-1.5 block text-[12.5px] font-semibold text-[var(--text)]">
                Desain voucher
              </label>
              <select
                value={templateId}
                onChange={(e) => setTemplateId(e.target.value)}
                className="w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2.5 text-[13.5px] text-[var(--text)] outline-none focus:border-[var(--primary)]"
              >
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                    {t.isDefault ? ' (default)' : ''}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <p className="text-[12.5px] text-[var(--text-muted)]">
              Belum ada desain voucher aktif; memakai tampilan standar.
            </p>
          )}

          <div>
            <div className="grid grid-cols-3 gap-2">
              <ModeButton
                active={mode === 'a4'}
                icon={<FileText className="h-4 w-4" />}
                label="A4"
                onClick={() => setMode('a4')}
              />
              <ModeButton
                active={mode === 'thermalTheme'}
                icon={<ReceiptText className="h-4 w-4" />}
                label="Thermal"
                onClick={() => setMode('thermalTheme')}
              />
              <ModeButton
                active={mode === 'thermalText'}
                icon={<Type className="h-4 w-4" />}
                label="Teks"
                onClick={() => setMode('thermalText')}
              />
            </div>
            <p className="mt-1.5 text-[12px] text-[var(--text-muted)]">
              {mode === 'a4'
                ? 'Cetak ke printer biasa atau simpan PDF, sesuai desain voucher admin.'
                : mode === 'thermalTheme'
                  ? 'Printer thermal 58/80 mm dengan desain voucher bergambar.'
                  : 'Printer thermal teks polos — paling cepat dan paling kompatibel.'}
            </p>
          </div>

          {mode !== 'a4' && (
            <div className="grid grid-cols-2 gap-2">
              {(['58', '80'] as const).map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => setPaper(w)}
                  className={`rounded-[8px] border py-2 text-[12.5px] font-bold transition cursor-pointer ${
                    paper === w
                      ? 'border-[var(--primary)] bg-[var(--primary-container)] text-[var(--on-primary-container)]'
                      : 'border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text)]'
                  }`}
                >
                  Kertas {w} mm
                </button>
              ))}
            </div>
          )}

          {/* Live Preview */}
          <div>
            <div className="mb-1.5 text-[12px] font-semibold text-[var(--text-muted)]">
              Pratinjau ({selectedTpl?.name ?? 'Standar'})
            </div>
            <div className="max-h-60 overflow-y-auto rounded-[10px] border border-[var(--border)] bg-[var(--surface-muted)] p-3">
              {mode === 'a4' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {vouchers.slice(0, 6).map((v) => (
                    <div
                      key={v.id}
                      className={`rounded-[8px] border p-3 bg-white text-[#0F172A] ${
                        templateId === 'tpl_minimal'
                          ? 'border-[#0F172A]'
                          : 'border-[#047857]/40'
                      }`}
                    >
                      <div className="flex items-center justify-between border-b border-dashed border-slate-300 pb-1.5">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#047857]">
                          VOUCHER WIFI
                        </span>
                        <span className="text-[11px] font-extrabold text-[#0F172A]">
                          {formatCurrency(v.sellingPrice)}
                        </span>
                      </div>
                      <div className="mt-2 text-center">
                        <div className="text-[10px] text-slate-500">
                          {v.password && v.password !== v.code ? 'Username / Password' : 'Kode Voucher'}
                        </div>
                        <div className="mt-0.5 font-mono text-[15px] font-extrabold tracking-wider text-[#0F172A]">
                          {v.code}
                        </div>
                        {v.password && v.password !== v.code && (
                          <div className="font-mono text-[12.5px] font-bold text-slate-700">
                            Pass: {v.password}
                          </div>
                        )}
                      </div>
                      <div className="mt-2 flex items-center justify-between text-[10px] text-slate-600">
                        <span>{v.profileName}</span>
                        <span>{v.validity || '-'}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div
                  className={`mx-auto rounded-[6px] border border-dashed border-slate-400 bg-white p-3 font-mono text-[#0F172A] ${
                    paper === '58' ? 'max-w-[230px]' : 'max-w-[300px]'
                  }`}
                >
                  {vouchers.slice(0, 3).map((v, idx) => (
                    <div
                      key={v.id}
                      className={idx > 0 ? 'mt-3 border-t border-dashed border-slate-300 pt-3' : ''}
                    >
                      <div className="text-center text-[11px] font-extrabold">VOUCHER WIFI</div>
                      <div className="text-center text-[10px] text-slate-600">{v.profileName}</div>
                      <div className="my-1.5 border-y border-dashed border-slate-300 py-1.5 text-center">
                        <div className="text-[9.5px] uppercase text-slate-500">
                          {v.password && v.password !== v.code ? 'Username' : 'Kode Voucher'}
                        </div>
                        <div className="text-[15px] font-extrabold tracking-widest">{v.code}</div>
                        {v.password && v.password !== v.code && (
                          <>
                            <div className="mt-1 text-[9.5px] uppercase text-slate-500">Password</div>
                            <div className="text-[13px] font-bold">{v.password}</div>
                          </>
                        )}
                      </div>
                      <div className="space-y-0.5 text-center text-[10px] text-slate-700">
                        {v.validity && <div>Masa aktif: {v.validity}</div>}
                        {v.speed && <div>Kecepatan: {v.speed}</div>}
                        <div>Harga: {formatCurrency(v.sellingPrice)}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {vouchers.length > (mode === 'a4' ? 6 : 3) && (
                <p className="mt-2 text-center text-[11px] text-[var(--text-muted)]">
                  +{vouchers.length - (mode === 'a4' ? 6 : 3)} voucher lainnya akan ikut tercetak.
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={handlePrint}
            className="flex w-full items-center justify-center gap-2 rounded-[8px] bg-[#047857] py-3 text-[13.5px] font-bold text-white transition hover:bg-[#065F46] cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            Cetak / Simpan PDF
          </button>
        </div>
      </Modal>

      {/* Hidden Print-only Sheet rendered when window.print() triggers */}
      {open && (
        <div className="hidden print-only fixed inset-0 bg-white p-4 text-black z-[9999]">
          <div className={mode === 'a4' ? 'grid grid-cols-3 gap-3' : 'space-y-4 max-w-[260px]'}>
            {vouchers.map((v) => (
              <div
                key={v.id}
                className="border border-dashed border-slate-500 p-3 rounded text-center break-inside-avoid"
              >
                <div className="text-[11px] font-extrabold uppercase">VOUCHER WIFI</div>
                <div className="text-[10px] text-slate-700">{v.profileName}</div>
                <div className="my-1.5 border-y border-dashed border-slate-400 py-1">
                  <div className="font-mono text-[15px] font-extrabold tracking-widest">
                    {v.code}
                  </div>
                  {v.password && v.password !== v.code && (
                    <div className="font-mono text-[11px]">Pass: {v.password}</div>
                  )}
                </div>
                <div className="text-[10px]">
                  {v.validity ? `${v.validity} · ` : ''}
                  {formatCurrency(v.sellingPrice)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
};

const ModeButton: React.FC<{
  active: boolean;
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}> = ({ active, icon, label, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className={`flex items-center justify-center gap-1.5 rounded-[8px] border py-2.5 text-[12.5px] font-bold transition cursor-pointer ${
      active
        ? 'border-[var(--primary)] bg-[var(--primary-container)] text-[var(--on-primary-container)]'
        : 'border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text)]'
    }`}
  >
    {icon}
    {label}
  </button>
);
