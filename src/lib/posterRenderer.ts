import QRCode from 'qrcode';
import type {
  CompatibilityResult,
  ElementKey,
  FullChartResult,
  RelationType,
} from './astroEngine';
import type { Lang } from './i18n';
import type { ResolvedChartPersona, SpiritProfile } from './spiritPersonas';
import brandLogoUrl from '../assets/images/tokineko_brand_logo_1796811882424.jpg';

export type PosterRatio = '3:4' | '9:16' | '1:1';
export type PosterTheme = 'xuanzhi' | 'cosmic';

export interface PosterRenderOptions {
  chart: FullChartResult;
  persona: ResolvedChartPersona;
  spirit: SpiritProfile;
  lang: Lang;
  ratio: PosterRatio;
  theme?: PosterTheme;
  hidePrivacy: boolean;
  siteUrl?: string;
  qrUrl?: string;
  qrCaption?: string;
  rarityTag?: string;
}

export interface CompatPosterRenderOptions {
  result: CompatibilityResult;
  lang: Lang;
  ratio: '9:16' | '3:4';
  theme?: PosterTheme;
  hidePrivacy: boolean;
  siteUrl?: string;
  qrUrl?: string;
  relationLabel?: string;
}

const ELEMENT_HEX: Record<
  ElementKey,
  { solid: string; soft: string; border: string; text: string; char: string }
> = {
  wood: { solid: '#2E7D5B', soft: '#E3F3EB', border: '#6EA88C', text: '#1F6547', char: '木' },
  fire: { solid: '#C83E32', soft: '#FDECE9', border: '#DC857C', text: '#B03126', char: '火' },
  earth: { solid: '#9E6A32', soft: '#F6ECDF', border: '#C7A277', text: '#7F5220', char: '土' },
  metal: { solid: '#C8941E', soft: '#FDF4D7', border: '#DABA69', text: '#966A08', char: '金' },
  water: { solid: '#2A6496', soft: '#E4EFF8', border: '#759DC0', text: '#1E4F7A', char: '水' },
};

