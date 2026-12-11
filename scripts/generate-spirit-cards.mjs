/**
 * Batch Song-Dynasty Gongbi Spirit Card Illustrator for TOKINEKO (時猫觀象).
 *
 * Usage:
 *   1. Ensure GEMINI_API_KEY is set in .env (with Billing enabled on Google AI Studio,
 *      or pass --vertex if using a Vertex AI Express key with Vertex AI API enabled).
 *   2. Run:
 *        node scripts/generate-spirit-cards.mjs
 *      Optional flags:
 *        --model=gemini-2.5-flash-image   (or gemini-3.1-flash-image / gemini-3-pro-image)
 *        --vertex                         (route through Vertex AI Express endpoint)
 *        --only=baihu,guoyin              (generate specific card IDs only)
 */
import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { GoogleGenAI } from '@google/genai';

const OUT_DIR = path.resolve(process.cwd(), 'src/assets/images');

const HOUSE_STYLE =
  'Vertical 3:4 traditional Chinese Song-dynasty Gongbi (工筆畫) mineral watercolor illustration on a clean, uniform warm cream Xuan-paper background (#FAF8F2). No text, no Chinese characters, no borders, no frames. Fine brown-ink outlines, delicate mineral watercolor washes, centered composition with generous warm paper margin, luminous circular moon halo with faint delicate constellation star-lines behind the subject, swirling auspicious clouds at the base, and a cute fluffy Song-painted cat resting peacefully on a lower cloud.';

const CARDS = [
  // Humanoid celestial deities (人物仙官／仙子)
  {
    id: 'jiangxing',
    subject:
      'Jiang Xing (將星, Celestial General) — a composed, dignified Song-dynasty celestial general in refined antique-gold, ivory, and deep slate-indigo ceremonial armor with flowing silk ribbons, holding a graceful jade-tasseled command banner; muted cinnabar-gold constellation moon halo; cute calico cat on a lower cloud.',
  },
  {
    id: 'kuigang',
    subject:
      'Kui Gang (魁罡, Star-Blade Sovereign) — a poised, charismatic Song-dynasty celestial scholar-warrior in crisp ink-indigo, cream, and muted cinnabar robes with flowing ribbons, with a slender antique bronze-and-jade star sword floating vertically beside them; cool indigo-gold Big Dipper constellation moon halo; sleek black-and-white tuxedo cat on a cloud.',
  },
  {
    id: 'xuetang',
    subject:
      'Xue Tang (學堂, Celestial Academy Scholar) — a serene, scholarly Song-dynasty young maiden in sage-green, warm ivory, and bamboo-gold silk robes with drifting ribbons, holding an unrolled antique paper scroll and a slender jade calligraphy brush beside stacked thread-bound books; soft celadon constellation moon halo; curled cream cat on a cloud.',
  },
  {
    id: 'tianxi',
    subject:
      'Tian Xi (天喜, Celestial Joy Maiden) — a radiant, joyful Song-dynasty celestial maiden in warm peach-blossom, cream, and muted cinnabar silk robes with fluttering ribbons, gently raising a hand as two auspicious magpies glide around her carrying a red silk ribbon; warm rose-gold constellation moon halo; playful orange-and-white cat gazing up from a cloud.',
  },
  {
    id: 'tianguan',
    subject:
      'Tian Guan (天官貴人, Celestial Minister) — a calm, benevolent Song-dynasty celestial scholar-official in deep teal-jade and ivory brocade robes with antique-gold cloud embroidery, holding an ivory court tablet (笏板); warm gold-celadon constellation moon halo; serene ginger tabby cat on a lower cloud.',
  },
  {
    id: 'tongzi',
    subject:
      'Tong Zi (童子煞, Pure-Spirit Youth) — an ethereal, serene Song-dynasty celestial youth in pale celadon and pearl-white flowing robes holding a glowing lotus lantern and bamboo flute; soft jade-silver constellation moon halo; fluffy white kitten sitting on a cloud.',
  },

  // Non-humanoid mythical beasts & sacred artifacts (非人型瑞獸與古韻器物)
  {
    id: 'baihu',
    subject:
      'NON-HUMANOID sacred beast: Bai Hu (白虎, Auspicious White Tiger) — a majestic, serene, dignified Song-dynasty painted celestial White Tiger with silver-cream fur, soft slate stripes, and flowing antique-gold silk ribbons trailing around its paws, poised gracefully atop swirling auspicious clouds; muted cinnabar-gold constellation moon halo; tiny calico kitten peeking calmly from a lower cloud.',
  },
  {
    id: 'guoyin',
    subject:
      'NON-HUMANOID sacred artifact: Guo Yin (國印貴人, Imperial Celestial Jade Seal) — an exquisite carved celadon-and-ivory Song-dynasty imperial jade seal crowned with a coiled auspicious dragon handle and flowing vermilion silk tassels, floating gently above a partially unrolled gilded brocade scroll on auspicious clouds; warm antique-gold constellation moon halo; fluffy ginger tabby cat sitting proudly on a lower cloud.',
  },
  {
    id: 'tianyi_doc',
    subject:
      'NON-HUMANOID sacred artifact: Tian Yi (天醫, Celestial Medicine Gourd) — a luminous Song-dynasty celadon jade double-gourd apothecary flask tied with a soft cinnabar silk cord and jade bead, floating gently over auspicious clouds while emitting soft golden herbal mist surrounded by lingzhi mushrooms and chrysanthemum blossoms; soft sage-jade constellation moon halo; calm spotted cat resting on a cloud.',
  },
  {
    id: 'tianluo',
    subject:
      'NON-HUMANOID sacred artifact: Tian Luo (天羅, Celestial Bronze Armillary Sphere) — an intricate ancient Song-dynasty bronze-and-gold celestial armillary sphere (渾天儀) with nested star-rings and drifting silk ribbons floating gracefully above misty slate-blue auspicious clouds; cool indigo-gold constellation moon halo; curious silver tabby cat gazing up at the rings from a cloud.',
  },
  {
    id: 'xunkong',
    subject:
      'NON-HUMANOID sacred artifact: Xun Kong (空亡, Celestial Bronze Moon Mirror) — an ethereal antique Song-dynasty lotus-rimmed bronze mirror tied with flowing pale celadon silk ribbons, floating gently above misty white lotus blossoms and auspicious clouds, reflecting a serene starry night sky; pale celadon-silver constellation moon halo; fluffy white cat curled peacefully asleep on a cloud.',
  },
  {
    id: 'guchen',
    subject:
      'NON-HUMANOID poetic scene: Gu Chen (孤辰, Lone Crane & Moon Lantern) — a graceful solitary white red-crowned crane perched on a gnarled pine branch beside a softly glowing antique paper lantern above misty mountain clouds; cool slate-blue constellation moon halo; calm grey-and-white cat sitting peacefully on a cloud below.',
  },
  {
    id: 'jinyu',
    subject:
      'NON-HUMANOID sacred artifact: Jin Yu (金輿, Celestial Jade Carriage) — an ornate miniature Song-dynasty gilded-and-celadon cloud carriage with silk canopy curtains and jade chimes floating gracefully on auspicious golden clouds; warm amber-gold constellation moon halo; cute calico cat sitting beside the cloud trail.',
  },
  {
    id: 'tianchu',
    subject:
      'NON-HUMANOID sacred artifact: Tian Chu (天廚貴人, Song Celadon Tea & Feast Vessel) — an exquisite Song-dynasty Ru-ware celadon teapot and delicate porcelain teacup steaming with auspicious fragrant mist alongside golden peaches and osmanthus blossoms on a lacquered tray floating on clouds; warm honey-gold constellation moon halo; plump orange tabby cat sniffing the fragrant mist from a cloud.',
  },
];

