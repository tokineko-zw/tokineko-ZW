import React, { useMemo, useState } from 'react';
import { Copy, Check, Download, RotateCcw, Sparkles, X } from 'lucide-react';
import type { Lang } from '../lib/i18n';
import {
  drawDailyStick,
  getLocalizedStickCode,
  getPreviousStreak,
  getStickById,
  getTodayAlmanac,
  loadDailyRecord,
  type DailyDrawRecord,
} from '../lib/fortuneSticks';
import { renderDailyStickPoster } from '../lib/dailyStickPoster';

interface DailyFortuneSectionProps {
  lang: Lang;
  onAskAi?: (prompt: string) => void;
}

const LABELS: Record<
  Lang,
  {
    eyebrow: string;
    title: string;
    subtitle: string;
    yi: string;
    ji: string;
    yiFallback: string;
    jiFallback: string;
    streakPrefix: string;
    streakSuffix: string;
    drawBtn: string;
    shakingBtn: string;
    drawHint: string;
    redrawBtn: string;
    copyShare: string;
    copied: string;
    saveCard: string;
    savingCard: string;
    cardModalTitle: string;
    cardModalHint: string;
    downloadAgain: string;
    close: string;
    askDeep: string;
    overall: string;
    career: string;
    love: string;
    luckyColor: string;
    luckyDir: string;
    todayAction: string;
    tubeSealTop: string;
    tubeSealBottom: string;
  }
> = {
  'zh-TW': {
    eyebrow: 'DAILY OMIKUJI · 每日觀象靈籤',
    title: '今日干支日籤',
    subtitle: '結合當日干支曆法與宋式竹籤，每日一抽校準當下心境與行動節奏',
    yi: '宜',
    ji: '忌',
    yiFallback: '靜心修身',
    jiFallback: '急躁動氣',
    streakPrefix: '已連續觀象簽到',
    streakSuffix: '天',
    drawBtn: '誠心搖籤 · 求今日一籤',
    shakingBtn: '正在搖晃竹籤筒…',
    drawHint: '心中默念今天最在意的一件事，點擊竹筒抽籤',
    redrawBtn: '換抽他事',
    copyShare: '複製文案',
    copied: '已複製',
    saveCard: '保存簽卡長圖 (3:4)',
    savingCard: '正在繪製簽卡…',
    cardModalTitle: '今日觀象簽卡（3:4 小紅書／限動比例）',
    cardModalHint: '已為你自動下載 PNG 圖片；手機端也可直接長按下方簽卡存至相簿。',
    downloadAgain: '下載高清 PNG',
    close: '關閉',
    askDeep: '結合我的八字深解此籤',
    overall: '總勢',
    career: '事業財運',
    love: '感情人際',
    luckyColor: '開運礦物色',
    luckyDir: '吉方',
    todayAction: '今日小行動',
    tubeSealTop: '觀',
    tubeSealBottom: '象',
  },
  'zh-CN': {
    eyebrow: 'DAILY OMIKUJI · 每日观象灵签',
    title: '今日干支日签',
    subtitle: '结合当日干支历法与宋式竹签，每日一抽校准当下心境与行动节奏',
    yi: '宜',
    ji: '忌',
    yiFallback: '静心修身',
    jiFallback: '急躁动气',
    streakPrefix: '已连续观象签到',
    streakSuffix: '天',
    drawBtn: '诚心摇签 · 求今日一签',
    shakingBtn: '正在摇晃竹签筒…',
    drawHint: '心中默念今天最在意的一件事，点击竹筒抽签',
    redrawBtn: '换抽他事',
    copyShare: '复制文案',
    copied: '已复制',
    saveCard: '保存签卡长图 (3:4)',
    savingCard: '正在绘制签卡…',
    cardModalTitle: '今日观象签卡（适配小红书 3:4 比例）',
    cardModalHint: '已自动开始下载高清 PNG；手机或微信端也可直接长按下方图片保存至相册。',
    downloadAgain: '重新下载 PNG',
    close: '关闭',
    askDeep: '结合我的八字深解此签',
    overall: '总势',
    career: '事业财运',
    love: '感情人际',
    luckyColor: '开运矿物色',
    luckyDir: '吉方',
    todayAction: '今日小行动',
    tubeSealTop: '观',
    tubeSealBottom: '象',
  },
  'ja-JP': {
    eyebrow: 'DAILY OMIKUJI · 毎日の観象霊籤',
    title: '今日の干支おみくじ',
    subtitle: '今日の干支暦と竹筒みくじを掛け合わせ、一日の心地よいリズムを整えます',
    yi: '吉事',
    ji: '控えめ',
    yiFallback: '静養',
    jiFallback: '無理な決断',
    streakPrefix: '連続チェックイン',
    streakSuffix: '日目',
    drawBtn: '竹筒を振って今日の籤を引く',
    shakingBtn: '竹筒を振っています…',
    drawHint: '今日気になることを思い浮かべて、竹筒をタップしてください',
    redrawBtn: '別の件でもう一度',
    copyShare: 'テキストをコピー',
    copied: 'コピー完了',
    saveCard: '籤カードを画像保存 (3:4)',
    savingCard: 'カードを作成中…',
    cardModalTitle: '今日の観象籤カード（3:4 SNS対応）',
    cardModalHint: 'PNG画像を自動ダウンロードしました。スマホでは下の画像を長押しして保存することもできます。',
    downloadAgain: 'PNGを再ダウンロード',
    close: '閉じる',
    askDeep: '自分の命盤と重ねて詳しく聞く',
    overall: '総合運',
    career: '仕事・財運',
    love: '恋愛・対人',
    luckyColor: '開運カラー',
    luckyDir: '吉方位',
    todayAction: '今日の小さな開運行動',
    tubeSealTop: '観',
    tubeSealBottom: '象',
  },
};

