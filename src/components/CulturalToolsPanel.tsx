import React, { useId, useRef, useState } from 'react';
import { CalendarCheck2, ChevronDown, MoonStar, Sparkles, User } from 'lucide-react';
import type { Lang } from '../lib/i18n';
import {
  analyzeDream, analyzeName, culturalText, selectAuspiciousDates, type DateOccasion, type PersonalDateProfile,
} from '../lib/culturalTools';

import { castXiaoLiuRenByNumbers, castXiaoLiuRenByTime } from '../lib/xiaoLiuRen';

const icons = [User, CalendarCheck2, MoonStar, Sparkles];
const field = 'mt-1.5 block w-full min-w-0 min-h-[48px] rounded-[12px] border border-white/14 bg-[#120c24] px-3.5 text-[15px] font-normal text-white placeholder:text-[#9f94b8] focus:border-[#ebcf9b] focus:outline-none [color-scheme:dark]';
const label = 'block min-w-0 text-[13px] font-medium text-[#d7cee8]';
const card = 'rounded-[14px] border border-[#ebcf9b]/25 bg-[#150d28]/90 p-4 space-y-2';
const gold = 'text-[#efd2a0] font-semibold';
const badges = {
  recommended: 'bg-[#ffdfae] text-[#37233b]',
  neutral: 'bg-white/10 text-white/90',
  avoid: 'bg-[#453956] text-[#d9cce9]',
};

export type CulturalJump = { tab: 0 | 1 | 2 | 3; dream?: string; occasion?: DateOccasion; seq: number };

export function CulturalToolsPanel({ lang, personalProfile, jump }: { jump?: CulturalJump; lang: Lang; personalProfile?: PersonalDateProfile }) {
  const t = culturalText(lang);
  const tabs = [t('姓名解析', '姓名解析', '姓名解析'), t('择日参考', '擇日參考', '日選び'), t('梦境解析', '夢境解析', '夢の解釈'), '小六壬'];
  const [tab, setTab] = useState(0);
  const [activeJump, setActiveJump] = useState<CulturalJump>();
  function selectTab(next: number) {
    if (next !== tab) setActiveJump(undefined);
    setTab(next);
  }
  const id = useId();
  const panel = useRef<HTMLElement>(null);
  React.useEffect(() => {
    if (!jump) return;
    setActiveJump(jump);
    setTab(jump.tab);
    const frame = requestAnimationFrame(() => panel.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }));
    return () => cancelAnimationFrame(frame);
  }, [jump]);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  return (
    <section ref={panel} data-cultural-tools className="ex-group">
      <h2><Sparkles size={19} aria-hidden="true" />{t('民俗与解梦', '民俗與解夢', '姓名・暦・夢')}</h2>
      <div role="tablist" aria-label={t('文化工具', '文化工具', '文化ツール')} className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3.5">
        {tabs.map((label, i) => {
          const Icon = icons[i];
          return (
            <button key={i} type="button" id={id + i} role="tab" aria-selected={i === tab}
              aria-controls={id + 'panel' + i} tabIndex={i === tab ? 0 : -1}
              ref={el => { buttons.current[i] = el; }}
              className={'flex min-h-[48px] items-center justify-center gap-1.5 rounded-[14px] border text-sm font-medium transition-colors sm:text-[15px] max-[360px]:flex-col max-[360px]:gap-0 ' +
                (tab === i ? 'bg-[#473858] text-[#ffdfae] border-[#ebcf9b]' : 'bg-[#201739e8] border-[#c1aaed32] hover:bg-[#35284b]')}
              onClick={() => selectTab(i)}
              onKeyDown={e => {
                const next = ({ ArrowRight: (i + 1) % tabs.length, ArrowLeft: (i + tabs.length - 1) % tabs.length, Home: 0, End: tabs.length - 1 } as Record<string, number>)[e.key];
                if (typeof next !== 'number') return;
                e.preventDefault();
                selectTab(next);
                buttons.current[next]?.focus();
              }}>
              <Icon size={17} aria-hidden="true" />{label}
            </button>
          );
        })}
      </div>
      {tabs.map((_, i) => (
        <div key={i} role="tabpanel" hidden={tab !== i} id={id + 'panel' + i} aria-labelledby={id + i}>
          {tab === i && (i === 3 ? <XiaoLiuRenTool key={lang} lang={lang} /> :
            <ToolForm jump={activeJump} personalProfile={personalProfile} key={lang + JSON.stringify(personalProfile) + activeJump?.seq} lang={lang} tab={tab} />)}
        </div>
      ))}
    </section>
  );
}

