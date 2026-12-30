import { floorAdvice } from '../lib/floorAdvice';
import React, { useState } from 'react';
import { Download } from 'lucide-react';
import { annualYear, compassOrder, liChun, mansion, star, trigrams } from '../lib/floorStars';
import { directions, type Point, measure } from '../lib/floorGeometry';
import { cellOf, type Mark, type Kind } from '../lib/floorMarkers';
import type { Lang } from '../lib/i18n';

type Props = {
  lang: Lang;
  names: string[];
  labels: Record<string, string>;
  north: number;
  marks: Mark[];
  points: Point[];
  geometry: NonNullable<ReturnType<typeof measure>>;
  label: (k: Kind) => string;
  report: string;
  example: string;
  map: React.RefObject<HTMLDivElement | null>;
};
const epoch = annualYear();
export default function FloorInsights({
  lang,
  north,
  names,
  labels,
  geometry,
  marks,
  points,
  label,
  report,
  example,
  map,
}: Props) {
  const t = (a: string, b: string, c: string) => (lang === 'zh-CN' ? a : lang === 'zh-TW' ? b : c);
  const [seat, setSeat] = useState('');
  const [year, setYear] = useState(epoch);
  const dirs = directions(north);
  const homes = t(
    '伏位 祸害 绝命 天医 生气 六煞 五鬼 延年',
    '伏位 禍害 絕命 天醫 生氣 六煞 五鬼 延年',
    '伏位 禍害 絶命 天医 生気 六殺 五鬼 延年',
  ).split(' ');
  const stars = t(
    '一白 二黑 三碧 四绿 五黄 六白 七赤 八白 九紫',
    '一白 二黑 三碧 四綠 五黃 六白 七赤 八白 九紫',
    '一白 二黒 三碧 四緑 五黄 六白 七赤 八白 九紫',
  ).split(' ');
  const heading = t('九宫对照', '九宮對照', '九宮一覧');
  const outside = t('图外标注，请核对', '圖外標註，請核對', '輪郭外の印を確認');
  const note = t(
    '以住宅坐方起伏位。飞星按立春换年。传统名称仅作民俗参考，不用于判断健康、财富或住宅安全。',
    '以住宅坐方起伏位。飛星按立春換年。傳統名稱僅作民俗參考，不用於判斷健康、財富或住宅安全。',
    '住宅の背面を伏位とし、飛星は立春で切り替わります。伝承上の名称で、健康・資産・住宅の安全性を判定しません。',
  );
  const indices = marks.map((m) => cellOf(m, points, geometry));
  const list = (cell: number) =>
    marks.flatMap((m, i) => (indices[i] === cell ? [i + 1 + ' ' + label(m.kind)] : [])).join('、');
  const columns = [
    t('位置', '位置', '位置'),
    t('覆盖', '覆蓋', '比率'),
    t('标注', '標註', '目印'),
    '八宅',
    t('年星', '年星', '年星'),
  ];
  const rows = dirs.map((d, i) => [
    names[i],
    geometry.coverage[i] + '%',
    list(i) || '—',
    homes[mansion(seat, d)] || '—',
    stars[(star(year, d) ?? 0) - 1] || '—',
  ]);
  const seatIndex = compassOrder.indexOf(seat);
  const period = liChun(year) + ' – ' + liChun(year + 1) + ' (UTC+8)';
  const house =
    seatIndex < 0
      ? t('坐方未定', '坐方未定', '背面未指定')
      : t('坐', '坐', '背面 ') +
        labels[seat] +
        t('向', '向', ' 正面 ') +
        labels[compassOrder[(seatIndex + 4) % 8]] +
        ' · ' +
        (lang === 'zh-CN' ? ['坎', '艮', '震', '巽', '离', '坤', '兑', '乾'] : trigrams)[seatIndex] +
        '宅';
  const title = t('时猫观象 · 户型报告', '時猫觀象 · 戶型報告', '時猫観象 · 間取りレポート');
  const meta =
    (north ? house + ' · ' + year + ' · ' + period : t('北向待确认', '北向待確認', '北の位置は未確認')) +
    ' · ' +
    t('整体', '整體', '全体') +
    ' ' +
    geometry.fill +
    '%';
  const checks = floorAdvice(lang, geometry.coverage, dirs, names, marks, indices, label);
  const guide = t('回家可以这样看', '回家可以這樣看', '家で確かめること');
  const help = t(
    '八宅看住宅坐向，年星随年份变化。表里的传统名称不代表房间好坏。',
    '八宅看住宅坐向，年星隨年份變化。表裡的傳統名稱不代表房間好壞。',
    '八宅は住宅の向きで決まり、年星は毎年変わります。名称だけで部屋の良し悪しは決まりません。',
  );
  function save() {
    if (!map.current) return;
    const doc = document.implementation.createHTMLDocument(title);
    const add = (tag: string, content: string, parent: HTMLElement = doc.body) => {
      const el = doc.createElement(tag);
      el.textContent = content;
      parent.appendChild(el);
      return el;
    };
    doc.documentElement.lang = lang;
    const charset = doc.createElement('meta');
    charset.setAttribute('charset', 'utf-8');
    doc.head.prepend(charset);
    const viewport = doc.createElement('meta');
    viewport.name = 'viewport';
    viewport.content = 'width=device-width,initial-scale=1';
    doc.head.append(viewport);
    add(
      'style',
      `body{max-width:780px;margin:auto;padding:3%;font:16px/1.65 system-ui;color:#271e3a}h1{font: bold 26px serif}table{border-collapse:collapse;width:100%}th,td{border:1px solid #d7cfdc;padding:5px;text-align:center}p{white-space:pre-wrap;overflow-wrap:anywhere}.fp-map{margin:auto;max-width:560px;position:relative;break-inside:avoid}.fp-map img,.fp-map>svg:first-child{display:block;width:100%}.fp-outline,.fp-pin,.fp-grid{position:absolute}.fp-outline{inset:0;width:100%;height:100%}.fp-grid{display:grid;grid-template:repeat(3,1fr)/repeat(3,1fr)}.fp-grid span{outline:1px solid #934b36}.fp-grid b{background:white;font-size:12px}.fp-pin{transform:translate(-50%,-50%);border:2px solid #672142;background:white;border-radius:50%;padding:0 5px;font-size:13px}table{break-inside:avoid}`,
      doc.head,
    );
    add('h1', title);
    add('p', meta);
    doc.body.appendChild(map.current.cloneNode(true));
    if (checks.length) add('h2', guide);
    checks.forEach((item) => {
      add('h3', item.title);
      add('p', item.body);
    });
    add('h2', heading);
    add('p', help);
    const table = add('table', '');
    [columns, ...rows].forEach((r, i) => {
      const tr = add('tr', '', table);
      r.forEach((v) => add(i ? 'td' : 'th', v, tr));
    });
    if (list(-1)) add('p', outside + ' · ' + list(-1));
    if (example) add('p', example);
    if (report) {
      add('h2', t('AI 解读', 'AI 解讀', 'AI 解析'));
      add('p', report);
    }
    add('p', note);
    const url = URL.createObjectURL(
      new Blob(['<!doctype html>', doc.documentElement.outerHTML], { type: 'text/html;charset=utf-8' }),
    );
    const link = document.createElement('a');
    link.href = url;
    link.download = 'tokineko-floor-' + year + '.html';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  return (
    <section className="fi">
      {checks.length > 0 && (
        <div className="fi-guide">
          <h2>{guide}</h2>
          {checks.map((item, i) => (
            <details key={item.title} open={i === 0}>
              <summary>{item.title}</summary>
              <p>{item.body}</p>
            </details>
          ))}
        </div>
      )}
      <h2>{t('八宅与流年飞星', '八宅與流年飛星', '八宅と年の飛星')}</h2>
      <p>{help}</p>
      {north > 0 ? (
        <>
          <div className="fp-actions">
            <label>
              {t('住宅坐方', '住宅坐方', '住宅の背面')}{' '}
              <select value={seat} onChange={(e) => setSeat(e.target.value)}>
                <option value="">{t('待确认', '待確認', '未確認')}</option>
                {compassOrder.map((d) => (
                  <option key={d} value={d}>
                    {labels[d]}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t('流年', '流年', '年')}{' '}
              <select value={year} onChange={(e) => setYear(+e.target.value)}>
                {Array.from({ length: 41 }, (_, i) => (
                  <option key={i}>{epoch - 20 + i}</option>
                ))}
              </select>
            </label>
          </div>
          <small>
            {t(
              '坐方是住宅正面朝向的反方向，不能只看入户门位置。',
              '坐方是住宅正面朝向的反方向，不能只看入戶門位置。',
              '正面とは反対の方位を選びます。玄関の位置だけでは決まりません。',
            )}
          </small>
          <h3>{house}</h3>
          <small>{period}</small>
        </>
      ) : (
        <p>{meta}</p>
      )}
      <table>
        <caption>{heading}</caption>
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c}>{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((v, j) => (
                <td key={j}>{v}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {list(-1) && (
        <p role="alert">
          {outside} · {list(-1)}
        </p>
      )}
      <small>{note}</small>
      <div className="fp-actions">
        <button onClick={save}>
          <Download size={16} />
          {t('保存户型报告', '儲存戶型報告', 'レポート保存')}
        </button>
      </div>
      <small>
        {t(
          '本地 HTML 包含户型图、标注和当前结果。打开文件后可打印为 PDF，请妥善保管。',
          '本機 HTML 包含戶型圖、標註和目前結果。開啟檔案後可列印為 PDF，請妥善保管。',
          '画像・目印・現在の結果を含む HTML です。開いて PDF に印刷できます。保管にご注意ください。',
        )}
      </small>
    </section>
  );
}
