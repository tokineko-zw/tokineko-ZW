import { PillarOrbit, constellationTitle, type OrbitPillar } from './PillarOrbit';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Volume2, VolumeX, RotateCcw, X, ArrowRight } from 'lucide-react';
import type { Lang } from '../lib/i18n';
import type { RarePatternItem, RarityTier } from '../lib/rarePatterns';
import { SPIRIT_MAP, type SpiritProfile } from '../lib/spiritPersonas';
import { SpiritCardArtwork } from './SpiritCardArtwork';

type RevealPhase = 'charge' | 'flash' | 'reveal';

interface RarePatternSsrRevealProps {
  open: boolean;
  pillars: OrbitPillar[];
  unlocked?: boolean;
  patterns: RarePatternItem[];
  overallPercentileTop: number;
  oneInN: number;
  lang: Lang;
  isPreview?: boolean;
  onClose: () => void;
  onViewDetails?: () => void;
}

const BRANCH_RING = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];

// Deterministic ember seeds so particle positions never jitter on re-render
const EMBERS = [
  { left: '14%', bottom: '12%', size: 3, delay: '0s', dur: '3.4s' },
  { left: '24%', bottom: '8%', size: 4, delay: '0.5s', dur: '4.1s' },
  { left: '34%', bottom: '18%', size: 2.5, delay: '1.1s', dur: '3.2s' },
  { left: '44%', bottom: '6%', size: 3.5, delay: '0.2s', dur: '3.9s' },
  { left: '54%', bottom: '14%', size: 3, delay: '1.6s', dur: '3.5s' },
  { left: '64%', bottom: '10%', size: 4, delay: '0.8s', dur: '4.3s' },
  { left: '74%', bottom: '16%', size: 2.5, delay: '1.3s', dur: '3.3s' },
  { left: '84%', bottom: '9%', size: 3.5, delay: '0.4s', dur: '3.8s' },
  { left: '20%', bottom: '28%', size: 2.5, delay: '2.1s', dur: '3.7s' },
  { left: '78%', bottom: '26%', size: 3, delay: '1.9s', dur: '4.0s' },
  { left: '48%', bottom: '22%', size: 3, delay: '2.4s', dur: '3.6s' },
  { left: '60%', bottom: '25%', size: 2.5, delay: '0.9s', dur: '3.4s' },
];

export function resolvePatternSpirit(pattern: RarePatternItem): SpiritProfile | null {
  if (pattern.spiritId && SPIRIT_MAP[pattern.spiritId]) {
    return SPIRIT_MAP[pattern.spiritId];
  }
  const id = pattern.id;
  if (id.startsWith('sanqi')) return SPIRIT_MAP.sanqi;
  if (id.startsWith('stack_huagai')) return SPIRIT_MAP.double_huagai;
  if (id.startsWith('stack_tianyi')) return SPIRIT_MAP.double_tianyi;
  if (id.startsWith('stack_taohua') || id === 'sizheng_quan') return SPIRIT_MAP.bianye_taohua;
  if (id.startsWith('stack_yima') || id === 'sisheng_quan') return SPIRIT_MAP.luma_jiaochi;
  if (id.startsWith('stack_taiji')) return SPIRIT_MAP.taiji;
  if (id.startsWith('stack_jiangxing')) return SPIRIT_MAP.jiangxing;
  if (id.startsWith('stack_wenchang')) return SPIRIT_MAP.wenchang;
  if (id.startsWith('stack_lushen') || id === 'rilu_guishi') return SPIRIT_MAP.rilu_guishi;
  if (id.startsWith('stack_fuxing')) return SPIRIT_MAP.fuxing;
  if (id === 'tianyue_erde') return SPIRIT_MAP.yuede_tiande;
  if (id === 'tianshe_day') return SPIRIT_MAP.tianshe;
  if (id === 'gonglu_pattern') return SPIRIT_MAP.gonglu;
  if (id === 'double_kuigang' || id === 'kuigang_day') return SPIRIT_MAP.kuigang;
  if (id === 'siku_juquan') return SPIRIT_MAP.jialu || SPIRIT_MAP.gonglu;
  if (id === 'tianyuan_yiqi' || id === 'diyuan_yiqi') return SPIRIT_MAP.zhuanwang_wuge || SPIRIT_MAP.sanqi;
  if (id === 'ziwei_zifu' || id === 'ziwei_emperor') return SPIRIT_MAP.dizuo;
  if (id === 'luma_jiaochi') return SPIRIT_MAP.luma_jiaochi;
  return null;
}