function XiaoLiuRenTool({ lang }: { lang: Lang }) {
  const t = culturalText(lang);
  const [manual, setManual] = useState(false);
  const [result, setResult] = useState<ReturnType<typeof castXiaoLiuRenByTime> | null>(null);
  const modes = [t('按当前时辰一键起课','按目前時辰一鍵起課','今の時刻で占う'), t('自选三数起课','自選三數起課','三つの数で占う')];
  const button = 'min-h-[48px] rounded-xl border px-2 text-sm font-medium ';
  const selected = 'border-[#ebcf9b] bg-[#473858] text-[#ffdfae]';
  const p = result?.provenance;
  const final = result?.final;
  return <div className="mt-4 space-y-4 text-sm leading-relaxed text-[#ded5ee]">
    <div className="grid grid-cols-2 gap-2">
      {modes.map((mode,i) => <button key={mode} type="button" aria-pressed={manual === (i === 1)}
        className={button + (manual === (i === 1) ? selected : 'border-white/15 bg-[#201739]')}
        onClick={() => {
          setManual(i === 1);
          setResult(i === 0 ? castXiaoLiuRenByTime(new Date(), lang) : null);
        }}>{mode}</button>)}
    </div>
    <p>{t('仅在本机计算，输入不会上传。','僅在本機計算，輸入不會上傳。','端末内で計算し、入力内容は送信しません。')}</p>
    {manual && <form className="space-y-3" onInput={() => setResult(null)} onSubmit={event => {
      event.preventDefault();
      const [a,b,c] = new FormData(event.currentTarget).getAll('number').map(Number);
      setResult(castXiaoLiuRenByNumbers(a,b,c,lang));
    }}>
      <div className="grid grid-cols-3 gap-2">
        {[1,2,3].map(n => <label key={n} className={label}>
          {t('第'+n+'数','第'+n+'數',n+'つ目')}
          <input className={field} name="number" type="number" inputMode="numeric" required min={1} max={999} step={1} placeholder="1–999" />
        </label>)}
      </div>
      <button className={button + selected + ' w-full'} type="submit">{t('起课','起課','占う')}</button>
    </form>}
    <div aria-live="polite" className="space-y-3">
      {result && final && p && <>
        <ol className="flex items-center gap-1">
          {result.steps.map((s,i) => <li key={s.stage} className="flex min-w-0 flex-1 items-center gap-1">
            {i > 0 && <span aria-hidden="true">→</span>}
            <div className={'flex-1 rounded-xl border py-3 text-center ' + (i === 2 ? selected : 'border-white/15 bg-[#201739]')}>
              <span className="text-xs">{['初','中',t('终','終','終')][i]} · {s.count}</span>
              <strong className="block font-serif text-lg">{s.name}</strong>
              <span className="text-xs">{s.element} · {s.rhythm}</span>
            </div>
          </li>)}
        </ol>
        <article className={card}>
          <h3 className={gold}>{final.name} · {final.image}</h3>
          <p>{final.reminder}</p>
          <p><span className={gold}>{t('可尝试','可嘗試','提案')}　</span>{final.action}</p>
          <p><span className={gold}>{t('留意','留意','注意点')}　</span>{final.boundary}</p>
        </article>
        <details className={card}>
          <summary className={gold + ' min-h-[48px] cursor-pointer leading-[48px]'}>{t('装课口径依据卡','裝課口徑依據卡','算出方法と根拠')}</summary>
          <p>{p.method} · {p.inputs.join(' / ')}</p>
          {p.solar && <p>{t('公历','公曆','新暦')} {p.solar}<br/>{t('农历','農曆','旧暦')} {p.lunar}</p>}
          <p className={gold}>{p.path}</p>
          <p>{p.rule}</p>
        </details>
        <p className="text-xs text-[#c5b9da]">{result.disclaimer}</p>
      </>}
    </div>
  </div>;
}

