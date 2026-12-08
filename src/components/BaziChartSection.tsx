import React from 'react';
import type { ElementKey, FullChartResult } from '../lib/astroEngine';
import type { UIStrings } from '../lib/i18n';

export const ELEMENT_STYLE: Record<
  ElementKey,
  {
    bg: string;
    softBg: string;
    border: string;
    text: string;
    bar: string;
    char: string;
  }
> = {
  wood: {
    bg: 'bg-[#2E7D5B]',
    softBg: 'bg-[#E3F3EB]',
    border: 'border-[#2E7D5B]/55',
    text: 'text-[#1F6547]',
    bar: '#2E7D5B',
    char: '木',
  },
  fire: {
    bg: 'bg-[#C83E32]',
    softBg: 'bg-[#FDECE9]',
    border: 'border-[#C83E32]/55',
    text: 'text-[#B03126]',
    bar: '#C83E32',
    char: '火',
  },
  earth: {
    bg: 'bg-[#9E6A32]',
    softBg: 'bg-[#F6ECDF]',
    border: 'border-[#9E6A32]/55',
    text: 'text-[#7F5220]',
    bar: '#9E6A32',
    char: '土',
  },
  metal: {
    bg: 'bg-[#C8941E]',
    softBg: 'bg-[#FDF4D7]',
    border: 'border-[#C8941E]/60',
    text: 'text-[#966A08]',
    bar: '#C8941E',
    char: '金',
  },
  water: {
    bg: 'bg-[#2A6496]',
    softBg: 'bg-[#E4EFF8]',
    border: 'border-[#2A6496]/55',
    text: 'text-[#1E4F7A]',
    bar: '#2A6496',
    char: '水',
  },
};

const GAN_ELEMENT_MAP: Record<string, ElementKey> = {
  甲: 'wood',
  乙: 'wood',
  丙: 'fire',
  丁: 'fire',
  戊: 'earth',
  己: 'earth',
  庚: 'metal',
  辛: 'metal',
  壬: 'water',
  癸: 'water',
};

const ZHI_ELEMENT_MAP: Record<string, ElementKey> = {
  寅: 'wood',
  卯: 'wood',
  巳: 'fire',
  午: 'fire',
  辰: 'earth',
  戌: 'earth',
  丑: 'earth',
  未: 'earth',
  申: 'metal',
  酉: 'metal',
  亥: 'water',
  子: 'water',
};

const ELEMENT_ORDER: ElementKey[] = ['wood', 'fire', 'earth', 'metal', 'water'];

