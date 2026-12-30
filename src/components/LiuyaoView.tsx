import { LiuyaoMember, restoreCast, clearCast } from './LiuyaoMember';
import { topics, localeIndex } from '../lib/liuyaoTopics';
import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Sparkles, Coins, Volume2, VolumeX, RotateCcw } from 'lucide-react';
import type { Lang } from '../lib/i18n';
import { cast, calendar, elementRelation, moving, toss, type Line } from '../lib/liuyao';
import './liuyao.css';

const lines: Line[] = [6, 7, 8, 9];
const stages = ['初', '二', '三', '四', '五', '上'];
const icons = ['地', '雷', '水', '澤', '山', '火', '風', '天'];
const traditional = '為復師澤臨謙風歸過豐恆壯節濟隨兌剝頤損賁蠱晉離觀渙漸無訟龍陳孫財應陰陽動變靜宮親頭';
const simplified = '为复师泽临谦风归过丰恒壮节济随兑剥颐损贲蛊晋离观涣渐无讼龙陈孙财应阴阳动变静宫亲头';
function Stroke({ yang }: { yang: boolean }) {
  return (
    <span aria-hidden="true" className="ly-stroke">
      <i />
      {!yang && <i />}
    </span>
  );
}

function Coin({ face, from }: { face: number; from: number }) {
  return (
    <span aria-hidden="true" className="ly-coin" data-face={face} data-from={from}>
      <span className="ly-mint">
        <b>時</b>
        <b>猫</b>
        <b>通</b>
        <b>寶</b>
        <svg viewBox="0 0 100 100" fill="currentColor">
          {[0, 90, 180, 270].map((angle) => (
            <path
              key={angle}
              transform={`rotate(${angle} 50 50)`}
              d="M24 20 Q24 24 28 24 Q24 24 24 28 Q24 24 20 24 Q24 24 24 20Z"
            />
          ))}
        </svg>
      </span>
      <span className="ly-mint ly-moon">
        <svg viewBox="0 0 100 100" fill="currentColor">
          <path d="M55 11a11 11 0 1 0 6 16A10 10 0 0 1 55 11Z" />
          <path d="M61 12q0 5 5 5-5 0-5 5 0-5-5-5 5 0 5-5M50 69q0 8 7 8-7 0-7 8 0-8-7-8 7 0 7-8" />
          <g fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round">
            {[false, true].map((mirror) => (
              <g key={String(mirror)} transform={mirror ? 'translate(100 0) scale(-1 1)' : undefined}>
                <path d="M26 31C12 45 31 51 28 40C27 36 21 40 25 43M18 41Q10 51 20 63M25 68C10 51 34 46 28 57Q25 61 24 56M31 74Q36 78 41 77M35 80L42 81" />
              </g>
            ))}
          </g>
        </svg>
      </span>
    </span>
  );
}

