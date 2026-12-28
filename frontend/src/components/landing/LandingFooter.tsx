import React, { useState } from 'react';
import { ArrowRight, ArrowUp } from 'lucide-react';
import { useAnalyticsStore } from '../../store/useAnalyticsStore';
import { useBillingStore } from '../../store/useBillingStore';
import { useT } from '../../store/useLanguageStore';
import { MakonSenseWordmark } from '../brand/MakonSenseWordmark';
import { MorphAnchor } from './MorphObject';
import { LegalModal, type LegalDocType } from './LegalModal';

interface FooterLinkItem {
  label: string;
  href?: string;
  action?: () => void;
}

interface FooterGroup {
  title: string;
  items: FooterLinkItem[];
}

export const LandingFooter: React.FC = () => {
  const { setCurrentView, setSelectedCoords, generateAuditReport } = useAnalyticsStore();
  const { openDemoModal } = useBillingStore();
  const { t } = useT();
  const [mousePos, setMousePos] = useState({ x: 0, y: 0, active: false });
  const [legalDoc, setLegalDoc] = useState<LegalDocType>(null);

  const footerGroups: FooterGroup[] = [
    {
      title: 'Mahsulot',
      items: [
        { label: 'MakonScore', href: '#features' },
        { label: 'PDF Audit', action: () => generateAuditReport() },
        { label: 'Tariflar', href: '#pricing' },
        { label: 'B2B Demo', action: () => openDemoModal('pro_monthly') },
      ],
    },
    {
      title: 'Hududlar',
      items: [
        {
          label: 'Toshkent',
          action: () => {
            setSelectedCoords({ latitude: 41.3123, longitude: 69.2797 });
            setCurrentView('app');
          },
        },
        {
          label: 'Samarqand',
          action: () => {
            setSelectedCoords({ latitude: 39.6542, longitude: 66.9597 });
            setCurrentView('app');
          },
        },
        {
          label: "Farg'ona",
          action: () => {
            setSelectedCoords({ latitude: 40.3842, longitude: 71.7843 });
            setCurrentView('app');
          },
        },
        {
          label: 'Buxoro',
          action: () => {
            setSelectedCoords({ latitude: 39.7747, longitude: 64.4286 });
            setCurrentView('app');
          },
        },
      ],
    },
    {
      title: 'Kompaniya',
      items: [
        { label: 'Haqimizda', href: '#benefits' },
        { label: 'Jarayon', href: '#how-it-works' },
        { label: 'Yechimlar', href: '#solutions' },
        { label: 'Savollar (FAQ)', href: '#faq' },
      ],
    },
  ];

  const handleLaunch = () => {
    setSelectedCoords({ latitude: 41.3123, longitude: 69.2797 });
    setCurrentView('app');
  };

  const handleLinkClick = (e: React.MouseEvent, item: FooterLinkItem) => {
    if (item.action) {
      e.preventDefault();
      item.action();
    } else if (item.href && item.href.startsWith('#')) {
      e.preventDefault();
      const el = document.querySelector(item.href);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setMousePos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      active: true,
    });
  };

  const handleMouseLeave = () => {
    setMousePos((prev) => ({ ...prev, active: false }));
  };

  return (
    <footer className="select-none">

      {/* Final CTA Card */}
      <div className="max-w-7xl mx-auto px-6 lg:px-8 pt-20 pb-16">
        <div className="p-8 sm:p-14 rounded-3xl bg-[#F5F6F5]/95 dark:bg-[#111315] border border-black/[0.08] dark:border-white/[0.08] grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div>
            <span className="font-mono text-xs tracking-[0.18em] uppercase text-neutral-500 dark:text-neutral-400 font-semibold">
              Bepul boshlang
            </span>
            <h2 className="mt-4 text-3xl sm:text-4xl lg:text-[46px] font-bold tracking-[-0.03em] leading-[1.12] text-[#111111] dark:text-[#FDFDFD]">
              Manzilingiz qanchalik{' '}
              <span className="text-[#0E9F6E]">daromadli?</span>
            </h2>
            <p className="mt-5 text-base text-neutral-600 dark:text-neutral-400 max-w-md leading-relaxed">
              Bir zumda bepul tekshiring — karta raqami va ro'yxatdan o'tish shart emas.
            </p>
          </div>

          <div className="lg:text-right space-y-3">
            <div className="flex flex-wrap lg:justify-end gap-3">
              <button
                type="button"
                onClick={() => openDemoModal('pro_monthly')}
                className="inline-flex items-center gap-2 px-6 py-4 rounded-full bg-black/[0.045] dark:bg-white/[0.07] hover:bg-black/[0.08] dark:hover:bg-white/[0.12] border border-black/[0.08] dark:border-white/[0.11] text-[#111111] dark:text-[#FDFDFD] text-sm sm:text-base font-semibold cursor-pointer transition-all duration-200 active:scale-[0.98]"
              >
                <span>B2B Demo so‘rash</span>
              </button>
              <button
                type="button"
                onClick={handleLaunch}
                className="group inline-flex items-center gap-2 px-8 py-4 rounded-full bg-[#111111] hover:bg-neutral-800 text-white dark:bg-[#FDFDFD] dark:hover:bg-neutral-200 dark:text-[#111111] text-sm sm:text-base font-semibold cursor-pointer transition-all duration-200 shadow-sm active:scale-[0.98]"
              >
                <span>Hisoblashni boshlash</span>
                <ArrowRight size={16} className="transition-transform duration-200 ease-out group-hover:translate-x-1" />
              </button>
            </div>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              524,000+ O'zbekiston binosi indekslangan · 14 hudud
            </p>
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* UNIFIED CREATIVE FOOTER UNIVERSE (Links + Wordmark merged) */}
      {/* Upward fading emerald background · Interactive mouse glow */}
      {/* ========================================================= */}
      <div
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className="relative overflow-hidden pt-14 sm:pt-20 pb-0 select-none group transition-colors duration-500"
      >


        {/* Interactive Mouse Reactive Spotlight Glow (Balanced 0.08 satin sheen) */}
        {mousePos.active && (
          <div
            className="pointer-events-none absolute -inset-px transition-opacity duration-300 z-10"
            style={{
              background: `radial-gradient(420px circle at ${mousePos.x}px ${mousePos.y}px, rgba(14, 159, 110, 0.08), transparent 68%)`,
            }}
          />
        )}

        {/* Links Grid */}
        <div className="relative z-20 max-w-7xl mx-auto px-6 lg:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_2fr] gap-10">
            {footerGroups.map((group) => (
              <div key={group.title}>
                <p className="font-mono text-[11px] tracking-[0.18em] uppercase text-neutral-800 dark:text-white font-bold mb-5">
                  {group.title}
                </p>
                <ul className="space-y-3">
                  {group.items.map((link) => (
                    <li key={link.label}>
                      {link.href ? (
                        <a
                          href={link.href}
                          onClick={(e) => handleLinkClick(e, link)}
                          className="text-sm text-neutral-700 hover:text-neutral-950 dark:text-neutral-300 dark:hover:text-white font-medium transition-colors duration-150 cursor-pointer"
                        >
                          {link.label}
                        </a>
                      ) : (
                        <button
                          onClick={(e) => handleLinkClick(e, link)}
                          className="text-sm text-neutral-700 hover:text-neutral-950 dark:text-neutral-300 dark:hover:text-white font-medium transition-colors duration-150 cursor-pointer text-left"
                        >
                          {link.label}
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}

            {/* Brand column */}
            <div className="col-span-2 lg:col-span-1">
              <div className="flex items-center gap-2.5 mb-4">
                <img
                  src="/brand/logo_icon.png"
                  alt="MakonSense"
                  className="w-7 h-7 object-contain dark:hidden"
                />
                <img
                  src="/brand/logo_icon_white.png"
                  alt="MakonSense"
                  className="w-7 h-7 object-contain hidden dark:block"
                />
                <span className="font-bold text-neutral-900 dark:text-white text-base tracking-tight">
                  MakonSense
                </span>
              </div>
              <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed max-w-xs font-normal">
                O'zbekiston uchun fazoviy intellekt va joylashuv tahlili platformasi.
              </p>
            </div>
          </div>

          {/* Metadata, Legal Links & Back to top Row */}
          <div className="mt-12 sm:mt-16 pt-6 border-t border-black/[0.05] dark:border-white/[0.08] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-neutral-600 dark:text-neutral-400">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <p className="font-normal tracking-wide">
                © 2026 MakonSense. Barcha huquqlar himoyalangan.
              </p>
              <button
                type="button"
                onClick={() => setLegalDoc('offer')}
                className="text-neutral-600 hover:text-neutral-950 dark:text-neutral-400 dark:hover:text-white underline-offset-4 hover:underline cursor-pointer"
              >
                {t.legalOffer}
              </button>
              <button
                type="button"
                onClick={() => setLegalDoc('privacy')}
                className="text-neutral-600 hover:text-neutral-950 dark:text-neutral-400 dark:hover:text-white underline-offset-4 hover:underline cursor-pointer"
              >
                {t.legalPrivacy}
              </button>
            </div>

            <div className="flex items-center gap-6">
              <span className="hidden sm:inline-flex items-center font-mono text-[11px] text-neutral-700 dark:text-neutral-300">
                O'zbekiston · 14 hudud · 524,476+ bino
              </span>

              <button
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="inline-flex items-center gap-1.5 text-xs text-neutral-700 hover:text-neutral-950 dark:text-neutral-300 dark:hover:text-white transition-colors duration-200 cursor-pointer group/btn"
              >
                <span>{t.footerBackTop}</span>
                <ArrowUp className="w-3.5 h-3.5 transition-transform duration-200 group-hover/btn:-translate-y-0.5" />
              </button>
            </div>
          </div>
          <LegalModal doc={legalDoc} onClose={() => setLegalDoc(null)} />
        </div>

        {/* Full-bleed Monumental Vector Wordmark Logo (100% full screen width, bottom 25% submerged) */}
        <div
          className="relative z-20 w-full overflow-hidden select-none pointer-events-none mt-10 sm:mt-16 flex items-start justify-center"
          style={{ aspectRatio: '972 / 92.25' }}
        >
          {/* Mathematical SVG Vector Wordmark & 3D Morph Anchor Container */}
          <div
            id="makonsense-wordmark-container"
            className="absolute top-0 left-0 w-full"
          >
            <MakonSenseWordmark
              id="makonsense-wordmark-svg"
              className="w-full h-auto block select-none pointer-events-none text-neutral-900 dark:text-white opacity-28 dark:opacity-44 transition-opacity duration-500"
            />
            <MorphAnchor
              shape="wordmark"
              className="absolute inset-0 w-full h-full"
            />
          </div>
        </div>
      </div>

    </footer>
  );
};

export default LandingFooter;
