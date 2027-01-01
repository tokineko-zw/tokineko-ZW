import React from 'react';

const EARTHLY_BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'] as const;
const HEAVENLY_STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'] as const;

/**
 * Eight Trigrams (Bagua): 1 = solid Yang line, 0 = broken Yin line (outer to inner)
 */
const BAGUA_TRIGRAMS: Array<{ name: string; lines: [number, number, number] }> = [
  { name: '乾', lines: [1, 1, 1] },
  { name: '巽', lines: [1, 1, 0] },
  { name: '坎', lines: [0, 1, 0] },
  { name: '艮', lines: [1, 0, 0] },
  { name: '坤', lines: [0, 0, 0] },
  { name: '震', lines: [0, 0, 1] },
  { name: '離', lines: [1, 0, 1] },
  { name: '兌', lines: [0, 1, 1] },
];

type TwinkleDuration = '2.8s' | '4.2s' | '5.8s';

interface StarPoint {
  x: number;
  y: number;
  size: number;
  color: string;
  duration: TwinkleDuration;
  delay: string;
  glow?: string;
}

// Tier 1: 44 Far-Field Micro Stardust Points (#EDE9FE & #DDD6FE)
const FAR_STARDUST: StarPoint[] = [
  { x: 3.5, y: 6.2, size: 1.2, color: '#EDE9FE', duration: '4.2s', delay: '-0.4s' },
  { x: 8.4, y: 14.8, size: 1.5, color: '#DDD6FE', duration: '2.8s', delay: '-1.9s' },
  { x: 12.1, y: 4.5, size: 1.1, color: '#EDE9FE', duration: '5.8s', delay: '-3.1s' },
  { x: 17.6, y: 21.3, size: 1.4, color: '#DDD6FE', duration: '4.2s', delay: '-2.5s' },
  { x: 22.8, y: 9.7, size: 1.2, color: '#EDE9FE', duration: '2.8s', delay: '-0.7s' },
  { x: 28.3, y: 16.4, size: 1.6, color: '#DDD6FE', duration: '5.8s', delay: '-4.2s' },
  { x: 33.9, y: 5.1, size: 1.3, color: '#EDE9FE', duration: '4.2s', delay: '-1.2s' },
  { x: 39.2, y: 24.6, size: 1.1, color: '#DDD6FE', duration: '2.8s', delay: '-2.1s' },
  { x: 45.7, y: 11.2, size: 1.4, color: '#EDE9FE', duration: '5.8s', delay: '-0.9s' },
  { x: 52.4, y: 4.8, size: 1.2, color: '#DDD6FE', duration: '4.2s', delay: '-3.4s' },
  { x: 58.9, y: 18.9, size: 1.5, color: '#EDE9FE', duration: '2.8s', delay: '-1.5s' },
  { x: 64.2, y: 8.3, size: 1.1, color: '#DDD6FE', duration: '5.8s', delay: '-4.8s' },
  { x: 70.6, y: 22.7, size: 1.4, color: '#EDE9FE', duration: '4.2s', delay: '-0.6s' },
  { x: 76.1, y: 6.9, size: 1.3, color: '#DDD6FE', duration: '2.8s', delay: '-2.3s' },
  { x: 82.5, y: 15.2, size: 1.5, color: '#EDE9FE', duration: '5.8s', delay: '-1.7s' },
  { x: 88.9, y: 9.4, size: 1.2, color: '#DDD6FE', duration: '4.2s', delay: '-3.9s' },
  { x: 94.3, y: 19.6, size: 1.4, color: '#EDE9FE', duration: '2.8s', delay: '-0.3s' },
  { x: 5.2, y: 31.4, size: 1.3, color: '#DDD6FE', duration: '5.8s', delay: '-2.8s' },
  { x: 14.7, y: 37.9, size: 1.6, color: '#EDE9FE', duration: '4.2s', delay: '-1.1s' },
  { x: 24.1, y: 44.2, size: 1.2, color: '#DDD6FE', duration: '2.8s', delay: '-0.5s' },
  { x: 35.6, y: 34.8, size: 1.1, color: '#EDE9FE', duration: '5.8s', delay: '-4.5s' },
  { x: 47.8, y: 41.5, size: 1.4, color: '#DDD6FE', duration: '4.2s', delay: '-2.2s' },
  { x: 61.3, y: 33.7, size: 1.2, color: '#EDE9FE', duration: '2.8s', delay: '-1.8s' },
  { x: 73.8, y: 39.4, size: 1.5, color: '#DDD6FE', duration: '5.8s', delay: '-3.6s' },
  { x: 85.1, y: 31.8, size: 1.3, color: '#EDE9FE', duration: '4.2s', delay: '-0.8s' },
  { x: 96.2, y: 43.1, size: 1.2, color: '#DDD6FE', duration: '2.8s', delay: '-2.4s' },
  { x: 7.6, y: 54.3, size: 1.5, color: '#EDE9FE', duration: '4.2s', delay: '-3.1s' },
  { x: 19.4, y: 61.8, size: 1.2, color: '#DDD6FE', duration: '5.8s', delay: '-1.4s' },
  { x: 31.2, y: 57.6, size: 1.4, color: '#EDE9FE', duration: '2.8s', delay: '-0.9s' },
  { x: 42.9, y: 66.2, size: 1.1, color: '#DDD6FE', duration: '4.2s', delay: '-3.8s' },
  { x: 55.6, y: 59.1, size: 1.5, color: '#EDE9FE', duration: '5.8s', delay: '-2.0s' },
  { x: 67.4, y: 64.9, size: 1.3, color: '#DDD6FE', duration: '2.8s', delay: '-1.3s' },
  { x: 79.8, y: 55.4, size: 1.2, color: '#EDE9FE', duration: '4.2s', delay: '-2.9s' },
  { x: 91.5, y: 62.7, size: 1.6, color: '#DDD6FE', duration: '5.8s', delay: '-0.6s' },
  { x: 4.8, y: 76.5, size: 1.3, color: '#EDE9FE', duration: '2.8s', delay: '-1.7s' },
  { x: 15.9, y: 83.4, size: 1.5, color: '#DDD6FE', duration: '4.2s', delay: '-0.2s' },
  { x: 27.4, y: 79.1, size: 1.2, color: '#EDE9FE', duration: '5.8s', delay: '-4.1s' },
  { x: 38.7, y: 91.2, size: 1.4, color: '#DDD6FE', duration: '2.8s', delay: '-2.6s' },
  { x: 49.5, y: 84.6, size: 1.1, color: '#EDE9FE', duration: '4.2s', delay: '-1.5s' },
  { x: 62.1, y: 77.8, size: 1.5, color: '#DDD6FE', duration: '5.8s', delay: '-3.3s' },
  { x: 74.3, y: 88.9, size: 1.3, color: '#EDE9FE', duration: '2.8s', delay: '-0.8s' },
  { x: 84.7, y: 79.3, size: 1.4, color: '#DDD6FE', duration: '4.2s', delay: '-2.7s' },
  { x: 93.1, y: 86.4, size: 1.2, color: '#EDE9FE', duration: '5.8s', delay: '-1.9s' },
  { x: 21.5, y: 94.7, size: 1.4, color: '#DDD6FE', duration: '4.2s', delay: '-3.5s' },
];

