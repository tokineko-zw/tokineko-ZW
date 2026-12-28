import React, {useEffect, useState} from 'react';
import type {BirthInput} from '../lib/astroEngine';
import type {Lang} from '../lib/i18n';

export async function journalKey(owner:string, b:BirthInput) {
  const name = (b.name ?? '').trim();
  const autoLabels = ['本人主档','本人主檔','自分（本命）',b.date];
  const scope = JSON.stringify([owner,autoLabels.includes(name)?'':name,b.gender,b.calendar,b.date,!!b.isLeapMonth,
    !!b.unknownTime,b.unknownTime?null:[b.hour,b.minute],b.regionId,b.city,b.lateZiRule??"current",b.ziweiSchool??"default",
    b.leapMonthRule??"split15",b.applyChinaDst??true,b.occurrence]);
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(scope));
  return 'tokineko.notes.v1.'+Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');
}

export function journalText(notes: Record<string,string>, lang: Lang) {
  const label = lang === 'zh-TW' ? '全盤' : lang === 'ja-JP' ? '命式全体' : '全盘';
  return Object.keys(notes).filter(id => (id === 'general' || /^\d{4}$/.test(id)) && notes[id].trim())
    .sort((a,b) => a === 'general' ? -1 : b === 'general' ? 1 : Number(a)-Number(b))
    .map(id => '【' + (id === 'general' ? label : id+'年') + '】\n' + notes[id].trim())
    .join('\n\n').replace(/\r?\n/g, '\r\n');
}

export function ChartJournal({owner,input,year,lang}: {owner:string;input:BirthInput;year?:number;lang:Lang}) {
  const copy = (a:string,b:string,c:string) => lang==='zh-CN'?a:lang==='zh-TW'?b:c;
  const [key,setKey] = useState('');
  const [saved,setSaved] = useState<Record<string,string>>({});
  const [draft,setDraft] = useState<Record<string,string>>({});
  const [error,setError] = useState(false);
  const [done,setDone] = useState('');
  const [remove,setRemove] = useState('');
  const [feedback,setFeedback] = useState('');
  const backup = journalText(saved,lang);
  async function copyNotes() {
    try {
      await navigator.clipboard.writeText(backup);
      setFeedback(copy('已复制','已複製','コピーしました'));
    } catch {
      setFeedback(copy('复制失败，请下载 TXT','複製失敗，請下載 TXT','コピーできません。TXT を保存してください'));
    }
  }
  function download() {
    const url = URL.createObjectURL(new Blob(['\uFEFF',backup], {type:'text/plain;charset=utf-8'}));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'tokineko-notes.txt';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  const slot = String(year ?? 'general');
  const title = (id:string) => id==='general'?copy('全盘','全盤','命式全体'):id+'年';
  useEffect(()=>{
    let active=true;
    setKey('');setSaved({});setDraft({});setError(false);
    journalKey(owner,input).then(id=>{
      if(!active)return;
      const notes=JSON.parse(localStorage.getItem(id) ?? '{}');
      if(!notes || typeof notes!=='object' || Array.isArray(notes) || Object.values(notes).some(v=>typeof v!=='string')) throw Error();
      setSaved(notes);setDraft(notes);setKey(id);
    }).catch(()=>{if(active)setError(true)});
    return ()=>{active=false};
  },[owner,input]);
  useEffect(()=>{setRemove('');setDone('')},[slot]);
  useEffect(()=>setFeedback(''),[slot,backup,lang]);
  function save(deleting=false) {
    try {
      const current=JSON.parse(localStorage.getItem(key) ?? '{}');
      if(current[slot]!==saved[slot]) {setError(true);return}
      if(deleting) delete current[slot]; else current[slot]=draft[slot].trim();
      if(Object.keys(current).length) localStorage.setItem(key,JSON.stringify(current));
      else localStorage.removeItem(key);
      setSaved(current);setDraft(prev=>({...prev,[slot]:current[slot]??''}));
      setDone(slot);setRemove('');setError(false);
    } catch {setError(true)}
  }
  const dirty=(draft[slot]??'')!==(saved[slot]??'');
  return <details className="print:hidden border-y border-[#DED9E4] text-sm text-[#51416E]">
    <summary className="cursor-pointer py-3 font-semibold">{copy('命盘笔记','命盤筆記','命式ノート')} · {title(slot)} {Object.keys(draft).some(k=>draft[k] !== (saved[k]??''))?'•':''}</summary>
    <div className="pb-3 space-y-2">
      <p className="text-xs">{copy('仅保存在此浏览器，共用设备请勿记录隐私。离开前请保存。','僅儲存在此瀏覽器，共用裝置請勿記錄隱私。離開前請儲存。','このブラウザのみに保存します。共有端末では個人情報を避け、離れる前に保存してください。')}</p>
      <textarea aria-label={title(slot)} rows={3} maxLength={2000} disabled={!key}
        className="w-full rounded-xl border border-[#CEC5DC] bg-white p-3 text-base text-[#302640]"
        placeholder={copy('发生了什么？哪些和预想不同？','發生了什麼？哪些和預想不同？','何が起き、何が予想と違いましたか？')}
        value={draft[slot]??''} onChange={e=>{setDraft({...draft,[slot]:e.target.value});setDone('');setRemove('')}}/>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" disabled={!dirty||!draft[slot]?.trim()} onClick={()=>save()} className="min-h-11 rounded-lg bg-[#51416E] px-4 text-white disabled:opacity-50">{copy('保存','儲存','保存')}</button>
        {saved[slot] && <button type="button" className="min-h-11" onClick={()=>remove===slot?save(true):setRemove(slot)}>{remove===slot?copy('确认删除','確認刪除','削除を確定'):copy('删除','刪除','削除')}</button>}
        <span role="status">{error?copy('存储异常或记录已变更，请复制草稿后刷新。','儲存異常或紀錄已變更，請複製草稿後重新整理。','保存できません。下書きをコピーし再読み込みしてください。'):dirty?copy('未保存','未儲存','未保存'):done===slot?copy('已更新','已更新','更新済み'):''}</span>
      </div>
      {backup && <div className="flex flex-wrap items-center gap-x-4 text-xs">
        <span>{copy('本盘全部已保存笔记','本盤全部已儲存筆記','この命式の保存済みノート全件')}</span>
        <button type="button" className="min-h-11 underline underline-offset-4" onClick={copyNotes}>{copy('复制','複製','コピー')}</button>
        <button type="button" className="min-h-11 underline underline-offset-4" onClick={download}>{copy('下载 TXT','下載 TXT','TXT を保存')}</button>
        <span role="status">{feedback}</span>
      </div>}
      {Object.keys(saved).sort().reverse().filter(k=>k!==slot).map(k=><details key={k}><summary className="py-2 cursor-pointer">{title(k)}</summary><p className="whitespace-pre-wrap break-words">{saved[k]}</p></details>)}
    </div>
  </details>
}