export default function LiuyaoView({
  prefillRef,
  lang,
  memberId,
  onLogin,
}: {
  lang: Lang;
  prefillRef?: React.MutableRefObject<string>;
  memberId?: string;
  onLogin: () => void;
}) {
  const t = (cn: string, tw: string, ja: string) => (lang === 'zh-CN' ? cn : lang === 'zh-TW' ? tw : ja);
  const local = (s: string) =>
    lang === 'ja-JP'
      ? s.replaceAll('應', '応').replaceAll('變', '変').replaceAll('靜', '静').replaceAll('澤', '沢')
      : lang === 'zh-TW'
        ? s
        : [...s].map((c) => simplified[traditional.indexOf(c)] ?? c).join('');
  const [saved] = useState(restoreCast);
  const [question, setQuestion] = useState(() => saved?.question || prefillRef?.current.slice(0, 100) || '');
  useEffect(() => {
    if (prefillRef) prefillRef.current = '';
  }, [prefillRef]);
  const [topic, setTopic] = useState(saved?.topic ?? -1);
  const locale = localeIndex(lang);
  const example = topics[topic]?.[locale + 3];
  const [manual, setManual] = useState(saved?.manual ?? false);
  const [values, setValues] = useState<Line[]>(saved?.values ?? []);
  const [quick, setQuick] = useState(false);
  const [sound, setSound] = useState(false);
  const audio = useRef<AudioContext | null>(null);
  useEffect(
    () => () => {
      void audio.current?.close();
    },
    [],
  );
  const [faces, setFaces] = useState(() =>
    saved ? [0, 1, 2].map((i) => Number(i < saved.values[5] - 6)) : [1, 1, 0],
  );
  const previousFaces = useRef(faces);
  const [stamp, setStamp] = useState(saved?.stamp ?? '');
  const [rolling, setRolling] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const heading = useRef<HTMLDivElement>(null);
  const done = values.length === 6;
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    if (done) {
      heading.current?.focus({ preventScroll: true });
      heading.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
  }, [done]);
  const now = () => new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 19);
  const label = (n: Line) => local(['老陰', '少陽', '少陰', '老陽'][n - 6]);
  const valid =
    !manual ||
    (!!stamp && stamp >= '1901-01-01' && stamp < '2100' && Number.isFinite(Date.parse(stamp + '+08:00')));
  const time = done ? calendar(new Date(stamp + '+08:00')) : null;
  const result = time ? cast(values, time) : null;
  const changes = result?.rows.filter((r) => r.moving).map((r) => stages[r.i] + '爻') ?? [];
  function roll(all: boolean) {
    if ((manual && (!all || values.length)) || rolling || done) return;
    if (sound && window.AudioContext) {
      try {
        const ctx = (audio.current ??= new AudioContext());
        void ctx.resume().catch(() => setSound(false));
        [1350, 1970, 1580].forEach((hz, i) => {
          const start = ctx.currentTime + 0.32 + i * 0.07;
          const tone = ctx.createOscillator(),
            gain = ctx.createGain();
          tone.frequency.value = hz;
          gain.gain.setValueAtTime(0.045, start);
          gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.15);
          tone.connect(gain).connect(ctx.destination);
          tone.start(start);
          tone.stop(start + 0.16);
        });
      } catch {
        setSound(false);
      }
    }
    setQuick(all);
    if (!values.length) setStamp(now());
    const batch = Array.from({ length: all ? 6 - values.length : 1 }, toss);
    setConfirm(false);
    previousFaces.current = faces;
    setFaces(batch[batch.length - 1].faces);
    setRolling(true);
    timer.current = window.setTimeout(
      () => {
        setValues([...values, ...batch.map((b) => b.line)]);
        setRolling(false);
      },
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 620,
    );
  }
  const prompts = [
    t(
      '地能承载。眼下有哪些人或条件可以给你支持？',
      '地能承載。眼下有哪些人或條件可以給你支持？',
      '地は支えます。今、頼れる人や環境はありますか。',
    ),
    t(
      '雷声初起。哪一步可以先小试一次？',
      '雷聲初起。哪一步可以先小試一次？',
      '雷が響きます。小さく試せる一歩は何でしょう。',
    ),
    t(
      '水行险处。还有哪个风险没有弄清？',
      '水行險處。還有哪個風險沒有弄清？',
      '水は険しい場所を流れます。見落としたリスクはありますか。',
    ),
    t(
      '泽水相连。有哪句话值得当面问清？',
      '澤水相連。有哪句話值得當面問清？',
      '沢はつながります。直接確かめたいことは何ですか。',
    ),
    t(
      '山有止意。到哪一步，你愿意先停下来？',
      '山有止意。到哪一步，你願意先停下來？',
      '山は静止を表します。どこで一度立ち止まりますか。',
    ),
    t(
      '火能照物。哪些是事实，哪些仍是猜测？',
      '火能照物。哪些是事實，哪些仍是猜測？',
      '火は物を照らします。事実と推測を分けてみましょう。',
    ),
    t(
      '风入细微。哪件小事值得持续去做？',
      '風入細微。哪件小事值得持續去做？',
      '風は隙間に入ります。少しずつ続けたいことは何ですか。',
    ),
    t(
      '天行不息。哪件事可以由你主动推进？',
      '天行不息。哪件事可以由你主動推進？',
      '天は巡ります。自分から進められることは何ですか。',
    ),
  ];
  const self = result?.rows[result.house.self];
  const other = result?.rows[result.house.other];
  const relation =
    self &&
    other &&
    [
      t(
        '同属一行，可以先找双方的共同点。',
        '同屬一行，可以先找雙方的共同點。',
        '同じ五行です。共通点を探してみましょう。',
      ),
      t(
        '世生应。你在为这件事投入什么？',
        '世生應。你在為這件事投入什麼？',
        '世が応を生じます。何を注いでいますか。',
      ),
      t(
        '世克应。哪些环节确实在你掌握之中？',
        '世剋應。哪些環節確實在你掌握之中？',
        '世が応を剋します。自分で決められる範囲はどこまでですか。',
      ),
      t(
        '应克世。外部条件给你带来了哪些限制？',
        '應剋世。外部條件給你帶來了哪些限制？',
        '応が世を剋します。外からの制約は何でしょう。',
      ),
      t(
        '应生世。有哪些外来的支持可以借力？',
        '應生世。有哪些外來的支持可以借力？',
        '応が世を生じます。どんな支えを得られますか。',
      ),
    ][elementRelation(self.element, other.element)];
  const [signal, setSignal] = useState('move');
  useEffect(() => {
    if (!done) setSignal('move');
  }, [done]);
  const marked = result?.rows.filter((r) => r.broken || r.empty) ?? [];
  const signals = [
    {
      id: 'move',
      title: changes.length ? local('動爻') + ' · ' + changes.length : local('靜卦'),
      text: changes.length
        ? result?.rows
            .filter((r) => r.moving)
            .map((r) => stages[r.i] + '爻 ' + label(values[r.i]) + ' → ' + local(r.next.yang ? '陽' : '陰'))
            .join('　')
        : t('六爻皆静，本卦不变。', '六爻皆靜，本卦不變。', '六爻すべてが静爻です。'),
    },
    {
      id: 'role',
      title: local('世應'),
      text: self && other && (
        <>
          世 · {stages[self.i]}爻 {self.branch}
          {self.element}　{local('應')} · {stages[other.i]}爻 {other.branch}
          {other.element}。{relation}
        </>
      ),
    },
    ...(marked.length
      ? [
          {
            id: 'mark',
            title: t('旬空与月破', '旬空與月破', '旬空と月破'),
            text: marked
              .map(
                (r) =>
                  stages[r.i] +
                  '爻 ' +
                  r.branch +
                  r.element +
                  ' · ' +
                  [r.empty && '旬空', r.broken && '月破'].filter(Boolean).join(' / '),
              )
              .join('　'),
          },
        ]
      : []),
    {
      id: 'image',
      title: t('观象', '觀象', '卦象'),
      text: result && (
        <>
          上{local(icons[result.bits >> 3])}下{local(icons[result.bits & 7])} · {prompts[result.bits >> 3]}
        </>
      ),
    },
  ];
  const selected = signals.find((v) => v.id === signal) ?? signals[0];
  const hex = (next: boolean) =>
    result && (
      <div className="ly-name" data-next={next}>
        <div aria-hidden="true" className="ly-glyph">
          {result.rows
            .slice()
            .reverse()
            .map((r) => (
              <Stroke key={r.i} yang={next ? r.next.yang : r.yang} />
            ))}
        </div>
        <div>
          <small>{next ? t('变卦', '變卦', '之卦') : '本卦'}</small>
          <strong>{local(next ? result.nextName : result.name)}</strong>
        </div>
      </div>
    );
  return (
    <section className="ly mx-auto max-w-4xl pb-10">
      <header className="ly-intro">
        <h1>{t('六爻占卜 · 在线掷币排盘', '六爻占卜 · 線上擲幣排盤', '六爻占い · オンライン立卦')}</h1>
        <span>{t('京房纳甲 · 金钱卦', '京房納甲 · 金錢卦', '京房納甲 · 擲銭法')}</span>
        <p>
          {t(
            '专注一个问题，投掷三枚铜钱六次。成卦后可核对排盘，登录后可查看详断。',
            '專注一個問題，投擲三枚銅錢六次。成卦後可核對排盤，登入後可查看詳斷。',
            '一つの問いに集中し、三枚の銭を六回投げます。詳しい解説にはログインが必要です。',
          )}
        </p>
      </header>
      <div className="ly-box ly-ask">
        <div className="flex gap-2">
          <input
            aria-label={t('所问之事', '所問之事', '問い')}
            value={question}
            maxLength={100}
            disabled={rolling || !!values.length}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder={example || t('所问之事，可留白', '所問之事，可留白', '問いを入力（任意）')}
          />
          <button
            className="shrink-0 px-1 text-sm text-[#efd2a0] disabled:opacity-50"
            disabled={rolling || !!values.length || !!question.trim()}
            onClick={() => {
              if (topic === -1) setTopic(3);
              setQuestion(example ?? topics[3][locale + 3]);
            }}
          >
            {t('填入示例', '填入範例', '例文')}
          </button>
        </div>
        <div className="ly-topics" role="group" aria-label={t('所问类别', '所問類別', 'テーマ')}>
          {topics.map((row, i) => (
            <button
              key={i}
              disabled={rolling || !!values.length}
              aria-pressed={topic === i}
              onClick={() => {
                const next = topic === i ? -1 : i;
                if (question === example) setQuestion('');
                setTopic(next);
              }}
            >
              {row[locale]}
            </button>
          ))}
        </div>
      </div>
      <div className="ly-box ly-cast">
        <div className="ly-toolbar">
          <div className="ly-modes">
            <button
              aria-pressed={!manual && !quick}
              disabled={rolling || done || (manual && !!values.length)}
              onClick={() => {
                setManual(false);
                setQuick(false);
              }}
            >
              {t('逐爻手掷', '逐爻手擲', '一爻ずつ')}（6{locale === 2 ? '回' : '次'}）
            </button>
            <button
              aria-pressed={quick}
              disabled={rolling || done || (manual && !!values.length)}
              onClick={() => {
                if (manual) {
                  setManual(false);
                }
                roll(true);
              }}
            >
              {t('一键起卦', '一鍵起卦', '一括で占う')}
            </button>
            <button
              aria-pressed={manual}
              disabled={rolling || !!values.length}
              onClick={() => {
                if (!manual) {
                  setManual(true);
                  setStamp(now());
                  setQuick(false);
                }
              }}
            >
              {t('手动录卦', '手動錄卦', '手入力')}
            </button>
          </div>
          {!manual && (
            <button
              className="ly-volume"
              aria-pressed={sound}
              aria-label={t('投币音效', '投幣音效', '効果音')}
              onClick={() => setSound(!sound)}
            >
              {sound ? <Volume2 size={17} /> : <VolumeX size={17} />}
              <span>{sound ? t('有声', '有聲', '音あり') : t('静音', '靜音', '消音')}</span>
            </button>
          )}
        </div>
        <div className="ly-board">
          <div className="ly-stage">
            {manual ? (
              <>
                <label className="block text-sm">
                  {t('起卦时间', '起卦時間', '占った日時')} · UTC+8
                  <input
                    className="mt-2"
                    type="datetime-local"
                    min="1901-01-01T00:00"
                    max="2099-12-31T23:59:59"
                    step="1"
                    disabled={done}
                    value={stamp}
                    onChange={(e) => setStamp(e.target.value)}
                  />
                </label>
                {!valid && (
                  <p role="alert">
                    {t('请输入有效时间', '請輸入有效時間', '日時を確認してください')}（1901–2099）
                  </p>
                )}
                {!done && (
                  <>
                    <div className="grid grid-cols-2 gap-2">
                      {lines.map((n) => (
                        <button
                          className="ly-outline"
                          key={n}
                          disabled={!valid}
                          onClick={() => {
                            setConfirm(false);
                            setValues([...values, n]);
                          }}
                        >
                          {n} · {label(n)} {moving(n) ? local('動') : ''}
                        </button>
                      ))}
                    </div>
                    <button
                      className="ly-quiet"
                      disabled={!values.length}
                      onClick={() => {
                        setConfirm(false);
                        setValues(values.slice(0, -1));
                      }}
                    >
                      {t('撤回上一爻', '撤回上一爻', '一つ戻す')}
                    </button>
                  </>
                )}
              </>
            ) : (
              <>
                <p>
                  {t(
                    '想好要问的事，再掷下三枚铜钱',
                    '想好要問的事，再擲下三枚銅錢',
                    '問いを決めて、三枚の銭を投げます',
                  )}
                </p>
                <div className="ly-tray" data-roll={rolling}>
                  {faces.map((f, i) => (
                    <div key={i}>
                      <Coin face={f} from={previousFaces.current[i]} />
                      <small>
                        {rolling ? '…' : f ? t('字面', '字面', '文字') + ' · 3' : t('月面', '月面', '月') + ' · 2'}
                      </small>
                    </div>
                  ))}
                </div>
                <span className="ly-current">
                  {values.length
                    ? stages[values.length - 1] +
                      '爻 · ' +
                      label(values[values.length - 1]) +
                      '（' +
                      local(moving(values[values.length - 1]) ? '動' : '靜') +
                      '）'
                    : t('从初爻开始，自下而上', '從初爻開始，自下而上', '初爻から上へ')}
                </span>
                {!done && (
                  <button className="ly-main" disabled={rolling} onClick={() => roll(false)}>
                    <Coins size={18} />
                    {rolling
                      ? t('铜钱落定中…', '銅錢落定中…', '投銭中…')
                      : t('掷', '擲', '') + stages[values.length] + t('爻', '爻', '爻を振る')}
                  </button>
                )}
              </>
            )}
            {!!values.length && !rolling && (
              <div className="mt-3 text-center">
                {confirm ? (
                  <>
                    <p>{t('清空本次记录？', '清空本次紀錄？', '今回の記録を消しますか？')}</p>
                    <button className="px-4" onClick={() => setConfirm(false)}>
                      {t('保留', '保留', '戻る')}
                    </button>
                    <button
                      className="px-4"
                      onClick={() => {
                        setValues([]);
                        setStamp(manual ? now() : '');
                        clearCast();
                        setTopic(-1);
                        setQuestion('');
                        setConfirm(false);
                        setFaces([1, 1, 0]);
                        setQuick(false);
                      }}
                    >
                      {t('清空重来', '清空重來', 'リセット')}
                    </button>
                  </>
                ) : (
                  <button className="ly-quiet ly-reset" onClick={() => setConfirm(true)}>
                    <RotateCcw size={17} />
                    {t('重新起卦', '重新起卦', 'もう一度占う')}
                  </button>
                )}
              </div>
            )}
          </div>
          <div className="ly-progress">
            <p role="status">
              {done
                ? t('六爻已成 · 排盘见下方', '六爻已成 · 排盤見下方', '立卦完了')
                : t('起卦进度', '起卦進度', '進捗')}
              <b>{values.length}/6</b>
            </p>
            <progress max={6} value={values.length} />
            {[5, 4, 3, 2, 1, 0].map((i) => (
              <div
                key={i}
                className="ly-entry"
                data-active={i === (done ? 5 : values.length)}
                data-moving={!!values[i] && moving(values[i])}
              >
                <span>{stages[i]}爻</span>
                {values[i] ? <Stroke yang={!!(values[i] % 2)} /> : <span className="ly-blank" />}
                <span>
                  {values[i]
                    ? (values[i] === 6 ? '× ' : values[i] === 9 ? '○ ' : values[i] + ' ') + label(values[i])
                    : '—'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
      {result && time && (
        <div className="velvet-card ly-result">
          <LiuyaoMember
            key={[memberId, lang, stamp, topic, ...values].join(':')}
            input={{ values, question, topic, stamp, lang }}
            manual={manual}
            memberId={memberId}
            onLogin={onLogin}
            local={local}
          >
            {(facts) => (
              <>
                <div className="ly-overview">
                  <div className="ly-ident">
                    <h2 className="ly-eyebrow">
                      {t('纳甲六爻排盘', '納甲六爻排盤', '納甲六爻')} · {t('免费核对', '免費核對', '無料')}
                    </h2>
                    <div role="heading" aria-level={2} ref={heading} tabIndex={-1} className="ly-names">
                      {hex(false)}
                      {changes.length > 0 ? (
                        <>
                          <ArrowRight size={19} aria-hidden="true" />
                          {hex(true)}
                        </>
                      ) : (
                        <span>{local('靜卦')}</span>
                      )}
                    </div>
                  </div>
                  <div className="ly-meta">
                    <span>
                      {local(result.house.name + '宮')} · {result.house.element}
                    </span>
                    <span>
                      旬空 <b>{time.empty}</b>
                    </span>
                    {facts && (
                      <span className="ly-target">
                        {t('候选用神', '候選用神', '用神候補')} <b>{facts.candidates.map(local).join(' / ')}</b>
                      </span>
                    )}
                    <div>
                      {time.year}年 {time.month}月 {time.day}日 {time.hour}
                      {t('时', '時', '時')}
                    </div>
                    <small>{stamp.replace('T', ' ')} · UTC+8</small>
                  </div>
                </div>
                <section className="ly-signals">
                  <h3>
                    <Sparkles size={16} aria-hidden="true" />
                    {t('卦象关键信号', '卦象關鍵訊號', '卦の要点')}
                  </h3>
                  <div className="ly-switch">
                    {signals.map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        aria-pressed={selected.id === v.id}
                        onClick={() => setSignal(v.id)}
                      >
                        {v.title}
                      </button>
                    ))}
                  </div>
                  <p aria-live="polite">{selected.text}</p>
                </section>
                <div className="ly-table-heading">
                  <h3>{t('六爻对照', '六爻對照', '六爻一覧')}</h3>
                  <small>
                    × {local('陰變陽')}　○ {local('陽變陰')}
                  </small>
                </div>
                <table className="ly-table">
                  <thead>
                    <tr>
                      <th scope="col">{t('爻位', '爻位', '爻位')}</th>
                      <th scope="col" className="ly-wide">
                        六神
                      </th>
                      <th scope="col" className="ly-wide">
                        伏神
                      </th>
                      <th scope="col">
                        {local('六親')} · {t('干支', '干支', '干支')}
                      </th>
                      <th scope="col" className="ly-wide">
                        {local('世應')}
                      </th>
                      <th scope="col">本卦</th>
                      <th scope="col">{local('動變')}</th>
                      <th scope="col">{t('变卦', '變卦', '之卦')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.rows
                      .slice()
                      .reverse()
                      .map((r) => {
                        const fact = facts?.rows.find((row) => row.pos === r.i + 1);
                        const role = (
                          <>
                            {r.role && <b data-self={r.role === '世'}>{local(r.role)}</b>}
                            {fact?.target && fact.target !== r.role && (
                              <b className="ly-target">
                                {fact.target.startsWith('伏') ? '伏' : ''}
                                {t('用神', '用神', '用神')}
                              </b>
                            )}
                          </>
                        );
                        const hidden = r.hidden && (
                          <>
                            {local(r.hidden.relation)} <wbr />
                            {r.hidden.stem}
                            {r.hidden.branch}
                            {r.hidden.element}
                          </>
                        );
                        const highlight =
                          (signal === 'role' && r.role) || (signal === 'mark' && (r.broken || r.empty));
                        return (
                          <tr key={r.i} data-moving={r.moving} data-highlight={!!highlight}>
                            <th scope="row">
                              {stages[r.i]}爻<small className="ly-narrow">{local(r.god)}</small>
                              <small className="ly-wide">
                                {values[r.i]} {label(values[r.i])}
                              </small>
                            </th>
                            <td className="ly-wide">{local(r.god)}</td>
                            <td className="ly-wide">{hidden || '—'}</td>
                            <td>
                              <div className="ly-detail">
                                {local(r.relation)} <wbr />
                                {r.stem}
                                {r.branch}
                                {r.element}
                              </div>
                              <span className="ly-narrow">{role}</span>
                              {r.empty && <b>旬空</b>}
                              {r.broken && <b>月破</b>}
                              {hidden && <small className="ly-narrow">伏 · {hidden}</small>}
                            </td>
                            <td className="ly-wide">{role}</td>
                            <td className="ly-drawing">
                              <Stroke yang={r.yang} />
                              <small className="ly-narrow">
                                {values[r.i]} {label(values[r.i])}
                              </small>
                            </td>
                            <td className="ly-turn">
                              {r.moving ? (
                                <>
                                  {r.yang ? '○' : '×'}
                                  <span className="ly-wide">→</span>
                                </>
                              ) : (
                                '—'
                              )}
                            </td>
                            <td>
                              {r.moving ? (
                                <>
                                  <div className="ly-detail">
                                    {local(r.next.relation)} <wbr />
                                    {r.next.stem}
                                    {r.next.branch}
                                    {r.next.element}
                                  </div>
                                  {fact?.change && <small>{local(fact.change)}</small>}
                                </>
                              ) : (
                                '—'
                              )}
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
                <p className="ly-note">
                  {t(
                    '世代表自己，应代表对方或所问之事。变爻六亲按本卦宫五行推算。',
                    '世代表自己，應代表對方或所問之事。變爻六親按本卦宮五行推算。',
                    '世は自分、応は相手や対象です。変爻の六親は本卦の宮に基づきます。',
                  )}
                </p>
              </>
            )}
          </LiuyaoMember>
          <CastNote key={stamp + ':' + values.join('')} storageKey={'tokineko:liuyao:note:' + stamp + ':' + values.join('')} lang={lang} />
          {manual && (
            <button
              className="ly-quiet"
              onClick={() => {
                clearCast();
                setValues(values.slice(0, 5));
                setConfirm(false);
              }}
            >
              {t('修改录入', '修改錄入', '入力を修正')}
            </button>
          )}
        </div>
      )}
      <p className="mt-5 text-center text-xs">
        {t(
          '按东八区节气定月，零点换日。卦象仅供民俗体验与自我思考。',
          '按東八區節氣定月，零點換日。卦象僅供民俗體驗與自我思考。',
          'UTC+8の節入りと午前0時の日替わりを採用。伝統文化と内省のための参考です。',
        )}
      </p>
    </section>
  );
}

function CastNote({ storageKey, lang }: { storageKey: string; lang: Lang }) {
  const t = (cn: string, tw: string, ja: string) => lang === 'ja-JP' ? ja : lang === 'zh-TW' ? tw : cn;
  const title = t('事后复盘便签','事後復盤便籤','結果メモ');
  const [initial] = useState(() => {
    try { return localStorage.getItem(storageKey)?.slice(0, 240) ?? ''; }
    catch { return null; }
  });
  const [note, setNote] = useState(initial ?? '');
  const [status, setStatus] = useState(initial === null ? 'error' : '');
  function persist(clear: boolean) {
    try {
      if (clear) {
        localStorage.removeItem(storageKey);
        setNote('');
      } else localStorage.setItem(storageKey, note);
      setStatus(clear ? 'clear' : 'saved');
    } catch { setStatus('error'); }
  }
  const control = 'min-h-[44px] rounded-[12px] border border-amber-200/30 px-4 font-sans';
  return <details className="my-4 rounded-[14px] border border-white/15 px-4 pb-2 font-sans">
    <summary className="min-h-[44px] leading-[44px] cursor-pointer">{title}</summary>
    <p className="text-xs mb-3">{t('仅保存在当前浏览器本机，不上传服务器。','僅儲存在目前瀏覽器本機，不上傳伺服器。','この端末のブラウザにのみ保存され、サーバーには送信されません。')}</p>
    <textarea aria-label={title} className={control + ' w-full bg-black/20 py-3'} rows={3} maxLength={240}
      value={note} onChange={e => { setNote(e.target.value); setStatus(''); }} />
    <div className="flex items-center flex-wrap gap-2 my-2">
      <button type="button" className={control + ' bg-amber-200/10'} onClick={() => persist(false)}>{t('保存便签','儲存便籤','メモを保存')}</button>
      <button type="button" className={control} onClick={() => persist(true)}>{t('清除','清除','消去')}</button>
      <small className="ml-auto">{note.length}/240</small>
    </div>
    <small role="status">{status === 'error' ? t('无法访问本机存储，请检查浏览器设置。','無法存取本機儲存空間，請檢查瀏覽器設定。','保存領域にアクセスできません。ブラウザの設定をご確認ください。')
      : status === 'saved' ? t('已保存','已儲存','保存しました') : status === 'clear' ? t('已清除','已清除','消去しました') : ''}</small>
  </details>;
}
