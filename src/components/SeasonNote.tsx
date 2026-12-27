import React, { useState } from 'react';
import type { DaYunItem, LiuNianItem, LiuYueItem, PillarItem } from '../lib/astroEngine';
import { analyzeGanZhiNotices } from '../lib/baziProCalc';
import { periodReading } from '../lib/chartReadings';
import type { Lang } from '../lib/i18n';

interface Props {
  lang: Lang;
  pillars: PillarItem[];
  names: readonly string[];
  cycle: DaYunItem;
  year: LiuNianItem | null;
  month: LiuYueItem | null;
}

export function SeasonNote({ lang, pillars, names, cycle, year, month }: Props) {
  const [topic, setTopic] = useState<'action'|'work'|'relationship'>('action');
  const tr = (tw:string, cn:string, ja:string) => lang==='ja-JP' ? ja : lang==='zh-CN' ? cn : tw;
  const period = month ?? year ?? cycle;
  const day = pillars[2].gan;
  const reading = periodReading(day, period.gan, lang);
  if (!reading) return null;
  const root = period.hiddenStems[0]?.gan;
  const branch = root && periodReading(day,root,lang);
  const title = month ? tr('流月','流月','流月') : year ? '流年' : tr('大運','大运','大運');
  const context = [
    cycle.ganZhi + tr('大運','大运','大運') + ' ' + cycle.startYear + '–' + cycle.endYear,
    year && year.year+'年 '+year.ganZhi,
    month && month.monthLabel+' '+month.ganZhi+' · '+month.jieQiHint+tr('起','起','から'),
  ].filter(Boolean).join('　/　');
  const links = pillars.map((p,i)=>{
    const r=analyzeGanZhiNotices([
      {gan:p.gan,zhi:p.zhi,label:names[i],isTransit:false},
      {gan:period.gan,zhi:period.zhi,label:title,isTransit:true},
    ],lang);
    const tags=[...r.stemRelations,...r.branchHarmonies,...r.branchClashes,
      ...r.transitAlerts.map(s=>s.split('（')[0])];
    return {name:names[i], gz:p.gan+p.zhi, tags};
  });
  const hits = links.filter(l=>l.tags.length);
  const choices = [
    ['action',tr('試一件事','试一件事','試すこと')],
    ['work',tr('工作','工作','仕事')],
    ['relationship',tr('相處','相处','人間関係')],
  ] as const;
  return (
    <section className="rounded-xl border border-[#D8D0DF] bg-[#F5F2F8] px-4 py-3 text-[#30283F] sm:px-5">
      <div aria-live="polite" aria-atomic="true">
        <p className="text-xs leading-6 text-[#635575]">{context}</p>
        <h3 className="mt-1 font-serif text-lg font-semibold">
          {tr('歲時小箋','岁时小笺','歳時の手帖')}　{reading.theme}
        </h3>
        <p className="mt-1 text-sm leading-6">{lang==='ja-JP'
          ? `日干「${day}」から見ると、${title}の天干「${period.gan}」は「${reading.god}」です。`
          : tr(`以日主「${day}」看，${title}天干「${period.gan}」對應「${reading.god}」。`,
               `以日主「${day}」看，${title}天干「${period.gan}」对应「${reading.god}」。`, '')}</p>
      </div>
      <div className="mt-2 flex flex-wrap gap-1">
        {choices.map(([id,label])=><button key={id} type="button" aria-pressed={topic===id}
          onClick={()=>setTopic(id)}
          className="min-h-11 rounded-lg px-3 text-sm aria-pressed:bg-[#395F55] aria-pressed:text-white focus-visible:outline-2 focus-visible:outline-offset-2">
          {label}
        </button>)}
      </div>
      <p aria-live="polite" className="my-2 text-[15px] leading-7">{reading[topic]}</p>
      {branch && <div className="mb-3 border-l-2 border-[#AA8B54] pl-3 text-sm leading-6">
        <span className="font-semibold">{tr('再看地支','再看地支','地支の視点')} · {period.zhi}（{tr('本氣','本气','本気')}{root} · {branch.god}）</span>
        <p>{branch.caution}</p>
      </div>}
      <details className="border-t border-[#D8D0DF]">
        <summary className="cursor-pointer py-3 text-sm font-medium">
          {title} {period.ganZhi} · {tr('與原局的關係','与原局的关系','命式との関係')}
          {hits.length>0 && '　'+hits.map(l=>l.name).join('、')}
        </summary>
        {hits.length===0 ? <p className="pb-2 text-sm">{tr('逐柱比對未見直接關係。三合、三會另見上方干支留意。','逐柱比对未见直接关系。三合、三会另见上方干支留意。','各柱との直接の関係は見つかりません。三合・三会は上の一覧で確認できます。')}</p> : <>
          <div className="text-center font-serif text-lg font-semibold text-[#395F55]">{period.ganZhi}</div>
          <svg viewBox="0 0 400 42" preserveAspectRatio="none" className="block h-10 w-full" aria-hidden="true">
            {links.map((l,i)=>l.tags.length>0 && <path key={i} d={`M200 1 C200 23 ${50+i*100} 14 ${50+i*100} 41`}
              fill="none" stroke="#548073" strokeWidth="1.5" vectorEffect="non-scaling-stroke"/>)}
          </svg>
          <div className="grid grid-cols-4 text-center">
            {links.map((l,i)=><div key={i} className={l.tags.length?'rounded-md bg-[#E0EBE5] py-1 text-[#255748]':'py-1 text-[#6C617D]'}>
              <div className="text-xs">{l.name}</div><div className="font-serif text-lg">{l.gz}</div>
            </div>)}
          </div>
          <ul className="mt-3 space-y-1 text-sm leading-6">
            {hits.map(l=><li key={l.name}><strong>{l.name} {l.gz}</strong>　{l.tags.join('、')}</li>)}
          </ul>
          <p className="my-2 text-xs leading-5 text-[#625673]">{tr('連線只標出兩柱之間的關係。合不一定化，沖也不代表一定有變故。','连线只标出两柱之间的关系。合不一定化，冲也不代表一定有变故。','線は二柱間の関係です。合だけで化を、冲だけで変化を断定できません。')}</p>
        </>}
      </details>
    </section>
  );
}
