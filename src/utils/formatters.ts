import type { Tone, Voucher } from '../types';

export function formatCurrency(value: number): string {
  const num = Number.isFinite(value) ? value : 0;
  return 'Rp ' + Math.round(num).toLocaleString('id-ID');
}

export function formatCompactCurrency(value: number): string {
  const v = Math.abs(value);
  const trim = (d: number) =>
    d.toFixed(2).replace(/0+$/, '').replace(/\.$/, '').replace('.', ',');
  const sign = value < 0 ? '-' : '';
  if (v >= 1_000_000_000) return `${sign}Rp ${trim(v / 1_000_000_000)} M`;
  if (v >= 1_000_000) return `${sign}Rp ${trim(v / 1_000_000)} jt`;
  return formatCurrency(value);
}

const MONTHS_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

export function formatDate(iso?: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return `${d.getDate()} ${MONTHS_ID[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatDateTime(iso?: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${d.getDate()} ${MONTHS_ID[d.getMonth()]} ${d.getFullYear()}, ${hh}:${mm}`;
}

export function statusTone(status: string): Tone {
  switch (status.toLowerCase()) {
    case 'active':
    case 'paid':
    case 'approved':
    case 'installed':
    case 'success':
    case 'completed':
    case 'credited':
    case 'resolved':
      return 'success';
    case 'isolated':
    case 'overdue':
    case 'pending':
    case 'waiting':
    case 'suspended':
    case 'in_progress':
    case 'waiting_customer':
      return 'warning';
    case 'stop':
    case 'stopped':
    case 'blocked':
    case 'cancelled':
    case 'rejected':
    case 'failed':
    case 'expired':
      return 'danger';
    case 'open':
      return 'primary';
    default:
      return 'neutral';
  }
}

export function statusLabel(status: string): string {
  const labels: Record<string, string> = {
    active: 'Aktif',
    isolated: 'Terisolir',
    suspended: 'Suspend',
    stop: 'Stop',
    stopped: 'Berhenti',
    blocked: 'Diblokir',
    paid: 'Lunas',
    pending: 'Menunggu',
    overdue: 'Terlambat',
    cancelled: 'Dibatalkan',
    approved: 'Disetujui',
    installed: 'Terpasang',
    rejected: 'Ditolak',
    success: 'Berhasil',
    failed: 'Gagal',
    completed: 'Selesai',
    expired: 'Kedaluwarsa',
    waiting: 'Belum Dipakai',
    credited: 'Dicairkan',
    open: 'Baru',
    in_progress: 'Diproses',
    waiting_customer: 'Menunggu Pelanggan',
    resolved: 'Selesai',
    closed: 'Ditutup',
    sold: 'Terjual',
  };
  return labels[status.toLowerCase()] ?? status;
}

export function voucherTone(status: string): Tone {
  switch (status.toUpperCase()) {
    case 'ACTIVE':
      return 'success';
    case 'EXPIRED':
      return 'danger';
    case 'SOLD':
      return 'primary';
    default:
      return 'neutral';
  }
}

export function voucherLabel(status: string): string {
  switch (status.toUpperCase()) {
    case 'WAITING':
      return 'Menunggu';
    case 'SOLD':
      return 'Terjual';
    case 'ACTIVE':
      return 'Aktif';
    case 'EXPIRED':
      return 'Kedaluwarsa';
    default:
      return status;
  }
}

export function ticketTone(status: string): Tone {
  switch (status.toUpperCase()) {
    case 'OPEN':
      return 'warning';
    case 'IN_PROGRESS':
      return 'primary';
    case 'WAITING_CUSTOMER':
      return 'accent';
    case 'RESOLVED':
      return 'success';
    default:
      return 'neutral';
  }
}

export function ticketLabel(status: string): string {
  switch (status.toUpperCase()) {
    case 'OPEN':
      return 'Baru';
    case 'IN_PROGRESS':
      return 'Diproses';
    case 'WAITING_CUSTOMER':
      return 'Menunggu Anda';
    case 'RESOLVED':
      return 'Selesai';
    case 'CLOSED':
      return 'Ditutup';
    default:
      return status;
  }
}

export function priorityLabel(priority?: string): string | null {
  switch ((priority ?? '').toUpperCase()) {
    case 'LOW':
      return 'Rendah';
    case 'MEDIUM':
      return 'Sedang';
    case 'HIGH':
      return 'Tinggi';
    case 'URGENT':
      return 'Mendesak';
    default:
      return null;
  }
}

export function voucherShareText(vouchers: Voucher[], profileName = ''): string {
  const lines = ['*Voucher Internet Anda*', ''];
  vouchers.forEach((v, idx) => {
    lines.push(`${idx + 1}. Kode: *${v.code}*`);
    if (v.password && v.password !== v.code) {
      lines.push(`   Password: ${v.password}`);
    }
    lines.push(`   Paket: ${v.profileName || profileName || '-'}`);
    lines.push(`   Status: ${v.status || 'WAITING'}`);
    lines.push('');
  });
  lines.push(`Total: ${vouchers.length} voucher`);
  lines.push('');
  lines.push('Terima kasih!');
  return lines.join('\n');
}

export function generateVoucherCode(codeType: string, length: number, prefix: string): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnpqrstuvwxyz';
  const digits = '23456789';
  let charset = upper + digits;
  switch (codeType) {
    case 'alpha-upper':
      charset = upper;
      break;
    case 'alpha-lower':
      charset = lower;
      break;
    case 'alpha-mixed':
      charset = upper + lower;
      break;
    case 'numeric':
      charset = '0123456789';
      break;
    case 'alphanumeric-upper':
      charset = upper + digits;
      break;
    case 'alphanumeric-lower':
      charset = lower + digits;
      break;
    case 'alphanumeric-mixed':
      charset = upper + lower + digits;
      break;
  }
  const cleanPrefix = prefix.trim();
  const rem = Math.max(1, length - cleanPrefix.length);
  let out = cleanPrefix;
  for (let i = 0; i < rem; i++) {
    out += charset[Math.floor(Math.random() * charset.length)];
  }
  return out;
}
