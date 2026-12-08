import React, { useMemo, useState } from 'react';
import { Copy, Check, RotateCcw, Sparkles } from 'lucide-react';
import type { Lang } from '../lib/i18n';
import {
  drawDailyStick,
  getPreviousStreak,
  getStickById,
  getTodayAlmanac,
  loadDailyRecord,
  type DailyDrawRecord,
} from '../lib/fortuneSticks';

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
    streakPrefix: string;
    streakSuffix: string;
    drawBtn: string;
    shakingBtn: string;
    drawHint: string;
    redrawBtn: string;
    copyShare: string;
    copied: string;
    askDeep: string;
    overall: string;
    career: string;
    love: string;
    luckyColor: string;
    luckyDir: string;
    todayAction: string;
  }
> = {
  'zh-TW': {
    eyebrow: 'DAILY OMIKUJI · 每日觀象靈籤',
    title: '今日干支日籤',
    subtitle: '結合當日干支曆法與宋式竹籤，每日一抽校準當下心境與行動節奏',
    yi: '宜',
    ji: '忌',
    streakPrefix: '已連續觀象簽到',
    streakSuffix: '天',
    drawBtn: '誠心搖籤 · 求今日一籤',
    shakingBtn: '正在搖晃竹籤筒…',
    drawHint: '心中默念今天最在意的一件事，點擊竹筒抽籤',
    redrawBtn: '換抽他事',
    copyShare: '複製分享文案',
    copied: '已複製（可貼至 Threads / IG）',
    askDeep: '結合我的八字深解此籤',
    overall: '總勢',
    career: '事業財運',
    love: '感情人際',
    luckyColor: '開運礦物色',
    luckyDir: '吉方',
    todayAction: '今日小行動',
  },
  'zh-CN': {
    eyebrow: 'DAILY OMIKUJI · 每日观象灵签',
    title: '今日干支日签',
    subtitle: '结合当日干支历法与宋式竹签，每日一抽校准当下心境与行动节奏',
    yi: '宜',
    ji: '忌',
    streakPrefix: '已连续观象签到',
    streakSuffix: '天',
    drawBtn: '诚心摇签 · 求今日一签',
    shakingBtn: '正在摇晃竹签筒…',
    drawHint: '心中默念今天最在意的一件事，点击竹筒抽签',
    redrawBtn: '换抽他事',
    copyShare: '复制分享文案',
    copied: '已复制（可贴至小红书 / 朋友圈）',
    askDeep: '结合我的八字深解此签',
    overall: '总势',
    career: '事业财运',
    love: '感情人际',
    luckyColor: '开运矿物色',
    luckyDir: '吉方',
    todayAction: '今日小行动',
  },
  'ja-JP': {
    eyebrow: 'DAILY OMIKUJI · 毎日の観象霊籤',
    title: '今日の干支おみくじ',
    subtitle: '今日の干支暦と竹筒みくじを掛け合わせ、一日の心地よいリズムを整えます',
    yi: '吉事',
    ji: '控えめ',
    streakPrefix: '連続チェックイン',
    streakSuffix: '日目',
    drawBtn: '竹筒を振って今日の籤を引く',
    shakingBtn: '竹筒を振っています…',
    drawHint: '今日気になることを思い浮かべて、竹筒をタップしてください',
    redrawBtn: '別の件でもう一度',
    copyShare: 'SNS用テキストをコピー',
    copied: 'コピーしました（X / Threads対応）',
    askDeep: '自分の命盤と重ねて詳しく聞く',
    overall: '総合運',
    career: '仕事・財運',
    love: '恋愛・対人',
    luckyColor: '開運カラー',
    luckyDir: '吉方位',
    todayAction: '今日の小さな開運行動',
  },
};

