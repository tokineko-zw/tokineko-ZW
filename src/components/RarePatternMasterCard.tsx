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
    <section className="spirit-banner rounded-2xl text-[#FAF7F2]" data-rare={rare.length > 0}>
      <button type="button" aria-expanded={expanded} aria-controls={panelId}
        aria-haspopup={!expanded && rare.length ? 'dialog' : undefined}
        className="relative flex w-full items-center gap-2.5 rounded-2xl px-3 py-4 text-left sm:gap-5 sm:px-6 sm:py-5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#EAD4AC] cursor-pointer"
        onClick={() => {
          setOpen(!expanded && rare.length > 0);
          setExpanded(!expanded);
        }}>
        <svg aria-hidden="true" viewBox="0 0 84 84" className="w-14 shrink-0 sm:w-20" fill="none" stroke="currentColor">
          <g stroke="#BAA7DF" fill="#322451">
            <rect x="19" y="12" width="42" height="61" rx="5" transform="rotate(-18 40 65)" />
            <rect x="23" y="12" width="42" height="61" rx="5" transform="rotate(16 44 65)" />
          </g>
          <g stroke="#F2D6A5">
            <rect x="20" y="7" width="44" height="66" rx="5" fill="#3B2962" />
            <path d="M24 17q6 0 6-6h24q0 6 6 6v46q-6 0-6 6H30q0-6-6-6Z" opacity=".6" />
            <circle cx="42" cy="40" r="14" strokeDasharray="1 2" />
            <ellipse cx="42" cy="40" rx="18" ry="7" transform="rotate(-36 42 40)" />
            <path d="M42 23Q43 38 54 40Q43 42 42 57Q41 42 30 40Q41 38 42 23Z" fill="#F7E2BD" />
            <path d="M70 5q0 8 7 8-7 0-7 8 0-8-7-8 7 0 7-8Z" fill="#F7E2BD" />
          </g>
        </svg>
        <span className="flex flex-1 flex-col gap-1.5">
          <span className="font-serif text-lg font-semibold tracking-wider sm:text-2xl">{copy('命盤星靈','命盘星灵','命盤の星霊')}</span>
          {rare.length > 0 ? <span className="text-xs font-medium text-[#F9D99C] sm:text-sm">
            {copy(`發現 ${rare.length} 個稀有命格`,`发现 ${rare.length} 个稀有命格`,`希少な命格が${rare.length}件`)}
          </span> : <span className="text-xs text-[#E1D4F5] sm:text-sm">
            {copy('專屬星卡與五維氣質','专属星卡与五维气质','星霊カードと五つの気質')}
          </span>}
        </span>
        <span className="spirit-action flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-3 text-sm font-semibold sm:px-6 sm:text-base">
          <span>{expanded ? copy('收起星靈','收起星灵','閉じる') : copy('解鎖星靈','解锁星灵','星霊を開く')}</span>
          <svg aria-hidden="true" viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.6">
            <path d={expanded ? 'M3 10l5-5 5 5' : 'M2 8h12m-5-5 5 5-5 5'} />
          </svg>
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
    </>
  );
}
