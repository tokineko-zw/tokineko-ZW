import type { Lang } from './i18n';
import {
  getLocalizedStickCode,
  type FortuneStick,
  type TodayAlmanac,
} from './fortuneSticks';
import brandLogoUrl from '../assets/images/tokineko_brand_logo_1796811882424.jpg';

function loadLogoImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export interface DailyStickPosterOptions {
  almanac: TodayAlmanac;
  stick: FortuneStick;
  lang: Lang;
  siteHost?: string;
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

function wrapLines(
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
    const next = current + ch;
    if (ctx.measureText(next).width > maxWidth && current.length > 0) {
      lines.push(current);
      current = ch;
      if (lines.length >= maxLines) break;
    } else {
      current = next;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  if (lines.length === maxLines) {
    const joined = lines.join('');
    if (joined.length < text.replace(/\n/g, '').length) {
      const last = lines[maxLines - 1];
      lines[maxLines - 1] = last.slice(0, Math.max(1, last.length - 1)) + '…';
    }
  }
  return lines;
}

const POSTER_LABELS: Record<
  Lang,
  {
    brand: string;
    sealTop: string;
    sealBottom: string;
    eyebrow: string;
    yi: string;
    ji: string;
    yiFallback: string;
    jiFallback: string;
    overall: string;
    career: string;
    love: string;
    luckyColor: string;
    luckyDir: string;
    todayAction: string;
    footerTagline: string;
    footerMeta: string;
  }
> = {
  'zh-CN': {
    brand: '时猫观象',
    sealTop: '观',
    sealBottom: '象',
    eyebrow: 'DAILY OMIKUJI · 每日干支灵签',
    yi: '宜',
    ji: '忌',
    yiFallback: '静心修身',
    jiFallback: '急躁动气',
    overall: '总势',
    career: '事业财运',
    love: '感情人际',
    luckyColor: '开运矿物色',
    luckyDir: '吉方',
    todayAction: '今日小行动',
    footerTagline: '借星辰一盏灯，缓步读懂岁月的章法',
    footerMeta: '每日观象灵签 · 八字 × 紫微斗数',
  },
  'zh-TW': {
    brand: '時猫觀象',
    sealTop: '觀',
    sealBottom: '象',
    eyebrow: 'DAILY OMIKUJI · 每日干支靈籤',
    yi: '宜',
    ji: '忌',
    yiFallback: '靜心修身',
    jiFallback: '急躁動氣',
    overall: '總勢',
    career: '事業財運',
    love: '感情人際',
    luckyColor: '開運礦物色',
    luckyDir: '吉方',
    todayAction: '今日小行動',
    footerTagline: '借星辰一盞燈，緩步讀懂歲月的章法',
    footerMeta: '每日觀象靈籤 · 八字 × 紫微斗數',
  },
  'ja-JP': {
    brand: '時猫観象',
    sealTop: '観',
    sealBottom: '象',
    eyebrow: 'DAILY OMIKUJI · 今日の干支おみくじ',
    yi: '吉事',
    ji: '控えめ',
    yiFallback: '静養',
    jiFallback: '無理な決断',
    overall: '総合運',
    career: '仕事・財運',
    love: '恋愛・対人',
    luckyColor: '開運カラー',
    luckyDir: '吉方位',
    todayAction: '今日の小さな開運行動',
    footerTagline: '星辰の灯りで、歳月のリズムを静かに読み解く',
    footerMeta: '毎日の観象霊籤 · 四柱推命 × 紫微斗数',
  },
};

/**
 * Renders a 1080×1440 (3:4 Xiaohongshu / social-ready) Song-minimalist
 * daily fortune stick card and returns a PNG data URL.
 */
export async function renderDailyStickPoster(
  options: DailyStickPosterOptions
): Promise<string> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with fallback system fonts if font readiness fails
    }
  }

  const { almanac, stick, lang, siteHost = 'shimaolab.com' } = options;
  const copy = stick.copy[lang];
  const stickCode = getLocalizedStickCode(stick, lang);
  const l = POSTER_LABELS[lang];

  const W = 1080;
  const H = 1440;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  const SERIF = '"Noto Serif SC", "Noto Serif TC", "Noto Serif JP", "Songti SC", Georgia, serif';
  const SANS = '"Noto Sans SC", "Noto Sans TC", "Noto Sans JP", "PingFang SC", -apple-system, sans-serif';
  const MONO = '"IBM Plex Mono", ui-monospace, SFMono-Regular, monospace';

  // 1. Song Xuan-paper background
  ctx.fillStyle = '#F6F3EC';
  ctx.fillRect(0, 0, W, H);

  // Subtle Xuan-paper dot grain
  ctx.fillStyle = 'rgba(30, 29, 27, 0.028)';
  for (let gx = 24; gx < W; gx += 28) {
    for (let gy = 24; gy < H; gy += 28) {
      ctx.fillRect(gx, gy, 1.5, 1.5);
    }
  }

  // Subtle double architectural border
  ctx.strokeStyle = '#DDD6C9';
  ctx.lineWidth = 2;
  roundRectPath(ctx, 36, 36, W - 72, H - 72, 24);
  ctx.stroke();

  ctx.strokeStyle = '#EAE4D9';
  ctx.lineWidth = 1;
  roundRectPath(ctx, 48, 48, W - 96, H - 96, 18);
  ctx.stroke();

  const padX = 82;
  const innerW = W - padX * 2;
  let y = 104;

  // 2. Top Brand Row + Circular Mystical Cat Logo + Date
  const logoSize = 60;
  const logoCx = padX + logoSize / 2;
  const logoCy = y + 25;
  const brandLogoImg = await loadLogoImage(brandLogoUrl);
  if (brandLogoImg) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(logoCx, logoCy, logoSize / 2, 0, Math.PI * 2);
    ctx.clip();
    const drawSize = logoSize * 1.095;
    ctx.drawImage(
      brandLogoImg,
      logoCx - drawSize / 2,
      logoCy - drawSize / 2,
      drawSize,
      drawSize
    );
    ctx.restore();
    ctx.strokeStyle = '#D7C9AE';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(logoCx, logoCy, logoSize / 2, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#1E1C1A';
    ctx.beginPath();
    ctx.arc(logoCx, logoCy, logoSize / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#EFE2C6';
    ctx.font = `600 20px ${SERIF}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(l.sealTop, logoCx, logoCy);
  }

  // Brand title
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#1E1D1B';
  ctx.font = `600 34px ${SERIF}`;
  ctx.fillText(l.brand, padX + 76, y + 26);

  ctx.fillStyle = '#9A9389';
  ctx.font = `500 17px ${MONO}`;
  ctx.fillText('TOKINEKO', padX + 78, y + 52);

  // Right-aligned Solar + Lunar date
  ctx.textAlign = 'right';
  ctx.fillStyle = '#1E1D1B';
  ctx.font = `600 26px ${SERIF}`;
  ctx.fillText(almanac.solarLabel, W - padX, y + 22);

  ctx.fillStyle = '#6A655D';
  ctx.font = `400 20px ${SANS}`;
  const lunarFull = almanac.jieQi
    ? `${almanac.lunarLabel} · ${almanac.jieQi}`
    : almanac.lunarLabel;
  ctx.fillText(lunarFull, W - padX, y + 52);

  y += 92;

  // Hairline divider
  ctx.strokeStyle = '#DFD9CE';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(padX, y);
  ctx.lineTo(W - padX, y);
  ctx.stroke();

  y += 28;

  // 3. Real GanZhi + Yi/Ji Almanac Bar
  const almanacH = 122;
  ctx.fillStyle = '#FCFBF8';
  ctx.strokeStyle = '#E5DFD5';
  ctx.lineWidth = 1.5;
  roundRectPath(ctx, padX, y, innerW, almanacH, 16);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#4A463F';
  ctx.font = `500 22px ${MONO}`;
  ctx.fillText(almanac.ganZhiLine, padX + 28, y + 44);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#9A9389';
  ctx.font = `500 21px ${SERIF}`;
  ctx.fillText(almanac.dayNaYin, W - padX - 28, y + 44);

  // Subtle internal line
  ctx.strokeStyle = '#EDE8DF';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(padX + 28, y + 62);
  ctx.lineTo(W - padX - 28, y + 62);
  ctx.stroke();

  // Yi & Ji row
  const yiText = almanac.yi.join(' · ') || l.yiFallback;
  const jiText = almanac.ji.join(' · ') || l.jiFallback;

  ctx.textAlign = 'left';
  ctx.font = `600 21px ${SERIF}`;
  ctx.fillStyle = '#6B8874';
  ctx.fillText(l.yi, padX + 28, y + 98);
  const yiLabelW = ctx.measureText(l.yi).width;
  ctx.font = `400 20px ${SANS}`;
  ctx.fillStyle = '#3F3C36';
  const yiClipped = wrapLines(ctx, yiText, innerW / 2 - yiLabelW - 44, 1)[0] || '';
  ctx.fillText(yiClipped, padX + 28 + yiLabelW + 12, y + 98);

  const midX = padX + innerW / 2 + 12;
  ctx.font = `600 21px ${SERIF}`;
  ctx.fillStyle = '#B25749';
  ctx.fillText(l.ji, midX, y + 98);
  const jiLabelW = ctx.measureText(l.ji).width;
  ctx.font = `400 20px ${SANS}`;
  ctx.fillStyle = '#6A655D';
  const jiClipped = wrapLines(ctx, jiText, innerW / 2 - jiLabelW - 44, 1)[0] || '';
  ctx.fillText(jiClipped, midX + jiLabelW + 12, y + 98);

  y += almanacH + 30;

  // 4. Main Fortune Slip Centerpiece Card
  const cardTop = y;
  const cardH = 852;
  ctx.fillStyle = '#FCFBF8';
  ctx.strokeStyle = '#DFD9CE';
  ctx.lineWidth = 1.5;
  roundRectPath(ctx, padX, cardTop, innerW, cardH, 22);
  ctx.fill();
  ctx.stroke();

  // Delicate top cinnabar bar accent
  ctx.fillStyle = '#B25749';
  roundRectPath(ctx, padX + innerW / 2 - 42, cardTop, 84, 5, 2.5);
  ctx.fill();

  let cy = cardTop + 48;

  // Eyebrow
  ctx.textAlign = 'center';
  ctx.fillStyle = '#9A9389';
  ctx.font = `500 16px ${MONO}`;
  ctx.fillText(l.eyebrow, W / 2, cy);
  cy += 50;

  // Stick Code + Rank Stamp centered row
  ctx.font = `600 22px ${SERIF}`;
  const rankW = ctx.measureText(copy.rankLabel).width + 32;
  ctx.font = `500 22px ${MONO}`;
  const codeW = ctx.measureText(stickCode).width;
  const groupW = codeW + 18 + rankW;
  const groupStartX = W / 2 - groupW / 2;

  ctx.textAlign = 'left';
  ctx.fillStyle = '#6A655D';
  ctx.fillText(stickCode, groupStartX, cy);

  const badgeX = groupStartX + codeW + 18;
  ctx.strokeStyle = '#B25749';
  ctx.lineWidth = 1.8;
  roundRectPath(ctx, badgeX, cy - 26, rankW, 36, 6);
  ctx.stroke();

  ctx.fillStyle = '#B25749';
  ctx.font = `600 21px ${SERIF}`;
  ctx.textAlign = 'center';
  ctx.fillText(copy.rankLabel, badgeX + rankW / 2, cy);

  cy += 64;

  // Big Fortune Title
  ctx.textAlign = 'center';
  ctx.fillStyle = '#1E1D1B';
  ctx.font = `600 44px ${SERIF}`;
  ctx.fillText(copy.title, W / 2, cy);

  cy += 38;

  // 4-Line Poetic Verse Frame
  const poemPadX = padX + 42;
  const poemW = innerW - 84;
  const poemH = 152;
  ctx.fillStyle = '#F6F3EC';
  ctx.strokeStyle = '#E8E2D8';
  ctx.lineWidth = 1.5;
  roundRectPath(ctx, poemPadX, cy, poemW, poemH, 16);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#1E1D1B';
  ctx.font = `500 ${lang === 'ja-JP' ? 23 : 28}px ${SERIF}`;
  ctx.textAlign = 'center';
  // 2×2 editorial poem layout
  const col1X = poemPadX + poemW * 0.27;
  const col2X = poemPadX + poemW * 0.73;
  ctx.fillText(copy.poem[0], col1X, cy + 58);
  ctx.fillText(copy.poem[1], col2X, cy + 58);
  ctx.fillText(copy.poem[2], col1X, cy + 114);
  ctx.fillText(copy.poem[3], col2X, cy + 114);

  cy += poemH + 40;

  // 3-Axis Readings
  const axes = [
    { label: l.overall, text: copy.overall },
    { label: l.career, text: copy.career },
    { label: l.love, text: copy.love },
  ];
  const readingX = padX + 44;
  const readingW = innerW - 88;

  for (const axis of axes) {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#1E1D1B';
    ctx.font = `600 22px ${SERIF}`;
    ctx.fillText(axis.label, readingX, cy);

    // Subtle dot divider
    const lw = ctx.measureText(axis.label).width;
    ctx.fillStyle = '#B25749';
    ctx.beginPath();
    ctx.arc(readingX + lw + 16, cy - 7, 3, 0, Math.PI * 2);
    ctx.fill();

    cy += 32;
    ctx.fillStyle = '#4A463F';
    ctx.font = `400 21px ${SANS}`;
    const lines = wrapLines(ctx, axis.text, readingW, 2);
    for (const line of lines) {
      ctx.fillText(line, readingX, cy);
      cy += 31;
    }
    cy += 18;
  }

  // Lucky Mineral Color & Lucky Direction row
  const luckyY = cardTop + cardH - 152;
  ctx.strokeStyle = '#EDE8DF';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(readingX, luckyY - 18);
  ctx.lineTo(W - readingX, luckyY - 18);
  ctx.stroke();

  // Swatch circle
  ctx.fillStyle = stick.luckyColorHex;
  ctx.beginPath();
  ctx.arc(readingX + 12, luckyY + 12, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(30,29,27,0.15)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#9A9389';
  ctx.font = `400 20px ${SANS}`;
  ctx.fillText(l.luckyColor, readingX + 34, luckyY + 19);
  const lcLabelW = ctx.measureText(l.luckyColor).width;
  ctx.fillStyle = '#1E1D1B';
  ctx.font = `600 21px ${SERIF}`;
  ctx.fillText(copy.luckyColorName, readingX + 34 + lcLabelW + 12, luckyY + 19);

  // Right-aligned lucky direction
  ctx.textAlign = 'right';
  ctx.fillStyle = '#1E1D1B';
  ctx.font = `600 21px ${SERIF}`;
  ctx.fillText(copy.luckyDirection, W - readingX, luckyY + 19);
  const dirValW = ctx.measureText(copy.luckyDirection).width;
  ctx.fillStyle = '#9A9389';
  ctx.font = `400 20px ${SANS}`;
  ctx.fillText(l.luckyDir, W - readingX - dirValW - 12, luckyY + 19);

  // Highlighted Today Action Box at bottom of card
  const actionY = cardTop + cardH - 102;
  const actionH = 72;
  ctx.fillStyle = '#F6F3EC';
  roundRectPath(ctx, readingX, actionY, readingW, actionH, 12);
  ctx.fill();

  // Cinnabar left accent rule
  ctx.fillStyle = '#B25749';
  roundRectPath(ctx, readingX, actionY, 6, actionH, 3);
  ctx.fill();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#B25749';
  ctx.font = `600 20px ${SERIF}`;
  const actionPrefix = `${l.todayAction}：`;
  ctx.fillText(actionPrefix, readingX + 24, actionY + 44);
  const apW = ctx.measureText(actionPrefix).width;

  ctx.fillStyle = '#1E1D1B';
  ctx.font = `400 20px ${SANS}`;
  const actionClipped = wrapLines(ctx, copy.actionTip, readingW - apW - 42, 1)[0] || '';
  ctx.fillText(actionClipped, readingX + 24 + apW, actionY + 44);

  // 5. Quiet Editorial Footer
  const footerY = H - 108;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#6A655D';
  ctx.font = `400 20px ${SERIF}`;
  ctx.fillText(l.footerTagline, padX, footerY);

  ctx.fillStyle = '#9A9389';
  ctx.font = `400 17px ${SANS}`;
  ctx.fillText(l.footerMeta, padX, footerY + 32);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#1E1D1B';
  ctx.font = `500 21px ${MONO}`;
  ctx.fillText(siteHost, W - padX, footerY + 16);

  return canvas.toDataURL('image/png');
}
