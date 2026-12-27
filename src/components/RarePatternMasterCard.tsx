import { RarePatternSsrReveal } from './RarePatternSsrReveal';
import { monthPattern } from '../lib/monthPattern';
import React, { useMemo, useState, useEffect, useRef } from 'react';
import type { FullChartResult } from '../lib/astroEngine';
import type { Lang } from '../lib/i18n';
import { evaluateChartRarity } from '../lib/rarePatterns';

export function RarePatternMasterCard({ chart, lang, unlocked, consumeReveal }: {
  consumeReveal?: () => boolean;
  chart: FullChartResult;
  lang: Lang;
  unlocked: boolean;
}) {
  const report = useMemo(() => evaluateChartRarity(chart, chart.bazi.shenShaFull || [], lang), [chart, lang]);
  const patterns = report.patterns.filter(p => p.id !== 'balanced_signature');
  const rare = patterns.filter(p => p.tier === 'legendary' || p.tier === 'rare');
  const [open, setOpen] = useState(false);
  const details = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (consumeReveal?.() && rare.length && !chart.input.unknownTime) setOpen(true);
  }, [consumeReveal, rare.length, chart.input.unknownTime]);
  if (chart.input.unknownTime) return null;
  const m = monthPattern(chart.bazi.pillars, lang);
  if (!m && !patterns.length) return null;
  const copy = (tw:string, cn:string, ja:string) => lang==='ja-JP' ? ja : lang==='zh-CN' ? cn : tw;

  return (
    <>
    {rare.length>0 && <>
      <button type="button" onClick={()=>setOpen(true)} aria-haspopup="dialog"
        className="flex flex-wrap items-center gap-x-3 gap-y-1 w-full rounded-xl border border-starlight-muted/25 bg-velvet-elevated px-4 py-3 text-left text-sm text-starlight-muted hover:border-starlight-muted/60">
        <strong className={rare[0].tier === "legendary" ? "text-base text-gold" : "text-base text-[#C9BDF1]"}>{rare[0].tier==='legendary'?'SSR':'SR'} · {rare[0].name}</strong>
        <span>{copy('稀有度估值','稀有度估值','希少度の目安')} {rare[0].occurrencePct}%</span>
        <span className="ml-auto">{copy('揭曉星卡','揭晓星卡','星札を見る')} {rare.length>1?'×'+rare.length:''} →</span>
      </button>
      {open && <RarePatternSsrReveal open pillars={chart.bazi.pillars} patterns={rare} lang={lang} unlocked={unlocked}
        overallPercentileTop={report.overallPercentileTop} oneInN={report.oneInN}
        onClose={()=>setOpen(false)} onViewDetails={()=>{
          if (details.current) {
            details.current.open=true;
            details.current.scrollIntoView({block:'center'});
          }
        }}/>}
    </>}
    <details ref={details} className="rounded-2xl border border-[#DDD4F6]/20 bg-[#1D1039]/70 px-5 py-4 text-[#FAF7F2]">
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
            <span className="ml-2 text-xs text-[#D8C9EC]">{copy('稀有度估值','稀有度估值','希少度の目安')} {p.occurrencePct}%</span>
            <div className="text-[#DDD4F6]">{p.triggerTag}</div>
            {unlocked && <p className="mt-2">{p.masterReading}</p>}
          </li>
        ))}
      </ul>
    </details>
    </>
  );
}
