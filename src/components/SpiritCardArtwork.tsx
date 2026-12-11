import React, { useState } from 'react';
import type { CelestialMotif, SpiritProfile } from '../lib/spiritPersonas';

interface SpiritCardArtworkProps {
  spirit: SpiritProfile;
  alt: string;
  compact?: boolean;
  className?: string;
}

function MotifGlyph({ motif, color }: { motif: CelestialMotif; color: string }) {
  switch (motif) {
    case 'canopy':
      return (
        <g stroke={color} fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M52 104 C62 76, 138 76, 148 104 Z" fill={color} fillOpacity="0.1" />
          <path d="M64 104 Q100 94 136 104" />
          <line x1="100" y1="68" x2="100" y2="162" />
          <circle cx="100" cy="65" r="4" fill={color} fillOpacity="0.28" />
          <path d="M62 104 L62 119 M138 104 L138 119" strokeDasharray="2 2" />
          <circle cx="62" cy="122" r="2.2" fill={color} />
          <circle cx="138" cy="122" r="2.2" fill={color} />
        </g>
      );
    case 'lantern':
      return (
        <g stroke={color} fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <line x1="100" y1="64" x2="100" y2="82" />
          <rect x="82" y="82" width="36" height="48" rx="14" fill={color} fillOpacity="0.11" />
          <line x1="88" y1="82" x2="112" y2="82" strokeWidth="2.2" />
          <line x1="88" y1="130" x2="112" y2="130" strokeWidth="2.2" />
          <circle cx="100" cy="106" r="7" fill={color} fillOpacity="0.22" />
          <path d="M100 130 L100 156 M93 134 L91 148 M107 134 L109 148" />
        </g>
      );
    case 'dipper':
      return (
        <g stroke={color} fill="none" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="100" cy="110" r="32" strokeDasharray="3 3" opacity="0.6" />
          <circle cx="100" cy="110" r="20" opacity="0.45" />
          <polyline points="68,122 82,115 95,118 106,108 110,94 126,95 124,111 106,108" />
          {[
            [68, 122],
            [82, 115],
            [95, 118],
            [106, 108],
            [110, 94],
            [126, 95],
            [124, 111],
          ].map(([cx, cy], idx) => (
            <circle key={idx} cx={cx} cy={cy} r="2.6" fill={color} />
          ))}
        </g>
      );
    case 'sword':
      return (
        <g stroke={color} fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M100 62 L106 124 L100 132 L94 124 Z" fill={color} fillOpacity="0.12" />
          <line x1="100" y1="68" x2="100" y2="128" opacity="0.7" />
          <path d="M84 128 Q100 122 116 128" strokeWidth="2.2" />
          <line x1="100" y1="128" x2="100" y2="152" strokeWidth="2.2" />
          <circle cx="100" cy="156" r="4" fill={color} fillOpacity="0.25" />
          <path d="M84 96 C70 92, 66 108, 78 114" opacity="0.55" />
          <path d="M116 96 C130 92, 134 108, 122 114" opacity="0.55" />
        </g>
      );
    case 'scroll':
      return (
        <g stroke={color} fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <rect x="74" y="76" width="52" height="68" rx="4" fill={color} fillOpacity="0.09" />
          <line x1="68" y1="76" x2="132" y2="76" strokeWidth="2.4" />
          <line x1="68" y1="144" x2="132" y2="144" strokeWidth="2.4" />
          <line x1="86" y1="90" x2="86" y2="130" opacity="0.65" />
          <line x1="100" y1="88" x2="100" y2="132" opacity="0.85" />
          <line x1="114" y1="92" x2="114" y2="126" opacity="0.65" />
        </g>
      );
    case 'lotus':
      return (
        <g stroke={color} fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M100 72 C112 90, 112 114, 100 130 C88 114, 88 90, 100 72 Z" fill={color} fillOpacity="0.14" />
          <path d="M100 128 C78 122, 68 102, 74 86 C86 94, 94 108, 100 128 Z" fill={color} fillOpacity="0.08" />
          <path d="M100 128 C122 122, 132 102, 126 86 C114 94, 106 108, 100 128 Z" fill={color} fillOpacity="0.08" />
          <path d="M68 122 Q100 142 132 122" />
          <line x1="100" y1="132" x2="100" y2="156" />
        </g>
      );
    case 'cloudsteed':
      return (
        <g stroke={color} fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M64 114 C72 86, 98 78, 126 84 C112 96, 112 108, 134 110 C116 126, 86 130, 64 114 Z" fill={color} fillOpacity="0.1" />
          <path d="M58 128 C78 118, 118 122, 142 112" />
          <path d="M72 138 C94 130, 120 134, 138 126" opacity="0.65" />
          <circle cx="112" cy="92" r="2.2" fill={color} />
        </g>
      );
    case 'ruyi':
      return (
        <g stroke={color} fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path
            d="M84 88 C78 74, 94 66, 102 74 C112 66, 126 76, 118 90 C112 98, 104 98, 100 104 C96 118, 92 134, 84 152"
            fill={color}
            fillOpacity="0.1"
          />
          <path d="M98 100 C94 116, 88 134, 80 150" />
          <circle cx="101" cy="84" r="5" fill={color} fillOpacity="0.18" />
          <path d="M84 152 L78 162 M84 152 L90 162" opacity="0.65" />
        </g>
      );
    case 'seal':
      return (
        <g stroke={color} fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M90 88 C90 74, 110 74, 110 88" />
          <rect x="74" y="88" width="52" height="48" rx="6" fill={color} fillOpacity="0.11" />
          <rect x="81" y="95" width="38" height="34" rx="3" strokeDasharray="3 2" opacity="0.7" />
          <line x1="74" y1="146" x2="126" y2="146" opacity="0.6" />
        </g>
      );
    case 'phoenix':
      return (
        <g stroke={color} fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M100 116 C78 112, 64 94, 68 78 C80 86, 92 98, 100 116 Z" fill={color} fillOpacity="0.11" />
          <path d="M100 116 C122 112, 136 94, 132 78 C120 86, 108 98, 100 116 Z" fill={color} fillOpacity="0.11" />
          <path d="M100 72 C104 88, 104 118, 100 152" />
          <path d="M100 124 C90 136, 86 146, 82 156" opacity="0.7" />
          <path d="M100 124 C110 136, 114 146, 118 156" opacity="0.7" />
          <circle cx="100" cy="70" r="3" fill={color} />
        </g>
      );
    case 'gourd':
      return (
        <g stroke={color} fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M100 66 C100 72, 106 74, 106 78" />
          <path
            d="M100 78 C88 78, 84 94, 92 104 C78 112, 76 144, 100 148 C124 144, 122 112, 108 104 C116 94, 112 78, 100 78 Z"
            fill={color}
            fillOpacity="0.11"
          />
          <path d="M90 104 Q100 109 110 104" strokeWidth="2" />
          <path d="M108 104 C118 108, 122 116, 126 126" opacity="0.7" />
        </g>
      );
    case 'crown':
      return (
        <g stroke={color} fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M68 122 L76 86 L92 102 L100 76 L108 102 L124 86 L132 122 Z" fill={color} fillOpacity="0.12" />
          <rect x="68" y="122" width="64" height="12" rx="3" fill={color} fillOpacity="0.08" />
          <circle cx="100" cy="72" r="3" fill={color} />
          <circle cx="76" cy="82" r="2.2" fill={color} />
          <circle cx="124" cy="82" r="2.2" fill={color} />
          <line x1="76" y1="134" x2="76" y2="152" strokeDasharray="2 2" opacity="0.7" />
          <line x1="124" y1="134" x2="124" y2="152" strokeDasharray="2 2" opacity="0.7" />
        </g>
      );
    case 'vault':
      return (
        <g stroke={color} fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <polygon points="100,74 134,94 134,132 100,152 66,132 66,94" fill={color} fillOpacity="0.1" />
          <polygon points="100,86 122,99 122,127 100,140 78,127 78,99" opacity="0.65" />
          <rect x="92" y="105" width="16" height="16" rx="2" fill={color} fillOpacity="0.22" />
        </g>
      );
    case 'tiger':
      return (
        <g stroke={color} fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M72 86 L82 72 L92 84 L108 84 L118 72 L128 86 L124 128 L100 144 L76 128 Z" fill={color} fillOpacity="0.1" />
          <path d="M90 94 L110 94 M94 102 L106 102 M100 90 L100 108" strokeWidth="1.8" />
          <circle cx="88" cy="112" r="2.2" fill={color} />
          <circle cx="112" cy="112" r="2.2" fill={color} />
          <path d="M92 126 Q100 132 108 126" opacity="0.8" />
        </g>
      );
    case 'net':
      return (
        <g stroke={color} fill="none" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="100" cy="110" r="32" fill={color} fillOpacity="0.08" />
          <circle cx="100" cy="110" r="19" strokeDasharray="3 3" opacity="0.7" />
          <path d="M68 110 L132 110 M100 78 L100 142 M77 87 L123 133 M123 87 L77 133" opacity="0.6" />
          <circle cx="100" cy="110" r="4" fill={color} fillOpacity="0.32" />
        </g>
      );
    case 'mirror':
      return (
        <g stroke={color} fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="100" cy="106" r="30" fill={color} fillOpacity="0.09" />
          <circle cx="100" cy="106" r="22" opacity="0.55" />
          <path d="M90 96 L108 114 M94 92 L112 110" opacity="0.45" />
          <path d="M88 136 L112 136 M94 136 L90 152 L110 152 L106 136" />
        </g>
      );
    case 'bell':
      return (
        <g stroke={color} fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <line x1="100" y1="68" x2="100" y2="80" />
          <path d="M82 128 C82 96, 88 82, 100 82 C112 82, 118 96, 118 128 Z" fill={color} fillOpacity="0.1" />
          <line x1="76" y1="128" x2="124" y2="128" strokeWidth="2" />
          <circle cx="100" cy="136" r="3.5" fill={color} fillOpacity="0.35" />
          <path d="M74 106 Q68 112 74 118 M126 106 Q132 112 126 118" opacity="0.55" />
        </g>
      );
    case 'jade':
    default:
      return (
        <g stroke={color} fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="100" cy="110" r="30" fill={color} fillOpacity="0.1" />
          <circle cx="100" cy="110" r="11" fill="#FAF8F2" />
          <circle cx="100" cy="110" r="21" strokeDasharray="3 3" opacity="0.65" />
          <line x1="100" y1="64" x2="100" y2="80" />
          <path d="M100 140 L100 160 M93 144 L91 156 M107 144 L109 156" opacity="0.75" />
        </g>
      );
  }
}

