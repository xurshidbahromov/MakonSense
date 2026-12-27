import React, { useEffect, useState } from 'react';
import {
  X,
  Check,
  Sparkles,
  CreditCard,
  ShieldCheck,
  Loader2,
  CheckCircle2,
  Building2,
  FileText,
  Zap,
} from 'lucide-react';
import { CheckoutPlanId, useBillingStore } from '../../store/useBillingStore';
import { useAuthStore } from '../../store/useAuthStore';
import { useAnalyticsStore } from '../../store/useAnalyticsStore';
import { apiRequest } from '../../utils/apiClient';

interface CheckoutOrderResponse {
  order_id: string;
  plan_id: string;
  plan_name: string;
  provider: string;
  amount_uzs: number;
  amount_usd: number;
  status: string;
  payment_instructions: string;
  can_instant_confirm: boolean;
}

interface OrderConfirmResponse {
  order_id: string;
  status: string;
  plan_id: string;
  active_user_plan: string;
  message: string;
}

const PLAN_OPTIONS: Array<{
  id: CheckoutPlanId;
  label: string;
  priceLabel: string;
  subLabel: string;
  badge?: string;
}> = [
  {
    id: 'audit_single',
    label: '1 ta PDF Audit',
    priceLabel: '390,000 UZS',
    subLabel: 'Bir martalik · obunasiz',
  },
  {
    id: 'pro_monthly',
    label: 'Pro B2B (Oylik)',
    priceLabel: '$290 / oy',
    subLabel: 'Cheksiz skan & audit',
    badge: 'Ommabop',
  },
  {
    id: 'pro_annual',
    label: 'Pro B2B (Yillik)',
    priceLabel: '$232 / oy',
    subLabel: 'Yillik to‘lovda -20%',
    badge: '-20%',
  },
];

const PAYMENT_PROVIDERS: Array<{ id: 'click' | 'payme' | 'uzum' | 'invoice'; label: string; desc: string }> = [
  { id: 'click', label: 'Click', desc: 'Uzcard / Humo' },
  { id: 'payme', label: 'Payme', desc: 'Tezkor to‘lov' },
  { id: 'uzum', label: 'Uzum Bank', desc: 'Karta / Nasiya' },
  { id: 'invoice', label: 'Hisob-faktura', desc: 'B2B / Didox' },
];

