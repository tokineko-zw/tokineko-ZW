import crypto from 'crypto';
import { GoogleGenAI, Type } from '@google/genai';
import type { Lang } from '../src/lib/i18n';
import type {
  PalmAgeMilestone,
  PalmAuxiliaryLine,
  PalmFocusArea,
  PalmHandSide,
  PalmMountReading,
  PalmRareMark,
  PalmReadingReport,
  PalmSpecialMark,
} from '../src/lib/cmsTypes';

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // 4 MB decoded ceiling

function getGeminiClient(): GoogleGenAI {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY_MISSING');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export interface AnalyzePalmParams {
  imageBase64: string;
  mimeType: string;
  handSide: PalmHandSide;
  gender: 'female' | 'male';
  focusArea: PalmFocusArea;
  lang: Lang;
}

export interface AnalyzePalmOutcome {
  isValidPalmPhoto: boolean;
  rejectionReason?: string;
  report?: PalmReadingReport;
}

export function validatePalmImagePayload(
  rawBase64: unknown,
  rawMimeType: unknown
): { base64: string; mimeType: string } | { error: string } {
  const mimeType = String(rawMimeType || '').trim().toLowerCase();
  if (!ALLOWED_MIME_TYPES.has(mimeType)) {
    return { error: '僅支援 JPG、PNG 或 WebP 格式的手掌照片。' };
  }

  let base64 = String(rawBase64 || '').trim();
  // Strip optional data URL prefix if client sends one
  const prefixMatch = base64.match(/^data:image\/(?:jpeg|jpg|png|webp);base64,(.+)$/i);
  if (prefixMatch) {
    base64 = prefixMatch[1];
  }
  base64 = base64.replace(/\s+/g, '');

  if (base64.length < 120 || !/^[A-Za-z0-9+/=]+$/.test(base64)) {
    return { error: '圖片資料格式不正確，請重新選擇清晰的展開手掌照片。' };
  }

  const approxBytes = Math.floor((base64.length * 3) / 4);
  if (approxBytes > MAX_IMAGE_BYTES) {
    return { error: '手掌照片檔案過大（超過 4MB），請壓縮或重新拍攝後上傳。' };
  }

  return { base64, mimeType };
}

function clampScore(value: unknown, fallback = 80, min = 58, max = 96): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

const VALID_AUX_KEYS = new Set<PalmAuxiliaryLine['key']>([
  'venusRing',
  'sunLine',
  'mercuryLine',
  'marriageLine',
  'braceletLine',
]);

const VALID_MOUNT_KEYS = new Set<PalmMountReading['key']>([
  'jupiter',
  'saturn',
  'apollo',
  'mercury',
  'venus',
  'luna',
]);

