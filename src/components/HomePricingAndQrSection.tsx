import React, { useEffect, useState } from 'react';
import { Check, Copy, ArrowRight } from 'lucide-react';
import type { Lang, UIStrings } from '../lib/i18n';
import type { BookingServiceType, SiteSettings } from '../lib/cmsTypes';
import { CatSealSquare } from './BrandMarks';

interface HomePricingAndQrSectionProps {
  lang: Lang;
  t: UIStrings;
  settings?: SiteSettings | null;
  onNavigate: (tab: 'single' | 'compatibility' | 'master') => void;
  onOpenConcierge: (prompt?: string) => void;
  onOpenBooking?: (serviceType?: BookingServiceType) => void;
}

function isSafeImageUrl(url: string | undefined): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  return (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    (trimmed.startsWith('/') && !trimmed.startsWith('//'))
  );
}

// Crisp, deterministic Neo-Chinese vector QR preview (fallback when no custom QR image URL is set)
function StyledQrMatrix({ accent }: { accent: string }) {
  const pattern = [
    '111110101011111',
    '100010010010001',
    '101010111010101',
    '100010100010001',
    '111110101011111',
    '000000010100000',
    '101101000110101',
    '010010000001010',
    '110101000101101',
    '000000101010010',
    '111110011011011',
    '100010100100100',
    '101010110011010',
    '100010001101001',
    '111110110100111',
  ];

  return (
    <div className="relative w-40 h-40 p-3 bg-[#FCFBF8] border border-[#DFD9CE] rounded-xl flex items-center justify-center">
      <svg viewBox="0 0 150 150" className="w-full h-full" aria-hidden="true">
        {pattern.map((row, r) =>
          row.split('').map((cell, c) => {
            if (r >= 6 && r <= 8 && c >= 6 && c <= 8) return null;
            if (cell !== '1') return null;
            const isCorner =
              (r < 5 && c < 5) || (r < 5 && c > 9) || (r > 9 && c < 5);
            return (
              <rect
                key={`${r}-${c}`}
                x={c * 10 + 1}
                y={r * 10 + 1}
                width={8}
                height={8}
                rx={1.5}
                fill={isCorner ? accent : '#1E1D1B'}
              />
            );
          })
        )}
      </svg>
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="p-1 bg-[#FCFBF8] rounded-md shadow-xs">
          <CatSealSquare className="w-6 h-6" />
        </div>
      </div>
    </div>
  );
}

