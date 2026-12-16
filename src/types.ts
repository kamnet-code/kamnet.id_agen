export type ThemeMode = 'system' | 'light' | 'dark';

export type Tone = 'primary' | 'accent' | 'success' | 'warning' | 'danger' | 'neutral' | 'violet';

export interface AgentUser {
  id: string;
  name: string;
  phone: string;
  email?: string;
  balance: number;
  minBalance: number;
}

export interface AgentProfile {
  id: string;
  name: string;
  sellingPrice: number;
  resellerFee: number;
  validity: string;
  speed: string;
  usageQuota?: string;
  usageDuration?: string;
}

export type VoucherStatus = 'WAITING' | 'SOLD' | 'ACTIVE' | 'EXPIRED';

export interface Voucher {
  id: string;
  code: string;
  password?: string;
  profileId: string;
  profileName: string;
  status: VoucherStatus;
  sellingPrice: number;
  resellerFee: number;
  validity?: string;
  speed?: string;
  usageQuota?: string;
  usageDuration?: string;
  batchCode?: string;
  routerName?: string;
  createdAt: string;
  firstLoginAt?: string | null;
  expiresAt?: string | null;
}

export interface PeriodStats {
  count: number;
  income: number;
  total: number; // commission
}

export interface DashboardStats {
  waiting: number;
  generated: number;
  used: number;
  today: PeriodStats;
  currentMonth: PeriodStats;
  allTime: PeriodStats;
}

export interface Deposit {
  id: string;
  amount: number;
  status: 'PENDING' | 'PAID' | 'APPROVED' | 'REJECTED' | 'FAILED' | 'EXPIRED';
  gateway?: string;
  paymentMethod?: string;
  createdAt: string;
  note?: string;
}

export interface PaymentGateway {
  provider: string;
  name: string;
}

export interface PaymentMethod {
  code: string;
  name: string;
  totalFee: number;
}

export interface BankAccount {
  bankName: string;
  accountNumber: string;
  accountName: string;
}

export interface PromoBanner {
  id: string;
  title: string;
  subtitle?: string;
  imageUrl?: string;
  linkUrl?: string;
  gradient?: string;
}

export interface ActiveSession {
  id: string;
  username: string;
  profileName: string;
  framedIpAddress: string;
  callingStationId: string;
  durationFormatted: string;
  downloadFormatted: string;
  uploadFormatted: string;
}

export interface AgentNotification {
  id: string;
  type: 'deposit_success' | 'low_balance' | 'voucher_sold' | 'voucher_created' | string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export type TicketStatus = 'OPEN' | 'IN_PROGRESS' | 'WAITING_CUSTOMER' | 'RESOLVED' | 'CLOSED';
export type TicketPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

export interface TicketCategory {
  id: string;
  name: string;
}

export interface TicketMessage {
  id: string;
  senderType: 'CUSTOMER' | 'ADMIN';
  message: string;
  attachments?: string[];
  createdAt: string;
}

export interface Ticket {
  id: string;
  ticketNumber: string;
  subject: string;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
  category?: TicketCategory;
  latitude?: number;
  longitude?: number;
  locationTag?: string;
  attachments?: string[];
  messages: TicketMessage[];
  createdAt: string;
}

export interface VoucherTemplate {
  id: string;
  name: string;
  isDefault: boolean;
}

export interface DashboardPayload {
  agent: AgentUser;
  stats: DashboardStats;
  vouchers: Voucher[];
  profiles: AgentProfile[];
  deposits: Deposit[];
  paymentGateways: PaymentGateway[];
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