export async function analyzePalmImage(params: AnalyzePalmParams): Promise<AnalyzePalmOutcome> {
  const ai = getGeminiClient();

  const langDirective =
    params.lang === 'zh-CN'
      ? '请全程使用自然优雅、具古典宋韵的简体中文输出所有字段，兼具相学专业深度与白话易懂感，温柔克制、绝不恐吓制造焦虑。'
      : params.lang === 'ja-JP'
        ? 'すべての項目を自然で品格のある日本語で出力してください。古典東洋観相と現代手相学の専門性を兼ね備えつつ、穏やかで前向きなトーンを保ち、不安を煽らないでください。'
        : '請全程使用自然優雅、具古典宋韻的繁體中文輸出所有欄位，兼具相學專業深度與白話易懂感，溫柔克制、絕不恐嚇製造焦慮。';

  const handDesc =
    params.handSide === 'left'
      ? '左手（傳統相學多參照先天潛質、原局氣質與內在情感底色）'
      : '右手（傳統相學多參照後天修為、現階段事業格局與現實走向）';
  const genderDesc = params.gender === 'female' ? '女性（坤造）' : '男性（乾造）';
  const focusMap: Record<PalmFocusArea, string> = {
    overall: '綜合五行掌形、四大主線、五大進階輔線（含金星環）與星丘氣勢',
    love: '感情線、金星環（金星帶）、婚姻線走向與親密關係相處模式',
    career: '智慧線、事業線（玉柱紋）、太陽線（成功線）、水星財運線與職場財庫',
    turning: '流年法關鍵年齡節點、近期紋理轉折與趨吉避凶節奏建議',
  };

  const promptText = `你是「時猫觀象 TOKINEKO」的首席東方古典相學與高階手相顧問（精通《麻衣神相》《神相全編》《柳莊相法》之五行掌形、明堂氣色、八丘論與流年法，並融會現代西洋手相學之金星環、太陽線、水星線、星丘分析）。

請仔細放大檢視這張用戶上傳的照片：
1. **合規與清晰度把關**：
   - 先判斷圖片中是否確實包含「清晰可見、能辨識主紋與細紋的人類展開手掌正面（掌心）」。
   - 若圖片是風景、物品、寵物、人臉、手背、嚴重模糊／過暗反光／美顏濾鏡過度磨皮導致掌紋難以看清，請務必將 \`isValidPalmPhoto\` 設為 \`false\`，並在 \`rejectionReason\` 用溫和具體的一句話指出問題並請用戶參考標準拍攝範例重新拍攝（提醒不扣次數）。

2. **若是合規清晰的手掌照片**（\`isValidPalmPhoto: true\`）：
   - 用戶資料：${genderDesc}、拍攝手別為「${handDesc}」、本次重點關注「${focusMap[params.focusArea]}」。
   - **實事求是原則**：務必根據照片中真實可見的掌形比例、指節長短、掌色潤澤度、明堂凹陷、主線分叉／島紋／支線與細紋來分析；若某條輔線（如金星環、太陽線）在照片中未明顯出現，請誠實標註 \`presence: "absent"\` 或 \`"faint"\` 並解釋「平靜未顯」的正面涵義（例如情志單純少內耗），切勿虛構不存在的紋路。
   - 請完整產出以下高階結構化《宋式宣紙・手相精批初診書》：
     - \`handElementType\`：五行掌形與格局定性（如「木形清秀掌 · 靈秀策劃格」「金水交融掌 · 審美智略格」「火土厚實掌 · 穩健掌局格」，8–14字）。
     - \`handShapeTagline\`：一句古典宋韻與現代洞察兼具的判詞（18–30字）。
     - \`palmColorAndTexture\`：掌色氣血、掌肉厚薄、明堂（掌心）聚氣度與指縫密合度的細緻觀察（40–75字）。
     - \`overallSummary\`：整體掌相格局與氣質總論（100–150字），兼顧優勢肯定與溫柔點破內耗習性。
     - \`scores\`：四維能量評分（62–95 之間，有明顯層次感）：生命元氣 \`vitality\`、思維格局 \`wisdom\`、情感深度 \`love\`、財祿後勁 \`wealth\`。
     - \`lines\`：四大主線（\`lifeLine\` 生命線、\`headLine\` 智慧線、\`heartLine\` 感情線、\`fateLine\` 事業線／玉柱紋），每條含 \`trait\`（實際可見之起止點、弧度、分叉或支線特徵，12–22字）與 \`reading\`（深入白話解讀與生活指引，55–90字）。
     - \`auxiliaryLines\`：必須完整輸出 **5 條高階輔線**，key 依序為：
       1. \`venusRing\`（金星環／金星帶：位於食指中指縫至無名指小指縫間的半月弧線，主審美共情、藝術敏銳度、情感張力與魅力磁場）
       2. \`sunLine\`（太陽線／成功線：無名指下方縱紋，主名望口碑、貴人賞識與聲譽財）
       3. \`mercuryLine\`（水星線／財運健絡線：伸向小指下方之斜縱紋，主商業嗅覺、現金流控管與體能代謝）
       4. \`marriageLine\`（婚姻線／深緣紋：小指側緣感情線上方之細橫紋，主親密關係節奏與伴侶相處模式）
       5. \`braceletLine\`（手腕線／手頸紋：掌根手腕處弧紋，主先天氣血根基、福澤續航與中晚年安穩度）
       每項含 \`key\`、\`name\`、\`presence\`（\`"clear"\` 顯現清晰 / \`"faint"\` 隱約初現 / \`"absent"\` 平靜未顯）、\`trait\`（10–20字）、\`reading\`（45–75字）。
     - \`mounts\`：必須完整輸出 **6 大星丘**，key 依序為 \`jupiter\`（木星丘 · 志向自律）、\`saturn\`（土星丘 · 沉穩思考）、\`apollo\`（太陽丘 · 審美名望）、\`mercury\`（水星丘 · 財智溝通）、\`venus\`（金星丘 · 氣血仁愛）、\`luna\`（太陰月丘 · 靈感遠行）。每項含 \`key\`、\`name\`、\`level\`（58–95 整數表示飽滿度與能量勢頭）、\`note\`（24–45字點評）。
     - \`rareMarks\`：2 至 4 個此掌中最具辨識度的**細節紋理或稀有吉紋觀察**（僅挑真實可見或近似顯露的特徵，如：金星環半月弧、鳳眼紋／佛眼、元寶聚財紋、神秘十字紋、貴人護持紋、太陽丘星紋、旅行紋、理財細紋、智慧線雙叉等），每項含 \`name\`、\`location\`（方位如「無名指下方太陽丘」「拇指第一關節」）、\`rarity\`（\`"rare"\` 罕見 / \`"uncommon"\` 少見 / \`"notable"\` 顯著）、\`meaning\`（35–60字）。
     - \`ageMilestones\`：依相學「流年法」（生命線與事業線交會推演）列出 **3 個關鍵人生年齡階段**（如「25–29 歲」「30–35 歲」「36–42 歲」），每項含 \`ageRange\`、\`focus\`（4–8字主題如「破局試煉期」「定型起勢期」「聚庫收成期」）、\`note\`（30–55字趨勢解讀）。
     - \`specialMarks\`：保留 2 至 3 條簡明重點摘錄（與 \`rareMarks\` 呼應），方便快速摘要。
     - \`nearTermAdvice\`：針對用戶關注方向（「${focusMap[params.focusArea]}」）的近 3–6 個月務實調適建議（70–110字）。
     - \`upsellHook\`：自然銜接「八字 × 紫微 1v1 人工詳批」的溫柔收口（50–85字），說明手相已從金星環、星丘與流年節點看清當下底色，但具體「精確流月節點、合盤對象契合度與紫微四化飛星」需結合真太陽時八字與紫微十二宮人工定時。
3. 嚴禁任何恐嚇、斷言病災凶厄、醫療診斷或宿命論語句。
4. ${langDirective}`;

  const imagePart = {
    inlineData: {
      mimeType: params.mimeType,
      data: params.imageBase64,
    },
  };

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: { parts: [imagePart, { text: promptText }] },
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          isValidPalmPhoto: {
            type: Type.BOOLEAN,
            description: 'True only if image clearly shows an open human palm with visible lines.',
          },
          rejectionReason: {
            type: Type.STRING,
            description: 'Polite specific guidance if image is not a clear palm photo.',
          },
          handElementType: { type: Type.STRING },
          handShapeTagline: { type: Type.STRING },
          palmColorAndTexture: { type: Type.STRING },
          overallSummary: { type: Type.STRING },
          scores: {
            type: Type.OBJECT,
            properties: {
              vitality: { type: Type.INTEGER },
              wisdom: { type: Type.INTEGER },
              love: { type: Type.INTEGER },
              wealth: { type: Type.INTEGER },
            },
            required: ['vitality', 'wisdom', 'love', 'wealth'],
          },
          lines: {
            type: Type.OBJECT,
            properties: {
              lifeLine: {
                type: Type.OBJECT,
                properties: { trait: { type: Type.STRING }, reading: { type: Type.STRING } },
                required: ['trait', 'reading'],
              },
              headLine: {
                type: Type.OBJECT,
                properties: { trait: { type: Type.STRING }, reading: { type: Type.STRING } },
                required: ['trait', 'reading'],
              },
              heartLine: {
                type: Type.OBJECT,
                properties: { trait: { type: Type.STRING }, reading: { type: Type.STRING } },
                required: ['trait', 'reading'],
              },
              fateLine: {
                type: Type.OBJECT,
                properties: { trait: { type: Type.STRING }, reading: { type: Type.STRING } },
                required: ['trait', 'reading'],
              },
            },
            required: ['lifeLine', 'headLine', 'heartLine', 'fateLine'],
          },
          auxiliaryLines: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                key: { type: Type.STRING },
                name: { type: Type.STRING },
                presence: { type: Type.STRING },
                trait: { type: Type.STRING },
                reading: { type: Type.STRING },
              },
              required: ['key', 'name', 'presence', 'trait', 'reading'],
            },
          },
          mounts: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                key: { type: Type.STRING },
                name: { type: Type.STRING },
                level: { type: Type.INTEGER },
                note: { type: Type.STRING },
              },
              required: ['key', 'name', 'level', 'note'],
            },
          },
          rareMarks: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                location: { type: Type.STRING },
                rarity: { type: Type.STRING },
                meaning: { type: Type.STRING },
              },
              required: ['name', 'location', 'rarity', 'meaning'],
            },
          },
          ageMilestones: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                ageRange: { type: Type.STRING },
                focus: { type: Type.STRING },
                note: { type: Type.STRING },
              },
              required: ['ageRange', 'focus', 'note'],
            },
          },
          specialMarks: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                meaning: { type: Type.STRING },
              },
              required: ['name', 'meaning'],
            },
          },
          nearTermAdvice: { type: Type.STRING },
          upsellHook: { type: Type.STRING },
        },
        required: ['isValidPalmPhoto'],
      },
    },
  });

  const parsed = JSON.parse((response.text || '{}').trim()) as Record<string, unknown>;
  if (!parsed.isValidPalmPhoto) {
    return {
      isValidPalmPhoto: false,
      rejectionReason:
        String(parsed.rejectionReason || '').trim() ||
        '未偵測到清晰展開的手掌掌心照片，請參考左側「標準拍攝示範」，在自然光下關閉濾鏡、平攤五指重新拍攝（本次不扣除解鎖次數）。',
    };
  }

  const rawScores = (parsed.scores || {}) as Record<string, unknown>;
  const rawLines = (parsed.lines || {}) as Record<string, Record<string, unknown>>;
  const parseLine = (key: string, fallbackTrait: string) => ({
    trait: String(rawLines[key]?.trait || fallbackTrait).trim().slice(0, 70),
    reading: String(rawLines[key]?.reading || '').trim().slice(0, 300),
  });

  const auxiliaryLines: PalmAuxiliaryLine[] = Array.isArray(parsed.auxiliaryLines)
    ? parsed.auxiliaryLines
        .slice(0, 5)
        .map((item): PalmAuxiliaryLine | null => {
          const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
          const rawKey = String(rec.key || '').trim() as PalmAuxiliaryLine['key'];
          if (!VALID_AUX_KEYS.has(rawKey)) return null;
          const rawPresence = String(rec.presence || '').trim().toLowerCase();
          const presence: PalmAuxiliaryLine['presence'] =
            rawPresence === 'clear' || rawPresence === 'faint' || rawPresence === 'absent'
              ? rawPresence
              : 'faint';
          return {
            key: rawKey,
            name: String(rec.name || '').trim().slice(0, 36),
            presence,
            trait: String(rec.trait || '').trim().slice(0, 64),
            reading: String(rec.reading || '').trim().slice(0, 260),
          };
        })
        .filter((x): x is PalmAuxiliaryLine => Boolean(x && x.name && x.reading))
    : [];

  const mounts: PalmMountReading[] = Array.isArray(parsed.mounts)
    ? parsed.mounts
        .slice(0, 6)
        .map((item): PalmMountReading | null => {
          const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
          const rawKey = String(rec.key || '').trim() as PalmMountReading['key'];
          if (!VALID_MOUNT_KEYS.has(rawKey)) return null;
          return {
            key: rawKey,
            name: String(rec.name || '').trim().slice(0, 32),
            level: clampScore(rec.level, 80, 55, 96),
            note: String(rec.note || '').trim().slice(0, 140),
          };
        })
        .filter((x): x is PalmMountReading => Boolean(x && x.name && x.note))
    : [];

  const rareMarks: PalmRareMark[] = Array.isArray(parsed.rareMarks)
    ? parsed.rareMarks
        .slice(0, 4)
        .map((item): PalmRareMark => {
          const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
          const rawRarity = String(rec.rarity || '').trim().toLowerCase();
          const rarity: PalmRareMark['rarity'] =
            rawRarity === 'rare' || rawRarity === 'uncommon' || rawRarity === 'notable'
              ? rawRarity
              : 'notable';
          return {
            name: String(rec.name || '').trim().slice(0, 36),
            location: String(rec.location || '').trim().slice(0, 32),
            rarity,
            meaning: String(rec.meaning || '').trim().slice(0, 200),
          };
        })
        .filter((x) => Boolean(x.name && x.meaning))
    : [];

  const ageMilestones: PalmAgeMilestone[] = Array.isArray(parsed.ageMilestones)
    ? parsed.ageMilestones
        .slice(0, 3)
        .map((item): PalmAgeMilestone => {
          const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
          return {
            ageRange: String(rec.ageRange || '').trim().slice(0, 24),
            focus: String(rec.focus || '').trim().slice(0, 28),
            note: String(rec.note || '').trim().slice(0, 180),
          };
        })
        .filter((x) => Boolean(x.ageRange && x.note))
    : [];

  const specialMarks: PalmSpecialMark[] = Array.isArray(parsed.specialMarks)
    ? parsed.specialMarks
        .slice(0, 4)
        .map((m) => {
          const rec = (m && typeof m === 'object' ? m : {}) as Record<string, unknown>;
          return {
            name: String(rec.name || '').trim().slice(0, 32),
            meaning: String(rec.meaning || '').trim().slice(0, 180),
          };
        })
        .filter((m) => Boolean(m.name && m.meaning))
    : rareMarks.map((r) => ({ name: r.name, meaning: r.meaning })).slice(0, 3);

  const report: PalmReadingReport = {
    id: `palm-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
    createdAt: new Date().toISOString(),
    handSide: params.handSide,
    gender: params.gender,
    focusArea: params.focusArea,
    handElementType: String(parsed.handElementType || '木形清秀掌').trim().slice(0, 48),
    handShapeTagline: String(parsed.handShapeTagline || '').trim().slice(0, 110),
    palmColorAndTexture: String(parsed.palmColorAndTexture || '').trim().slice(0, 220) || undefined,
    overallSummary: String(parsed.overallSummary || '').trim().slice(0, 480),
    scores: {
      vitality: clampScore(rawScores.vitality, 82),
      wisdom: clampScore(rawScores.wisdom, 86),
      love: clampScore(rawScores.love, 79),
      wealth: clampScore(rawScores.wealth, 84),
    },
    lines: {
      lifeLine: parseLine('lifeLine', '弧度圓潤、紋路連貫'),
      headLine: parseLine('headLine', '走向清晰、尾端微彎'),
      heartLine: parseLine('heartLine', '起勢溫潤、情理兼顧'),
      fateLine: parseLine('fateLine', '中段漸明、穩步向上'),
    },
    auxiliaryLines: auxiliaryLines.length > 0 ? auxiliaryLines : undefined,
    mounts: mounts.length > 0 ? mounts : undefined,
    rareMarks: rareMarks.length > 0 ? rareMarks : undefined,
    ageMilestones: ageMilestones.length > 0 ? ageMilestones : undefined,
    specialMarks,
    nearTermAdvice: String(parsed.nearTermAdvice || '').trim().slice(0, 340),
    upsellHook: String(parsed.upsellHook || '').trim().slice(0, 260),
  };

  return { isValidPalmPhoto: true, report };
}
