import React, { useState } from 'react';
import type { CelestialMotif, SpiritProfile } from '../lib/spiritPersonas';

interface SpiritCardArtworkProps {
  spirit: SpiritProfile;
  alt: string;
  compact?: boolean;
  className?: string;
}

const INK_BROWN = '#6B5544';
const INK_DEEP = '#4A3B30';
const GOLD_WARM = '#D8AE63';
const GOLD_SOFT = '#F3E2BA';
const PAPER_CREAM = '#FAF8F2';

function hashId(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Layered Song-Dynasty Gongbi mineral-watercolor artifact illustrations
 * (fine brown-ink outlines + soft translucent mineral washes) so cards without
 * raster artwork harmonize seamlessly with the painted celestial portraits.
 */
function GongbiMotif({
  motif,
  accent,
  secondary,
}: {
  motif: CelestialMotif;
  accent: string;
  secondary: string;
}) {
  switch (motif) {
    case 'canopy':
      return (
        <g stroke={INK_BROWN} strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
          {/* Silk imperial canopy dome */}
          <path d="M52 108 C64 72, 136 72, 148 108 Z" fill={accent} fillOpacity="0.24" />
          <path d="M68 106 C76 80, 124 80, 132 106 Z" fill={GOLD_SOFT} fillOpacity="0.55" />
          <path d="M52 108 Q76 100 100 108 Q124 100 148 108" fill={secondary} fillOpacity="0.3" />
          {/* Lotus finial & gilded shaft */}
          <line x1="100" y1="64" x2="100" y2="176" strokeWidth="2" stroke={INK_DEEP} />
          <circle cx="100" cy="63" r="5" fill={GOLD_WARM} />
          <path d="M94 74 Q100 66 106 74" fill={GOLD_SOFT} />
          {/* Hanging jade pendants & silk tassels */}
          <path d="M60 108 L60 128 M140 108 L140 128 M80 106 L80 120 M120 106 L120 120" strokeDasharray="2 1.5" />
          <circle cx="60" cy="131" r="3.2" fill={secondary} fillOpacity="0.6" />
          <circle cx="140" cy="131" r="3.2" fill={secondary} fillOpacity="0.6" />
          <path d="M58 134 L56 146 M60 134 L60 148 M62 134 L64 146" stroke={accent} strokeWidth="1" />
          <path d="M138 134 L136 146 M140 134 L140 148 M142 134 L144 146" stroke={accent} strokeWidth="1" />
        </g>
      );
    case 'lantern':
      return (
        <g stroke={INK_BROWN} strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
          <path d="M100 58 L100 78" strokeWidth="1.5" />
          <path d="M84 78 Q100 70 116 78 L112 84 L88 84 Z" fill={GOLD_WARM} fillOpacity="0.72" />
          {/* Glowing Xuan-silk lantern body */}
          <rect x="76" y="84" width="48" height="58" rx="18" fill={GOLD_SOFT} fillOpacity="0.75" />
          <path d="M88 84 C82 102, 82 124, 88 142 M112 84 C118 102, 118 124, 112 142" fill="none" strokeOpacity="0.55" />
          <circle cx="100" cy="113" r="14" fill={GOLD_WARM} fillOpacity="0.45" stroke="none" />
          <circle cx="100" cy="113" r="6" fill="#FFFDF4" fillOpacity="0.9" stroke="none" />
          {/* Decorative lotus band */}
          <path d="M84 142 L116 142 L112 148 L88 148 Z" fill={accent} fillOpacity="0.55" />
          {/* Silk tassel & jade bi */}
          <circle cx="100" cy="154" r="4" fill={secondary} fillOpacity="0.55" />
          <path d="M100 158 L100 176 M96 158 L93 173 M104 158 L107 173" stroke={accent} strokeWidth="1.15" />
        </g>
      );
    case 'dipper':
      return (
        <g stroke={INK_BROWN} strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
          {/* Celestial armillary rings */}
          <circle cx="100" cy="116" r="40" fill={accent} fillOpacity="0.09" />
          <circle cx="100" cy="116" r="32" fill="none" strokeDasharray="3 3" strokeOpacity="0.55" />
          <ellipse cx="100" cy="116" rx="40" ry="15" fill="none" stroke={accent} strokeOpacity="0.45" transform="rotate(-22 100 116)" />
          <ellipse cx="100" cy="116" rx="40" ry="15" fill="none" stroke={secondary} strokeOpacity="0.4" transform="rotate(28 100 116)" />
          {/* Big Dipper seven stars */}
          <polyline points="68,128 82,120 95,123 107,112 112,96 129,98 126,115 107,112" fill="none" stroke={GOLD_WARM} strokeWidth="1.5" />
          {[
            [68, 128],
            [82, 120],
            [95, 123],
            [107, 112],
            [112, 96],
            [129, 98],
            [126, 115],
          ].map(([cx, cy], idx) => (
            <g key={idx}>
              <circle cx={cx} cy={cy} r="5" fill={GOLD_WARM} fillOpacity="0.26" stroke="none" />
              <circle cx={cx} cy={cy} r="2.4" fill="#FFFDF6" stroke={INK_DEEP} strokeWidth="0.9" />
            </g>
          ))}
        </g>
      );
    case 'sword':
      return (
        <g stroke={INK_BROWN} strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
          {/* Flowing cloud-aura behind blade */}
          <path d="M74 96 C62 88, 60 110, 76 116 C64 126, 70 142, 84 136" fill={secondary} fillOpacity="0.22" />
          <path d="M126 96 C138 88, 140 110, 124 116 C136 126, 130 142, 116 136" fill={secondary} fillOpacity="0.22" />
          {/* Double-edged Song Jian blade */}
          <path d="M100 56 L108 134 L100 142 L92 134 Z" fill="#EFECE4" />
          <path d="M100 56 L108 134 L100 142 Z" fill={accent} fillOpacity="0.18" stroke="none" />
          <line x1="100" y1="62" x2="100" y2="136" strokeOpacity="0.65" />
          {/* Gilded Ruyi crossguard */}
          <path d="M80 138 Q90 130 100 136 Q110 130 120 138 Q110 145 100 142 Q90 145 80 138 Z" fill={GOLD_WARM} fillOpacity="0.72" />
          {/* Wrapped hilt & jade pommel */}
          <rect x="96.5" y="142" width="7" height="22" rx="2" fill={accent} fillOpacity="0.48" />
          <circle cx="100" cy="168" r="5" fill={GOLD_SOFT} />
          <path d="M100 173 L95 186 M100 173 L105 186" stroke={accent} strokeWidth="1.1" />
        </g>
      );
    case 'scroll':
      return (
        <g stroke={INK_BROWN} strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
          {/* Unfurled Song landscape scroll */}
          <rect x="70" y="76" width="60" height="82" rx="3" fill="#FBF8EE" />
          <rect x="70" y="76" width="60" height="10" fill={accent} fillOpacity="0.28" />
          <rect x="70" y="148" width="60" height="10" fill={accent} fillOpacity="0.28" />
          {/* Jade scroll rollers */}
          <rect x="62" y="72" width="76" height="6" rx="3" fill={GOLD_WARM} fillOpacity="0.68" />
          <rect x="62" y="156" width="76" height="6" rx="3" fill={GOLD_WARM} fillOpacity="0.68" />
          {/* Delicate Song misty mountain ink wash inside scroll */}
          <path d="M74 136 Q86 112 98 124 Q112 104 126 136 Z" fill={secondary} fillOpacity="0.34" stroke="none" />
          <path d="M74 142 Q92 124 106 132 Q118 122 126 142 Z" fill={accent} fillOpacity="0.26" stroke="none" />
          {/* Bamboo brush resting diagonally */}
          <path d="M114 96 L142 152" stroke={INK_DEEP} strokeWidth="2.4" />
          <path d="M114 96 L109 86 Q114 84 118 93 Z" fill={INK_DEEP} />
        </g>
      );
    case 'lotus':
      return (
        <g stroke={INK_BROWN} strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
          {/* Outer lotus petals */}
          <path d="M100 136 C74 134, 60 112, 66 94 C80 100, 92 114, 100 136 Z" fill={accent} fillOpacity="0.2" />
          <path d="M100 136 C126 134, 140 112, 134 94 C120 100, 108 114, 100 136 Z" fill={accent} fillOpacity="0.2" />
          <path d="M100 134 C80 124, 76 96, 86 80 C94 94, 98 112, 100 134 Z" fill={accent} fillOpacity="0.32" />
          <path d="M100 134 C120 124, 124 96, 114 80 C106 94, 102 112, 100 134 Z" fill={accent} fillOpacity="0.32" />
          {/* Center luminous lotus bud */}
          <path d="M100 68 C114 88, 114 116, 100 136 C86 116, 86 88, 100 68 Z" fill="#FDF3EA" />
          <path d="M100 68 C108 86, 108 112, 100 130 C92 112, 92 86, 100 68 Z" fill={accent} fillOpacity="0.24" stroke="none" />
          {/* Celadon lotus leaf & golden stamens */}
          <path d="M64 138 Q100 156 136 138 Q116 144 100 144 Q84 144 64 138 Z" fill={secondary} fillOpacity="0.42" />
          <line x1="100" y1="144" x2="100" y2="174" strokeWidth="1.8" />
        </g>
      );
    case 'cloudsteed':
      return (
        <g stroke={INK_BROWN} strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
          {/* Gilded celestial pavilion carriage / wind-wing emblem */}
          <path d="M66 106 Q100 74 134 106 Z" fill={GOLD_WARM} fillOpacity="0.52" />
          <path d="M74 106 L74 136 L126 136 L126 106 Z" fill={accent} fillOpacity="0.2" />
          <path d="M84 106 Q92 122 80 136 M116 106 Q108 122 120 136" fill={secondary} fillOpacity="0.28" />
          {/* Carved Song wheel */}
          <circle cx="100" cy="144" r="18" fill={GOLD_SOFT} fillOpacity="0.72" />
          <circle cx="100" cy="144" r="12" fill="none" stroke={accent} />
          <path d="M100 126 L100 162 M82 144 L118 144 M87 131 L113 157 M113 131 L87 157" strokeOpacity="0.6" />
          <circle cx="100" cy="144" r="3.5" fill={accent} />
        </g>
      );
    case 'ruyi':
      return (
        <g stroke={INK_BROWN} strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
          {/* Carved mutton-fat jade Ruyi scepter */}
          <path
            d="M80 96 C72 78, 92 66, 102 76 C114 66, 132 80, 122 96 C115 106, 106 106, 102 114 C96 130, 92 146, 82 166 C78 168, 74 164, 76 158 C84 140, 88 124, 92 110 C86 106, 82 102, 80 96 Z"
            fill={secondary}
            fillOpacity="0.45"
          />
          <circle cx="102" cy="88" r="7" fill={GOLD_SOFT} fillOpacity="0.85" />
          <path d="M97 88 Q102 82 107 88" fill="none" stroke={GOLD_WARM} />
          {/* Crimson silk tassel */}
          <circle cx="79" cy="166" r="3.2" fill={accent} fillOpacity="0.7" />
          <path d="M79 169 L74 182 M79 169 L79 184 M79 169 L84 182" stroke={accent} strokeWidth="1.15" />
        </g>
      );
    case 'seal':
      return (
        <g stroke={INK_BROWN} strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
          {/* Carved jade dragon-knob official seal (國印/官印) */}
          <path d="M84 96 C84 74, 116 74, 116 96 Z" fill={secondary} fillOpacity="0.45" />
          <circle cx="100" cy="84" r="5" fill={GOLD_SOFT} />
          <rect x="72" y="96" width="56" height="46" rx="5" fill={GOLD_SOFT} fillOpacity="0.72" />
          <rect x="79" y="103" width="42" height="32" rx="3" fill={accent} fillOpacity="0.2" strokeDasharray="3 2" />
          {/* Crimson silk cord & tassels */}
          <path d="M88 90 C66 96, 62 126, 70 154" fill="none" stroke={accent} strokeWidth="1.5" />
          <path d="M112 90 C134 96, 138 126, 130 154" fill="none" stroke={accent} strokeWidth="1.5" />
          <rect x="66" y="142" width="68" height="7" rx="3" fill={accent} fillOpacity="0.48" />
        </g>
      );
    case 'phoenix':
      return (
        <g stroke={INK_BROWN} strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
          {/* Graceful Song phoenix wings */}
          <path d="M100 120 C72 118, 56 96, 62 76 C76 84, 90 98, 100 120 Z" fill={accent} fillOpacity="0.26" />
          <path d="M100 120 C128 118, 144 96, 138 76 C124 84, 110 98, 100 120 Z" fill={accent} fillOpacity="0.26" />
          <path d="M100 116 C78 108, 68 92, 74 80 C84 88, 92 100, 100 116 Z" fill={GOLD_SOFT} fillOpacity="0.75" />
          <path d="M100 116 C122 108, 132 92, 126 80 C116 88, 108 100, 100 116 Z" fill={GOLD_SOFT} fillOpacity="0.75" />
          {/* Crest & flowing tail plumes */}
          <path d="M100 72 C105 92, 105 124, 100 166" strokeWidth="1.8" />
          <circle cx="100" cy="72" r="4" fill={GOLD_WARM} />
          <path d="M100 128 C88 144, 82 158, 76 172" stroke={accent} />
          <path d="M100 128 C112 144, 118 158, 124 172" stroke={accent} />
          <circle cx="76" cy="172" r="2.6" fill={GOLD_WARM} />
          <circle cx="124" cy="172" r="2.6" fill={GOLD_WARM} />
        </g>
      );
    case 'gourd':
      return (
        <g stroke={INK_BROWN} strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
          {/* Auspicious celadon/amber medicine gourd */}
          <path d="M100 66 C100 72, 108 74, 108 78" strokeWidth="1.6" />
          <path
            d="M100 78 C84 78, 80 96, 90 108 C72 118, 72 156, 100 160 C128 156, 128 118, 110 108 C120 96, 116 78, 100 78 Z"
            fill={GOLD_SOFT}
            fillOpacity="0.78"
          />
          <path d="M88 108 Q100 114 112 108" stroke={accent} strokeWidth="2.4" fill="none" />
          {/* Trailing herbal vine & ribbon */}
          <path d="M110 108 C124 114, 130 128, 126 144" fill="none" stroke={accent} strokeWidth="1.3" />
          <circle cx="100" cy="134" r="10" fill={secondary} fillOpacity="0.32" stroke="none" />
          <path d="M94 134 Q100 126 106 134 Q100 142 94 134 Z" fill={accent} fillOpacity="0.28" />
        </g>
      );
    case 'crown':
      return (
        <g stroke={INK_BROWN} strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
          {/* Imperial Song ceremonial diadem */}
          <path d="M64 130 L74 86 L90 106 L100 74 L110 106 L126 86 L136 130 Z" fill={GOLD_SOFT} fillOpacity="0.82" />
          <path d="M74 128 L82 96 L94 112 L100 86 L106 112 L118 96 L126 128 Z" fill={accent} fillOpacity="0.22" />
          <rect x="64" y="130" width="72" height="12" rx="4" fill={accent} fillOpacity="0.45" />
          <circle cx="100" cy="70" r="4.5" fill={GOLD_WARM} />
          <circle cx="74" cy="82" r="3" fill={secondary} />
          <circle cx="126" cy="82" r="3" fill={secondary} />
          {/* Pearl strands */}
          <line x1="74" y1="142" x2="74" y2="164" strokeDasharray="2 2.5" />
          <line x1="126" y1="142" x2="126" y2="164" strokeDasharray="2 2.5" />
          <circle cx="74" cy="166" r="2.5" fill={GOLD_WARM} />
          <circle cx="126" cy="166" r="2.5" fill={GOLD_WARM} />
        </g>
      );
    case 'vault':
      return (
        <g stroke={INK_BROWN} strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
          {/* Octagonal Song lacquer treasure coffer */}
          <polygon points="100,72 138,94 138,136 100,158 62,136 62,94" fill={GOLD_SOFT} fillOpacity="0.72" />
          <polygon points="100,84 126,100 126,130 100,146 74,130 74,100" fill={accent} fillOpacity="0.22" />
          {/* Ancient coin-square jade clasp */}
          <circle cx="100" cy="115" r="14" fill={GOLD_WARM} fillOpacity="0.65" />
          <rect x="94" y="109" width="12" height="12" rx="1.5" fill={PAPER_CREAM} />
        </g>
      );
    case 'tiger':
      return (
        <g stroke={INK_BROWN} strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
          {/* Guardian Song jade-tiger talisman (虎符) */}
          <path d="M68 92 L80 74 L92 88 L108 88 L120 74 L132 92 L126 138 L100 156 L74 138 Z" fill={GOLD_SOFT} fillOpacity="0.76" />
          <path d="M78 96 L86 84 L94 94 L106 94 L114 84 L122 96 L118 132 L100 146 L82 132 Z" fill={accent} fillOpacity="0.18" />
          {/* King-stripe forehead motif */}
          <path d="M88 100 L112 100 M92 108 L108 108 M100 94 L100 116" stroke={INK_DEEP} strokeWidth="1.8" />
          <circle cx="86" cy="120" r="2.6" fill={INK_DEEP} />
          <circle cx="114" cy="120" r="2.6" fill={INK_DEEP} />
          <path d="M90 134 Q100 142 110 134" fill="none" stroke={accent} strokeWidth="1.5" />
        </g>
      );
    case 'net':
      return (
        <g stroke={INK_BROWN} strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
          {/* Celestial Bagua / Astrolabe lattice */}
          <circle cx="100" cy="116" r="38" fill={accent} fillOpacity="0.12" />
          <circle cx="100" cy="116" r="26" fill={GOLD_SOFT} fillOpacity="0.45" strokeDasharray="3 2.5" />
          <path d="M62 116 L138 116 M100 78 L100 154 M73 89 L127 143 M127 89 L73 143" strokeOpacity="0.45" />
          <polygon points="100,94 119,105 119,127 100,138 81,127 81,105" fill={secondary} fillOpacity="0.28" />
          <circle cx="100" cy="116" r="6" fill={GOLD_WARM} />
        </g>
      );
    case 'mirror':
      return (
        <g stroke={INK_BROWN} strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
          {/* Song scalloped bronze star-mirror on carved stand */}
          <circle cx="100" cy="108" r="34" fill={GOLD_WARM} fillOpacity="0.52" />
          <circle cx="100" cy="108" r="26" fill="#FCFBF5" />
          <circle cx="100" cy="108" r="20" fill={secondary} fillOpacity="0.2" stroke="none" />
          <path d="M88 96 L112 120 M94 90 L118 114" stroke={GOLD_WARM} strokeOpacity="0.55" />
          <circle cx="100" cy="108" r="3.5" fill={GOLD_WARM} />
          {/* Carved wooden mirror pedestal */}
          <path d="M82 144 L118 144 L112 162 L88 162 Z" fill={accent} fillOpacity="0.38" />
          <line x1="76" y1="162" x2="124" y2="162" strokeWidth="2" />
        </g>
      );
    case 'bell':
      return (
        <g stroke={INK_BROWN} strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
          {/* Song bronze ritual chime bell (青銅編鐘) on lacquer frame */}
          <path d="M68 82 L132 82 M74 82 L74 156 M126 82 L126 156 M66 156 L134 156" stroke={INK_DEEP} strokeWidth="2" />
          <line x1="100" y1="82" x2="100" y2="94" />
          <path d="M80 140 C80 106, 88 94, 100 94 C112 94, 120 106, 120 140 Z" fill={secondary} fillOpacity="0.52" />
          <path d="M84 126 L116 126 M86 114 L114 114" strokeOpacity="0.5" />
          <circle cx="100" cy="147" r="3.8" fill={GOLD_WARM} />
        </g>
      );
    case 'jade':
    default:
      return (
        <g stroke={INK_BROWN} strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
          {/* Song carved celadon jade Bi disc with silk knot */}
          <line x1="100" y1="62" x2="100" y2="82" stroke={accent} strokeWidth="1.6" />
          <circle cx="100" cy="116" r="34" fill={secondary} fillOpacity="0.46" />
          <circle cx="100" cy="116" r="24" fill="none" strokeDasharray="3 2.5" strokeOpacity="0.55" />
          <circle cx="100" cy="116" r="12" fill={PAPER_CREAM} />
          <circle cx="100" cy="84" r="4" fill={accent} fillOpacity="0.72" />
          <path d="M100 150 L100 176 M94 152 L90 170 M106 152 L110 170" stroke={accent} strokeWidth="1.2" />
        </g>
      );
  }
}

/**
 * Charming Song-Gongbi painted TOKINEKO companion cat resting on the lower cloud
 * (matches the signature calico / cream-tabby / silver / ginger cats on the painted cards).
 */
function SongCloudCat({ variant, flip }: { variant: number; flip: boolean }) {
  const coats = [
    { body: '#FBF7EE', patchA: '#C78A52', patchB: '#4E433B' }, // Calico (三花)
    { body: '#F8F4EC', patchA: '#A99C8E', patchB: '#6E6359' }, // Cream-tabby (奶灰)
    { body: '#EFECE6', patchA: '#9298A0', patchB: '#5B626B' }, // Silver-tabby (銀漸層)
    { body: '#FDF6EA', patchA: '#D59858', patchB: '#B06E3B' }, // Ginger-white (橘白)
    { body: '#F7F5F1', patchA: '#4A4643', patchB: '#35322F' }, // Tuxedo (玄貓踏雪)
  ];
  const coat = coats[variant % coats.length];
  const tx = flip ? 'translate(166, 186) scale(-1, 1)' : 'translate(34, 186)';

  return (
    <g transform={tx} stroke={INK_BROWN} strokeWidth="1.05" strokeLinecap="round" strokeLinejoin="round">
      {/* Fluffy curled body */}
      <path
        d="M8 30 C4 22, 9 14, 18 14 C27 14, 34 20, 32 29 C30 34, 12 35, 8 30 Z"
        fill={coat.body}
      />
      {/* Mineral-wash coat patches */}
      <path d="M10 22 C13 17, 20 17, 21 22 C19 26, 12 27, 10 22 Z" fill={coat.patchA} fillOpacity="0.65" stroke="none" />
      <path d="M23 19 C28 19, 31 23, 29 28 C25 27, 23 23, 23 19 Z" fill={coat.patchB} fillOpacity="0.52" stroke="none" />
      {/* Fluffy curled tail */}
      <path
        d="M28 29 C36 30, 39 24, 35 19 C32 16, 29 20, 31 24"
        fill={coat.patchA}
        fillOpacity="0.55"
      />
      {/* Round kitten head & ears */}
      <path
        d="M11 16 L10 8 L16 12 C18 11.5, 20 11.5, 22 12 L27 8 L26 16 C28 19, 27 24, 21 25 C15 26, 10 22, 11 16 Z"
        fill={coat.body}
      />
      <path d="M10.5 9.5 L15 12.2 L12.2 14.5 Z" fill={coat.patchA} fillOpacity="0.7" stroke="none" />
      <path d="M26.5 9.5 L22.5 12.2 L25 14.5 Z" fill={coat.patchB} fillOpacity="0.55" stroke="none" />
      {/* Peaceful closed / smiling eyes & tiny pink nose */}
      <path d="M15 18 Q16.5 17 18 18 M21 18 Q22.5 17 24 18" fill="none" stroke={INK_DEEP} strokeWidth="0.95" />
      <circle cx="19.5" cy="20" r="0.8" fill="#C98780" stroke="none" />
      <path d="M18.2 21.3 Q19.5 22.3 20.8 21.3" fill="none" stroke={INK_DEEP} strokeWidth="0.75" />
    </g>
  );
}

/**
 * Renders either the dedicated Song-Dynasty Gongbi painted celestial artwork
 * or a seamlessly matching Song-Gongbi Xuan-paper illustrated vector scroll
 * (moon halo + constellations + mineral-wash ribbons + Gongbi emblem + clouds + TOKINEKO cat).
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
      <div className={`keep-light-media w-full h-full flex items-center justify-center overflow-hidden ${className}`}>
        <img
          decoding="async"
          src={spirit.image}
          alt={alt}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-contain sm:mix-blend-multiply"
        />
      </div>
    );
  }

  const seed = hashId(spirit.id);
  const isRare = spirit.rarityTier === 'rare' || spirit.rarityTier === 'legendary';
  const strokeColor = spirit.accentColor;
  const secondaryPalette = ['#8FA69A', '#8D7D9E', '#C49A6C', '#7C93A6', '#B98074'];
  const secondaryColor = secondaryPalette[seed % secondaryPalette.length];
  const haloAngle = (seed % 7) * 24 - 60;
  const catFlip = seed % 2 === 1;

  if (compact) {
    return (
      <svg
        viewBox="0 0 120 160"
        className={`w-full h-full ${className}`}
        role="img"
        aria-label={alt}
      >
        <rect width="120" height="160" fill={PAPER_CREAM} />
        <circle cx="60" cy="68" r="36" fill={GOLD_SOFT} fillOpacity="0.72" />
        <circle cx="60" cy="68" r="36" fill="none" stroke={INK_BROWN} strokeOpacity="0.4" strokeWidth="1" />
        <text
          x="60"
          y="79"
          textAnchor="middle"
          fontSize="32"
          fontFamily="'Noto Serif SC', 'Noto Serif TC', serif"
          fontWeight="600"
          fill={strokeColor}
        >
          {spirit.sealChar}
        </text>
        <path
          d="M20 126 C32 116, 46 122, 60 118 C74 114, 88 122, 100 126"
          fill="none"
          stroke={INK_BROWN}
          strokeOpacity="0.45"
          strokeWidth="1.2"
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
        <radialGradient id={`halo-${spirit.id}`} cx="50%" cy="46%" r="52%">
          <stop offset="0%" stopColor="#FDF4DC" stopOpacity="0.95" />
          <stop offset="62%" stopColor={isRare ? '#EED29A' : GOLD_SOFT} stopOpacity="0.76" />
          <stop offset="92%" stopColor={strokeColor} stopOpacity="0.18" />
          <stop offset="100%" stopColor={PAPER_CREAM} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`ribbon-${spirit.id}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={strokeColor} stopOpacity="0.28" />
          <stop offset="50%" stopColor={GOLD_SOFT} stopOpacity="0.45" />
          <stop offset="100%" stopColor={secondaryColor} stopOpacity="0.3" />
        </linearGradient>
      </defs>

      {/* Clean Uniform Warm Song Xuan-Paper Canvas (matches painted cards — no outer box border) */}
      <rect width="200" height="266" fill={PAPER_CREAM} />

      {/* Luminous Circular Moon Halo with Faint Constellation Star-Lines */}
      <circle cx="100" cy="96" r="56" fill={`url(#halo-${spirit.id})`} />
      <circle
        cx="100"
        cy="96"
        r="49"
        fill="none"
        stroke={INK_BROWN}
        strokeOpacity="0.34"
        strokeWidth="0.9"
      />
      <g
        transform={`rotate(${haloAngle} 100 96)`}
        stroke={INK_BROWN}
        strokeOpacity="0.32"
        strokeWidth="0.65"
        fill={INK_BROWN}
        fillOpacity="0.45"
      >
        <polyline points="62,84 76,66 94,70 112,58 128,68" fill="none" />
        <polyline points="122,102 134,116 118,128" fill="none" />
        <circle cx="62" cy="84" r="1.3" />
        <circle cx="76" cy="66" r="1.5" />
        <circle cx="94" cy="70" r="1.1" />
        <circle cx="112" cy="58" r="1.4" />
        <circle cx="128" cy="68" r="1.3" />
        <circle cx="122" cy="102" r="1.2" />
        <circle cx="134" cy="116" r="1.4" />
        <circle cx="118" cy="128" r="1.2" />
      </g>

      {/* Flowing Song Celestial Silk Ribbons (仙袂飄帶) */}
      <path
        d="M32 104 C20 82, 46 70, 68 88 C56 104, 40 120, 46 154 C50 174, 34 188, 22 194 C36 196, 56 184, 58 160 C60 132, 74 114, 82 102 C66 86, 40 84, 32 104 Z"
        fill={`url(#ribbon-${spirit.id})`}
        stroke={INK_BROWN}
        strokeOpacity="0.52"
        strokeWidth="0.95"
      />
      <path
        d="M168 104 C180 82, 154 70, 132 88 C144 104, 160 120, 154 154 C150 174, 166 188, 178 194 C164 196, 144 184, 142 160 C140 132, 126 114, 118 102 C134 86, 160 84, 168 104 Z"
        fill={`url(#ribbon-${spirit.id})`}
        stroke={INK_BROWN}
        strokeOpacity="0.52"
        strokeWidth="0.95"
      />

      {/* Center Gongbi-Shaded Celestial Artifact Illustration */}
      <GongbiMotif motif={spirit.motif} accent={strokeColor} secondary={secondaryColor} />

      {/* Subtle Classical Cinnabar Stamp Seal on Upper Right */}
      <g transform="translate(154, 24)" opacity="0.86">
        <rect
          x="0"
          y="0"
          width="22"
          height="22"
          rx="4"
          fill={isRare ? '#B25749' : strokeColor}
          fillOpacity="0.88"
        />
        <text
          x="11"
          y="15.5"
          textAnchor="middle"
          fontSize="12"
          fontFamily="'Noto Serif SC', 'Noto Serif TC', serif"
          fontWeight="600"
          fill="#FCFBF8"
        >
          {spirit.sealChar}
        </text>
      </g>

      {/* Swirling Song-Dynasty Auspicious Clouds (祥雲) at Base */}
      <g stroke={INK_BROWN} strokeOpacity="0.58" strokeWidth="1.05" strokeLinecap="round" strokeLinejoin="round">
        <path
          d="M22 222 C26 208, 44 206, 54 214 C64 200, 88 200, 98 212 C112 200, 136 202, 146 214 C158 204, 176 208, 180 222 C164 230, 134 234, 100 232 C66 234, 36 230, 22 222 Z"
          fill="#F4ECE0"
        />
        <path
          d="M36 234 C54 224, 78 232, 100 226 C124 220, 146 232, 166 226 C152 240, 126 244, 100 242 C72 244, 48 240, 36 234 Z"
          fill={GOLD_SOFT}
          fillOpacity="0.55"
        />
        <path d="M18 230 C30 226, 40 234, 52 238 M148 238 C160 234, 172 226, 184 230" fill="none" strokeOpacity="0.45" />
      </g>

      {/* Signature TOKINEKO Song-Painted Resting Cat on Lower Cloud */}
      <SongCloudCat variant={seed} flip={catFlip} />
    </svg>
  );
}
