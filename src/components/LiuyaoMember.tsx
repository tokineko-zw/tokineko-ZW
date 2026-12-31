import React, { useState, useEffect, useRef } from 'react';
import { LockKeyhole, Sparkles } from 'lucide-react';
import { buildLiuyaoProvenanceCard, checkLiuyaoClarification, type ClarificationPrompt } from '../lib/readingGuards';
import { sections, validReading, type FollowupTurn, type Evidence, type ReadingInput, type Report } from '../lib/liuyaoTopics';

const cacheKey = 'tokineko:liuyao:pending';
export function restoreCast() {
  try {
    const item = JSON.parse(sessionStorage.getItem(cacheKey) || 'null');
    if (item?.expires > Date.now() && validReading(item.input))
      return { ...item.input, manual: item.manual === true };
  } catch {}
  return null;
}
export function clearCast() {
  try {
    sessionStorage.removeItem(cacheKey);
  } catch {}
}

// LiuyaoView keys this component by member, locale and original cast.
export function LiuyaoMember({
  children,
  input,
  memberId,
  onLogin,
  manual,
  local,
}: {
  children: (facts?: Evidence) => React.ReactNode;
  input: ReadingInput;
  memberId?: string;
  onLogin: () => void;
  manual: boolean;
  local: (s: string) => string;
}) {
  const t = (cn: string, tw: string, ja: string) =>
    input.lang === 'zh-CN' ? cn : input.lang === 'zh-TW' ? tw : ja;
  const [facts, setFacts] = useState<Evidence>();
  const [report, setReport] = useState<Report>();
  const [draft, setDraft] = useState('');
  const [clarification, setClarification] = useState<ClarificationPrompt | null>(null);
  const card = memberId && facts ? buildLiuyaoProvenanceCard({
    stamp: input.stamp, lang: input.lang, candidates: facts.candidates.map(local),
  }) : null;
  function updateDraft(value: string) {
    setDraft(value);
    setClarification(null);
  }
  const [history, setHistory] = useState<FollowupTurn[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [expired, setExpired] = useState(false);
  const pending = useRef<AbortController | null>(null);
  const titles = [
    t('用神与世应', '用神與世應', '用神と世応'),
    t('动爻与转折', '動爻與轉折', '変爻の読み方'),
    t('时机与观察', '時機與觀察', '時期と手がかり'),
    t('下一步', '下一步', '次の一歩'),
  ];
  const influence: Record<string, string> = {
    同: t('同类', '同類', '比和'),
    生: t('生爻', '生爻', '爻を生じる'),
    克: t('克爻', '剋爻', '爻を剋す'),
    耗: t('爻克之', '爻剋之', '爻が剋す'),
    泄: t('爻生之', '爻生之', '爻が生じる'),
  };
  function login() {
    try {
      sessionStorage.setItem(cacheKey, JSON.stringify({ input, manual, expires: Date.now() + 15 * 60_000 }));
    } catch {
      setError(
        t(
          '无法暂存，请先记录卦盘再登录。',
          '無法暫存，請先記錄卦盤再登入。',
          '保存できません。ログイン前に卦を控えてください。',
        ),
      );
    }
    onLogin();
  }
  async function request(action: 'evidence' | 'interpret' | 'followup', skipClarification = false) {
    if (pending.current) return;
    const question = draft.trim();
    if (action === 'followup' && (!question || !report || !facts?.available || history.length >= 12)) return;
    if (action === 'followup') {
      const prompt = skipClarification ? null : checkLiuyaoClarification(question, input.lang);
      setClarification(prompt);
      if (prompt) {
        setError('');
        return;
      }
    }
    const ctrl = new AbortController();
    pending.current = ctrl;
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/member/liuyao', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(action === 'followup'
          ? { ...input, action, originalQuestion: input.question, question, history, report }
          : { ...input, question: action === 'evidence' ? '' : input.question, action }),
        signal: ctrl.signal,
      });
      if (ctrl.signal.aborted) return;
      if (response.status === 401) {
        setHistory([]);
        updateDraft('');
        setExpired(true);
        setFacts(undefined);
        setReport(undefined);
        return;
      }
      if (response.status === 429) {
        setError(t('操作较频繁，请稍后再试。', '操作較頻繁，請稍後再試。', 'しばらくしてからお試しください。'));
        return;
      }
      if (!response.ok) throw Error();
      const data = await response.json();
      if (ctrl.signal.aborted) return;
      if (action === 'followup') {
        if (data.verified !== true || typeof data.answer !== 'string' || !data.answer.trim()) throw Error();
        setHistory([...history, { role: 'user', text: question }, { role: 'assistant', text: data.answer }]);
        updateDraft('');
      } else if (action === 'evidence') setFacts(data);
      else setReport(data.report);
    } catch {
      if (!ctrl.signal.aborted)
        setError(
          t(
            '暂未加载成功，原卦已保留，请重试。',
            '暫未載入成功，原卦已保留，請重試。',
            '読み込みに失敗しました。同じ卦で再試行できます。',
          ),
        );
    } finally {
      if (pending.current === ctrl) {
        pending.current = null;
        setBusy(false);
      }
    }
  }
  useEffect(() => {
    if (memberId) {
      clearCast();
      void request('evidence');
    }
    return () => {
      pending.current?.abort();
      pending.current = null;
    };
  }, [memberId]);
  const locked = !memberId || expired;
  return (
    <>
      {' '}
      {children(locked ? undefined : facts)}
      <section className="ly-member mt-5 rounded-2xl border border-[#dec18a]/30 p-4 sm:p-6">
        <h3 className="flex items-center gap-2 text-xl">
          <Sparkles size={18} />
          {t('本卦详断', '本卦詳斷', 'この卦の詳解')}
        </h3>
        {locked ? (
          <>
            <p className="my-3 text-sm">
              {t(
                '登录后可看候选用神、月日生克和动爻依据，再选择是否生成 AI 详断。原卦在本标签页暂存 15 分钟。',
                '登入後可看候選用神、月日生剋和動爻依據，再選擇是否生成 AI 詳斷。原卦在本分頁暫存 15 分鐘。',
                'ログイン後、用神候補と月日・変爻の根拠を確認し、AI 解説を選べます。このタブで卦を15分間保持します。',
              )}
            </p>
            <button className="ly-main ly-unlock" onClick={login}>
              <LockKeyhole size={17} />
              {t('登录解锁详断', '登入解鎖詳斷', 'ログインして詳しく見る')}
            </button>
          </>
        ) : facts ? (
          <>
            <h4 className="mt-4">
              {t('候选用神', '候選用神', '用神候補')} · {facts.candidates.map(local).join(' / ')}
            </h4>
            {card && (
              <details className="my-3 rounded-xl border border-[#dec18a]/30 bg-[#100926]/70 px-4 text-sm">
                <summary className="min-h-[44px] cursor-pointer py-3 text-[#efd2a0]">{card.title}</summary>
                <p>{card.subtitle}</p>
                <dl className="my-3 space-y-2">
                  {card.items.map(item => (
                    <div key={item.key}>
                      <dt className="text-[#efd2a0]">{item.label}</dt>
                      <dd>{item.value}</dd>
                    </div>
                  ))}
                </dl>
                <p className="pb-3 opacity-80">{card.note}</p>
              </details>
            )}
            <p className="my-2 text-sm">
              {t(
                '用神是与问题相关的爻。点开各爻，看月建、日辰与它的五行关系。这些线索需结合空破一起看。',
                '用神是與問題相關的爻。點開各爻，看月建、日辰與它的五行關係。這些線索需結合空破一起看。',
                '用神は問いに関係する爻です。各爻を開くと月建・日辰との五行関係を確認できます。',
              )}
            </p>
            {facts.rows
              .filter((r) => r.target || r.change)
              .map((row) => (
                <details key={row.pos} className="border-t border-white/10">
                  <summary>
                    {'初二三四五上'[row.pos - 1]}爻　{local(row.target)} {local(row.change)} <Chevron />
                  </summary>
                  <p className="pb-3 text-center text-sm">
                    {row.target.startsWith('伏') ? t('本位明爻', '本位明爻', '表の爻') : ''} 月 ·{' '}
                    {influence[row.month]}　日 · {influence[row.day]}
                  </p>
                </details>
              ))}
            {report ? (
              sections.map((k, i) => (
                <div key={k} className="mt-4">
                  <h4 className="text-[#efd2a0]">{titles[i]}</h4>
                  <p className="mt-1 whitespace-pre-line text-sm [overflow-wrap:anywhere]">{report[k]}</p>
                </div>
              ))
            ) : facts.available ? (
              <>
                <p className="my-3 text-xs">
                  {t(
                    '点击后将问题与卦盘发送至通义千问或 Google Gemini（主用或备用）。请勿填写个人隐私，解读仅供参考。',
                    '點擊後將問題與卦盤傳送至通義千問或 Google Gemini（主用或備用）。請勿填寫個人隱私，解讀僅供參考。',
                    '質問と卦を Qwen または Google Gemini（メインまたは予備） に送信します。個人情報は入力しないでください。解説は参考用です。',
                  )}
                </p>
                <button className="ly-main" disabled={busy} onClick={() => void request('interpret')}>
                  {busy
                    ? t('正在解读…', '正在解讀…', '生成中…')
                    : t('生成 AI 详断', '生成 AI 詳斷', 'AI 解説を生成')}
                </button>
              </>
            ) : (
              <p className="mt-4 text-sm">
                {t(
                  'AI 详断暂未开放，以上为卦盘规则推演。',
                  'AI 詳斷暫未開放，以上為卦盤規則推演。',
                  'AI 解説は現在利用できません。上記は計算結果です。',
                )}
              </p>
            )}
          </>
        ) : (
          <button className="ly-quiet" disabled={busy} onClick={() => void request('evidence')}>
            {busy ? t('核对卦盘中…', '核對卦盤中…', '確認中…') : t('重新加载', '重新載入', '再試行')}
          </button>
        )}
        {!locked && report && facts?.available && (
          <section className="mt-6 border-t border-[#dec18a]/30 pt-4">
            <h4 className="text-[#efd2a0]">
              {t('原卦追问', '原卦追問', '同じ卦で追加質問')} · {history.length / 2}/6
            </h4>
            <div aria-live="polite">
              {history.map((turn, i) => (
                <p key={i} className="mt-3 rounded-[12px] bg-[#140b29]/70 border border-white/10 p-3 whitespace-pre-line text-sm [overflow-wrap:anywhere]">
                  <span className="mr-2 text-[#efd2a0]">
                    {turn.role === 'user' ? t('问', '問', '質問') : t('答', '答', '回答')}
                  </span>
                  {turn.text}
                </p>
              ))}
            </div>
            {history.length >= 12 ? (
              <p className="mt-3 text-sm">{t('已达 6 轮上限。', '已達 6 輪上限。', '追加質問は6回までです。')}</p>
            ) : (
              <>
                <textarea
                  className="mt-4 w-full rounded-[12px] border border-[#dec18a]/30 bg-[#100926]/85 p-3.5 text-[15px] focus:border-[#efd2a0]"
                  rows={2}
                  maxLength={120}
                  disabled={busy}
                  aria-label={t('追问内容', '追問內容', '追加の質問')}
                  placeholder={t('就原卦继续提问，请勿填写隐私', '就原卦繼續提問，請勿填寫隱私', '同じ卦について質問（個人情報は入力しないでください）')}
                  value={draft}
                  onChange={e => updateDraft(e.target.value)}
                />
                {clarification && (
                  <div aria-live="polite" className="mt-3 space-y-2 rounded-xl border border-[#dec18a]/30 bg-[#24153f]/75 p-4 text-sm">
                    <h4 className="text-[#efd2a0]">{clarification.title}</h4>
                    <p>{clarification.reason}</p>
                    {clarification.suggestions.map(q => (
                      <button key={q} type="button" className="block min-h-[44px] w-full rounded-lg bg-white/5 px-3 py-2 text-left hover:bg-white/10"
                        onClick={() => updateDraft(q)}>{q}</button>
                    ))}
                    <button type="button" className="min-h-[44px] text-[#efd2a0] underline underline-offset-4"
                      onClick={() => void request('followup', true)}>{clarification.continueLabel}</button>
                  </div>
                )}
                <div className="mt-2 flex items-center justify-between gap-3">
                  <span className="text-xs">{draft.length}/120</span>
                  <button type="button" className="btn-imperial-gold min-h-[44px] px-5 rounded-[12px] disabled:opacity-50" disabled={busy || !draft.trim()} onClick={() => void request('followup')}>
                    {busy ? t('解答中…', '解答中…', '回答中…') : t('发送追问', '送出追問', '質問する')}
                  </button>
                </div>
              </>
            )}
          </section>
        )}
        {error && <p role="alert">{error}</p>}
      </section>
    </>
  );
}
function Chevron() {
  return <span aria-hidden="true">⌄</span>;
}
