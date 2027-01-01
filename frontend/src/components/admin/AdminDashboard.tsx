import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  RefreshCw,
  Users,
  CreditCard,
  Inbox,
  FileCheck2,
  ShieldAlert,
  CheckCircle2,
  Phone,
  MapPin,
} from 'lucide-react';
import { apiRequest, ApiError } from '../../utils/apiClient';
import { useAnalyticsStore } from '../../store/useAnalyticsStore';
import { useAuthStore } from '../../store/useAuthStore';
import { MakonWaveLoader } from '../ui/MakonLoader';

interface AdminOverview {
  kpis: {
    total_users: number;
    pro_users: number;
    enterprise_users: number;
    total_leads: number;
    new_leads: number;
    total_orders: number;
    paid_orders: number;
    pending_orders: number;
    total_revenue_uzs: number;
    total_saved_locations: number;
    total_audit_reports: number;
    osm_cache_entries: number;
  };
  top_districts: Array<{ district: string; count: number }>;
  category_breakdown: Array<{ category: string; count: number }>;
}

interface AdminLead {
  id: string;
  name: string;
  phone: string;
  company_name?: string | null;
  business_category: string;
  city: string;
  plan_interest: string;
  message?: string | null;
  source: string;
  status: 'new' | 'contacted' | 'pilot' | 'won' | 'lost';
  created_at: string;
}

interface AdminOrder {
  order_id: string;
  user_id?: string | null;
  plan_id: string;
  provider: string;
  amount_uzs: number;
  amount_usd: number;
  status: string;
  payer_name?: string | null;
  payer_phone?: string | null;
  created_at: string;
  paid_at?: string | null;
}

interface AdminUser {
  id: string;
  name: string;
  emailOrPhone: string;
  businessCategory: string;
  role: string;
  plan: 'free' | 'pro' | 'enterprise';
  createdAt: string;
}

type AdminTab = 'leads' | 'orders' | 'users';

