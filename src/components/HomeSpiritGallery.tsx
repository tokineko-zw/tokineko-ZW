import React, { useMemo, useState } from 'react';
import { BookOpen, Search, X } from 'lucide-react';
import type { Lang } from '../lib/i18n';
import {
  getSpiritRarityLabel,
  SPIRIT_CATEGORY_LABELS,
  SPIRIT_PROFILES,
  type SpiritCategory,
  type SpiritId,
} from '../lib/spiritPersonas';
import { SpiritCardArtwork } from './SpiritCardArtwork';

interface HomeSpiritGalleryProps {
  lang: Lang;
  onStartReading?: () => void;
}

/**
 * Compact preview strip tucked quietly at the bottom of the primary Birth Intake card,
 * plus an optional searchable 58-card Song-editorial ShenSha Spirit Compendium modal.
 */
export function HomeSpiritGallery({ lang, onStartReading }: HomeSpiritGalleryProps) {
  const [activeId, setActiveId] = useState<SpiritId>('tianyi');
  const [category, setCategory] = useState<'all' | SpiritCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAtlas, setShowAtlas] = useState(false);

  const catLabels = SPIRIT_CATEGORY_LABELS[lang];
  const totalCount = SPIRIT_PROFILES.length;
  const paintedCount = useMemo(
    () => SPIRIT_PROFILES.filter((s) => Boolean(s.image)).length,
    []
  );
  const rareCount = useMemo(
    () => SPIRIT_PROFILES.filter((s) => s.category === 'rare').length,
    []
  );

  // Curated horizontal strip on home page: 12 painted ancient celestial deities first + top ultra-rare stars
  const previewStripSpirits = useMemo(() => {
    const painted = SPIRIT_PROFILES.filter((s) => Boolean(s.image)).slice(0, 12);
    const rareEmblems = SPIRIT_PROFILES.filter(s => s.category === 'rare' && !painted.includes(s)).slice(0, 6);
    return [...painted, ...rareEmblems];
  }, []);

  const filteredSpirits = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return SPIRIT_PROFILES.filter((s) => {
      if (category !== 'all' && s.category !== category) return false;
      if (!q) return true;
      const c = s.copy[lang];
      return (
        c.name.toLowerCase().includes(q) ||
        c.archetype.toLowerCase().includes(q) ||
        c.shortTrait.toLowerCase().includes(q) ||
        c.plainNote.toLowerCase().includes(q) ||
        s.code.toLowerCase().includes(q)
      );
    });
  }, [category, searchQuery, lang]);

  const activeSpirit =
    SPIRIT_PROFILES.find((s) => s.id === activeId) || SPIRIT_PROFILES[0];
  const activeCopy = activeSpirit.copy[lang];

  const ui =
    lang === 'ja-JP'
      ? {
          label: `排盤後に自動解放される全${totalCount}種の古風神煞星霊カード（うち稀世レア格 ${rareCount} 種）`,
          openAtlas: `全${totalCount}種図鑑を見る`,
          atlasTitle: `時猫観象 · 神煞星霊全${totalCount}種図鑑`,
          atlasSub:
            '主流吉神から極稀な重畳格局（重畳華蓋・三奇貴人・天赦大吉等）まで収録。生年月日から原局に宿る星霊が自動で解放されます。',
          searchPlaceholder: '星霊名・特徴で検索（例：華蓋、天乙、三奇、魁罡、天赦）',
          emptyText: '一致する星霊カードが見つかりませんでした',
          ctaChart: '生年月日を入力して自分の星霊を見る',
          closeLabel: '閉じる',
        }
      : lang === 'zh-CN'
        ? {
            label: `起盘自动点亮 ${totalCount} 张古风神煞星灵画卡（含 ${rareCount} 张稀世罕格 · 轻点预览）`,
            openAtlas: `展开 ${totalCount} 星灵全图鉴`,
            atlasTitle: `時猫观象 · ${totalCount} 神煞星灵全图鉴`,
            atlasSub:
              `收录 ${paintedCount} 尊古仙工笔画神像与瑞兽器物，覆盖全部 120 神煞与极稀有命格（重重华盖、三奇贵人、天赦大吉、拱禄等），依真太阳时四柱自动解锁。`,
            searchPlaceholder: '搜索星灵名称或特征（如：华盖、天乙、三奇、魁罡、天赦）',
            emptyText: '未找到匹配的星灵画卡',
            ctaChart: '立即起盘，测我命带哪几张',
            closeLabel: '关闭',
          }
        : {
            label: `起盤自動點亮 ${totalCount} 張古風神煞星靈畫卡（含 ${rareCount} 張稀世罕格 · 輕點預覽）`,
            openAtlas: `展開 ${totalCount} 星靈全圖鑑`,
            atlasTitle: `時猫觀象 · ${totalCount} 神煞星靈全圖鑑`,
            atlasSub:
              `收錄 ${paintedCount} 尊古仙工筆畫神像與瑞獸器物，覆蓋全部 120 神煞與極稀有命格（重重華蓋、三奇貴人、天赦大吉、拱祿等），依真太陽時四柱自動解鎖。`,
            searchPlaceholder: '搜尋星靈名稱或特徵（如：華蓋、天乙、三奇、魁罡、天赦）',
            emptyText: '未找到匹配的星靈畫卡',
            ctaChart: '立即起盤，測我命帶哪幾張',
            closeLabel: '關閉',
          };

  const categories: ('all' | SpiritCategory)[] = ['all', 'noble', 'talent', 'career', 'charm', 'trial', 'rare'];

  return (
    <>
      <div className="velvet-card rounded-2xl px-4 sm:px-5 py-4 space-y-3">
        {/* Compact Header Row: Label + Full Atlas Button */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-[11px] sm:text-xs text-[#DDD4F6] font-medium">{ui.label}</div>

          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setCategory('all');
              setShowAtlas(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E5C17B]/45 bg-[#24114E]/80 text-[11px] font-medium text-[#F5C96B] hover:bg-[#3B1973] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BookOpen className="w-3 h-3 text-[#F5C96B]" />
            <span>{ui.openAtlas}</span>
          </button>
        </div>

        {/* Single-Row Horizontal Scrollable Preview Strip (12 Painted Deities + 6 Top Rare Cards) */}
        <div className="ziwei-scroll-thin flex items-center gap-2 overflow-x-auto pb-2">
          {previewStripSpirits.map((spirit) => {
            const c = spirit.copy[lang];
            const isSelected = spirit.id === activeSpirit.id;
            const isRare = spirit.rarityTier === 'legendary' || spirit.rarityTier === 'rare';
            return (
              <button
                key={spirit.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setActiveId(spirit.id)}
                className={`group shrink-0 inline-flex items-center gap-2 pl-1.5 pr-3 py-1.5 rounded-lg border transition-all text-left cursor-pointer ${
                  isSelected
                    ? 'bg-[#3B1973] border-[#F5C96B] shadow-[0_6px_18px_-6px_rgba(245,201,107,0.45)]'
                    : 'bg-[#1D0E3D]/70 border-[#A78BFA]/26 hover:border-[#E5C17B]/55 hover:bg-[#271254]/80'
                }`}
              >
                <div className="keep-light-media w-6 h-8 rounded overflow-hidden border border-[#D9B468]/60 bg-[#FAF6EE] shrink-0 flex items-center justify-center">
                  <SpiritCardArtwork spirit={spirit} alt={c.name} compact />
                </div>
                <div className="min-w-0">
                  <div
                    className={`text-[11px] font-serif font-semibold whitespace-nowrap ${
                      isSelected ? 'text-[#FAF7F2]' : 'text-[#FAF7F2]'
                    }`}
                  >
                    {c.name}
                  </div>
                  <div className="text-[10px] whitespace-nowrap">
                    <span
                      className={
                        isRare
                          ? 'text-[#F5C96B] font-medium'
                          : isSelected
                            ? 'text-[#DDD4F6]'
                            : 'text-[#B8ACD8]'
                      }
                    >
                      {isRare && spirit.rarityHint
                        ? `${getSpiritRarityLabel(spirit.rarityTier, lang)} · ${spirit.rarityHint}`
                        : catLabels[spirit.category]}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Quiet 1-Line Active Spirit Caption */}
        <div className="pt-2 border-t border-[#A78BFA]/20 text-[11px] leading-relaxed text-[#DDD4F6] flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span className="font-serif font-semibold text-[#F5C96B]">
            {activeCopy.name}
          </span>
          {activeSpirit.rarityHint && (
            <span className="font-mono tabular-nums text-[10px] text-[#E5C17B] font-semibold">
              {getSpiritRarityLabel(activeSpirit.rarityTier, lang)} {activeSpirit.rarityHint}
            </span>
          )}
          <span className="text-[#FAF7F2] font-medium">{activeCopy.shortTrait}</span>
          <span aria-hidden="true" className="text-[#A78BFA]/50">·</span>
          <span className="text-[#DDD4F6]">{activeCopy.tagline}</span>
        </div>
      </div>

      {/* Full ShenSha Compendium Modal (Translucent Velvet Purple Outer + Warm Jade Artwork Inner Frames) */}
      {showAtlas && (
        <div
          className="fixed inset-0 z-50 bg-[#090416]/75 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={ui.atlasTitle}
          onClick={() => setShowAtlas(false)}
        >
          <div
            className="w-full max-w-5xl max-h-[88vh] rounded-3xl bg-[#160A33]/96 border border-[#E5C17B]/35 shadow-[0_28px_72px_-20px_rgba(4,1,12,0.9)] flex flex-col overflow-hidden text-[#FAF7F2]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-5 sm:px-7 py-4 border-b border-[#A78BFA]/24 flex items-start justify-between gap-4 bg-[#12072B] shrink-0">
              <div className="space-y-1">
                <h3 className="font-serif text-lg sm:text-xl font-semibold text-[#F5C96B]">
                  {ui.atlasTitle}
                </h3>
                <p className="text-xs text-[#DDD4F6] leading-relaxed">{ui.atlasSub}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowAtlas(false)}
                aria-label={ui.closeLabel}
                className="p-2 rounded-xl border border-[#A78BFA]/30 bg-[#1E0F42] text-[#DDD4F6] hover:text-[#FAF7F2] hover:border-[#F5C96B] transition-colors shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Search + Category Filter Bar inside Modal */}
            <div className="px-5 sm:px-7 py-3 border-b border-[#A78BFA]/22 space-y-2.5 shrink-0 bg-[#180B36]">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-3.5 h-3.5 text-[#B8ACD8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={ui.searchPlaceholder}
                    className="w-full h-9 pl-8 pr-3 rounded-lg border border-[#A78BFA]/30 bg-[#12072B] text-xs text-[#FAF7F2] placeholder:text-[#B8ACD8] focus:outline-none focus:border-[#F5C96B]"
                  />
                </div>

                {onStartReading && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowAtlas(false);
                      onStartReading();
                    }}
                    className="btn-imperial-gold px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {ui.ctaChart}
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#12072B] border border-[#A78BFA]/26">
                  {categories.map((cat) => {
                    const isActive = category === cat;
                    const count =
                      cat === 'all'
                        ? SPIRIT_PROFILES.length
                        : SPIRIT_PROFILES.filter((s) => s.category === cat).length;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCategory(cat)}
                        className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          isActive
                            ? 'bg-[#F0B94B] text-[#140828] font-semibold shadow-2xs'
                            : 'text-[#DDD4F6] hover:text-[#FAF7F2] hover:bg-[#24114E]'
                        }`}
                      >
                        {catLabels[cat]} ({count})
                      </button>
                    );
                  })}
                </div>

                <span className="text-[11px] font-mono tabular-nums text-[#B8ACD8]">
                  {filteredSpirits.length} / {totalCount}
                </span>
              </div>
            </div>

            {/* Scrollable Editorial Grid */}
            <div className="p-3 sm:p-4 overflow-y-auto bg-[#12072B]/90 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 items-start">
              {filteredSpirits.length === 0 ? (
                <div className="col-span-full py-12 text-center text-xs text-[#B8ACD8]">
                  {ui.emptyText}
                </div>
              ) : (
                filteredSpirits.map((spirit) => {
                  const c = spirit.copy[lang];
                  const isRare = spirit.rarityTier === 'legendary' || spirit.rarityTier === 'rare';
                  return (
                    <details
                      key={spirit.id}
                      className={`group rounded-xl border p-2.5 transition-colors bg-[#1D0E3D]/85 ${
                        isRare
                          ? 'border-[#E5C17B]/65 shadow-[0_8px_24px_-12px_rgba(245,201,107,0.28)] hover:border-[#F5C96B]'
                          : 'border-[#A78BFA]/24 hover:border-[#A78BFA]/55'
                      }`}
                    >
                      <summary className="flex items-center gap-3 cursor-pointer list-none">
                        {/* Song-Painting Artwork Inner Frame: Crisp Moonlit Warm Jade */}
                        <div className="keep-light-media w-12 aspect-[3/4] rounded-xl border border-[#D9B468]/75 bg-[#FAF6EE] overflow-hidden shrink-0 flex items-center justify-center p-0.5">
                          <SpiritCardArtwork spirit={spirit} alt={c.name} />
                        </div>

                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="text-[10px] font-mono tracking-[0.1em] text-[#B8ACD8] flex flex-wrap items-center gap-x-1.5">
                            <span>{catLabels[spirit.category]}</span>
                            <span aria-hidden="true">·</span>
                            <span className={isRare ? 'text-[#F5C96B] font-semibold' : ''}>
                              {getSpiritRarityLabel(spirit.rarityTier, lang)}
                              {spirit.rarityHint ? ` ${spirit.rarityHint}` : ''}
                            </span>
                          </div>
                          <h4 className="font-serif text-base font-semibold leading-snug text-[#FAF7F2]">
                            {c.name}
                          </h4>
                          <div className="text-xs font-medium text-[#E5C17B]">{c.archetype}</div>
                        </div>
                        <span aria-hidden="true" className="ml-auto text-[#D6B986] group-open:rotate-180">⌄</span>
                      </summary>
                      <p className="text-sm my-2 text-[#E5C17B]">「{c.tagline}」</p>
                      <p className="text-xs text-[#DDD4F6] leading-relaxed border-t border-[#A78BFA]/20 pt-2.5 flex-1">
                        {c.plainNote}
                      </p>

                      <div className="text-[11px] text-[#B8ACD8] pt-1">
                        {c.traits.join(' · ')}
                      </div>
                    </details>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
