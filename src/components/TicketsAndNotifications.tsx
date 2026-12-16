import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  CheckCheck,
  Headphones,
  MapPin,
  Plus,
  Send,
  ShoppingBag,
  Ticket as TicketIcon,
  Trash2,
  Wallet,
} from 'lucide-react';
import { agentApi } from '../services/api';
import type { AgentNotification, Ticket, TicketCategory, TicketPriority } from '../types';
import {
  formatDateTime,
  priorityLabel,
  ticketLabel,
  ticketTone,
} from '../utils/formatters';
import { EmptyState, EntityTile, Modal, StatusPill } from './UI';

export const NotificationsModal: React.FC<{
  open: boolean;
  onClose: () => void;
  onChanged: () => void;
  showToast: (msg: string) => void;
}> = ({ open, onClose, onChanged, showToast }) => {
  const [items, setItems] = useState<AgentNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await agentApi.getNotifications();
      setItems(res.notifications);
      setUnread(res.unreadCount);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) load();
  }, [open]);

  const markAll = async () => {
    await agentApi.markNotificationsRead();
    await load();
    onChanged();
  };

  const deleteRead = async () => {
    await agentApi.deleteNotification();
    showToast('Notifikasi yang sudah dibaca dihapus.');
    await load();
    onChanged();
  };

  const markOne = async (n: AgentNotification) => {
    if (n.isRead) return;
    await agentApi.markNotificationsRead([n.id]);
    await load();
    onChanged();
  };

  const deleteOne = async (id: string) => {
    await agentApi.deleteNotification(id);
    await load();
    onChanged();
  };

  const iconFor = (type: string) => {
    switch (type) {
      case 'deposit_success':
        return <Wallet className="h-5 w-5" />;
      case 'low_balance':
        return <AlertTriangle className="h-5 w-5" />;
      case 'voucher_sold':
        return <ShoppingBag className="h-5 w-5" />;
      default:
        return <TicketIcon className="h-5 w-5" />;
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Notifikasi"
      subtitle="Info voucher, deposit, dan saldo"
      maxWidthClass="max-w-xl"
    >
      <div className="space-y-3">
        {(unread > 0 || items.some((n) => n.isRead)) && (
          <div className="flex items-center justify-end gap-3">
            {unread > 0 && (
              <button
                type="button"
                onClick={markAll}
                className="inline-flex items-center gap-1 text-[12.5px] font-bold text-[var(--primary)] hover:underline cursor-pointer"
              >
                <CheckCheck className="h-4 w-4" />
                Tandai dibaca
              </button>
            )}
            {items.some((n) => n.isRead) && (
              <button
                type="button"
                onClick={deleteRead}
                className="inline-flex items-center gap-1 text-[12.5px] font-bold text-[#B91C1C] dark:text-[#F87171] hover:underline cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
                Hapus yang dibaca
              </button>
            )}
          </div>
        )}

        {loading ? (
          <div className="space-y-2">
            {[1, 2].map((i) => (
              <div key={i} className="h-16 animate-pulse rounded-[10px] bg-[var(--surface-muted)]" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={<Bell className="h-6 w-6" />}
            title="Belum ada notifikasi"
          />
        ) : (
          <div className="space-y-2">
            {items.map((n) => (
              <EntityTile
                key={n.id}
                icon={iconFor(n.type)}
                tone={n.isRead ? 'neutral' : 'primary'}
                title={n.title}
                subtitle={n.message}
                meta={formatDateTime(n.createdAt)}
                onClick={() => markOne(n)}
                trailing={
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteOne(n.id);
                    }}
                    aria-label="Hapus notifikasi"
                    className="rounded-[6px] p-1.5 text-[var(--text-muted)] hover:bg-[var(--surface-muted)] hover:text-[#B91C1C] cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                }
              />
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
};

const TICKET_FILTERS = [
  ['ALL', 'Semua'],
  ['OPEN', 'Baru'],
  ['IN_PROGRESS', 'Diproses'],
  ['WAITING_CUSTOMER', 'Perlu balasan'],
  ['RESOLVED', 'Selesai'],
  ['CLOSED', 'Ditutup'],
] as const;

export const TicketsModal: React.FC<{
  open: boolean;
  onClose: () => void;
  showToast: (msg: string) => void;
}> = ({ open, onClose, showToast }) => {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [filter, setFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<'list' | 'create' | 'detail'>('list');
  const [activeTicket, setActiveTicket] = useState<Ticket | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const list = await agentApi.getTickets();
      setTickets(list);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      setMode('list');
      load();
    }
  }, [open]);

  const openDetail = async (id: string) => {
    const t = await agentApi.getTicketDetail(id);
    if (t) {
      setActiveTicket(t);
      setMode('detail');
    }
  };

  const shown =
    filter === 'ALL'
      ? tickets
      : tickets.filter((t) => t.status.toUpperCase() === filter);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        mode === 'create'
          ? 'Tiket Baru'
          : mode === 'detail'
            ? activeTicket?.subject || 'Detail Tiket'
            : 'Tiket Bantuan'
      }
      subtitle={
        mode === 'list' ? 'Laporkan kendala ke admin' : undefined
      }
      maxWidthClass="max-w-xl"
    >
      {mode === 'list' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {TICKET_FILTERS.map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setFilter(val)}
                  className={`rounded-full border px-3 py-1 text-[12px] font-semibold transition cursor-pointer ${
                    filter === val
                      ? 'border-[var(--primary)] bg-[var(--primary-container)] text-[var(--on-primary-container)]'
                      : 'border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setMode('create')}
              className="shrink-0 inline-flex items-center gap-1 rounded-[8px] bg-[#047857] px-3 py-2 text-[12px] font-bold text-white hover:bg-[#065F46] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Tiket Baru
            </button>
          </div>

          {loading ? (
            <div className="space-y-2">
              {[1, 2].map((i) => (
                <div key={i} className="h-20 animate-pulse rounded-[10px] bg-[var(--surface-muted)]" />
              ))}
            </div>
          ) : shown.length === 0 ? (
            <EmptyState
              icon={<Headphones className="h-6 w-6" />}
              title="Belum ada tiket"
              hint="Ada kendala? Tekan Tiket Baru untuk menghubungi admin."
            />
          ) : (
            <div className="space-y-2">
              {shown.map((t) => (
                <EntityTile
                  key={t.id}
                  icon={<Headphones className="h-5 w-5" />}
                  tone={ticketTone(t.status)}
                  title={t.subject}
                  subtitle={[
                    t.ticketNumber,
                    t.category?.name,
                    priorityLabel(t.priority),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                  meta={formatDateTime(t.createdAt)}
                  trailing={
                    <StatusPill
                      label={ticketLabel(t.status)}
                      tone={ticketTone(t.status)}
                    />
                  }
                  onClick={() => openDetail(t.id)}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {mode === 'create' && (
        <CreateTicketForm
          onCancel={() => setMode('list')}
          onCreated={() => {
            showToast('Tiket bantuan dikirim.');
            setMode('list');
            load();
          }}
        />
      )}

      {mode === 'detail' && activeTicket && (
        <TicketDetailView
          ticket={activeTicket}
          onBack={() => {
            setMode('list');
            load();
          }}
          onReplied={async () => {
            const refreshed = await agentApi.getTicketDetail(activeTicket.id);
            if (refreshed) setActiveTicket(refreshed);
          }}
        />
      )}
    </Modal>
  );
};

const PRIORITIES: Array<[TicketPriority, string]> = [
  ['LOW', 'Rendah'],
  ['MEDIUM', 'Sedang'],
  ['HIGH', 'Tinggi'],
  ['URGENT', 'Mendesak'],
];

const CreateTicketForm: React.FC<{
  onCancel: () => void;
  onCreated: () => void;
}> = ({ onCancel, onCreated }) => {
  const [categories, setCategories] = useState<TicketCategory[]>([]);
  const [categoryId, setCategoryId] = useState('');
  const [priority, setPriority] = useState<TicketPriority>('MEDIUM');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [locationTag, setLocationTag] = useState('');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsErr, setGpsErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    agentApi.getTicketCategories().then((cats) => {
      setCategories(cats);
      if (cats[0]) setCategoryId(cats[0].id);
    });
  }, []);

  const readGps = () => {
    if (!navigator.geolocation) {
      setGpsErr('Browser tidak mendukung GPS.');
      return;
    }
    setGpsLoading(true);
    setGpsErr(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setGpsLoading(false);
      },
      () => {
        setGpsErr('Tidak dapat membaca lokasi. Pastikan izin lokasi diaktifkan.');
        setGpsLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (subject.trim().length < 3) return setError('Judul minimal 3 karakter.');
    if (description.trim().length < 10)
      return setError('Jelaskan kendala minimal 10 karakter.');

    setBusy(true);
    try {
      await agentApi.createTicket({
        subject: subject.trim(),
        description: description.trim(),
        categoryId: categoryId || undefined,
        priority,
        latitude: coords?.lat,
        longitude: coords?.lng,
        locationTag: locationTag.trim() || undefined,
      });
      onCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengirim tiket.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3.5">
      <button
        type="button"
        onClick={onCancel}
        className="text-[12.5px] font-bold text-[var(--primary)] hover:underline cursor-pointer"
      >
        ← Kembali ke daftar tiket
      </button>

      {categories.length > 0 && (
        <div>
          <label className="mb-1 block text-[12.5px] font-semibold text-[var(--text)]">
            Kategori
          </label>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2.5 text-[13.5px] text-[var(--text)] outline-none focus:border-[var(--primary)]"
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      )}

      <div>
        <label className="mb-1 block text-[12.5px] font-semibold text-[var(--text)]">
          Prioritas
        </label>
        <div className="grid grid-cols-4 gap-1.5">
          {PRIORITIES.map(([val, lbl]) => (
            <button
              key={val}
              type="button"
              onClick={() => setPriority(val)}
              className={`rounded-[8px] border py-2 text-[12px] font-bold transition cursor-pointer ${
                priority === val
                  ? 'border-[var(--primary)] bg-[var(--primary-container)] text-[var(--on-primary-container)]'
                  : 'border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text)]'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="mb-1 block text-[12.5px] font-semibold text-[var(--text)]">
          Judul
        </label>
        <input
          type="text"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Ringkasan kendala"
          className="w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2.5 text-[13.5px] text-[var(--text)] outline-none focus:border-[var(--primary)]"
        />
      </div>

      <div>
        <label className="mb-1 block text-[12.5px] font-semibold text-[var(--text)]">
          Penjelasan kendala
        </label>
        <textarea
          rows={4}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Ceritakan detail kendala yang dialami..."
          className="w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2.5 text-[13.5px] text-[var(--text)] outline-none focus:border-[var(--primary)]"
        />
      </div>

      <div className="rounded-[10px] border border-[var(--border)] bg-[var(--surface-muted)] p-3 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[12.5px] font-semibold text-[var(--text)]">Lokasi</span>
          {coords ? (
            <span className="text-[12px] font-bold text-[#047857] dark:text-[#34D399]">
              {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
            </span>
          ) : (
            <button
              type="button"
              disabled={gpsLoading}
              onClick={readGps}
              className="inline-flex items-center gap-1 rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-1 text-[12px] font-semibold text-[var(--text)] cursor-pointer"
            >
              <MapPin className="h-3.5 w-3.5" />
              {gpsLoading ? 'Membaca GPS...' : 'Pakai lokasi saya'}
            </button>
          )}
        </div>
        {gpsErr && <p className="text-[12px] text-[#B91C1C]">{gpsErr}</p>}
        <input
          type="text"
          value={locationTag}
          onChange={(e) => setLocationTag(e.target.value)}
          placeholder="Keterangan lokasi (opsional)"
          className="w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-[13px] text-[var(--text)] outline-none focus:border-[var(--primary)]"
        />
      </div>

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
        {busy ? 'Mengirim...' : 'Kirim Tiket'}
      </button>
    </form>
  );
};

const TicketDetailView: React.FC<{
  ticket: Ticket;
  onBack: () => void;
  onReplied: () => void;
}> = ({ ticket, onBack, onReplied }) => {
  const [reply, setReply] = useState('');
  const [sending, setSending] = useState(false);
  const closed = ticket.status.toUpperCase() === 'CLOSED';

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const txt = reply.trim();
    if (!txt) return;
    setSending(true);
    try {
      await agentApi.replyTicket(ticket.id, txt);
      setReply('');
      await onReplied();
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="text-[12.5px] font-bold text-[var(--primary)] hover:underline cursor-pointer"
        >
          ← Semua tiket
        </button>
        <div className="flex items-center gap-2">
          <span className="text-[12px] text-[var(--text-muted)]">{ticket.ticketNumber}</span>
          <StatusPill label={ticketLabel(ticket.status)} tone={ticketTone(ticket.status)} />
        </div>
      </div>

      <div className="rounded-[10px] border border-[var(--border)] bg-[var(--surface-muted)] p-3.5 text-[13px] text-[var(--text)]">
        <p className="whitespace-pre-wrap">{ticket.description}</p>
        {(ticket.locationTag || ticket.latitude) && (
          <div className="mt-2 flex items-center gap-1.5 text-[12px] text-[var(--text-muted)]">
            <MapPin className="h-3.5 w-3.5" />
            <span>{ticket.locationTag || `${ticket.latitude}, ${ticket.longitude}`}</span>
          </div>
        )}
      </div>

      <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
        {ticket.messages.map((m) => {
          const isMe = m.senderType.toUpperCase() === 'CUSTOMER';
          return (
            <div key={m.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[85%] rounded-[10px] px-3.5 py-2.5 text-[13px] ${
                  isMe
                    ? 'bg-[var(--primary-container)] text-[var(--on-primary-container)]'
                    : 'bg-[var(--surface-muted)] text-[var(--text)]'
                }`}
              >
                <p className="whitespace-pre-wrap">{m.message}</p>
                <div className="mt-1 text-[11px] opacity-75">
                  {isMe ? 'Anda' : 'Admin'} · {formatDateTime(m.createdAt)}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {!closed && (
        <form onSubmit={send} className="flex items-center gap-2 pt-1">
          <input
            type="text"
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            placeholder="Tulis balasan"
            className="flex-1 rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2.5 text-[13.5px] text-[var(--text)] outline-none focus:border-[var(--primary)]"
          />
          <button
            type="submit"
            disabled={sending || !reply.trim()}
            className="flex h-10 w-10 items-center justify-center rounded-[8px] bg-[#047857] text-white hover:bg-[#065F46] disabled:opacity-50 cursor-pointer"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      )}
    </div>
  );
};
