import React, { useMemo, useState } from 'react';
import { Lock, Unlock, KeyRound, Crown, ArrowRight, Check, Sparkles } from 'lucide-react';
import type { FullChartResult } from '../lib/astroEngine';
import type { Lang } from '../lib/i18n';
import type { BookingServiceType } from '../lib/cmsTypes';
import { getStoredRef } from '../lib/memberClient';
import {
  evaluateChartRarity,
  getRarityTierMeta,
  getShowcaseSsrPatterns,
  type RarePatternItem,
} from '../lib/rarePatterns';

export interface SsrRevealPayload {
  patterns: RarePatternItem[];
  overallPercentileTop: number;
  oneInN: number;
  isPreview?: boolean;
}

interface RarePatternMasterCardProps {
  chart: FullChartResult;
  lang: Lang;
  unlocked: boolean;
  onUnlockedChange: (next: boolean) => void;
  onOpenBooking?: (serviceType?: BookingServiceType) => void;
  onOpenConcierge: (prompt?: string) => void;
  onTriggerSsrReveal?: (payload: SsrRevealPayload) => void;
}

export function RarePatternMasterCard({
  chart,
  lang,
  unlocked,
  onUnlockedChange,
  onOpenBooking,
  onOpenConcierge,
  onTriggerSsrReveal,
}: RarePatternMasterCardProps) {
  const [activeSubTab, setActiveSubTab] = useState<'mine' | 'ranking'>('mine');
  const [showCodeBox, setShowCodeBox] = useState(false);
  const [codeInput, setCodeInput] = useState('');
  const [codeError, setCodeError] = useState('');
  const [verifying, setVerifying] = useState(false);

  const report = useMemo(
    () => evaluateChartRarity(chart, chart.bazi.shenShaFull || [], lang),
    [chart, lang]
  );

  const ssrPatterns = useMemo(
    () => report.patterns.filter((p) => p.tier === 'legendary' || p.tier === 'rare'),
    [report.patterns]
  );

  const tierMeta = getRarityTierMeta(report.tier, lang);

  // Position on visual rarity ruler (logarithmic so 0.04% -> 98%, 1% -> 80%, 5% -> 58%, 18% -> 28%)
  const markerPosPct = useMemo(() => {
    const clamped = Math.max(0.03, Math.min(25, report.overallPercentileTop));
    const score = 100 - ((Math.log10(clamped) - Math.log10(0.03)) / (Math.log10(25) - Math.log10(0.03))) * 76;
    return Math.max(20, Math.min(97, Math.round(score)));
  }, [report.overallPercentileTop]);

  const ui =
    lang === 'ja-JP'
      ? {
          kicker: '大師詳批限定 · 希少命格ランキング',
          title: '本命盤の希少度評価とレア格局',
          detectedPrefix: '本盤で検出された希少命格',
          detectedUnit: '件',
          stackedNote: (n: number) => `うち神煞重畳レア格 ${n} 件`,
          topLabel: (pct: number) => `上位 ${pct}%`,
          beatLabel: (pct: number) => `全命盤の約 ${pct}% を上回る希少度`,
          ratioLabel: (n: number) => `約 ${n.toLocaleString()} 人に 1 人`,
          tabMine: '本盤の希少命格',
          tabRanking: '全網レア度順位表',
          lockedState: '大師専属解放',
          unlockedState: '大師詳批解放済み',
          lockHeadline: `本盤には ${report.patterns.length} 件の希少命格（上位 ${report.overallPercentileTop}%）が検出されました`,
          lockDesc:
            '二重・四重華蓋や三奇・四庫・天月二徳などの希少格局名・発動柱・大師級の活用法は、大師詳批の解放後にすべて閲覧できます。',
          unlockBtn: '大師詳批を予約して希少命格を解放',
          codeBtn: '解放コードを入力',
          codePlaceholder: 'TK-XXXX-XXXX',
          codeSubmit: '解放',
          codeVerifying: '確認中…',
          codeErr: 'コードが無効、期限切れ、または上限に達しています。',
          scaleLeft: '常規命盤',
          scaleMid: '前 5% 異格',
          scaleRight: '前 0.03% 孤本',
          maskedHint: '大師解放で格局名と深層解説を表示',
          matchedTag: '本盤該当',
          replaySsrBtn: 'SSR 降瑞演出を再生',
          previewSsrBtn: 'SSR 降瑞演出を試聴',
          conciergePrompt: `「${chart.input.name || '命主'}（${chart.solarDateText}）」の希少命格（上位${report.overallPercentileTop}%・${report.patterns.length}件検出）の大師詳批解放を相談したいです`,
        }
      : lang === 'zh-TW'
        ? {
            kicker: '大師專享解鎖 · 稀有命格與全網稀有度排名',
            title: '本命盤稀有度評級與罕見格局',
            detectedPrefix: '本盤共偵測到稀有命格',
            detectedUnit: '項',
            stackedNote: (n: number) => `含 ${n} 項多重神煞疊格`,
            topLabel: (pct: number) => `全網前 ${pct}%`,
            beatLabel: (pct: number) => `稀有度超越約 ${pct}% 命盤`,
            ratioLabel: (n: number) => `約 1 / ${n.toLocaleString()} 人`,
            tabMine: '本盤稀有命格',
            tabRanking: '稀有度對照榜',
            lockedState: '大師解鎖專享',
            unlockedState: '大師詳批已解鎖',
            lockHeadline: `您的命盤已偵測到 ${report.patterns.length} 項稀有命格（全網前 ${report.overallPercentileTop}%）`,
            lockDesc:
              '包含蝴蝶雙飛、天地德合、專旺五格、紫微三奇嘉會、多重華蓋等完整命格名稱、觸發柱位與大師級駕馭心法，解鎖大師詳批後即刻完整揭曉。',
            unlockBtn: '預約解鎖大師詳批，揭曉稀有命格全貌',
            codeBtn: '已有大師解鎖碼',
            codePlaceholder: '輸入 TK-XXXX-XXXX',
            codeSubmit: '驗證開啟',
            codeVerifying: '驗證中…',
            codeErr: '解鎖碼無效、已過期或次數已用完，請聯繫小助手確認。',
            scaleLeft: '常規格局',
            scaleMid: '前 5% 清雅異格',
            scaleRight: '前 0.03% 稀世孤本',
            maskedHint: '大師解鎖後查看完整格局名與深解',
            matchedTag: '本盤命中',
            replaySsrBtn: '重播 SSR 降瑞動畫',
            previewSsrBtn: '試看稀世古格 SSR 動畫',
            conciergePrompt: `想解鎖「${chart.input.name || '命主'}（${chart.solarDateText}）」的大師詳批與稀有命格報告（系統偵測稀有度前 ${report.overallPercentileTop}%，共 ${report.patterns.length} 項稀有命格）`,
          }
        : {
            kicker: '大师专享解锁 · 稀有命格与全网稀有度排名',
            title: '本命盘稀有度评级与罕见格局',
            detectedPrefix: '本盘共侦测到稀有命格',
            detectedUnit: '项',
            stackedNote: (n: number) => `含 ${n} 项多重神煞叠格`,
            topLabel: (pct: number) => `全网前 ${pct}%`,
            beatLabel: (pct: number) => `稀有度超越约 ${pct}% 命盘`,
            ratioLabel: (n: number) => `约 1 / ${n.toLocaleString()} 人`,
            tabMine: '本盘稀有命格',
            tabRanking: '稀有度对照榜',
            lockedState: '大师解锁专享',
            unlockedState: '大师详批已解锁',
            lockHeadline: `您的命盘已侦测到 ${report.patterns.length} 项稀有命格（全网前 ${report.overallPercentileTop}%）`,
            lockDesc:
              '包含蝴蝶双飞、天地德合、专旺五格、紫微三奇嘉会、多重华盖等完整命格名称、触发柱位与大师级驾驭心法，解锁大师详批后即刻完整揭晓。',
            unlockBtn: '预约解锁大师详批，揭晓稀有命格全貌',
            codeBtn: '已有大师解锁码',
            codePlaceholder: '输入 TK-XXXX-XXXX',
            codeSubmit: '验证开启',
            codeVerifying: '验证中…',
            codeErr: '解锁码无效、已过期或次数已用完，请联系小助手确认。',
            scaleLeft: '常规格局',
            scaleMid: '前 5% 清雅异格',
            scaleRight: '前 0.03% 稀世孤本',
            maskedHint: '大师解锁后查看完整格局名与深解',
            matchedTag: '本盘命中',
            replaySsrBtn: '重播 SSR 降瑞动画',
            previewSsrBtn: '试看稀世古格 SSR 动画',
            conciergePrompt: `想解锁「${chart.input.name || '命主'}（${chart.solarDateText}）」的大师详批与稀有命格报告（系统侦测稀有度前 ${report.overallPercentileTop}%，共 ${report.patterns.length} 项稀有命格）`,
          };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = codeInput.trim().toUpperCase();
    if (!cleaned || verifying) return;
    setVerifying(true);
    setCodeError('');
    try {
      const res = await fetch('/api/unlock/verify', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: cleaned, ref: getStoredRef() }),
      });
      if (res.ok) {
        onUnlockedChange(true);
        setShowCodeBox(false);
        setCodeInput('');
      } else {
        setCodeError(ui.codeErr);
      }
    } catch {
      setCodeError(ui.codeErr);
    } finally {
      setVerifying(false);
    }
  };

  return (
    <section
      id="rare-pattern-ranking"
      className="bg-[#FCFBF8] border border-[#DDD5C7] rounded-2xl p-5 sm:p-7 space-y-6 print-card"
    >
      {/* Top Editorial Header & Rarity Score Strip (Always visible so user knows their chart is rare) */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#EDE8DF] pb-5">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#8C7A62]">
            <span className="font-medium text-[#B25749]">{ui.kicker}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 text-[#6A655D]">
              {unlocked ? (
                <>
                  <Unlock className="w-3.5 h-3.5 text-[#2E7D5B]" />
                  <span className="text-[#2E7D5B]">{ui.unlockedState}</span>
                </>
              ) : (
                <>
                  <Lock className="w-3.5 h-3.5 text-[#B25749]" />
                  <span>{ui.lockedState}</span>
                </>
              )}
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-serif font-semibold text-[#1E1D1B] tracking-wide">
            {ui.title}
          </h2>
          <p className="text-xs text-[#6A655D] leading-relaxed">
            {ui.detectedPrefix}{' '}
            <span className="font-mono font-semibold text-[#1E1D1B] tabular-nums">
              {report.patterns.length}
            </span>{' '}
            {ui.detectedUnit}
            {report.stackedHighlightsCount > 0 && (
              <>
                {' · '}
                <span className="text-[#9E3B2E] font-medium">
                  {ui.stackedNote(report.stackedHighlightsCount)}
                </span>
              </>
            )}
          </p>
        </div>

        {/* High-Trust Quantitative Rarity Callout + SSR Replay/Preview Trigger */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3 lg:justify-end">
          <div className="flex flex-wrap items-baseline gap-x-5 gap-y-2 lg:text-right">
            <div>
              <div className="text-[11px] text-[#8C847A]">{report.tierTitle}</div>
              <div
                className="text-2xl sm:text-3xl font-serif font-semibold tabular-nums tracking-tight"
                style={{ color: tierMeta.accent }}
              >
                {ui.topLabel(report.overallPercentileTop)}
              </div>
            </div>
            <div className="border-l border-[#E5DFD5] pl-4 space-y-0.5 text-left">
              <div className="text-xs font-medium text-[#1E1D1B] tabular-nums">
                {ui.beatLabel(report.beatPercent)}
              </div>
              <div className="text-[11px] font-mono tabular-nums text-[#7C756A]">
                {ui.ratioLabel(report.oneInN)}
              </div>
            </div>
          </div>

          {onTriggerSsrReveal && (
            <button
              type="button"
              onClick={() => {
                if (ssrPatterns.length > 0) {
                  onTriggerSsrReveal({
                    patterns: ssrPatterns,
                    overallPercentileTop: report.overallPercentileTop,
                    oneInN: report.oneInN,
                    isPreview: false,
                  });
                } else {
                  const demo = getShowcaseSsrPatterns(lang);
                  onTriggerSsrReveal({
                    patterns: demo,
                    overallPercentileTop: demo[0].occurrencePct,
                    oneInN: demo[0].oneInN,
                    isPreview: true,
                  });
                }
              }}
              className={`h-9 px-3.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                ssrPatterns.length > 0
                  ? 'bg-[#9E3B2E] text-[#FCFBF8] hover:bg-[#863024]'
                  : 'border border-[#C9A66B] bg-[#FAF4E8] text-[#7D5726] hover:bg-[#F3E7CF]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>{ssrPatterns.length > 0 ? ui.replaySsrBtn : ui.previewSsrBtn}</span>
            </button>
          )}
        </div>
      </div>

      {/* Archival Rarity Spectrum Ruler */}
      <div className="space-y-2">
        <div className="relative h-2 rounded-full bg-[#EFEAE1] overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${markerPosPct}%`,
              background: 'linear-gradient(90deg, #C7B9A5 0%, #A87B49 55%, #B25749 100%)',
            }}
          />
        </div>
        <div className="flex items-center justify-between text-[11px] text-[#8C847A] font-mono tabular-nums">
          <span>{ui.scaleLeft}</span>
          <span>{ui.scaleMid}</span>
          <span className="text-[#9E3B2E] font-medium">{ui.scaleRight}</span>
        </div>
      </div>

      {/* BODY: Locked Teaser vs Unlocked Master Reveal */}
      {!unlocked ? (
        <div className="relative rounded-xl border border-[#E5DFD5] bg-[#F7F4ED]/65 overflow-hidden">
          {/* Teaser Rows: Rarity Numbers Clear, Exact Pattern Names & Readings Masked/Blurred */}
          <div className="divide-y divide-[#EAE4D9] p-4 sm:p-5 space-y-0">
            {report.patterns.slice(0, 4).map((p, idx) => (
              <div
                key={p.id}
                className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                    <span className="font-mono text-[#8C7A62] tabular-nums">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span aria-hidden="true" className="text-[#CFC7BA]">·</span>
                    <span className="text-[#7C756A]">{p.categoryLabel}</span>
                    <span aria-hidden="true" className="text-[#CFC7BA]">·</span>
                    <span className="font-serif font-semibold text-[#1E1D1B]">
                      {p.maskedName}
                    </span>
                  </div>
                  <p className="text-xs text-[#6A655D] blur-[4.5px] select-none pointer-events-none line-clamp-1">
                    {p.masterReading}
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0 sm:text-right">
                  <div className="font-mono tabular-nums text-xs font-semibold text-[#9E3B2E]">
                    {p.occurrencePct}%
                  </div>
                  <span aria-hidden="true" className="text-[#CFC7BA]">/</span>
                  <div className="font-mono tabular-nums text-[11px] text-[#7C756A]">
                    1 : {p.oneInN.toLocaleString()}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Crisp Bottom Master Unlock Bar (No Heavy Obstructive Modal Over Numbers) */}
          <div className="border-t border-[#E5DFD5] bg-[#FCFBF8]/95 px-4 sm:px-6 py-4 sm:py-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1 max-w-xl">
              <div className="flex items-center gap-2 text-xs sm:text-sm font-serif font-semibold text-[#1E1D1B]">
                <Crown className="w-4 h-4 text-[#B25749] shrink-0" />
                <span>{ui.lockHeadline}</span>
              </div>
              <p className="text-xs text-[#6A655D] leading-relaxed">{ui.lockDesc}</p>
            </div>

            <div className="flex flex-col items-stretch sm:items-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() =>
                  onOpenBooking
                    ? onOpenBooking('master_report')
                    : onOpenConcierge(ui.conciergePrompt)
                }
                className="h-10 px-5 rounded-xl bg-[#B25749] text-[#FCFBF8] text-xs font-medium hover:bg-[#9B483B] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <span>{ui.unlockBtn}</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              </button>

              {!showCodeBox ? (
                <button
                  type="button"
                  onClick={() => setShowCodeBox(true)}
                  className="inline-flex items-center justify-center sm:justify-end gap-1 text-[11px] text-[#7A6A55] hover:text-[#1E1D1B] underline underline-offset-4 transition-colors cursor-pointer"
                >
                  <KeyRound className="w-3 h-3" />
                  <span>{ui.codeBtn}</span>
                </button>
              ) : (
                <form onSubmit={handleVerifyCode} className="space-y-1.5 w-full sm:w-64">
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={codeInput}
                      onChange={(e) => {
                        setCodeInput(e.target.value);
                        setCodeError('');
                      }}
                      placeholder={ui.codePlaceholder}
                      className="flex-1 h-9 px-3 rounded-lg bg-[#FCFBF8] border border-[#CFC7BA] text-xs font-mono text-[#1E1D1B] focus:outline-none focus:border-[#B25749]"
                    />
                    <button
                      type="submit"
                      disabled={verifying}
                      className="h-9 px-3.5 rounded-lg bg-[#1E1D1B] text-[#FCFBF8] text-xs font-medium hover:bg-[#32302C] disabled:opacity-60 transition-colors whitespace-nowrap"
                    >
                      {verifying ? ui.codeVerifying : ui.codeSubmit}
                    </button>
                  </div>
                  {codeError && <div className="text-[11px] text-[#B25749]">{codeError}</div>}
                </form>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Interactive Segmented Control (Unlocked View) */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#F1ECE2] border border-[#E2DACD]">
              <button
                type="button"
                onClick={() => setActiveSubTab('mine')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  activeSubTab === 'mine'
                    ? 'bg-[#FCFBF8] text-[#1E1D1B] shadow-2xs'
                    : 'text-[#6A655D] hover:text-[#1E1D1B]'
                }`}
              >
                {ui.tabMine} ({report.patterns.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveSubTab('ranking')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  activeSubTab === 'ranking'
                    ? 'bg-[#FCFBF8] text-[#1E1D1B] shadow-2xs'
                    : 'text-[#6A655D] hover:text-[#1E1D1B]'
                }`}
              >
                {ui.tabRanking}
              </button>
            </div>
            <div className="text-xs text-[#7C756A]">{report.tierSubtitle}</div>
          </div>

          {activeSubTab === 'mine' ? (
            <div className="divide-y divide-[#EDE8DF] border-t border-[#EDE8DF]">
              {report.patterns.map((p, idx) => {
                const pm = getRarityTierMeta(p.tier, lang);
                return (
                  <article key={p.id} className="py-4 space-y-2">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                        <span className="font-mono text-xs text-[#8C7A62] tabular-nums">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <h3 className="text-base sm:text-lg font-serif font-semibold text-[#1E1D1B]">
                          {p.name}
                        </h3>
                        <span className="text-xs text-[#7C756A]">
                          {p.categoryLabel} · {p.triggerTag}
                        </span>
                      </div>

                      <div className="flex items-baseline gap-2 font-mono tabular-nums text-xs">
                        <span className="font-semibold" style={{ color: pm.accent }}>
                          {p.occurrencePct}%
                        </span>
                        <span aria-hidden="true" className="text-[#CFC7BA]">·</span>
                        <span className="text-[#7C756A]">1 / {p.oneInN.toLocaleString()}</span>
                      </div>
                    </div>

                    <p className="text-xs sm:text-[13px] text-[#3F3C36] leading-[1.85]">
                      {p.masterReading}
                    </p>
                    <div className="text-[11px] text-[#8C847A]">{p.classicalBasis}</div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="overflow-x-auto border-t border-[#EDE8DF]">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#EDE8DF] text-[11px] text-[#8C847A]">
                    <th className="py-2.5 pr-3 font-medium">No.</th>
                    <th className="py-2.5 px-3 font-medium">
                      {lang === 'ja-JP' ? '希少命格' : lang === 'zh-TW' ? '稀有命格' : '稀有命格'}
                    </th>
                    <th className="py-2.5 px-3 font-medium text-right">
                      {lang === 'ja-JP' ? '出現率' : lang === 'zh-TW' ? '出現機率' : '出现概率'}
                    </th>
                    <th className="py-2.5 pl-3 font-medium text-right">
                      {lang === 'ja-JP' ? '該当' : lang === 'zh-TW' ? '本盤狀態' : '本盘状态'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFEAE1]">
                  {report.benchmarks.map((bm) => (
                    <tr
                      key={bm.id}
                      className={bm.matched ? 'bg-[#FAF3EC]/80' : ''}
                    >
                      <td className="py-2.5 pr-3 font-mono tabular-nums text-[#8C7A62]">
                        {String(bm.rank).padStart(2, '0')}
                      </td>
                      <td className="py-2.5 px-3 font-serif font-medium text-[#1E1D1B]">
                        {bm.name}
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums text-right text-[#5C564E]">
                        {bm.occurrencePct}% · 1/{bm.oneInN.toLocaleString()}
                      </td>
                      <td className="py-2.5 pl-3 text-right whitespace-nowrap">
                        {bm.matched ? (
                          <span className="inline-flex items-center gap-1 text-[#9E3B2E] font-medium">
                            <Check className="w-3.5 h-3.5" />
                            <span>{ui.matchedTag}</span>
                          </span>
                        ) : (
                          <span className="text-[#B8B0A4]">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
