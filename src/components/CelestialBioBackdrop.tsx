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

const AMBIENT_STARS: Array<{ x: number; y: number; r: number; delay: string; cinnabar?: boolean }> = [
  { x: 14, y: 12, r: 2.1, delay: '0s' },
  { x: 86, y: 16, r: 2.4, delay: '1.3s', cinnabar: true },
  { x: 11, y: 38, r: 1.8, delay: '2.6s' },
  { x: 91, y: 42, r: 2.0, delay: '0.8s' },
  { x: 18, y: 68, r: 2.3, delay: '3.1s', cinnabar: true },
  { x: 84, y: 74, r: 1.9, delay: '1.9s' },
  { x: 26, y: 88, r: 1.7, delay: '4.0s' },
  { x: 75, y: 90, r: 2.2, delay: '2.2s' },
  { x: 8, y: 54, r: 1.6, delay: '3.7s' },
  { x: 93, y: 58, r: 1.7, delay: '0.4s' },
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
              stroke="#8B795E"
              strokeWidth="2"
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
              stroke="#8B795E"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <line
              x1={2.8}
              y1={y}
              x2={12}
              y2={y}
              stroke="#8B795E"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </g>
        );
      })}
    </g>
  );
}

/**
 * Pure SVG + CSS GPU-composited rotating Eastern celestial astrolabe,
 * Bagua trigrams, Twelve Earthly Branches, Ten Heavenly Stems, constellations,
 * and traditional Song cloud / key-fret ornaments. Zero external image assets
 * for instant first paint on mobile and desktop.
 */