// Tier 2: 24 Mid-Field Breathing Twinkling Stars (#FFFFFF, #FDE68A, #C4B5FD with soft luminous halos)
const MID_TWINKLE_STARS: StarPoint[] = [
  { x: 6.8, y: 11.4, size: 2.6, color: '#FFFFFF', duration: '2.8s', delay: '-0.5s', glow: 'rgba(255,255,255,0.75)' },
  { x: 18.2, y: 7.9, size: 2.8, color: '#FDE68A', duration: '4.2s', delay: '-2.1s', glow: 'rgba(253,230,138,0.72)' },
  { x: 31.4, y: 13.6, size: 2.4, color: '#C4B5FD', duration: '5.8s', delay: '-1.3s', glow: 'rgba(196,181,253,0.75)' },
  { x: 44.1, y: 6.4, size: 2.5, color: '#FFFFFF', duration: '2.8s', delay: '-1.9s', glow: 'rgba(255,255,255,0.7)' },
  { x: 56.8, y: 12.1, size: 3.0, color: '#FDE68A', duration: '4.2s', delay: '-3.4s', glow: 'rgba(253,230,138,0.78)' },
  { x: 69.5, y: 14.8, size: 2.5, color: '#C4B5FD', duration: '5.8s', delay: '-0.8s', glow: 'rgba(196,181,253,0.72)' },
  { x: 81.2, y: 7.6, size: 2.7, color: '#FFFFFF', duration: '2.8s', delay: '-2.4s', glow: 'rgba(255,255,255,0.76)' },
  { x: 92.6, y: 13.9, size: 2.9, color: '#FDE68A', duration: '4.2s', delay: '-1.1s', glow: 'rgba(253,230,138,0.76)' },
  { x: 10.5, y: 27.3, size: 2.5, color: '#C4B5FD', duration: '5.8s', delay: '-3.8s', glow: 'rgba(196,181,253,0.75)' },
  { x: 26.9, y: 29.8, size: 2.4, color: '#FFFFFF', duration: '2.8s', delay: '-0.9s', glow: 'rgba(255,255,255,0.7)' },
  { x: 75.4, y: 26.9, size: 2.8, color: '#FDE68A', duration: '4.2s', delay: '-2.7s', glow: 'rgba(253,230,138,0.75)' },
  { x: 89.7, y: 29.4, size: 2.5, color: '#C4B5FD', duration: '5.8s', delay: '-4.5s', glow: 'rgba(196,181,253,0.75)' },
  { x: 4.3, y: 46.8, size: 2.7, color: '#FDE68A', duration: '4.2s', delay: '-1.6s', glow: 'rgba(253,230,138,0.72)' },
  { x: 16.4, y: 49.5, size: 2.3, color: '#FFFFFF', duration: '2.8s', delay: '-2.2s', glow: 'rgba(255,255,255,0.72)' },
  { x: 83.6, y: 47.2, size: 2.8, color: '#FFFFFF', duration: '2.8s', delay: '-0.4s', glow: 'rgba(255,255,255,0.76)' },
  { x: 95.1, y: 52.8, size: 2.6, color: '#C4B5FD', duration: '5.8s', delay: '-2.9s', glow: 'rgba(196,181,253,0.75)' },
  { x: 11.8, y: 68.4, size: 2.9, color: '#FDE68A', duration: '4.2s', delay: '-0.7s', glow: 'rgba(253,230,138,0.76)' },
  { x: 28.6, y: 71.9, size: 2.4, color: '#C4B5FD', duration: '5.8s', delay: '-4.0s', glow: 'rgba(196,181,253,0.72)' },
  { x: 64.9, y: 70.3, size: 2.6, color: '#FFFFFF', duration: '2.8s', delay: '-1.4s', glow: 'rgba(255,255,255,0.74)' },
  { x: 87.3, y: 68.7, size: 2.9, color: '#FDE68A', duration: '4.2s', delay: '-3.2s', glow: 'rgba(253,230,138,0.78)' },
  { x: 9.2, y: 89.6, size: 2.5, color: '#FFFFFF', duration: '2.8s', delay: '-1.1s', glow: 'rgba(255,255,255,0.72)' },
  { x: 34.8, y: 86.2, size: 2.7, color: '#C4B5FD', duration: '5.8s', delay: '-2.5s', glow: 'rgba(196,181,253,0.76)' },
  { x: 58.3, y: 92.4, size: 2.8, color: '#FDE68A', duration: '4.2s', delay: '-1.8s', glow: 'rgba(253,230,138,0.75)' },
  { x: 90.4, y: 91.8, size: 2.6, color: '#FFFFFF', duration: '2.8s', delay: '-0.6s', glow: 'rgba(255,255,255,0.75)' },
];

