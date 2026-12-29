import React from 'react';
import { ArrowRight, ChevronDown, Feather, MoonStar, ScrollText } from 'lucide-react';
import type { Lang } from '../lib/i18n';
import type { SiteSettings } from '../lib/cmsTypes';
import { CatSealSquare } from './BrandMarks';
import { SPIRIT_PROFILES } from '../lib/spiritPersonas';

interface HomeHeroPhilosophyProps {
  lang: Lang;
  brandName: string;
  settings?: SiteSettings | null;
  onStartReading: () => void;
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
    question: string;
    example: string;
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
    sec1Title: '初讀命盤，從哪裡看起？',
    items: [
      {
        stage: '初境',
        title: '從兩張命盤認識自己',
        desc: '先看八字裡的五行分布，再看紫微命盤中的命宮與官祿宮。對照自己的工作習慣，哪些描述最貼近你？',
        question: '怎麼看自己適合哪種工作？',
        example: '回想做得最順手的一次任務。你享受的是獨自鑽研，還是協調大家一起完成？把答案記下來，再對照命盤的解讀。',
      },
      {
        stage: '中境',
        title: '把今年放進十年裡看',
        desc: '大運以十年為一個階段，流年聚焦其中一年。切換年份，看看哪些主題反覆出現，哪些只在今年浮現。',
        question: '最近想換工作，是一時的念頭嗎？',
        example: '回看過去幾年，第一次想離職是在什麼時候？如果換過團隊仍有同樣的困擾，值得再想想工作內容是否合適。',
      },
      {
        stage: '深境',
        title: '用經歷核對解讀',
        desc: '點開命盤裡的術語，讀懂它的意思，再用命盤筆記記下當時的選擇。日後回看，也能看出哪些解讀不適用。',
        question: '換工作前，筆記可以怎麼寫？',
        example: '「我想少開一點會，多留時間做設計。」先記下這個期待，三個月後再補一筆，看看每週真正能專心設計的時間有沒有增加。',
      },
    ],
  },
  'zh-CN': {
    eyebrow: '时猫观象 · 子平八字 × 紫微斗数 · 真太阳时校准',
    brandEn: 'TOKINEKO · STAR & TIME ATELIER',
    headlineLine1: '八字排盘与紫微斗数，',
    headlineLine2: '一次看懂两张命盘',
    tagline: '借星辰一盏灯，缓步读懂岁月的章法。',
    lead: '输入出生日期、时间与城市，即可查看八字与紫微命盘。系统会依出生地校正真太阳时，无需注册。',
    ctaPrimary: '开始排盘',
    ctaPrimarySub: '无需注册 · 写下生辰即可展开星图',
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
    sec1Title: '初读命盘，从哪里看起？',
    items: [
      {
        stage: '初境',
        title: '从两张命盘认识自己',
        desc: '先看八字里的五行分布，再看紫微命盘中的命宫与官禄宫。对照自己的工作习惯，哪些描述最贴近你？',
        question: '怎么看自己适合哪种工作？',
        example: '回想做得最顺手的一次任务。你享受的是独自钻研，还是协调大家一起完成？把答案记下来，再对照命盘的解读。',
      },
      {
        stage: '中境',
        title: '把今年放进十年里看',
        desc: '大运以十年为一个阶段，流年聚焦其中一年。切换年份，看看哪些主题反复出现，哪些只在今年浮现。',
        question: '最近想换工作，是一时的念头吗？',
        example: '回看过去几年，第一次想离职是在什么时候？如果换过团队仍有同样的困扰，值得再想想工作内容是否合适。',
      },
      {
        stage: '深境',
        title: '用经历核对解读',
        desc: '点开命盘里的术语，读懂它的意思，再用命盘笔记记下当时的选择。日后回看，也能看出哪些解读不适用。',
        question: '换工作前，笔记可以怎么写？',
        example: '“我想少开一点会，多留时间做设计。”先记下这个期待，三个月后再补一笔，看看每周真正能专心设计的时间有没有增加。',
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
    sec1Title: '命盤はどこから読む？',
    items: [
      {
        stage: '初境',
        title: '二つの命盤で自分を知る',
        desc: '四柱推命で五行のバランスを見てから、紫微斗数の命宮と官禄宮を読みます。普段の働き方に重なるところはありますか。',
        question: '自分に合う仕事を探すには？',
        example: '得意だった仕事を一つ思い出してみましょう。一人で掘り下げる時間と、チームをまとめる時間、どちらが楽しかったですか。その答えを命盤と照らし合わせてみてください。',
      },
      {
        stage: '中境',
        title: '十年の流れの中で今年を見る',
        desc: '大運は十年ごとの流れ、流年はその中の一年を表します。年を切り替えて、繰り返し現れるテーマと今年だけの変化を見比べましょう。',
        question: '転職したい気持ちは一時的？',
        example: '初めて辞めたいと思ったのはいつですか。チームが変わっても同じ悩みが続くなら、仕事内容そのものが合っているか振り返ってみましょう。',
      },
      {
        stage: '深境',
        title: '経験と照らし合わせる',
        desc: '命盤の用語をタップして意味を確かめ、そのときの選択をメモに残します。読み返すと、解釈が自分に当てはまらなかった点も見えてきます。',
        question: '転職前に何を記録する？',
        example: '「会議を減らして、もっとデザインに時間を使いたい」。そう書き留めたら、三か月後に週に何時間デザインに集中できたかを追記してみましょう。',
      },
    ],
  },
};

export function HomeHeroPhilosophy({
  lang,
  brandName,
  settings,
  onStartReading,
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

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3 lg:gap-5">
        {c.items.map((item, idx) => {
          const Icon = icons[idx] || ScrollText;
          return (
            <article key={item.stage} className="velvet-card flex min-w-0 flex-col rounded-2xl px-5 pt-5 pb-2 sm:px-6 sm:pt-6">
              <div className="mb-3 flex items-center gap-2 text-sm font-medium tracking-widest text-[#E5C17B]">
                <Icon aria-hidden="true" size={18} strokeWidth={1.6} />
                {item.stage}
                <span aria-hidden="true" className="h-px w-10 bg-linear-to-r from-[#E5C17B]/45 to-transparent" />
              </div>
              <h3 className="font-serif text-xl font-semibold leading-snug tracking-wide text-[#FAF7F2] text-balance">
                {item.title}
              </h3>
              <p className="mt-2 mb-4 text-[15px] leading-[1.8] text-pretty text-[#DDD4F6]">{item.desc}</p>
              <details className="group mt-auto border-t border-[#A78BFA]/20">
                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 rounded-sm py-2 text-sm leading-relaxed text-[#F5E9CE] hover:text-[#F5C96B] focus-visible:outline-2 focus-visible:outline-[#E5C17B] [&::-webkit-details-marker]:hidden">
                  {item.question}
                  <ChevronDown aria-hidden="true" size={16} className="shrink-0 text-[#E5C17B] motion-safe:transition-transform group-open:rotate-180" />
                </summary>
                <p className="mb-3 border-l-2 border-[#E5C17B]/40 pl-3 text-sm leading-[1.8] text-[#DDD4F6]">{item.example}</p>
              </details>
            </article>
          );
        })}
      </div>
    </section>
  );
}
