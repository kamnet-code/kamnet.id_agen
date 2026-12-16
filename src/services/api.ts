import type {
  ActiveSession,
  AgentNotification,
  AgentUser,
  BankAccount,
  DashboardPayload,
  Deposit,
  PaymentMethod,
  PromoBanner,
  Ticket,
  TicketCategory,
  Voucher,
  VoucherTemplate,
} from '../types';
import { generateVoucherCode } from '../utils/formatters';
import { INITIAL_DEMO_STATE, type DemoStoreState } from './mockData';

const TOKEN_KEY = 'salfanet_token';
const SERVER_KEY = 'salfanet_server_url';
const DEMO_MODE_KEY = 'salfanet_demo_mode';
const DEMO_STATE_KEY = 'salfanet_demo_state_v1';

export const DEFAULT_SERVER_URL = 'https://radius.kamnet.my.id';

export class ApiError extends Error {
  statusCode?: number;
  constructor(message: string, statusCode?: number) {
    super(message);
    this.statusCode = statusCode;
  }
}

function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T;
}

function loadDemoState(): DemoStoreState {
  try {
    const raw = localStorage.getItem(DEMO_STATE_KEY);
    if (raw) {
      return JSON.parse(raw) as DemoStoreState;
    }
  } catch {
    // ignore corrupted cache
  }
  const fresh = clone(INITIAL_DEMO_STATE);
  saveDemoState(fresh);
  return fresh;
}

