import React, { useEffect, useState } from 'react';
import { Check, Bell } from 'lucide-react';
import type { Lang } from '../lib/i18n';
import { pick } from '../lib/memberClient';
import { currentSolarMonth, pastWeek, readVisit, type VisitState } from '../lib/memberReturn';
import { timelinePrompt } from '../lib/reportTimeline';

interface RhythmProps {
  storageKey: string;
  today: string;
  lang: Lang;
  dayMaster: string;
  compact?: boolean;
  onDaily?: () => void;
}

export function MemberRhythm({ storageKey, today, lang, dayMaster, compact, onDaily }: RhythmProps) {
  const [month, setMonth] = useState(() => currentSolarMonth(Date.now(), lang));
  const [failed, setFailed] = useState(false);
  const load = () => {
    try { return readVisit(localStorage.getItem(storageKey), today); }
    catch { return readVisit(null, today); }
  };
  const [visit, setVisit] = useState(load);

  useEffect(() => {
    // Prune dates outside the visible week on return, even without a new check-in.
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const clean = readVisit(raw, today);
        if (!clean.days.length && !clean.reminders) localStorage.removeItem(storageKey);
        else if (raw !== JSON.stringify(clean)) localStorage.setItem(storageKey, JSON.stringify(clean));
      }
    } catch { /* Show an error only when the user tries to save. */ }
  }, [storageKey, today]);

  useEffect(() => {
    const refresh = () => setMonth(currentSolarMonth(Date.now(), lang));
    const sync = (event: StorageEvent) => {
      if (event.key === storageKey || event.key === null) setVisit(readVisit(event.newValue, today));
    };
    const timer = window.setTimeout(refresh, Math.max(1000, Math.min(86400000, month.nextAt - Date.now() + 100)));
    window.addEventListener('storage', sync);
    window.addEventListener('focus', refresh);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('storage', sync);
      window.removeEventListener('focus', refresh);
    };
  }, [lang, storageKey, today, month]);

  const update = (patch: Partial<VisitState>) => {
    const next = { ...load(), ...patch };
    try {
      if (!next.days.length && !next.reminders) localStorage.removeItem(storageKey);
      else localStorage.setItem(storageKey, JSON.stringify(next));
      setVisit(next);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  };
  const unread = visit.reminders && visit.seen !== month.start;
  const marked = visit.days.includes(today);
  const title = pick(lang, {cn:'新节气月提醒',tw:'新節氣月提醒',ja:'新しい節入りのお知らせ'});
  if (compact) return unread && onDaily ? (
    <button type="button" onClick={onDaily} className="text-xs text-[#F5C96B] underline underline-offset-4 py-2">
      {month.term} · {title}
    </button>
  ) : null;

  return (
    <div className="rounded-xl bg-[#F0EDF6] border border-[#DDD6E8] p-4 space-y-3 text-[#46365E]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">
          {pick(lang, {cn:'近七天',tw:'近七天',ja:'直近7日間'})} · {visit.days.length}/7
        </h3>
        <button type="button" aria-pressed={marked}
          onClick={() => update({days: marked ? visit.days.filter(d => d !== today) : [...visit.days, today]})}
          className="text-xs px-3 min-h-10 rounded-lg border border-[#BFB1D4] bg-white/70 hover:bg-white">
          {marked ? pick(lang,{cn:'今天已记录 · 撤销',tw:'今天已記錄 · 撤銷',ja:'記録済み · 取り消す'})
            : pick(lang,{cn:'今天完成了一件小事',tw:'今天完成了一件小事',ja:'今日は一つできた'})}
        </button>
      </div>
      <ol className="grid grid-cols-7 text-center gap-1 text-xs">
        {pastWeek(today).map(day => {
          const done = visit.days.includes(day);
          return <li key={day} aria-current={day === today ? 'date' : undefined}
            className={`rounded-lg py-2 ${done ? 'bg-[#594475] text-white' : 'bg-white/60'}`}>
            <span>{day === today ? pick(lang,{cn:'今天',tw:'今天',ja:'今日'}) : day.slice(5).replace('-', '/')}</span>
            {done ? <Check aria-hidden="true" className="mx-auto size-4"/> : <span aria-hidden="true" className="block h-4">·</span>}
            <span className="sr-only">{done ? pick(lang,{cn:'已记录',tw:'已記錄',ja:'記録あり'}) : pick(lang,{cn:'未记录',tw:'未記錄',ja:'記録なし'})}</span>
          </li>;
        })}
      </ol>
      <div className="border-t border-[#DDD6E8] pt-3 space-y-2">
        <div className="flex flex-wrap justify-between items-center gap-2">
          <span className="text-sm font-semibold">{month.term} · {month.ganZhi}月</span>
          <label className="flex items-center gap-2 text-xs cursor-pointer min-h-9">
            <input type="checkbox" checked={visit.reminders} className="size-4 accent-[#594475]"
              onChange={event => update({ reminders: event.target.checked, seen: event.target.checked ? month.start : '' })}/>
            {pick(lang,{cn:'交节时站内提醒',tw:'交節時站內提醒',ja:'節入りをサイト内で通知'})}
          </label>
        </div>
        {unread && <div className="flex items-center gap-2 text-xs" role="status">
          <Bell className="size-4"/>{title}
          <button type="button" className="underline py-2" onClick={() => update({seen: month.start})}>
            {pick(lang,{cn:'标为已读',tw:'標為已讀',ja:'既読にする'})}
          </button>
        </div>}
        <p className="text-sm leading-relaxed">{timelinePrompt(dayMaster, month.ganZhi[0], false, lang)}</p>
        <p className="text-xs">{pick(lang,{cn:'下次交节',tw:'下次交節',ja:'次の節入り'})} · {month.nextTerm} {month.end.slice(0,16)} (UTC+8)</p>
      </div>
      <div className="flex flex-wrap justify-between items-center gap-2 text-xs">
        <span>{pick(lang,{cn:'记录和提醒只保存在此浏览器，不发送邮件。',tw:'記錄和提醒只儲存在此瀏覽器，不傳送郵件。',ja:'記録と通知設定はこのブラウザだけに保存されます。メールは届きません。'})}</span>
        {visit.days.length > 0 && <button type="button" onClick={() => update({days: []})} className="underline py-2">
          {pick(lang,{cn:'清除记录',tw:'清除記錄',ja:'記録を消去'})}
        </button>}
      </div>
      {failed && <p role="alert" className="text-xs">{pick(lang,{cn:'浏览器未能保存，请检查存储设置。',tw:'瀏覽器無法儲存，請檢查儲存設定。',ja:'ブラウザの保存設定をご確認ください。'})}</p>}
    </div>
  );
}
