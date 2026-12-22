import React, { useEffect, useState } from 'react';
import { Check, Copy, ArrowRight, Eye } from 'lucide-react';
import type { Lang, UIStrings } from '../lib/i18n';
import type { BookingServiceType, SiteSettings } from '../lib/cmsTypes';
import { CatSealSquare } from './BrandMarks';
import { useQrCodeSrc } from '../lib/qrGenerator';
import type { SampleReportTab } from './SampleReportModal';

interface HomePricingAndQrSectionProps {
  lang: Lang;
  t: UIStrings;
  settings?: SiteSettings | null;
  onNavigate: (tab: 'single' | 'compatibility' | 'master') => void;
  onOpenConcierge: (prompt?: string) => void;
  onOpenBooking?: (serviceType?: BookingServiceType) => void;
  onOpenSampleReport?: (tab: SampleReportTab) => void;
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
  onOpenSampleReport,
}: HomePricingAndQrSectionProps) {
  const [channel, setChannel] = useState<'line' | 'wechat'>(lang === 'zh-CN' ? 'wechat' : 'line');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setChannel(lang === 'zh-CN' ? 'wechat' : 'line');
  }, [lang]);

  const baseContact = channel === 'line' ? t.contactQr.lineInfo : t.contactQr.wechatInfo;
  const activeHandle = (
    channel === 'line'
      ? settings?.lineHandle || baseContact.handle
      : settings?.wechatHandle || baseContact.handle
  ).trim();
  const rawQrConfig =
    channel === 'line'
      ? settings?.lineQrUrl || '/assets/qr-line-song.png'
      : settings?.wechatQrUrl || '/assets/qr-wechat-song.png';
  const fallbackQr = channel === 'line' ? '/assets/qr-line-song.png' : '/assets/qr-wechat-song.png';
  const { imgSrc: resolvedQrSrc, directLinkUrl } = useQrCodeSrc(rawQrConfig, fallbackQr, '#1A0F33');
  const activeQrUrl = resolvedQrSrc;
  const showRealQr =
    Boolean(activeQrUrl) &&
    (activeQrUrl!.startsWith('data:image/') || isSafeImageUrl(activeQrUrl || undefined)) &&
    !imgFailed[activeQrUrl || ''];
  const accentColor = channel === 'line' ? '#2D7A58' : '#3B1973';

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
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#A78BFA]/22 pb-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-3 text-xs text-[#E5C17B] font-medium">
              <span className="font-mono tracking-widest text-[#F5C96B] font-semibold">03</span>
              <span className="w-8 h-px bg-[#E5C17B]/45" aria-hidden="true" />
              <span>{t.pricing.eyebrow.replace(/^03\s*·\s*/, '')}</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-serif font-semibold text-[#FAF7F2]">
              {t.pricing.title}
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-[#CFC5EC] max-w-md leading-relaxed">
            {t.pricing.subtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
          {t.pricing.tiers.map((tier) => (
            <div
              key={tier.id}
              className={`rounded-2xl p-5 sm:p-6 flex flex-col justify-between space-y-6 transition-all ${
                tier.featured
                  ? 'jade-scroll-card md:-translate-y-1.5'
                  : 'velvet-card text-[#FAF7F2]'
              }`}
            >
              <div className="space-y-4">
                <div className="space-y-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3
                      className={`text-lg font-serif font-semibold ${
                        tier.featured ? 'text-[#1A0F33]' : 'text-[#FAF7F2]'
                      }`}
                    >
                      {tier.name}
                    </h3>
                    {tier.tag && (
                      <span
                        className={`text-xs font-semibold whitespace-nowrap ${
                          tier.featured ? 'text-[#D9483B]' : 'text-[#F5C96B]'
                        }`}
                      >
                        {tier.tag}
                      </span>
                    )}
                  </div>
                  <p
                    className={`text-xs leading-relaxed ${
                      tier.featured ? 'text-[#4A3E66]' : 'text-[#DDD4F6]'
                    }`}
                  >
                    {tier.desc}
                  </p>
                </div>

                <div
                  className={`flex items-baseline gap-1.5 pt-2 border-t ${
                    tier.featured ? 'border-[#DFD4BE]' : 'border-[#A78BFA]/22'
                  }`}
                >
                  <span
                    className={`text-2xl sm:text-3xl font-mono font-semibold tabular-nums ${
                      tier.featured ? 'text-[#3B1973]' : 'text-[#F5C96B]'
                    }`}
                  >
                    {getTierPrice(tier.id, tier.price)}
                  </span>
                  <span className={`text-xs ${tier.featured ? 'text-[#635682]' : 'text-[#B8ACD8]'}`}>
                    {tier.unit}
                  </span>
                </div>

                <ul
                  className={`space-y-2.5 text-xs sm:text-sm ${
                    tier.featured ? 'text-[#4A3E66]' : 'text-[#DDD4F6]'
                  }`}
                >
                  {tier.features.map((feat, idx) => (
                    <li key={idx} className="flex items-start gap-2 leading-relaxed">
                      <Check
                        className={`w-4 h-4 shrink-0 mt-0.5 ${
                          tier.featured ? 'text-[#2D7A58]' : 'text-[#F5C96B]'
                        }`}
                      />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    if (tier.id === 'compat') onNavigate('compatibility');
                    else if (tier.id === 'master') onNavigate('master');
                    else onNavigate('single');
                  }}
                  className={`w-full h-11 px-4 rounded-xl text-xs sm:text-sm font-semibold transition-all inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                    tier.featured
                      ? 'btn-imperial-gold bg-gradient-to-b from-[#F5C767] to-[#E5A737] hover:from-[#F8D17B] hover:to-[#EDA323] text-[#140828] font-bold'
                      : 'border border-[#A78BFA]/40 bg-[#24114E]/70 text-[#FAF7F2] hover:bg-[#3B1973] hover:border-[#F5C96B]/60'
                  }`}
                >
                  <span>{tier.cta}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>

                {onOpenSampleReport && (tier.id === 'master' || tier.id === 'compat') && (
                  <button
                    type="button"
                    onClick={() => onOpenSampleReport(tier.id === 'compat' ? 'compat' : 'master')}
                    className={`w-full h-9 px-3 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      tier.featured
                        ? 'text-[#3B1973] hover:text-[#D9483B] hover:bg-[#F1ECE1]'
                        : 'text-[#F5C96B] hover:text-[#FAF7F2] hover:bg-[#24114E]/80'
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>
                      {tier.id === 'compat'
                        ? lang === 'ja-JP'
                          ? '完全合盤サンプルを試読 →'
                          : lang === 'zh-CN'
                            ? '先试阅完整合盘样本 →'
                            : '先試閱完整合盤樣本 →'
                        : lang === 'ja-JP'
                          ? '八巻本サンプル鑑定書を試読 →'
                          : lang === 'zh-CN'
                            ? '先试阅八卷本样本报告 →'
                            : '先試閱八卷本樣本報告 →'}
                    </span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 2. WeChat / LINE QR Sliding Switcher Section (Velvet Purple Container + High-Contrast Warm Jade QR Frame) */}
      <section className="velvet-card rounded-2xl p-5 sm:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
          {/* Left Editorial Intro & Sliding Toggle */}
          <div className="lg:col-span-7 space-y-5">
            <div className="space-y-1.5">
              <div className="text-xs font-display tracking-[0.2em] text-[#F5C96B] font-semibold">
                {t.contactQr.eyebrow}
              </div>
              <h2 className="text-xl sm:text-2xl font-serif font-semibold text-[#FAF7F2]">
                {t.contactQr.title}
              </h2>
              <p className="text-xs sm:text-sm text-[#DDD4F6] leading-relaxed max-w-xl">
                {t.contactQr.subtitle}
              </p>
            </div>

            {/* Tactile Sliding Pill Toggle: LINE ⇄ WeChat */}
            <div className="inline-block w-full sm:w-auto">
              <div
                role="tablist"
                aria-label="Contact channel switcher"
                className="relative grid grid-cols-2 p-1 rounded-full bg-[#12072B]/80 border border-[#A78BFA]/30 w-full sm:w-[300px]"
              >
                {/* Sliding thumb indicator */}
                <span
                  aria-hidden="true"
                  className={`absolute top-1 bottom-1 w-[calc(50%-4px)] rounded-full bg-[#F0B94B] shadow-xs transition-transform duration-200 ease-out ${
                    channel === 'line' ? 'translate-x-0' : 'translate-x-full'
                  }`}
                />
                <button
                  type="button"
                  role="tab"
                  aria-selected={channel === 'line'}
                  onClick={() => setChannel('line')}
                  className={`relative z-10 h-10 text-xs sm:text-sm font-semibold rounded-full transition-colors whitespace-nowrap cursor-pointer ${
                    channel === 'line' ? 'text-[#140828]' : 'text-[#DDD4F6] hover:text-[#FAF7F2]'
                  }`}
                >
                  {t.contactQr.tabs.line}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={channel === 'wechat'}
                  onClick={() => setChannel('wechat')}
                  className={`relative z-10 h-10 text-xs sm:text-sm font-semibold rounded-full transition-colors whitespace-nowrap cursor-pointer ${
                    channel === 'wechat' ? 'text-[#140828]' : 'text-[#DDD4F6] hover:text-[#FAF7F2]'
                  }`}
                >
                  {t.contactQr.tabs.wechat}
                </button>
              </div>
            </div>

            {/* Active Channel Details */}
            <div className="space-y-2.5 pt-1">
              <div className="text-base font-serif font-semibold text-[#FAF7F2]">
                {baseContact.headline}
              </div>
              <p className="text-xs sm:text-sm text-[#DDD4F6] leading-relaxed">
                {baseContact.desc}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                {onOpenBooking && (
                  <button
                    type="button"
                    onClick={() => onOpenBooking('annual_consult')}
                    className="btn-imperial-gold h-10 px-4 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-all whitespace-nowrap cursor-pointer"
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

                {activeHandle && (
                  <button
                    type="button"
                    onClick={() => handleCopy(activeHandle)}
                    className="h-10 px-4 rounded-lg border border-[#A78BFA]/35 bg-[#1D0E3D]/70 hover:border-[#F5C96B]/60 text-xs font-mono text-[#FAF7F2] inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <span>{activeHandle}</span>
                    <Copy className="w-3.5 h-3.5 text-[#B8ACD8]" />
                    <span className="font-sans font-semibold text-[#F5C96B]">
                      {copiedKey === activeHandle ? t.contactQr.copied : baseContact.copyLabel}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onOpenConcierge()}
                  className="h-10 px-3 rounded-lg text-xs font-medium text-[#DDD4F6] hover:text-[#F5C96B] underline underline-offset-4 transition-colors whitespace-nowrap cursor-pointer"
                >
                  {t.master.askMaster}
                </button>
              </div>

              <div className="text-[11px] text-[#B8ACD8] pt-1">
                {lang !== 'ja-JP' && settings?.hoursNote?.trim()
                  ? settings.hoursNote.trim()
                  : t.contactQr.hoursNote}
              </div>
            </div>
          </div>

          {/* Right QR Code Display Card — High-Contrast Moonlit Warm Jade Scan Frame */}
          <div className="lg:col-span-5 flex flex-col items-center justify-center p-5 rounded-2xl bg-[#FAF6EE] border-[1.5px] border-[#D9B468] space-y-3 text-center shadow-[0_18px_40px_-16px_rgba(8,3,20,0.75)]">
            {showRealQr && activeQrUrl ? (
              <div className="keep-light-media w-48 h-48 p-2 rounded-2xl bg-white border border-[#DFD4BE] overflow-hidden shadow-xs">
                <img
                  src={activeQrUrl}
                  alt={`${channel === 'line' ? 'LINE' : 'WeChat'} QR`}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setImgFailed((prev) => ({ ...prev, [activeQrUrl]: true }))
                  }
                  className="w-full h-full object-contain rounded-xl"
                />
              </div>
            ) : (
              <div className="keep-light-media rounded-2xl p-1.5 bg-white border border-[#DFD4BE]">
                <StyledQrMatrix accent={accentColor} />
              </div>
            )}
            <div className="space-y-1">
              <div className="text-xs font-semibold text-[#1A0F33]">
                {channel === 'line' ? t.contactQr.tabs.line : t.contactQr.tabs.wechat}
                {activeHandle ? ` · ${activeHandle}` : ''}
              </div>
              <div className="text-[11px] text-[#4A3E66]">
                {activeHandle
                  ? baseContact.scanHint
                  : channel === 'line'
                    ? lang === 'ja-JP'
                      ? 'LINEでQRコードを読み取って友だち追加'
                      : lang === 'zh-CN'
                        ? '打开 LINE 扫描二维码添加好友'
                        : '打開 LINE 掃描二維碼加入好友'
                    : lang === 'ja-JP'
                      ? 'WeChatのスキャン機能でQRコードを読み取って追加'
                      : lang === 'zh-CN'
                        ? '微信扫一扫或长按识别二维码添加'
                        : '微信掃一掃或長按識別二維碼添加'}
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-0.5">
                {directLinkUrl && (
                  <a
                    href={directLinkUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block text-[11px] font-semibold text-[#D9483B] hover:underline underline-offset-4"
                  >
                    {lang === 'ja-JP'
                      ? '直接リンクを開く'
                      : lang === 'zh-TW'
                        ? '點擊直接開啟加好友'
                        : '点击直接打开加好友'}
                  </a>
                )}
                {showRealQr && activeQrUrl && (
                  <a
                    href={activeQrUrl}
                    download={channel === 'line' ? 'tokineko-line-qr.png' : 'tokineko-wechat-qr.png'}
                    className="inline-block text-[11px] font-semibold text-[#3B1973] hover:text-[#D9483B] hover:underline underline-offset-4"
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
        </div>
      </section>
    </div>
  );
}