/**
 * Gentle Song-dynasty pentatonic guzheng & bronze chime synthesis via Web Audio API.
 * Auto-safe if audio is blocked by browser autoplay policy.
 */
function playPentatonicChime(stage: 'charge' | 'reveal', isLegendary: boolean) {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.14, now);
    master.connect(ctx.destination);

    if (stage === 'charge') {
      // Ascending Chinese Gong-scale pentatonic pluck (D5, E5, F#5, A5, B5)
      const notes = [587.33, 659.25, 739.99, 880.0, 987.77];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.16);
        gain.gain.setValueAtTime(0.001, now + idx * 0.16);
        gain.gain.exponentialRampToValueAtTime(0.32, now + idx * 0.16 + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.16 + 0.65);
        osc.connect(gain);
        gain.connect(master);
        osc.start(now + idx * 0.16);
        osc.stop(now + idx * 0.16 + 0.7);
      });
      setTimeout(() => {
        void ctx.close();
      }, 1800);
    } else {
      // Resonant bronze temple bell + shimmering pentatonic harmonic chord
      const chord = isLegendary
        ? [293.66, 440.0, 587.33, 739.99, 880.0, 1174.66]
        : [293.66, 440.0, 587.33, 739.99, 880.0];
      chord.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = idx === 0 ? 'sine' : 'triangle';
        const t0 = now + idx * 0.04;
        osc.frequency.setValueAtTime(freq, t0);
        gain.gain.setValueAtTime(0.001, t0);
        gain.gain.exponentialRampToValueAtTime(idx === 0 ? 0.55 : 0.24, t0 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0008, t0 + 1.9);
        osc.connect(gain);
        gain.connect(master);
        osc.start(t0);
        osc.stop(t0 + 1.95);
      });
      setTimeout(() => {
        void ctx.close();
      }, 2400);
    }
  } catch {
    // Ignore audio errors cleanly
  }
}

function getGradeBadge(tier: RarityTier, lang: Lang): {
  grade: string;
  label: string;
  accent: string;
  glow: string;
} {
  if (tier === 'legendary') {
    return {
      grade: 'SSR',
      label: lang === 'ja-JP' ? '稀世の孤本' : lang === 'zh-CN' ? '稀世孤本' : '稀世孤本',
      accent: '#E2C997',
      glow: 'rgba(226, 201, 151, 0.24)',
    };
  }
  return {
    grade: 'SR',
    label: lang === 'ja-JP' ? '万象珍蔵' : lang === 'zh-CN' ? '万象珍藏' : '萬象珍藏',
    accent: '#C9BDF1',
    glow: 'rgba(184, 159, 242, 0.3)',
  };
}

