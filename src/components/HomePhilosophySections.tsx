import React from 'react';
import { ArrowRight, Feather, HeartHandshake, MoonStar, ScrollText } from 'lucide-react';
import type { Lang } from '../lib/i18n';
import type { SiteSettings } from '../lib/cmsTypes';
import { CatSealSquare } from './BrandMarks';
import { SPIRIT_PROFILES } from '../lib/spiritPersonas';

interface HomeHeroPhilosophyProps {
  lang: Lang;
  brandName: string;
  settings?: SiteSettings | null;
  onStartReading: () => void;
  onGoCompat: () => void;
}

interface HeroCopy {
  eyebrow: string;
  brandEn: string;
  headlineLine1: string;
  headlineLine2: string;
  lead: string;
  ctaPrimary: string;
  ctaPrimarySub: string;
  ctaSecondary: string;
  ctaSecondarySub: string;
  cardTitle: string;
  cardEn: string;
  cardSeal: string;
  coupletRight: string;
  coupletLeft: string;
  seasonNote: string;
  cadenceLabels: [string, string, string];
  cadenceSteps: [string, string, string];
  motto: string;
  sec1Num: string;
  sec1Eyebrow: string;
  sec1Title: string;
  items: {
    stage: string;
    title: string;
    desc: string;
    note: string;
  }[];
}

const BRANCHES = ['午', '未', '申', '酉', '戌', '亥', '子', '丑', '寅', '卯', '辰', '巳'];