export function HomePricingAndQrSection({
  lang,
  t,
  settings,
  onNavigate,
  onOpenConcierge,
  onOpenBooking,
}: HomePricingAndQrSectionProps) {
  const [channel, setChannel] = useState<'line' | 'wechat'>(lang === 'zh-CN' ? 'wechat' : 'line');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setChannel(lang === 'zh-CN' ? 'wechat' : 'line');
  }, [lang]);

  const baseContact = channel === 'line' ? t.contactQr.lineInfo : t.contactQr.wechatInfo;
  const activeHandle =
    channel === 'line'
      ? settings?.lineHandle || baseContact.handle
      : settings?.wechatHandle || baseContact.handle;
  const activeQrUrl =
    channel === 'line'
      ? settings?.lineQrUrl || '/assets/qr-line-song.png'
      : settings?.wechatQrUrl || '/assets/qr-wechat-song.png';
  const showRealQr = isSafeImageUrl(activeQrUrl) && !imgFailed[activeQrUrl || ''];
  const accentColor = channel === 'line' ? '#6B8874' : '#4E6174';

  const getTierPrice = (tierId: 'free' | 'compat' | 'master', fallback: string): string => {
    if (!settings || tierId === 'free') return fallback;
    if (lang === 'zh-CN') {
      return (tierId === 'compat' ? settings.priceCompatCn : settings.priceMasterCn) || fallback;
    }
    if (lang === 'ja-JP') {
      return (tierId === 'compat' ? settings.priceCompatJp : settings.priceMasterJp) || fallback;
    }
    return (tierId === 'compat' ? settings.priceCompatTw : settings.priceMasterTw) || fallback;
  };

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback ignored in restricted iframe contexts
    }
    setCopiedKey(text);
    window.setTimeout(() => setCopiedKey(null), 1800);
  };

  return (
    <div className="space-y-8 pt-4">
      {/* 1. Pricing Explanation Section */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#E0D9E5] pb-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-3 text-xs text-[#6B5A78]">
              <span className="font-mono tracking-widest">03</span>
              <span className="w-8 h-px bg-[#C3B5CE]" aria-hidden="true" />
              <span>{t.pricing.eyebrow.replace(/^03\s*·\s*/, '')}</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-serif font-semibold text-[#1E1D1B]">
              {t.pricing.title}
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-[#6A655D] max-w-md leading-relaxed">
            {t.pricing.subtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
          {t.pricing.tiers.map((tier) => (
            <div
              key={tier.id}
              className={`rounded-2xl border p-5 sm:p-6 flex flex-col justify-between space-y-6 transition-colors ${
                tier.featured
                  ? 'bg-gradient-to-b from-[#FCFBF8] to-[#F5F1F8]/65 border-[#7A6A87]/70'
                  : 'bg-[#FCFBF8] border-[#DFD9E3]'
              }`}
            >
              <div className="space-y-4">
                <div className="space-y-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-lg font-serif font-semibold text-[#1E1D1B]">{tier.name}</h3>
                    {tier.tag && (
                      <span className="text-xs font-medium text-[#B25749] whitespace-nowrap">
                        {tier.tag}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#6A655D] leading-relaxed">{tier.desc}</p>
                </div>

                <div className="flex items-baseline gap-1.5 pt-1 border-t border-[#EDE8DF]">
                  <span className="text-2xl sm:text-3xl font-mono font-medium tabular-nums text-[#1E1D1B]">
                    {getTierPrice(tier.id, tier.price)}
                  </span>
                  <span className="text-xs text-[#9A9389]">{tier.unit}</span>
                </div>

                <ul className="space-y-2.5 text-xs sm:text-sm text-[#3F3C36]">
                  {tier.features.map((feat, idx) => (
                    <li key={idx} className="flex items-start gap-2 leading-relaxed">
                      <Check className="w-4 h-4 text-[#6B8874] shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (tier.id === 'compat') onNavigate('compatibility');
                  else if (tier.id === 'master') onNavigate('master');
                  else onNavigate('single');
                }}
                className={`w-full h-11 px-4 rounded-xl text-xs sm:text-sm font-medium transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
                  tier.featured
                    ? 'bg-[#B25749] text-[#FCFBF8] hover:bg-[#9D4A3D]'
                    : tier.id === 'master'
                      ? 'bg-[#1E1D1B] text-[#FCFBF8] hover:bg-[#33312D]'
                      : 'border border-[#CFC7BA] bg-[#F6F3EC] text-[#1E1D1B] hover:bg-[#EDE8DF]'
                }`}
              >
                <span>{tier.cta}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* 2. WeChat / LINE QR Sliding Switcher Section (Inspired by ccziwei.com) */}
      <section className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 sm:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
          {/* Left Editorial Intro & Sliding Toggle */}
          <div className="lg:col-span-7 space-y-5">
            <div className="space-y-1.5">
              <div className="text-xs font-display tracking-[0.2em] text-[#9A9389]">
                {t.contactQr.eyebrow}
              </div>
              <h2 className="text-xl sm:text-2xl font-serif font-semibold text-[#1E1D1B]">
                {t.contactQr.title}
              </h2>
              <p className="text-xs sm:text-sm text-[#6A655D] leading-relaxed max-w-xl">
                {t.contactQr.subtitle}
              </p>
            </div>

            {/* Tactile Sliding Pill Toggle: LINE ⇄ WeChat */}
            <div className="inline-block w-full sm:w-auto">
              <div
                role="tablist"
                aria-label="Contact channel switcher"
                className="relative grid grid-cols-2 p-1 rounded-full bg-[#EDE8DF] border border-[#DFD9CE] w-full sm:w-[300px]"
              >
                {/* Sliding thumb indicator */}
                <span
                  aria-hidden="true"
                  className={`absolute top-1 bottom-1 w-[calc(50%-4px)] rounded-full bg-[#FCFBF8] shadow-xs transition-transform duration-200 ease-out ${
                    channel === 'line' ? 'translate-x-0' : 'translate-x-full'
                  }`}
                />
                <button
                  type="button"
                  role="tab"
                  aria-selected={channel === 'line'}
                  onClick={() => setChannel('line')}
                  className={`relative z-10 h-10 text-xs sm:text-sm font-medium rounded-full transition-colors whitespace-nowrap ${
                    channel === 'line' ? 'text-[#1E1D1B]' : 'text-[#6A655D] hover:text-[#1E1D1B]'
                  }`}
                >
                  {t.contactQr.tabs.line}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={channel === 'wechat'}
                  onClick={() => setChannel('wechat')}
                  className={`relative z-10 h-10 text-xs sm:text-sm font-medium rounded-full transition-colors whitespace-nowrap ${
                    channel === 'wechat' ? 'text-[#1E1D1B]' : 'text-[#6A655D] hover:text-[#1E1D1B]'
                  }`}
                >
                  {t.contactQr.tabs.wechat}
                </button>
              </div>
            </div>

            {/* Active Channel Details */}
            <div className="space-y-2.5 pt-1">
              <div className="text-base font-serif font-semibold text-[#1E1D1B]">
                {baseContact.headline}
              </div>
              <p className="text-xs sm:text-sm text-[#4A463F] leading-relaxed">
                {baseContact.desc}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                {onOpenBooking && (
                  <button
                    type="button"
                    onClick={() => onOpenBooking('annual_consult')}
                    className="h-10 px-4 rounded-lg bg-[#B25749] text-[#FCFBF8] hover:bg-[#9D4A3D] text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <span>
                      {lang === 'ja-JP'
                        ? 'オンライン予約フォーム'
                        : lang === 'zh-TW'
                          ? '填寫線上預約單'
                          : '填写在线预约单'}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleCopy(activeHandle)}
                  className="h-10 px-4 rounded-lg border border-[#CFC7BA] bg-[#F6F3EC] hover:bg-[#EDE8DF] text-xs font-mono text-[#1E1D1B] inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                >
                  <span>{activeHandle}</span>
                  <Copy className="w-3.5 h-3.5 text-[#6A655D]" />
                  <span className="font-sans text-[#B25749]">
                    {copiedKey === activeHandle ? t.contactQr.copied : baseContact.copyLabel}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenConcierge()}
                  className="h-10 px-3 rounded-lg text-xs font-medium text-[#6A655D] hover:text-[#1E1D1B] underline underline-offset-4 transition-colors whitespace-nowrap"
                >
                  {t.master.askMaster}
                </button>
              </div>

              <div className="text-[11px] text-[#9A9389] pt-1">
                {lang !== 'ja-JP' && settings?.hoursNote?.trim()
                  ? settings.hoursNote.trim()
                  : t.contactQr.hoursNote}
              </div>
            </div>
          </div>

          {/* Right QR Code Display Card */}
          <div className="lg:col-span-5 flex flex-col items-center justify-center p-5 rounded-xl bg-[#F6F3EC]/85 border border-[#E5DFD5] space-y-3 text-center">
            {showRealQr && activeQrUrl ? (
              <div className="w-48 h-48 rounded-2xl overflow-hidden shadow-[0_10px_28px_-14px_rgba(30,29,27,0.22)]">
                <img
                  src={activeQrUrl}
                  alt={`${channel === 'line' ? 'LINE' : 'WeChat'} QR`}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setImgFailed((prev) => ({ ...prev, [activeQrUrl]: true }))
                  }
                  className="w-full h-full object-contain"
                />
              </div>
            ) : (
              <StyledQrMatrix accent={accentColor} />
            )}
            <div className="space-y-1">
              <div className="text-xs font-medium text-[#1E1D1B]">
                {channel === 'line' ? t.contactQr.tabs.line : t.contactQr.tabs.wechat} · {activeHandle}
              </div>
              <div className="text-[11px] text-[#6A655D]">{baseContact.scanHint}</div>
              {showRealQr && activeQrUrl && (
                <a
                  href={activeQrUrl}
                  download={channel === 'line' ? 'tokineko-line-qr.png' : 'tokineko-wechat-qr.png'}
                  className="inline-block pt-0.5 text-[11px] text-[#B25749] hover:underline underline-offset-4"
                >
                  {lang === 'ja-JP'
                    ? 'QR画像を保存'
                    : lang === 'zh-TW'
                      ? '下載高清二維碼圖'
                      : '保存高清二维码图'}
                </a>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
