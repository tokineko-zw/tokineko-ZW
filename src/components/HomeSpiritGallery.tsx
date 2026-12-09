import React, { useMemo, useState } from 'react';
import { BookOpen, X } from 'lucide-react';
import type { Lang } from '../lib/i18n';
import {
  SPIRIT_CATEGORY_LABELS,
  SPIRIT_PROFILES,
  type SpiritCategory,
  type SpiritId,
} from '../lib/spiritPersonas';

interface HomeSpiritGalleryProps {
  lang: Lang;
  onStartReading?: () => void;
}

/**
 * Compact 12-ShenSha preview strip tucked quietly at the bottom of the primary
 * Birth Intake card, plus an optional museum-editorial full 12-card compendium modal.
 */
export function HomeSpiritGallery({ lang, onStartReading }: HomeSpiritGalleryProps) {
  const [activeId, setActiveId] = useState<SpiritId>('tianyi');
  const [category, setCategory] = useState<'all' | SpiritCategory>('all');
  const [showAtlas, setShowAtlas] = useState(false);
  const [imgErrorIds, setImgErrorIds] = useState<Record<string, boolean>>({});

  const catLabels = SPIRIT_CATEGORY_LABELS[lang];
  const filteredSpirits = useMemo(
    () => (category === 'all' ? SPIRIT_PROFILES : SPIRIT_PROFILES.filter((s) => s.category === category)),
    [category]
  );

  const activeSpirit =
    filteredSpirits.find((s) => s.id === activeId) ||
    SPIRIT_PROFILES.find((s) => s.id === activeId) ||
    SPIRIT_PROFILES[0];
  const activeCopy = activeSpirit.copy[lang];

  const totalCount = SPIRIT_PROFILES.length;
  const ui =
    lang === 'ja-JP'
      ? {
          label: `排盤後に自動解放される全${totalCount}種の神煞星霊カード（クリックでプレビュー）`,
          openAtlas: `全${totalCount}種図鑑を見る`,
          atlasTitle: `時猫観象 · 神煞星霊全${totalCount}種図鑑`,
          atlasSub: '生年月日の四柱と紫微命盤から、あなたの原局に宿る星霊カードが自動で解放されます。',
          ctaChart: '生年月日を入力して自分の星霊を見る',
          closeLabel: '閉じる',
        }
      : lang === 'zh-CN'
        ? {
            label: `起盘后自动匹配以下 ${totalCount} 张国风神煞星灵画卡（轻点预览）`,
            openAtlas: `展开 ${totalCount} 神煞全图鉴`,
            atlasTitle: `時猫观象 · ${totalCount} 神煞星灵全图鉴`,
            atlasSub: '系统根据真太阳时四柱八字与紫微命盘，真实演算并点亮你原局自带的专属神煞星灵卡片。',
            ctaChart: '立即起盘，测我命带哪几张',
            closeLabel: '关闭',
          }
        : {
            label: `起盤後自動匹配以下 ${totalCount} 張國風神煞星靈畫卡（輕點預覽）`,
            openAtlas: `展開 ${totalCount} 神煞全圖鑑`,
            atlasTitle: `時猫觀象 · ${totalCount} 神煞星靈全圖鑑`,
            atlasSub: '系統依真太陽時四柱八字與紫微命盤，真實演算並點亮您原局自帶的專屬神煞星靈畫卡。',
            ctaChart: '立即起盤，測我命帶哪幾張',
            closeLabel: '關閉',
          };

  const categories: ('all' | SpiritCategory)[] = ['all', 'noble', 'talent', 'career', 'charm'];

  return (
    <>
      <div className="rounded-xl bg-[#F6F3EC]/75 border border-[#E5DFD5] px-4 py-3.5 sm:px-5 sm:py-4 space-y-3">
        {/* Header Row: Label + Category Filter Buttons + Full Atlas Button */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="text-[11px] text-[#7C756A] font-medium">{ui.label}</div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-[#EDE8DF]/80 border border-[#E2DACD]">
              {categories.map((cat) => {
                const isActive = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setCategory(cat);
                      const first =
                        cat === 'all' ? SPIRIT_PROFILES[0] : SPIRIT_PROFILES.find((s) => s.category === cat);
                      if (first) setActiveId(first.id);
                    }}
                    className={`px-2 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-[#FCFBF8] text-[#1E1D1B] shadow-2xs'
                        : 'text-[#6A655D] hover:text-[#1E1D1B]'
                    }`}
                  >
                    {cat === 'all' ? `${catLabels.all.replace('全部', '')}` : catLabels[cat]}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setShowAtlas(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#D8CFC0] bg-[#FCFBF8] text-[11px] font-medium text-[#4A463F] hover:border-[#B25749] hover:text-[#B25749] transition-colors whitespace-nowrap shrink-0"
            >
              <BookOpen className="w-3 h-3" />
              <span>{ui.openAtlas}</span>
            </button>
          </div>
        </div>

        {/* Neat Miniature Grid of Spirit Thumbnails */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
          {filteredSpirits.map((spirit) => {
            const c = spirit.copy[lang];
            const isSelected = spirit.id === activeSpirit.id;
            const isImgErr = Boolean(imgErrorIds[spirit.id]);
            return (
              <button
                key={spirit.id}
                type="button"
                onClick={() => setActiveId(spirit.id)}
                className={`group inline-flex items-center gap-2 pl-1.5 pr-2.5 py-1.5 rounded-lg border transition-all text-left min-w-0 ${
                  isSelected
                    ? 'bg-[#FCFBF8] border-[#B25749]/75 shadow-2xs'
                    : 'bg-[#FCFBF8]/65 border-[#E2DACD] hover:border-[#C7B9A5]'
                }`}
              >
                <div className="w-7 h-9 rounded-md overflow-hidden bg-[#FCFBF8] shrink-0 flex items-center justify-center">
                  {!isImgErr ? (
                    <img
                      src={spirit.image}
                      alt={c.name}
                      referrerPolicy="no-referrer"
                      onError={() => setImgErrorIds((prev) => ({ ...prev, [spirit.id]: true }))}
                      className="w-full h-full object-contain mix-blend-multiply"
                    />
                  ) : (
                    <span className="font-serif text-xs text-[#7A6A55]">{spirit.sealChar}</span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div
                    className="text-[11px] font-serif font-semibold truncate"
                    style={{ color: isSelected ? spirit.accentColor : '#35322D' }}
                  >
                    {c.name}
                  </div>
                  <div className="text-[10px] text-[#8C847A] truncate">{catLabels[spirit.category]}</div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Quiet 1-Row Inline Preview Caption */}
        <div className="pt-2.5 border-t border-[#E8E2D7] flex items-center gap-3">
          <div className="w-11 h-14 rounded-lg bg-[#FCFBF8] border border-[#E5DFD5] overflow-hidden shrink-0 flex items-center justify-center p-0.5">
            {!imgErrorIds[activeSpirit.id] ? (
              <img
                src={activeSpirit.image}
                alt={activeCopy.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain mix-blend-multiply"
              />
            ) : (
              <span className="font-serif text-sm text-[#7A6A55]">{activeSpirit.sealChar}</span>
            )}
          </div>
          <div className="min-w-0 text-xs leading-relaxed text-[#5C564E]">
            <span
              className="font-serif font-semibold mr-2"
              style={{ color: activeSpirit.accentColor }}
            >
              {activeCopy.name}
            </span>
            <span className="text-[#8C7A62] mr-2">
              {catLabels[activeSpirit.category]} · {activeCopy.shortTrait}
            </span>
            <span className="text-[#4A463F] block sm:inline">{activeCopy.tagline}</span>
          </div>
        </div>
      </div>

      {/* Full 12-ShenSha Compendium Modal */}
      {showAtlas && (
        <div
          className="fixed inset-0 z-50 bg-[#1E1D1B]/45 backdrop-blur-[2px] flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={ui.atlasTitle}
          onClick={() => setShowAtlas(false)}
        >
          <div
            className="w-full max-w-5xl max-h-[88vh] rounded-3xl bg-[#FCFBF8] border border-[#DDD5C7] shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-5 sm:px-7 py-4 border-b border-[#E8E2D7] flex items-start justify-between gap-4 bg-[#F6F3EC]/70">
              <div className="space-y-1">
                <h3 className="font-serif text-lg sm:text-xl font-semibold text-[#1E1D1B]">
                  {ui.atlasTitle}
                </h3>
                <p className="text-xs text-[#6A655D] leading-relaxed">{ui.atlasSub}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowAtlas(false)}
                aria-label={ui.closeLabel}
                className="p-2 rounded-xl border border-[#DFD9CE] bg-[#FCFBF8] text-[#5C564E] hover:text-[#1E1D1B] hover:border-[#B25749] transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Category Filter Bar inside Modal */}
            <div className="px-5 sm:px-7 py-3 border-b border-[#EFEAE1] flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#F3EFE6] border border-[#E5DFD5]">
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
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        isActive
                          ? 'bg-[#FCFBF8] text-[#1E1D1B] shadow-2xs'
                          : 'text-[#6A655D] hover:text-[#1E1D1B]'
                      }`}
                    >
                      {catLabels[cat]} ({count})
                    </button>
                  );
                })}
              </div>

              {onStartReading && (
                <button
                  type="button"
                  onClick={() => {
                    setShowAtlas(false);
                    onStartReading();
                  }}
                  className="px-4 py-2 rounded-xl bg-[#1E1D1B] text-[#FCFBF8] text-xs font-medium hover:bg-[#B25749] transition-colors whitespace-nowrap shrink-0"
                >
                  {ui.ctaChart}
                </button>
              )}
            </div>

            {/* Scrollable 12-Card Editorial Grid */}
            <div className="p-5 sm:p-7 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {filteredSpirits.map((spirit) => {
                const c = spirit.copy[lang];
                const isImgErr = Boolean(imgErrorIds[spirit.id]);
                return (
                  <article
                    key={spirit.id}
                    className="rounded-2xl border border-[#E5DFD5] bg-[#FCFBF8] p-4 flex flex-col gap-3 hover:border-[#C7B9A5] transition-colors"
                  >
                    <div className="flex items-start gap-3.5">
                      <div className="w-20 aspect-[3/4] rounded-xl bg-[#F7F4ED] border border-[#ECE6DB] overflow-hidden shrink-0 flex items-center justify-center p-1">
                        {!isImgErr ? (
                          <img
                            src={spirit.image}
                            alt={c.name}
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setImgErrorIds((prev) => ({ ...prev, [spirit.id]: true }))
                            }
                            className="w-full h-full object-contain mix-blend-multiply"
                          />
                        ) : (
                          <span
                            className="font-serif text-xl font-semibold"
                            style={{ color: spirit.accentColor }}
                          >
                            {spirit.sealChar}
                          </span>
                        )}
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="text-[10px] font-mono tracking-[0.14em] text-[#8C847A]">
                          {spirit.code} · {catLabels[spirit.category]}
                        </div>
                        <h4
                          className="font-serif text-lg font-semibold leading-snug"
                          style={{ color: spirit.accentColor }}
                        >
                          {c.name}
                        </h4>
                        <div className="text-xs font-medium text-[#1E1D1B]">{c.archetype}</div>
                        <p className="text-[11px] text-[#6A655D] leading-relaxed pt-0.5">
                          「{c.tagline}」
                        </p>
                      </div>
                    </div>

                    <p className="text-xs text-[#5C564E] leading-relaxed border-t border-[#F0EAE0] pt-2.5 flex-1">
                      {c.plainNote}
                    </p>

                    <div className="text-[11px] text-[#7C756A] pt-1">
                      {c.traits.join(' · ')}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
