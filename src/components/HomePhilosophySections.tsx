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
  tagline: string;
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
    headlineLine1: '八字排盤與紫微斗數，',
    headlineLine2: '一次看懂兩張命盤',
    tagline: '借星辰一盞燈，緩步讀懂歲月的章法。',
    lead: '輸入出生日期、時間與城市，即可查看八字與紫微命盤。系統會依出生地校正真太陽時，無須註冊。',
    ctaPrimary: '開始排盤',
    ctaPrimarySub: '無須註冊 · 寫下生辰即可展開星圖',
    ctaSecondary: '查看雙人合盤',
    ctaSecondarySub: '比較彼此五行與相處節奏',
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
    headlineLine1: '八字排盘与紫微斗数，',
    headlineLine2: '一次看懂两张命盘',
    tagline: '借星辰一盏灯，缓步读懂岁月的章法。',
    lead: '输入出生日期、时间与城市，即可查看八字与紫微命盘。系统会依出生地校正真太阳时，无需注册。',
    ctaPrimary: '开始排盘',
    ctaPrimarySub: '无需注册 · 写下生辰即可展开星图',
    ctaSecondary: '查看双人合盘',
    ctaSecondarySub: '比较彼此五行与相处节奏',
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
    headlineLine1: '四柱推命と紫微斗数、',
    headlineLine2: 'ふたつの命盤を一度に',
    tagline: '星々の灯りを借りて、歳月の緩急を静かに読む。',
    lead: '生年月日・時刻・出生地を入力するだけで、四柱推命と紫微斗数の命盤を作成できます。真太陽時を自動補正、登録不要です。',
    ctaPrimary: '命盤を作成する',
    ctaPrimarySub: '登録不要 · 入力するだけで即座に鑑定',
    ctaSecondary: '二人の相性を観る',
    ctaSecondarySub: '五行とコミュニケーションの調和を比較',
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
    <section className="relative pt-3 sm:pt-5 pb-2">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        {/* Left 7 Cols: Open Starfield Typography + 180° Complementary Imperial Gold Primary CTA */}
        <div className="lg:col-span-7 space-y-6">
          <div className="flex items-center gap-3 text-xs text-[#F5C96B]">
            <span className="w-8 h-px bg-[#E5C17B]" aria-hidden="true" />
            <span className="tracking-wider">{c.eyebrow}</span>
          </div>

          <div className="flex items-center gap-3">
            <CatSealSquare className="w-9 h-9 shrink-0" />
            <div>
              <div className="font-serif text-base font-semibold tracking-[0.14em] text-[#FAF7F2]">
                {brandName}
              </div>
              <div className="text-[10px] font-display tracking-[0.26em] text-[#DDD4F6]">
                {c.brandEn}
              </div>
            </div>
          </div>

          <h1 className="font-serif text-3xl sm:text-5xl font-semibold leading-[1.26] tracking-wide text-[#FAF7F2] drop-shadow-[0_4px_24px_rgba(9,4,22,0.65)]">
            <span className="block">{headlineLine1}</span>
            <span className="block mt-1.5 text-[#F5C96B]">{headlineLine2}</span>
          </h1>

          <p className="font-serif text-base sm:text-lg text-[#F5E9CE] tracking-wide leading-relaxed">
            {c.tagline}
          </p>

          <p className="text-sm sm:text-base text-[#DDD4F6] leading-[1.9] max-w-xl">
            {leadText}
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-start gap-4 pt-1">
            <div className="space-y-1.5">
              <button
                type="button"
                onClick={onStartReading}
                className="btn-imperial-gold w-full sm:w-auto h-12 px-7 rounded-xl bg-gradient-to-b from-[#F7CE72] to-[#E8AD3D] hover:from-[#F9D685] hover:to-[#F0B94B] text-[#140828] text-sm font-semibold shadow-[0_10px_30px_-6px_rgba(240,185,75,0.52)] transition-all active:scale-[0.99] inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <span>{c.ctaPrimary}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <div className="text-[11px] text-[#B8ACD8] pl-0.5">{c.ctaPrimarySub}</div>
            </div>

            <div className="space-y-1.5">
              <button
                type="button"
                onClick={onGoCompat}
                className="w-full sm:w-auto h-12 px-7 rounded-xl border border-[#A78BFA]/40 bg-[#1E0F42]/55 backdrop-blur-sm text-[#F3EEFF] text-sm font-medium hover:bg-[#2B165C] hover:border-[#F5C96B]/55 transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <HeartHandshake className="w-4 h-4 text-[#F5C96B]" />
                <span>{c.ctaSecondary}</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#DDD4F6]" />
              </button>
              <div className="text-[11px] text-[#B8ACD8] pl-0.5">{c.ctaSecondarySub}</div>
            </div>
          </div>

          {/* Illustrated Spirit Avatars Preview Strip above the fold (Warm Jade Portrait Frames) */}
          <div className="pt-2 flex items-center gap-3.5">
            <div className="flex -space-x-2.5 shrink-0">
              {SPIRIT_PROFILES.filter((s) => Boolean(s.image))
                .slice(0, 4)
                .map((sp) => (
                  <div
                    key={sp.id}
                    className="keep-light-media w-10 h-10 rounded-full border-2 border-[#D9B468]/80 bg-[#FAF6EE] overflow-hidden shadow-md"
                  >
                    <img
                      src={sp.image} loading="lazy" decoding="async"
                      alt={sp.copy[lang].name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-top mix-blend-multiply"
                    />
                  </div>
                ))}
            </div>
            <div className="text-xs text-[#DDD4F6] leading-snug">
              {lang === 'ja-JP'
                ? `全${SPIRIT_PROFILES.length}種の古風星霊カードを収録 · 命盤に応じて該当する星霊が点灯します`
                : lang === 'zh-CN'
                  ? `全套收录 ${SPIRIT_PROFILES.length} 张古风星灵画卡 · 依个人命盘点亮专属星灵`
                  : `全套收錄 ${SPIRIT_PROFILES.length} 張古風星靈畫卡 · 依個人命盤點亮專屬星靈`}
            </div>
          </div>
        </div>

        {/* Right 5 Cols: Translucent Amethyst Astrolabe Frame with Gilded Rim */}
        <div className="lg:col-span-5">
          <div className="relative rounded-2xl bg-[#1B0D3A]/60 backdrop-blur-md border border-[#E5C17B]/38 p-6 sm:p-7 shadow-[0_22px_50px_-20px_rgba(6,2,18,0.82)]">
            {/* Header with Traditional Cinnabar Seal */}
            <div className="flex items-start justify-between border-b border-[#A78BFA]/24 pb-4">
              <div className="space-y-0.5">
                <div className="text-sm font-serif font-semibold text-[#FAF7F2] tracking-wider">
                  {c.cardTitle}
                </div>
                <div className="text-[10px] font-display tracking-[0.22em] text-[#DDD4F6]">
                  {c.cardEn}
                </div>
              </div>
              <span
                className="inline-flex items-center justify-center px-2 py-1 rounded bg-[#D9483B] text-white font-serif text-[11px] tracking-[0.18em] leading-none select-none shadow-xs"
                aria-hidden="true"
              >
                {c.cardSeal}
              </span>
            </div>

            {/* Twelve-Branch Lunar Meridian Dial + Vertical Poetic Couplet */}
            <div className="relative py-4 flex flex-col items-center justify-center">
              <svg
                viewBox="0 0 280 228"
                className="w-full max-w-[272px] h-auto"
                aria-hidden="true"
              >
                <circle
                  cx="140"
                  cy="114"
                  r="96"
                  fill="none"
                  stroke="#E5C17B"
                  strokeOpacity="0.48"
                  strokeWidth="1"
                  strokeDasharray="2 4"
                />
                <circle cx="140" cy="114" r="78" fill="none" stroke="#A78BFA" strokeOpacity="0.38" strokeWidth="1" />
                <circle cx="140" cy="114" r="56" fill="#12072B" fillOpacity="0.72" stroke="#E5C17B" strokeOpacity="0.46" strokeWidth="1" />

                <circle cx="48" cy="46" r="1.4" fill="#F5C96B" />
                <circle cx="232" cy="52" r="1.2" fill="#C4B5FD" />
                <circle cx="52" cy="182" r="1.2" fill="#C4B5FD" />
                <circle cx="228" cy="176" r="1.4" fill="#F5C96B" />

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
                      fill={isCardinal ? '#F5C96B' : '#DDD4F6'}
                      fontSize={isCardinal ? '10.5' : '9.5'}
                      fontFamily="serif"
                    >
                      {br}
                    </text>
                  );
                })}

                <path
                  d="M 86 68 A 10 10 0 1 0 98 80 A 7.8 7.8 0 1 1 86 68 Z"
                  fill="#F5C96B"
                  opacity="0.96"
                />

                <circle cx="195" cy="72" r="3.4" fill="#D9483B" />
                <circle cx="195" cy="72" r="7.5" fill="none" stroke="#E5C17B" strokeOpacity="0.6" strokeWidth="1" />

                <line x1="140" y1="74" x2="140" y2="154" stroke="#E5C17B" strokeOpacity="0.4" strokeWidth="0.9" />

                <text
                  x="157"
                  y="83"
                  fill="#FAF7F2"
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
                  fill="#F5C96B"
                  fontSize="12.5"
                  fontFamily="serif"
                  letterSpacing="2"
                  style={{ writingMode: 'vertical-rl' }}
                >
                  {c.coupletLeft}
                </text>
              </svg>
              <div className="text-[11px] text-[#DDD4F6] tracking-wider -mt-1">
                {c.seasonNote}
              </div>
            </div>

            {/* 3-Part Literary Cadence Footer */}
            <div className="grid grid-cols-3 border-t border-[#A78BFA]/22 pt-4 text-center divide-x divide-[#A78BFA]/20">
              {c.cadenceSteps.map((step, idx) => (
                <div key={idx} className="space-y-1 px-1">
                  <div className="font-serif text-xs text-[#F5C96B] font-medium">{c.cadenceLabels[idx]}</div>
                  <div className="text-xs text-[#FAF7F2]">{step}</div>
                </div>
              ))}
            </div>

            {/* Quiet Literary Epigraph */}
            <div className="mt-4 pt-3 border-t border-[#A78BFA]/22 flex items-center justify-between text-xs">
              <span className="font-mono text-[10px] tracking-[0.22em] text-[#B8ACD8]">
                TOKINEKO
              </span>
              <span className="font-serif text-[#F5C96B] tracking-[0.14em]">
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
      <div className="space-y-2 border-b border-[#A78BFA]/22 pb-4">
        <div className="flex items-center gap-3 text-xs text-[#E5C17B] font-medium">
          <span className="font-mono tracking-widest text-[#F5C96B] font-semibold">{c.sec1Num}</span>
          <span className="w-8 h-px bg-[#E5C17B]/45" aria-hidden="true" />
          <span>{c.sec1Eyebrow}</span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-serif font-semibold text-[#FAF7F2] tracking-wide">
          {c.sec1Title}
        </h2>
      </div>

      {/* 3 Translucent Velvet Deep-Purple Cards (letting the purple starfield shine through) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
        {c.items.map((item, idx) => {
          const Icon = icons[idx] || ScrollText;
          return (
            <article
              key={item.stage}
              className="velvet-card rounded-2xl p-6 flex flex-col justify-between space-y-5 transition-colors hover:border-[#E5C17B]/42"
            >
              <div className="space-y-3.5">
                <div className="flex items-center justify-between">
                  <span className="font-serif text-xl font-semibold text-[#F5C96B] tracking-wider leading-none">
                    {item.stage}
                  </span>
                  <Icon className="w-4 h-4 text-[#E5C17B]" />
                </div>

                <h3 className="text-lg font-serif font-semibold text-[#FAF7F2]">
                  {item.title}
                </h3>

                <p className="text-sm text-[#DDD4F6] leading-[1.85]">{item.desc}</p>
              </div>

              <div className="pt-3 border-t border-[#A78BFA]/20 text-xs text-[#B8ACD8]">
                {item.note}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