export function RarePatternSsrReveal({
  open,
  pillars,
  patterns,
  overallPercentileTop,
  oneInN,
  lang,
  isPreview = false,
  unlocked = false,
  onClose,
  onViewDetails,
}: RarePatternSsrRevealProps) {
  const [phase, setPhase] = useState<RevealPhase>('charge');
  const [activeIndex, setActiveIndex] = useState(0);
  const [muted, setMuted] = useState(true);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const silent = useRef(true);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [replaySeed, setReplaySeed] = useState(0);
  const timersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const activePattern = patterns[activeIndex] || patterns[0];
  const spirit = useMemo(
    () => (activePattern ? resolvePatternSpirit(activePattern) : null),
    [activePattern]
  );

  const startSequence = useCallback(() => {
    clearTimers();
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setPhase('reveal');
      return;
    }

    setPhase('charge');
    if (!silent.current) {
      playPentatonicChime('charge', activePattern?.tier === 'legendary');
    }
    const t1 = window.setTimeout(() => {
      setPhase('flash');
      if (!silent.current) {
        playPentatonicChime('reveal', activePattern?.tier === 'legendary');
      }
    }, 1320);
    const t2 = window.setTimeout(() => {
      setPhase('reveal');
    }, 1720);
    timersRef.current = [t1, t2];
  }, [clearTimers, activePattern?.tier]);

  useEffect(() => {
    if (!open || patterns.length === 0) {
      clearTimers();
      return;
    }
    if (dialogRef.current) dialogRef.current.scrollTop = 0;
    setTilt({ rx: 0, ry: 0 });
    startSequence();
    return clearTimers;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, replaySeed]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!open || !dialog) return;
    dialog.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { dialog.close(); document.body.style.overflow = previous; };
  }, [open]);

  if (!open || !activePattern) return null;

  const gradeMeta = getGradeBadge(activePattern.tier, lang);
  const spiritCopy = spirit?.copy[lang];
  const displayPct = isPreview ? activePattern.occurrencePct : overallPercentileTop;
  const displayOneInN = isPreview ? activePattern.oneInN : oneInN;

  const ui =
    lang === 'ja-JP'
      ? {
          kicker: isPreview ? '稀世古格・SSR降瑞プレビュー' : '時猫観象・命格の星札',
          chargingTitle: '星軌合契 · 稀世古格が降臨します…',
          chargingSub: `希少度の目安 ${displayPct}%`,
          tapSkip: 'タップで今すぐ開く',
          topStat: `希少度の目安 ${activePattern.occurrencePct}%`,
          ratioStat: `約 1 / ${activePattern.oneInN.toLocaleString()}`,
          overallStat: `総合希少度の目安 ${displayPct}%（1/${displayOneInN.toLocaleString()}）`,
          collectBtn: isPreview ? 'プレビューを閉じる' : '判定の根拠を見る',
          replayBtn: '演出をもう一度',
          closeLabel: '閉じる',
          muteLabel: muted ? '効果音をオン' : '効果音をミュート',
        }
      : lang === 'zh-CN'
        ? {
            kicker: isPreview ? '稀世古格 · SSR 降瑞演示' : '时猫观象 · 命格星笺',
            chargingTitle: '星轨相合，命格将现',
            chargingSub: `综合稀有度估值 ${displayPct}%`,
            tapSkip: '点击任意处立即揭晓',
            topStat: `单项稀有度估值 ${activePattern.occurrencePct}%`,
            ratioStat: `约 1 / ${activePattern.oneInN.toLocaleString()}`,
            overallStat: `综合估值 ${displayPct}% · 约 1 / ${displayOneInN.toLocaleString()}`,
            collectBtn: isPreview ? '结束演示返回命盘' : '查看判断依据',
            replayBtn: '重播星卡',
            closeLabel: '关闭',
            muteLabel: muted ? '开启音效' : '静音',
          }
        : {
            kicker: isPreview ? '稀世古格 · SSR 降瑞演示' : '時貓觀象 · 命格星箋',
            chargingTitle: '星軌相合，命格將現',
            chargingSub: `綜合稀有度估值 ${displayPct}%`,
            tapSkip: '點擊任意處立即揭曉',
            topStat: `單項稀有度估值 ${activePattern.occurrencePct}%`,
            ratioStat: `約 1 / ${activePattern.oneInN.toLocaleString()}`,
            overallStat: `綜合估值 ${displayPct}% · 約 1 / ${displayOneInN.toLocaleString()}`,
            collectBtn: isPreview ? '結束演示返回命盤' : '查看判斷依據',
            replayBtn: '重播星卡',
            closeLabel: '關閉',
            muteLabel: muted ? '開啟音效' : '靜音',
          };

  const handleSkipToReveal = () => {
    if (phase !== 'reveal') {
      clearTimers();
      setPhase('reveal');
      if (!silent.current) {
        playPentatonicChime('reveal', activePattern.tier === 'legendary');
      }
    }
  };

  const handleCardPointerMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -y * 10, ry: x * 12 });
  };

  return (
    <dialog ref={dialogRef} onCancel={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={activePattern.name}
      className="star-reveal fixed inset-0 m-0 h-dvh w-full max-w-none max-h-none border-0 z-[90] open:flex items-start justify-center p-4 sm:p-6 overflow-y-auto overscroll-contain select-none"
      onClick={phase !== 'reveal' ? handleSkipToReveal : undefined}
    >
      {/* Starlight */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        {EMBERS.map((em, i) => (
          <span
            key={i}
            className="absolute rounded-full animate-ssr-ember"
            style={{
              left: em.left,
              bottom: em.bottom,
              width: `${em.size}px`,
              height: `${em.size}px`,
              background: i % 3 === 0 ? gradeMeta.accent : i % 3 === 1 ? '#BDB1EC' : '#EEEAFB',
              boxShadow: '0 0 8px rgba(201, 179, 255, 0.5)',
              animationDelay: em.delay,
              animationDuration: em.dur,
            }}
          />
        ))}
      </div>

      {/* Top Floating Audio & Close Controls */}
      <div
        className="fixed top-4 right-4 sm:top-6 sm:right-6 z-20 flex items-center gap-2"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => { silent.current=!muted; setMuted(!muted); }}
          aria-label={ui.muteLabel}
          title={ui.muteLabel}
          className="w-11 h-11 rounded-full border border-[#D4C8EB]/25 bg-velvet/80 text-[#DDD4F6] hover:border-[#D4C8EB]/65 hover:text-[#FFF8EB] transition-colors inline-flex items-center justify-center cursor-pointer"
        >
          {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
        <button
          type="button"
          onClick={onClose}
          aria-label={ui.closeLabel}
          title={ui.closeLabel}
          className="w-11 h-11 rounded-full border border-[#D4C8EB]/25 bg-velvet/80 text-[#DDD4F6] hover:border-[#D4C8EB]/65 hover:text-[#FFF8EB] transition-colors inline-flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* =================================================================== */}
      {/* STAGE 1 & 2: CELESTIAL ASTROLABE CONVERGENCE + GOLDEN BURST         */}
      {/* =================================================================== */}
      {phase !== 'reveal' && (
        <div className="relative my-auto flex flex-col items-center justify-center text-center max-w-md w-full pt-14 pb-5">
          {/* Concentric Song Armillary Astrolabe */}
          <div className="relative w-72 h-72 sm:w-80 sm:h-80 flex items-center justify-center">
            {/* Outer 12-Branch Ring */}
            <svg
              viewBox="0 0 280 280"
              className="absolute inset-0 w-full h-full animate-ssr-ring-cw"
              aria-hidden="true"
            >
              <circle
                cx="140"
                cy="140"
                r="130"
                fill="none"
                stroke={gradeMeta.accent}
                strokeOpacity="0.45"
                strokeWidth="1"
              />
              <circle
                cx="140"
                cy="140"
                r="112"
                fill="none"
                stroke={gradeMeta.accent}
                strokeOpacity="0.28"
                strokeWidth="0.75"
                strokeDasharray="3 5"
              />
              {BRANCH_RING.map((b, idx) => {
                const lit = pillars.some(p => p.zhi === b);
                const rad = ((idx * 30 - 90) * Math.PI) / 180;
                const x = 140 + Math.cos(rad) * 121;
                const y = 140 + Math.sin(rad) * 121;
                return (
                  <g key={b}>
                    {lit && <circle cx={x} cy={y} r="8" fill={gradeMeta.accent} />}
                    <text
                    x={x}
                    y={y + 4}
                    textAnchor="middle"
                    fontSize="10"
                    fontFamily="'Noto Serif SC', serif"
                    fill={lit ? '#180B36' : gradeMeta.accent}
                    fontWeight={lit ? 700 : 400}
                    fillOpacity={lit ? 1 : 0.78}
                  >
                    {b}
                  </text>
                  </g>
                );
              })}
            </svg>

            {/* Inner Counter-Rotating Constellation Ring */}
            <svg
              viewBox="0 0 220 220"
              className="absolute w-52 h-52 sm:w-60 sm:h-60 animate-ssr-ring-ccw"
              aria-hidden="true"
            >
              <circle
                cx="110"
                cy="110"
                r="92"
                fill="none"
                stroke="#B1A1DD"
                strokeOpacity="0.6"
                strokeWidth="1.2"
                strokeDasharray="10 6"
              />
              <polygon
                points="110,22 186,154 34,154"
                fill="none"
                stroke={gradeMeta.accent}
                strokeOpacity="0.35"
                strokeWidth="0.9"
              />
              <polygon
                points="110,198 186,66 34,66"
                fill="none"
                stroke={gradeMeta.accent}
                strokeOpacity="0.35"
                strokeWidth="0.9"
              />
            </svg>

            {/* Center Luminous Vermilion-Gold Seal Core */}
            <div className="relative w-24 h-24 rounded-full flex items-center justify-center animate-ssr-core">
              <div
                className="absolute inset-0 rounded-full blur-xl"
                style={{ background: gradeMeta.glow }}
              />
              <div className="relative w-20 h-20 rounded-2xl border border-[#E2C997]/75 bg-gradient-to-br from-[#51416E] to-[#211046] flex flex-col items-center justify-center shadow-2xl">
                <span className="font-serif text-3xl font-semibold text-[#FFF7E6] leading-none">
                  {spirit?.sealChar ?? activePattern.name[0]}
                </span>
                <span className="font-mono text-[9px] tracking-[0.22em] text-[#F5DCAB] mt-1">
                  {gradeMeta.grade}
                </span>
              </div>
            </div>

            {/* Golden Radial Flash & Shockwave Ring during Stage 2 */}
            {phase === 'flash' && (
              <>
                <div
                  className="pointer-events-none absolute w-80 h-80 rounded-full animate-ssr-burst"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(242,237,255,0.54) 0%, rgba(178,150,245,0.28) 45%, rgba(159,130,224,0) 76%)',
                  }}
                />
                <div className="pointer-events-none absolute w-56 h-56 rounded-full border border-[#DCD0FA]/60 animate-ssr-shockwave" />
              </>
            )}
          </div>

          <div className="mt-6 space-y-2">
            <div className="text-xs tracking-[0.22em] text-[#E2C997] font-medium">
              {ui.kicker}
            </div>
            <h2 className="text-xl sm:text-2xl font-serif font-semibold text-[#FFF8EC] tracking-wide">
              {ui.chargingTitle}
            </h2>
            <p className="text-xs text-[#DDD4F6] tabular-nums">{ui.chargingSub}</p>
            <button type="button" className="min-h-11 text-sm text-[#EAD4AC]">{ui.tapSkip}</button>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* STAGE 3: 3D MUSEUM-GRADE SONG-GONGBI SSR CARD REVEAL                */}
      {/* =================================================================== */}
      {phase === 'reveal' && (
        <div
          className="relative z-10 w-full max-w-4xl mx-auto my-auto pt-14 pb-4 flex flex-col items-center gap-4"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Top Archival SSR Header Banner (Unboxed Editorial Typography + Seal Stamp) */}
          <div className="text-center space-y-2">
            <div className="inline-flex items-center justify-center gap-3">
              <span
                className="animate-seal-stamp inline-flex items-center justify-center px-2.5 py-0.5 rounded border border-[#E2C997]/70 bg-velvet font-mono text-xs font-semibold tracking-[0.18em] text-[#FFF6E5]"
                style={{ color: gradeMeta.accent, borderColor: gradeMeta.accent, boxShadow: `0 0 24px ${gradeMeta.glow}` }}
              >
                {gradeMeta.grade}
              </span>
              <span className="text-xs tracking-[0.18em] text-[#E2C997] font-medium">
                {gradeMeta.label}
              </span>
              <span className="text-[#786D5F]" aria-hidden="true">·</span>
              <span className="text-xs text-[#CEC3E6]">{constellationTitle(patterns.length, lang) || ui.kicker}</span>
            </div>

            <h2 className="text-2xl sm:text-4xl font-serif font-semibold text-[#FAF7F2] tracking-wide">
              {activePattern.name}
            </h2>

            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs font-mono tabular-nums text-[#D4C8EB]">
              <span>{ui.topStat}</span>
              <span className="text-[#786D5F]" aria-hidden="true">·</span>
              <span>{ui.ratioStat}</span>
              <span className="text-[#786D5F]" aria-hidden="true">·</span>
              <span className="font-sans text-[#D4C9BA]">{activePattern.triggerTag}</span>
            </div>
          </div>

          {/* Center Stage: 3D Tiltable Xuan-Paper Song-Gongbi Spirit Card + Archival Details */}
          <div className="w-full grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-8 items-center">
            {/* Left: Framed 3:4 Song-Gongbi Spirit Card with Antique-Gold Foil Shimmer */}
            <div className="md:col-span-5 relative flex items-center justify-center">
              <PillarOrbit key={activePattern.id} pillars={pillars} legendary={gradeMeta.grade === 'SSR'} lang={lang} />
              <div
                key={`${activePattern.id}-${replaySeed}`}
                onMouseMove={handleCardPointerMove}
                onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
                className="relative w-40 sm:w-60 max-w-[68%] animate-ssr-card-in"
              >
                {/* Soft halo */}
                <div
                  className="pointer-events-none absolute -inset-5 rounded-3xl blur-2xl opacity-75"
                  style={{
                    background: `radial-gradient(circle, ${gradeMeta.glow} 0%, rgba(158, 127, 227, 0.12) 55%, transparent 78%)`,
                  }}
                />

                {/* 3D Tilt Container */}
                <div
                  className="relative rounded-2xl p-[3px] bg-gradient-to-br from-[#EBDEF9] via-[#76618F] to-[#C6AC7B] shadow-2xl transition-transform duration-200 ease-out"
                  style={{
                    transform: `perspective(1000px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
                  }}
                >
                  <div className="relative rounded-xl bg-paper overflow-hidden border border-[#D8C5A0]">
                    {/* Single sweep of light */}
                    <div
                      className="pointer-events-none absolute inset-y-0 w-24 z-10 animate-ssr-foil"
                      style={{
                        background:
                          'linear-gradient(90deg, transparent 0%, rgba(245, 243, 255, 0.36) 50%, transparent 100%)',
                      }}
                    />

                    {/* 3:4 Song-Gongbi Spirit Painting */}
                    <div className="aspect-[3/4] w-full bg-paper p-2">
                      {spirit && spiritCopy ? (
                        <SpiritCardArtwork key={spirit.id} spirit={spirit} alt={spiritCopy.name} className="rounded-lg" />
                      ) : (
                        <div aria-hidden="true" className="relative grid h-full place-items-center rounded-lg border border-[#C5BCD6] bg-paper-warm">
                          <svg viewBox="0 0 160 192" className="absolute inset-0 w-full h-full" fill="none" stroke="#837299">
                            <circle cx="80" cy="96" r="73" strokeDasharray="1 6" />
                            <circle cx="80" cy="96" r="62" opacity=".55" />
                            <path d="M15 148Q52 106 81 148T145 140M15 155Q55 118 81 155T145 147" stroke="#679287" />
                          </svg>
                          <span className="relative rounded border-2 border-[#994638] px-1 py-2 font-serif text-xl font-semibold tracking-widest text-[#994638]"
                            style={{writingMode:'vertical-rl'}}>{activePattern.name.split(/[（(]/)[0].slice(0,5)}</span>
                        </div>
                      )}
                    </div>

                    {/* Archival Bottom Caption Strip Inside Card */}
                    <div className="px-2 py-2 border-t border-[#DED9E4] bg-[#F8F7FC] flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-serif text-sm font-semibold text-[#2D263D] truncate">
                          {spiritCopy?.name ?? activePattern.name.split(/[（(]/)[0]}
                        </div>
                        <div className="text-[11px] text-[#5C566C] truncate">
                          {spiritCopy?.shortTrait ?? activePattern.categoryLabel}
                        </div>
                      </div>
                      <div className="shrink-0 w-7 h-7 rounded bg-[#9E3B2E] text-[#FAF8F2] font-serif text-sm font-semibold flex items-center justify-center">
                        {spirit?.sealChar ?? activePattern.name[0]}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Classical Inscription & Rarity Appraisal */}
            <div className="md:col-span-7 space-y-5 text-left bg-velvet-elevated/70 border border-[#D4C8EB]/22 rounded-2xl p-5 sm:p-6">
              <div className="space-y-1.5 border-b border-[#D4C8EB]/16 pb-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-[#E2C997] font-medium">{activePattern.categoryLabel}</span>
                  <span className="font-mono tabular-nums text-[#CEC3E6]">
                    {activePattern.classicalBasis}
                  </span>
                </div>
                <p className="text-base sm:text-lg font-serif text-[#FFF8EB] leading-relaxed">
                  {activePattern.shortHook}
                </p>
              </div>

              {unlocked && <p className="text-xs sm:text-sm text-[#DDD4F6] leading-[1.85]">
                {activePattern.masterReading}
              </p>}

              {/* Quantitative Rarity Callout Strip */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#D4C8EB]/16 text-xs">
                <div className="text-[#E2C997] font-mono tabular-nums">{ui.overallStat}</div>
                <div className="text-[#C5B9DF]">
                  {spiritCopy?.traits.join(' · ') ?? activePattern.triggerTag}
                </div>
              </div>

              {/* Multi-Pattern Switcher (when chart hits multiple rare ancient patterns or in preview) */}
              {patterns.length > 1 && (
                <div className="pt-2 space-y-2">
                  <div className="text-[11px] text-[#C5B9DF]">
                    {lang === 'ja-JP'
                      ? `全 ${patterns.length} 件の希少古格を切替`
                      : lang === 'zh-CN'
                        ? `本盘共点亮 ${patterns.length} 项稀有古格 · 点击切换赏鉴`
                        : `本盤共點亮 ${patterns.length} 項稀有古格 · 點擊切換賞鑑`}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {patterns.map((p, idx) => {
                      const active = idx === activeIndex;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            setActiveIndex(idx);
                            if (dialogRef.current) dialogRef.current.scrollTop = 0;
                            setTilt({ rx: 0, ry: 0 });
                          }}
                          aria-pressed={active} className={`min-h-11 max-w-full px-3 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#E2C997] text-[#1A1614] font-semibold'
                              : 'bg-[#292332] text-[#DDD4F6] hover:bg-[#362E41] border border-[#D4C8EB]/20'
                          }`}
                        >
                          {p.tier === 'legendary' ? 'SSR' : 'SR'} · {p.name} · {p.occurrencePct}%
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Bottom Clean Action Bar */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => {
                onClose();
                if (!isPreview && onViewDetails) onViewDetails();
              }}
              className="h-11 px-6 rounded-xl bg-gold-cta text-velvet text-sm font-medium hover:brightness-110 transition-all inline-flex items-center gap-2 whitespace-nowrap cursor-pointer shadow-lg"
            >
              <span>{ui.collectBtn}</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => setReplaySeed((s) => s + 1)}
              className="h-11 px-4 rounded-xl border border-[#D4C8EB]/35 bg-velvet/80 text-[#EAE0D0] text-xs font-medium hover:border-[#D4C8EB]/75 hover:text-[#FFF8EC] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              <span>{ui.replayBtn}</span>
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
