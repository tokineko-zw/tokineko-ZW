import React, { useMemo } from 'react';
import type { FullChartResult } from '../lib/astroEngine';
import type { Lang } from '../lib/i18n';
import { evaluateChartRarity } from '../lib/rarePatterns';

export function RarePatternMasterCard({ chart, lang, unlocked }: {
  chart: FullChartResult;
  lang: Lang;
  unlocked: boolean;
}) {
  const patterns = useMemo(() => evaluateChartRarity(chart, chart.bazi.shenShaFull || [], lang)
    .patterns.filter(p => p.id !== 'balanced_signature'), [chart, lang]);
  if (!patterns.length || chart.input.unknownTime) return null;

  return (
    <details className="rounded-2xl border border-[#DDD4F6]/20 bg-[#1D1039]/70 px-5 py-4 text-[#FAF7F2]">
      <summary className="cursor-pointer font-semibold">
        {lang === 'ja-JP' ? '格局と判定の根拠' : lang === 'zh-TW' ? '格局與判斷依據' : '格局与判断依据'}
      </summary>
      <ul className="mt-3 divide-y divide-[#DDD4F6]/15">
        {patterns.map(p => (
          <li key={p.id} className="py-3 text-sm leading-relaxed">
            <span className="font-semibold text-[#EAD4AC]">{p.name}</span>
            <div className="text-[#DDD4F6]">{p.triggerTag}</div>
            {unlocked && <p className="mt-2">{p.masterReading}</p>}
          </li>
        ))}
      </ul>
    </details>
  );
}