export const AdminDashboard: React.FC = () => {
  const { setCurrentView } = useAnalyticsStore();
  const { user, isAuthenticated, isGuest } = useAuthStore();

  const [activeTab, setActiveTab] = useState<AdminTab>('leads');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [leads, setLeads] = useState<AdminLead[]>([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ov, ld, ord, usr] = await Promise.all([
        apiRequest<AdminOverview>('/api/v1/admin/overview'),
        apiRequest<AdminLead[]>('/api/v1/admin/leads'),
        apiRequest<AdminOrder[]>('/api/v1/admin/orders'),
        apiRequest<AdminUser[]>('/api/v1/admin/users'),
      ]);
      setOverview(ov);
      setLeads(ld);
      setOrders(ord);
      setUsers(usr);
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        setError(
          'Admin ruxsati talab qilinadi. Server .env faylida ADMIN_IDENTIFIERS ga o‘z email/telefoningizni kiriting va qayta kiring.'
        );
      } else {
        setError('Backend bilan aloqa o‘rnatilmadi. Server ishlayotganini tekshiring.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated && !isGuest) {
      loadAll();
    } else {
      setLoading(false);
      setError('Admin panelini ko‘rish uchun avval hisobingizga kiring.');
    }
  }, [isAuthenticated, isGuest, loadAll]);

  const handleLeadStatus = async (leadId: string, status: AdminLead['status']) => {
    setBusyId(leadId);
    try {
      await apiRequest(`/api/v1/admin/leads/${leadId}`, {
        method: 'PATCH',
        body: { status },
      });
      setLeads((prev) => prev.map((l) => (l.id === leadId ? { ...l, status } : l)));
      loadAll();
    } finally {
      setBusyId(null);
    }
  };

  const handleApproveOrder = async (orderId: string) => {
    setBusyId(orderId);
    try {
      await apiRequest(`/api/v1/admin/orders/${orderId}/mark-paid`, {
        method: 'POST',
      });
      loadAll();
    } finally {
      setBusyId(null);
    }
  };

  const handleUserPlan = async (userId: string, plan: AdminUser['plan']) => {
    setBusyId(userId);
    try {
      await apiRequest(`/api/v1/admin/users/${userId}/plan`, {
        method: 'PATCH',
        body: { plan },
      });
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, plan } : u)));
      loadAll();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F6F5] dark:bg-[#0A0B0D] text-[#111312] dark:text-[#FAFAFA] px-4 py-6 md:px-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Top Bar */}
        <header className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-black/[0.08] dark:border-white/[0.08]">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setCurrentView('app')}
              className="press-scale h-9 px-3 rounded-xl bg-white dark:bg-[#141619] border border-black/[0.08] dark:border-white/[0.1] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Xarita</span>
            </button>
            <div>
              <h1 className="text-base md:text-lg font-bold tracking-[-0.02em]">
                MakonSense Founder Control Room
              </h1>
              <p className="text-xs text-[#6B726E] dark:text-[#8E9399]">
                B2B leadlar, Click/Payme buyurtmalari va pilot mijozlar boshqaruvi
                {user?.emailOrPhone ? ` · ${user.emailOrPhone}` : ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={loadAll}
            disabled={loading}
            className="press-scale h-9 px-3.5 rounded-xl bg-[#111312] dark:bg-[#F4F4F5] text-white dark:text-[#0A0B0C] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            {loading ? <MakonWaveLoader /> : <RefreshCw className="w-3.5 h-3.5" />}
            <span>Yangilash</span>
          </button>
        </header>

        {/* Access / Error Gate */}
        {error && (
          <div className="rounded-2xl bg-white dark:bg-[#141619] border border-rose-500/30 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <ShieldAlert className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="text-sm font-bold">Kirish cheklangan</div>
                <p className="text-xs text-[#5C635F] dark:text-[#9CA3AF] max-w-xl leading-relaxed">
                  {error}
                </p>
              </div>
            </div>
            {(!isAuthenticated || isGuest) && (
              <button
                type="button"
                onClick={() => setCurrentView('auth')}
                className="press-scale h-9 px-4 rounded-xl bg-[#111312] dark:bg-[#F4F4F5] text-white dark:text-[#0A0B0C] text-xs font-semibold shrink-0 cursor-pointer"
              >
                Kirish sahifasi
              </button>
            )}
          </div>
        )}

        {/* KPI Cards */}
        {overview && !error && (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                {
                  label: 'Foydalanuvchilar',
                  value: overview.kpis.total_users.toLocaleString(),
                  sub: `${overview.kpis.pro_users} Pro · ${overview.kpis.enterprise_users} Enterprise`,
                  icon: <Users className="w-4 h-4 text-[#0E9F6E]" />,
                },
                {
                  label: 'Tasdiqlangan tushum',
                  value: `${(overview.kpis.total_revenue_uzs / 1_000_000).toFixed(2)}M`,
                  sub: `${overview.kpis.paid_orders} to‘langan · ${overview.kpis.pending_orders} kutilmoqda (UZS)`,
                  icon: <CreditCard className="w-4 h-4 text-[#0E9F6E]" />,
                },
                {
                  label: 'B2B Demo Leadlar',
                  value: overview.kpis.total_leads.toLocaleString(),
                  sub: `${overview.kpis.new_leads} ta yangi javob kutmoqda`,
                  icon: <Inbox className="w-4 h-4 text-amber-500" />,
                },
                {
                  label: 'Audit & Fazoviy Kesh',
                  value: overview.kpis.total_audit_reports.toLocaleString(),
                  sub: `${overview.kpis.total_saved_locations} saqlangan · ${overview.kpis.osm_cache_entries} OSM kesh`,
                  icon: <FileCheck2 className="w-4 h-4 text-[#6B726E] dark:text-[#9CA3AF]" />,
                },
              ].map((card) => (
                <div
                  key={card.label}
                  className="rounded-2xl bg-white dark:bg-[#141619] border border-black/[0.07] dark:border-white/[0.08] p-4 space-y-2 shadow-sm"
                >
                  <div className="flex items-center justify-between text-xs text-[#6B726E] dark:text-[#8E9399]">
                    <span>{card.label}</span>
                    {card.icon}
                  </div>
                  <div className="text-2xl font-extrabold font-mono tabular-nums tracking-tight">
                    {card.value}
                  </div>
                  <div className="text-[11px] text-[#6B726E] dark:text-[#9CA3AF] truncate">
                    {card.sub}
                  </div>
                </div>
              ))}
            </div>

            {/* Top Searched Districts Bar */}
            {overview.top_districts.length > 0 && (
              <div className="rounded-2xl bg-white dark:bg-[#141619] border border-black/[0.07] dark:border-white/[0.08] p-4 flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold inline-flex items-center gap-1.5 mr-2">
                  <MapPin className="w-3.5 h-3.5 text-[#0E9F6E]" />
                  <span>Eng ko‘p saqlangan tumanlar:</span>
                </span>
                {overview.top_districts.map((d) => (
                  <span
                    key={d.district}
                    className="px-2.5 py-1 rounded-full bg-black/[0.04] dark:bg-white/[0.06] text-[11px] font-mono"
                  >
                    {d.district} · <strong>{d.count}</strong>
                  </span>
                ))}
              </div>
            )}

            {/* Tabs */}
            <div className="inline-flex p-1 rounded-full bg-black/[0.05] dark:bg-[#141619] border border-black/[0.06] dark:border-white/[0.08]">
              {[
                { id: 'leads' as AdminTab, label: `B2B Leadlar (${leads.length})` },
                { id: 'orders' as AdminTab, label: `To‘lovlar (${orders.length})` },
                { id: 'users' as AdminTab, label: `Foydalanuvchilar (${users.length})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                    activeTab === tab.id
                      ? 'bg-[#111312] text-white dark:bg-[#F4F4F5] dark:text-[#0A0B0C] shadow-sm'
                      : 'text-[#5C635F] dark:text-[#9CA3AF] hover:text-[#111312] dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* TAB 1: LEADS */}
            {activeTab === 'leads' && (
              <div className="rounded-2xl bg-white dark:bg-[#141619] border border-black/[0.07] dark:border-white/[0.08] overflow-hidden">
                {leads.length === 0 ? (
                  <div className="p-8 text-center text-xs text-[#6B726E]">
                    Hozircha B2B leadlar yo‘q. Landing sahifadagi demo shaklidan kelgan arizalar shu yerda chiqadi.
                  </div>
                ) : (
                  <div className="divide-y divide-black/[0.06] dark:divide-white/[0.07]">
                    {leads.map((lead) => (
                      <div
                        key={lead.id}
                        className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold">{lead.name}</span>
                            {lead.company_name && (
                              <span className="text-xs text-[#6B726E] dark:text-[#9CA3AF]">
                                · {lead.company_name}
                              </span>
                            )}
                            <span className="px-2 py-0.5 rounded-full bg-black/[0.05] dark:bg-white/[0.08] text-[10px] font-mono">
                              {lead.plan_interest}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-3 text-xs text-[#5C635F] dark:text-[#9CA3AF]">
                            <a
                              href={`tel:${lead.phone}`}
                              className="inline-flex items-center gap-1 font-mono text-[#0E9F6E] hover:underline"
                            >
                              <Phone className="w-3 h-3" />
                              {lead.phone}
                            </a>
                            <span>{lead.city}</span>
                            <span>{lead.business_category}</span>
                            <span className="font-mono text-[10.5px]">{lead.id}</span>
                          </div>
                          {lead.message && (
                            <p className="text-xs text-[#3F4542] dark:text-[#D4D4D8] pt-0.5">
                              “{lead.message}”
                            </p>
                          )}
                        </div>

                        <select
                          aria-label="Lead holati"
                          disabled={busyId === lead.id}
                          value={lead.status}
                          onChange={(e) =>
                            handleLeadStatus(lead.id, e.target.value as AdminLead['status'])
                          }
                          className="h-8 px-2.5 rounded-xl bg-black/[0.04] dark:bg-white/[0.06] border border-black/[0.08] dark:border-white/[0.1] text-xs font-semibold cursor-pointer shrink-0"
                        >
                          <option value="new">Yangi</option>
                          <option value="contacted">Bog‘lanildi</option>
                          <option value="pilot">Pilotda</option>
                          <option value="won">Mijoz bo‘ldi</option>
                          <option value="lost">Rad etildi</option>
                        </select>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: ORDERS */}
            {activeTab === 'orders' && (
              <div className="rounded-2xl bg-white dark:bg-[#141619] border border-black/[0.07] dark:border-white/[0.08] overflow-hidden">
                {orders.length === 0 ? (
                  <div className="p-8 text-center text-xs text-[#6B726E]">
                    Hozircha to‘lov buyurtmalari yo‘q.
                  </div>
                ) : (
                  <div className="divide-y divide-black/[0.06] dark:divide-white/[0.07]">
                    {orders.map((ord) => (
                      <div
                        key={ord.order_id}
                        className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-bold">{ord.order_id}</span>
                            <span className="px-2 py-0.5 rounded-md bg-black/[0.05] dark:bg-white/[0.08] text-[10px] font-mono uppercase">
                              {ord.provider}
                            </span>
                            <span className="text-xs font-semibold">{ord.plan_id}</span>
                          </div>
                          <div className="text-xs text-[#5C635F] dark:text-[#9CA3AF] font-mono">
                            {ord.amount_uzs.toLocaleString()} UZS (${ord.amount_usd})
                            {ord.payer_name ? ` · ${ord.payer_name}` : ''}
                            {ord.payer_phone ? ` (${ord.payer_phone})` : ''}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {ord.status === 'paid' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#0E9F6E]/[0.14] text-[#057A55] dark:text-[#34D399] text-xs font-semibold">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              To‘langan
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={busyId === ord.order_id}
                              onClick={() => handleApproveOrder(ord.order_id)}
                              className="press-scale h-8 px-3 rounded-xl bg-[#0E9F6E] hover:bg-[#0B875D] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                            >
                              Tasdiqlash (Paid)
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: USERS */}
            {activeTab === 'users' && (
              <div className="rounded-2xl bg-white dark:bg-[#141619] border border-black/[0.07] dark:border-white/[0.08] overflow-hidden">
                {users.length === 0 ? (
                  <div className="p-8 text-center text-xs text-[#6B726E]">
                    Ro‘yxatdan o‘tgan foydalanuvchilar yo‘q.
                  </div>
                ) : (
                  <div className="divide-y divide-black/[0.06] dark:divide-white/[0.07]">
                    {users.map((u) => (
                      <div
                        key={u.id}
                        className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-0.5">
                          <div className="text-sm font-bold">
                            {u.name}{' '}
                            <span className="text-xs font-normal text-[#6B726E] dark:text-[#9CA3AF]">
                              ({u.businessCategory})
                            </span>
                          </div>
                          <div className="text-xs font-mono text-[#5C635F] dark:text-[#9CA3AF]">
                            {u.emailOrPhone} · {u.role}
                          </div>
                        </div>

                        <select
                          aria-label="Foydalanuvchi tarifi"
                          disabled={busyId === u.id}
                          value={u.plan}
                          onChange={(e) =>
                            handleUserPlan(u.id, e.target.value as AdminUser['plan'])
                          }
                          className="h-8 px-2.5 rounded-xl bg-black/[0.04] dark:bg-white/[0.06] border border-black/[0.08] dark:border-white/[0.1] text-xs font-semibold cursor-pointer shrink-0"
                        >
                          <option value="free">Free</option>
                          <option value="pro">Pro (Pilot / Paid)</option>
                          <option value="enterprise">Enterprise</option>
                        </select>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
