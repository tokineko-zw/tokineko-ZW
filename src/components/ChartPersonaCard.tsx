import React, { useEffect, useMemo, useState } from 'react';
import { Sparkles } from 'lucide-react';
import type { FullChartResult } from '../lib/astroEngine';
import type { Lang } from '../lib/i18n';
import { resolveChartPersona, type SpiritProfile } from '../lib/spiritPersonas';

interface ChartPersonaCardProps {
  chart: FullChartResult;
  lang: Lang;
  onAskConcierge?: (prompt?: string) => void;
}

export function ChartPersonaCard({ chart, lang, onAskConcierge }: ChartPersonaCardProps) {
  const persona = useMemo(() => resolveChartPersona(chart, lang), [chart, lang]);
  const [selectedSpiritId, setSelectedSpiritId] = useState<string>(persona.primarySpirit.id);
  const [imgErrorIds, setImgErrorIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setSelectedSpiritId(persona.primarySpirit.id);
  }, [persona.primarySpirit.id, chart.solarDateText, chart.input.name]);

  const activeSpirit: SpiritProfile =
    persona.unlockedSpirits.find((s) => s.id === selectedSpiritId) || persona.primarySpirit;
  const activeCopy = activeSpirit.copy[lang];
  const hasImgError = Boolean(imgErrorIds[activeSpirit.id]);

  const ui =
    lang === 'ja-JP'
      ? {
          kicker: 'あなたの星霊イメージカード',
          brand: '時猫観象 · 命盤画像',
          yourType: '本盤の主星霊 #',
          spectrumTitle: '五行 × 紫微 · 五維気質スペクトル',
          unlockedTitle: 'この命盤に宿る星霊（切替可）',
          verticalTabs: ['星霊画像', '五維気質', '文化覚書'],
          askBtn: `「${activeCopy.name}」の活かし方を相談する →`,
          shareHint: '画面を保存してシェアできます',
        }
      : lang === 'zh-CN'
        ? {
            kicker: '您的专属命盘星灵画像卡',
            brand: '時猫观象 · 星灵图鉴',
            yourType: '您的命盘主星灵 #',
            spectrumTitle: '五行 × 紫微 · 五维气质光谱',
            unlockedTitle: '本盘已觉醒神煞星灵（点击切换）',
            verticalTabs: ['星灵画像', '五维气质', '白话札记'],
            askBtn: `想多聊聊盘里的「${activeCopy.name}」与流年节奏？ →`,
            shareHint: '支持直接截图留存或分享给朋友',
          }
        : {
            kicker: '您的專屬命盤星靈畫像卡',
            brand: '時猫觀象 · 星靈圖鑑',
            yourType: '您的命盤主星靈 #',
            spectrumTitle: '五行 × 紫微 · 五維氣質光譜',
            unlockedTitle: '本盤已覺醒神煞星靈（點擊切換）',
            verticalTabs: ['星靈畫像', '五維氣質', '白話札記'],
            askBtn: `想多聊聊盤裡的「${activeCopy.name}」與流年節奏？ →`,
            shareHint: '支援直接截圖留存或分享給朋友',
          };

  return (
    <section
      aria-label={ui.kicker}
      className="relative overflow-hidden rounded-3xl border border-[#DDD5C7] bg-[#FCFBF8] shadow-[0_16px_42px_-26px_rgba(30,29,27,0.14)] print-card"
    >
      {/* Subtle Notebook Graph-Grid Backdrop echoing MBTI64 charm in Song Rice Paper */}
      <div
        className="pointer-events-none absolute inset-0 opacity-70"
        style={{
          backgroundImage:
            'linear-gradient(to right, #EFEAE1 1px, transparent 1px), linear-gradient(to bottom, #EFEAE1 1px, transparent 1px)',
          backgroundSize: '22px 22px',
        }}
        aria-hidden="true"
      />

      {/* Top Mineral Accent Hairline */}
      <div
        className="relative h-1.5 w-full"
        style={{
          background: `linear-gradient(90deg, ${activeSpirit.accentColor}, #B25749 55%, #C9B28B)`,
        }}
      />

      {/* Card Header Strip */}
      <div className="relative px-5 sm:px-8 pt-5 pb-3.5 border-b border-[#E8E2D7] flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 text-[#4A463F]">
          <Sparkles className="w-3.5 h-3.5 shrink-0" style={{ color: activeSpirit.accentColor }} />
          <span className="font-serif font-semibold tracking-wider text-[#1E1D1B]">{ui.kicker}</span>
        </div>
        <div className="text-[11px] font-mono tabular-nums text-[#7C756A]">
          {chart.input.name || (lang === 'ja-JP' ? '命主' : '命主')} · {persona.dayMasterLabel} ·{' '}
          {chart.ziwei.fiveElementsClass}
        </div>
      </div>

      {/* Main MBTI64-Inspired 2-Column Stage */}
      <div className="relative px-5 sm:px-8 py-6 sm:py-7 grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-8 items-center">
        {/* Left Column: Archetype Headline + Plain Note + 5 Dual-Pole Colored Spectrum Bars */}
        <div className="lg:col-span-7 space-y-5 order-2 lg:order-1">
          {/* Archetype Title Block */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#7C756A]">
              <span className="font-medium">{ui.yourType}</span>
              <span className="font-mono tracking-[0.16em]" style={{ color: activeSpirit.accentColor }}>
                {activeSpirit.code}
              </span>
              <span aria-hidden="true">·</span>
              <span>{persona.dayMasterLabel}</span>
            </div>

            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h2
                className="font-serif text-3xl sm:text-4xl font-semibold tracking-wide"
                style={{ color: activeSpirit.accentColor }}
              >
                {activeCopy.name}
              </h2>
              <span className="font-serif text-base sm:text-lg font-medium text-[#1E1D1B]">
                {activeCopy.archetype}
              </span>
            </div>

            <p className="text-sm text-[#3F3C36] font-medium leading-relaxed">
              「{activeCopy.tagline}」
            </p>
            <p className="text-xs sm:text-[13px] text-[#5C564E] leading-[1.85]">
              {activeCopy.plainNote}
            </p>
          </div>

          {/* Unlocked Spirits Switcher (when the chart carries multiple ShenSha) */}
          {persona.unlockedSpirits.length > 1 && (
            <div className="space-y-2 pt-1">
              <div className="text-[11px] text-[#8C7A62]">{ui.unlockedTitle}</div>
              <div className="flex flex-wrap items-center gap-2">
                {persona.unlockedSpirits.map((sp) => {
                  const isSelected = sp.id === activeSpirit.id;
                  return (
                    <button
                      key={sp.id}
                      type="button"
                      onClick={() => setSelectedSpiritId(sp.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap border ${
                        isSelected
                          ? 'text-[#FCFBF8] border-transparent shadow-xs'
                          : 'bg-[#FCFBF8]/90 text-[#4A463F] border-[#DFD9CE] hover:border-[#B25749]/60 hover:text-[#1E1D1B]'
                      }`}
                      style={isSelected ? { backgroundColor: sp.accentColor } : undefined}
                    >
                      {sp.copy[lang].name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 5 MBTI64-Style Dual-Pole Horizontal Mineral Spectrum Bars */}
          <div className="pt-3 border-t border-dashed border-[#DFD9CE] space-y-3.5">
            <div className="flex items-center justify-center gap-3 text-[11px] text-[#8C7A62] tracking-wider">
              <span className="h-px flex-1 bg-[#E5DFD5]" aria-hidden="true" />
              <span>{ui.spectrumTitle}</span>
              <span className="h-px flex-1 bg-[#E5DFD5]" aria-hidden="true" />
            </div>

            <div className="space-y-3">
              {persona.dimensions.map((dim) => {
                const leftDominant = dim.leftPct >= dim.rightPct;
                return (
                  <div
                    key={dim.id}
                    className="grid grid-cols-[74px_1fr_74px] sm:grid-cols-[88px_1fr_88px] items-center gap-2.5 sm:gap-3.5"
                  >
                    {/* Left Pole */}
                    <div className="text-right leading-tight">
                      <div
                        className="font-mono text-xs sm:text-[13px] font-semibold tabular-nums"
                        style={{ color: leftDominant ? dim.leftColor : '#7C756A' }}
                      >
                        {dim.leftPct}%
                      </div>
                      <div className="text-[11px] text-[#4A463F] whitespace-nowrap">
                        {dim.leftLabel}
                      </div>
                    </div>

                    {/* Dual-Tone Mineral Bar */}
                    <div className="h-2.5 sm:h-3 w-full rounded-full overflow-hidden bg-[#EDE8DF] flex p-[1px]">
                      <div
                        className="h-full rounded-l-full transition-all duration-500"
                        style={{
                          width: `${dim.leftPct}%`,
                          backgroundColor: dim.leftColor,
                          opacity: leftDominant ? 0.95 : 0.45,
                        }}
                      />
                      <div
                        className="h-full rounded-r-full transition-all duration-500"
                        style={{
                          width: `${dim.rightPct}%`,
                          backgroundColor: dim.rightColor,
                          opacity: leftDominant ? 0.45 : 0.95,
                        }}
                      />
                    </div>

                    {/* Right Pole */}
                    <div className="text-left leading-tight">
                      <div
                        className="font-mono text-xs sm:text-[13px] font-semibold tabular-nums"
                        style={{ color: !leftDominant ? dim.rightColor : '#7C756A' }}
                      >
                        {dim.rightPct}%
                      </div>
                      <div className="text-[11px] text-[#4A463F] whitespace-nowrap">
                        {dim.rightLabel}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Full Illustrated Watercolor Cartoon Character + Song Vertical Tabs */}
        <div className="lg:col-span-5 order-1 lg:order-2 flex items-center justify-center relative">
          <div className="relative w-full max-w-[300px] sm:max-w-[320px] flex items-center justify-center">
            {/* Soft Watercolor Aura Halo behind Character */}
            <div
              className="pointer-events-none absolute w-56 h-56 sm:w-64 sm:h-64 rounded-full blur-2xl"
              style={{ backgroundColor: activeSpirit.haloTint }}
              aria-hidden="true"
            />

            {/* Character Portrait Frame */}
            <div className="relative w-full aspect-[3/4] rounded-2xl overflow-hidden flex items-center justify-center bg-[#FCFBF8]/60">
              {!hasImgError ? (
                <img
                  src={activeSpirit.image}
                  alt={`${activeCopy.name} - ${activeCopy.archetype}`}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setImgErrorIds((prev) => ({ ...prev, [activeSpirit.id]: true }))
                  }
                  className="w-full h-full object-contain mix-blend-multiply select-none transition-opacity duration-300"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center gap-3 border border-[#E5DFD5] rounded-2xl bg-[#F6F3EC] p-6 text-center">
                  <div
                    className="w-16 h-16 rounded-2xl flex items-center justify-center font-serif text-3xl text-[#FCFBF8]"
                    style={{ backgroundColor: activeSpirit.accentColor }}
                  >
                    {activeSpirit.sealChar}
                  </div>
                  <div className="font-serif text-lg font-semibold text-[#1E1D1B]">
                    {activeCopy.name}
                  </div>
                  <div className="text-xs text-[#6A655D]">{activeCopy.archetype}</div>
                </div>
              )}

              {/* Subtle Top-Left Literary Quote Mark */}
              <span
                className="pointer-events-none absolute top-3 left-3 font-serif text-3xl leading-none opacity-35 select-none"
                style={{ color: activeSpirit.accentColor }}
                aria-hidden="true"
              >
                “
              </span>
            </div>

            {/* Subtle Song Editorial Vertical Margin Bookmarks (echoing MBTI64 right-edge bookmarks) */}
            <div
              className="hidden sm:flex flex-col gap-2 absolute -right-4 top-6 select-none"
              aria-hidden="true"
            >
              {ui.verticalTabs.map((label, idx) => (
                <span
                  key={label}
                  className="px-1.5 py-2 rounded-r-md text-[10px] tracking-[0.18em] text-[#FCFBF8] font-serif shadow-xs"
                  style={{
                    writingMode: 'vertical-rl',
                    backgroundColor:
                      idx === 0
                        ? activeSpirit.accentColor
                        : idx === 1
                          ? '#7A6A55'
                          : '#9A9082',
                  }}
                >
                  {label}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Quiet Footer Metadata Strip (Zero Pills: Clean Typographic Separators) */}
      <div className="relative px-5 sm:px-8 py-3.5 border-t border-[#E8E2D7] bg-[#F6F3EC]/65 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
        <div className="text-[#4A463F]">
          <span className="font-medium text-[#1E1D1B]">{activeCopy.shortTrait}</span>
          <span className="mx-2 text-[#CFC7BA]" aria-hidden="true">·</span>
          <span className="text-[#6A655D]">{activeCopy.traits.join(' · ')}</span>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          {onAskConcierge ? (
            <button
              type="button"
              onClick={() =>
                onAskConcierge(
                  lang === 'ja-JP'
                    ? `自分の命盤に出た「${activeCopy.name}」の意味を詳しく知りたいです`
                    : lang === 'zh-CN'
                      ? `想详细了解我盘里的「${activeCopy.name}」怎么发挥优势`
                      : `想詳細了解我盤裡的「${activeCopy.name}」怎麼發揮優勢`
                )
              }
              className="text-[#B25749] hover:underline font-medium transition-colors text-left"
            >
              {ui.askBtn}
            </button>
          ) : (
            <span className="text-[11px] text-[#8C847A]">{ui.shareHint}</span>
          )}
        </div>
      </div>
    </section>
  );
}
