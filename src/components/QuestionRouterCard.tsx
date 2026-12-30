import { useState } from 'react';
import { Compass, X } from 'lucide-react';
import { culturalText } from '../lib/culturalTools';
import type { Lang } from '../lib/i18n';
import { ROUTER_EXAMPLES, routeUserQuestion, type RouteRecommendation } from '../lib/questionRouter';

export function QuestionRouterCard({ lang, onChoose }: { lang: Lang; onChoose: (route: RouteRecommendation) => void }) {
  const t = culturalText(lang);
  const [text, setText] = useState('');
  const result = routeUserQuestion(text, lang);
  const prompt = t('写下你想问的事','寫下你想問的事','気になることを入力');
  return <section className="ex-group font-sans">
    <h2><Compass aria-hidden />{t('问事智能分流','問事智能分流','悩みから占術を選ぶ')}</h2>
    <div className="rounded-[18px] border border-[#c1aaed32] bg-[#201739e8] p-4 sm:p-5 space-y-3">
      <div className="relative">
        <input aria-label={prompt} placeholder={prompt} value={text} maxLength={120} autoComplete="off" spellCheck={false}
          onChange={e => setText(e.target.value)}
          className="w-full min-h-[48px] rounded-[12px] border border-white/15 bg-[#120c24] pl-4 pr-12 focus:border-[#ebcf9b]" />
        {text && <button type="button" aria-label={t('清空','清空','クリア')} className="absolute right-0 top-0 grid place-items-center size-12"
          onClick={() => setText('')}><X size={18} /></button>}
      </div>
      <div className="flex flex-wrap gap-2">
        {ROUTER_EXAMPLES(lang).map(q => <button type="button" key={q} onClick={() => setText(q)}
          className="rounded-full min-h-[36px] px-3 text-sm bg-white/5 hover:bg-white/10">{q}</button>)}
      </div>
      <div aria-live="polite">
        {result && <div className="rounded-[14px] border border-[#ebcf9b]/35 bg-[#150d28]/95 p-4">
          <h3 className="flex flex-wrap gap-2 items-center text-lg font-semibold text-[#efd2a0]">{result.primary.title}
            <span className="rounded-full px-3 py-1 bg-amber-200/10 text-xs">{result.primary.badge}</span>
          </h3>
          <p className="my-3 text-sm leading-6">{result.primary.reason}</p>
          <div className="flex flex-wrap gap-2 items-center">
            <button type="button" className="btn-imperial-gold min-h-[48px] px-5 rounded-[12px]" onClick={() => onChoose(result.primary)}>{result.primary.cta}</button>
            {result.secondary && <button type="button" className="min-h-[44px] text-sm text-purple-100 px-3 rounded-[12px] hover:bg-white/5"
              onClick={() => result.secondary && onChoose(result.secondary)}>{result.secondary.cta}</button>}
          </div>
        </div>}
      </div>
      <p className="text-xs text-purple-100/75">{t('仅在本机即时匹配工具，不上传输入内容。','僅在本機即時匹配工具，不上傳輸入內容。','端末内で候補を選びます。入力内容は送信しません。')}</p>
    </div>
  </section>;
}