// Tier 3: 8 Hero Four-Pointed Starbursts ✦ (#F5C96B Imperial Gold & #FAF7F2 Starlight White)
const COMPASS_STARS: Array<{
  x: string;
  y: string;
  size: number;
  color: string;
  duration: TwinkleDuration;
  delay: string;
}> = [
  { x: '11%', y: '16%', size: 16, color: '#F5C96B', duration: '4.2s', delay: '-0.8s' },
  { x: '86%', y: '14%', size: 18, color: '#FAF7F2', duration: '5.8s', delay: '-2.4s' },
  { x: '24%', y: 26 + '%', size: 12, color: '#FAF7F2', duration: '2.8s', delay: '-1.5s' },
  { x: '74%', y: '28%', size: 14, color: '#F5C96B', duration: '4.2s', delay: '-3.1s' },
  { x: '7%', y: '56%', size: 15, color: '#F5C96B', duration: '5.8s', delay: '-1.9s' },
  { x: '92%', y: '58%', size: 16, color: '#FAF7F2', duration: '4.2s', delay: '-0.4s' },
  { x: '16%', y: '82%', size: 14, color: '#FAF7F2', duration: '5.8s', delay: '-3.8s' },
  { x: '83%', y: '84%', size: 17, color: '#F5C96B', duration: '4.2s', delay: '-1.2s' },
];

