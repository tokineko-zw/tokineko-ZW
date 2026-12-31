import React, { useMemo, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { DaYunItem, LiuNianItem, LiuYueItem, PillarItem } from '../lib/astroEngine';
import type { Lang } from '../lib/i18n';
import { analyzeMangpaiChart, analyzeMangpaiTransit } from '../lib/mangpaiEngine';

export interface MangpaiPanelProps {
  dayMaster: string;
  pillars: readonly PillarItem[];
  unknownTime: boolean;
  daYun: DaYunItem[];
  currentYear: number;
  activeDaYun?: DaYunItem;
  activeLiuNian?: LiuNianItem;
  activeLiuYue?: LiuYueItem;
  lang: Lang;
}

const card = 'min-w-0 space-y-3 rounded-xl border border-[#EAE4D9] bg-white/80 p-4';
const heading = 'font-serif text-base font-semibold text-[#51416E]';
const chip = 'rounded-lg bg-[#F5F1FA] px-2 py-1 text-xs text-[#51416E]';

export function MangpaiPanel({
  dayMaster, pillars, unknownTime, daYun, currentYear, activeDaYun, activeLiuNian, activeLiuYue, lang,
}: MangpaiPanelProps) {
  const [open, setOpen] = useState(false);
  const natal = useMemo(() => ({ dayMaster, pillars, unknownTime, daYun, currentYear }),
    [dayMaster, pillars, unknownTime, daYun, currentYear]);
  const analysis = useMemo(() => analyzeMangpaiChart(natal, lang), [natal, lang]);
  const transitReplay = useMemo(() => activeDaYun || activeLiuNian || activeLiuYue
    ? analyzeMangpaiTransit(natal, {
        daYun: activeDaYun, liuNian: activeLiuNian, liuYue: activeLiuYue,
      }, lang)
    : null, [natal, activeDaYun, activeLiuNian, activeLiuYue, lang]);

  const { binZhu, tiYong, primaryWork, secondaryWorks, vaults, fiveYearDaYun } = analysis;
  const cycle = activeDaYun ?? daYun.find(d => d.startYear <= currentYear && currentYear <= d.endYear);
  const halves = cycle ? fiveYearDaYun.filter(s => s.startYear >= cycle.startYear && s.startYear <= cycle.endYear) : [];
  const t = (cn: string, tw: string, ja: string) => lang === 'ja-JP' ? ja : lang === 'zh-TW' ? tw : cn;
  const position = {
    year: '年柱', month: '月柱', day: '日柱', hour: t('时柱', '時柱', '時柱'),
    daYun: t('大运', '大運', '大運'), liuNian: t('流年', '流年', '年運'), liuYue: t('流月', '流月', '月運'),
  };
  const direction = {
    host_to_guest: t('主位作用于宾位', '主位作用於賓位', '主位から客位への作用'),
    guest_to_host: t('宾位牵动主位', '賓位牽動主位', '客位から主位への作用'),
    internal: t('同位联动', '同位聯動', '同じ側の連動'),
  };
  const status = {
    closed: t('静闭', '靜閉', '閉庫'),
    opened_by_clash: t('冲开', '沖開', '冲で開く'),
    opened_by_punish: t('刑开', '刑開', '刑で開く'),
  };

  return (
    <section className="rounded-2xl border border-[#DDD7E8] bg-[#FCFBF8] font-sans text-sm leading-relaxed text-[#514B59]">
      <button type="button" aria-expanded={open} onClick={() => setOpen(value => !value)}
        className="flex min-h-11 w-full items-center gap-3 rounded-2xl p-4 text-left hover:bg-[#F5F1FA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#51416E] focus-visible:ring-offset-2">
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className={heading}>{t('进阶视角 · 做功脉络', '進階視角 · 做功脈絡', '上級視点・作用構造')}</span>
            <span className="text-xs text-[#746B80]">{t('传统盲派参考视角', '傳統盲派參考視角', '伝統的な盲派の見方')}</span>
          </span>
          {!open && <span className="mt-1 flex gap-2 text-xs">
            <span className="truncate">{primaryWork?.title ?? tiYong.summary}</span>
            {primaryWork && <span className="shrink-0 text-[#275F4E]">· {t('体', '體', '体')} {tiYong.ti} / 用 {tiYong.yong}</span>}
          </span>}
        </span>
        <ChevronDown aria-hidden="true" size={20} className={`shrink-0 text-[#51416E] motion-safe:transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && <div className="space-y-3 px-3 pb-4 sm:px-4">
        <div className="grid gap-3 md:grid-cols-2">
          <div className={card}>
            <h4 className={heading}>{t('宾主与体用', '賓主與體用', '主位・客位と体用')}</h4>
            {(['host', 'guest'] as const).map(side => (
              <div key={side} className="flex flex-wrap items-center gap-2">
                {side === 'host' ? '主位' : t('宾位', '賓位', '客位')}
                {binZhu[side].map(p => <span key={p.position} className={chip}>
                  {position[p.position]} <strong className="font-serif text-sm">{p.gan}{p.zhi}</strong>
                </span>)}
              </div>
            ))}
            {analysis.unknownTime && <p className="text-xs text-[#746B80]">
              {t('时辰未知，主位仅观日柱', '時辰未知，主位僅觀日柱', '出生時刻が不明のため、主位は日柱のみで見ます。')}
            </p>}
            <div className="flex h-1.5 overflow-hidden rounded-full bg-[#B25749]" aria-hidden="true">
              <span className="bg-[#51416E]" style={{ width: `${100 * tiYong.ti / (tiYong.ti + tiYong.yong)}%` }} />
            </div>
            <p>{tiYong.summary}</p>
          </div>

          <div className={card}>
            <h4 className={heading}>{t('做功脉络', '做功脈絡', '作用構造')}</h4>
            {primaryWork ? <div className="space-y-1 rounded-lg bg-[#F5F1FA] p-3">
              <span className="text-xs font-medium text-[#275F4E]">{direction[primaryWork.direction]}</span>
              <p className={heading}>{primaryWork.title}</p>
              <p>{primaryWork.summary}</p>
            </div> : <p>{t('原局未见明显冲合刑穿。', '原局未見明顯沖合刑穿。', '命式に目立った冲・合・刑・穿は見られません。')}</p>}
            {secondaryWorks.length > 0 && <div className="flex flex-wrap items-center gap-2 text-xs">
              {t('次要联动', '次要聯動', 'その他の連動')}
              {secondaryWorks.map(w => <span key={w.positions.join('-') + w.title} className={chip}>{w.title}</span>)}
            </div>}
          </div>

          <div className={card}>
            <h4 className={heading}>{t('墓库开闭', '墓庫開閉', '墓庫の開閉')}</h4>
            {vaults.length === 0 && <p>{t('原局未见辰戌丑未四库。', '原局未見辰戌丑未四庫。', '命式に四庫（辰・戌・丑・未）はありません。')}</p>}
            {vaults.map(v => <div key={v.position} className="border-t border-[#EAE4D9] pt-2">
              <div className="flex flex-wrap items-center gap-2">
                <strong className={heading}>{position[v.position]} · {v.zhi}</strong>
                <span className="text-xs">{t('藏', '藏', '蔵する五行')} {v.elements.join('・')}</span>
                <span className={v.status === 'closed' ? chip : 'rounded-lg bg-[#FCF0EB] px-2 py-1 text-xs text-[#B25749]'}>{status[v.status]}</span>
              </div>
              <p className="mt-1">{v.summary}</p>
            </div>)}
          </div>

          <div className={card}>
            <h4 className={heading}>{t('大运五年分运', '大運五年分運', '大運の前半と後半')}{cycle && ` · ${cycle.gan}${cycle.zhi}`}</h4>
            {halves.length ? <div className="grid gap-2 sm:grid-cols-2">
              {halves.map(s => <div key={s.half} aria-current={s.isCurrent ? 'date' : undefined}
                className={`rounded-lg border p-2 text-xs tabular-nums ${s.isCurrent ? 'border-[#275F4E] bg-[#EFF7F3] text-[#275F4E]' : 'border-[#EAE4D9]'}`}>
                <p>{s.label}</p>
                <p className="my-1 font-serif text-lg font-semibold">{s.symbol} {s.isCurrent && <span className="font-sans text-xs">{t('当前', '當前', '現在')}</span>}</p>
                <p>{s.startYear}–{s.endYear}年</p>
                <p>{s.startAge}–{s.endAge}{t('岁', '歲', '歳')}</p>
              </div>)}
            </div> : <p>{t('暂无对应的大运。', '暫無對應的大運。', '該当する大運はありません。')}</p>}
            {transitReplay && <div className="space-y-2 border-t border-[#EAE4D9] pt-3">
              <h5 className="font-semibold text-[#51416E]">{t('运岁月联动', '運歲月聯動', '大運・年運・月運の連動')}</h5>
              <p><span className={chip}>{t('日主通根', '日主通根', '日主の通根')}</span> {transitReplay.rootDelta.summary}</p>
              <p><span className={chip}>{t('主功引动', '主功引動', '主な作用の変化')}</span> {transitReplay.primaryWorkStatus.summary}</p>
              {transitReplay.vaultChanges.length > 0 && <>
                <span className={chip}>{t('运岁墓库变化', '運歲墓庫變化', '運による墓庫の変化')}</span>
                {transitReplay.vaultChanges.map(v => <p key={v.position}>{position[v.position]} · {v.summary}</p>)}
              </>}
            </div>}
          </div>
        </div>
        <p className="px-1 text-xs leading-relaxed text-[#746B80]">{analysis.disclaimer}</p>
      </div>}
    </section>
  );
}