async function main() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error('Missing GEMINI_API_KEY in .env');
    process.exit(1);
  }
  const args = process.argv.slice(2);
  const useVertex = args.includes('--vertex');
  const modelArg = args.find((a) => a.startsWith('--model='))?.split('=')[1];
  const onlyArg = args.find((a) => a.startsWith('--only='))?.split('=')[1];
  const onlySet = onlyArg ? new Set(onlyArg.split(',').map((s) => s.trim())) : null;
  const model = modelArg || 'gemini-2.5-flash-image';

  const ai = new GoogleGenAI(useVertex ? { vertexai: true, apiKey } : { apiKey });
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const targets = onlySet ? CARDS.filter((c) => onlySet.has(c.id)) : CARDS;
  console.log(`Generating ${targets.length} Song-Gongbi cards using ${model}${useVertex ? ' (Vertex AI)' : ''}...`);

  for (const card of targets) {
    const outPath = path.join(OUT_DIR, `celestial_${card.id}.jpg`);
    if (fs.existsSync(outPath)) {
      console.log(`[SKIP] ${card.id} already exists`);
      continue;
    }
    try {
      const resp = await ai.models.generateContent({
        model,
        contents: `${HOUSE_STYLE}\nSubject: ${card.subject}`,
        config: {
          responseModalities: ['IMAGE', 'TEXT'],
          imageConfig: { aspectRatio: '3:4' },
        },
      });
      const parts = resp.candidates?.[0]?.content?.parts || [];
      const imgPart = parts.find((p) => p.inlineData?.data);
      if (!imgPart?.inlineData?.data) {
        console.warn(`[WARN] ${card.id}: no image returned`);
        continue;
      }
      const buf = Buffer.from(imgPart.inlineData.data, 'base64');
      fs.writeFileSync(outPath, buf);
      console.log(`[OK] ${card.id} -> ${path.relative(process.cwd(), outPath)} (${Math.round(buf.length / 1024)} KB)`);
      // Brief pause to respect per-minute rate limits
      await new Promise((r) => setTimeout(r, 2500));
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`[ERR] ${card.id}: ${msg.slice(0, 220)}`);
      if (msg.includes('429') || msg.includes('403')) {
        console.error('Stopping early due to quota/billing error. Please enable Billing or retry later.');
        process.exit(1);
      }
    }
  }
}

main();