function saveDemoState(state: DemoStoreState): void {
  try {
    localStorage.setItem(DEMO_STATE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

export function isDemoMode(): boolean {
  const saved = localStorage.getItem(DEMO_MODE_KEY);
  return saved === null ? true : saved === 'true';
}

export function setDemoMode(enabled: boolean): void {
  localStorage.setItem(DEMO_MODE_KEY, enabled ? 'true' : 'false');
}

export function getServerUrl(): string {
  return localStorage.getItem(SERVER_KEY) || DEFAULT_SERVER_URL;
}

export function setServerUrl(url: string): void {
  const normalized = url.trim().replace(/\/+$/, '');
  localStorage.setItem(SERVER_KEY, normalized);
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearSession(): void {
  localStorage.removeItem(TOKEN_KEY);
}

export function resetDemoData(): void {
  const fresh = clone(INITIAL_DEMO_STATE);
  saveDemoState(fresh);
}

async function liveFetch<T>(
  path: string,
  options: RequestInit = {},
  baseUrlOverride?: string,
): Promise<T> {
  const base = (baseUrlOverride ?? getServerUrl()).replace(/\/+$/, '');
  const token = getToken();
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (options.body && !(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  let res: Response;
  try {
    res = await fetch(`${base}${path}`, { ...options, headers });
  } catch {
    throw new ApiError('Tidak dapat terhubung ke server. Periksa jaringan, CORS, atau alamat server.');
  }
  if (res.status === 401) {
    clearSession();
    throw new ApiError('Sesi berakhir, silakan masuk kembali.', 401);
  }
  if (res.status === 429) {
    throw new ApiError('Terlalu banyak permintaan. Coba lagi sebentar lagi.', 429);
  }
  const data = await res.json().catch(() => null);
  if (res.status >= 400) {
    const msg =
      (data && typeof data === 'object' && ('error' in data || 'message' in data)
        ? String((data as Record<string, unknown>).error ?? (data as Record<string, unknown>).message)
        : null) || `Permintaan gagal (${res.status}).`;
    throw new ApiError(msg, res.status);
  }
  return data as T;
}

function computeDemoStats(state: DemoStoreState) {
  const waiting = state.vouchers.filter((v) => v.status === 'WAITING').length;
  const used = state.vouchers.filter((v) => v.status === 'ACTIVE' || v.status === 'EXPIRED' || v.status === 'SOLD').length;
  const generated = state.vouchers.length;

  const soldOrActive = state.vouchers.filter((v) => v.status !== 'WAITING');
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const monthStart = new Date(todayStart.getFullYear(), todayStart.getMonth(), 1);

  const sumPeriod = (items: Voucher[]) => ({
    count: items.length,
    income: items.reduce((a, b) => a + b.sellingPrice, 0),
    total: items.reduce((a, b) => a + b.resellerFee, 0),
  });

  const todayItems = soldOrActive.filter((v) => new Date(v.createdAt) >= todayStart);
  const monthItems = soldOrActive.filter((v) => new Date(v.createdAt) >= monthStart);

  return {
    waiting,
    generated,
    used,
    today: sumPeriod(todayItems),
    currentMonth: sumPeriod(monthItems),
    allTime: sumPeriod(soldOrActive),
  };
}

export const agentApi = {
  async getPublicCompany(): Promise<{ name: string; logo?: string | null }> {
    if (isDemoMode()) {
      const s = loadDemoState();
      return { name: s.companyName, logo: '/assets/icon/icon.png' };
    }
    try {
      const res = await liveFetch<{ company?: { name?: string; logo?: string } }>('/api/public/company');
      return {
        name: res.company?.name || 'Portal Agen',
        logo: res.company?.logo || null,
      };
    } catch {
      return { name: 'Portal Agen', logo: '/assets/icon/icon.png' };
    }
  },

  async testServerConnection(url: string): Promise<{ companyName: string }> {
    const normalized = url.trim().replace(/\/+$/, '');
    const res = await liveFetch<{ success?: boolean; company?: { name?: string } }>(
      '/api/public/company',
      {},
      normalized,
    );
    if (!res?.success) {
      throw new ApiError('Server merespons tapi bukan Salfanet Radius yang valid.');
    }
    return { companyName: res.company?.name || 'Salfanet Radius' };
  },

  async requestLogin(phone: string): Promise<{ requireOTP: boolean; token?: string; agent?: AgentUser }> {
    if (isDemoMode()) {
      const s = loadDemoState();
      const cleaned = phone.trim();
      if (cleaned.length < 8) {
        throw new ApiError('Isi nomor HP yang terdaftar sebagai agen.');
      }
      // In demo mode, update phone if user entered one and allow instant OTP or direct login
      if (cleaned === '081200000000') {
        return { requireOTP: true };
      }
      s.agent.phone = cleaned;
      saveDemoState(s);
      const token = 'demo-jwt-token-' + Date.now();
      setToken(token);
      return { requireOTP: false, token, agent: s.agent };
    }
    return liveFetch('/api/agent/login', {
      method: 'POST',
      body: JSON.stringify({ phone }),
    });
  },

  async verifyOtp(phone: string, otpCode: string): Promise<{ token: string; agent: AgentUser }> {
    if (isDemoMode()) {
      if (otpCode.trim().length < 4) {
        throw new ApiError('Kode OTP tidak valid.');
      }
      const s = loadDemoState();
      s.agent.phone = phone.trim();
      saveDemoState(s);
      const token = 'demo-jwt-token-' + Date.now();
      setToken(token);
      return { token, agent: s.agent };
    }
    const res = await liveFetch<{ token: string; agent: AgentUser }>('/api/agent/verify-otp', {
      method: 'POST',
      body: JSON.stringify({ phone, otpCode }),
    });
    if (res.token) setToken(res.token);
    return res;
  },

  async signOut(): Promise<void> {
    if (!isDemoMode()) {
      try {
        await liveFetch('/api/agent/logout', { method: 'POST' });
      } catch {
        // best-effort
      }
    }
    clearSession();
  },

  async getDashboard(params?: {
    page?: number;
    limit?: number;
    status?: string;
    search?: string;
    profileId?: string;
  }): Promise<DashboardPayload> {
    if (isDemoMode()) {
      const s = loadDemoState();
      let list = [...s.vouchers].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );
      if (params?.status && params.status !== 'ALL') {
        list = list.filter((v) => v.status.toUpperCase() === params.status!.toUpperCase());
      }
      if (params?.profileId) {
        list = list.filter((v) => v.profileId === params.profileId);
      }
      if (params?.search) {
        const q = params.search.toLowerCase();
        list = list.filter(
          (v) =>
            v.code.toLowerCase().includes(q) ||
            v.profileName.toLowerCase().includes(q) ||
            (v.batchCode ?? '').toLowerCase().includes(q),
        );
      }
      const page = params?.page ?? 1;
      const limit = params?.limit ?? 20;
      const total = list.length;
      const totalPages = Math.max(1, Math.ceil(total / limit));
      const paged = list.slice((page - 1) * limit, page * limit);
      return {
        agent: s.agent,
        stats: computeDemoStats(s),
        vouchers: paged,
        profiles: s.profiles,
        deposits: s.deposits.slice(0, limit),
        paymentGateways: s.paymentGateways,
        pagination: { page, limit, total, totalPages },
      };
    }

    const q = new URLSearchParams();
    if (params?.page) q.set('page', String(params.page));
    if (params?.limit) q.set('limit', String(params.limit));
    if (params?.status && params.status !== 'ALL') q.set('status', params.status);
    if (params?.search) q.set('search', params.search);
    if (params?.profileId) q.set('profileId', params.profileId);
    const qs = q.toString();
    return liveFetch<DashboardPayload>(`/api/agent/dashboard${qs ? `?${qs}` : ''}`);
  },

  async generateVouchers(payload: {
    agentId: string;
    profileId: string;
    quantity: number;
    codeLength: number;
    codeType: string;
    voucherType: 'same' | 'different';
    prefix: string;
  }): Promise<{
    vouchers: Voucher[];
    batchCode: string;
    cost: number;
    newBalance: number;
    profile: Record<string, unknown>;
  }> {
    if (isDemoMode()) {
      const s = loadDemoState();
      const profile = s.profiles.find((p) => p.id === payload.profileId);
      if (!profile) throw new ApiError('Paket tidak ditemukan.');
      const cost = profile.sellingPrice * payload.quantity;
      if (cost > s.agent.balance) {
        throw new ApiError('Saldo tidak cukup. Isi saldo dulu.');
      }
      const batchCode = `B${new Date().toISOString().slice(2, 10).replace(/-/g, '')}${Math.random().toString(36).slice(2, 4).toUpperCase()}`;
      const createdAt = new Date().toISOString();
      const generated: Voucher[] = [];
      for (let i = 0; i < payload.quantity; i++) {
        const code = generateVoucherCode(payload.codeType, payload.codeLength, payload.prefix);
        const password =
          payload.voucherType === 'different'
            ? generateVoucherCode(payload.codeType, Math.max(4, payload.codeLength), '')
            : undefined;
        generated.push({
          id: `v_${Date.now()}_${i}`,
          code,
          password,
          profileId: profile.id,
          profileName: profile.name,
          status: 'WAITING',
          sellingPrice: profile.sellingPrice,
          resellerFee: profile.resellerFee,
          validity: profile.validity,
          speed: profile.speed,
          usageQuota: profile.usageQuota,
          usageDuration: profile.usageDuration,
          batchCode,
          routerName: 'MikroTik-Pusat-01',
          createdAt,
        });
      }
      s.agent.balance -= cost;
      s.vouchers = [...generated, ...s.vouchers];
      s.notifications.unshift({
        id: `notif_${Date.now()}`,
        type: 'voucher_created',
        title: `${generated.length} voucher ${profile.name} dibuat`,
        message: `Batch ${batchCode} · saldo dipotong Rp ${cost.toLocaleString('id-ID')}.`,
        isRead: false,
        createdAt,
      });
      saveDemoState(s);
      return {
        vouchers: generated,
        batchCode,
        cost,
        newBalance: s.agent.balance,
        profile: { ...profile },
      };
    }

    return liveFetch('/api/agent/generate-voucher', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async getPromoBanners(): Promise<PromoBanner[]> {
    if (isDemoMode()) {
      return loadDemoState().banners;
    }
    try {
      const res = await liveFetch<{ banners?: PromoBanner[] }>('/api/public/promo-banners');
      return res.banners ?? [];
    } catch {
      return [];
    }
  },

  async getSessions(): Promise<ActiveSession[]> {
    if (isDemoMode()) {
      return loadDemoState().sessions;
    }
    const res = await liveFetch<{ sessions?: ActiveSession[] }>('/api/agent/sessions');
    return res.sessions ?? [];
  },

  async getNotifications(): Promise<{ notifications: AgentNotification[]; unreadCount: number }> {
    if (isDemoMode()) {
      const s = loadDemoState();
      return {
        notifications: s.notifications,
        unreadCount: s.notifications.filter((n) => !n.isRead).length,
      };
    }
    return liveFetch('/api/agent/notifications');
  },

  async markNotificationsRead(ids?: string[]): Promise<void> {
    if (isDemoMode()) {
      const s = loadDemoState();
      s.notifications = s.notifications.map((n) =>
        !ids || ids.includes(n.id) ? { ...n, isRead: true } : n,
      );
      saveDemoState(s);
      return;
    }
    await liveFetch('/api/agent/notifications', {
      method: 'PUT',
      body: JSON.stringify(ids ? { notificationIds: ids } : { markAll: true }),
    });
  },

  async deleteNotification(id?: string): Promise<void> {
    if (isDemoMode()) {
      const s = loadDemoState();
      if (id) {
        s.notifications = s.notifications.filter((n) => n.id !== id);
      } else {
        s.notifications = s.notifications.filter((n) => !n.isRead);
      }
      saveDemoState(s);
      return;
    }
    const qs = id ? `?id=${encodeURIComponent(id)}` : '?read=true';
    await liveFetch(`/api/agent/notifications${qs}`, { method: 'DELETE' });
  },

  async getCompanyBanks(): Promise<BankAccount[]> {
    if (isDemoMode()) {
      return loadDemoState().bankAccounts;
    }
    const res = await liveFetch<{ data?: { bankAccounts?: BankAccount[] } }>('/api/company/info');
    return res.data?.bankAccounts ?? [];
  },

  async getPaymentMethods(gateway: string, amount: number): Promise<PaymentMethod[]> {
    if (isDemoMode()) {
      if (gateway === 'duitku') {
        return [
          { code: 'SP', name: 'QRIS (Semua E-Wallet & M-Banking)', totalFee: Math.round(amount * 0.007) },
          { code: 'BC', name: 'BCA Virtual Account', totalFee: 4000 },
          { code: 'BR', name: 'BRI Virtual Account', totalFee: 4000 },
        ];
      }
      if (gateway === 'tripay') {
        return [
          { code: 'QRIS', name: 'QRIS by ShopeePay / OVO / DANA', totalFee: 1000 },
          { code: 'BRIVA', name: 'BRI Virtual Account', totalFee: 4250 },
        ];
      }
      return [];
    }
    const res = await liveFetch<{ methods?: PaymentMethod[] }>(
      `/api/agent/deposit/payment-methods?gateway=${encodeURIComponent(gateway)}&amount=${amount}`,
    );
    return res.methods ?? [];
  },

  async createGatewayDeposit(payload: {
    agentId: string;
    amount: number;
    gateway: string;
    paymentMethod?: string;
  }): Promise<{ deposit: Deposit; newBalance?: number }> {
    if (isDemoMode()) {
      const s = loadDemoState();
      const dep: Deposit = {
        id: `dep_${Date.now()}`,
        amount: payload.amount,
        status: 'PAID',
        gateway: payload.gateway,
        paymentMethod: payload.paymentMethod || 'QRIS',
        createdAt: new Date().toISOString(),
      };
      s.agent.balance += payload.amount;
      s.deposits.unshift(dep);
      s.notifications.unshift({
        id: `notif_${Date.now()}`,
        type: 'deposit_success',
        title: `Deposit Rp ${payload.amount.toLocaleString('id-ID')} berhasil`,
        message: `Pembayaran ${payload.gateway.toUpperCase()} dikonfirmasi. Saldo sekarang Rp ${s.agent.balance.toLocaleString('id-ID')}.`,
        isRead: false,
        createdAt: dep.createdAt,
      });
      saveDemoState(s);
      return { deposit: dep, newBalance: s.agent.balance };
    }
    return liveFetch('/api/agent/deposit/create', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async createManualDeposit(payload: {
    amount: number;
    targetBankName: string;
    targetBankAccountNumber: string;
    targetBankAccountName: string;
    senderAccountName: string;
    senderAccountNumber?: string;
    note?: string;
    proofFile?: File | null;
  }): Promise<void> {
    if (isDemoMode()) {
      const s = loadDemoState();
      s.deposits.unshift({
        id: `dep_${Date.now()}`,
        amount: payload.amount,
        status: 'PENDING',
        gateway: 'manual',
        paymentMethod: payload.targetBankName,
        createdAt: new Date().toISOString(),
        note: payload.note,
      });
      saveDemoState(s);
      return;
    }
    let receiptImage = '';
    if (payload.proofFile) {
      const fd = new FormData();
      fd.append('file', payload.proofFile);
      const up = await liveFetch<{ url?: string }>('/api/upload/payment-proof', {
        method: 'POST',
        body: fd,
      });
      receiptImage = up.url || '';
    }
    await liveFetch('/api/agent/deposit/manual-request', {
      method: 'POST',
      body: JSON.stringify({
        amount: payload.amount,
        targetBankName: payload.targetBankName,
        targetBankAccountNumber: payload.targetBankAccountNumber,
        targetBankAccountName: payload.targetBankAccountName,
        senderAccountName: payload.senderAccountName,
        senderAccountNumber: payload.senderAccountNumber,
        receiptImage,
        note: payload.note,
      }),
    });
  },

  async getTickets(): Promise<Ticket[]> {
    if (isDemoMode()) {
      return loadDemoState().tickets;
    }
    const res = await liveFetch<{ tickets?: Ticket[] }>('/api/agent/tickets');
    return res.tickets ?? [];
  },

  async getTicketDetail(id: string): Promise<Ticket | null> {
    if (isDemoMode()) {
      return loadDemoState().tickets.find((t) => t.id === id) ?? null;
    }
    const res = await liveFetch<{ ticket?: Ticket }>(`/api/agent/tickets/${encodeURIComponent(id)}`);
    return res.ticket ?? null;
  },

  async getTicketCategories(): Promise<TicketCategory[]> {
    if (isDemoMode()) {
      return loadDemoState().categories;
    }
    const res = await liveFetch<TicketCategory[] | { categories?: TicketCategory[] }>(
      '/api/tickets/categories?isActive=true',
    );
    return Array.isArray(res) ? res : (res.categories ?? []);
  },

  async createTicket(payload: {
    subject: string;
    description: string;
    categoryId?: string;
    priority: string;
    latitude?: number;
    longitude?: number;
    locationTag?: string;
    attachments?: string[];
  }): Promise<Ticket> {
    if (isDemoMode()) {
      const s = loadDemoState();
      const cat = s.categories.find((c) => c.id === payload.categoryId);
      const ticket: Ticket = {
        id: `tkt_${Date.now()}`,
        ticketNumber: `TKT-${new Date().toISOString().slice(2, 7).replace('-', '')}-${String(s.tickets.length + 15).padStart(3, '0')}`,
        subject: payload.subject,
        description: payload.description,
        status: 'OPEN',
        priority: payload.priority as Ticket['priority'],
        category: cat,
        latitude: payload.latitude,
        longitude: payload.longitude,
        locationTag: payload.locationTag,
        attachments: payload.attachments,
        createdAt: new Date().toISOString(),
        messages: [],
      };
      s.tickets.unshift(ticket);
      saveDemoState(s);
      return ticket;
    }
    const res = await liveFetch<{ ticket: Ticket }>('/api/agent/tickets', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.ticket;
  },

  async replyTicket(ticketId: string, message: string, attachments: string[] = []): Promise<void> {
    if (isDemoMode()) {
      const s = loadDemoState();
      const idx = s.tickets.findIndex((t) => t.id === ticketId);
      if (idx >= 0) {
        s.tickets[idx].messages.push({
          id: `msg_${Date.now()}`,
          senderType: 'CUSTOMER',
          message: message || '(lampiran)',
          attachments,
          createdAt: new Date().toISOString(),
        });
        saveDemoState(s);
      }
      return;
    }
    await liveFetch(`/api/agent/tickets/${encodeURIComponent(ticketId)}`, {
      method: 'POST',
      body: JSON.stringify({ message, attachments }),
    });
  },

  async getVoucherTemplates(): Promise<VoucherTemplate[]> {
    if (isDemoMode()) {
      return loadDemoState().templates;
    }
    const res = await liveFetch<{ templates?: VoucherTemplate[] }>('/api/agent/voucher-templates');
    return res.templates ?? [];
  },
};
