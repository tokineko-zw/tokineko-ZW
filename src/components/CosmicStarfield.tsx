import React, { useMemo } from 'react';

interface StarSpec {
  id: number;
  x: number;
  y: number;
  size: number;
  color: string;
  glow: string;
  duration: number;
  delay: number;
  bright: boolean;
}

interface SparkleSpec {
  id: number;
  x: number;
  y: number;
  size: number;
  color: string;
  duration: number;
  delay: number;
}

// Deterministic pseudo-random generator (zero hydration mismatch or jitter on re-render)
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const STAR_PALETTE = [
  { color: '#FFFDF8', glow: 'rgba(255, 250, 238, 0.72)' }, // Starlight ivory
  { color: '#F6E2B8', glow: 'rgba(240, 206, 138, 0.75)' }, // Antique celestial gold
  { color: '#DCE6FF', glow: 'rgba(184, 206, 255, 0.68)' }, // Pale sapphire star
  { color: '#E6DCFA', glow: 'rgba(205, 188, 245, 0.65)' }, // Soft twilight violet
];

// Curated 4-point celestial compass stars framed along the cosmic perimeter & zenith
const COMPASS_SPARKLES: SparkleSpec[] = [
  { id: 1, x: 7.5, y: 11, size: 15, color: '#F6E2B8', duration: 4.6, delay: 0.4 },
  { id: 2, x: 91.5, y: 14, size: 17, color: '#FFFDF8', duration: 5.4, delay: 1.8 },
  { id: 3, x: 24, y: 6.5, size: 11, color: '#DCE6FF', duration: 6.2, delay: 2.9 },
  { id: 4, x: 76, y: 8.5, size: 13, color: '#F6E2B8', duration: 4.9, delay: 0.9 },
  { id: 5, x: 4.5, y: 42, size: 13, color: '#E6DCFA', duration: 5.8, delay: 3.1 },
  { id: 6, x: 94.5, y: 39, size: 14, color: '#F6E2B8', duration: 4.3, delay: 1.2 },
  { id: 7, x: 11, y: 74, size: 14, color: '#FFFDF8', duration: 5.7, delay: 2.2 },
  { id: 8, x: 89, y: 71, size: 16, color: '#DCE6FF', duration: 6.0, delay: 0.6 },
  { id: 9, x: 52, y: 18, size: 10, color: '#F6E2B8', duration: 5.1, delay: 3.7 },
  { id: 10, x: 64, y: 88, size: 12, color: '#E6DCFA', duration: 4.8, delay: 1.5 },
];

export const CosmicStarfield = React.memo(function CosmicStarfield() {
  const stars = useMemo<StarSpec[]>(() => {
    const rand = mulberry32(20260419);
    const list: StarSpec[] = [];

    // 84 distant micro stars + 28 brighter mid-tier twinkling stars
    const total = 112;
    for (let i = 0; i < total; i++) {
      const bright = i >= 84;
      const tone = STAR_PALETTE[Math.floor(rand() * STAR_PALETTE.length)];
      const size = bright ? 1.9 + rand() * 1.35 : 0.95 + rand() * 1.1;
      list.push({
        id: i,
        x: +(rand() * 99.2 + 0.4).toFixed(2),
        y: +(rand() * 98.8 + 0.6).toFixed(2),
        size: +size.toFixed(2),
        color: tone.color,
        glow: tone.glow,
        duration: +(bright ? 2.8 + rand() * 3.4 : 3.2 + rand() * 4.8).toFixed(2),
        delay: +(rand() * 6.5).toFixed(2),
        bright,
      });
    }
    return list;
  }, []);

  return (
    <div
      aria-hidden="true"
      className="cosmic-starfield fixed inset-0 pointer-events-none z-0 overflow-hidden select-none no-print"
    >
      {/* Layer 1: Deep Space Nebula Atmospheric Washes (subtle observatory twilight, zero neon) */}
      <div
        className="cosmic-nebula-drift absolute -top-[18%] -left-[12%] w-[68vw] h-[58vh] rounded-full opacity-75"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(61, 74, 152, 0.28) 0%, rgba(35, 42, 92, 0.12) 48%, transparent 74%)',
        }}
      />
      <div
        className="cosmic-nebula-drift-alt absolute top-[12%] -right-[14%] w-[62vw] h-[56vh] rounded-full opacity-70"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(102, 72, 146, 0.22) 0%, rgba(54, 42, 98, 0.1) 46%, transparent 74%)',
        }}
      />
      <div
        className="absolute bottom-[-18%] left-[18%] w-[64vw] h-[48vh] rounded-full opacity-65"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(196, 159, 98, 0.085) 0%, rgba(56, 67, 126, 0.14) 44%, transparent 74%)',
        }}
      />

      {/* Subtle Diagonal Milky Way Starlight Veil */}
      <div
        className="absolute inset-0 opacity-45"
        style={{
          background:
            'linear-gradient(124deg, transparent 14%, rgba(164, 178, 232, 0.055) 38%, rgba(226, 198, 142, 0.045) 52%, rgba(145, 124, 198, 0.05) 66%, transparent 86%)',
        }}
      />

      {/* Layer 2: Multi-Depth Twinkling Starfield (compositor-only opacity & transform) */}
      {stars.map((star) => (
        <span
          key={star.id}
          className={star.bright ? 'cosmic-star-bright' : 'cosmic-star-soft'}
          style={{
            position: 'absolute',
            left: `${star.x}%`,
            top: `${star.y}%`,
            width: `${star.size}px`,
            height: `${star.size}px`,
            borderRadius: '9999px',
            backgroundColor: star.color,
            boxShadow: star.bright
              ? `0 0 ${Math.round(star.size * 3.5)}px ${star.glow}, 0 0 ${Math.round(star.size * 1.4)}px ${star.color}`
              : `0 0 ${Math.round(star.size * 2.2)}px ${star.glow}`,
            animationDuration: `${star.duration}s`,
            animationDelay: `-${star.delay}s`,
          }}
        />
      ))}

      {/* Layer 3: Delicate 4-Point Celestial Diamond Stars */}
      {COMPASS_SPARKLES.map((sp) => (
        <svg
          key={sp.id}
          viewBox="0 0 24 24"
          fill="none"
          className="cosmic-compass-star"
          style={{
            position: 'absolute',
            left: `${sp.x}%`,
            top: `${sp.y}%`,
            width: `${sp.size}px`,
            height: `${sp.size}px`,
            animationDuration: `${sp.duration}s`,
            animationDelay: `-${sp.delay}s`,
          }}
        >
          <path
            d="M12 1.5 L13.8 10.2 L22.5 12 L13.8 13.8 L12 22.5 L10.2 13.8 L1.5 12 L10.2 10.2 Z"
            fill={sp.color}
            fillOpacity="0.92"
          />
          <circle cx="12" cy="12" r="2.2" fill="#FFFFFF" fillOpacity="0.88" />
        </svg>
      ))}

      {/* Layer 4: Occasional Subtle Shooting Stars */}
      <span
        className="cosmic-meteor cosmic-meteor-1"
        style={{
          top: '14%',
          left: '68%',
        }}
      />
      <span
        className="cosmic-meteor cosmic-meteor-2"
        style={{
          top: '32%',
          left: '26%',
        }}
      />
    </div>
  );
});
