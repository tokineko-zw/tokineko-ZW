import type { ElementKey, FullChartResult } from './astroEngine';
import type { Lang } from './i18n';
import type { ResolvedChartPersona, SpiritProfile } from './spiritPersonas';
import brandLogoUrl from '../assets/images/tokineko_brand_logo_1796811882424.jpg';

export type PosterRatio = '3:4' | '9:16' | '1:1';

export interface PosterRenderOptions {
  chart: FullChartResult;
  persona: ResolvedChartPersona;
  spirit: SpiritProfile;
  lang: Lang;
  ratio: PosterRatio;
  hidePrivacy: boolean;
  siteUrl?: string;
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

export async function renderSharePoster(options: PosterRenderOptions): Promise<string> {
  const { chart, persona, spirit, lang, ratio, hidePrivacy, siteUrl } = options;

  const width = 1080;
  const height = ratio === '9:16' ? 1920 : ratio === '1:1' ? 1080 : 1440;
  const isSquare = ratio === '1:1';
  const isTall = ratio === '9:16';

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

  // 1. Warm Song Rice-Paper Background + Subtle Vertical Gradient
  const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
  bgGrad.addColorStop(0, '#F7F4ED');
  bgGrad.addColorStop(0.55, '#F4EFE6');
  bgGrad.addColorStop(1, '#EFE9DD');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle decorative ambient glow behind portrait area
  const glow = ctx.createRadialGradient(width * 0.28, height * 0.28, 30, width * 0.28, height * 0.28, 420);
  glow.addColorStop(0, `${spirit.accentColor}16`);
  glow.addColorStop(1, 'rgba(246, 243, 236, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Outer & inner editorial frames
  const pad = isSquare ? 42 : 50;
  ctx.strokeStyle = '#DDD4C5';
  ctx.lineWidth = 2;
  roundRectPath(ctx, pad, pad, width - pad * 2, height - pad * 2, 24);
  ctx.stroke();

  ctx.strokeStyle = '#EAE2D5';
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
  ctx.fillStyle = '#1E1D1B';
  ctx.font = `600 ${isSquare ? 29 : 33}px ${serif}`;
  ctx.fillText(labels.brand, innerX + sealSize + 18, cursorY + 1);

  ctx.fillStyle = '#8C8275';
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
  ctx.fillStyle = '#1E1D1B';
  ctx.font = `600 22px ${serif}`;
  ctx.fillText(ownerDisplay, innerX + innerW, cursorY + 3);
  ctx.fillStyle = '#7A7267';
  ctx.font = `500 17px ${sans}`;
  ctx.fillText(subDateDisplay, innerX + innerW, cursorY + 33);

  cursorY += sealSize + (isSquare ? 22 : 26);

  // Subtle horizontal rule
  ctx.strokeStyle = '#E2D9CB';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(innerX, cursorY);
  ctx.lineTo(innerX + innerW, cursorY);
  ctx.stroke();

  cursorY += isSquare ? 22 : 26;

  // 3. Core ShenSha Hero Card (Watercolor Portrait + Archetype + Traits)
  const heroH = isSquare ? 345 : isTall ? 520 : 420;
  ctx.fillStyle = '#FCFBF8';
  roundRectPath(ctx, innerX, cursorY, innerW, heroH, 24);
  ctx.fill();
  ctx.strokeStyle = '#E4DBCD';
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
  ctx.fillStyle = '#B25749';
  ctx.font = `600 17px ${sans}`;
  ctx.fillText(`${labels.spiritKicker} · ${spirit.code}`, textX, textY);
  textY += isSquare ? 28 : 30;

  ctx.fillStyle = '#1E1D1B';
  ctx.font = `700 ${isSquare ? 40 : 46}px ${serif}`;
  ctx.fillText(copy.name, textX, textY);
  textY += isSquare ? 52 : 58;

  ctx.fillStyle = '#7A5B36';
  ctx.font = `500 ${isSquare ? 19 : 22}px ${serif}`;
  ctx.fillText(copy.archetype, textX, textY);
  textY += isSquare ? 34 : 38;

  // Poetic tagline
  ctx.fillStyle = '#3D3933';
  ctx.font = `400 ${isSquare ? 19 : 21}px ${serif}`;
  const tagLineH = isSquare ? 28 : 30;
  const tagLines = wrapText(ctx, `「${copy.tagline}」`, textW, 2);
  tagLines.forEach((line) => {
    ctx.fillText(line, textX, textY);
    textY += tagLineH;
  });

  textY += isSquare ? 8 : 12;

  // 3 trait keywords (clean editorial inline list, clamped to 1 line)
  ctx.fillStyle = '#5C564E';
  ctx.font = `500 ${isSquare ? 17 : 18}px ${sans}`;
  const traitsLine = wrapText(ctx, copy.traits.join('  ·  '), textW, 1)[0] || '';
  ctx.fillText(traitsLine, textX, textY);
  textY += isSquare ? 30 : 34;

  // Reserve guaranteed space at bottom of hero right column for hairline + unlocked ShenSha line
  const bottomNoteY = imgY + imgH - (isSquare ? 22 : 24);
  const dividerY = bottomNoteY - 14;

  // Plain editorial note inside hero card (for 3:4 & 9:16) — dynamically capped so it NEVER collides
  if (!isSquare) {
    const noteLineH = isTall ? 31 : 28;
    const availNoteH = dividerY - 10 - textY;
    const maxNoteLines = Math.min(isTall ? 5 : 3, Math.floor((availNoteH + 6) / noteLineH));
    if (maxNoteLines >= 1) {
      ctx.fillStyle = '#57524A';
      ctx.font = `400 ${isTall ? 20 : 18}px ${sans}`;
      const noteLines = wrapText(ctx, copy.plainNote, textW, maxNoteLines);
      noteLines.forEach((line) => {
        ctx.fillText(line, textX, textY);
        textY += noteLineH;
      });
    }
  }

  // Subtle hairline separating body note from unlocked ShenSha footer inside Hero Card
  ctx.strokeStyle = '#ECE4D8';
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
  ctx.fillStyle = '#8C8275';
  ctx.font = `500 16px ${sans}`;
  const unlockedWrapped = wrapText(ctx, `${labels.unlockedPrefix}${unlockedNames}`, textW, 1)[0] || '';
  ctx.fillText(unlockedWrapped, textX, bottomNoteY);

  cursorY += heroH + (isSquare ? 20 : isTall ? 28 : 24);

  // 4. Four Pillars BaZi Strip (年 / 月 / 日 / 时) — Crisp Mineral Five Elements Blocks
  const pillarsCardH = isSquare ? 240 : isTall ? 290 : 256;
  ctx.fillStyle = '#FCFBF8';
  roundRectPath(ctx, innerX, cursorY, innerW, pillarsCardH, 22);
  ctx.fill();
  ctx.strokeStyle = '#E4DBCD';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const colW = (innerW - 48) / 4;
  const baseX = innerX + 24;
  const blockSize = isSquare ? 60 : isTall ? 78 : 72;
  const isUnknownTime = Boolean(chart.ruleMeta?.unknownTime);

  chart.bazi.pillars.forEach((p, idx) => {
    const cx = baseX + colW * idx + colW / 2;
    const isDay = idx === 2;
    const hideHour = isUnknownTime && idx === 3;

    if (isDay) {
      ctx.fillStyle = '#FAF3EC';
      roundRectPath(ctx, baseX + colW * idx + 8, cursorY + 14, colW - 16, pillarsCardH - 28, 16);
      ctx.fill();
    }

    // Pillar Title + Ten God
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = isDay ? '#B03126' : '#7C756A';
    ctx.font = `600 17px ${sans}`;
    ctx.fillText(
      `${labels.pillars[idx]} · ${hideHour ? labels.unknownTimeShort : p.tenGod}`,
      cx,
      cursorY + (isSquare ? 18 : 20)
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
    ctx.fillStyle = '#6A655D';
    ctx.font = `500 15px ${sans}`;
    ctx.fillText(`${p.lifeStage} · ${p.naYin}`, cx, zhiY + blockSize + (isSquare ? 10 : 12));
  });

  cursorY += pillarsCardH + (isSquare ? 20 : isTall ? 28 : 24);

  // 5. Five Elements Energy Bar + Ziwei Ming Palace Summary
  const infoCardH = isSquare ? 132 : isTall ? 200 : 142;
  ctx.fillStyle = '#FCFBF8';
  roundRectPath(ctx, innerX, cursorY, innerW, infoCardH, 20);
  ctx.fill();
  ctx.strokeStyle = '#E4DBCD';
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
  ctx.fillStyle = '#7C756A';
  ctx.font = `500 17px ${sans}`;
  const rightSummaryW = ctx.measureText(rightSummary).width;
  ctx.fillText(rightSummary, innerX + innerW - 28, cursorY + 21);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#1E1D1B';
  ctx.font = `600 19px ${serif}`;
  const leftSummaryMaxW = Math.max(220, innerW - 56 - rightSummaryW - 24);
  const leftSummaryText = wrapText(ctx, `${labels.mingPalace}：${mingStars}`, leftSummaryMaxW, 1)[0] || '';
  ctx.fillText(leftSummaryText, innerX + 28, cursorY + 19);

  // Proportional Five Element Ribbon
  const barX = innerX + 28;
  const barW = innerW - 56;
  const barY = cursorY + (isSquare ? 58 : 60);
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
    ctx.fillStyle = st.text;
    ctx.font = `600 18px ${sans}`;
    ctx.fillText(`${st.char} ${pct}%`, lx, legY);
  });

  if (isTall) {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#5C564E';
    ctx.font = `400 18px ${sans}`;
    const hintText = wrapText(ctx, chart.bazi.strength.tiaoHouHint, innerW - 56, 1)[0] || '';
    ctx.fillText(hintText, innerX + 28, legY + 42);
  }

  cursorY += infoCardH + (isSquare ? 18 : isTall ? 28 : 22);

  // 6. Editorial Reading Excerpt Card (3:4 & 9:16)
  const footerY = height - pad - (isSquare ? 66 : 76);
  if (!isSquare) {
    const remainingH = footerY - 22 - cursorY;
    if (remainingH >= 120) {
      ctx.fillStyle = '#F6F2EA';
      roundRectPath(ctx, innerX, cursorY, innerW, remainingH, 20);
      ctx.fill();
      ctx.strokeStyle = '#E4DBCD';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#B25749';
      ctx.font = `600 17px ${sans}`;
      const readingHeader =
        wrapText(
          ctx,
          `— ${labels.readingLabel} · ${chart.juniorReading.keywords.slice(0, 3).join(' · ')}`,
          innerW - 56,
          1
        )[0] || '';
      ctx.fillText(readingHeader, innerX + 28, cursorY + 22);

      const excerptLineH = isTall ? 38 : 32;
      const excerptStartY = cursorY + 56;
      const maxExcerptLines = Math.max(
        1,
        Math.min(isTall ? 9 : 4, Math.floor((remainingH - 56 - 18) / excerptLineH))
      );

      ctx.fillStyle = '#2E2B27';
      ctx.font = `400 ${isTall ? 23 : 20}px ${serif}`;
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

  // 7. Bottom Footer Signature — Guaranteed Non-Colliding Layout
  ctx.strokeStyle = '#DFD6C7';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(innerX, footerY);
  ctx.lineTo(innerX + innerW, footerY);
  ctx.stroke();

  const displayUrl = sanitizeDisplayHost(siteUrl);
  ctx.textAlign = 'right';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#8C7A62';
  ctx.font = `500 ${isSquare ? 16 : 18}px ${mono}`;
  const urlW = ctx.measureText(displayUrl).width;
  ctx.fillText(displayUrl, innerX + innerW, footerY + 22);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#6A655D';
  ctx.font = `500 ${isSquare ? 18 : 19}px ${serif}`;
  const quoteMaxW = Math.max(180, innerW - urlW - 36);
  const safeFooterQuote = wrapText(ctx, labels.footerQuote, quoteMaxW, 1)[0] || '';
  ctx.fillText(safeFooterQuote, innerX, footerY + 20);

  return canvas.toDataURL('image/png', 1.0);
}
