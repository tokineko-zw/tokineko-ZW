import React, { useState } from 'react';
import type { Lang } from '../lib/i18n';
import { SPIRIT_PROFILES, type SpiritId } from '../lib/spiritPersonas';

interface HomeSpiritGalleryProps {
  lang: Lang;
  onStartReading?: () => void;
}

/**
 * Compact, understated ShenSha cartoon preview strip designed to sit quietly
 * tucked beneath the primary Birth Intake charting form without competing with it.
 */
export function HomeSpiritGallery({ lang }: HomeSpiritGalleryProps) {
  const [activeId, setActiveId] = useState<SpiritId>('huagai');
  const [imgErrorIds, setImgErrorIds] = useState<Record<string, boolean>>({});

  const activeSpirit = SPIRIT_PROFILES.find((s) => s.id === activeId) || SPIRIT_PROFILES[0];
  const activeCopy = activeSpirit.copy[lang];

  const ui =
    lang === 'ja-JP'
      ? {
          label: '排盤後に解放される星霊イラスト（クリックで概要を表示）',
        }
      : lang === 'zh-CN'
        ? {
            label: '起盘后自动匹配以下国风神煞星灵画卡（轻点预览）',
          }
        : {
            label: '起盤後自動匹配以下國風神煞星靈畫卡（輕點預覽）',
          };

  return (
    <div className="rounded-xl bg-[#F6F3EC]/75 border border-[#E5DFD5] px-4 py-3.5 sm:px-5 sm:py-4 space-y-3">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="text-[11px] text-[#7C756A] font-medium">{ui.label}</div>

        {/* Compact Row of 6 Miniature Spirit Thumbnails */}
        <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
          {SPIRIT_PROFILES.map((spirit) => {
            const c = spirit.copy[lang];
            const isSelected = spirit.id === activeSpirit.id;
            const isImgErr = Boolean(imgErrorIds[spirit.id]);
            return (
              <button
                key={spirit.id}
                type="button"
                onClick={() => setActiveId(spirit.id)}
                className={`group shrink-0 inline-flex items-center gap-1.5 pl-1 pr-2.5 py-1 rounded-lg border transition-all text-left ${
                  isSelected
                    ? 'bg-[#FCFBF8] border-[#B25749]/70 shadow-2xs'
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
                <span
                  className="text-[11px] font-serif font-medium whitespace-nowrap"
                  style={{ color: isSelected ? spirit.accentColor : '#4A463F' }}
                >
                  {c.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Quiet 1-Row Inline Preview Caption */}
      <div className="pt-2.5 border-t border-[#E8E2D7] flex items-center gap-3">
        <div className="w-10 h-13 rounded-lg bg-[#FCFBF8] border border-[#E5DFD5] overflow-hidden shrink-0 flex items-center justify-center p-0.5">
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
          <span className="text-[#8C7A62] mr-2">· {activeCopy.shortTrait}</span>
          <span className="text-[#4A463F]">{activeCopy.tagline}</span>
        </div>
      </div>
    </div>
  );
}