const ELEMENT_ORDER: ElementKey[] = ['wood', 'fire', 'earth', 'metal', 'water'];

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const lines: string[] = [];
  let current = '';
  for (const ch of text) {
    if (ch === '\n') {
      lines.push(current);
      current = '';
      if (lines.length >= maxLines) break;
      continue;
    }
    const test = current + ch;
    if (ctx.measureText(test).width > maxWidth && current.length > 0) {
      lines.push(current);
      current = ch;
      if (lines.length >= maxLines) break;
    } else {
      current = test;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  if (lines.length === maxLines) {
    const joined = lines.join('');
    if (joined.length < text.replace(/\n/g, '').length) {
      lines[maxLines - 1] = lines[maxLines - 1].slice(0, Math.max(1, lines[maxLines - 1].length - 1)) + '…';
    }
  }
  return lines;
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number
) {
  ctx.save();
  roundRectPath(ctx, x, y, w, h, radius);
  ctx.clip();

  const imgRatio = img.width / img.height;
  const boxRatio = w / h;
  const bleedZoom = 1.06;
  let drawW = w;
  let drawH = h;

  if (imgRatio > boxRatio) {
    drawW = h * imgRatio;
  } else {
    drawH = w / imgRatio;
  }

  drawW *= bleedZoom;
  drawH *= bleedZoom;
  const offsetX = x - (drawW - w) / 2;
  const offsetY = y - (drawH - h) / 2;

  ctx.globalCompositeOperation = 'multiply';
  ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
  ctx.restore();
}

function sanitizeDisplayHost(siteUrl?: string): string {
  const cleaned = (siteUrl || '')
    .trim()
    .replace(/^https?:\/\//i, '')
    .replace(/\/.*$/, '')
    .trim();
  if (
    !cleaned ||
    cleaned.length > 28 ||
    /localhost|127\.0\.0\.1|0\.0\.0\.0|\.run\.app$|\.web\.app$|\.firebaseapp\.com$/i.test(cleaned) ||
    /^\d{1,3}(?:\.\d{1,3}){3}(?::\d+)?$/.test(cleaned)
  ) {
    return 'shimaolab.com';
  }
  return cleaned;
}

async function loadQrImage(targetUrl: string): Promise<HTMLImageElement | null> {
  try {
    const safeUrl =
      /^https?:\/\//i.test(targetUrl) && targetUrl.length <= 280
        ? targetUrl
        : 'https://shimaolab.com';
    const dataUrl = await QRCode.toDataURL(safeUrl, {
      errorCorrectionLevel: 'M',
      margin: 1,
      width: 220,
      color: { dark: '#140828', light: '#FFFFFF' },
    });
    return await loadImage(dataUrl);
  } catch {
    return null;
  }
}

function drawCosmicStarfield(ctx: CanvasRenderingContext2D, width: number, height: number) {
  const bg = ctx.createLinearGradient(0, 0, width * 0.25, height);
  bg.addColorStop(0, '#0C041E');
  bg.addColorStop(0.45, '#190B3A');
  bg.addColorStop(1, '#0B041A');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Imperial gold & nebula halos
  const halo1 = ctx.createRadialGradient(width * 0.78, height * 0.14, 20, width * 0.78, height * 0.14, 460);
  halo1.addColorStop(0, 'rgba(240, 185, 75, 0.16)');
  halo1.addColorStop(1, 'rgba(240, 185, 75, 0)');
  ctx.fillStyle = halo1;
  ctx.fillRect(0, 0, width, height);

  const halo2 = ctx.createRadialGradient(width * 0.2, height * 0.62, 30, width * 0.2, height * 0.62, 520);
  halo2.addColorStop(0, 'rgba(139, 92, 246, 0.18)');
  halo2.addColorStop(1, 'rgba(139, 92, 246, 0)');
  ctx.fillStyle = halo2;
  ctx.fillRect(0, 0, width, height);

  // Deterministic quiet starfield
  let seed = 20260417;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  for (let i = 0; i < 95; i += 1) {
    const sx = rand() * width;
    const sy = rand() * height;
    const sr = 0.8 + rand() * 1.9;
    const alpha = 0.14 + rand() * 0.48;
    ctx.fillStyle = i % 5 === 0 ? `rgba(245, 201, 107, ${alpha})` : `rgba(235, 228, 255, ${alpha})`;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }
}

export async function renderSharePoster(options: PosterRenderOptions): Promise<string> {
  const {
    chart,
    persona,
    spirit,
    lang,
    ratio,
    theme = 'xuanzhi',
    hidePrivacy,
    siteUrl,
    qrUrl,
    qrCaption,
    rarityTag,
  } = options;

  const isCosmic = theme === 'cosmic';
  const width = 1080;
  const height = ratio === '9:16' ? 1920 : ratio === '1:1' ? 1080 : 1440;
  const isSquare = ratio === '1:1';
  const isTall = ratio === '9:16';

  const pal = isCosmic
    ? {
        frameOuter: 'rgba(240, 185, 75, 0.45)',
        frameInner: 'rgba(167, 139, 250, 0.25)',
        cardBg: 'rgba(26, 12, 56, 0.88)',
        cardSoftBg: 'rgba(20, 9, 44, 0.92)',
        cardBorder: 'rgba(167, 139, 250, 0.28)',
        rule: 'rgba(240, 185, 75, 0.28)',
        inkPrimary: '#FAF7F2',
        inkSecondary: '#D5CBEF',
        inkMuted: '#A799CC',
        accent: '#F5C96B',
        dayHighlight: 'rgba(240, 185, 75, 0.13)',
      }
    : {
        frameOuter: '#DDD4C5',
        frameInner: '#EAE2D5',
        cardBg: '#FCFBF8',
        cardSoftBg: '#F6F2EA',
        cardBorder: '#E4DBCD',
        rule: '#E2D9CB',
        inkPrimary: '#1E1D1B',
        inkSecondary: '#3D3933',
        inkMuted: '#7A7267',
        accent: '#B25749',
        dayHighlight: '#FAF3EC',
      };

  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with fallback system serif/sans
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const serif =
    lang === 'ja-JP'
      ? '"Noto Serif SC", "Hiragino Mincho ProN", "Yu Mincho", Georgia, serif'
      : lang === 'zh-TW'
        ? '"Noto Serif SC", "Songti TC", "PMingLiU", Georgia, serif'
        : '"Noto Serif SC", "Songti SC", "STSong", Georgia, serif';
  const sans =
    lang === 'ja-JP'
      ? '"Hiragino Kaku Gothic ProN", "Yu Gothic", -apple-system, BlinkMacSystemFont, sans-serif'
      : lang === 'zh-TW'
        ? '"PingFang TC", "Microsoft JhengHei", -apple-system, BlinkMacSystemFont, sans-serif'
        : '"PingFang SC", "Microsoft YaHei", -apple-system, BlinkMacSystemFont, sans-serif';
  const mono = 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';

  const copy = spirit.copy[lang];
  const labels =
    lang === 'ja-JP'
      ? {
          seal: '時',
          brand: '時猫観象',
          subtitle: '八字 × 紫微合参命書',
          pillars: ['年柱', '月柱', '日柱', '時柱'],
          unknownTimeShort: '時刻未定',
          unknownTimeHint: '三柱で推命',
          spiritKicker: '核心星霊カード',
          unlockedPrefix: '原局で覚醒した神煞：',
          dayMasterPrefix: '日主',
          mingPalace: '紫微命宮',
          elementTitle: '五行エネルギー配分',
          readingLabel: '白話解読のひとこと',
          footerQuote: '星辰の一灯を借りて、歳月の章法を緩やかに読む',
          privacyOwner: chart.bazi.solarTerms.genderLabel,
        }
      : lang === 'zh-TW'
        ? {
            seal: '時',
            brand: '時猫觀象',
            subtitle: '八字 × 紫微合參命書',
            pillars: ['年柱', '月柱', '日柱', '時柱'],
            unknownTimeShort: '時辰未知',
            unknownTimeHint: '按三柱推演',
            spiritKicker: '核心神煞星靈卡',
            unlockedPrefix: '原局同步覺醒：',
            dayMasterPrefix: '日主',
            mingPalace: '紫微命宮',
            elementTitle: '五行能量配比',
            readingLabel: '觀象札記',
            footerQuote: '借星辰一盞燈，緩步讀懂歲月的章法',
            privacyOwner: chart.bazi.solarTerms.genderLabel,
          }
        : {
            seal: '时',
            brand: '时猫观象',
            subtitle: '八字 × 紫微合参命书',
            pillars: ['年柱', '月柱', '日柱', '时柱'],
            unknownTimeShort: '时辰未知',
            unknownTimeHint: '按三柱推演',
            spiritKicker: '核心神煞星灵卡',
            unlockedPrefix: '原局同步觉醒：',
            dayMasterPrefix: '日主',
            mingPalace: '紫微命宫',
            elementTitle: '五行能量配比',
            readingLabel: '观象札记',
            footerQuote: '借星辰一盏灯，缓步读懂岁月的章法',
            privacyOwner: chart.bazi.solarTerms.genderLabel,
          };

  // 1. Background (Song Rice-Paper OR Midnight Starfield × Imperial Gold)
  if (isCosmic) {
    drawCosmicStarfield(ctx, width, height);
  } else {
    const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
    bgGrad.addColorStop(0, '#F7F4ED');
    bgGrad.addColorStop(0.55, '#F4EFE6');
    bgGrad.addColorStop(1, '#EFE9DD');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    const glow = ctx.createRadialGradient(width * 0.28, height * 0.28, 30, width * 0.28, height * 0.28, 420);
    glow.addColorStop(0, `${spirit.accentColor}16`);
    glow.addColorStop(1, 'rgba(246, 243, 236, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);
  }

  // Outer & inner editorial frames
  const pad = isSquare ? 42 : 50;
  ctx.strokeStyle = pal.frameOuter;
  ctx.lineWidth = 2;
  roundRectPath(ctx, pad, pad, width - pad * 2, height - pad * 2, 24);
  ctx.stroke();

  ctx.strokeStyle = pal.frameInner;
  ctx.lineWidth = 1;
  roundRectPath(ctx, pad + 10, pad + 10, width - (pad + 10) * 2, height - (pad + 10) * 2, 18);
  ctx.stroke();

  const innerX = pad + 42;
  const innerW = width - (pad + 42) * 2;
  let cursorY = pad + (isSquare ? 40 : 48);

  // 2. Top Masthead: Circular Mystical Cat Logo + Brand + Chart Metadata
  const sealSize = isSquare ? 50 : 56;
  const brandLogoImg = await loadImage(brandLogoUrl);
  const sealCx = innerX + sealSize / 2;
  const sealCy = cursorY + sealSize / 2;
  if (brandLogoImg) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(sealCx, sealCy, sealSize / 2, 0, Math.PI * 2);
    ctx.clip();
    const zoom = 1.095;
    const drawSize = sealSize * zoom;
    ctx.drawImage(
      brandLogoImg,
      sealCx - drawSize / 2,
      sealCy - drawSize / 2,
      drawSize,
      drawSize
    );
    ctx.restore();
    ctx.strokeStyle = '#D7C9AE';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(sealCx, sealCy, sealSize / 2, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#1E1C1A';
    ctx.beginPath();
    ctx.arc(sealCx, sealCy, sealSize / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#EFE2C6';
    ctx.font = `600 ${isSquare ? 22 : 25}px ${serif}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labels.seal, sealCx, sealCy + 1);
  }

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = pal.inkPrimary;
  ctx.font = `600 ${isSquare ? 29 : 33}px ${serif}`;
  ctx.fillText(labels.brand, innerX + sealSize + 18, cursorY + 1);

  ctx.fillStyle = pal.inkMuted;
  ctx.font = `500 15px ${mono}`;
  ctx.fillText(`TOKINEKO · ${labels.subtitle}`, innerX + sealSize + 19, cursorY + (isSquare ? 34 : 38));

  // Right-aligned Owner & Day Master info
  const dmEl = ELEMENT_HEX[chart.bazi.dayMasterElement];
  const ownerDisplay = hidePrivacy
    ? labels.privacyOwner
    : `${chart.input.name || labels.privacyOwner} · ${chart.bazi.solarTerms.genderLabel}`;
  const subDateDisplay = hidePrivacy
    ? `${labels.dayMasterPrefix} ${chart.bazi.dayMaster}${dmEl.char} · ${chart.bazi.strength.levelLabel}`
    : `${chart.solarDateText.slice(0, 10)} · ${labels.dayMasterPrefix} ${chart.bazi.dayMaster}${dmEl.char}`;

  ctx.textAlign = 'right';
  ctx.fillStyle = pal.inkPrimary;
  ctx.font = `600 22px ${serif}`;
  ctx.fillText(ownerDisplay, innerX + innerW, cursorY + 3);
  ctx.fillStyle = pal.inkMuted;
  ctx.font = `500 17px ${sans}`;
  ctx.fillText(subDateDisplay, innerX + innerW, cursorY + 33);

  cursorY += sealSize + (isSquare ? 22 : 26);

  // Subtle horizontal rule
  ctx.strokeStyle = pal.rule;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(innerX, cursorY);
  ctx.lineTo(innerX + innerW, cursorY);
  ctx.stroke();

  cursorY += isSquare ? 22 : 26;

  // 3. Core ShenSha Hero Card (Watercolor Portrait + Archetype + Traits)
  const heroH = isSquare ? 320 : isTall ? 510 : 400;
  ctx.fillStyle = pal.cardBg;
  roundRectPath(ctx, innerX, cursorY, innerW, heroH, 24);
  ctx.fill();
  ctx.strokeStyle = pal.cardBorder;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const imgPad = isSquare ? 22 : 24;
  const imgH = heroH - imgPad * 2;
  const imgW = Math.round(imgH * 0.74);
  const imgX = innerX + imgPad;
  const imgY = cursorY + imgPad;

  // Warm paper card backdrop for illustration
  ctx.fillStyle = '#F6F2E9';
  roundRectPath(ctx, imgX, imgY, imgW, imgH, 18);
  ctx.fill();

  const portraitImg = spirit.image ? await loadImage(spirit.image) : null;
  if (portraitImg) {
    drawCoverImage(ctx, portraitImg, imgX, imgY, imgW, imgH, 18);
  } else {
    // Cohesive Song-Dynasty Celestial Moon-Halo & Scroll Emblem fallback on Canvas
    ctx.save();
    roundRectPath(ctx, imgX, imgY, imgW, imgH, 18);
    ctx.clip();

    ctx.fillStyle = '#FAF8F2';
    ctx.fillRect(imgX, imgY, imgW, imgH);

    const cx = imgX + imgW / 2;
    const cy = imgY + imgH * 0.44;
    const haloR = Math.min(imgW, imgH) * 0.34;

    // Soft radial moon-halo
    const grad = ctx.createRadialGradient(cx, cy, haloR * 0.1, cx, cy, haloR * 1.15);
    grad.addColorStop(0, spirit.haloTint);
    grad.addColorStop(1, 'rgba(250, 248, 242, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, haloR * 1.15, 0, Math.PI * 2);
    ctx.fill();

    // Inner double celestial orbital rings
    ctx.strokeStyle = spirit.accentColor;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, haloR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.setLineDash([4, 5]);
    ctx.globalAlpha = 0.24;
    ctx.beginPath();
    ctx.arc(cx, cy, haloR * 0.84, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Decorative inner border
    ctx.globalAlpha = 0.24;
    ctx.lineWidth = 1;
    roundRectPath(ctx, imgX + 10, imgY + 10, imgW - 20, imgH - 20, 12);
    ctx.stroke();

    // Classical calligraphic seal character in center
    ctx.globalAlpha = 0.92;
    ctx.fillStyle = spirit.accentColor;
    ctx.font = `600 ${Math.round(imgW * 0.32)}px ${serif}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(spirit.sealChar, cx, cy + 2);

    // Subtle cloud wave near footer
    ctx.globalAlpha = 0.38;
    ctx.strokeStyle = spirit.accentColor;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    const cloudY = imgY + imgH * 0.78;
    ctx.moveTo(imgX + imgW * 0.16, cloudY);
    ctx.bezierCurveTo(
      imgX + imgW * 0.32,
      cloudY - 14,
      imgX + imgW * 0.44,
      cloudY + 10,
      cx,
      cloudY - 4
    );
    ctx.bezierCurveTo(
      imgX + imgW * 0.58,
      cloudY - 16,
      imgX + imgW * 0.72,
      cloudY + 8,
      imgX + imgW * 0.84,
      cloudY
    );
    ctx.stroke();

    // Classical title at bottom of emblem card
    ctx.globalAlpha = 0.86;
    ctx.fillStyle = '#35322D';
    ctx.font = `600 ${Math.round(imgW * 0.088)}px ${serif}`;
    ctx.fillText(copy.name, cx, imgY + imgH * 0.89);

    ctx.restore();
  }

  // Subtle frame around portrait
  ctx.strokeStyle = '#E4DBCD';
  ctx.lineWidth = 1.5;
  roundRectPath(ctx, imgX, imgY, imgW, imgH, 18);
  ctx.stroke();

  // Small cinnabar seal badge top-left of portrait
  const miniSeal = 40;
  ctx.fillStyle = '#B25749';
  roundRectPath(ctx, imgX + 14, imgY + 14, miniSeal, miniSeal, 8);
  ctx.fill();
  ctx.fillStyle = '#FCFBF8';
  ctx.font = `600 21px ${serif}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(spirit.sealChar, imgX + 14 + miniSeal / 2, imgY + 14 + miniSeal / 2 + 1);

  // Right column copy inside Hero Card
  const textX = imgX + imgW + (isSquare ? 26 : 32);
  const textW = innerX + innerW - imgPad - textX;
  let textY = imgY + 4;

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = pal.accent;
  ctx.font = `600 17px ${sans}`;
  const kickerText = rarityTag
    ? `${labels.spiritKicker} · ${rarityTag}`
    : `${labels.spiritKicker} · ${spirit.code}`;
  ctx.fillText(wrapText(ctx, kickerText, textW, 1)[0] || kickerText, textX, textY);
  textY += isSquare ? 28 : 30;

  ctx.fillStyle = pal.inkPrimary;
  ctx.font = `700 ${isSquare ? 38 : 46}px ${serif}`;
  ctx.fillText(copy.name, textX, textY);
  textY += isSquare ? 48 : 58;

  ctx.fillStyle = isCosmic ? '#E5C17B' : '#7A5B36';
  ctx.font = `500 ${isSquare ? 19 : 22}px ${serif}`;
  ctx.fillText(copy.archetype, textX, textY);
  textY += isSquare ? 32 : 38;

  // Poetic tagline
  ctx.fillStyle = pal.inkSecondary;
  ctx.font = `400 ${isSquare ? 18 : 21}px ${serif}`;
  const tagLineH = isSquare ? 26 : 30;
  const tagLines = wrapText(ctx, `「${copy.tagline}」`, textW, 2);
  tagLines.forEach((line) => {
    ctx.fillText(line, textX, textY);
    textY += tagLineH;
  });

  textY += isSquare ? 8 : 12;

  // 3 trait keywords (clean editorial inline list, clamped to 1 line)
  ctx.fillStyle = pal.inkMuted;
  ctx.font = `500 ${isSquare ? 16 : 18}px ${sans}`;
  const traitsLine = wrapText(ctx, copy.traits.join('  ·  '), textW, 1)[0] || '';
  ctx.fillText(traitsLine, textX, textY);
  textY += isSquare ? 28 : 34;

  // Reserve guaranteed space at bottom of hero right column for hairline + unlocked ShenSha line
  const bottomNoteY = imgY + imgH - (isSquare ? 22 : 24);
  const dividerY = bottomNoteY - 14;

  // Plain editorial note inside hero card (for 3:4 & 9:16) — dynamically capped so it NEVER collides
  if (!isSquare) {
    const noteLineH = isTall ? 31 : 28;
    const availNoteH = dividerY - 10 - textY;
    const maxNoteLines = Math.min(isTall ? 5 : 3, Math.floor((availNoteH + 6) / noteLineH));
    if (maxNoteLines >= 1) {
      ctx.fillStyle = pal.inkSecondary;
      ctx.font = `400 ${isTall ? 20 : 18}px ${sans}`;
      const noteLines = wrapText(ctx, copy.plainNote, textW, maxNoteLines);
      noteLines.forEach((line) => {
        ctx.fillText(line, textX, textY);
        textY += noteLineH;
      });
    }
  }

  // Subtle hairline separating body note from unlocked ShenSha footer inside Hero Card
  ctx.strokeStyle = pal.rule;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(textX, dividerY);
  ctx.lineTo(textX + textW, dividerY);
  ctx.stroke();

  // Bottom of hero right column: Other unlocked ShenSha stars
  const unlockedNames = persona.unlockedSpirits
    .slice(0, 5)
    .map((s) => s.copy[lang].name)
    .join(' · ');
  ctx.fillStyle = pal.inkMuted;
  ctx.font = `500 16px ${sans}`;
  const unlockedWrapped = wrapText(ctx, `${labels.unlockedPrefix}${unlockedNames}`, textW, 1)[0] || '';
  ctx.fillText(unlockedWrapped, textX, bottomNoteY);

  cursorY += heroH + (isSquare ? 18 : isTall ? 26 : 22);

  // 4. Four Pillars BaZi Strip (年 / 月 / 日 / 时) — Crisp Mineral Five Elements Blocks
  const pillarsCardH = isSquare ? 228 : isTall ? 286 : 250;
  ctx.fillStyle = pal.cardBg;
  roundRectPath(ctx, innerX, cursorY, innerW, pillarsCardH, 22);
  ctx.fill();
  ctx.strokeStyle = pal.cardBorder;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const colW = (innerW - 48) / 4;
  const baseX = innerX + 24;
  const blockSize = isSquare ? 58 : isTall ? 78 : 70;
  const isUnknownTime = Boolean(chart.ruleMeta?.unknownTime);

  chart.bazi.pillars.forEach((p, idx) => {
    const cx = baseX + colW * idx + colW / 2;
    const isDay = idx === 2;
    const hideHour = isUnknownTime && idx === 3;

    if (isDay) {
      ctx.fillStyle = pal.dayHighlight;
      roundRectPath(ctx, baseX + colW * idx + 8, cursorY + 14, colW - 16, pillarsCardH - 28, 16);
      ctx.fill();
    }

    // Pillar Title + Ten God
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = isDay ? pal.accent : pal.inkMuted;
    ctx.font = `600 17px ${sans}`;
    ctx.fillText(
      `${labels.pillars[idx]} · ${hideHour ? labels.unknownTimeShort : p.tenGod}`,
      cx,
      cursorY + (isSquare ? 16 : 20)
    );

    const ganY = cursorY + (isSquare ? 48 : isTall ? 58 : 52);
    const zhiY = ganY + blockSize + (isSquare ? 10 : 12);

    if (hideHour) {
      // Neutral placeholder blocks when birth hour is unknown
      ctx.fillStyle = '#EDE6DA';
      roundRectPath(ctx, cx - blockSize / 2, ganY, blockSize, blockSize, 16);
      ctx.fill();
      ctx.strokeStyle = '#D5CBB9';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#8C8275';
      ctx.font = `600 ${isSquare ? 30 : 36}px ${serif}`;
      ctx.textBaseline = 'middle';
      ctx.fillText('？', cx, ganY + blockSize / 2 + 2);

      ctx.fillStyle = '#F6F2EA';
      roundRectPath(ctx, cx - blockSize / 2, zhiY, blockSize, blockSize, 16);
      ctx.fill();
      ctx.strokeStyle = '#DCD3C4';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#9C9284';
      ctx.font = `600 ${isSquare ? 30 : 36}px ${serif}`;
      ctx.fillText('？', cx, zhiY + blockSize / 2 + 2);

      ctx.textBaseline = 'top';
      ctx.fillStyle = '#8C8275';
      ctx.font = `500 15px ${sans}`;
      ctx.fillText(labels.unknownTimeHint, cx, zhiY + blockSize + (isSquare ? 10 : 12));
      return;
    }

    // Heavenly Stem Solid Mineral Block
    const ganSt = ELEMENT_HEX[p.ganElement];
    ctx.fillStyle = ganSt.solid;
    roundRectPath(ctx, cx - blockSize / 2, ganY, blockSize, blockSize, 16);
    ctx.fill();

    ctx.fillStyle = '#FCFBF8';
    ctx.font = `600 ${isSquare ? 33 : 40}px ${serif}`;
    ctx.textBaseline = 'middle';
    ctx.fillText(p.gan, cx, ganY + blockSize / 2 + 2);

    ctx.font = `500 13px ${sans}`;
    ctx.fillStyle = 'rgba(252,251,248,0.85)';
    ctx.fillText(ganSt.char, cx + blockSize / 2 - 14, ganY + 14);

    // Earthly Branch Soft Mineral Block
    const zhiSt = ELEMENT_HEX[p.zhiElement];
    ctx.fillStyle = zhiSt.soft;
    roundRectPath(ctx, cx - blockSize / 2, zhiY, blockSize, blockSize, 16);
    ctx.fill();
    ctx.strokeStyle = zhiSt.border;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = zhiSt.text;
    ctx.font = `600 ${isSquare ? 33 : 40}px ${serif}`;
    ctx.fillText(p.zhi, cx, zhiY + blockSize / 2 + 2);

    ctx.font = `600 13px ${sans}`;
    ctx.fillText(zhiSt.char, cx + blockSize / 2 - 14, zhiY + 14);

    // NaYin + 12 Life Stage at bottom
    ctx.textBaseline = 'top';
    ctx.fillStyle = pal.inkMuted;
    ctx.font = `500 15px ${sans}`;
    ctx.fillText(`${p.lifeStage} · ${p.naYin}`, cx, zhiY + blockSize + (isSquare ? 9 : 12));
  });

  cursorY += pillarsCardH + (isSquare ? 16 : isTall ? 24 : 20);

  // 5. Five Elements Energy Bar + Ziwei Ming Palace Summary
  const infoCardH = isSquare ? 124 : isTall ? 196 : 138;
  ctx.fillStyle = pal.cardBg;
  roundRectPath(ctx, innerX, cursorY, innerW, infoCardH, 20);
  ctx.fill();
  ctx.strokeStyle = pal.cardBorder;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const mingPalace = chart.ziwei.palaces[chart.ziwei.lifePalaceIndex] || chart.ziwei.palaces[0];
  const mingStars = mingPalace?.majorStars.length
    ? mingPalace.majorStars.map((st) => st.name).join(' · ')
    : lang === 'zh-CN'
      ? '命无正曜（借对宫）'
      : '命無正曜（借對宮）';

  const rightSummary = `${chart.ziwei.fiveElementsClass} · ${chart.bazi.strength.levelLabel}`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'top';
  ctx.fillStyle = pal.inkMuted;
  ctx.font = `500 17px ${sans}`;
  const rightSummaryW = ctx.measureText(rightSummary).width;
  ctx.fillText(rightSummary, innerX + innerW - 28, cursorY + 21);

  ctx.textAlign = 'left';
  ctx.fillStyle = pal.inkPrimary;
  ctx.font = `600 19px ${serif}`;
  const leftSummaryMaxW = Math.max(220, innerW - 56 - rightSummaryW - 24);
  const leftSummaryText = wrapText(ctx, `${labels.mingPalace}：${mingStars}`, leftSummaryMaxW, 1)[0] || '';
  ctx.fillText(leftSummaryText, innerX + 28, cursorY + 19);

  // Proportional Five Element Ribbon
  const barX = innerX + 28;
  const barW = innerW - 56;
  const barY = cursorY + (isSquare ? 56 : 58);
  const barH = 16;

  ctx.save();
  roundRectPath(ctx, barX, barY, barW, barH, 8);
  ctx.clip();
  let accX = barX;
  ELEMENT_ORDER.forEach((el) => {
    const pct = chart.bazi.strength.weightedScores[el];
    if (pct <= 0) return;
    const segW = (barW * pct) / 100;
    ctx.fillStyle = ELEMENT_HEX[el].solid;
    ctx.fillRect(accX, barY, segW + 1, barH);
    accX += segW;
  });
  ctx.restore();

  // Five element legend numbers
  const legY = barY + 26;
  const legStep = barW / 5;
  ELEMENT_ORDER.forEach((el, idx) => {
    const st = ELEMENT_HEX[el];
    const pct = chart.bazi.strength.weightedScores[el];
    const lx = barX + legStep * idx + legStep / 2;
    ctx.textAlign = 'center';
    ctx.fillStyle = isCosmic ? '#EFE9FF' : st.text;
    ctx.font = `600 18px ${sans}`;
    ctx.fillText(`${st.char} ${pct}%`, lx, legY);
  });

  if (isTall) {
    ctx.textAlign = 'left';
    ctx.fillStyle = pal.inkSecondary;
    ctx.font = `400 18px ${sans}`;
    const hintText = wrapText(ctx, chart.bazi.strength.tiaoHouHint, innerW - 56, 1)[0] || '';
    ctx.fillText(hintText, innerX + 28, legY + 42);
  }

  cursorY += infoCardH + (isSquare ? 14 : isTall ? 24 : 18);

  // 6. Editorial Reading Excerpt Card (3:4 & 9:16)
  const footerReserve = isSquare ? 102 : 124;
  const footerY = height - pad - footerReserve;
  if (!isSquare) {
    const remainingH = footerY - 20 - cursorY;
    if (remainingH >= 115) {
      ctx.fillStyle = pal.cardSoftBg;
      roundRectPath(ctx, innerX, cursorY, innerW, remainingH, 20);
      ctx.fill();
      ctx.strokeStyle = pal.cardBorder;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = pal.accent;
      ctx.font = `600 17px ${sans}`;
      const readingHeader =
        wrapText(
          ctx,
          `— ${labels.readingLabel} · ${chart.juniorReading.keywords.slice(0, 3).join(' · ')}`,
          innerW - 56,
          1
        )[0] || '';
      ctx.fillText(readingHeader, innerX + 28, cursorY + 20);

      const excerptLineH = isTall ? 38 : 31;
      const excerptStartY = cursorY + 54;
      const maxExcerptLines = Math.max(
        1,
        Math.min(isTall ? 8 : 3, Math.floor((remainingH - 54 - 16) / excerptLineH))
      );

      ctx.fillStyle = pal.inkSecondary;
      ctx.font = `400 ${isTall ? 23 : 19}px ${serif}`;
      const excerptSource = isTall
        ? `${chart.juniorReading.overviewLead}\n${chart.juniorReading.corePortrait}`
        : chart.juniorReading.overviewLead;
      const excerptLines = wrapText(ctx, excerptSource, innerW - 56, maxExcerptLines);
      let ey = excerptStartY;
      excerptLines.forEach((line) => {
        ctx.fillText(line, innerX + 28, ey);
        ey += excerptLineH;
      });
    }
  }

  // 7. Bottom Footer Signature + Real Scannable QR Code
  ctx.strokeStyle = pal.rule;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(innerX, footerY);
  ctx.lineTo(innerX + innerW, footerY);
  ctx.stroke();

  const qrSize = isSquare ? 78 : 96;
  const qrBoxPad = 6;
  const qrOuter = qrSize + qrBoxPad * 2;
  const qrX = innerX + innerW - qrOuter;
  const qrY = footerY + (isSquare ? 12 : 16);
  const resolvedQrUrl = qrUrl || siteUrl || 'https://shimaolab.com';
  const qrImg = await loadQrImage(resolvedQrUrl);

  if (qrImg) {
    ctx.fillStyle = '#FFFFFF';
    roundRectPath(ctx, qrX, qrY, qrOuter, qrOuter, 12);
    ctx.fill();
    ctx.strokeStyle = isCosmic ? 'rgba(240, 185, 75, 0.55)' : '#DFD6C7';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.drawImage(qrImg, qrX + qrBoxPad, qrY + qrBoxPad, qrSize, qrSize);
  }

  const displayUrl = sanitizeDisplayHost(resolvedQrUrl);
  const defaultQrCallout =
    lang === 'ja-JP'
      ? 'QRコードで無料命盤・神煞を診断'
      : lang === 'zh-CN'
        ? '微信 / 手机扫码 · 免费测同款真太阳时命盘'
        : '手機掃碼 · 免費測同款真太陽時命盤';
  const calloutText = qrCaption || defaultQrCallout;

  const textRightLimit = qrImg ? innerW - qrOuter - 24 : innerW;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = pal.inkPrimary;
  ctx.font = `600 ${isSquare ? 18 : 21}px ${serif}`;
  ctx.fillText(
    wrapText(ctx, labels.footerQuote, textRightLimit, 1)[0] || labels.footerQuote,
    innerX,
    footerY + (isSquare ? 18 : 22)
  );

  ctx.fillStyle = pal.accent;
  ctx.font = `600 ${isSquare ? 15 : 17}px ${sans}`;
  ctx.fillText(
    wrapText(ctx, calloutText, textRightLimit, 1)[0] || calloutText,
    innerX,
    footerY + (isSquare ? 46 : 56)
  );

  ctx.fillStyle = pal.inkMuted;
  ctx.font = `500 ${isSquare ? 14 : 16}px ${mono}`;
  ctx.fillText(displayUrl, innerX, footerY + (isSquare ? 72 : 86));

  return canvas.toDataURL('image/png', 1.0);
}

const RELATION_LABEL_MAP: Record<RelationType, Record<Lang, string>> = {
  romantic: { 'zh-TW': '戀人伴侶合盤', 'zh-CN': '恋人伴侣合盘', 'ja-JP': '恋人相性合盤' },
  marriage: { 'zh-TW': '婚姻長久合盤', 'zh-CN': '婚姻长久合盘', 'ja-JP': '結婚相性合盤' },
  situationship: { 'zh-TW': '曖昧推進合盤', 'zh-CN': '暧昧推进合盘', 'ja-JP': '片想い・曖昧合盤' },
  friendship: { 'zh-TW': '摯友默契合盤', 'zh-CN': '挚友默契合盘', 'ja-JP': '親友相性合盤' },
  family: { 'zh-TW': '父母親屬合盤', 'zh-CN': '父母亲属合盘', 'ja-JP': '家族・親族合盤' },
  business: { 'zh-TW': '事業合夥合盤', 'zh-CN': '事业合伙合盘', 'ja-JP': 'ビジネス相性合盤' },
};

/**
 * Renders a viral 9:16 (IG Story / 小紅書 / 抖音) or 3:4 Dual-Chart Compatibility Poster
 * complete with big serif score ring, mirrored Day Masters, 4-Pillar harmony, and scannable QR code.
 */
export async function renderCompatPoster(options: CompatPosterRenderOptions): Promise<string> {
  const {
    result,
    lang,
    ratio,
    theme = 'cosmic',
    hidePrivacy,
    siteUrl,
    qrUrl,
    relationLabel,
  } = options;

  const isCosmic = theme === 'cosmic';
  const isTall = ratio === '9:16';
  const width = 1080;
  const height = isTall ? 1920 : 1440;

  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // ignore
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const serif =
    lang === 'ja-JP'
      ? '"Noto Serif SC", "Hiragino Mincho ProN", Georgia, serif'
      : '"Noto Serif SC", "Songti TC", "Songti SC", Georgia, serif';
  const sans =
    lang === 'ja-JP'
      ? '"Hiragino Kaku Gothic ProN", "Yu Gothic", -apple-system, sans-serif'
      : '"PingFang TC", "PingFang SC", "Microsoft JhengHei", -apple-system, sans-serif';
  const mono = 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';

  const pal = isCosmic
    ? {
        frameOuter: 'rgba(240, 185, 75, 0.48)',
        frameInner: 'rgba(167, 139, 250, 0.25)',
        cardBg: 'rgba(26, 12, 56, 0.88)',
        cardSoftBg: 'rgba(20, 9, 44, 0.92)',
        cardBorder: 'rgba(167, 139, 250, 0.28)',
        rule: 'rgba(240, 185, 75, 0.28)',
        inkPrimary: '#FAF7F2',
        inkSecondary: '#DDD4F6',
        inkMuted: '#ABA0CC',
        accent: '#F5C96B',
        rose: '#F48A7E',
      }
    : {
        frameOuter: '#DDD4C5',
        frameInner: '#EAE2D5',
        cardBg: '#FCFBF8',
        cardSoftBg: '#F6F2EA',
        cardBorder: '#E4DBCD',
        rule: '#E2D9CB',
        inkPrimary: '#1E1D1B',
        inkSecondary: '#3D3933',
        inkMuted: '#7A7267',
        accent: '#B25749',
        rose: '#B25749',
      };

  // Background
  if (isCosmic) {
    drawCosmicStarfield(ctx, width, height);
  } else {
    const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
    bgGrad.addColorStop(0, '#F7F4ED');
    bgGrad.addColorStop(1, '#EFE9DD');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);
  }

  const pad = 50;
  ctx.strokeStyle = pal.frameOuter;
  ctx.lineWidth = 2;
  roundRectPath(ctx, pad, pad, width - pad * 2, height - pad * 2, 24);
  ctx.stroke();

  ctx.strokeStyle = pal.frameInner;
  ctx.lineWidth = 1;
  roundRectPath(ctx, pad + 10, pad + 10, width - (pad + 10) * 2, height - (pad + 10) * 2, 18);
  ctx.stroke();

  const innerX = pad + 42;
  const innerW = width - (pad + 42) * 2;
  let cursorY = pad + 48;

  // Masthead
  const sealSize = 54;
  const brandLogoImg = await loadImage(brandLogoUrl);
  const sealCx = innerX + sealSize / 2;
  const sealCy = cursorY + sealSize / 2;
  if (brandLogoImg) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(sealCx, sealCy, sealSize / 2, 0, Math.PI * 2);
    ctx.clip();
    const ds = sealSize * 1.095;
    ctx.drawImage(brandLogoImg, sealCx - ds / 2, sealCy - ds / 2, ds, ds);
    ctx.restore();
  }

  const brandName = lang === 'ja-JP' ? '時猫観象' : lang === 'zh-CN' ? '时猫观象' : '時猫觀象';
  const relText = relationLabel || RELATION_LABEL_MAP[result.relationType][lang];
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = pal.inkPrimary;
  ctx.font = `600 32px ${serif}`;
  ctx.fillText(brandName, innerX + sealSize + 18, cursorY + 2);
  ctx.fillStyle = pal.inkMuted;
  ctx.font = `500 15px ${mono}`;
  ctx.fillText(`TOKINEKO · DUAL CHART`, innerX + sealSize + 19, cursorY + 38);

  ctx.textAlign = 'right';
  ctx.fillStyle = pal.accent;
  ctx.font = `600 22px ${serif}`;
  ctx.fillText(relText, innerX + innerW, cursorY + 14);

  cursorY += sealSize + 24;
  ctx.strokeStyle = pal.rule;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(innerX, cursorY);
  ctx.lineTo(innerX + innerW, cursorY);
  ctx.stroke();
  cursorY += 28;

  // Score Hero Card
  const heroH = isTall ? 440 : 320;
  ctx.fillStyle = pal.cardBg;
  roundRectPath(ctx, innerX, cursorY, innerW, heroH, 24);
  ctx.fill();
  ctx.strokeStyle = pal.cardBorder;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const scoreCx = innerX + innerW / 2;
  const ringR = isTall ? 116 : 90;
  const ringCy = cursorY + (isTall ? 156 : 122);

  // Outer celestial ring
  ctx.strokeStyle = isCosmic ? 'rgba(167, 139, 250, 0.25)' : '#E7DEC9';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(scoreCx, ringCy, ringR, 0, Math.PI * 2);
  ctx.stroke();

  // Score arc
  const startAngle = -Math.PI / 2;
  const endAngle = startAngle + (Math.PI * 2 * Math.min(100, Math.max(10, result.score))) / 100;
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(scoreCx, ringCy, ringR, startAngle, endAngle);
  ctx.stroke();
  ctx.lineCap = 'butt';

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = pal.inkPrimary;
  ctx.font = `700 ${isTall ? 78 : 62}px ${serif}`;
  ctx.fillText(`${result.score}%`, scoreCx, ringCy - 6);

  ctx.fillStyle = pal.accent;
  ctx.font = `600 18px ${sans}`;
  const scoreSub =
    lang === 'ja-JP' ? '総合相性スコア' : lang === 'zh-CN' ? '双盘综合契合度' : '雙盤綜合契合度';
  ctx.fillText(scoreSub, scoreCx, ringCy + (isTall ? 52 : 42));

  // Person A × Person B Names
  const nameA = hidePrivacy
    ? `${lang === 'ja-JP' ? 'ご本人 A' : '甲方 A'} (${result.chartA.bazi.dayMaster}${ELEMENT_HEX[result.chartA.bazi.dayMasterElement].char})`
    : `${result.chartA.input.name || 'A'} · ${result.chartA.bazi.dayMaster}${ELEMENT_HEX[result.chartA.bazi.dayMasterElement].char}`;
  const nameB = hidePrivacy
    ? `${lang === 'ja-JP' ? 'お相手 B' : '乙方 B'} (${result.chartB.bazi.dayMaster}${ELEMENT_HEX[result.chartB.bazi.dayMasterElement].char})`
    : `${result.chartB.input.name || 'B'} · ${result.chartB.bazi.dayMaster}${ELEMENT_HEX[result.chartB.bazi.dayMasterElement].char}`;

  ctx.textBaseline = 'top';
  ctx.fillStyle = pal.inkPrimary;
  ctx.font = `600 ${isTall ? 30 : 25}px ${serif}`;
  ctx.fillText(`${nameA}  ×  ${nameB}`, scoreCx, ringCy + ringR + (isTall ? 34 : 22));

  const mingA =
    result.chartA.ziwei.palaces[result.chartA.ziwei.lifePalaceIndex]?.majorStars
      .map((s) => s.name)
      .join('·') || '命無正曜';
  const mingB =
    result.chartB.ziwei.palaces[result.chartB.ziwei.lifePalaceIndex]?.majorStars
      .map((s) => s.name)
      .join('·') || '命無正曜';
  ctx.fillStyle = pal.inkMuted;
  ctx.font = `500 18px ${sans}`;
  ctx.fillText(
    wrapText(ctx, `${mingA}  ×  ${mingB}`, innerW - 64, 1)[0] || '',
    scoreCx,
    ringCy + ringR + (isTall ? 78 : 58)
  );

  cursorY += heroH + 24;

  // Dual Four Pillars Mirror Card
  const mirrorH = isTall ? 330 : 246;
  ctx.fillStyle = pal.cardBg;
  roundRectPath(ctx, innerX, cursorY, innerW, mirrorH, 22);
  ctx.fill();
  ctx.strokeStyle = pal.cardBorder;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const pLabels = lang === 'zh-CN' ? ['年柱', '月柱', '日柱', '时柱'] : ['年柱', '月柱', '日柱', '時柱'];
  ctx.textAlign = 'left';
  ctx.fillStyle = pal.accent;
  ctx.font = `600 17px ${sans}`;
  ctx.fillText(
    lang === 'ja-JP' ? '四柱対照 · エネルギー響き合い' : lang === 'zh-CN' ? '四柱对照 · 干支感应一览' : '四柱對照 · 干支感應一覽',
    innerX + 28,
    cursorY + 20
  );

  const colW = (innerW - 56) / 4;
  const rowAY = cursorY + (isTall ? 74 : 58);
  const rowBY = cursorY + (isTall ? 202 : 148);
  const boxS = isTall ? 68 : 52;

  for (let i = 0; i < 4; i += 1) {
    const cx = innerX + 28 + colW * i + colW / 2;
    const pA = result.chartA.bazi.pillars[i];
    const pB = result.chartB.bazi.pillars[i];

    ctx.textAlign = 'center';
    ctx.fillStyle = i === 2 ? pal.accent : pal.inkMuted;
    ctx.font = `600 16px ${sans}`;
    ctx.fillText(pLabels[i], cx, rowAY - 24);

    // Person A gan+zhi
    const stA = ELEMENT_HEX[pA.ganElement];
    ctx.fillStyle = stA.solid;
    roundRectPath(ctx, cx - boxS - 4, rowAY, boxS, boxS, 12);
    ctx.fill();
    ctx.fillStyle = '#FCFBF8';
    ctx.font = `600 ${isTall ? 32 : 25}px ${serif}`;
    ctx.textBaseline = 'middle';
    ctx.fillText(pA.gan, cx - boxS / 2 - 4, rowAY + boxS / 2 + 1);

    const stAZ = ELEMENT_HEX[pA.zhiElement];
    ctx.fillStyle = stAZ.soft;
    roundRectPath(ctx, cx + 4, rowAY, boxS, boxS, 12);
    ctx.fill();
    ctx.fillStyle = stAZ.text;
    ctx.fillText(pA.zhi, cx + boxS / 2 + 4, rowAY + boxS / 2 + 1);

    // Subtle connector dot
    ctx.fillStyle = pal.accent;
    ctx.font = `500 16px ${sans}`;
    ctx.fillText('×', cx, (rowAY + boxS + rowBY) / 2);

    // Person B gan+zhi
    const stB = ELEMENT_HEX[pB.ganElement];
    ctx.fillStyle = stB.solid;
    roundRectPath(ctx, cx - boxS - 4, rowBY, boxS, boxS, 12);
    ctx.fill();
    ctx.fillStyle = '#FCFBF8';
    ctx.font = `600 ${isTall ? 32 : 25}px ${serif}`;
    ctx.fillText(pB.gan, cx - boxS / 2 - 4, rowBY + boxS / 2 + 1);

    const stBZ = ELEMENT_HEX[pB.zhiElement];
    ctx.fillStyle = stBZ.soft;
    roundRectPath(ctx, cx + 4, rowBY, boxS, boxS, 12);
    ctx.fill();
    ctx.fillStyle = stBZ.text;
    ctx.fillText(pB.zhi, cx + boxS / 2 + 4, rowBY + boxS / 2 + 1);
    ctx.textBaseline = 'top';
  }

  cursorY += mirrorH + 24;

  // Highlights & Verdict Card
  const footerY = height - pad - 126;
  const bodyH = Math.max(160, footerY - 22 - cursorY);
  ctx.fillStyle = pal.cardSoftBg;
  roundRectPath(ctx, innerX, cursorY, innerW, bodyH, 22);
  ctx.fill();
  ctx.strokeStyle = pal.cardBorder;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  let ty = cursorY + 24;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = pal.accent;
  ctx.font = `600 18px ${sans}`;
  ctx.fillText(
    lang === 'ja-JP' ? '— 二人のご縁ハイライト' : lang === 'zh-CN' ? '— 双人关系核心洞察' : '— 雙人關係核心洞察',
    innerX + 28,
    ty
  );
  ty += 38;

  const bullets = result.highlights.slice(0, isTall ? 4 : 2);
  ctx.fillStyle = pal.inkPrimary;
  ctx.font = `500 ${isTall ? 21 : 19}px ${sans}`;
  for (const hl of bullets) {
    const lines = wrapText(ctx, `•  ${hl}`, innerW - 56, 2);
    for (const l of lines) {
      if (ty + 30 > cursorY + bodyH - 80) break;
      ctx.fillText(l, innerX + 28, ty);
      ty += isTall ? 32 : 28;
    }
    ty += 8;
  }

  if (ty + 36 < cursorY + bodyH - 20) {
    ctx.strokeStyle = pal.rule;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(innerX + 28, ty + 4);
    ctx.lineTo(innerX + innerW - 28, ty + 4);
    ctx.stroke();
    ty += 22;

    ctx.fillStyle = pal.inkSecondary;
    ctx.font = `400 ${isTall ? 22 : 19}px ${serif}`;
    const maxSumLines = Math.max(1, Math.floor((cursorY + bodyH - 18 - ty) / (isTall ? 36 : 30)));
    const sumLines = wrapText(ctx, result.freeSummary, innerW - 56, maxSumLines);
    for (const sl of sumLines) {
      ctx.fillText(sl, innerX + 28, ty);
      ty += isTall ? 36 : 30;
    }
  }

  // Footer + Real Scannable QR Code
  ctx.strokeStyle = pal.rule;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(innerX, footerY);
  ctx.lineTo(innerX + innerW, footerY);
  ctx.stroke();

  const qrSize = 96;
  const qrBoxPad = 6;
  const qrOuter = qrSize + qrBoxPad * 2;
  const qrX = innerX + innerW - qrOuter;
  const qrY = footerY + 16;
  const resolvedQrUrl = qrUrl || `${(siteUrl || 'https://shimaolab.com').replace(/\/+$/, '')}/compatibility`;
  const qrImg = await loadQrImage(resolvedQrUrl);
  if (qrImg) {
    ctx.fillStyle = '#FFFFFF';
    roundRectPath(ctx, qrX, qrY, qrOuter, qrOuter, 12);
    ctx.fill();
    ctx.strokeStyle = isCosmic ? 'rgba(240, 185, 75, 0.55)' : '#DFD6C7';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.drawImage(qrImg, qrX + qrBoxPad, qrY + qrBoxPad, qrSize, qrSize);
  }

  const maxFooterTextW = innerW - qrOuter - 24;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = pal.inkPrimary;
  ctx.font = `600 21px ${serif}`;
  ctx.fillText(
    lang === 'ja-JP'
      ? '星が照らす、ふたりの心地よい距離感'
      : lang === 'zh-CN'
        ? '观二人五行互补，读懂相处里的温柔与默契'
        : '觀二人五行互補，讀懂相處裡的溫柔與默契',
    innerX,
    footerY + 22,
    maxFooterTextW
  );
  ctx.fillStyle = pal.accent;
  ctx.font = `600 17px ${sans}`;
  ctx.fillText(
    lang === 'ja-JP'
      ? 'QRコードで二人の無料相性合盤を試す'
      : lang === 'zh-CN'
        ? '扫码免费测测你和 TA 的八字 × 紫微契合度'
        : '掃碼免費測測你和 TA 的八字 × 紫微契合度',
    innerX,
    footerY + 56,
    maxFooterTextW
  );
  ctx.fillStyle = pal.inkMuted;
  ctx.font = `500 16px ${mono}`;
  ctx.fillText(sanitizeDisplayHost(resolvedQrUrl), innerX, footerY + 86);

  return canvas.toDataURL('image/png', 1.0);
}
