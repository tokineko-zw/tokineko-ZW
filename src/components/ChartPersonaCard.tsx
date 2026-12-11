import React, { useEffect, useMemo, useState } from 'react';
import { Search, Share2, Sparkles } from 'lucide-react';
import type { FullChartResult } from '../lib/astroEngine';
import type { Lang } from '../lib/i18n';
import {
  getSpiritRarityLabel,
  resolveChartPersona,
  SPIRIT_CATEGORY_LABELS,
  SPIRIT_PROFILES,
  type SpiritCategory,
  type SpiritId,
  type SpiritProfile,
} from '../lib/spiritPersonas';
import { SpiritCardArtwork } from './SpiritCardArtwork';

interface ChartPersonaCardProps {
  chart: FullChartResult;
  lang: Lang;
  onAskConcierge?: (prompt?: string) => void;
  onOpenShare?: (spiritId: SpiritId) => void;
}

export function ChartPersonaCard({ chart, lang, onAskConcierge, onOpenShare }: ChartPersonaCardProps) {
  const persona = useMemo(() => resolveChartPersona(chart, lang), [chart, lang]);
  const [selectedSpiritId, setSelectedSpiritId] = useState<SpiritId>(persona.primarySpirit.id);
  const [viewMode, setViewMode] = useState<'unlocked' | 'album'>('unlocked');
  const [albumCategory, setAlbumCategory] = useState<'all' | SpiritCategory>('all');
  const [albumSearch, setAlbumSearch] = useState('');

  useEffect(() => {
    setSelectedSpiritId(persona.primarySpirit.id);
    setViewMode('unlocked');
  }, [persona.primarySpirit.id, chart.solarDateText, chart.input.name]);

  const unlockedIdSet = useMemo(
    () => new Set(persona.unlockedSpirits.map((s) => s.id)),
    [persona.unlockedSpirits]
  );

  const activeSpirit: SpiritProfile =
    SPIRIT_PROFILES.find((s) => s.id === selectedSpiritId) || persona.primarySpirit;
  const activeCopy = activeSpirit.copy[lang];
  const isActiveUnlocked = unlockedIdSet.has(activeSpirit.id);
  const catLabels = SPIRIT_CATEGORY_LABELS[lang];

  const albumSpirits = useMemo(() => {
    const q = albumSearch.trim().toLowerCase();
    return SPIRIT_PROFILES.filter((s) => {
      if (albumCategory !== 'all' && s.category !== albumCategory) return false;
      if (!q) return true;
      const c = s.copy[lang];
      return (
        c.name.toLowerCase().includes(q) ||
        c.shortTrait.toLowerCase().includes(q) ||
        s.code.toLowerCase().includes(q)
      );
    });
  }, [albumCategory, albumSearch, lang]);

  const ui =
    lang === 'ja-JP'
      ? {
          kicker: 'あなたの星霊イメージカード',
          yourType: isActiveUnlocked ? '本盤の星霊 #' : '図鑑プレビュー #',
          notInChartNote: '※この星霊は図鑑プレビューです（あなたの原局外）',
          spectrumTitle: '五行 × 紫微 · 五維気質スペクトル',
          unlockedTitle: `本盤で解放された星霊（${persona.unlockedSpirits.length} / ${SPIRIT_PROFILES.length} · 切替可）`,
          tabUnlocked: `解放済み (${persona.unlockedSpirits.length})`,
          tabAlbum: `全${SPIRIT_PROFILES.length}種図鑑`,
          unlockedLabel: '原局に宿る',
          lockedLabel: '原局外',
          verticalTabs: ['星霊画像', '五維気質', '文化覚書'],
          askBtn: `「${activeCopy.name}」の活かし方を相談する →`,
          shareHint: '画面を保存してシェアできます',
        }
      : lang === 'zh-CN'
        ? {
            kicker: '您的专属命盘星灵画像卡',
            yourType: isActiveUnlocked ? '您的命盘星灵 #' : '图鉴预览 #',
            notInChartNote: '此卡片为图鉴预览（当前原局未带此神煞）',
            spectrumTitle: '五行 × 紫微 · 五维气质光谱',
            unlockedTitle: `本盘已觉醒神煞星灵（${persona.unlockedSpirits.length} / ${SPIRIT_PROFILES.length} · 点击切换）`,
            tabUnlocked: `本盘已觉醒 (${persona.unlockedSpirits.length})`,
            tabAlbum: `全套 ${SPIRIT_PROFILES.length} 图鉴`,
            unlockedLabel: '原局已觉醒',
            lockedLabel: '未落原局',
            verticalTabs: ['星灵画像', '五维气质', '白话札记'],
            askBtn: `想多聊聊盘里的「${activeCopy.name}」与流年节奏？ →`,
            shareHint: '支持直接截图留存或分享给朋友',
          }
        : {
            kicker: '您的專屬命盤星靈畫像卡',
            yourType: isActiveUnlocked ? '您的命盤星靈 #' : '圖鑑預覽 #',
            notInChartNote: '此卡片為圖鑑預覽（當前原局未帶此神煞）',
            spectrumTitle: '五行 × 紫微 · 五維氣質光譜',
            unlockedTitle: `本盤已覺醒神煞星靈（${persona.unlockedSpirits.length} / ${SPIRIT_PROFILES.length} · 點擊切換）`,
            tabUnlocked: `本盤已覺醒 (${persona.unlockedSpirits.length})`,
            tabAlbum: `全套 ${SPIRIT_PROFILES.length} 圖鑑`,
            unlockedLabel: '原局已覺醒',
            lockedLabel: '未落原局',
            verticalTabs: ['星靈畫像', '五維氣質', '白話札記'],
            askBtn: `想多聊聊盤裡的「${activeCopy.name}」與流年節奏？ →`,
            shareHint: '支援直接截圖留存或分享給朋友',
          };

  const categories: ('all' | SpiritCategory)[] = ['all', 'noble', 'talent', 'career', 'charm', 'trial', 'rare'];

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

      {/* Card Header Strip + View Mode Toggle */}
      <div className="relative px-5 sm:px-8 pt-5 pb-3.5 border-b border-[#E8E2D7] flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 text-[#4A463F]">
          <Sparkles className="w-3.5 h-3.5 shrink-0" style={{ color: activeSpirit.accentColor }} />
          <span className="font-serif font-semibold tracking-wider text-[#1E1D1B]">{ui.kicker}</span>
          <span className="hidden sm:inline text-[#CFC7BA]" aria-hidden="true">·</span>
          <span className="hidden sm:inline text-[11px] font-mono tabular-nums text-[#7C756A]">
            {chart.input.name || '命主'} · {persona.dayMasterLabel} · {chart.ziwei.fiveElementsClass}
          </span>
        </div>

        {/* Interactive Mode Switch: Personal Unlocked View vs Full 12-Spirit Album */}
        <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-[#F1ECE2] border border-[#E2DACD]">
          <button
            type="button"
            onClick={() => {
              setViewMode('unlocked');
              if (!unlockedIdSet.has(selectedSpiritId)) {
                setSelectedSpiritId(persona.primarySpirit.id);
              }
            }}
            className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
              viewMode === 'unlocked'
                ? 'bg-[#FCFBF8] text-[#1E1D1B] shadow-2xs'
                : 'text-[#6A655D] hover:text-[#1E1D1B]'
            }`}
          >
            {ui.tabUnlocked}
          </button>
          <button
            type="button"
            onClick={() => setViewMode('album')}
            className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
              viewMode === 'album'
                ? 'bg-[#FCFBF8] text-[#1E1D1B] shadow-2xs'
                : 'text-[#6A655D] hover:text-[#1E1D1B]'
            }`}
          >
            {ui.tabAlbum}
          </button>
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
              <span>{catLabels[activeSpirit.category]}</span>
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

            {!isActiveUnlocked && (
              <p className="text-[11px] text-[#8C7A62]">{ui.notInChartNote}</p>
            )}

            <p className="text-sm text-[#3F3C36] font-medium leading-relaxed">
              「{activeCopy.tagline}」
            </p>
            <p className="text-xs sm:text-[13px] text-[#5C564E] leading-[1.85]">
              {activeCopy.plainNote}
            </p>
          </div>

          {/* Unlocked Spirits Switcher */}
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
              <SpiritCardArtwork
                spirit={activeSpirit}
                alt={`${activeCopy.name} - ${activeCopy.archetype}`}
                className="select-none transition-opacity duration-300"
              />

              {/* Subtle Top-Left Literary Quote Mark */}
              <span
                className="pointer-events-none absolute top-3 left-3 font-serif text-3xl leading-none opacity-35 select-none"
                style={{ color: activeSpirit.accentColor }}
                aria-hidden="true"
              >
                “
              </span>
            </div>

            {/* Subtle Song Editorial Vertical Margin Bookmarks */}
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

      {/* Expandable 12-ShenSha Collection Album Drawer (Unlocked vs Remaining) */}
      {viewMode === 'album' && (
        <div className="relative px-5 sm:px-8 pb-6 pt-4 border-t border-[#E8E2D7] bg-[#F8F5EE]/75 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="inline-flex flex-wrap items-center gap-1 p-0.5 rounded-lg bg-[#EDE8DF] border border-[#E2DACD]">
              {categories.map((cat) => {
                const isActive = albumCategory === cat;
                const catCount =
                  cat === 'all'
                    ? SPIRIT_PROFILES.length
                    : SPIRIT_PROFILES.filter((s) => s.category === cat).length;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setAlbumCategory(cat)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-[#FCFBF8] text-[#1E1D1B] shadow-2xs'
                        : 'text-[#6A655D] hover:text-[#1E1D1B]'
                    }`}
                  >
                    {catLabels[cat]} ({catCount})
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#9A9389] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={albumSearch}
                  onChange={(e) => setAlbumSearch(e.target.value)}
                  placeholder={lang === 'ja-JP' ? '星霊検索' : lang === 'zh-CN' ? '搜星灵...' : '搜星靈...'}
                  className="h-7 w-32 sm:w-40 pl-7 pr-2 rounded-lg border border-[#DDD5C7] bg-[#FCFBF8] text-[11px] text-[#1E1D1B] placeholder:text-[#9A9389] focus:outline-none focus:border-[#B25749]"
                />
              </div>
              <div className="text-[11px] text-[#7C756A] tabular-nums whitespace-nowrap">
                {persona.unlockedSpirits.length} / {SPIRIT_PROFILES.length} {ui.unlockedLabel}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5 max-h-[420px] overflow-y-auto pr-1">
            {albumSpirits.map((sp) => {
              const isUnlocked = unlockedIdSet.has(sp.id);
              const isSelected = sp.id === activeSpirit.id;
              const spCopy = sp.copy[lang];
              const isRare = sp.rarityTier === 'legendary' || sp.rarityTier === 'rare';

              return (
                <button
                  key={sp.id}
                  type="button"
                  onClick={() => setSelectedSpiritId(sp.id)}
                  className={`rounded-xl border p-2 text-left transition-all flex flex-col items-center gap-1.5 cursor-pointer ${
                    isSelected
                      ? 'bg-[#FCFBF8] border-[#B25749] shadow-xs'
                      : isUnlocked
                        ? 'bg-[#FCFBF8] border-[#DFD9CE] hover:border-[#B25749]/60'
                        : 'bg-[#F5F1E9]/70 border-[#E8E2D7] opacity-75 hover:opacity-100'
                  }`}
                >
                  <div className="w-full aspect-[3/4] rounded-lg bg-[#FAF8F2] overflow-hidden flex items-center justify-center p-0.5">
                    <SpiritCardArtwork
                      spirit={sp}
                      alt={spCopy.name}
                      className={`transition-all ${isUnlocked ? '' : 'grayscale-[45%] opacity-80'}`}
                    />
                  </div>
                  <div className="w-full text-center space-y-0.5">
                    <div
                      className="font-serif text-xs font-semibold truncate"
                      style={{ color: isUnlocked ? sp.accentColor : '#6A655D' }}
                    >
                      {spCopy.name}
                    </div>
                    <div className="text-[10px] truncate">
                      {isUnlocked ? (
                        <span className={isRare ? 'text-[#B25749] font-medium' : 'text-[#2E7D5B]'}>
                          {isRare && sp.rarityHint
                            ? `${getSpiritRarityLabel(sp.rarityTier, lang)} · ${sp.rarityHint}`
                            : ui.unlockedLabel}
                        </span>
                      ) : (
                        <span className="text-[#8C847A]">
                          {isRare && sp.rarityHint ? `${getSpiritRarityLabel(sp.rarityTier, lang)} ${sp.rarityHint}` : ui.lockedLabel}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Quiet Footer Metadata Strip (Zero Pills: Clean Typographic Separators) */}
      <div className="relative px-5 sm:px-8 py-3.5 border-t border-[#E8E2D7] bg-[#F6F3EC]/65 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
        <div className="text-[#4A463F]">
          <span className="font-medium text-[#1E1D1B]">{activeCopy.shortTrait}</span>
          <span className="mx-2 text-[#CFC7BA]" aria-hidden="true">·</span>
          <span className="text-[#6A655D]">{activeCopy.traits.join(' · ')}</span>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {onOpenShare && (
            <button
              type="button"
              onClick={() => onOpenShare(activeSpirit.id)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#1E1D1B] text-[#FCFBF8] text-xs font-medium hover:bg-[#32302C] transition-colors cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>
                {lang === 'ja-JP'
                  ? 'この星霊でシェア画像を作る'
                  : lang === 'zh-TW'
                    ? '生成此神煞分享海報'
                    : '生成此神煞分享海报'}
              </span>
            </button>
          )}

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
              className="text-[#B25749] hover:underline font-medium transition-colors text-left cursor-pointer"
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
