import React, { useEffect, useState } from 'react';
import type { FullChartResult } from '../lib/astroEngine';
import type { Lang } from '../lib/i18n';
import type { OpenFateComparison } from '../lib/openFateCheck';

type Props = { chart: FullChartResult; lang: Lang };

export function OpenFatePanel({ chart, lang }: Props) {
  const { input, trueSolar: solar } = chart;
  if (input.unknownTime || solar.status !== 'valid' || solar.locationMatch !== 'city') return null;
  const key = [input.date, input.hour, input.minute, input.calendar, input.isLeapMonth,
    input.gender, input.lateZiRule, solar.utcOffsetMinutes, solar.lon].join('|');
  return <Comparison key={key} chart={chart} lang={lang} />;
}

function Comparison({ chart, lang }: Props) {
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<OpenFateComparison | 'error' | null>(null);
  const tr = (tw: string, cn: string, ja: string) => lang === 'ja-JP' ? ja : lang === 'zh-CN' ? cn : tw;
  useEffect(() => {
    if (!open) return;
    let active = true;
    import('../lib/openFateCheck').then(({ compareOpenFate }) => {
      if (active) setResult(compareOpenFate(chart) ?? 'error');
    }).catch(() => { if (active) setResult('error'); });
    return () => { active = false; };
  }, [chart, open]);

  const labels = ['年柱', '月柱', '日柱', tr('時柱', '时柱', '時柱')];
  const data = result && result !== 'error' ? result : null;
  const diff = data?.pillars.flatMap((p, i) => p.same ? [] : [labels[i]]) ?? [];
  const start = data?.start;
  return (
    <details className="no-print engine-comparison px-3 sm:px-4 text-[15px]"
      onToggle={event => {
        if (event.target !== event.currentTarget) return;
        setOpen(event.currentTarget.open);
        if (!event.currentTarget.open) setResult(null);
      }}>
      <summary className="cursor-pointer py-3 font-semibold focus-visible:outline-offset-2">
        {tr('雙引擎對照', '双引擎对照', '二つのエンジンで比較')} · OpenFate
      </summary>
      <div className="pb-4 space-y-3 leading-relaxed">
        <p role="status" className="font-medium">
          {result === 'error' ? tr('暫時無法對照，請收起後重試。', '暂时无法对照，请收起后重试。', '比較できません。閉じてから再度お試しください。')
            : !data ? tr('正在本機計算…', '正在本机计算…', '端末で計算中…')
            : diff.length ? tr('四柱有差異 · ', '四柱有差异 · ', '相違あり · ') + diff.join('、')
            : tr('四柱一致', '四柱一致', '四柱は一致しています')}
        </p>
        {data && <>
          {(data.termExplained || data.localExplained || data.unresolved) && (
            <div className="space-y-2 text-[#494357]">
              {data.termExplained && <p>{tr(
                '兩邊採用的交節時間基準不同。把出生瞬間換算成 UTC+8 再查節氣，年柱和月柱就一致了。這次不列出 OpenFate 的首運和起運時間。',
                '两边采用的交节时间基准不同。把出生瞬间换算成 UTC+8 再查节气，年柱和月柱就一致了。这次不列出 OpenFate 的首运和起运时间。',
                '節入りの時刻基準が異なります。出生時刻を UTC+8 に換算すると年柱と月柱が一致します。今回は OpenFate の初運と立運を表示しません。')}</p>}
              {data.localExplained && <p>{tr(
                '真太陽時接近日界或時辰交界。用時貓取整到分鐘的時間重算，日柱和時柱就一致了。請核對出生紀錄的分鐘數。',
                '真太阳时接近日界或时辰交界。用时猫取整到分钟的时间重算，日柱和时柱就一致了。请核对出生记录的分钟数。',
                '日付や時辰の境界です。時猫の分単位の時刻で再計算すると日柱と時柱が一致します。出生記録をご確認ください。')}</p>}
              {data.unresolved && <p>{tr('仍有差異，請核對出生城市、時區與換日設定。','仍有差异，请核对出生城市、时区与换日设置。','出生地、時間帯、日付の切り替え設定をご確認ください。')}</p>}
            </div>
          )}
          <table className="w-full text-left">
            <caption className="sr-only">{tr('四柱與首運原始結果','四柱与首运原始结果','四柱と初運の比較')}</caption>
            <thead><tr><th scope="col">{tr('項目','项目','項目')}</th>
              <th scope="col">{tr('時貓','时猫','時猫')}</th><th scope="col">OpenFate</th></tr></thead>
            <tbody>
              {data.pillars.map((p,i) => <tr key={i} className={p.same ? '' : 'different font-semibold'}>
                <th className="py-1 font-medium" scope="row">{labels[i]}</th><td>{p.ours}</td><td>{p.theirs}{!p.same && <span className="sr-only">{tr('不同','不同','相違')}</span>}</td>
              </tr>)}
              <tr className="border-t border-[#DED9E4]"><th className="py-1 font-medium" scope="row">{tr('首運','首运','初運')}</th>
                <td>{chart.bazi.daYun[0]?.ganZhi ?? '—'}</td><td>{data.firstCycle ?? '—'}</td></tr>
            </tbody>
          </table>
          <dl className="space-y-2">
            <dt className="font-semibold">{tr('真太陽時','真太阳时','真太陽時')}</dt>
            <dd>{tr('時貓','时猫','時猫')} · {chart.trueSolar.formatted}<br/>OpenFate · {data.solarTime ?? '—'}</dd>
            <dt className="font-semibold">{tr('起運時間','起运时间','立運')}</dt>
            <dd>{tr('時貓','时猫','時猫')} · {chart.bazi.solarTerms.startYunText}<br/>
              OpenFate · {start ? `${start.years}年${start.months}${tr('個月','个月','か月')}${start.days}日${start.hours}${tr('小時','小时','時間')}` :
                tr('無法核對交節時間','无法核对交节时间','節入り時刻を確認できません')}</dd>
          </dl>
          {start && <details className="text-[#494357]">
            <summary className="py-3 font-medium">{tr('查看交節依據','查看交节依据','節入りの計算根拠')}</summary>
            <p>{tr('出生','出生','出生')} · {start.birthUtc.replace('T',' ').replace('Z',' UTC')}</p>
            <p>{start.jieName} · {start.jieUtc.replace('T',' ').replace('Z',' UTC')}</p>
            <p>{tr('相隔','相隔','間隔')} {start.intervalSeconds.toLocaleString(lang)} {tr('秒，按三天折一年換算。','秒，按三天折一年换算。','秒。3日を1年として換算します。')}</p>
          </details>}
          <p className="text-[#5C566C]">{tr(
            '出生秒數按 00 計。時貓將真太陽時取整至分鐘，OpenFate 保留秒數並按交節秒差換算起運。臨近時辰或節氣交界時可能有差異，原盤不變。',
            '出生秒数按 00 计。时猫将真太阳时取整至分钟，OpenFate 保留秒数并按交节秒差换算起运。临近时辰或节气交界时可能有差异，原盘不变。',
            '出生秒は00と仮定。時猫は真太陽時を分単位に丸め、OpenFateは秒単位で節入りとの差を計算します。境界付近では結果が異なる場合があります。元の命盤は変わりません。')}</p>
          <a className="inline-flex min-h-11 items-center underline text-[#51416E]" href="/openfate-licenses.txt" target="_blank" rel="noreferrer">OpenFate 2.2.0 · MIT</a>
        </>}
      </div>
    </details>
  );
}