const PHILOSOPHY_COPY: Record<Lang, HeroCopy> = {
  'zh-TW': {
    eyebrow: '時猫觀象 · 子平八字 × 紫微斗數 · 真太陽時校準',
    brandEn: 'TOKINEKO · STAR & TIME ATELIER',
    headlineLine1: '借星辰一盞燈，',
    headlineLine2: '緩步讀懂歲月的章法',
    lead: '光陰從不急著給答案，更像一卷隨四時徐徐展開的素箋。時猫觀象將子平八字與紫微十二宮合參對讀，不以吉凶相驚，只陪你在起落之間，照見順風與留白的所在。',
    ctaPrimary: '落筆起盤',
    ctaPrimarySub: '無須註冊 · 寫下生辰即可展開星圖',
    ctaSecondary: '觀二人合盤',
    ctaSecondarySub: '借星圖看看彼此的相處溫度',
    cardTitle: '時猫星曆 · 觀象劄記',
    cardEn: 'HOROLOGICAL NOTES',
    cardSeal: '觀象',
    coupletRight: '聽風知時序',
    coupletLeft: '落筆見平生',
    seasonNote: '十二地支 · 真太陽時定盤',
    cadenceLabels: ['初', '次', '終'],
    cadenceSteps: ['識己之性', '候十年風', '安今歲心'],
    motto: '歲月有痕，心境無礙',
    sec1Num: '02',
    sec1Eyebrow: '觀象三境',
    sec1Title: '讓古老的星曆，說出溫潤而清楚的話',
    items: [
      {
        stage: '初境',
        title: '八字為骨，紫微為脈',
        desc: '不套千人一面的籠統評語。我們以四柱五行觀其底色與冷暖，再以紫微十二宮、主輔星曜與四化細察眉目，把晦澀術語化作日常裡可觸可感的提醒。',
        note: '個人命盤 · 合參照見',
      },
      {
        stage: '中境',
        title: '靜聽長風，不驚一時',
        desc: '原局如山川地貌，大運是十年行船的河段，流年則是今歲拂面的風雨。把光陰拉長來讀，一時的晴雨與進退便自有去處，不必被單一宮位或一顆星曜困住。',
        note: '原局定勢 · 四時流轉',
      },
      {
        stage: '深境',
        title: '素箋排布，繁簡皆安',
        desc: '依出生地經緯校準真太陽時，將四柱十神、十二宮位與三方四正收束於一紙素箋之上；無須苦背口訣，也能安安靜靜把自己的星圖讀通。',
        note: '真太陽時 · 清晰自見',
      },
    ],
  },
  'zh-CN': {
    eyebrow: '時猫观象 · 子平八字 × 紫微斗数 · 真太阳时校准',
    brandEn: 'TOKINEKO · STAR & TIME ATELIER',
    headlineLine1: '借星辰一盏灯，',
    headlineLine2: '缓步读懂岁月的章法',
    lead: '光阴从不急着给答案，更像一卷随四时徐徐展开的素笺。時猫观象将子平八字与紫微十二宫合参对读，不以吉凶相惊，只陪你在起落之间，照见顺风与留白的所在。',
    ctaPrimary: '落笔起盘',
    ctaPrimarySub: '无需注册 · 写下生辰即可展开星图',
    ctaSecondary: '观二人合盘',
    ctaSecondarySub: '借星图看看彼此的相处温度',
    cardTitle: '時猫星历 · 观象札记',
    cardEn: 'HOROLOGICAL NOTES',
    cardSeal: '观象',
    coupletRight: '听风知时序',
    coupletLeft: '落笔见平生',
    seasonNote: '十二地支 · 真太阳时定盘',
    cadenceLabels: ['初', '次', '终'],
    cadenceSteps: ['识己之性', '候十年风', '安今岁心'],
    motto: '岁月有痕，心境无碍',
    sec1Num: '02',
    sec1Eyebrow: '观象三境',
    sec1Title: '让古老的星历，说出温润而清楚的话',
    items: [
      {
        stage: '初境',
        title: '八字为骨，紫微为脉',
        desc: '不套千人一面的笼统评语。我们以四柱五行观其底色与冷暖，再以紫微十二宫、主辅星曜与四化细察眉目，把晦涩术语化作日常里可触可感的提醒。',
        note: '个人命盘 · 合参照见',
      },
      {
        stage: '中境',
        title: '静听长风，不惊一时',
        desc: '原局如山川地貌，大运是十年行船的河段，流年则是今岁拂面的风雨。把光阴拉长来读，一时的晴雨与进退便自有去处，不必被单一宫位或一颗星曜困住。',
        note: '原局定势 · 四时流转',
      },
      {
        stage: '深境',
        title: '素笺排布，繁简皆安',
        desc: '依出生地经纬校准真太阳时，将四柱十神、十二宫位与三方四正收束于一纸素笺之上；无需苦背口诀，也能安安静静把自己的星图读通。',
        note: '真太阳时 · 清晰自见',
      },
    ],
  },
  'ja-JP': {
    eyebrow: '時猫観象 · 四柱推命 × 紫微斗数 · 真太陽時補正',
    brandEn: 'TOKINEKO · STAR & TIME ATELIER',
    headlineLine1: '星々の灯りを借りて、',
    headlineLine2: '歳月の緩急を静かに読む',
    lead: '歳月は急いで答えを迫るものではなく、季節の移ろいのようにゆっくり紐解く一巻の手紙のようです。四柱推命と紫微斗数を重ね合わせ、追い風の時と休むべき余白を穏やかに映し出します。',
    ctaPrimary: '生辰を記して開く',
    ctaPrimarySub: '登録不要 · 生年月日を入力して命盤を作成',
    ctaSecondary: '二人の相性を観る',
    ctaSecondarySub: 'ふたりの心地よい距離と温度を映す',
    cardTitle: '時猫星暦 · 観象覚書',
    cardEn: 'HOROLOGICAL NOTES',
    cardSeal: '観象',
    coupletRight: '風に時を知り',
    coupletLeft: '筆に己を見る',
    seasonNote: '十二支星盤 · 真太陽時補正',
    cadenceLabels: ['初', '次', '終'],
    cadenceSteps: ['己を知る', '十年を待つ', '今歳に安らぐ'],
    motto: '歳月に跡あり、心に礙りなし',
    sec1Num: '02',
    sec1Eyebrow: '観象の三境',
    sec1Title: '古の星暦を、穏やかで澄んだ言葉へ',
    items: [
      {
        stage: '初境',
        title: '四柱を骨に、紫微を脈に',
        desc: '誰にでも当てはまる一般論ではなく、四柱の五行バランスで気質の地肌を、紫微十二宮と四化で日常の機微を重ね合わせ、手触りのある言葉へほどきます。',
        note: '個人命盤 · 合参の視点',
      },
      {
        stage: '中境',
        title: '長い風を聴き、一時に揺れず',
        desc: '本命は山川の地形、大限は十年を渡る川筋、流年は今年吹く風。時間を大きく眺めることで、目先の浮き沈みにも静かな余白が生まれます。',
        note: '長期構造 · 四季の巡り',
      },
      {
        stage: '深境',
        title: '素紙の余白に、星図を整える',
        desc: '出生地の経度から真太陽時を補正し、四柱・十二宮・三方四正を静謐な一紙へ整えました。専門知識がなくても、ご自身のペースで読み解けます。',
        note: '真太陽時 · 澄んだ設計',
      },
    ],
  },
};