function TrigramBars({ lines }: { lines: [number, number, number] }) {
  return (
    <g>
      {lines.map((isSolid, idx) => {
        const y = -282 + idx * 6.5;
        if (isSolid === 1) {
          return (
            <line
              key={idx}
              x1={-12}
              y1={y}
              x2={12}
              y2={y}
              stroke="#E5C17B"
              strokeOpacity="0.34"
              strokeWidth="1.9"
              strokeLinecap="round"
            />
          );
        }
        return (
          <g key={idx}>
            <line
              x1={-12}
              y1={y}
              x2={-2.8}
              y2={y}
              stroke="#E5C17B"
              strokeOpacity="0.34"
              strokeWidth="1.9"
              strokeLinecap="round"
            />
            <line
              x1={2.8}
              y1={y}
              x2={12}
              y2={y}
              stroke="#E5C17B"
              strokeOpacity="0.34"
              strokeWidth="1.9"
              strokeLinecap="round"
            />
          </g>
        );
      })}
    </g>
  );
}

/**
 * Full-Viewport Shimmering Purple Cosmic Starfield + Eastern Ziwei Celestial Astrolabe.
 * - Base gradient: Deep Purple Night Sky (#090416 -> #160A33 -> #271152)
 * - Soft multi-layer violet / orchid / deep-amethyst cosmic nebulae
 * - 76 staggered twinkling stars across 3 optical depth tiers (44 far dust, 24 mid glow, 8 four-pointed ✦)
 * - Counter-rotating Twelve Earthly Branches, Bagua, Ten Stems, Big Dipper & Southern Dipper in gold & amethyst
 * - GPU-composited transforms & opacity only; honors prefers-reduced-motion & hidden in @media print.
 */