function BambooTubeGraphic({
  shaking,
  sealTop,
  sealBottom,
}: {
  shaking: boolean;
  sealTop: string;
  sealBottom: string;
}) {
  return (
    <div className={`relative w-24 h-28 mx-auto select-none ${shaking ? 'animate-bamboo-shake' : ''}`}>
      <svg viewBox="0 0 96 112" className="w-full h-full" aria-hidden="true">
        <g stroke="#8B7960" strokeWidth="1.2">
          <rect x="33" y="10" width="5" height="44" rx="2" fill="#E8DFCE" transform="rotate(-10 35 40)" />
          <rect x="42" y="6" width="5" height="48" rx="2" fill="#F2EAD9" transform="rotate(-3 44 40)" />
          <rect x="51" y="9" width="5" height="46" rx="2" fill="#E4D9C4" transform="rotate(6 53 40)" />
          <rect x="58" y="14" width="5" height="40" rx="2" fill="#EFE7D6" transform="rotate(13 60 40)" />
        </g>
        <rect x="42" y="6" width="5" height="8" rx="1.5" fill="#B25749" transform="rotate(-3 44 40)" />
        <path
          d="M24 44 C24 40, 72 40, 72 44 L69 98 C69 104, 27 104, 27 98 Z"
          fill="#DFD4C0"
          stroke="#9E8B70"
          strokeWidth="1.5"
        />
        <ellipse cx="48" cy="44" rx="24" ry="5" fill="#C9B99F" stroke="#9E8B70" strokeWidth="1.3" />
        <rect x="38" y="57" width="20" height="31" rx="2" fill="#B25749" />
        <text
          x="48"
          y="71"
          textAnchor="middle"
          fill="#FCFBF8"
          fontSize="9"
          fontFamily="serif"
          fontWeight="600"
        >
          {sealTop}
        </text>
        <text
          x="48"
          y="83"
          textAnchor="middle"
          fill="#FCFBF8"
          fontSize="9"
          fontFamily="serif"
          fontWeight="600"
        >
          {sealBottom}
        </text>
      </svg>
    </div>
  );
}

