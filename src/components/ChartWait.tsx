import React, { useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';
import type { Lang } from '../lib/i18n';
import './chartWait.css';

type Kind = 'single' | 'ziwei' | 'compatibility';
export type ChartWaitHandle = { run: (kind: Kind, calculate: () => void) => void };

const labels = {
  'zh-CN': {single:'正在排八字', ziwei:'正在安星排盘', compatibility:'正在合盘', slow:'还在加载，请稍候', close:'关闭提示'},
  'zh-TW': {single:'正在排八字', ziwei:'正在安星排盤', compatibility:'正在合盤', slow:'仍在載入，請稍候', close:'關閉提示'},
  'ja-JP': {single:'命式を作成中', ziwei:'星を配置中', compatibility:'相性を分析中', slow:'読み込みに時間がかかっています', close:'表示を閉じる'},
};

export function ChartIndicator({kind, lang}: {kind: Kind; lang: Lang}) {
  return <div className="chart-orbit" role="status" aria-atomic="true">
    <svg viewBox="0 0 80 80" fill="none" aria-hidden="true">
      <circle cx="40" cy="40" r="32" stroke="#a79acb" opacity=".45"/>
      <circle cx="40" cy="40" r="27" stroke="#e2cfab" strokeWidth="3" strokeDasharray=".8 13.337"/>
      <g className="orbit-track">
        <path d="M8 40A32 32 0 0 1 40 8" stroke="#efdbb4" strokeWidth="1.5" strokeLinecap="round"/>
        <path d="M40 1Q41 7 47 8Q41 9 40 15Q39 9 33 8Q39 7 40 1" fill="#ffe4b4"/>
        <circle cx="40" cy="72" r="2.2" fill="#bfb2df"/>
      </g>
      <path d="M44 22A18.5 18.5 0 1 0 58 45A16 16 0 0 1 44 22Z" fill="#e5dbf5"/>
      <path d="M48 27Q49 34 55 35Q49 36 48 43Q47 36 41 35Q47 34 48 27" fill="#efcf99"/>
    </svg>
    <span className="font-serif">{labels[lang][kind]}</span>
  </div>;
}

export const ChartWait = React.forwardRef<ChartWaitHandle, {lang: Lang}>(function ChartWait({lang}, ref) {
  const dialog = useRef<HTMLDialogElement>(null);
  const task = useRef<(() => void) | null>(null);
  const [kind, setKind] = useState<Kind | null>(null);
  const [slow, setSlow] = useState(false);
  useImperativeHandle(ref, () => ({
    run(next, calculate) {
      if (task.current) return;
      task.current = calculate;
      setSlow(false);
      setKind(next);
    },
  }), []);

  useLayoutEffect(() => {
    if (!kind) { task.current = null; return; }
    const el = dialog.current!;
    el.showModal();
    // Let the browser paint before synchronous chart work occupies the main thread.
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        React.startTransition(() => {
          try { task.current?.(); } finally { setKind(null); }
        });
      });
    });
    const timer = window.setTimeout(() => setSlow(true), 8000);
    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(frame);
      el.close();
    };
  }, [kind]);

  return kind && <dialog ref={dialog} className="chart-wait" aria-label={labels[lang][kind]}
    onCancel={e => { e.preventDefault(); if (slow) dialog.current?.close(); }}>
    <ChartIndicator lang={lang} kind={kind}/>
    {slow && <div className="mt-3 text-xs text-[#ded6ef]">
      <p>{labels[lang].slow}</p>
      <button type="button" className="min-h-11 underline" onClick={()=>dialog.current?.close()}>{labels[lang].close}</button>
    </div>}
  </dialog>;
});
