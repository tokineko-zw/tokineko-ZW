import React, { useEffect, useState } from 'react';
import { Lock, Unlock, Printer, MessageCircle, KeyRound, Check } from 'lucide-react';
import type { FullChartResult } from '../lib/astroEngine';
import type { Lang, UIStrings } from '../lib/i18n';
import type { BookingServiceType, SiteSettings } from '../lib/cmsTypes';
import { getStoredRef } from '../lib/memberClient';

interface MasterPaywallCardProps {
  chart: FullChartResult;
  lang: Lang;
  t: UIStrings;
  settings?: SiteSettings | null;
  unlocked?: boolean;
  onUnlockedChange?: (next: boolean) => void;
  onOpenConcierge: (prompt?: string) => void;
  onOpenBooking?: (serviceType?: BookingServiceType) => void;
}

const SIHUA_DOT_COLORS: Record<string, string> = {
  祿: 'bg-[#2E7D5B]',
  權: 'bg-[#9E6A32]',
  科: 'bg-[#2A6496]',
  忌: 'bg-[#C83E32]',
};

export function MasterPaywallCard({
  chart,
  lang,
  t,
  settings,
  unlocked: controlledUnlocked,
  onUnlockedChange,
  onOpenConcierge,
  onOpenBooking,
}: MasterPaywallCardProps) {
  const [internalUnlocked, setInternalUnlocked] = useState(false);
  const unlocked = controlledUnlocked !== undefined ? controlledUnlocked : internalUnlocked;
  const setUnlocked = (next: boolean) => {
    setInternalUnlocked(next);
    onUnlockedChange?.(next);
  };
  const y0 = chart.forecasts[0]?.year ?? new Date().getFullYear();
  const y1 = chart.forecasts[1]?.year ?? y0 + 1;
  const y2 = chart.forecasts[2]?.year ?? y0 + 2;
  const yearRange = `${y0}–${y2}`;
  const [activeYear, setActiveYear] = useState<number>(y0);
  const [showCodeBox, setShowCodeBox] = useState(false);
  const [codeInput, setCodeInput] = useState('');
  const [codeError, setCodeError] = useState('');
  const [verifying, setVerifying] = useState(false);

  // Reset lock when switching to a brand-new birth chart
  useEffect(() => {
    setInternalUnlocked(false);
    setShowCodeBox(false);
    setCodeInput('');
    setCodeError('');
    setActiveYear(y0);
  }, [chart.solarDateText, chart.input.name, y0]);

  const forecast = chart.forecasts.find((f) => f.year === activeYear) || chart.forecasts[0];
  const priceLabel =
    lang === 'ja-JP'
      ? settings?.priceMasterJp?.trim() || '¥1,480'
      : lang === 'zh-CN'
        ? settings?.priceMasterCn?.trim() || '¥68'
        : settings?.priceMasterTw?.trim() || 'NT$ 299';

  const ui =
    lang === 'ja-JP'
      ? {
          kicker: '有料・本格鑑定書',
          title: `大師詳批 · ${yearRange} 三年流年`,
          subtitle: '四化飛星・仕事財運・恋愛の転機・毎年の整え方',
          lockedBadge: '未解放',
          unlockedBadge: '解放済み',
          relock: 'ロックへ戻す',
          lockTitle: 'この命盤専用の「三年大師詳批」を解放',
          lockDesc: `${y0}〜${y2}年の流年干支・紫微四化・仕事と財運の節目・人間関係の追い風を、おひとり分ずつ詳解します。`,
          highlights: [
            `${y0}・${y1}・${y2} 三年間の流年リズム`,
            '四化（祿・權・科・忌）ごとの実務アドバイス',
            'PDF保存対応 ＋ 専属窓口での個別相談',
          ],
          primaryCta: 'LINE / WeChat で予約して解放する',
          codeToggle: '解放コードをお持ちの方',
          codePlaceholder: 'TK-XXXX-XXXX を入力',
          codeSubmit: '解放',
          codeVerifying: '確認中…',
          codeErr: 'コードが無効、期限切れ、または上限に達しています。',
          conciergePrompt: `「${chart.input.name || '命主'}（${chart.solarDateText}）」の${yearRange}大師詳批の解放について相談したいです`,
        }
      : lang === 'zh-CN'
        ? {
            kicker: '深度付费详批',
            title: `大师详批 · ${yearRange} 三年流年`,
            subtitle: '四化飞星 · 事业财富节点 · 感情走势 · 避坑建议',
            lockedBadge: '待解锁',
            unlockedBadge: '已解锁',
            relock: '重新锁定',
            lockTitle: '解锁本命盘专属《三年大师详批》',
            lockDesc: `已按您的真实八字与紫微命盘生成 ${yearRange} 三年流年深读，付费预约后即可完整展开并保存 PDF。`,
            highlights: [
              `${y0} / ${y1} / ${y2} 三年逐年流年总势`,
              '流年四化（禄·权·科·忌）与事业财富窗口',
              '可导出 PDF 留存 ＋ 私聊 1 对 1 答疑',
            ],
            primaryCta: '一键带盘预约详批解锁',
            codeToggle: '已有专属解锁码？输入开启',
            codePlaceholder: '输入私聊获取的 TK-XXXX-XXXX',
            codeSubmit: '验证开启',
            codeVerifying: '验证中…',
            codeErr: '解锁码无效、已过期或次数已用完，请联系小助手确认。',
            conciergePrompt: `想预约解锁「${chart.input.name || '命主'}（${chart.solarDateText}）」的 ${yearRange} 三年大师详批报告`,
          }
        : {
            kicker: '深度付費詳批',
            title: `大師詳批 · ${yearRange} 三年流年`,
            subtitle: '四化飛星 · 事業財富節點 · 感情走勢 · 避坑建議',
            lockedBadge: '待解鎖',
            unlockedBadge: '已解鎖',
            relock: '重新鎖定',
            lockTitle: '解鎖本命盤專屬《三年大師詳批》',
            lockDesc: `已依您的真實八字與紫微命盤算好 ${yearRange} 三年流年深讀，付費預約後即可完整展開並保存 PDF。`,
            highlights: [
              `${y0} / ${y1} / ${y2} 三年逐年流年總勢`,
              '流年四化（祿·權·科·忌）與事業財富窗口',
              '可存 PDF 留存 ＋ 私聊 1 對 1 答疑',
            ],
            primaryCta: '一鍵帶盤預約詳批解鎖',
            codeToggle: '已有專屬解鎖碼？輸入開啟',
            codePlaceholder: '輸入私聊獲取的 TK-XXXX-XXXX',
            codeSubmit: '驗證開啟',
            codeVerifying: '驗證中…',
            codeErr: '解鎖碼無效、已過期或次數已用完，請聯繫小助手確認。',
            conciergePrompt: `想預約解鎖「${chart.input.name || '命主'}（${chart.solarDateText}）」的 ${yearRange} 三年大師詳批報告`,
          };

  const handleCodeSubmit = async (e: React.FormEvent) => {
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
        setUnlocked(true);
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
    <aside
      id="master-unlock-panel"
      className="relative bg-[#FCFBF8] border border-[#DDD5C7] rounded-2xl p-5 sm:p-6 flex flex-col justify-between overflow-hidden h-full scroll-mt-20 print-card"
    >
      {/* Top Header */}
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3 border-b border-[#EDE8DF] pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-medium text-[#B25749]">
              <span>{ui.kicker}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-[#7A5D3A]">{priceLabel}</span>
            </div>
            <h2 className="text-lg sm:text-xl font-serif font-semibold text-[#1E1D1B]">
              {ui.title}
            </h2>
            <p className="text-[11px] text-[#7C756A]">{ui.subtitle}</p>
          </div>

          {unlocked ? (
            <button
              type="button"
              onClick={() => setUnlocked(false)}
              className="inline-flex items-center gap-1 text-[11px] text-[#6A655D] hover:text-[#1E1D1B] shrink-0 mt-0.5 whitespace-nowrap"
            >
              <Unlock className="w-3.5 h-3.5 text-[#2E7D5B]" />
              <span>{ui.relock}</span>
            </button>
          ) : (
            <div className="inline-flex items-center gap-1 text-[11px] text-[#B25749] shrink-0 mt-0.5 whitespace-nowrap">
              <Lock className="w-3.5 h-3.5" />
              <span>{ui.lockedBadge}</span>
            </div>
          )}
        </div>

        {/* Three-Year Interactive Selector */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-[11px] text-[#6A655D]">
            <span className="font-medium text-[#1E1D1B]">{t.master.timelineTitle}</span>
            <span className="font-mono tabular-nums">
              {forecast.year} · {forecast.ganZhi}年
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {chart.forecasts.map((item) => {
              const isSelected = item.year === activeYear;
              return (
                <button
                  key={item.year}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => setActiveYear(item.year)}
                  className={`py-1.5 px-2 rounded-lg text-xs font-mono tabular-nums transition-colors border ${
                    isSelected && unlocked
                      ? 'bg-[#B25749] text-[#FCFBF8] border-[#B25749]'
                      : isSelected
                        ? 'bg-[#EDE8DF] text-[#4A463F] border-[#DFD9CE]'
                        : 'bg-[#F6F3EC]/70 text-[#7C756A] border-transparent hover:border-[#DFD9CE]'
                  } ${!unlocked ? 'cursor-default' : ''}`}
                >
                  {item.year}
                </button>
              );
            })}
          </div>
        </div>

        {/* Chapters Body: Blurred when Locked, Crisp & Full when Unlocked */}
        <div className="relative min-h-[340px]">
          <div
            className={`space-y-4 transition-all duration-300 ${
              unlocked ? '' : 'blur-[5.5px] select-none pointer-events-none opacity-55'
            }`}
            aria-hidden={!unlocked}
          >
            <div className="space-y-1 pb-3 border-b border-[#EDE8DF]">
              <h3 className="text-sm font-serif font-semibold text-[#1E1D1B]">
                {t.master.chapters.fortune}
              </h3>
              <p className="text-xs text-[#3F3C36] leading-[1.85]">{forecast.fortuneText}</p>
            </div>

            <div className="space-y-1.5 pb-3 border-b border-[#EDE8DF]">
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <h3 className="text-sm font-serif font-semibold text-[#1E1D1B]">
                  {t.master.chapters.career}
                </h3>
                <div className="flex items-center gap-1">
                  {forecast.mutagens.map((m) => (
                    <span
                      key={m.type}
                      className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] text-[#FCFBF8] ${
                        SIHUA_DOT_COLORS[m.type] || 'bg-[#6A655D]'
                      }`}
                    >
                      <span>{m.type}</span>
                      <span className="opacity-90">{m.star}</span>
                    </span>
                  ))}
                </div>
              </div>
              <p className="text-xs text-[#3F3C36] leading-[1.85]">{forecast.careerText}</p>
            </div>

            <div className="space-y-1 pb-3 border-b border-[#EDE8DF]">
              <h3 className="text-sm font-serif font-semibold text-[#1E1D1B]">
                {t.master.chapters.love}
              </h3>
              <p className="text-xs text-[#3F3C36] leading-[1.85]">{forecast.loveText}</p>
            </div>

            <div className="space-y-1">
              <h3 className="text-sm font-serif font-semibold text-[#1E1D1B]">
                {t.master.chapters.advice}
              </h3>
              <p className="text-xs text-[#3F3C36] leading-[1.85]">{forecast.adviceText}</p>
            </div>
          </div>

          {/* Frosted Paywall Overlay when Locked */}
          {!unlocked && (
            <div className="absolute inset-0 bg-gradient-to-b from-[#FCFBF8]/65 via-[#F6F3EC]/88 to-[#F6F3EC]/96 backdrop-blur-[2px] rounded-xl flex flex-col items-center justify-center p-4 sm:p-5 text-center">
              <div className="w-full max-w-xs space-y-4">
                <div className="mx-auto w-12 h-12 rounded-2xl bg-[#B25749] text-[#FCFBF8] flex items-center justify-center shadow-sm">
                  <Lock className="w-5 h-5" />
                </div>

                <div className="space-y-1.5">
                  <h3 className="font-serif text-base sm:text-lg font-semibold text-[#1E1D1B]">
                    {ui.lockTitle}
                  </h3>
                  <p className="text-xs text-[#5C564E] leading-relaxed">{ui.lockDesc}</p>
                </div>

                <ul className="text-left space-y-1.5 bg-[#FCFBF8]/90 border border-[#E5DFD5] rounded-xl p-3 text-[11px] text-[#4A463F]">
                  {ui.highlights.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <Check className="w-3.5 h-3.5 text-[#B25749] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                <div className="space-y-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      onOpenBooking
                        ? onOpenBooking('master_report')
                        : onOpenConcierge(ui.conciergePrompt)
                    }
                    className="w-full h-11 px-4 rounded-xl bg-[#B25749] text-[#FCFBF8] text-xs sm:text-sm font-medium hover:bg-[#9D4A3D] transition-colors inline-flex items-center justify-center gap-2 shadow-xs whitespace-nowrap"
                  >
                    <MessageCircle className="w-4 h-4 shrink-0" />
                    <span>{ui.primaryCta}</span>
                  </button>

                  {!showCodeBox ? (
                    <div className="flex items-center justify-center gap-4 text-[11px] text-[#7A6A55] pt-0.5">
                      <button
                        type="button"
                        onClick={() => setShowCodeBox(true)}
                        className="inline-flex items-center gap-1 hover:text-[#1E1D1B] underline underline-offset-4 transition-colors"
                      >
                        <KeyRound className="w-3 h-3" />
                        <span>{ui.codeToggle}</span>
                      </button>
                      {onOpenBooking && (
                        <button
                          type="button"
                          onClick={() => onOpenConcierge(ui.conciergePrompt)}
                          className="hover:text-[#1E1D1B] underline underline-offset-4 transition-colors"
                        >
                          {lang === 'ja-JP' ? '直接QR相談' : lang === 'zh-TW' ? '直接掃碼私訊' : '直接扫码私聊'}
                        </button>
                      )}
                    </div>
                  ) : (
                    <form onSubmit={handleCodeSubmit} className="space-y-1.5 pt-1">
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
                      {codeError && (
                        <div className="text-[11px] text-[#B25749] text-left">{codeError}</div>
                      )}
                    </form>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Actions when Unlocked */}
      {unlocked && (
        <div className="pt-4 mt-4 border-t border-[#EDE8DF] grid grid-cols-2 gap-2.5 no-print">
          <button
            type="button"
            onClick={() => window.print()}
            className="h-10 px-3 rounded-xl border border-[#CFC7BA] bg-[#FCFBF8] text-xs font-medium text-[#1E1D1B] hover:bg-[#F6F3EC] transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5 text-[#6A655D]" />
            <span>{t.master.savePdf}</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenConcierge(ui.conciergePrompt)}
            className="h-10 px-3 rounded-xl bg-[#1E1D1B] text-[#FCFBF8] text-xs font-medium hover:bg-[#32302C] transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <MessageCircle className="w-3.5 h-3.5 text-[#D6B884]" />
            <span>{t.master.askMaster}</span>
          </button>
        </div>
      )}
    </aside>
  );
}
