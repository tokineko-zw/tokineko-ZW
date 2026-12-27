import React from 'react';
import type { ElementKey } from '../lib/astroEngine';
import type { Lang } from '../lib/i18n';

export type OrbitPillar = { zhi: string; zhiElement: ElementKey };
const tones: Record<ElementKey, string> = {
  wood: '#91D8BB', fire: '#FFA89E', earth: '#EDC57E', metal: '#E6E7EF', water: '#93BFEA',
};

export function constellationTitle(count: number, lang: Lang) {
  if (count < 2) return '';
  if (lang === 'ja-JP') return count === 2 ? '双星の輝き' : '群星の輝き';
  if (lang === 'zh-TW') return count === 2 ? '雙星同輝' : '群星同輝';
  return count === 2 ? '双星同辉' : '群星同辉';
}

export function PillarOrbit({ pillars, legendary, lang }: { pillars: OrbitPillar[]; legendary: boolean; lang: Lang }) {
  if (pillars.length !== 4) return null;
  const accent = legendary ? '#E2C997' : '#C9BDF1';
  return (
    <svg aria-hidden="true" viewBox="0 0 320 320" fill="none"
      className="pointer-events-none absolute w-full max-w-[264px] sm:max-w-[356px]">
      <circle cx="160" cy="160" r="148" stroke={accent} strokeOpacity=".35" strokeWidth=".8" />
      {legendary && <circle cx="160" cy="160" r="155" stroke={accent} strokeOpacity=".6" strokeDasharray="1 6" />}
      {pillars.map(({zhi, zhiElement}, i) => (
        <g key={i} transform={`translate(${i < 2 ? 24 : 296} ${i % 2 ? 218 : 102})`}>
          <g className="pillar-star" style={{ animationDelay: `${250 + i * 130}ms` }}>
            <circle r="11" fill="#21143D" stroke={accent} strokeWidth=".7" />
            {legendary && <path d="M0 -15 L15 0 0 15 -15 0Z" stroke={accent} strokeOpacity=".58" strokeWidth=".7" />}
            <path d="M0 -9 Q1 -1 7 0 Q1 1 0 9 Q-1 1 -7 0 Q-1 -1 0 -9" fill={tones[zhiElement]} />
            <text x="0" y="31" textAnchor="middle" fontSize="13" fill={tones[zhiElement]}
              stroke="#21143D" strokeWidth="4" paintOrder="stroke">{(lang === 'zh-CN' ? '年月日时' : '年月日時')[i]}·{zhi}</text>
          </g>
        </g>
      ))}
    </svg>
  );
}