export function CelestialBioBackdrop() {
  return (
    <div
      className="fixed inset-0 z-0 pointer-events-none select-none overflow-hidden"
      aria-hidden="true"
    >
      {/* Soft radial mineral-gold & warm paper luminescence */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 24%, rgba(196, 165, 113, 0.14) 0%, rgba(178, 87, 73, 0.05) 36%, rgba(246, 243, 236, 0) 72%)',
        }}
      />

      {/* PRIMARY CENTRAL ROTATING ASTROLABE (3 counter-rotating rings) */}
      <div className="absolute left-1/2 top-[38%] -translate-x-1/2 -translate-y-1/2 w-[920px] h-[920px] sm:w-[1080px] sm:h-[1080px] opacity-[0.34] sm:opacity-[0.38]">
        {/* Layer 1: Outer Twelve Earthly Branches + 24 Solar Terms Dial (Clockwise) */}
        <svg
          viewBox="-450 -450 900 900"
          fill="none"
          className="absolute inset-0 w-full h-full celestial-spin-slow"
        >
          {/* Outer double architectural rings */}
          <circle cx="0" cy="0" r="432" stroke="#9B8A72" strokeWidth="1" strokeDasharray="3 7" />
          <circle cx="0" cy="0" r="416" stroke="#8F7E66" strokeWidth="1.15" />
          <circle cx="0" cy="0" r="368" stroke="#9B8A72" strokeWidth="0.9" strokeOpacity="0.8" />
          <circle cx="0" cy="0" r="358" stroke="#B25749" strokeWidth="0.7" strokeOpacity="0.45" strokeDasharray="2 10" />

          {/* 72 subtle degree ticks (pentads / 七十二候) */}
          {Array.from({ length: 72 }).map((_, i) => {
            const deg = i * 5;
            const isMajor = i % 6 === 0;
            const isMid = i % 3 === 0;
            return (
              <line
                key={`tick-${i}`}
                x1="0"
                y1={isMajor ? -416 : isMid ? -416 : -416}
                x2="0"
                y2={isMajor ? -368 : isMid ? -403 : -409}
                stroke={isMajor ? '#8F7E66' : '#A99A84'}
                strokeWidth={isMajor ? 1.1 : 0.75}
                strokeOpacity={isMajor ? 0.75 : 0.55}
                transform={`rotate(${deg})`}
              />
            );
          })}

          {/* Twelve Earthly Branches + Traditional Cloud Scroll Motifs */}
          {EARTHLY_BRANCHES.map((branch, idx) => {
            const deg = idx * 30 + 15;
            return (
              <g key={branch} transform={`rotate(${deg})`}>
                <text
                  x="0"
                  y="-386"
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="#6E5F4B"
                  fontSize="17"
                  fontFamily="var(--font-serif)"
                  letterSpacing="0.06em"
                >
                  {branch}
                </text>
                {/* Delicate Ruyi / Auspicious Cloud crest between branches */}
                <g transform="rotate(15)">
                  <path
                    d="M-8 -424 C-6 -429, -2 -429, 0 -425 C2 -429, 6 -429, 8 -424"
                    stroke="#B25749"
                    strokeWidth="1"
                    strokeOpacity="0.55"
                    strokeLinecap="round"
                  />
                  <circle cx="0" cy="-421" r="1.4" fill="#B25749" fillOpacity="0.6" />
                </g>
              </g>
            );
          })}
        </svg>

        {/* Layer 2: Middle Bagua Trigrams + Ten Heavenly Stems + Traditional Key-Fret Band (Counter-Clockwise) */}
        <svg
          viewBox="-450 -450 900 900"
          fill="none"
          className="absolute inset-0 w-full h-full celestial-spin-reverse"
        >
          <circle cx="0" cy="0" r="326" stroke="#8F7E66" strokeWidth="1" strokeOpacity="0.72" />
          <circle cx="0" cy="0" r="312" stroke="#B6955E" strokeWidth="1.2" strokeDasharray="12 6 3 6" strokeOpacity="0.65" />
          <circle cx="0" cy="0" r="248" stroke="#9B8A72" strokeWidth="0.95" strokeOpacity="0.75" />

          {/* Eight Trigrams + Four-Pointed Pole Stars */}
          {BAGUA_TRIGRAMS.map((trigram, idx) => {
            const deg = idx * 45;
            return (
              <g key={trigram.name} transform={`rotate(${deg})`}>
                <TrigramBars lines={trigram.lines} />
                {/* Subtle traditional diamond knot at 22.5° midpoint */}
                <g transform="rotate(22.5)">
                  <path
                    d="M0 -286 L4.5 -278 L0 -270 L-4.5 -278 Z"
                    stroke="#B25749"
                    strokeWidth="0.9"
                    strokeOpacity="0.58"
                  />
                  <circle cx="0" cy="-278" r="1.3" fill="#B25749" fillOpacity="0.55" />
                </g>
              </g>
            );
          })}

          {/* Ten Heavenly Stems inner ring */}
          {HEAVENLY_STEMS.map((stem, idx) => {
            const deg = idx * 36;
            return (
              <g key={stem} transform={`rotate(${deg})`}>
                <text
                  x="0"
                  y="-226"
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="#8B795E"
                  fontSize="13.5"
                  fontFamily="var(--font-serif)"
                  opacity="0.88"
                >
                  {stem}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Layer 3: Inner Constellation Star-Chart (Big Dipper + Lunar Phases + Armillary Arcs, Clockwise) */}
        <svg
          viewBox="-450 -450 900 900"
          fill="none"
          className="absolute inset-0 w-full h-full celestial-spin-inner"
        >
          <circle cx="0" cy="0" r="204" stroke="#9B8A72" strokeWidth="0.85" strokeDasharray="4 6" strokeOpacity="0.7" />
          <circle cx="0" cy="0" r="152" stroke="#B6955E" strokeWidth="0.8" strokeOpacity="0.55" />

          {/* Elliptical Armillary Meridian Orbits */}
          <ellipse
            cx="0"
            cy="0"
            rx="196"
            ry="88"
            stroke="#9B8A72"
            strokeWidth="0.8"
            strokeOpacity="0.45"
            transform="rotate(28)"
          />
          <ellipse
            cx="0"
            cy="0"
            rx="196"
            ry="88"
            stroke="#B25749"
            strokeWidth="0.7"
            strokeOpacity="0.34"
            transform="rotate(-32)"
          />

          {/* Big Dipper (北斗七星) Constellation Path */}
          <polyline
            points="-132,-76 -92,-94 -52,-86 -18,-62 12,-82 44,-54 24,-18 -18,-62"
            stroke="#8B795E"
            strokeWidth="0.95"
            strokeOpacity="0.7"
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
              <circle cx={cx} cy={cy} r={idx === 0 || idx === 3 ? 3 : 2.3} fill="#7B6A52" />
              <circle cx={cx} cy={cy} r={6} stroke="#B6955E" strokeWidth="0.6" strokeOpacity="0.45" />
            </g>
          ))}

          {/* Southern Dipper (南斗六星) Constellation Path */}
          <polyline
            points="92,118 118,86 102,48 64,60 44,96 72,126"
            stroke="#8B795E"
            strokeWidth="0.9"
            strokeOpacity="0.65"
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
            <circle key={`south-${idx}`} cx={cx} cy={cy} r="2.2" fill="#B25749" fillOpacity="0.68" />
          ))}

          {/* Cardinal Four-Pointed Celestial Stars + Crescent Moon */}
          {[0, 90, 180, 270].map((deg) => (
            <g key={`cardinal-${deg}`} transform={`rotate(${deg})`}>
              <path
                d="M0 -213 L2.6 -206 L9.5 -204 L2.6 -202 L0 -195 L-2.6 -202 L-9.5 -204 L-2.6 -206 Z"
                fill={deg === 0 || deg === 180 ? '#B25749' : '#8F7E66'}
                fillOpacity="0.72"
              />
            </g>
          ))}

          {/* Subtle Crescent Moon on orbit */}
          <path
            d="M-158 104 a11 11 0 1 0 9 17.5 a8.8 8.8 0 1 1 -9 -17.5 Z"
            fill="#B6955E"
            fillOpacity="0.72"
          />
        </svg>
      </div>

      {/* TOP-RIGHT CORNER TRADITIONAL CLOUD-WHEEL ORNAMENT (Slow Counter-Rotation) */}
      <svg
        viewBox="-160 -160 320 320"
        fill="none"
        className="absolute -top-24 -right-24 w-64 h-64 sm:w-80 sm:h-80 opacity-[0.26] celestial-spin-reverse"
      >
        <circle cx="0" cy="0" r="146" stroke="#9B8A72" strokeWidth="1" strokeDasharray="6 6" />
        <circle cx="0" cy="0" r="126" stroke="#8F7E66" strokeWidth="0.9" />
        <circle cx="0" cy="0" r="96" stroke="#B25749" strokeWidth="0.8" strokeOpacity="0.5" />
        {Array.from({ length: 12 }).map((_, idx) => (
          <g key={`tr-${idx}`} transform={`rotate(${idx * 30})`}>
            <path
              d="M-9 -134 C-6 -141, 0 -141, 0 -135 C0 -141, 6 -141, 9 -134"
              stroke="#8F7E66"
              strokeWidth="1.05"
              strokeLinecap="round"
            />
            <line x1="0" y1="-96" x2="0" y2="-126" stroke="#A99A84" strokeWidth="0.75" />
          </g>
        ))}
      </svg>

      {/* BOTTOM-LEFT CORNER TRADITIONAL KEY-FRET & STAR DIAL (Slow Clockwise Rotation) */}
      <svg
        viewBox="-160 -160 320 320"
        fill="none"
        className="absolute -bottom-28 -left-24 w-72 h-72 sm:w-88 sm:h-88 opacity-[0.24] celestial-spin-slow"
      >
        <circle cx="0" cy="0" r="148" stroke="#8F7E66" strokeWidth="1" />
        <circle cx="0" cy="0" r="134" stroke="#B6955E" strokeWidth="1.4" strokeDasharray="10 5 2 5" />
        <circle cx="0" cy="0" r="102" stroke="#9B8A72" strokeWidth="0.85" strokeDasharray="2 6" />
        {Array.from({ length: 8 }).map((_, idx) => (
          <g key={`bl-${idx}`} transform={`rotate(${idx * 45})`}>
            <path
              d="M0 -116 L3 -108 L11 -105 L3 -102 L0 -94 L-3 -102 L-11 -105 L-3 -108 Z"
              fill="#8B795E"
              fillOpacity="0.65"
            />
          </g>
        ))}
      </svg>

      {/* AMBIENT TWINKLING CELESTIAL STARS */}
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full"
      >
        {AMBIENT_STARS.map((star, idx) => (
          <g
            key={`amb-${idx}`}
            className="celestial-twinkle"
            style={{ animationDelay: star.delay }}
          >
            <circle
              cx={star.x}
              cy={star.y}
              r={star.r * 0.22}
              fill={star.cinnabar ? '#B25749' : '#9E8559'}
            />
          </g>
        ))}
      </svg>
    </div>
  );
}
