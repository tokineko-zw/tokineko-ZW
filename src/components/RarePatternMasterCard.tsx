import { monthPattern } from '../lib/monthPattern';
import React, { useMemo, useState, useId, useRef } from 'react';
import type { FullChartResult } from '../lib/astroEngine';
import type { Lang } from '../lib/i18n';
import { evaluateChartRarity } from '../lib/rarePatterns';

const RarePatternSsrReveal = React.lazy(() =>
  import('./RarePatternSsrReveal').then(module => ({ default: module.RarePatternSsrReveal }))
);

export function RarePatternMasterCard({ chart, lang, unlocked, children }: {
  children: React.ReactNode;
  chart: FullChartResult;
  lang: Lang;
  unlocked: boolean;
}) {
  const report = useMemo(() => evaluateChartRarity(chart, chart.bazi.shenShaFull || [], lang), [chart, lang]);
  const patterns = report.patterns.filter(p => p.id !== 'balanced_signature');
  const rare = patterns.filter(p => p.tier === 'legendary' || p.tier === 'rare');
  const [open, setOpen] = useState(false);
  const details = useRef<HTMLDetailsElement>(null);
  const [expanded, setExpanded] = useState(false);
  const panelId = useId();
  if (chart.input.unknownTime) return null;
  const m = monthPattern(chart.bazi.pillars, lang);
  const copy = (tw:string, cn:string, ja:string) => lang==='ja-JP' ? ja : lang==='zh-CN' ? cn : tw;

  return (
    <>
    {(m || patterns.length > 0) && <details ref={details} className="rounded-2xl border border-[#DDD4F6]/20 bg-[#1D1039]/70 px-5 py-4 text-[#FAF7F2]">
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
    </details>}

    <section className="rounded-2xl border border-[#CFC0EA]/25 bg-gradient-to-r from-[#24173F] to-[#342254] text-[#FAF7F2]">
      <button type="button" aria-expanded={expanded} aria-controls={panelId}
        className="flex w-full items-center gap-3 rounded-2xl p-4 text-left sm:px-6 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#EAD4AC] cursor-pointer"
        onClick={() => {
          setOpen(!expanded && rare.length > 0);
          setExpanded(!expanded);
        }}>
        <svg aria-hidden="true" viewBox="0 0 48 48" className="size-11 shrink-0 text-[#EAD4AC]" fill="none" stroke="currentColor">
          <circle cx="24" cy="24" r="20" opacity=".4" />
          <ellipse cx="24" cy="24" rx="23" ry="9" transform="rotate(-35 24 24)" opacity=".7" />
          <path d="M24 10 Q25 23 35 24 Q25 25 24 38 Q23 25 13 24 Q23 23 24 10Z" fill="currentColor" />
          <circle cx="36" cy="8" r="2" fill="currentColor" />
        </svg>
        <span className="flex-1 font-serif text-base tracking-wider">
          {copy('命盤星靈','命盘星灵','命盤の星霊')}
        </span>
        <span className="rounded-full border border-[#EAD4AC]/50 bg-[#EAD4AC]/10 px-4 py-2.5 text-sm font-medium text-[#F2DEBD]">
          {expanded ? copy('收起星靈','收起星灵','閉じる') : copy('解鎖星靈','解锁星灵','星霊を開く')}
        </span>
      </button>
      <div id={panelId} hidden={!expanded}>
        {expanded && <div className="space-y-4 px-2 pb-2 sm:px-4 sm:pb-4">
          {rare.length>0 && <>
            <button type="button" onClick={()=>setOpen(true)} aria-haspopup="dialog"
              className="flex flex-wrap items-center gap-x-3 gap-y-1 w-full rounded-xl border border-starlight-muted/25 bg-velvet-elevated px-4 py-3 text-left text-sm text-starlight-muted hover:border-starlight-muted/60">
              <strong className={rare[0].tier === "legendary" ? "text-base text-gold" : "text-base text-[#C9BDF1]"}>{rare[0].tier==='legendary'?'SSR':'SR'} · {rare[0].name}</strong>
              <span>{copy('稀有度估值','稀有度估值','希少度の目安')} {rare[0].occurrencePct}%</span>
              <span className="ml-auto">{copy('重播星卡','重播星卡','星札をもう一度見る')} {rare.length>1?'×'+rare.length:''} →</span>
            </button>
            {open && <React.Suspense fallback={<p role="status" className="text-center text-sm">
              {copy('正在載入星卡…','正在加载星卡…','星札を読み込み中…')}
            </p>}>
              <RarePatternSsrReveal open pillars={chart.bazi.pillars} patterns={rare} lang={lang} unlocked={unlocked}
              overallPercentileTop={report.overallPercentileTop} oneInN={report.oneInN}
              onClose={()=>setOpen(false)} onViewDetails={()=>{
                if (details.current) {
                  details.current.open=true;
                  details.current.scrollIntoView({block:'center'});
                }
              }}/>
            </React.Suspense>}
          </>}
          <React.Suspense fallback={<p role="status" className="p-4 text-center text-sm">
            {copy('正在載入星靈…','正在加载星灵…','星霊を読み込み中…')}
          </p>}>
            {children}
          </React.Suspense>
        </div>}
      </div>
    </section>
    </>
  );
}