export function BaziChartSection({ chart, t }: { chart: FullChartResult; t: UIStrings }) {
  const { bazi, trueSolar, lunarDateText } = chart;

  return (
    <section className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 sm:p-6 space-y-6 print-card">
      {/* Header & Unboxed Metadata */}
      <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2 border-b border-[#EDE8DF] pb-4">
        <h2 className="text-xl font-serif font-semibold text-[#1E1D1B] tracking-wide">
          {t.bazi.sectionTitle}
        </h2>
        <div className="text-xs text-[#6A655D] font-mono tabular-nums flex flex-wrap items-center gap-x-2 gap-y-1">
          <span>{lunarDateText}</span>
          <span aria-hidden="true">·</span>
          <span>
            {t.form.trueSolarLabel} {trueSolar.formatted.slice(11)} ({trueSolar.offsetMinutes >= 0 ? '+' : ''}
            {trueSolar.offsetMinutes}m)
          </span>
        </div>
      </div>

      {/* Four Pillars Prominent Five-Element Color Blocks */}
      <div className="grid grid-cols-4 gap-2.5 sm:gap-3.5">
        {bazi.pillars.map((pillar, idx) => {
          const ganStyle = ELEMENT_STYLE[pillar.ganElement];
          const zhiStyle = ELEMENT_STYLE[pillar.zhiElement];
          const isDay = idx === 2;
          return (
            <div
              key={idx}
              className={`rounded-xl border transition-colors overflow-hidden ${
                isDay
                  ? 'border-[#C83E32]/70 bg-[#FAF6F0] shadow-[0_6px_18px_-12px_rgba(200,62,50,0.28)]'
                  : 'border-[#E2DACD] bg-[#FCFBF8]'
              }`}
            >
              {/* Top Pillar Label + Ten God */}
              <div
                className={`px-2 py-2 text-center border-b ${
                  isDay
                    ? 'border-[#C83E32]/25 bg-[#FDECE9]/55'
                    : 'border-[#EDE8DF] bg-[#F6F3EC]/75'
                }`}
              >
                <div className={`text-[11px] ${isDay ? 'text-[#B03126] font-medium' : 'text-[#6A655D]'}`}>
                  {t.bazi.pillars[idx]}
                </div>
                <div className={`text-xs font-semibold mt-0.5 truncate ${isDay ? 'text-[#B03126]' : 'text-[#1E1D1B]'}`}>
                  {pillar.tenGod}
                </div>
              </div>

              {/* Gan & Zhi Distinct Five-Element Color Blocks */}
              <div className="p-2.5 sm:p-3 flex flex-col items-center gap-2.5">
                {/* Heavenly Stem (Solid Vivid Element Block) */}
                <div
                  className={`relative w-12 h-12 sm:w-14 sm:h-14 rounded-xl ${ganStyle.bg} text-[#FCFBF8] shadow-xs flex items-center justify-center font-serif text-2xl sm:text-[26px] font-semibold`}
                  title={`${pillar.gan} · ${t.bazi.elements[pillar.ganElement]}`}
                >
                  <span>{pillar.gan}</span>
                  <span className="absolute top-1 right-1.5 text-[9px] font-sans font-medium opacity-85 leading-none">
                    {ganStyle.char}
                  </span>
                </div>

                {/* Earthly Branch (Rich Tinted Element Block with Crisp Element Border) */}
                <div
                  className={`relative w-12 h-12 sm:w-14 sm:h-14 rounded-xl ${zhiStyle.softBg} ${zhiStyle.text} border-[1.5px] ${zhiStyle.border} flex items-center justify-center font-serif text-2xl sm:text-[26px] font-semibold`}
                  title={`${pillar.zhi} · ${t.bazi.elements[pillar.zhiElement]}`}
                >
                  <span>{pillar.zhi}</span>
                  <span className="absolute top-1 right-1.5 text-[9px] font-sans font-semibold opacity-80 leading-none">
                    {zhiStyle.char}
                  </span>
                </div>
              </div>

              {/* Color-Coded Hidden Stems & Life Stage */}
              <div className="px-1.5 pb-2.5 pt-1.5 text-center border-t border-[#EDE8DF]/80 space-y-1">
                <div
                  className="flex items-center justify-center gap-1.5 text-[11px] font-semibold"
                  title={pillar.hiddenStems.map((h) => `${h.gan}${h.tenGod}`).join(' ')}
                >
                  {pillar.hiddenStems.map((h, hIdx) => {
                    const hEl = GAN_ELEMENT_MAP[h.gan] || 'earth';
                    return (
                      <span key={hIdx} className={ELEMENT_STYLE[hEl].text}>
                        {h.gan}
                      </span>
                    );
                  })}
                </div>
                <div className="text-[10px] text-[#8C847A] truncate">
                  {pillar.lifeStage} · {pillar.naYin}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Five Elements Horizontal Balance Bar with Prominent Color Indicators */}
      <div className="space-y-2.5 pt-1">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-[#1E1D1B]">{t.bazi.balanceTitle}</span>
          <span className="text-[#6A655D] tabular-nums">
            {t.bazi.dayMaster}{' '}
            <strong className={ELEMENT_STYLE[bazi.dayMasterElement].text}>
              {bazi.dayMaster}({ELEMENT_STYLE[bazi.dayMasterElement].char})
            </strong>{' '}
            · {t.bazi.xunKong} {bazi.xunKong}
          </span>
        </div>

        <div className="h-3 w-full rounded-full overflow-hidden flex bg-[#EDE8DF] shadow-inner">
          {ELEMENT_ORDER.map((el) => {
            const pct = bazi.elementPercents[el];
            if (pct <= 0) return null;
            return (
              <div
                key={el}
                style={{ width: `${pct}%`, backgroundColor: ELEMENT_STYLE[el].bar }}
                title={`${t.bazi.elements[el]} ${pct}%`}
                className="h-full transition-all duration-300"
              />
            );
          })}
        </div>

        <div className="grid grid-cols-5 gap-1.5 pt-0.5 text-center">
          {ELEMENT_ORDER.map((el) => {
            const st = ELEMENT_STYLE[el];
            const count = bazi.elementCounts[el];
            return (
              <div
                key={el}
                className={`rounded-lg py-1 px-1 border ${
                  count > 0 ? `${st.softBg} ${st.border}` : 'bg-[#F6F3EC]/70 border-[#EAE4D9] opacity-65'
                } text-[11px] tabular-nums flex items-center justify-center gap-1`}
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: st.bar }}
                  aria-hidden="true"
                />
                <span className={`font-semibold ${st.text}`}>{st.char}</span>
                <span className="font-mono font-semibold text-[#1E1D1B]">{count}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Clean Unboxed ShenSha & Interactions Metadata */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-[#EDE8DF] text-xs">
        <div className="space-y-1">
          <div className="text-[#9A9389]">{t.bazi.shenSha}</div>
          <div className="text-[#1E1D1B] leading-relaxed">
            {bazi.shenSha.length > 0 ? bazi.shenSha.join(' · ') : '—'}
          </div>
        </div>
        <div className="space-y-1">
          <div className="text-[#9A9389]">{t.bazi.interactions}</div>
          <div className="text-[#1E1D1B] leading-relaxed">
            {bazi.interactions.length > 0 ? bazi.interactions.join(' · ') : t.bazi.noneDetected}
          </div>
        </div>
      </div>

      {/* DaYun Horizontal Scroll Timeline (with Five-Element Colored GanZhi) */}
      <div className="space-y-2.5 pt-3 border-t border-[#EDE8DF]">
        <div className="text-xs font-medium text-[#6A655D]">{t.bazi.dayunTitle}</div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {bazi.daYun.map((dy, i) => {
            const isCurrent = 2026 >= dy.startYear && 2026 <= dy.endYear;
            const gChar = dy.ganZhi.charAt(0);
            const zChar = dy.ganZhi.charAt(1);
            const gEl = GAN_ELEMENT_MAP[gChar] || 'earth';
            const zEl = ZHI_ELEMENT_MAP[zChar] || 'earth';
            return (
              <div
                key={i}
                className={`shrink-0 px-3 py-2 rounded-lg border text-center min-w-[68px] ${
                  isCurrent
                    ? 'border-[#C83E32] bg-[#FDECE9]/55 text-[#1E1D1B]'
                    : 'border-[#E5DFD5] bg-[#F6F3EC]/50 text-[#6A655D]'
                }`}
              >
                <div className="font-serif text-base font-semibold tracking-wide">
                  <span className={ELEMENT_STYLE[gEl].text}>{gChar}</span>
                  <span className={ELEMENT_STYLE[zEl].text}>{zChar}</span>
                </div>
                <div className="text-[10px] font-mono tabular-nums mt-0.5">{dy.startYear}</div>
                <div className="text-[10px] font-mono tabular-nums text-[#9A9389]">
                  {dy.startAge}
                  {t.bazi.ageUnit}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