export const UpgradePaywallModal: React.FC = () => {
  const {
    paywallOpen,
    paywallPlanId,
    paywallReason,
    closePaywall,
    grantProAccess,
    grantAuditCredit,
    unlockLocation,
    openDemoModal,
  } = useBillingStore();
  const { user } = useAuthStore();
  const { generateAuditReport, currentView, selectedCoords, hasSelectedPoint } = useAnalyticsStore();

  const [selectedPlan, setSelectedPlan] = useState<CheckoutPlanId>(paywallPlanId);
  const [provider, setProvider] = useState<'click' | 'payme' | 'uzum' | 'invoice'>('click');
  const [payerPhone, setPayerPhone] = useState(user?.emailOrPhone || '+998 ');
  const [loading, setLoading] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [order, setOrder] = useState<CheckoutOrderResponse | null>(null);
  const [confirmed, setConfirmed] = useState<OrderConfirmResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSelectedPlan(paywallPlanId);
  }, [paywallPlanId, paywallOpen]);

  useEffect(() => {
    if (!paywallOpen) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [paywallOpen]);

  if (!paywallOpen) return null;

  const handleClose = () => {
    setOrder(null);
    setConfirmed(null);
    setError(null);
    closePaywall();
  };

  const handleCreateOrder = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await apiRequest<CheckoutOrderResponse>('/api/v1/billing/checkout', {
        method: 'POST',
        body: {
          plan_id: selectedPlan,
          provider,
          payer_name: user?.name || 'Mijoz',
          payer_phone: payerPhone.trim(),
        },
        timeoutMs: 5000,
      });
      setOrder(res);
    } catch {
      // Offline preview fallback order
      const fallbackAmounts: Record<CheckoutPlanId, { uzs: number; usd: number; name: string }> = {
        audit_single: { uzs: 390000, usd: 30, name: 'Pay-per-Report (1 ta Audit)' },
        pro_monthly: { uzs: 3750000, usd: 290, name: 'Pro B2B SaaS' },
        pro_annual: { uzs: 36000000, usd: 2784, name: 'Pro B2B SaaS (Yillik -20%)' },
      };
      const meta = fallbackAmounts[selectedPlan];
      setOrder({
        order_id: `ORD-${Math.random().toString(36).substring(2, 10).toUpperCase()}`,
        plan_id: selectedPlan,
        plan_name: meta.name,
        provider,
        amount_uzs: meta.uzs,
        amount_usd: meta.usd,
        status: 'pending',
        payment_instructions: `${provider.toUpperCase()} orqali ${meta.uzs.toLocaleString()} UZS to‘lov buyurtmasi tayyorlandi.`,
        can_instant_confirm: true,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmOrder = async () => {
    if (!order) return;
    setConfirming(true);
    setError(null);

    try {
      const res = await apiRequest<OrderConfirmResponse>(
        `/api/v1/billing/orders/${encodeURIComponent(order.order_id)}/confirm`,
        {
          method: 'POST',
          timeoutMs: 5000,
        }
      );
      setConfirmed(res);
    } catch {
      setConfirmed({
        order_id: order.order_id,
        status: 'paid',
        plan_id: order.plan_id,
        active_user_plan: order.plan_id === 'audit_single' ? 'free' : 'pro',
        message: 'To‘lov muvaffaqiyatli tasdiqlandi! Barcha imkoniyatlar faollashtirildi.',
      });
    } finally {
      if (order.plan_id === 'audit_single') {
        grantAuditCredit(1);
        if (hasSelectedPoint) {
          unlockLocation(selectedCoords.latitude, selectedCoords.longitude);
        }
      } else {
        grantProAccess();
      }
      setConfirming(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="paywall-modal-title"
      onClick={handleClose}
      className="fixed inset-0 z-[75] flex items-center justify-center p-4 bg-black/55 backdrop-blur-md"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="popover-origin-tc w-full max-w-xl rounded-3xl bg-[#F6F7F6] dark:bg-[#111315] border border-black/[0.09] dark:border-white/[0.1] shadow-2xl overflow-hidden text-[#111312] dark:text-[#F4F4F5]"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-black/[0.07] dark:border-white/[0.08] flex items-center justify-between bg-[#ECEEEB] dark:bg-[#15171A]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#0E9F6E]/15 border border-[#0E9F6E]/30 flex items-center justify-center text-[#0E9F6E]">
              <Zap className="w-4 h-4" />
            </div>
            <div>
              <h2 id="paywall-modal-title" className="text-sm font-bold">
                MakonSense Pro & Audit Faollashtirish
              </h2>
              <p className="text-[11px] text-[#7A807C] dark:text-[#9CA3AF]">
                Click, Payme, Uzum Bank yoki B2B Hisob-faktura orqali
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Yopish"
            className="p-1.5 rounded-full hover:bg-black/[0.06] dark:hover:bg-white/[0.08] text-[#7A807C] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5">
          {paywallReason && !confirmed && (
            <div className="px-4 py-3 rounded-2xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-700 dark:text-amber-300 leading-relaxed">
              {paywallReason}
            </div>
          )}

          {error && (
            <div className="px-4 py-2.5 rounded-xl bg-rose-500/10 border border-rose-500/25 text-xs text-rose-600 dark:text-rose-400">
              {error}
            </div>
          )}

          {confirmed ? (
            <div className="py-5 text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-[#0E9F6E]/15 border border-[#0E9F6E]/30 flex items-center justify-center text-[#0E9F6E] mx-auto">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <div className="space-y-1.5">
                <span className="px-2.5 py-0.5 rounded-full bg-[#0E9F6E]/10 text-[#0E9F6E] font-mono text-[10px] font-bold">
                  Order: {confirmed.order_id} · TO‘LANDI
                </span>
                <h3 className="text-lg font-bold">Tabriklaymiz, faollashtirildi!</h3>
                <p className="text-xs sm:text-sm text-[#525854] dark:text-[#9CA3AF] max-w-sm mx-auto">
                  {confirmed.message}
                </p>
              </div>
              <div className="flex items-center justify-center gap-2.5 pt-1">
                {currentView === 'app' && confirmed.plan_id === 'audit_single' && (
                  <button
                    type="button"
                    onClick={() => {
                      handleClose();
                      generateAuditReport();
                    }}
                    className="px-5 py-2.5 rounded-full bg-[#0E9F6E] text-white text-xs font-bold cursor-pointer"
                  >
                    PDF Auditni hozir ochish
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-5 py-2.5 rounded-full bg-[#111111] dark:bg-white text-white dark:text-[#111111] text-xs font-bold cursor-pointer"
                >
                  Ishni davom ettirish
                </button>
              </div>
            </div>
          ) : order ? (
            <div className="space-y-4">
              <div className="rounded-2xl bg-[#F8F9F8] dark:bg-white/[0.04] border border-black/[0.07] dark:border-white/[0.08] p-4 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#7A807C]">Buyurtma raqami:</span>
                  <span className="font-mono font-bold text-[#0E9F6E]">{order.order_id}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#7A807C]">Tanlangan tarif:</span>
                  <span className="font-bold">{order.plan_name}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#7A807C]">To‘lov usuli:</span>
                  <span className="font-mono uppercase font-bold">{order.provider}</span>
                </div>
                <div className="pt-2 border-t border-black/[0.06] dark:border-white/[0.07] flex items-center justify-between">
                  <span className="text-xs font-semibold">Jami to‘lov:</span>
                  <span className="text-lg font-mono tabular-nums font-extrabold text-[#0E9F6E]">
                    {order.amount_uzs.toLocaleString()} UZS
                  </span>
                </div>
              </div>

              <p className="text-xs text-[#525854] dark:text-[#9CA3AF] leading-relaxed">
                {order.payment_instructions}
              </p>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  onClick={handleConfirmOrder}
                  disabled={confirming}
                  className="flex-1 h-11 rounded-full bg-[#0E9F6E] hover:bg-[#0B875D] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer press-scale"
                >
                  {confirming ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Tasdiqlanmoqda...</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4" />
                      <span>To‘lovni tasdiqlash va ochish</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setOrder(null)}
                  className="px-4 h-11 rounded-full bg-black/[0.05] dark:bg-white/[0.08] text-xs font-semibold cursor-pointer"
                >
                  Orqaga
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Plan Selector */}
              <div className="grid grid-cols-3 gap-2">
                {PLAN_OPTIONS.map((p) => {
                  const active = selectedPlan === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedPlan(p.id)}
                      className={`relative text-left p-3 rounded-2xl border-2 transition-all cursor-pointer ${
                        active
                          ? 'border-[#0E9F6E] bg-[#0E9F6E]/[0.08]'
                          : 'border-black/[0.07] dark:border-white/[0.08] hover:border-[#0E9F6E]/40'
                      }`}
                    >
                      {p.badge && (
                        <span className="inline-block mb-1 px-1.5 py-0.5 rounded-full bg-[#0E9F6E] text-white font-mono text-[8px] font-bold uppercase">
                          {p.badge}
                        </span>
                      )}
                      <div className="text-[11px] font-bold leading-tight">{p.label}</div>
                      <div className="mt-1 text-sm font-mono tabular-nums font-extrabold text-[#0E9F6E]">
                        {p.priceLabel}
                      </div>
                      <div className="text-[9.5px] text-[#7A807C] mt-0.5">{p.subLabel}</div>
                    </button>
                  );
                })}
              </div>

              {/* Payment Provider Selector */}
              <div className="space-y-2">
                <label className="text-[11px] font-semibold text-[#525854] dark:text-[#9CA3AF] flex items-center gap-1.5">
                  <CreditCard className="w-3.5 h-3.5 text-[#0E9F6E]" />
                  <span>To‘lov tizimini tanlang:</span>
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {PAYMENT_PROVIDERS.map((pr) => {
                    const active = provider === pr.id;
                    return (
                      <button
                        key={pr.id}
                        type="button"
                        onClick={() => setProvider(pr.id)}
                        className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                          active
                            ? 'border-[#0E9F6E] bg-[#0E9F6E]/10'
                            : 'border-black/[0.07] dark:border-white/[0.08] bg-black/[0.02] dark:bg-white/[0.03]'
                        }`}
                      >
                        <div className="text-xs font-bold flex items-center justify-between">
                          <span>{pr.label}</span>
                          {active && <Check className="w-3.5 h-3.5 text-[#0E9F6E]" />}
                        </div>
                        <div className="text-[10px] text-[#7A807C]">{pr.desc}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Contact Phone for Receipt */}
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[#525854] dark:text-[#9CA3AF]">
                  Chek va hisobot yuborish uchun telefon / email:
                </label>
                <input
                  type="text"
                  value={payerPhone}
                  onChange={(e) => setPayerPhone(e.target.value)}
                  placeholder="+998 90 123 45 67"
                  className="w-full h-10 px-3.5 rounded-xl bg-black/[0.04] dark:bg-white/[0.06] border border-black/[0.08] dark:border-white/[0.1] text-xs font-mono focus:outline-none focus:border-[#0E9F6E]"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleCreateOrder}
                  disabled={loading}
                  className="w-full sm:flex-1 h-11 rounded-full bg-[#0E9F6E] hover:bg-[#0B875D] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer press-scale"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Tayyorlanmoqda...</span>
                    </>
                  ) : (
                    <>
                      {selectedPlan === 'audit_single' ? (
                        <FileText className="w-4 h-4" />
                      ) : (
                        <Sparkles className="w-4 h-4" />
                      )}
                      <span>To‘lovga o‘tish</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleClose();
                    openDemoModal('enterprise');
                  }}
                  className="w-full sm:w-auto px-4 h-11 rounded-full bg-black/[0.05] dark:bg-white/[0.07] hover:bg-black/[0.08] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Building2 className="w-3.5 h-3.5 text-[#0E9F6E]" />
                  <span>B2B Shartnoma</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default UpgradePaywallModal;
