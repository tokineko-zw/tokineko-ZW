import FloorInsights from './FloorInsights';
import { kinds, proposal, type Mark, type Kind } from '../lib/floorMarkers';
import React, { useEffect, useState, useRef } from 'react';
import { Camera, ImagePlus, ArrowRight, ScanLine, Compass, BookOpen, Check, Undo2 } from 'lucide-react';
import { measure, directions, northSides, sampleBox, sampleL, type Point } from '../lib/floorGeometry';
import { PlanExample } from './PlanExample';
import './floor.css';
import type { Lang } from '../lib/i18n';

async function prepare(file: File) {
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024)
    throw Error();
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx || bitmap.width * bitmap.height > 40000000) throw Error();
    for (const max of [1600, 1200, 850]) {
      const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.round(bitmap.width * scale);
      canvas.height = Math.round(bitmap.height * scale);
      if (Math.min(canvas.width, canvas.height) < 64) throw Error();
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const jpg = canvas.toDataURL('image/jpeg', 0.85);
      if (jpg.length <= 900000) return jpg;
    }
    throw Error();
  } finally {
    bitmap.close();
  }
}

export default function FloorPlan({
  lang,
  memberId,
  onLogin,
}: {
  lang: Lang;
  memberId?: string;
  onLogin: () => void;
}) {
  const t = (cn: string, tw: string, ja: string) => (lang === 'zh-CN' ? cn : lang === 'zh-TW' ? tw : ja);
  const [marks, setMarks] = useState<Mark[]>([]);
  const [pin, setPin] = useState<Kind | null>(null);
  const [draft, setDraft] = useState<ReturnType<typeof proposal>>(null);
  const map = useRef<HTMLDivElement>(null);
  const markLabel = (k: Kind) =>
    t(
      '入户门 床位 灶位 卧室 厨房 卫浴 客厅',
      '入戶門 床位 灶位 臥室 廚房 衛浴 客廳',
      '玄関 ベッド コンロ 寝室 台所 浴室 居間',
    ).split(' ')[kinds.indexOf(k)];
  function updateMarks(next: Mark[]) {
    setMarks(next);
    setReport('');
    setPin(null);
  }
  const [sample, setSample] = useState(0);
  const priorOutline = useRef<Point[]>([]);
  const [points, setPoints] = useState<Point[]>([]);
  const [drawing, setDrawing] = useState(false);
  const [finished, setFinished] = useState(false);
  const [preview, setPreview] = useState(2);
  const workspace = useRef<HTMLElement>(null);
  const result = useRef<HTMLElement>(null);
  const geometry = React.useMemo(() => measure(points), [points]);
  const ready = finished && geometry;
  function showExample(n: number) {
    reset();
    setSample(n);
    const sampleMarks: Mark[] = [
      { kind: 'door', x: 520, y: 940 },
      { kind: 'bed', x: 800, y: 510 },
      { kind: 'bedroom', x: 170, y: 240 },
      { kind: 'bathroom', x: 510, y: 180 },
    ];
    if (n === 1) sampleMarks.push({ kind: 'stove', x: 900, y: 155 });
    setMarks(sampleMarks);
    setNorth(1);
    setPoints(n === 1 ? sampleBox : sampleL);
    setFinished(true);
    requestAnimationFrame(() => workspace.current?.scrollIntoView({ block: 'start' }));
  }
  function changePoints(ps: Point[]) {
    setPin(null);
    setPoints(ps);
    setReport('');
    setError('');
    setFinished(false);
    setDrawing(true);
  }
  function place(e: React.MouseEvent<HTMLDivElement>) {
    if (busy || draft || (!pin && !drawing) || (drawing && points.length >= 48)) return;
    const box = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - box.left) / box.width) * 1000);
    const y = Math.round(((e.clientY - box.top) / box.height) * 1000);
    if (pin) {
      if (marks.length < 32) updateMarks([...marks, { kind: pin, x, y }]);
      return;
    }
    changePoints([...points, [x, y]]);
  }
  const [available, setAvailable] = useState<boolean | null>(null);
  const [photo, setPhoto] = useState('');
  const active = !!photo || sample !== 0;
  const [north, setNorth] = useState(0);
  const [grid, setGrid] = useState(true);
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState('');
  const [error, setError] = useState('');
  const request = useRef<AbortController | null>(null);
  useEffect(() => {
    const ctrl = new AbortController();
    fetch('/api/floor-plan/status', { signal: ctrl.signal })
      .then((r) => r.json())
      .then((data) => setAvailable(data.available === true))
      .catch(() => {
        if (!ctrl.signal.aborted) setAvailable(false);
      });
    return () => ctrl.abort();
  }, []);
  useEffect(() => {
    setReport('');
    setError('');
    setBusy(false);
    return () => request.current?.abort();
  }, [memberId, lang]);
  function reset() {
    setReport('');
    setError('');
    setDraft(null);
    setPin(null);
    setMarks([]);
    setPhoto('');
    setSample(0);
    setDrawing(false);
    setFinished(false);
    setPoints([]);
    setNorth(0);
    setGrid(true);
  }
  async function load(file: File) {
    reset();
    setBusy(true);
    try {
      setPhoto(await prepare(file));
      requestAnimationFrame(() => workspace.current?.scrollIntoView({ block: 'start' }));
    } catch {
      setError(
        t(
          '请换用清晰的 JPG、PNG 或 WebP 图片，最大 10 MB。',
          '請換用清晰的 JPG、PNG 或 WebP 圖片，最大 10 MB。',
          '鮮明な JPG・PNG・WebP 画像（10 MB 以下）を選んでください。',
        ),
      );
    } finally {
      setBusy(false);
    }
  }
  async function send(detect = false) {
    if (drawing || !memberId || !photo || busy || !available) return;
    setPin(null);
    const ctrl = (request.current = new AbortController());
    setBusy(true);
    setReport('');
    setError('');
    try {
      const r = await fetch('/api/member/floor-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: detect ? 'detect' : 'read',
          marks: detect ? [] : marks,
          image: photo,
          north: northSides[north],
          lang,
          outline: !detect && ready ? points : undefined,
        }),
        signal: ctrl.signal,
      });
      if (r.status === 401) return onLogin();
      if (r.status === 429) return setError(t('请稍后再试。', '請稍後再試。', 'しばらくお待ちください。'));
      if (r.status === 503) return setAvailable(false);
      if (!r.ok) throw Error();
      const data = await r.json();
      if (ctrl.signal.aborted) return;
      if (detect) {
        const candidate = proposal(data.draft || {});
        if (!candidate) throw Error();
        setDraft(candidate);
        requestAnimationFrame(() => map.current?.scrollIntoView({ block: 'center' }));
        return;
      }
      if (typeof data.report !== 'string' || !data.report.trim()) throw Error();
      if (!ctrl.signal.aborted) setReport(data.report);
    } catch {
      if (!ctrl.signal.aborted)
        setError(
          t(
            '本次未能完成识图，请稍后重试。',
            '本次未能完成識圖，請稍後重試。',
            '画像を解析できませんでした。再度お試しください。',
          ),
        );
    } finally {
      if (!ctrl.signal.aborted) setBusy(false);
    }
  }
  const east = t('东', '東', '東');
  const labels: Record<string, string> = {
    N: '北',
    NE: lang === 'ja-JP' ? '北東' : east + '北',
    E: east,
    SE: lang === 'ja-JP' ? '南東' : east + '南',
    S: '南',
    SW: lang === 'ja-JP' ? '南西' : '西南',
    W: '西',
    NW: lang === 'ja-JP' ? '北西' : '西北',
    C: t('中宫', '中宮', '中宮'),
  };
  const names = directions(north).map(
    (k, i) => labels[k] || [t('左上', '左上', '左上'), '上', '右上', '左', '', '右', '左下', '下', '右下'][i],
  );
  const shownMarks = draft?.marks ?? marks;
  const bounds = ready || { left: 0, top: 0, width: 1000, height: 1000 };
  const guide = [
    [
      t('优先用原图', '優先用原圖', '原図を使う'),
      t(
        '选平面图或截图，保留完整外墙、门窗和指北针。',
        '選平面圖或截圖，保留完整外牆、門窗和指北針。',
        '外壁・開口部・方位記号を含む平面図を選びます。',
      ),
    ],
    [
      t('纸图垂直拍', '紙圖垂直拍', '真上から撮影'),
      t(
        '铺平图纸，镜头正对中心，四边平行，避开阴影和反光。',
        '鋪平圖紙，鏡頭正對中心，四邊平行，避開陰影和反光。',
        '紙を平らに置き、影と反射を避けて真上から撮ります。',
      ),
    ],
    [
      t('裁边并遮住隐私', '裁邊並遮住隱私', '個人情報を隠す'),
      t(
        '裁掉广告和留白，遮住地址、门牌、姓名和二维码。',
        '裁掉廣告和留白，遮住地址、門牌、姓名和 QR 碼。',
        '余白を切り取り、住所・氏名・QR コードを隠します。',
      ),
    ],
  ];
  const exampleName = (id: number) =>
    id === 1 ? t('方正两居', '方正兩居', '長方形の住戸') : t('L 形两居', 'L 形兩居', 'L 字形の住戸');
  const advice = (id: number) =>
    id === 1
      ? t(
          '入口正对餐桌。先检查椅子拉开后是否影响开门，常用座位可安排在餐桌两侧。',
          '入口正對餐桌。先檢查椅子拉開後是否影響開門，常用座位可安排在餐桌兩側。',
          '玄関の正面に食卓があります。椅子を引いても扉が開くか確認しましょう。',
        )
      : t(
          '右上角在外墙之外。更值得看的是主卧的私密性。站在玄关朝卧室看，若能直接看到床，先试试调整房门打开的角度。',
          '右上角在外牆之外。更值得看的是主臥的隱私。站在玄關朝臥室看，若能直接看到床，先試試調整房門打開的角度。',
          '右上のくぼみは住戸の外です。玄関からベッドが見える場合は、寝室の扉の開き具合を調整してみましょう。',
        );
  const picker = (
    <label className="fp-gold">
      <ImagePlus size={18} />
      {active ? t('换一张图', '換一張圖', '画像を変更') : t('选择户型图', '選擇戶型圖', '間取り図を選ぶ')}
      <input
        type="file"
        disabled={busy}
        accept="image/jpeg,image/png,image/webp"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) void load(f);
        }}
      />
    </label>
  );
  const exampleGeometry = measure(preview === 1 ? sampleBox : sampleL)!;
  return (
    <article className="fp">
      <header>
        <span>
          <Compass size={17} />
          {t('家居与风水', '家居與風水', '住まいと風水')}
        </span>
        <h1>{t('户型风水', '戶型風水', '間取り風水')}</h1>
        <p>
          {t(
            '看清九宫方位，再看进门动线、卧室隐私和家具摆放。也可查看八宅命卦、九运流年飞星与择日参考。',
            '看清九宮方位，再看進門動線、臥室隱私和家具擺放。也可查看八宅命卦、九運流年飛星與擇日參考。',
            '九宮の方位を確認し、玄関の動線、寝室のプライバシーと家具の配置を見直します。八宅の命卦、第九運の年飛星、日取りも参考にできます。',
          )}
        </p>
      </header>
      {!active && (
        <>
          <section className="fp-box fp-start">
            <div>
              <h2>{t('从一张平面图开始', '從一張平面圖開始', '平面図から始める')}</h2>
              <p>
                {t(
                  '本机预览与九宫计算免费。登录后可申请 AI 识图。',
                  '本機預覽與九宮計算免費。登入後可申請 AI 識圖。',
                  '端末内のプレビューと九宮計算は無料です。AI 解析にはログインが必要です。',
                )}
              </p>
              <div className="fp-actions">
                {picker}
                <button onClick={() => document.getElementById('floor-example')?.scrollIntoView()}>
                  <BookOpen size={17} />
                  {t('预览报告', '預覽報告', '結果見本')}
                </button>
              </div>
              <small>JPG / PNG / WebP · 10 MB</small>
            </div>
            <button
              className="fp-thumb"
              aria-label={t('试用 L 形示例', '試用 L 形示例', 'L 字形で試す')}
              disabled={busy}
              onClick={() => showExample(2)}
            >
              <PlanExample notch lang={lang} />
              <span>
                {t('试用 L 形示例', '試用 L 形示例', 'L 字形で試す')} <ArrowRight size={15} />
              </span>
            </button>
          </section>
          <section>
            <h2>
              <Camera />
              {t('户型图怎么拍', '戶型圖怎麼拍', '撮影のコツ')}
            </h2>
            <div className="fp-guide">
              {guide.map(([title, body], i) => (
                <div className="fp-box" key={title}>
                  <svg
                    className="fp-how"
                    viewBox="0 0 120 58"
                    aria-hidden="true"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  >
                    {i === 0 ? (
                      <>
                        <path d="M26 9H90V49H26ZM53 9V25M53 31V49M26 28H42M48 28H53M69 9V30H90M69 37V49" />
                        <path d="M99 26V10L95 17M99 10L103 17" />
                        <path stroke="#9ddaca" d="M15 15V4H26M15 43V54H26M98 43V54H87" />
                      </>
                    ) : i === 1 ? (
                      <>
                        <rect x="38" y="4" width="44" height="10" rx="4" />
                        <circle cx="46" cy="9" r="2" />
                        <path strokeDasharray="3 3" d="M46 17L23 42M74 17L97 42M60 17V45" />
                        <path d="M14 47H106V52H14Z" />
                        <path d="M60 36H69V46" stroke="#9ddaca" />
                      </>
                    ) : (
                      <>
                        <rect x="26" y="6" width="68" height="46" rx="3" />
                        <path d="M33 14H58V43H33ZM33 29H45V14M67 15H86M67 40H77" />
                        <rect x="65" y="20" width="23" height="6" fill="#9ddaca" stroke="none" />
                        <rect x="65" y="29" width="17" height="6" fill="#9ddaca" stroke="none" />
                      </>
                    )}
                  </svg>
                  <b>0{i + 1}</b>
                  <strong>{title}</strong>
                  <p>{body}</p>
                </div>
              ))}
            </div>
          </section>
          <section id="floor-example">
            <h2>
              <BookOpen />
              {t('示例与结果预览', '示例與結果預覽', '間取りと結果の例')}
            </h2>
            <div className="fp-box">
              <div className="fp-actions">
                {[1, 2].map((n) => (
                  <button key={n} aria-pressed={n === preview} onClick={() => setPreview(n)}>
                    {exampleName(n)}
                  </button>
                ))}
              </div>
              <div className="fp-split">
                <PlanExample notch={preview === 2} lang={lang} />
                <div>
                  <small>
                    {t(
                      '演示户型 · 北向上 · 非 AI 实测',
                      '示範戶型 · 北向上 · 非 AI 實測',
                      '架空の間取り・上が北・解説例',
                    )}
                  </small>
                  <h3>
                    {t('外接矩形覆盖率', '外接矩形覆蓋率', '外接矩形の占有率')} {exampleGeometry.fill}%
                  </h3>
                  <p>
                    {t('东北格覆盖', '東北格覆蓋', '北東区画の占有率 ')} {exampleGeometry.coverage[2]}%。
                    {advice(preview)}
                  </p>
                  <button disabled={busy} onClick={() => showExample(preview)}>
                    {t('查看九宫详图', '查看九宮詳圖', '九宮図を開く')}
                    <ArrowRight size={16} />
                  </button>
                </div>
              </div>
            </div>
          </section>
        </>
      )}
      {active && (
        <section className="fp-box" ref={workspace}>
          <div className="fp-actions">
            {picker}
            <button disabled={busy} onClick={reset}>
              {t('返回示例', '返回示例', '見本に戻る')}
            </button>
            {sample > 0 && <strong>{exampleName(sample)}</strong>}
          </div>
          <div className="fp-actions">
            <label>
              {t('北方在图的', '北方在圖的', '北の位置')}{' '}
              <select
                disabled={busy}
                value={north}
                onChange={(e) => {
                  setNorth(+e.target.value);
                  setReport('');
                  setError('');
                }}
              >
                {[t('不确定', '不確定', '不明'), '上', '右', '下', '左'].map((d, i) => (
                  <option key={i} value={i}>
                    {d}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <input type="checkbox" checked={grid} onChange={() => setGrid(!grid)} />{' '}
              {t('九宫线', '九宮線', '九宮線')}
            </label>
          </div>
          <p>
            {drawing
              ? t(
                  '顺着外墙依次点击转角，最后点「完成描边」自动闭合。不要重复点击起点。',
                  '順著外牆依次點擊轉角，最後點「完成描邊」自動閉合。不要重複點擊起點。',
                  '外壁の角を順にタップし、始点を重ねずに確定してください。',
                )
              : ready
                ? t(
                    '已按轮廓的外接矩形划分九宫。',
                    '已按輪廓的外接矩形劃分九宮。',
                    '輪郭の外接矩形で九宮を分割しました。',
                  )
                : t(
                    '目前按整张图示意。请描出外墙，排除留白后再计算。',
                    '目前按整張圖示意。請描出外牆，排除留白後再計算。',
                    '画像全体の仮表示です。外壁を指定すると余白が除かれます。',
                  )}
          </p>
          {photo && available && !draft && !drawing && (
            <div className="fi-detect">
              <small>
                {t(
                  '识别会把图片发给通义千问或 Google Gemini（主用或备用），建议先遮住隐私。外墙与房间位置需你核对。',
                  '辨識會把圖片傳給通義千問或 Google Gemini（主用或備用），建議先遮住隱私。外牆與房間位置需你核對。',
                  '画像を Qwen または Google Gemini（メインまたは予備） に送ります。個人情報を隠し、外壁と部屋の候補を確認してください。',
                )}
              </small>
              {memberId ? (
                <button disabled={busy} onClick={() => void send(true)}>
                  {t('发送给 AI 识别外墙与房间', '傳送給 AI 辨識外牆與房間', 'AI に送信して外壁と部屋を検出')}
                </button>
              ) : (
                <button onClick={onLogin}>{t('登录后识别', '登入後辨識', 'ログインして検出')}</button>
              )}
            </div>
          )}
          {ready && !draft && (
            <div className="fp-actions fp-pinbar">
              {kinds.map((k) => (
                <button
                  key={k}
                  disabled={busy || marks.length >= 32}
                  aria-pressed={pin === k}
                  onClick={() => setPin(pin === k ? null : k)}
                >
                  {markLabel(k)}
                </button>
              ))}
            </div>
          )}
          {pin && (
            <p role="status">
              {t('请在图上点击位置', '請在圖上點擊位置', '図上の位置をタップ')} · {markLabel(pin)}
            </p>
          )}
          {draft && (
            <p>
              {t(
                'AI 草稿 · 核对后再使用，将替换原轮廓和标注。',
                'AI 草稿 · 核對後再使用，將替換原輪廓和標註。',
                'AI 候補を確認してください。適用すると輪郭と目印が置き換わります。',
              )}
            </p>
          )}
          <div ref={map} className="fp-map" data-draw={drawing || !!pin} onClick={place}>
            {sample ? (
              <PlanExample notch={sample === 2} lang={lang} />
            ) : (
              <img src={photo} draggable={false} alt={t('户型图', '戶型圖', '間取り図')} />
            )}
            {grid && !drawing && !draft && (
              <div
                className="fp-grid"
                style={{
                  left: bounds.left / 10 + '%',
                  top: bounds.top / 10 + '%',
                  width: bounds.width / 10 + '%',
                  height: bounds.height / 10 + '%',
                }}
              >
                {names.map((name, i) => (
                  <span key={i}>{north || i === 4 ? <b>{name}</b> : null}</span>
                ))}
              </div>
            )}
            <svg className="fp-outline" viewBox="0 0 1000 1000" preserveAspectRatio="none">
              <polyline
                points={(draft ? [...draft.outline, draft.outline[0]] : [...points, ...(ready ? [points[0]] : [])])
                  .map((p) => p.join(','))
                  .join(' ')}
                vectorEffect="non-scaling-stroke"
                stroke="#137361"
                strokeWidth="3"
                fill={ready ? '#2b90701a' : 'none'}
              />
            </svg>
            {drawing && points.map(([x, y], i) => <i key={i} style={{ left: x / 10 + '%', top: y / 10 + '%' }} />)}
            {!drawing &&
              shownMarks.map((m, i) => (
                <b className="fp-pin" key={i} style={{ left: m.x / 10 + '%', top: m.y / 10 + '%' }}>
                  {i + 1}
                </b>
              ))}
          </div>
          {!drawing && (
            <div className="fp-actions fp-pinbar">
              {shownMarks.map((m, i) =>
                draft ? (
                  <span key={i}>
                    {i + 1} {markLabel(m.kind)}
                  </span>
                ) : (
                  <button
                    disabled={busy}
                    key={i}
                    aria-label={t('移除', '移除', '削除') + (i + 1) + markLabel(m.kind)}
                    onClick={() => updateMarks(marks.filter((_, j) => j !== i))}
                  >
                    {i + 1} {markLabel(m.kind)} ×
                  </button>
                ),
              )}
            </div>
          )}
          <div className="fp-actions">
            {draft ? (
              <>
                <button
                  className="fp-gold"
                  onClick={() => {
                    setPoints(draft.outline);
                    updateMarks(draft.marks);
                    setFinished(true);
                    setDrawing(false);
                    setDraft(null);
                  }}
                >
                  {t('采用草稿', '採用草稿', '適用')}
                </button>
                <button onClick={() => setDraft(null)}>{t('放弃草稿', '放棄草稿', '破棄')}</button>
              </>
            ) : drawing ? (
              <>
                <button disabled={busy || !points.length} onClick={() => changePoints(points.slice(0, -1))}>
                  <Undo2 size={16} />
                  {t('撤回', '撤回', '戻す')}
                </button>
                <button
                  className="fp-gold"
                  disabled={busy || !geometry}
                  onClick={() => {
                    setFinished(true);
                    setDrawing(false);
                    requestAnimationFrame(() => result.current?.scrollIntoView({ block: 'nearest' }));
                  }}
                >
                  <Check size={16} />
                  {t('完成描边', '完成描邊', '確定')} · {points.length}
                </button>
                <button
                  onClick={() => {
                    setDrawing(false);
                    setPoints(priorOutline.current);
                    setFinished(priorOutline.current.length > 0);
                  }}
                >
                  {t('取消', '取消', '中止')}
                </button>
              </>
            ) : (
              <button
                disabled={busy}
                onClick={() => {
                  priorOutline.current = points;
                  changePoints([]);
                }}
              >
                <ScanLine size={17} />
                {ready ? t('重新描边', '重新描邊', '描き直す') : t('描出外墙', '描出外牆', '外壁を指定')}
              </button>
            )}
          </div>
          {drawing && points.length >= 3 && !geometry && (
            <small role="alert">
              {t(
                '轮廓交叉、重复或面积过小，请撤回修正。',
                '輪廓交叉、重複或面積過小，請撤回修正。',
                '交差・重複・面積不足を修正してください。',
              )}
            </small>
          )}
          {drawing && points.length === 48 && <small>48 / 48</small>}
          {north === 0 && (
            <small>
              {t(
                '北向未知，仅显示图面位置。',
                '北向未知，僅顯示圖面位置。',
                '北が不明のため図上の位置だけ表示します。',
              )}
            </small>
          )}
          {ready && !draft && (
            <section ref={result} className="fp-results">
              <h3>
                {t('九宫覆盖率', '九宮覆蓋率', '九宮の占有率')} · {t('整体', '整體', '全体')} {ready.fill}%
              </h3>
              <div>
                {ready.coverage.map((v, i) => (
                  <span key={i} data-partial={v < 100}>
                    {names[i]} <b>{v}%</b>
                  </span>
                ))}
              </div>
              <p>
                {t(
                  '每格百分比 = 轮廓内面积 ÷ 该格面积。低值可能来自凹口或斜墙，不代表吉凶。',
                  '每格百分比 = 輪廓內面積 ÷ 該格面積。低值可能來自凹口或斜牆，不代表吉凶。',
                  '各区画のうち輪郭内が占める面積比です。くぼみや斜めの壁で低下します。吉凶の点数ではありません。',
                )}
              </p>
              {sample > 0 && <p>{advice(sample)}</p>}
            </section>
          )}
          {ready && !draft && (
            <FloorInsights
              key={String(north)}
              lang={lang}
              names={names}
              labels={labels}
              north={north}
              marks={marks}
              points={points}
              geometry={ready}
              label={markLabel}
              report={report}
              example={sample ? exampleName(sample) + ' · ' + advice(sample) : ''}
              map={map}
            />
          )}
          {photo && !draft && (
            <section className="fp-ai">
              <h2>{t('AI 户型解读', 'AI 戶型解讀', 'AI 間取り診断')}</h2>
              {available === false ? (
                <p role="status">
                  {t(
                    'AI 识图暂未配置，可继续本地描边。',
                    'AI 識圖暫未配置，可繼續本機描邊。',
                    'AI は未設定です。輪郭の指定は利用できます。',
                  )}
                </p>
              ) : (
                available && (
                  <>
                    <p>
                      {t(
                        '只在点击发送后，图片、方向、轮廓和标注才会提交给服务器，图片及计算摘要由通义千问或 Google Gemini（主用或备用）解读。跳转登录后可能需要重新选图。',
                        '只在點擊傳送後，圖片、方向、輪廓和標註才會提交給伺服器，圖片及計算摘要由通義千問或 Google Gemini（主用或備用）解讀。跳轉登入後可能需要重新選圖。',
                        '送信時のみ画像、北の位置、輪郭と目印をサーバーに送り、Qwen または Google Gemini（メインまたは予備） が画像と計算結果を解析します。ログイン後は再選択が必要な場合があります。',
                      )}
                    </p>
                    {!memberId ? (
                      <button onClick={onLogin}>
                        {t('登录使用 AI', '登入使用 AI', 'ログインして AI を使う')}
                      </button>
                    ) : (
                      <button className="fp-gold" disabled={busy || drawing || !ready} onClick={() => void send()}>
                        {t('确认轮廓并发送给 AI 解读', '確認輪廓並傳送給 AI 解讀', 'AI に送信して解析')}
                      </button>
                    )}
                  </>
                )
              )}
              {report && (
                <p role="status" className="fp-report">
                  {report}
                </p>
              )}
            </section>
          )}
        </section>
      )}
      {busy && <p role="status">{t('正在处理…', '正在處理…', '処理中…')}</p>}
      {error && <p role="alert">{error}</p>}
      <footer>
        {t('仅供民俗与居住布局参考。', '僅供民俗與居住佈局參考。', '民間伝承と住まいの参考用です。')}
        <a href="/floor-licenses.txt">{t('开源许可', '開源許可', 'ライセンス')}</a>
      </footer>
    </article>
  );
}
