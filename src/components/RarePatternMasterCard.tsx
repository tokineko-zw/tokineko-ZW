import { monthPattern } from '../lib/monthPattern';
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
  if (chart.input.unknownTime) return null;
  const m = monthPattern(chart.bazi.pillars, lang);
  if (!m && !patterns.length) return null;
  const copy = (tw:string, cn:string, ja:string) => lang==='ja-JP' ? ja : lang==='zh-CN' ? cn : tw;

  return (
    <details className="rounded-2xl border border-[#DDD4F6]/20 bg-[#1D1039]/70 px-5 py-4 text-[#FAF7F2]">
      <summary className="cursor-pointer font-semibold leading-6">
        {lang === 'ja-JP' ? '格局と判定の根拠' : lang === 'zh-TW' ? '格局與判斷依據' : '格局与判断依据'}
        {m && <span className="ml-3 text-[#EAD4AC]">月令 · {m.name}</span>}
      </summary>
      {m && <div className="mt-4 space-y-2 text-sm leading-7 text-[#E4DDF4]">
        <p>{copy('日主','日主','日干')} {m.day}　月支 {m.month}　{copy('藏干','藏干','蔵干')} {m.hidden.join('、')}</p>
        <p>{copy('年、月、時干透出','年、月、时干透出','年・月・時干に現れた蔵干')} · {m.exposed.join('、') || copy('無','无','なし')}</p>
        <p>{m.rule==='lu' || m.rule==='blade'
          ? copy(`日主${m.day}逢${m.month}月，優先取${m.name}。`,`日主${m.day}逢${m.month}月，优先取${m.name}。`,`日干が${m.day}で${m.month}月のため、${m.name}を優先します。`)
          : m.rule==='secondary'
            ? copy(`本氣${m.main}未透，只有${m.chosen}透出，按${m.chosen}取${m.name}。`,`本气${m.main}未透，只有${m.chosen}透出，按${m.chosen}取${m.name}。`,`本気の${m.main}が現れず、${m.chosen}だけが現れるため、${m.name}に分類します。`)
            : copy(`按月支本氣${m.main}與日主${m.day}的關係，取${m.name}。`,`按月支本气${m.main}与日主${m.day}的关系，取${m.name}。`,`月支の本気${m.main}と日干${m.day}の関係から${m.name}に分類します。`)}</p>
        <p>{copy('月令只提供分類，是否成格還要看全盤配合。','月令只提供分类，是否成格还要看全盘配合。','月令による分類です。格局の成立には命式全体の確認が必要です。')}</p>
      </div>}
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