export const CelestialBioBackdrop = React.memo(function CelestialBioBackdrop() {
  return (
    <div
      className="cosmic-starfield fixed inset-0 z-0 pointer-events-none select-none overflow-hidden"
      aria-hidden="true"
    >
      {/* Base Ziwei Purple Night-Sky Gradient */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, #090416 0%, #160A33 48%, #271152 100%)',
        }}
      />

      {/* Nebula Layer 1: Upper-Center Violet Nebula Cloud */}
      <div
        className="absolute inset-0 cosmic-nebula-drift"
        style={{
          background:
            'radial-gradient(circle at 50% 18%, rgba(139, 92, 246, 0.28) 0%, rgba(109, 40, 217, 0.12) 34%, transparent 62%)',
        }}
      />

      {/* Nebula Layer 2: Upper-Right Orchid Stardust & Lower-Left Deep Purple Mist */}
      <div
        className="absolute inset-0 cosmic-nebula-drift-alt"
        style={{
          background:
            'radial-gradient(circle at 84% 16%, rgba(192, 132, 252, 0.18) 0%, transparent 48%), radial-gradient(circle at 16% 84%, rgba(109, 40, 217, 0.24) 0%, transparent 56%), radial-gradient(circle at 78% 78%, rgba(139, 92, 246, 0.14) 0%, transparent 46%)',
        }}
      />

      {/* Tier 1: 44 Far-Field Fine Silver-Violet & Moon-White Stardust */}
      <div className="absolute inset-0">
        {FAR_STARDUST.map((star, idx) => (
          <span
            key={`far-${idx}`}
            className={`cosmic-star-soft absolute rounded-full ${idx % 2 === 1 ? 'hidden sm:block' : ''}`}
            style={{
              left: `${star.x}%`,
              top: `${star.y}%`,
              width: `${star.size}px`,
              height: `${star.size}px`,
              backgroundColor: star.color,
              animationDuration: star.duration,
              animationDelay: star.delay,
            }}
          />
        ))}
      </div>

      {/* Tier 2: 24 Mid-Field Breathing Twinkling Stars with Soft Luminous Halo */}
      <div className="absolute inset-0">
        {MID_TWINKLE_STARS.map((star, idx) => (
          <span
            key={`mid-${idx}`}
            className="cosmic-star-bright absolute rounded-full"
            style={{
              left: `${star.x}%`,
              top: `${star.y}%`,
              width: `${star.size}px`,
              height: `${star.size}px`,
              backgroundColor: star.color,
              boxShadow: star.glow ? `0 0 ${star.size * 3.2}px ${star.glow}` : undefined,
              animationDuration: star.duration,
              animationDelay: star.delay,
            }}
          />
        ))}
      </div>

      {/* Tier 3: 8 Four-Pointed Starbursts ✦ (Imperial Gold #F5C96B & Starlight #FAF7F2) */}
      <div className="absolute inset-0">
        {COMPASS_STARS.map((star, idx) => (
          <svg
            key={`compass-${idx}`}
            viewBox="0 0 24 24"
            className="cosmic-compass-star absolute"
            style={{
              left: star.x,
              top: star.y,
              width: `${star.size}px`,
              height: `${star.size}px`,
              animationDuration: star.duration,
              animationDelay: star.delay,
            }}
          >
            <circle cx="12" cy="12" r="8" fill={star.color} fillOpacity="0.2" />
            <path
              d="M12 1.5 L13.8 9.2 L22.5 12 L13.8 14.8 L12 22.5 L10.2 14.8 L1.5 12 L10.2 9.2 Z"
              fill={star.color}
            />
          </svg>
        ))}
      </div>

      {/* Occasional Delicate Shooting Star Trails */}
      <div className="cosmic-meteor cosmic-meteor-1" style={{ top: '14%', right: '18%' }} />
      <div className="cosmic-meteor cosmic-meteor-2" style={{ top: '52%', right: '10%' }} />

      {/* PRIMARY CENTRAL ROTATING EASTERN ZIWEI ASTROLABE (Imperial Gold #E5C17B & Amethyst #A78BFA) */}
      <div className="absolute left-1/2 top-[40%] -translate-x-1/2 -translate-y-1/2 w-[520px] h-[520px] sm:w-[1100px] sm:h-[1100px]">
        {/* Layer 1: Outer Twelve Earthly Branches + 72 Pentad Ticks (Clockwise) */}
        <svg
          viewBox="-450 -450 900 900"
          fill="none"
          className="absolute inset-0 w-full h-full celestial-spin-slow"
        >
          <circle cx="0" cy="0" r="432" stroke="#A78BFA" strokeWidth="1" strokeOpacity="0.24" strokeDasharray="3 7" />
          <circle cx="0" cy="0" r="416" stroke="#E5C17B" strokeWidth="1.15" strokeOpacity="0.32" />
          <circle cx="0" cy="0" r="368" stroke="#A78BFA" strokeWidth="0.9" strokeOpacity="0.26" />
          <circle cx="0" cy="0" r="358" stroke="#E5C17B" strokeWidth="0.75" strokeOpacity="0.3" strokeDasharray="2 10" />

          {/* 72 subtle degree ticks (七十二候) */}
          {Array.from({ length: 72 }).map((_, i) => {
            const deg = i * 5;
            const isMajor = i % 6 === 0;
            const isMid = i % 3 === 0;
            return (
              <line
                key={`tick-${i}`}
                x1="0"
                y1={-416}
                x2="0"
                y2={isMajor ? -368 : isMid ? -403 : -409}
                stroke={isMajor ? '#E5C17B' : '#A78BFA'}
                strokeWidth={isMajor ? 1.1 : 0.75}
                strokeOpacity={isMajor ? 0.34 : 0.24}
                transform={`rotate(${deg})`}
              />
            );
          })}

          {/* Twelve Earthly Branches + Traditional Cloud Crest */}
          {EARTHLY_BRANCHES.map((branch, idx) => {
            const deg = idx * 30 + 15;
            return (
              <g key={branch} transform={`rotate(${deg})`}>
                <text
                  x="0"
                  y="-386"
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="#E5C17B"
                  fillOpacity="0.36"
                  fontSize="17"
                  fontFamily="var(--font-serif)"
                  letterSpacing="0.06em"
                >
                  {branch}
                </text>
                <g transform="rotate(15)">
                  <path
                    d="M-8 -424 C-6 -429, -2 -429, 0 -425 C2 -429, 6 -429, 8 -424"
                    stroke="#A78BFA"
                    strokeWidth="1"
                    strokeOpacity="0.3"
                    strokeLinecap="round"
                  />
                  <circle cx="0" cy="-421" r="1.4" fill="#E5C17B" fillOpacity="0.36" />
                </g>
              </g>
            );
          })}
        </svg>

        {/* Layer 2: Middle Bagua Trigrams + Ten Heavenly Stems (Counter-Clockwise) */}
        <svg
          viewBox="-450 -450 900 900"
          fill="none"
          className="absolute inset-0 w-full h-full celestial-spin-reverse"
        >
          <circle cx="0" cy="0" r="326" stroke="#A78BFA" strokeWidth="1" strokeOpacity="0.26" />
          <circle cx="0" cy="0" r="312" stroke="#E5C17B" strokeWidth="1.2" strokeDasharray="12 6 3 6" strokeOpacity="0.34" />
          <circle cx="0" cy="0" r="248" stroke="#A78BFA" strokeWidth="0.95" strokeOpacity="0.28" />

          {BAGUA_TRIGRAMS.map((trigram, idx) => {
            const deg = idx * 45;
            return (
              <g key={trigram.name} transform={`rotate(${deg})`}>
                <TrigramBars lines={trigram.lines} />
                <g transform="rotate(22.5)">
                  <path
                    d="M0 -286 L4.5 -278 L0 -270 L-4.5 -278 Z"
                    stroke="#A78BFA"
                    strokeWidth="0.9"
                    strokeOpacity="0.3"
                  />
                  <circle cx="0" cy="-278" r="1.3" fill="#E5C17B" fillOpacity="0.38" />
                </g>
              </g>
            );
          })}

          {HEAVENLY_STEMS.map((stem, idx) => {
            const deg = idx * 36;
            return (
              <g key={stem} transform={`rotate(${deg})`}>
                <text
                  x="0"
                  y="-226"
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="#E5C17B"
                  fillOpacity="0.34"
                  fontSize="13.5"
                  fontFamily="var(--font-serif)"
                >
                  {stem}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Layer 3: Inner Constellation Star-Chart (Big Dipper + Southern Dipper + Armillary Orbits) */}
        <svg
          viewBox="-450 -450 900 900"
          fill="none"
          className="absolute inset-0 w-full h-full celestial-spin-inner"
        >
          <circle cx="0" cy="0" r="204" stroke="#E5C17B" strokeWidth="0.85" strokeDasharray="4 6" strokeOpacity="0.32" />
          <circle cx="0" cy="0" r="152" stroke="#A78BFA" strokeWidth="0.85" strokeOpacity="0.28" />

          {/* Armillary Meridian Orbits */}
          <ellipse
            cx="0"
            cy="0"
            rx="196"
            ry="88"
            stroke="#A78BFA"
            strokeWidth="0.85"
            strokeOpacity="0.26"
            transform="rotate(28)"
          />
          <ellipse
            cx="0"
            cy="0"
            rx="196"
            ry="88"
            stroke="#E5C17B"
            strokeWidth="0.75"
            strokeOpacity="0.28"
            transform="rotate(-32)"
          />

          {/* Big Dipper (北斗七星) Constellation Path */}
          <polyline
            points="-132,-76 -92,-94 -52,-86 -18,-62 12,-82 44,-54 24,-18 -18,-62"
            stroke="#E5C17B"
            strokeWidth="1"
            strokeOpacity="0.36"
            strokeLinejoin="round"
          />
          {[
            [-132, -76],
            [-92, -94],
            [-52, -86],
            [-18, -62],
            [12, -82],
            [44, -54],
            [24, -18],
          ].map(([cx, cy], idx) => (
            <g key={`dipper-${idx}`}>
              <circle cx={cx} cy={cy} r={idx === 0 || idx === 3 ? 3 : 2.3} fill="#E5C17B" fillOpacity="0.45" />
              <circle cx={cx} cy={cy} r={6} stroke="#A78BFA" strokeWidth="0.6" strokeOpacity="0.32" />
            </g>
          ))}

          {/* Southern Dipper (南斗六星) Constellation Path */}
          <polyline
            points="92,118 118,86 102,48 64,60 44,96 72,126"
            stroke="#A78BFA"
            strokeWidth="0.95"
            strokeOpacity="0.32"
            strokeLinejoin="round"
          />
          {[
            [92, 118],
            [118, 86],
            [102, 48],
            [64, 60],
            [44, 96],
            [72, 126],
          ].map(([cx, cy], idx) => (
            <circle key={`south-${idx}`} cx={cx} cy={cy} r="2.2" fill="#E5C17B" fillOpacity="0.38" />
          ))}

          {/* Cardinal Four-Pointed Stars */}
          {[0, 90, 180, 270].map((deg) => (
            <g key={`cardinal-${deg}`} transform={`rotate(${deg})`}>
              <path
                d="M0 -213 L2.6 -206 L9.5 -204 L2.6 -202 L0 -195 L-2.6 -202 L-9.5 -204 L-2.6 -206 Z"
                fill={deg === 0 || deg === 180 ? '#E5C17B' : '#A78BFA'}
                fillOpacity="0.38"
              />
            </g>
          ))}

          {/* Crescent Moon on orbit */}
          <path
            d="M-158 104 a11 11 0 1 0 9 17.5 a8.8 8.8 0 1 1 -9 -17.5 Z"
            fill="#E5C17B"
            fillOpacity="0.36"
          />
        </svg>
      </div>

      {/* TOP-RIGHT CORNER TRADITIONAL CLOUD-WHEEL ORNAMENT */}
      <svg
        viewBox="-160 -160 320 320"
        fill="none"
        className="hidden sm:block absolute -top-24 -right-24 w-64 h-64 sm:w-80 sm:h-80 celestial-spin-reverse"
      >
        <circle cx="0" cy="0" r="146" stroke="#A78BFA" strokeWidth="1" strokeOpacity="0.22" strokeDasharray="6 6" />
        <circle cx="0" cy="0" r="126" stroke="#E5C17B" strokeWidth="0.9" strokeOpacity="0.28" />
        <circle cx="0" cy="0" r="96" stroke="#A78BFA" strokeWidth="0.8" strokeOpacity="0.24" />
        {Array.from({ length: 12 }).map((_, idx) => (
          <g key={`tr-${idx}`} transform={`rotate(${idx * 30})`}>
            <path
              d="M-9 -134 C-6 -141, 0 -141, 0 -135 C0 -141, 6 -141, 9 -134"
              stroke="#E5C17B"
              strokeOpacity="0.28"
              strokeWidth="1.05"
              strokeLinecap="round"
            />
            <line x1="0" y1="-96" x2="0" y2="-126" stroke="#A78BFA" strokeOpacity="0.22" strokeWidth="0.75" />
          </g>
        ))}
      </svg>

      {/* BOTTOM-LEFT CORNER TRADITIONAL STAR DIAL */}
      <svg
        viewBox="-160 -160 320 320"
        fill="none"
        className="hidden sm:block absolute -bottom-28 -left-24 w-72 h-72 sm:w-88 sm:h-88 celestial-spin-slow"
      >
        <circle cx="0" cy="0" r="148" stroke="#A78BFA" strokeWidth="1" strokeOpacity="0.24" />
        <circle cx="0" cy="0" r="134" stroke="#E5C17B" strokeWidth="1.35" strokeOpacity="0.3" strokeDasharray="10 5 2 5" />
        <circle cx="0" cy="0" r="102" stroke="#A78BFA" strokeWidth="0.85" strokeOpacity="0.22" strokeDasharray="2 6" />
        {Array.from({ length: 8 }).map((_, idx) => (
          <g key={`bl-${idx}`} transform={`rotate(${idx * 45})`}>
            <path
              d="M0 -116 L3 -108 L11 -105 L3 -102 L0 -94 L-3 -102 L-11 -105 L-3 -108 Z"
              fill="#E5C17B"
              fillOpacity="0.32"
            />
          </g>
        ))}
      </svg>
    </div>
  );
});
