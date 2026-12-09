import type { ElementKey, FullChartResult } from './astroEngine';
import type { Lang } from './i18n';
import type { ResolvedChartPersona, SpiritProfile } from './spiritPersonas';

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
  let drawW = w;
  let drawH = h;
  let offsetX = x;
  let offsetY = y;

  if (imgRatio > boxRatio) {
    drawW = h * imgRatio;
    offsetX = x - (drawW - w) / 2;
  } else {
    drawH = w / imgRatio;
    offsetY = y - (drawH - h) / 2;
  }

  ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
  ctx.restore();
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
      ? '"Noto Serif JP", "Noto Serif SC", Georgia, serif'
      : lang === 'zh-TW'
        ? '"Noto Serif TC", "Noto Serif SC", Georgia, serif'
        : '"Noto Serif SC", "Songti SC", Georgia, serif';
  const sans =
    lang === 'ja-JP'
      ? '"Noto Sans JP", "Noto Sans SC", system-ui, sans-serif'
      : lang === 'zh-TW'
        ? '"Noto Sans TC", "Noto Sans SC", system-ui, sans-serif'
        : '"Noto Sans SC", "PingFang SC", system-ui, sans-serif';
  const mono = '"IBM Plex Mono", ui-monospace, monospace';

  const copy = spirit.copy[lang];
  const labels =
    lang === 'ja-JP'
      ? {
          brand: '時猫観象',
          subtitle: '八字 × 紫微合参命書',
          pillars: ['年柱', '月柱', '日柱', '時柱'],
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
            brand: '時猫觀象',
            subtitle: '八字 × 紫微合參命書',
            pillars: ['年柱', '月柱', '日柱', '時柱'],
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
            brand: '时猫观象',
            subtitle: '八字 × 紫微合参命书',
            pillars: ['年柱', '月柱', '日柱', '时柱'],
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
  const pad = isSquare ? 42 : 52;
  ctx.strokeStyle = '#DDD4C5';
  ctx.lineWidth = 2;
  roundRectPath(ctx, pad, pad, width - pad * 2, height - pad * 2, 24);
  ctx.stroke();

  ctx.strokeStyle = '#EAE2D5';
  ctx.lineWidth = 1;
  roundRectPath(ctx, pad + 10, pad + 10, width - (pad + 10) * 2, height - (pad + 10) * 2, 18);
  ctx.stroke();

  const innerX = pad + 44;
  const innerW = width - (pad + 44) * 2;
  let cursorY = pad + (isSquare ? 44 : 58);

  // 2. Top Masthead: Cinnabar Seal + Brand + Chart Metadata
  const sealSize = isSquare ? 46 : 54;
  ctx.fillStyle = '#B25749';
  roundRectPath(ctx, innerX, cursorY, sealSize, sealSize, 10);
  ctx.fill();
  ctx.fillStyle = '#FCFBF8';
  ctx.font = `600 ${isSquare ? 24 : 28}px ${serif}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('時', innerX + sealSize / 2, cursorY + sealSize / 2 + 1);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#1E1D1B';
  ctx.font = `600 ${isSquare ? 30 : 34}px ${serif}`;
  ctx.fillText(labels.brand, innerX + sealSize + 18, cursorY + 2);

  ctx.fillStyle = '#8C8275';
  ctx.font = `500 16px ${mono}`;
  ctx.fillText(`TOKINEKO · ${labels.subtitle}`, innerX + sealSize + 20, cursorY + (isSquare ? 36 : 40));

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
  ctx.fillText(ownerDisplay, innerX + innerW, cursorY + 4);
  ctx.fillStyle = '#7A7267';
  ctx.font = `500 18px ${sans}`;
  ctx.fillText(subDateDisplay, innerX + innerW, cursorY + 34);

  cursorY += sealSize + (isSquare ? 24 : 34);

  // Subtle horizontal rule
  ctx.strokeStyle = '#E2D9CB';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(innerX, cursorY);
  ctx.lineTo(innerX + innerW, cursorY);
  ctx.stroke();

  cursorY += isSquare ? 24 : 34;

  // 3. Core ShenSha Hero Card (Watercolor Portrait + Archetype + Traits)
  const heroH = isSquare ? 345 : isTall ? 540 : 440;
  ctx.fillStyle = '#FCFBF8';
  roundRectPath(ctx, innerX, cursorY, innerW, heroH, 24);
  ctx.fill();
  ctx.strokeStyle = '#E4DBCD';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const imgPad = isSquare ? 22 : 28;
  const imgH = heroH - imgPad * 2;
  const imgW = Math.round(imgH * 0.74);
  const imgX = innerX + imgPad;
  const imgY = cursorY + imgPad;

  // Warm paper card backdrop for illustration
  ctx.fillStyle = '#F6F2E9';
  roundRectPath(ctx, imgX, imgY, imgW, imgH, 18);
  ctx.fill();

  const portraitImg = await loadImage(spirit.image);
  if (portraitImg) {
    drawCoverImage(ctx, portraitImg, imgX, imgY, imgW, imgH, 18);
  } else {
    // Graceful calligraphy fallback
    ctx.fillStyle = spirit.accentColor;
    ctx.font = `600 92px ${serif}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(spirit.sealChar, imgX + imgW / 2, imgY + imgH / 2);
  }

  // Subtle frame around portrait
  ctx.strokeStyle = '#E4DBCD';
  ctx.lineWidth = 1.5;
  roundRectPath(ctx, imgX, imgY, imgW, imgH, 18);
  ctx.stroke();

  // Small cinnabar seal badge top-left of portrait
  const miniSeal = 42;
  ctx.fillStyle = '#B25749';
  roundRectPath(ctx, imgX + 14, imgY + 14, miniSeal, miniSeal, 8);
  ctx.fill();
  ctx.fillStyle = '#FCFBF8';
  ctx.font = `600 22px ${serif}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(spirit.sealChar, imgX + 14 + miniSeal / 2, imgY + 14 + miniSeal / 2 + 1);

  // Right column copy inside Hero Card
  const textX = imgX + imgW + (isSquare ? 28 : 36);
  const textW = innerX + innerW - imgPad - textX;
  let textY = imgY + 6;

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#B25749';
  ctx.font = `600 18px ${sans}`;
  ctx.fillText(`${labels.spiritKicker} · ${spirit.code}`, textX, textY);
  textY += 34;

  ctx.fillStyle = '#1E1D1B';
  ctx.font = `700 ${isSquare ? 42 : 50}px ${serif}`;
  ctx.fillText(copy.name, textX, textY);
  textY += isSquare ? 56 : 66;

  ctx.fillStyle = '#7A5B36';
  ctx.font = `500 ${isSquare ? 20 : 23}px ${serif}`;
  ctx.fillText(copy.archetype, textX, textY);
  textY += isSquare ? 36 : 44;

  // Poetic tagline
  ctx.fillStyle = '#3D3933';
  ctx.font = `400 ${isSquare ? 20 : 23}px ${serif}`;
  const tagLines = wrapText(ctx, `「${copy.tagline}」`, textW, 2);
  tagLines.forEach((line) => {
    ctx.fillText(line, textX, textY);
    textY += isSquare ? 30 : 34;
  });

  textY += isSquare ? 10 : 18;

  // 3 trait keywords (clean editorial inline list, zero heavy pills)
  ctx.fillStyle = '#5C564E';
  ctx.font = `500 ${isSquare ? 18 : 20}px ${sans}`;
  ctx.fillText(copy.traits.join('  ·  '), textX, textY);
  textY += isSquare ? 34 : 44;

  // Plain editorial note inside hero card (for 3:4 & 9:16)
  if (!isSquare) {
    ctx.fillStyle = '#57524A';
    ctx.font = `400 20px ${sans}`;
    const noteLines = wrapText(ctx, copy.plainNote, textW, isTall ? 5 : 3);
    noteLines.forEach((line) => {
      ctx.fillText(line, textX, textY);
      textY += 32;
    });
  }

  // Bottom of hero right column: Other unlocked ShenSha stars
  const unlockedNames = persona.unlockedSpirits
    .slice(0, 5)
    .map((s) => s.copy[lang].name)
    .join(' · ');
  const bottomNoteY = imgY + imgH - (isSquare ? 26 : 30);
  ctx.fillStyle = '#8C8275';
  ctx.font = `500 17px ${sans}`;
  const unlockedWrapped = wrapText(ctx, `${labels.unlockedPrefix}${unlockedNames}`, textW, 1)[0];
  ctx.fillText(unlockedWrapped, textX, bottomNoteY);

  cursorY += heroH + (isSquare ? 22 : 34);

  // 4. Four Pillars BaZi Strip (年 / 月 / 日 / 时) — Crisp Mineral Five Elements Blocks
  const pillarsCardH = isSquare ? 245 : isTall ? 310 : 275;
  ctx.fillStyle = '#FCFBF8';
  roundRectPath(ctx, innerX, cursorY, innerW, pillarsCardH, 22);
  ctx.fill();
  ctx.strokeStyle = '#E4DBCD';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const colW = (innerW - 48) / 4;
  const baseX = innerX + 24;
  const blockSize = isSquare ? 62 : 76;

  chart.bazi.pillars.forEach((p, idx) => {
    const cx = baseX + colW * idx + colW / 2;
    const isDay = idx === 2;

    if (isDay) {
      ctx.fillStyle = '#FAF3EC';
      roundRectPath(ctx, baseX + colW * idx + 8, cursorY + 14, colW - 16, pillarsCardH - 28, 16);
      ctx.fill();
    }

    // Pillar Title + Ten God
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = isDay ? '#B03126' : '#7C756A';
    ctx.font = `600 18px ${sans}`;
    ctx.fillText(`${labels.pillars[idx]} · ${p.tenGod}`, cx, cursorY + (isSquare ? 20 : 24));

    // Heavenly Stem Solid Mineral Block
    const ganSt = ELEMENT_HEX[p.ganElement];
    const ganY = cursorY + (isSquare ? 52 : 62);
    ctx.fillStyle = ganSt.solid;
    roundRectPath(ctx, cx - blockSize / 2, ganY, blockSize, blockSize, 16);
    ctx.fill();

    ctx.fillStyle = '#FCFBF8';
    ctx.font = `600 ${isSquare ? 34 : 42}px ${serif}`;
    ctx.textBaseline = 'middle';
    ctx.fillText(p.gan, cx, ganY + blockSize / 2 + 2);

    ctx.font = `500 13px ${sans}`;
    ctx.fillStyle = 'rgba(252,251,248,0.85)';
    ctx.fillText(ganSt.char, cx + blockSize / 2 - 14, ganY + 14);

    // Earthly Branch Soft Mineral Block
    const zhiSt = ELEMENT_HEX[p.zhiElement];
    const zhiY = ganY + blockSize + (isSquare ? 10 : 14);
    ctx.fillStyle = zhiSt.soft;
    roundRectPath(ctx, cx - blockSize / 2, zhiY, blockSize, blockSize, 16);
    ctx.fill();
    ctx.strokeStyle = zhiSt.border;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = zhiSt.text;
    ctx.font = `600 ${isSquare ? 34 : 42}px ${serif}`;
    ctx.fillText(p.zhi, cx, zhiY + blockSize / 2 + 2);

    ctx.font = `600 13px ${sans}`;
    ctx.fillText(zhiSt.char, cx + blockSize / 2 - 14, zhiY + 14);

    // NaYin + 12 Life Stage at bottom
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#6A655D';
    ctx.font = `500 16px ${sans}`;
    ctx.fillText(`${p.lifeStage} · ${p.naYin}`, cx, zhiY + blockSize + (isSquare ? 10 : 14));
  });

  cursorY += pillarsCardH + (isSquare ? 22 : 30);

  // 5. Five Elements Energy Bar + Ziwei Ming Palace Summary
  const infoCardH = isSquare ? 128 : isTall ? 220 : 165;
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

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#1E1D1B';
  ctx.font = `600 20px ${serif}`;
  ctx.fillText(`${labels.mingPalace}：${mingStars}`, innerX + 28, cursorY + 22);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#7C756A';
  ctx.font = `500 18px ${sans}`;
  ctx.fillText(
    `${chart.ziwei.fiveElementsClass} · ${chart.bazi.strength.levelLabel}`,
    innerX + innerW - 28,
    cursorY + 24
  );

  // Proportional Five Element Ribbon
  const barX = innerX + 28;
  const barW = innerW - 56;
  const barY = cursorY + (isSquare ? 62 : 68);
  const barH = 18;

  ctx.save();
  roundRectPath(ctx, barX, barY, barW, barH, 9);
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
  const legY = barY + 28;
  const legStep = barW / 5;
  ELEMENT_ORDER.forEach((el, idx) => {
    const st = ELEMENT_HEX[el];
    const pct = chart.bazi.strength.weightedScores[el];
    const lx = barX + legStep * idx + legStep / 2;
    ctx.textAlign = 'center';
    ctx.fillStyle = st.text;
    ctx.font = `600 19px ${sans}`;
    ctx.fillText(`${st.char} ${pct}%`, lx, legY);
  });

  if (!isSquare && isTall) {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#5C564E';
    ctx.font = `400 19px ${sans}`;
    ctx.fillText(
      `${chart.bazi.strength.tiaoHouHint}`,
      innerX + 28,
      legY + 46
    );
  }

  cursorY += infoCardH + (isSquare ? 18 : 28);

  // 6. Editorial Reading Excerpt Card (3:4 & 9:16)
  if (!isSquare) {
    const footerReserve = 128;
    const remainingH = height - pad - footerReserve - cursorY;
    if (remainingH >= 130) {
      ctx.fillStyle = '#F6F2EA';
      roundRectPath(ctx, innerX, cursorY, innerW, remainingH, 20);
      ctx.fill();
      ctx.strokeStyle = '#E4DBCD';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#B25749';
      ctx.font = `600 18px ${sans}`;
      ctx.fillText(`— ${labels.readingLabel} · ${chart.juniorReading.keywords.slice(0, 3).join(' · ')}`, innerX + 28, cursorY + 24);

      ctx.fillStyle = '#2E2B27';
      ctx.font = `400 ${isTall ? 24 : 21}px ${serif}`;
      const maxExcerptLines = isTall ? 8 : 4;
      const excerptSource = isTall
        ? `${chart.juniorReading.overviewLead}\n${chart.juniorReading.corePortrait}`
        : chart.juniorReading.overviewLead;
      const excerptLines = wrapText(ctx, excerptSource, innerW - 56, maxExcerptLines);
      let ey = cursorY + 60;
      excerptLines.forEach((line) => {
        ctx.fillText(line, innerX + 28, ey);
        ey += isTall ? 38 : 34;
      });
    }
  }

  // 7. Bottom Footer Signature
  const footerY = height - pad - (isSquare ? 68 : 88);
  ctx.strokeStyle = '#DFD6C7';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(innerX, footerY);
  ctx.lineTo(innerX + innerW, footerY);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#6A655D';
  ctx.font = `500 ${isSquare ? 18 : 20}px ${serif}`;
  ctx.fillText(labels.footerQuote, innerX, footerY + 20);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#8C7A62';
  ctx.font = `500 ${isSquare ? 16 : 18}px ${mono}`;
  const displayUrl = (siteUrl || 'TOKINEKO').replace(/^https?:\/\//, '').replace(/\/$/, '');
  ctx.fillText(displayUrl, innerX + innerW, footerY + 22);

  return canvas.toDataURL('image/png', 1.0);
}