/**
 * Renders either the dedicated Song-Dynasty gongbi painted celestial deity
 * or a cohesive museum-grade Song Celestial Talisman Scroll SVG for the 58-card library.
 */
export function SpiritCardArtwork({
  spirit,
  alt,
  compact = false,
  className = '',
}: SpiritCardArtworkProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (spirit.image && !imgFailed) {
    return (
      <img
        src={spirit.image}
        alt={alt}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`w-full h-full object-contain mix-blend-multiply ${className}`}
      />
    );
  }

  const isRare = spirit.rarityTier === 'rare' || spirit.rarityTier === 'legendary';
  const strokeColor = spirit.accentColor;

  if (compact) {
    return (
      <svg
        viewBox="0 0 120 160"
        className={`w-full h-full ${className}`}
        role="img"
        aria-label={alt}
      >
        <rect width="120" height="160" fill="#FAF8F2" />
        <circle cx="60" cy="70" r="38" fill={spirit.haloTint} />
        <circle cx="60" cy="70" r="38" fill="none" stroke={strokeColor} strokeOpacity="0.38" strokeWidth="1.2" />
        <text
          x="60"
          y="82"
          textAnchor="middle"
          fontSize="36"
          fontFamily="'Noto Serif SC', 'Noto Serif TC', serif"
          fontWeight="600"
          fill={strokeColor}
        >
          {spirit.sealChar}
        </text>
        <path
          d="M22 128 C34 118, 48 124, 60 120 C72 116, 86 124, 98 128"
          fill="none"
          stroke={strokeColor}
          strokeOpacity="0.45"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 200 266"
      className={`w-full h-full ${className}`}
      role="img"
      aria-label={alt}
    >
      <defs>
        <radialGradient id={`halo-${spirit.id}`} cx="50%" cy="42%" r="48%">
          <stop offset="0%" stopColor={strokeColor} stopOpacity={isRare ? '0.24' : '0.18'} />
          <stop offset="72%" stopColor={strokeColor} stopOpacity="0.06" />
          <stop offset="100%" stopColor="#FAF8F2" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Warm Song Xuan Paper Canvas */}
      <rect width="200" height="266" fill="#FAF8F2" />

      {/* Subtle Double Classical Scroll Frame */}
      <rect
        x="8"
        y="8"
        width="184"
        height="250"
        rx="10"
        fill="none"
        stroke={strokeColor}
        strokeOpacity={isRare ? '0.38' : '0.24'}
        strokeWidth="1"
      />
      <rect
        x="13"
        y="13"
        width="174"
        height="240"
        rx="7"
        fill="none"
        stroke={strokeColor}
        strokeOpacity="0.14"
        strokeWidth="0.75"
      />

      {/* Luminous Constellation Moon Halo */}
      <circle cx="100" cy="110" r="64" fill={`url(#halo-${spirit.id})`} />
      <circle
        cx="100"
        cy="110"
        r="54"
        fill="none"
        stroke={strokeColor}
        strokeOpacity="0.34"
        strokeWidth="1"
      />
      <circle
        cx="100"
        cy="110"
        r="48"
        fill="none"
        stroke={strokeColor}
        strokeOpacity="0.2"
        strokeWidth="0.8"
        strokeDasharray="2.5 3.5"
      />

      {/* Delicate Constellation Lines inside Halo */}
      <g stroke={strokeColor} strokeOpacity="0.32" strokeWidth="0.7" fill={strokeColor} fillOpacity="0.55">
        <polyline points="62,78 76,68 92,72" fill="none" />
        <polyline points="114,66 130,74 140,88" fill="none" />
        <circle cx="62" cy="78" r="1.4" />
        <circle cx="76" cy="68" r="1.6" />
        <circle cx="92" cy="72" r="1.2" />
        <circle cx="114" cy="66" r="1.4" />
        <circle cx="130" cy="74" r="1.6" />
        <circle cx="140" cy="88" r="1.2" />
      </g>

      {/* Flowing Celestial Silk Ribbons (仙袂飄帶) */}
      <path
        d="M28 118 C44 92, 62 96, 70 112 C48 134, 34 152, 46 178"
        fill="none"
        stroke={strokeColor}
        strokeOpacity="0.35"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M172 118 C156 92, 138 96, 130 112 C152 134, 166 152, 154 178"
        fill="none"
        stroke={strokeColor}
        strokeOpacity="0.35"
        strokeWidth="1.5"
        strokeLinecap="round"
      />

      {/* Center Sacred Celestial Artifact Motif */}
      <MotifGlyph motif={spirit.motif} color={strokeColor} />

      {/* Classical Cinnabar Seal Badge on Upper Right */}
      <g transform="translate(148, 22)">
        <rect
          x="0"
          y="0"
          width="26"
          height="26"
          rx="5"
          fill={isRare ? '#B25749' : strokeColor}
          fillOpacity="0.92"
        />
        <text
          x="13"
          y="18.5"
          textAnchor="middle"
          fontSize="14"
          fontFamily="'Noto Serif SC', 'Noto Serif TC', serif"
          fontWeight="600"
          fill="#FCFBF8"
        >
          {spirit.sealChar}
        </text>
      </g>

      {/* Subtle Vertical Seal Label on Upper Left */}
      <text
        x="28"
        y="34"
        fontSize="8"
        letterSpacing="1.8"
        fontFamily="'IBM Plex Mono', monospace"
        fill={strokeColor}
        fillOpacity="0.65"
      >
        {isRare ? 'RARE' : 'STAR'}
      </text>

      {/* Swirling Song Auspicious Clouds (祥雲) at Footer */}
      <g fill="none" stroke={strokeColor} strokeOpacity="0.42" strokeWidth="1.3" strokeLinecap="round">
        <path d="M24 212 C34 200, 50 202, 58 210 C68 198, 92 198, 102 210 C114 200, 134 202, 144 212 C154 204, 168 206, 176 214" />
        <path d="M38 224 C54 216, 74 222, 94 218 C116 214, 138 224, 162 220" strokeOpacity="0.28" />
      </g>

      {/* Tiny Resting Spirit Cat Silhouette on Right Cloud */}
      <g transform="translate(132, 186)" fill={strokeColor} fillOpacity="0.16" stroke={strokeColor} strokeOpacity="0.58" strokeWidth="1.15" strokeLinejoin="round">
        <path d="M8 22 C6 15, 9 10, 13 9 L12 4 L16 7 C18 7, 20 7, 22 7 L26 4 L25 9 C28 11, 29 16, 26 22 C24 24, 10 24, 8 22 Z" />
        <path d="M26 20 C31 19, 33 15, 31 12" fill="none" strokeLinecap="round" />
      </g>

      {/* Bottom Classical Calligraphic Name */}
      <text
        x="100"
        y="243"
        textAnchor="middle"
        fontSize="13.5"
        letterSpacing="2.4"
        fontFamily="'Noto Serif SC', 'Noto Serif TC', serif"
        fontWeight="600"
        fill="#35322D"
      >
        {spirit.copy['zh-TW'].name}
      </text>
    </svg>
  );
}