function BambooTubeGraphic({ shaking }: { shaking: boolean }) {
  return (
    <div className={`relative w-24 h-28 mx-auto select-none ${shaking ? 'animate-bamboo-shake' : ''}`}>
      <svg viewBox="0 0 96 112" className="w-full h-full" aria-hidden="true">
        {/* Bamboo sticks protruding */}
        <g stroke="#8B7960" strokeWidth="1.2">
          <rect x="33" y="10" width="5" height="44" rx="2" fill="#E8DFCE" transform="rotate(-10 35 40)" />
          <rect x="42" y="6" width="5" height="48" rx="2" fill="#F2EAD9" transform="rotate(-3 44 40)" />
          <rect x="51" y="9" width="5" height="46" rx="2" fill="#E4D9C4" transform="rotate(6 53 40)" />
          <rect x="58" y="14" width="5" height="40" rx="2" fill="#EFE7D6" transform="rotate(13 60 40)" />
        </g>
        {/* Red tip on lucky center stick */}
        <rect x="42" y="6" width="5" height="8" rx="1.5" fill="#B25749" transform="rotate(-3 44 40)" />
        {/* Tube body */}
        <path
          d="M24 44 C24 40, 72 40, 72 44 L69 98 C69 104, 27 104, 27 98 Z"
          fill="#DFD4C0"
          stroke="#9E8B70"
          strokeWidth="1.5"
        />
        {/* Rim */}
        <ellipse cx="48" cy="44" rx="24" ry="5" fill="#C9B99F" stroke="#9E8B70" strokeWidth="1.3" />
        {/* Cinnabar seal label on tube */}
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
          觀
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
          象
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

  const l = LABELS[lang];
  const streakCount = record ? record.streak : getPreviousStreak(almanac.dateKey);
  const activeStick = record ? getStickById(record.stickId) : null;
  const activeCopy = activeStick ? activeStick.copy[lang] : null;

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
        ? `【時猫観象｜今日の干支おみくじ】\n${almanac.solarLabel}（${almanac.dayGanZhi}日）\n${activeStick.code}・${activeCopy.rankLabel}《${activeCopy.title}》\n「${activeCopy.poem.join(' / ')}」\n開運カラー：${activeCopy.luckyColorName}｜吉方位：${activeCopy.luckyDirection}\n#時猫観象 #四柱推命 #紫微斗数 #今日のおみくじ`
        : `【時猫觀象｜今日干支靈籤】\n${almanac.solarLabel}（${almanac.dayGanZhi}日）\n${activeStick.code} · ${activeCopy.rankLabel}《${activeCopy.title}》\n「${activeCopy.poem.join('，')}」\n開運色：${activeCopy.luckyColorName}｜吉方：${activeCopy.luckyDirection}\n今日小行動：${activeCopy.actionTip}\n#時猫觀象 #每日運勢 #八字 #紫微斗數`;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Clipboard may be blocked in restricted iframes
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <section className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 sm:p-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Left 5 Cols: Real Daily Almanac + Check-in Streak */}
        <div className="lg:col-span-5 space-y-4 lg:border-r lg:border-[#EDE8DF] lg:pr-6">
          <div className="space-y-1">
            <div className="text-[11px] font-display tracking-[0.2em] text-[#9A9389]">
              {l.eyebrow}
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-xl font-serif font-semibold text-[#1E1D1B]">{l.title}</h2>
              {streakCount > 0 && (
                <span className="text-xs font-mono tabular-nums text-[#B25749] whitespace-nowrap">
                  {l.streakPrefix} {streakCount} {l.streakSuffix}
                </span>
              )}
            </div>
            <p className="text-xs text-[#6A655D] leading-relaxed">{l.subtitle}</p>
          </div>

          {/* Real Lunar-Javascript Almanac Strip */}
          <div className="rounded-xl bg-[#F6F3EC] border border-[#E5DFD5] p-4 space-y-2.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#E5DFD5] pb-2">
              <span className="text-sm font-serif font-semibold text-[#1E1D1B]">
                {almanac.solarLabel}
              </span>
              <span className="text-xs text-[#6A655D]">
                {almanac.lunarLabel}
                {almanac.jieQi ? ` · ${almanac.jieQi}` : ''}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-[#4A463F]">
              <span>{almanac.ganZhiLine}</span>
              <span className="text-[#9A9389]">{almanac.dayNaYin}</span>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1 text-xs">
              <div className="space-y-0.5">
                <span className="font-serif font-semibold text-[#6B8874] mr-1.5">{l.yi}</span>
                <span className="text-[#3F3C36]">{almanac.yi.join(' · ') || '靜心修身'}</span>
              </div>
              <div className="space-y-0.5">
                <span className="font-serif font-semibold text-[#B25749] mr-1.5">{l.ji}</span>
                <span className="text-[#6A655D]">{almanac.ji.join(' · ') || '急躁動氣'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right 7 Cols: Interactive Bamboo Stick Draw OR Revealed Fortune Slip */}
        <div className="lg:col-span-7">
          {!activeStick || !activeCopy ? (
            <div className="flex flex-col sm:flex-row items-center gap-6 py-2">
              <button
                type="button"
                onClick={() => triggerDraw(false)}
                disabled={shaking}
                className="shrink-0 focus-visible:outline-none group"
                aria-label={l.drawBtn}
              >
                <BambooTubeGraphic shaking={shaking} />
              </button>

              <div className="flex-1 text-center sm:text-left space-y-3">
                <p className="text-sm text-[#4A463F] leading-relaxed">{l.drawHint}</p>
                <button
                  type="button"
                  onClick={() => triggerDraw(false)}
                  disabled={shaking}
                  className="w-full sm:w-auto h-11 px-6 rounded-xl bg-[#B25749] text-[#FCFBF8] text-sm font-medium hover:bg-[#9C493C] disabled:opacity-70 transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{shaking ? l.shakingBtn : l.drawBtn}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Top Slip Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EDE8DF] pb-3">
                <div className="flex items-center gap-3">
                  <span className="px-2.5 py-1 rounded border border-[#B25749] text-[#B25749] font-serif text-xs font-semibold tracking-widest">
                    {activeCopy.rankLabel}
                  </span>
                  <div>
                    <div className="text-[11px] font-mono text-[#9A9389]">{activeStick.code}</div>
                    <h3 className="text-base sm:text-lg font-serif font-semibold text-[#1E1D1B]">
                      {activeCopy.title}
                    </h3>
                  </div>
                </div>

                {/* Lucky Mineral Color + Direction */}
                <div className="flex items-center gap-4 text-xs text-[#4A463F]">
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="w-2.5 h-2.5 rounded-full inline-block border border-[#1E1D1B]/10"
                      style={{ backgroundColor: activeStick.luckyColorHex }}
                    />
                    <span className="text-[#9A9389]">{l.luckyColor}</span>
                    <span className="font-medium text-[#1E1D1B]">{activeCopy.luckyColorName}</span>
                  </span>
                  <span>
                    <span className="text-[#9A9389] mr-1">{l.luckyDir}</span>
                    <span className="font-medium text-[#1E1D1B]">{activeCopy.luckyDirection}</span>
                  </span>
                </div>
              </div>

              {/* 4-Line Poetic Verse */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 py-2.5 px-3.5 rounded-xl bg-[#F6F3EC] border border-[#E8E2D8] text-center font-serif text-sm text-[#1E1D1B]">
                {activeCopy.poem.map((line, i) => (
                  <div key={i} className="leading-relaxed">
                    {line}
                  </div>
                ))}
              </div>

              {/* 3-Axis Readings */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs leading-relaxed">
                <div className="space-y-1">
                  <div className="font-serif font-semibold text-[#1E1D1B]">{l.overall}</div>
                  <p className="text-[#4A463F]">{activeCopy.overall}</p>
                </div>
                <div className="space-y-1">
                  <div className="font-serif font-semibold text-[#1E1D1B]">{l.career}</div>
                  <p className="text-[#4A463F]">{activeCopy.career}</p>
                </div>
                <div className="space-y-1">
                  <div className="font-serif font-semibold text-[#1E1D1B]">{l.love}</div>
                  <p className="text-[#4A463F]">{activeCopy.love}</p>
                </div>
              </div>

              {/* Action Tip + Share / Redraw Controls */}
              <div className="pt-3 border-t border-[#EDE8DF] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs text-[#6A655D]">
                  <span className="font-medium text-[#B25749] mr-1.5">{l.todayAction}：</span>
                  <span>{activeCopy.actionTip}</span>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleCopyShare}
                    className="h-9 px-3.5 rounded-lg bg-[#1E1D1B] text-[#FCFBF8] text-xs font-medium hover:bg-[#33312D] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? l.copied : l.copyShare}</span>
                  </button>

                  {onAskAi && (
                    <button
                      type="button"
                      onClick={() =>
                        onAskAi(
                          `${l.askDeep}：${activeStick.code} ${activeCopy.rankLabel}《${activeCopy.title}》`
                        )
                      }
                      className="h-9 px-3 rounded-lg border border-[#CFC7BA] bg-[#FCFBF8] hover:bg-[#F6F3EC] text-xs text-[#1E1D1B] transition-colors whitespace-nowrap"
                    >
                      {l.askDeep}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => triggerDraw(true)}
                    disabled={shaking}
                    className="h-9 px-2.5 rounded-lg text-xs text-[#6A655D] hover:text-[#1E1D1B] inline-flex items-center gap-1 transition-colors whitespace-nowrap"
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
  );
}
