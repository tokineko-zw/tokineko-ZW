import { useEffect, useRef, useState } from 'react';
import type { FollowupTurn } from '../lib/liuyaoTopics';
import { ChevronDown } from 'lucide-react';
import type { FullChartResult } from '../lib/astroEngine';
import type { Lang } from '../lib/i18n';
import { buildProvenanceCard, checkQuestionClarification, type ClarificationPrompt } from '../lib/readingGuards';
import { buildSynthesisReading } from '../lib/synthesisEngine';

const labels = {
  'zh-CN': ['八字与紫微综合解读', '依据溯源', '古籍释义供理解盘面，练习可结合自己的经历取舍。'],
  'zh-TW': ['八字與紫微綜合解讀', '依據溯源', '古籍釋義供理解命盤，練習可結合自己的經歷取捨。'],
  'ja-JP': ['四柱推命と紫微斗数の総合解説', '典拠を確認', '古典の解説は命盤を読む手がかりです。ご自身の経験に合う提案をお試しください。'],
};

interface Props {
  chart: FullChartResult;
  lang: Lang;
  memberId?: string;
  isSample?: boolean;
  onLogin?: () => void;
}

export function SynthesisReadingCard(props: Props) {
  const { chart, lang, memberId } = props;
  const [title, toggle, note] = labels[lang];
  const badges = {
    resonance: ['同向印证','同向印證','共鳴','bg-amber-200/10 text-amber-200'],
    tension: ['内外张力','內外張力','葛藤','bg-violet-300/15 text-violet-200'],
    timing: ['时运窗口','時運窗口','時機','bg-teal-300/10 text-teal-200'],
    action: ['行动练习','行動練習','実践','bg-white/10 text-white/85'],
  };
  const { sections, timeNotice, boundaryCheck } = buildSynthesisReading(chart, lang);
  const provenance = buildProvenanceCard(chart, lang);
  return (
    <section lang={lang} className="velvet-card rounded-[18px] p-5 sm:p-6 font-sans text-[#f6efff]">
      <h2 className="font-semibold text-xl tracking-wider text-[#efd2a0]">
        <span aria-hidden="true">✧　</span>{title}
      </h2>
      <p className="mt-2 text-sm text-purple-100/80">{note}</p>
      {timeNotice && <p className="mt-4 rounded-[14px] border border-amber-200/35 p-3 text-sm text-amber-100">{timeNotice}</p>}
      {boundaryCheck && <details className="mt-4 rounded-[14px] border border-amber-200/35 px-4 text-sm leading-6">
        <summary className="min-h-[44px] cursor-pointer leading-[44px] text-amber-200">{boundaryCheck.title}</summary>
        <p>{boundaryCheck.summary}</p>
        <ol className="list-decimal pl-5 py-3">{boundaryCheck.checks.map(q => <li key={q}>{q}</li>)}</ol>
      </details>}
    <details className="group mt-4 rounded-[14px] border border-white/15 bg-[#140a2c]/60 px-4 text-sm leading-6">
      <summary className="flex min-h-[44px] cursor-pointer items-center gap-2 text-[#E2C997]">
        <span className="font-serif font-semibold">{provenance.title}</span>
        <span className="text-xs text-purple-100/80">{provenance.subtitle}</span>
        <ChevronDown aria-hidden="true" size={16} className="ml-auto shrink-0 motion-safe:transition-transform group-open:rotate-180" />
      </summary>
      <dl className="grid gap-3 border-t border-white/10 pt-3 sm:grid-cols-2">
        {provenance.items.map(item => <div key={item.key}>
          <dt className="text-[#E2C997]">{item.label}</dt>
          <dd>{item.value}</dd>
        </div>)}
      </dl>
      <p className="py-3 text-xs leading-5 text-purple-100/80">{provenance.note}</p>
    </details>
    <div className="mt-5 grid gap-4 lg:grid-cols-2">
        {sections.map(({ id, signal, title, summary, facts, trace }) => (
          <article key={id} className="min-w-0 rounded-[14px] border border-white/12 bg-[#140a2c]/75 p-4 sm:p-5">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-semibold text-lg text-[#efd2a0]">{title}</h3>
              {signal && <span className={'shrink-0 rounded-full px-2.5 py-1 text-xs ' + badges[signal][3]}>
                {badges[signal][lang === 'zh-CN' ? 0 : lang === 'zh-TW' ? 1 : 2]}
              </span>}
            </div>
            <p className="my-3 text-[15px] leading-7 text-[#FAF7F2]/92">{summary}</p>
            <ul className="flex flex-wrap gap-2 text-xs">
              {facts.map(fact => <li key={fact} className="rounded-full bg-purple-200/10 px-3 py-1.5">{fact}</li>)}
            </ul>
            <details className="group mt-3 text-sm">
              <summary className="cursor-pointer min-h-[44px] inline-flex items-center gap-1.5 text-sm font-medium text-[#E2C997] select-none">{toggle}<ChevronDown size={16} aria-hidden="true" className="group-open:rotate-180" /></summary>
              {trace.map(item => (
                <div key={item.key} className="border-t border-[#dec18a]/30 py-3 leading-6">
                  <h4 className="font-semibold text-[#efd2a0]">{item.title} · {item.chapter}</h4>
                  <p className="mt-1">{item.summary}</p>
                </div>
              ))}
            </details>
          </article>
        ))}
      </div>
      <ChartQuestions key={JSON.stringify([chart.input, lang, memberId, props.isSample])} {...props} />
    </section>
  );
}

type Reply = { answer: string; citations: { title: string; chapter: string }[] };

function ChartQuestions({ chart, lang, memberId, isSample, onLogin }: Props) {
  const t = (sc: string, tc: string, ja: string) => lang === 'zh-CN' ? sc : lang === 'zh-TW' ? tc : ja;
  const [history, setHistory] = useState<FollowupTurn[]>([]);
  const [sources, setSources] = useState<Reply['citations'][]>([]);
  const [draft, setDraft] = useState('');
  const [clarify, setClarify] = useState<ClarificationPrompt | null>(null);
  function updateDraft(value: string) {
    setDraft(value);
    setClarify(null);
  }
  const [error, setError] = useState('');
  const [expired, setExpired] = useState(false);
  const [busy, setBusy] = useState(false);
  const [available, setAvailable] = useState<boolean>();
  const [retry, setRetry] = useState(0);
  const request = useRef<AbortController | null>(null);
  useEffect(() => {
    if (!memberId || isSample) return;
    const controller = new AbortController();
    const { signal } = controller;
    fetch('/api/chart-followup/status', { signal, cache: 'no-store' })
      .then(async r => r.ok && (await r.json()).available === true)
      .catch(() => false)
      .then(ok => { if (!signal.aborted) setAvailable(ok); });
    return () => {
      controller.abort();
      request.current?.abort();
    };
  }, [memberId, isSample, retry]);

  const failed = t('暂未加载成功，原盘已保留，请稍后重试。','暫未載入成功，原盤已保留，請稍後重試。','読み込めませんでした。命盤はそのままです。後ほど再度お試しください。');
  async function send(skipClarification = false) {
    const question = draft.trim();
    if (!question || request.current || history.length >= 12) return;
    setError('');
    const prompt = skipClarification ? null : checkQuestionClarification(question, {
      unknownTime: chart.ruleMeta.unknownTime, lang,
    });
    setClarify(prompt);
    if (prompt) return;
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    try {
      const response = await fetch('/api/member/chart-followup', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: controller.signal,
        body: JSON.stringify({ lang, input: chart.input, question, history }),
      });
      if (controller.signal.aborted) return;
      if (response.status === 401) return setExpired(true);
      if (response.status === 429) return setError(t('操作较频繁，请稍后再试。','操作較頻繁，請稍後再試。','時間をおいて再度お試しください。'));
      if (!response.ok) return setError(failed);
      const reply: Reply = await response.json();
      if (controller.signal.aborted) return;
      setHistory([...history, { role: 'user', text: question }, { role: 'assistant', text: reply.answer }]);
      setSources([...sources, reply.citations]);
      setDraft('');
    } catch {
      if (!controller.signal.aborted) setError(failed);
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  const title = t('原盘追问','原盤追問','この命盤で追加質問');
  const locked = !memberId || expired;
  const examples = [
    t('今年事业最该聚焦哪一步？','今年事業最該聚焦哪一步？','今年の仕事で何を優先すればいい？'),
    t('我在亲密关系里容易忽略什么？','我在親密關係裡容易忽略什麼？','親しい関係で見落としがちなことは？'),
    t('近期收支与合作要注意什么？','近期收支與合作要注意什麼？','最近の収支や協力関係で気をつけることは？'),
  ];
  return <section className="mt-5 rounded-[14px] border border-[#ebcf9b]/30 p-4 space-y-3 text-sm leading-6">
    <h3 className="text-lg font-semibold text-[#efd2a0]">{title}{!locked && available && ' · ' + history.length / 2 + '/6'}</h3>
    {isSample ? <p>{t('当前为示例命盘，输入你自己的出生时间排盘后即可围绕本盘连续追问。','目前為示例命盤，輸入自己的出生時間排盤後即可連續追問。','サンプルの命盤です。ご自身の出生日時で命盤を作ると続けて質問できます。')}</p> : <>
      {locked ? <>
        <p>{expired ? t('登录已过期，请重新登录。','登入已過期，請重新登入。','再度ログインしてください。') :
          t('登录后可结合本盘连续提问，最多六轮。','登入後可結合本盤連續提問，最多六輪。','ログインすると、この命盤で最大6回まで質問できます。')}</p>
        {onLogin && <button type="button" onClick={onLogin} className="btn-imperial-gold min-h-[44px] px-5 rounded-[12px]">
          {t('登录解锁原盘追问','登入解鎖原盤追問','ログインして追加質問')}</button>}
      </> : available === undefined ? <p role="status">{t('加载中…','載入中…','読み込み中…')}</p> :
      !available ? <p role="status">{failed}<button type="button" className="min-h-[44px] px-4 text-amber-200"
        onClick={() => { setAvailable(undefined); setRetry(n => n + 1); }}>{t('重试','重試','再試行')}</button></p> : <>
        <div aria-live="polite" className="space-y-3 break-words">
          {sources.map((refs, i) => <article key={i} className="rounded-[12px] bg-[#140a2c]/80 border border-white/10 p-3.5">
            <h4 className="font-semibold text-[#efd2a0]">{history[i*2].text}</h4>
            <p className="my-2 whitespace-pre-wrap">{history[i*2+1].text}</p>
            <div className="flex flex-wrap gap-2">{refs.map(ref => <span key={ref.title + ref.chapter}
              className="text-xs rounded-full bg-purple-200/10 px-3 py-1.5">{ref.title} · {ref.chapter}</span>)}</div>
          </article>)}
        </div>
        {history.length < 12 ? <>
          <div className="flex flex-wrap gap-2">{examples.map(q => <button key={q} type="button" disabled={busy}
            className="rounded-full min-h-[44px] px-3 bg-white/5 hover:bg-white/10" onClick={() => updateDraft(q)}>{q}</button>)}</div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input aria-label={title} placeholder={t('输入问题，最多120字','輸入問題，最多120字','120文字以内で質問')} maxLength={120}
              autoComplete="off" value={draft} disabled={busy} onChange={e => updateDraft(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); void send(); } }}
              className="min-w-0 flex-1 min-h-[48px] rounded-[12px] border border-white/15 bg-[#120c24] px-3 text-base focus:border-[#ebcf9b]" />
            <button type="button" className="btn-imperial-gold rounded-[12px] min-h-[48px] px-5 disabled:opacity-50"
              disabled={busy || !draft.trim()} onClick={() => void send()}>{busy ? t('解读中…','解讀中…','回答中…') : t('发送追问','發送追問','質問を送る')}</button>
          </div>
          <div aria-live="polite">
            {clarify && <section className="rounded-[14px] border border-white/15 bg-[#140a2c]/60 p-4">
              <h4 className="font-serif font-semibold text-[#E2C997]">{clarify.title}</h4>
              <p className="my-2 text-purple-100/90">{clarify.reason}</p>
              <div className="flex flex-wrap gap-2">
                {clarify.suggestions.map(q => <button key={q} type="button" onClick={() => updateDraft(q)}
                  className="min-h-[44px] rounded-xl bg-purple-200/10 px-3 text-left hover:bg-purple-200/20">{q}</button>)}
              </div>
              <button type="button" className="mt-2 min-h-[44px] text-[#E2C997] underline underline-offset-4"
                onClick={() => void send(true)}>{clarify.continueLabel}</button>
            </section>}
          </div>
          {error && <p role="alert" className="text-amber-100">{error}</p>}
        </> : <p>{t('已完成六轮追问。','已完成六輪追問。','6回の質問が完了しました。')}</p>}
      </>}
      <p className="text-xs leading-5 text-purple-100/75">{t('发送时会将问题、对话记录与命盘摘要提供给通义千问或 Google Gemini（主用或备用）。请勿填写个人隐私，解读仅供参考。','送出時會將問題、對話紀錄與命盤摘要提供給通義千問或 Google Gemini（主用或備用）。請勿填寫個人隱私，解讀僅供參考。','質問、会話履歴、命盤の要約をQwen または Google Gemini（メインまたは予備）に送信します。個人情報は入力せず、解釈は参考程度にご覧ください。')}</p>
    </>}
  </section>;
}