function ToolForm({ lang, tab, personalProfile, jump }: { jump?: CulturalJump; lang: Lang; tab: number; personalProfile?: PersonalDateProfile }) {
  const t = culturalText(lang);

  const [occasion, setOccasion] = useState<DateOccasion>(jump?.occasion ?? 'move');
  const occasions: Record<DateOccasion, string> = {
    move: t('搬家', '搬家', '引っ越し'), sign: t('签约', '簽約', '契約'), open: t('开业', '開業', '開業'),
    wedding: t('婚礼', '婚禮', '結婚式'), travel: t('出行', '出行', '旅行'), study: t('学习', '學習', '学習'),
  };
  const levels = {
    recommended: t('较契合', '較契合', 'おすすめ'), neutral: t('一般', '一般', '中立'), avoid: t('可另选', '可另選', '別日も検討'),
  };

  const [output, setOutput] = useState<React.ReactNode>(() => {
    if (!jump?.dream) return null;
    const data = new FormData();
    data.set('dream', jump.dream);
    return calculate(data);
  });

  function calculate(form: FormData) {
    const read = (key: string) => String(form.get(key) ?? '').trim();
    if (tab === 0) {
      const raw = read('counts');
      const result = analyzeName({
        surname: read('family'), givenName: read('given'),
        strokesOverride: raw ? raw.normalize('NFKC').split(/[\s,、]+/).map(Number) : undefined,
      }, lang);
      if (result.ok === false) return result.error;
      return (
        <div className={card}>
          <p>{result.note}</p>
          <p>{t('笔画', '筆畫', '画数')} {result.strokes.join(' · ')}</p>
          <p className={gold}>{t('三才', '三才', '三才')}　{result.talents.join(' · ')}</p>
          <div className="grid grid-cols-5 gap-1 text-center">
            {result.grids.map(g => <div className="rounded-[12px] bg-white/[0.04] border border-white/10 py-2.5" key={g.label}>
              {g.label}<strong className="block text-lg text-[#efd2a0]">{g.value}</strong>{g.element}
            </div>)}
          </div>
          <p>{result.reading}</p>
        </div>
      );
    }
    if (tab === 1) {
      const result = selectAuspiciousDates({
        profile: form.has('personal') ? personalProfile : undefined,
        startDate: read('start'), days: Number(read('days')), occasion: read('occasion') as DateOccasion,
      }, lang);
      if (result.ok === false) return result.error;
      return (
        <>
          <p className="mb-3">{result.note}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {result.dates.map(d => (
              <article className={card} key={d.date}>
                <div className={'flex flex-wrap justify-between gap-2 text-base ' + gold}>
                  <time>{d.date}</time><strong className={'rounded-full px-2.5 py-1 text-xs font-medium ' + badges[d.level]}>{levels[d.level]}</strong>
                </div>
                <p>{t('农历', '農曆', '旧暦')} {d.lunarDate} · {d.ganZhi}日 · {t('建除', '建除', '十二直')} {d.zhiXing}</p>
                <p>{d.reason}</p>
                <p>{t('宜', '宜', '向くこと')}　{d.yi.join('、') || '—'}<br />
                  {t('忌', '忌', '控えること')}　{d.ji.join('、') || '—'}</p>
              </article>
            ))}
          </div>
        </>
      );
    }
    const result = analyzeDream(read('dream'), lang);
    if (result.ok === false) return result.error;
    return (
      <div className={card}>
        {result.matches.map(m => <p key={m} className={gold}>{m}</p>)}
        <p>{result.reflection}</p>
        <ol className="list-decimal pl-5">{result.actions.map(a => <li key={a}>{a}</li>)}</ol>
      </div>
    );
  }

  const submit = (
    <button type="submit" className="btn-imperial-gold w-full sm:w-auto min-h-[48px] px-6 rounded-[12px] text-[15px] whitespace-nowrap cursor-pointer">
      {t('查看结果', '查看結果', '結果を見る')}
    </button>
  );
  const privacy = (
    <p className="text-xs leading-5 text-[#b8acd8]">
      {t('仅在本机即时计算，不上传、不保存输入。切换工具会清空内容。', '僅在本機即時計算，不上傳、不儲存輸入。切換工具會清空內容。', '端末内で処理し、入力内容は送信・保存しません。タブを切り替えると入力は消えます。')}
    </p>
  );

  return (
    <form autoComplete="off" spellCheck={false} className="mt-3.5 rounded-[18px] border border-[#c1aaed32] bg-[#201739e8] p-4 sm:p-5 text-sm leading-6"
      onChange={e => setOutput(e.target instanceof HTMLInputElement && e.target.name === 'personal' && output
        ? calculate(new FormData(e.currentTarget)) : null)}
      onSubmit={e => { e.preventDefault(); setOutput(calculate(new FormData(e.currentTarget))); }}>
      {tab === 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-[1fr_1fr_1.5fr_auto] sm:items-end">
          <label className={label}>姓 (1–2)<input name="family" className={field} required /></label>
          <label className={label}>名 (1–3)<input name="given" className={field} required /></label>
          <label className={label + ' col-span-2 sm:col-span-1'}>{t('自填笔画（选填，按姓、名逐字用空格分隔）', '自填筆畫（選填，按姓、名逐字用空格分隔）', '画数（任意、姓と名の順に一文字ずつ空白で区切る）')}
            <input name="counts" className={field} placeholder="4 3 8" />
          </label>
          <div className="col-span-2 sm:col-span-1">{submit}</div>
        </div>
      )}
      {tab === 1 && (
        <div className="grid gap-3 sm:grid-cols-[1.25fr_0.75fr_1fr_auto] sm:items-end">
          {personalProfile && <label className="col-span-full flex items-center gap-3 rounded-[14px] border border-amber-200/30 px-4 py-2 min-h-[48px] cursor-pointer font-sans">
            <input name="personal" defaultChecked type="checkbox" className="size-5 accent-amber-200" />
            <span>{t('结合当前命盘择日（避开冲日支 · 参考喜用）','結合目前命盤擇日（避開沖日支 · 參考喜用）','命盤を使って選ぶ（日支との冲を避け、喜用を参考に）')}
              <small className="block">{personalProfile.label} · {t('仅在本机计算','僅在本機計算','端末内のみで計算')}</small>
            </span>
          </label>}
          <label className={label}>{t('起始日期', '起始日期', '開始日')}<input type="date" className={field} required name="start" /></label>
          <label className={label}>{t('天数', '天數', '日数')} (1–30)<input type="number" min="1" max="30" defaultValue="14" required name="days" className={field} /></label>
          <label className={label}>{t('事项', '事項', '目的')}
            <span className="relative mt-1.5 block min-w-0">
              <select
                name="occasion"
                value={occasion}
                onChange={(e) => setOccasion(e.target.value as DateOccasion)}
                className="peer absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0 [color-scheme:dark]"
              >
                {Object.entries(occasions).map(([key, value]) => <option key={key} value={key}>{value}</option>)}
              </select>
              <span aria-hidden="true" className="pointer-events-none flex min-h-[48px] items-center justify-between gap-2 rounded-[12px] border border-white/14 bg-[#120c24] px-3.5 text-[15px] font-normal text-white peer-focus-visible:border-[#ebcf9b] peer-focus-visible:ring-2 peer-focus-visible:ring-[#ebcf9b]/30">
                <span className="min-w-0 truncate">{occasions[occasion]}</span>
                <ChevronDown className="h-4 w-4 shrink-0 text-[#c8bfd9]" />
              </span>
            </span>
          </label>
          {submit}
        </div>
      )}
      {tab === 2 && (
        <label className={label}>{t('梦境描述', '夢境描述', '夢の内容')} (2–300)
          <textarea defaultValue={jump?.dream} name="dream" rows={3} required className={field + ' p-3.5 leading-6'} />
        </label>
      )}
      <div className="mt-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        {privacy}
        {tab === 2 && submit}
      </div>
      <div aria-live="polite" className="mt-4 empty:hidden">{output}</div>
    </form>
  );
}
