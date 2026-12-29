import React, { useEffect, useState, useRef } from 'react';
import { House, ChevronDown, ImagePlus } from 'lucide-react';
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
const sides = ['unknown', 'top', 'right', 'bottom', 'left'];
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
  const [open, setOpen] = useState(false);
  const [available, setAvailable] = useState<boolean | null>(null);
  const [photo, setPhoto] = useState('');
  const [north, setNorth] = useState(0);
  const [grid, setGrid] = useState(true);
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState('');
  const [error, setError] = useState('');
  const request = useRef<AbortController | null>(null);
  useEffect(() => {
    if (!open) return;
    const ctrl = new AbortController();
    fetch('/api/floor-plan/status', { signal: ctrl.signal })
      .then((r) => r.json())
      .then((data) => setAvailable(data.available === true))
      .catch(() => {
        if (!ctrl.signal.aborted) setAvailable(false);
      });
    return () => ctrl.abort();
  }, [open]);
  useEffect(() => {
    setReport('');
    setError('');
    setBusy(false);
    return () => request.current?.abort();
  }, [memberId, lang]);
  function reset() {
    setReport('');
    setError('');
    setPhoto('');
    setNorth(0);
    setGrid(true);
  }
  async function load(file: File) {
    reset();
    setBusy(true);
    try {
      setPhoto(await prepare(file));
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
  async function send() {
    if (!memberId || !photo || busy || !available) return;
    const ctrl = (request.current = new AbortController());
    setBusy(true);
    setReport('');
    setError('');
    try {
      const r = await fetch('/api/member/floor-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: photo, north: sides[north], lang }),
        signal: ctrl.signal,
      });
      if (r.status === 401) return onLogin();
      if (r.status === 429) return setError(t('请稍后再试。', '請稍後再試。', 'しばらくお待ちください。'));
      if (r.status === 503) return setAvailable(false);
      if (!r.ok) throw Error();
      const data = await r.json();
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
  const compass = ['北', east + '北', east, east + '南', '南', '西南', '西', '西北'];
  return (
    <div className="floor-tool">
      <button className="ex-row ex-external" aria-expanded={open} onClick={() => setOpen(!open)}>
        <House />
        <span>
          <strong>{t('AI 户型风水', 'AI 戶型風水', 'AI 間取り風水')}</strong>
          <small>
            {t(
              '选一张户型图，叠加九宫查看方位',
              '選一張戶型圖，疊加九宮查看方位',
              '間取り図に九宮を重ねて方位を確認',
            )}
          </small>
        </span>
        <ChevronDown style={{ transform: open ? 'rotate(180deg)' : undefined }} />
      </button>
      {open && (
        <div className="ex-list floor-body">
          <small>
            {t(
              '请先裁掉图纸留白，遮住地址、门牌和姓名。图片上方不一定是北，请对照指北针。',
              '請先裁掉圖紙留白，遮住地址、門牌和姓名。圖片上方不一定是北，請對照指北針。',
              '余白を切り取り、住所・氏名を隠してください。方位記号で北を確認します。',
            )}
          </small>
          <div className="floor-controls">
            <label className="floor-file">
              <ImagePlus size={18} />
              {t('选择户型图', '選擇戶型圖', '図面を選ぶ')}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={busy}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (f) void load(f);
                }}
              />
            </label>
            {photo && (
              <button disabled={busy} onClick={reset}>
                {t('移除', '移除', '削除')}
              </button>
            )}
          </div>
          {photo && (
            <>
              <div className="floor-controls">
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
              <div className="floor-map">
                <img src={photo} alt={t('户型预览', '戶型預覽', '間取り図')} />
                {grid && (
                  <div>
                    {[7, 0, 1, 6, -1, 2, 5, 4, 3].map((i) => (
                      <span key={i}>
                        {(i === -1 || north > 0) && (
                          <b>{i === -1 ? t('中宫', '中宮', '中宮') : compass[(i + 8 - (north - 1) * 2) % 8]}</b>
                        )}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <small>
                {t(
                  '按图片边界等分，仅作民俗参考。未确定北向时不标方位。',
                  '按圖片邊界等分，僅作民俗參考。未確定北向時不標方位。',
                  '画像全体を等分した参考図です。北が不明な場合は方位を表示しません。',
                )}
              </small>
            </>
          )}
          {available === false && (
            <small role="status">
              {t(
                'AI 识图暂未配置，可使用本地九宫叠图。',
                'AI 識圖暫未配置，可使用本地九宮疊圖。',
                'AI 解析は未設定です。九宮の表示は利用できます。',
              )}
            </small>
          )}
          {available && (
            <>
              <small>
                {t(
                  '选图只在本机预览。点击发送后，图片和北向将交由通义千问分析动线、隐私和布局。',
                  '選圖只在本機預覽。點擊傳送後，圖片和北向將交由通義千問分析動線、隱私和佈局。',
                  '選択時は端末内のみで表示します。送信すると画像と北の位置を Qwen が解析します。',
                )}
              </small>
              {!memberId ? (
                <button onClick={onLogin}>{t('登录使用 AI', '登入使用 AI', 'ログインして AI を使う')}</button>
              ) : (
                <button disabled={!photo || busy} onClick={() => void send()}>
                  {t('发送给 AI 解读', '傳送給 AI 解讀', 'AI に送信して解析')}
                </button>
              )}
            </>
          )}
          {busy && <small role="status">{t('正在处理…', '正在處理…', '処理中…')}</small>}
          {error && <small role="alert">{error}</small>}
          {report && <p role="status">{report}</p>}
        </div>
      )}
    </div>
  );
}