export function HomeHeroPhilosophy({
  lang,
  brandName,
  settings,
  onStartReading,
  onGoCompat,
}: HomeHeroPhilosophyProps) {
  const c = PHILOSOPHY_COPY[lang];
  const canUseCustomHero = lang !== 'ja-JP';
  const headlineLine1 = (canUseCustomHero && settings?.heroLine1?.trim()) || c.headlineLine1;
  const headlineLine2 = (canUseCustomHero && settings?.heroLine2?.trim()) || c.headlineLine2;
  const leadText = (canUseCustomHero && settings?.heroLead?.trim()) || c.lead;

  return (
    <section className="relative pt-2 pb-4 sm:pt-4 sm:pb-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        {/* Left 7 Cols: Original Literary Editorial Typography + Calm Actions */}
        <div className="lg:col-span-7 space-y-6">
          <div className="flex items-center gap-3 text-xs text-[#6B5A78]">
            <span className="w-8 h-px bg-[#B7A7C2]" aria-hidden="true" />
            <span className="tracking-wider">{c.eyebrow}</span>
          </div>

          <div className="flex items-center gap-3">
            <CatSealSquare className="w-9 h-9 shrink-0" />
            <div>
              <div className="font-serif text-base font-semibold tracking-[0.14em] text-[#1E1D1B]">
                {brandName}
              </div>
              <div className="text-[10px] font-display tracking-[0.26em] text-[#83748F]">
                {c.brandEn}
              </div>
            </div>
          </div>

          <h1 className="font-serif text-3xl sm:text-5xl font-semibold leading-[1.26] tracking-wide text-[#1E1D1B]">
            <span className="block">{headlineLine1}</span>
            <span className="block mt-1.5 text-[#5E4C6C]">{headlineLine2}</span>
          </h1>

          <p className="text-sm sm:text-base text-[#4A463F] leading-[1.95] max-w-xl">
            {leadText}
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-start gap-4 pt-1">
            <div className="space-y-1.5">
              <button
                type="button"
                onClick={onStartReading}
                className="w-full sm:w-auto h-12 px-7 rounded-xl bg-[#463753] text-[#FCFBF8] text-sm font-medium hover:bg-[#5E4C6C] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <span>{c.ctaPrimary}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <div className="text-[11px] text-[#847A8C] pl-0.5">{c.ctaPrimarySub}</div>
            </div>

            <div className="space-y-1.5">
              <button
                type="button"
                onClick={onGoCompat}
                className="w-full sm:w-auto h-12 px-7 rounded-xl border border-[#D4CADB] bg-[#FCFBF8] text-[#1E1D1B] text-sm font-medium hover:bg-[#F3EFF6] hover:border-[#B6A5C2] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <HeartHandshake className="w-4 h-4 text-[#7A6A87]" />
                <span>{c.ctaSecondary}</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#847A8C]" />
              </button>
              <div className="text-[11px] text-[#847A8C] pl-0.5">{c.ctaSecondarySub}</div>
            </div>
          </div>

          {/* Subtle Illustrated Spirit Avatars Preview Strip above the fold */}
          <div className="pt-2 flex items-center gap-3.5">
            <div className="flex -space-x-2.5 shrink-0">
              {SPIRIT_PROFILES.filter((s) => Boolean(s.image))
                .slice(0, 4)
                .map((sp) => (
                  <div
                    key={sp.id}
                    className="w-10 h-10 rounded-full border-2 border-[#F6F3EC] bg-[#FCFBF8] overflow-hidden shadow-xs"
                  >
                    <img
                      src={sp.image}
                      alt={sp.copy[lang].name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-top mix-blend-multiply"
                    />
                  </div>
                ))}
            </div>
            <div className="text-xs text-[#6A655D] leading-snug">
              {lang === 'ja-JP'
                ? `排盤すると全${SPIRIT_PROFILES.length}種の古風神煞星霊カード（三奇・華蓋・天乙・天赦等）が自動解放されます`
                : lang === 'zh-CN'
                  ? `起盘自动点亮 ${SPIRIT_PROFILES.length} 张古风神煞星灵画卡（含天乙、华盖、三奇、天赦等稀世罕格）`
                  : `起盤自動點亮 ${SPIRIT_PROFILES.length} 張古風神煞星靈畫卡（含天乙、華蓋、三奇、天赦等稀世罕格）`}
            </div>
          </div>
        </div>

        {/* Right 5 Cols: Original "時猫星曆 · 十二地支月相星盤" Song Literary Card */}
        <div className="lg:col-span-5">
          <div className="relative rounded-3xl bg-gradient-to-b from-[#FCFBF8] via-[#FCFBF8] to-[#F5F1F8]/75 border border-[#DDD4E3] p-6 sm:p-7 shadow-[0_14px_40px_-24px_rgba(70,55,83,0.16)]">
            {/* Header with Cinnabar Vertical Seal */}
            <div className="flex items-start justify-between border-b border-[#EAE3EF] pb-4">
              <div className="space-y-0.5">
                <div className="text-sm font-serif font-semibold text-[#1E1D1B] tracking-wider">
                  {c.cardTitle}
                </div>
                <div className="text-[10px] font-display tracking-[0.22em] text-[#83748F]">
                  {c.cardEn}
                </div>
              </div>
              <span
                className="inline-flex items-center justify-center px-2 py-1 rounded bg-[#B25749] text-[#FCFBF8] font-serif text-[11px] tracking-[0.18em] leading-none select-none"
                aria-hidden="true"
              >
                {c.cardSeal}
              </span>
            </div>

            {/* Original Twelve-Branch Lunar Meridian Dial + Vertical Poetic Couplet */}
            <div className="relative py-4 flex flex-col items-center justify-center">
              <svg
                viewBox="0 0 280 228"
                className="w-full max-w-[272px] h-auto"
                aria-hidden="true"
              >
                {/* Delicate dashed celestial ring & solid meridian orbit in muted Guofeng plum */}
                <circle
                  cx="140"
                  cy="114"
                  r="96"
                  fill="none"
                  stroke="#DDD4E3"
                  strokeWidth="1"
                  strokeDasharray="2 4"
                />
                <circle cx="140" cy="114" r="78" fill="none" stroke="#C8BCD1" strokeWidth="1" />
                <circle cx="140" cy="114" r="56" fill="#F3EFF6" fillOpacity="0.62" stroke="#DCD3E3" strokeWidth="1" />

                {/* 12 Earthly Branches arrayed softly around the meridian */}
                {BRANCHES.map((br, i) => {
                  const angle = (i * 30 - 90) * (Math.PI / 180);
                  const x = 140 + Math.cos(angle) * 87;
                  const y = 114 + Math.sin(angle) * 87 + 3.5;
                  const isCardinal = i % 3 === 0;
                  return (
                    <text
                      key={br}
                      x={x}
                      y={y}
                      textAnchor="middle"
                      fill={isCardinal ? '#5E4C6C' : '#968B9E'}
                      fontSize={isCardinal ? '10.5' : '9.5'}
                      fontFamily="serif"
                    >
                      {br}
                    </text>
                  );
                })}

                {/* Crescent moon emblem at upper-left arc */}
                <path
                  d="M 86 68 A 10 10 0 1 0 98 80 A 7.8 7.8 0 1 1 86 68 Z"
                  fill="#8B789B"
                  opacity="0.72"
                />

                {/* Cinnabar meridian star dot at upper-right arc */}
                <circle cx="195" cy="72" r="3.4" fill="#B25749" />
                <circle cx="195" cy="72" r="7" fill="none" stroke="#B25749" strokeOpacity="0.28" strokeWidth="1" />

                {/* Delicate vertical divider hairline */}
                <line x1="140" y1="74" x2="140" y2="154" stroke="#D5CBE0" strokeWidth="0.9" />

                {/* Vertical Poetic Couplet inside the sanctuary circle */}
                <text
                  x="157"
                  y="83"
                  fill="#1E1D1B"
                  fontSize="12.5"
                  fontFamily="serif"
                  letterSpacing="2"
                  style={{ writingMode: 'vertical-rl' }}
                >
                  {c.coupletRight}
                </text>
                <text
                  x="123"
                  y="83"
                  fill="#5E4C6C"
                  fontSize="12.5"
                  fontFamily="serif"
                  letterSpacing="2"
                  style={{ writingMode: 'vertical-rl' }}
                >
                  {c.coupletLeft}
                </text>
              </svg>
              <div className="text-[11px] text-[#83748F] tracking-wider -mt-1">
                {c.seasonNote}
              </div>
            </div>

            {/* 3-Part Literary Cadence Footer */}
            <div className="grid grid-cols-3 border-t border-[#EAE3EF] pt-4 text-center divide-x divide-[#EAE3EF]">
              {c.cadenceSteps.map((step, idx) => (
                <div key={idx} className="space-y-1 px-1">
                  <div className="font-serif text-xs text-[#5E4C6C] font-medium">{c.cadenceLabels[idx]}</div>
                  <div className="text-xs text-[#4A463F]">{step}</div>
                </div>
              ))}
            </div>

            {/* Quiet Literary Epigraph */}
            <div className="mt-4 pt-3 border-t border-[#EAE3EF]/80 flex items-center justify-between text-xs">
              <span className="font-mono text-[10px] tracking-[0.22em] text-[#8B7D96]">
                TOKINEKO
              </span>
              <span className="font-serif text-[#5E4C6C] tracking-[0.14em]">
                {c.motto}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function HomePhilosophyRows({ lang }: { lang: Lang }) {
  const c = PHILOSOPHY_COPY[lang];
  const icons = [Feather, MoonStar, ScrollText];

  return (
    <section className="pt-4 pb-2 space-y-6">
      <div className="space-y-2">
        <div className="flex items-center gap-3 text-xs text-[#6B5A78]">
          <span className="font-mono tracking-widest">{c.sec1Num}</span>
          <span className="w-8 h-px bg-[#C3B5CE]" aria-hidden="true" />
          <span>{c.sec1Eyebrow}</span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-serif font-semibold text-[#1E1D1B] tracking-wide">
          {c.sec1Title}
        </h2>
      </div>

      <div className="border-t border-[#DFD8E4] divide-y divide-[#E4DDE9]">
        {c.items.map((item, idx) => {
          const Icon = icons[idx] || ScrollText;
          return (
            <div
              key={item.stage}
              className="py-6 sm:py-7 grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-6 items-start"
            >
              {/* Left Stage Label + Thin Icon */}
              <div className="md:col-span-2 flex md:flex-col items-center md:items-start gap-2.5">
                <span className="font-serif text-xl text-[#5E4C6C] tracking-wider leading-none">
                  {item.stage}
                </span>
                <Icon className="w-4 h-4 text-[#7A6A87]/80" />
              </div>

              {/* Center Title & Literary Explanation */}
              <div className="md:col-span-7 space-y-2">
                <h3 className="text-lg sm:text-xl font-serif font-semibold text-[#1E1D1B]">
                  {item.title}
                </h3>
                <p className="text-sm text-[#4A463F] leading-[1.9]">{item.desc}</p>
              </div>

              {/* Right Subtle Hairline Note */}
              <div className="md:col-span-3 md:text-right flex items-center md:justify-end gap-2 text-xs text-[#7A6F82] md:pt-1.5">
                <span className="hidden md:inline-block w-px h-3.5 bg-[#D4CADB]" aria-hidden="true" />
                <span>{item.note}</span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