export function DailyFortuneSection({ lang, onAskAi }: DailyFortuneSectionProps) {
  const almanac = useMemo(() => getTodayAlmanac(lang), [lang]);
  const [record, setRecord] = useState<DailyDrawRecord | null>(() => loadDailyRecord(almanac.dateKey));
  const [shaking, setShaking] = useState(false);
  const [copied, setCopied] = useState(false);
  const [generatingCard, setGeneratingCard] = useState(false);
  const [posterUrl, setPosterUrl] = useState<string | null>(null);

  const l = LABELS[lang];
  const streakCount = record ? record.streak : getPreviousStreak(almanac.dateKey);
  const activeStick = record ? getStickById(record.stickId) : null;
  const activeCopy = activeStick ? activeStick.copy[lang] : null;
  const activeStickCode = activeStick ? getLocalizedStickCode(activeStick, lang) : '';

  const triggerDraw = (isRedraw = false) => {
    if (shaking) return;
    setShaking(true);
    window.setTimeout(() => {
      const next = drawDailyStick(almanac.dateKey, isRedraw && record ? record.stickId : undefined);
      setRecord(next);
      setShaking(false);
    }, 680);
  };

  const handleCopyShare = async () => {
    if (!activeStick || !activeCopy) return;
    const text =
      lang === 'ja-JP'
        ? `【時猫観象｜今日の干支おみくじ】\n${almanac.solarLabel}（${almanac.dayGanZhi}日）\n${activeStickCode}・${activeCopy.rankLabel}《${activeCopy.title}》\n「${activeCopy.poem.join(' / ')}」\n開運カラー：${activeCopy.luckyColorName}｜吉方位：${activeCopy.luckyDirection}\n今日の小さな開運行動：${activeCopy.actionTip}\n#時猫観象 #四柱推命 #紫微斗数 #今日のおみくじ`
        : lang === 'zh-CN'
          ? `【时猫观象｜今日干支灵签】\n${almanac.solarLabel}（${almanac.dayGanZhi}日）\n${activeStickCode} · ${activeCopy.rankLabel}《${activeCopy.title}》\n「${activeCopy.poem.join('，')}」\n开运色：${activeCopy.luckyColorName}｜吉方：${activeCopy.luckyDirection}\n今日小行动：${activeCopy.actionTip}\n#时猫观象 #每日运势 #八字 #紫微斗数`
          : `【時猫觀象｜今日干支靈籤】\n${almanac.solarLabel}（${almanac.dayGanZhi}日）\n${activeStickCode} · ${activeCopy.rankLabel}《${activeCopy.title}》\n「${activeCopy.poem.join('，')}」\n開運色：${activeCopy.luckyColorName}｜吉方：${activeCopy.luckyDirection}\n今日小行動：${activeCopy.actionTip}\n#時猫觀象 #每日運勢 #八字 #紫微斗數`;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Clipboard may be blocked in restricted iframes
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const triggerPngDownload = (dataUrl: string) => {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `tokineko-daily-${almanac.dateKey}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleSaveCardImage = async () => {
    if (!activeStick || generatingCard) return;
    setGeneratingCard(true);
    try {
      const rawHost = typeof window !== 'undefined' ? window.location.hostname : '';
      const host =
        rawHost &&
        !/localhost|127\.0\.0\.1|0\.0\.0\.0|\.run\.app$|\.web\.app$|\.firebaseapp\.com$/i.test(rawHost) &&
        !/^\d{1,3}(?:\.\d{1,3}){3}$/.test(rawHost)
          ? rawHost
          : 'shimaolab.com';
      const dataUrl = await renderDailyStickPoster({
        almanac,
        stick: activeStick,
        lang,
        siteHost: host,
      });
      setPosterUrl(dataUrl);
      triggerPngDownload(dataUrl);
    } catch {
      // Ignore canvas failures gracefully
    } finally {
      setGeneratingCard(false);
    }
  };

  return (
    <>
      <section className="w-full min-w-0 overflow-hidden velvet-card rounded-2xl p-5 sm:p-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start lg:items-center min-w-0">
          {/* Left 5 Cols: Real Daily Almanac + Check-in Streak */}
          <div className="lg:col-span-5 min-w-0 space-y-4 lg:border-r lg:border-[#A78BFA]/22 lg:pr-6">
            <div className="space-y-1 min-w-0">
              <div className="text-[11px] font-display tracking-[0.2em] text-[#F5C96B] font-semibold break-words">
                {l.eyebrow}
              </div>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-xl font-serif font-semibold text-[#FAF7F2]">{l.title}</h2>
                {streakCount > 0 && (
                  <span className="text-xs font-mono tabular-nums text-[#F5C96B] whitespace-nowrap">
                    {l.streakPrefix} {streakCount} {l.streakSuffix}
                  </span>
                )}
              </div>
              <p className="text-xs text-[#CFC5EC] leading-relaxed">{l.subtitle}</p>
            </div>

            {/* Real Lunar-Javascript Almanac Strip */}
            <div className="rounded-xl bg-[#12072B]/70 border border-[#A78BFA]/24 p-4 space-y-2.5 min-w-0">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#A78BFA]/20 pb-2">
                <span className="text-sm font-serif font-semibold text-[#FAF7F2]">
                  {almanac.solarLabel}
                </span>
                <span className="text-xs text-[#CFC5EC]">
                  {almanac.lunarLabel}
                  {almanac.jieQi ? ` · ${almanac.jieQi}` : ''}
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-[#DDD4F6]">
                <span>{almanac.ganZhiLine}</span>
                <span className="text-[#F5C96B]">{almanac.dayNaYin}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 text-xs">
                <div className="space-y-0.5 min-w-0 break-words">
                  <span className="font-serif font-semibold text-[#6EE7B7] mr-1.5">{l.yi}</span>
                  <span className="text-[#FAF7F2]">{almanac.yi.join(' · ') || l.yiFallback}</span>
                </div>
                <div className="space-y-0.5 min-w-0 break-words">
                  <span className="font-serif font-semibold text-[#FCA5A5] mr-1.5">{l.ji}</span>
                  <span className="text-[#CFC5EC]">{almanac.ji.join(' · ') || l.jiFallback}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right 7 Cols: Interactive Bamboo Stick Draw OR Revealed Fortune Slip */}
          <div className="lg:col-span-7 min-w-0">
            {!activeStick || !activeCopy ? (
              <div className="flex flex-col sm:flex-row items-center gap-6 py-2">
                <button
                  type="button"
                  onClick={() => triggerDraw(false)}
                  disabled={shaking}
                  className="shrink-0 focus-visible:outline-none group cursor-pointer"
                  aria-label={l.drawBtn}
                >
                  <BambooTubeGraphic
                    shaking={shaking}
                    sealTop={l.tubeSealTop}
                    sealBottom={l.tubeSealBottom}
                  />
                </button>

                <div className="flex-1 min-w-0 text-center sm:text-left space-y-3">
                  <p className="text-sm text-[#DDD4F6] leading-relaxed">{l.drawHint}</p>
                  <button
                    type="button"
                    onClick={() => triggerDraw(false)}
                    disabled={shaking}
                    className="btn-imperial-gold w-full sm:w-auto h-11 px-6 rounded-xl text-sm disabled:opacity-70 transition-all inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>{shaking ? l.shakingBtn : l.drawBtn}</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="jade-scroll-card rounded-xl p-4 sm:p-5 space-y-4 min-w-0">
                {/* Top Slip Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E3D8C2] pb-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="shrink-0 px-2.5 py-1 rounded border border-[#D9483B] text-[#D9483B] font-serif text-xs font-semibold tracking-widest">
                      {activeCopy.rankLabel}
                    </span>
                    <div className="min-w-0">
                      <div className="text-[11px] font-mono text-[#635682]">{activeStickCode}</div>
                      <h3 className="text-base sm:text-lg font-serif font-semibold text-[#1A0F33] break-words">
                        {activeCopy.title}
                      </h3>
                    </div>
                  </div>

                  {/* Lucky Mineral Color + Direction */}
                  <div className="flex flex-wrap items-center gap-4 text-xs text-[#4A3E66]">
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className="w-2.5 h-2.5 rounded-full inline-block border border-[#1A0F33]/15"
                        style={{ backgroundColor: activeStick.luckyColorHex }}
                      />
                      <span className="text-[#635682]">{l.luckyColor}</span>
                      <span className="font-medium text-[#1A0F33]">{activeCopy.luckyColorName}</span>
                    </span>
                    <span>
                      <span className="text-[#635682] mr-1">{l.luckyDir}</span>
                      <span className="font-medium text-[#1A0F33]">{activeCopy.luckyDirection}</span>
                    </span>
                  </div>
                </div>

                {/* 4-Line Poetic Verse */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 py-2.5 px-3.5 rounded-xl bg-[#F1ECE1] border border-[#DFD4BE] text-center font-serif text-sm text-[#1A0F33]">
                  {activeCopy.poem.map((line, i) => (
                    <div key={i} className="leading-relaxed">
                      {line}
                    </div>
                  ))}
                </div>

                {/* 3-Axis Readings */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs leading-relaxed">
                  <div className="space-y-1 min-w-0">
                    <div className="font-serif font-semibold text-[#1A0F33]">{l.overall}</div>
                    <p className="text-[#4A3E66]">{activeCopy.overall}</p>
                  </div>
                  <div className="space-y-1 min-w-0">
                    <div className="font-serif font-semibold text-[#1A0F33]">{l.career}</div>
                    <p className="text-[#4A3E66]">{activeCopy.career}</p>
                  </div>
                  <div className="space-y-1 min-w-0">
                    <div className="font-serif font-semibold text-[#1A0F33]">{l.love}</div>
                    <p className="text-[#4A3E66]">{activeCopy.love}</p>
                  </div>
                </div>

                {/* Action Tip + Share / Save 3:4 Image / Redraw Controls */}
                <div className="pt-3 border-t border-[#E3D8C2] flex flex-col gap-3">
                  <div className="text-xs text-[#4A3E66]">
                    <span className="font-semibold text-[#D9483B] mr-1.5">{l.todayAction}：</span>
                    <span>{activeCopy.actionTip}</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleSaveCardImage}
                      disabled={generatingCard}
                      className="btn-imperial-gold h-9 px-3.5 rounded-lg text-xs disabled:opacity-70 transition-all inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{generatingCard ? l.savingCard : l.saveCard}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleCopyShare}
                      className="h-9 px-3.5 rounded-lg bg-[#3B1973] text-[#FAF7F2] text-xs font-medium hover:bg-[#4B2391] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copied ? l.copied : l.copyShare}</span>
                    </button>

                    {onAskAi && (
                      <button
                        type="button"
                        onClick={() =>
                          onAskAi(
                            `${l.askDeep}：${activeStickCode} ${activeCopy.rankLabel}《${activeCopy.title}》`
                          )
                        }
                        className="h-9 px-3 rounded-lg border border-[#DFD4BE] bg-white hover:bg-[#F1ECE1] text-xs text-[#1A0F33] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        {l.askDeep}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => triggerDraw(true)}
                      disabled={shaking}
                      className="h-9 px-2.5 rounded-lg text-xs text-[#635682] hover:text-[#3B1973] inline-flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{l.redrawBtn}</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Lightweight 3:4 Share Card Preview Modal (supports desktop download + mobile long-press save) */}
      {posterUrl && (
        <div
          className="fixed inset-0 z-50 bg-[#1E1D1B]/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPosterUrl(null)}
          role="dialog"
          aria-modal="true"
          aria-label={l.cardModalTitle}
        >
          <div
            className="w-full max-w-md bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-4 sm:p-5 space-y-3.5 shadow-xl max-h-[92vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-serif font-semibold text-[#1E1D1B]">
                {l.cardModalTitle}
              </h3>
              <button
                type="button"
                onClick={() => setPosterUrl(null)}
                className="p-1.5 rounded-lg text-[#6A655D] hover:text-[#1E1D1B] hover:bg-[#F6F3EC] transition-colors"
                aria-label={l.close}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto flex justify-center bg-[#F6F3EC] rounded-xl p-2 border border-[#E5DFD5]">
              <img
                src={posterUrl}
                alt={l.cardModalTitle}
                className="w-full max-w-[340px] h-auto rounded-lg shadow-xs"
              />
            </div>

            <p className="text-[11px] text-[#6A655D] leading-relaxed">{l.cardModalHint}</p>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPosterUrl(null)}
                className="h-9 px-3.5 rounded-lg border border-[#CFC7BA] text-xs text-[#4A463F] hover:bg-[#F6F3EC] transition-colors"
              >
                {l.close}
              </button>
              <button
                type="button"
                onClick={() => triggerPngDownload(posterUrl)}
                className="h-9 px-4 rounded-lg bg-[#B25749] text-[#FCFBF8] text-xs font-medium hover:bg-[#9C493C] transition-colors inline-flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{l.downloadAgain}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
