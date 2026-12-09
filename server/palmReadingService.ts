import crypto from 'crypto';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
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

function clampScore(value: unknown, fallback = 74, min = 38, max = 97): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

const VALID_AUX_KEYS: PalmAuxiliaryLine['key'][] = [
  'venusRing',
  'sunLine',
  'mercuryLine',
  'marriageLine',
  'braceletLine',
];

const VALID_MOUNT_KEYS: PalmMountReading['key'][] = [
  'jupiter',
  'saturn',
  'apollo',
  'mercury',
  'venus',
  'luna',
];

function normalizeAuxKey(rawKey: unknown, rawName: unknown): PalmAuxiliaryLine['key'] | null {
  const k = String(rawKey || '').trim();
  if ((VALID_AUX_KEYS as string[]).includes(k)) return k as PalmAuxiliaryLine['key'];
  const combined = `${k} ${String(rawName || '')}`.toLowerCase();
  if (combined.includes('venus') || combined.includes('金星')) return 'venusRing';
  if (combined.includes('sun') || combined.includes('apollo') || combined.includes('太陽') || combined.includes('太阳') || combined.includes('成功')) return 'sunLine';
  if (combined.includes('mercury') || combined.includes('水星') || combined.includes('財運') || combined.includes('财运') || combined.includes('財')) return 'mercuryLine';
  if (combined.includes('marriage') || combined.includes('婚姻') || combined.includes('結婚') || combined.includes('结婚') || combined.includes('深緣') || combined.includes('深缘')) return 'marriageLine';
  if (combined.includes('bracelet') || combined.includes('手腕') || combined.includes('手頸') || combined.includes('手颈') || combined.includes('手首')) return 'braceletLine';
  return null;
}

function normalizeMountKey(rawKey: unknown, rawName: unknown): PalmMountReading['key'] | null {
  const k = String(rawKey || '').trim().toLowerCase();
  if ((VALID_MOUNT_KEYS as string[]).includes(k)) return k as PalmMountReading['key'];
  const combined = `${k} ${String(rawName || '')}`.toLowerCase();
  if (combined.includes('jupiter') || combined.includes('木星')) return 'jupiter';
  if (combined.includes('saturn') || combined.includes('土星')) return 'saturn';
  if (combined.includes('apollo') || combined.includes('sun') || combined.includes('太陽') || combined.includes('太阳')) return 'apollo';
  if (combined.includes('mercury') || combined.includes('水星')) return 'mercury';
  if (combined.includes('venus') || combined.includes('金星')) return 'venus';
  if (combined.includes('luna') || combined.includes('moon') || combined.includes('月丘') || combined.includes('太陰') || combined.includes('太阴')) return 'luna';
  return null;
}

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
      ? '左手（非慣用手多參照先天潛質、原局氣質與內在情感底色）'
      : '右手（慣用手多參照後天修為、現階段事業財運格局與現實走向）';
  const genderDesc = params.gender === 'female' ? '女性（坤造）' : '男性（乾造）';
  const focusMap: Record<PalmFocusArea, string> = {
    overall: '全維度完整精析（五行掌形、明堂氣色、四大主線、金星環與婚姻感情、太陽線與水星財運事業、六大星丘、稀有吉紋與流年關鍵轉折一次全面呈現）',
    love: '感情線、金星環（金星帶）、婚姻線走向與親密關係相處模式',
    career: '智慧線、事業線（玉柱紋）、太陽線（成功線）、水星財運線與職場財庫',
    turning: '流年法關鍵年齡節點、近期紋理轉折與趨吉避凶節奏建議',
  };

  const basePromptText = `你是「時猫觀象 TOKINEKO」的首席東方古典相學與高階手相顧問（精通《麻衣神相》《神相全編》《柳莊相法》之五行掌形、明堂氣色、八丘論與流年法，並融會現代西洋手相學之金星環、太陽線、水星線、星丘分析）。

請仔細放大檢視這張用戶上傳的照片：
1. **合規與清晰度把關**：
   - 先判斷圖片中是否確實包含「清晰可見、能辨識主紋與細紋的人類展開手掌正面（掌心）」。
   - 若圖片是風景、物品、寵物、人臉、手背、嚴重模糊／過暗反光／美顏濾鏡過度磨皮導致掌紋難以看清，請務必將 \`isValidPalmPhoto\` 設為 \`false\`，在 \`rejectionReason\` 用溫和具體的一句話指出問題並請用戶參考標準拍攝範例重新拍攝（提醒不扣次數），其餘欄位填入空字串或空陣列即可。

2. **若是合規清晰的手掌照片（\`isValidPalmPhoto: true\`），以下所有欄位必須 100% 完整填寫，絕不可省略任何一卷或留空**：
   - 用戶資料：${genderDesc}、拍攝手別為「${handDesc}」、本次重點關注「${focusMap[params.focusArea]}」。
   - **實事求是原則**：務必根據照片中真實可見的掌形比例、指節長短、掌色潤澤度、明堂凹陷、主線分叉／島紋／支線與細紋來分析；若某條輔線（如金星環、太陽線）在照片中未明顯出現，**仍必須在 \`auxiliaryLines\` 陣列中輸出該項**，將 \`presence\` 標註為 \`"absent"\` 或 \`"faint"\`，並寫出「平靜未顯／初顯萌芽」的正面涵義與實務建議，切勿直接省略不輸出。
   - **評分拉開真實跨度（極重要）**：
     - 嚴禁把四維評分 \`scores\` 都集中在 80–90 分的「安全庸俗區間」！必須根據這張手掌的真實強弱格局拉開顯著差異，**四項中最高分與最低分的差距至少需達 18–35 分**：
       - 此掌最突出的天賦強項：給予 **85–96 分**
       - 穩健常態的中等維度：給予 **66–81 分**
       - 紋理較淺、斷續、雜紋干擾或當下明顯偏弱需留心的短板維度：務必如實給予 **42–65 分**（例如精力易耗、情感較封閉或守財易漏者可給 48–62 分），並在解讀中溫和點破如何揚長避短。
     - 同理，**六大星丘**的 \`level\`（38–96 整數）也必須拉開真實起伏，最飽滿的主丘（84–95）與較平扁低陷的次丘（42–62）之間至少拉開 25 分以上，呈現立體真實的強弱圖譜。
   - 請完整產出《宋式宣紙・手相精批初診書》所有欄位：
     - \`rejectionReason\`：合規照片時填入空字串 \`""\`。
     - \`handElementType\`：五行掌形與格局定性（8–14字）。
     - \`handShapeTagline\`：一句古典宋韻與現代洞察兼具的判詞（18–30字）。
     - \`palmColorAndTexture\`：掌色氣血、掌肉厚薄、明堂（掌心）聚氣度與指縫密合度的細緻觀察（40–75字）。
     - \`overallSummary\`：整體掌相格局與氣質總論（100–150字），兼顧優勢肯定與誠實溫柔地指出低分短板的修煉方向。
     - \`scores\`：四維能量評分（38–97 整數，最高與最低至少相差 18–35 分）：生命元氣 \`vitality\`、思維格局 \`wisdom\`、情感深度 \`love\`、財祿後勁 \`wealth\`。
     - \`lines\`：四大主線（\`lifeLine\` 生命線、\`headLine\` 智慧線、\`heartLine\` 感情線、\`fateLine\` 事業線／玉柱紋），**每一條都必須完整填寫** \`trait\`（實際可見之起止點、深淺、弧度、分叉或支線特徵，12–24字）與 \`reading\`（深入白話解讀與生活指引，55–95字，絕不可留空）。
     - \`auxiliaryLines\`：**必須完整輸出 5 條高階輔線，不可缺漏**，\`key\` 嚴格使用下列五個值：
       1. \`venusRing\`（金星環／金星帶：位於食中指縫至無名小指縫間的半月弧線，主審美共情、藝術敏銳度、情感張力與魅力磁場）
       2. \`sunLine\`（太陽線／成功線：無名指下方縱紋，主名望口碑、貴人賞識與聲譽財）
       3. \`mercuryLine\`（水星線／財運健絡線：伸向小指下方之斜縱紋，主商業嗅覺、現金流控管與體能代謝）
       4. \`marriageLine\`（婚姻線／深緣紋：小指側緣感情線上方之細橫紋，主親密關係節奏與伴侶相處模式）
       5. \`braceletLine\`（手腕線／手頸紋：掌根手腕處弧紋，主先天氣血根基、福澤續航與中晚年安穩度）
       每項必填 \`key\`、\`name\`、\`presence\`（\`"clear"\` / \`"faint"\` / \`"absent"\`）、\`trait\`（10–22字）、\`reading\`（45–80字）。
     - \`mounts\`：**必須完整輸出 6 大星丘，不可缺漏**，\`key\` 嚴格使用 \`jupiter\`（木星丘）、\`saturn\`（土星丘）、\`apollo\`（太陽丘）、\`mercury\`（水星丘）、\`venus\`（金星丘）、\`luna\`（太陰月丘）。每項必填 \`key\`、\`name\`、\`level\`（38–96 整數，拉開高低落差）、\`note\`（24–48字點評）。
     - \`rareMarks\`：2 至 4 個此掌中最具辨識度的細節紋理或稀有吉紋觀察（如金星環、鳳眼紋、元寶紋、神秘十字紋、貴人紋、旅行紋、理財細紋、智慧線雙叉、島紋提醒等），每項必填 \`name\`、\`location\`、\`rarity\`（\`"rare"\` / \`"uncommon"\` / \`"notable"\`）、\`meaning\`（35–65字）。
     - \`ageMilestones\`：依相學「流年法」列出 **3 個關鍵人生年齡階段**，每項必填 \`ageRange\`、\`focus\`（4–8字主題）、\`note\`（30–58字趨勢解讀）。
     - \`specialMarks\`：2 至 3 條簡明重點摘錄。
     - \`nearTermAdvice\`：針對用戶關注方向（「${focusMap[params.focusArea]}」）的近 3–6 個月務實調適建議（70–115字）。
     - \`upsellHook\`：自然銜接「八字 × 紫微 1v1 人工詳批」的溫柔收口（50–85字）。
3. 嚴禁任何恐嚇、斷言病災凶厄、醫療診斷或宿命論語句。
4. ${langDirective}`;

  const imagePart = {
    inlineData: {
      mimeType: params.mimeType,
      data: params.imageBase64,
    },
  };

  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      isValidPalmPhoto: {
        type: Type.BOOLEAN,
        description: 'True only if image clearly shows an open human palm with visible lines.',
      },
      rejectionReason: {
        type: Type.STRING,
        description: 'Polite specific guidance if image is not a clear palm photo; empty string if valid.',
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
        description: 'All 5 auxiliary lines (venusRing, sunLine, mercuryLine, marriageLine, braceletLine) when isValidPalmPhoto is true.',
        items: {
          type: Type.OBJECT,
          properties: {
            key: {
              type: Type.STRING,
              enum: ['venusRing', 'sunLine', 'mercuryLine', 'marriageLine', 'braceletLine'],
            },
            name: { type: Type.STRING },
            presence: {
              type: Type.STRING,
              enum: ['clear', 'faint', 'absent'],
            },
            trait: { type: Type.STRING },
            reading: { type: Type.STRING },
          },
          required: ['key', 'name', 'presence', 'trait', 'reading'],
        },
      },
      mounts: {
        type: Type.ARRAY,
        description: 'All 6 planetary mounts (jupiter, saturn, apollo, mercury, venus, luna) when isValidPalmPhoto is true.',
        items: {
          type: Type.OBJECT,
          properties: {
            key: {
              type: Type.STRING,
              enum: ['jupiter', 'saturn', 'apollo', 'mercury', 'venus', 'luna'],
            },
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
            rarity: {
              type: Type.STRING,
              enum: ['rare', 'uncommon', 'notable'],
            },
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
    required: [
      'isValidPalmPhoto',
      'rejectionReason',
      'handElementType',
      'handShapeTagline',
      'palmColorAndTexture',
      'overallSummary',
      'scores',
      'lines',
      'auxiliaryLines',
      'mounts',
      'rareMarks',
      'ageMilestones',
      'specialMarks',
      'nearTermAdvice',
      'upsellHook',
    ],
  };

  const isTransientError = (err: unknown): boolean => {
    const msg = err instanceof Error ? err.message : String(err || '');
    return (
      msg.includes('503') ||
      msg.includes('UNAVAILABLE') ||
      msg.includes('high demand') ||
      msg.includes('DEADLINE_EXCEEDED') ||
      msg.includes('ECONNRESET') ||
      msg.includes('ETIMEDOUT') ||
      msg.includes('fetch failed')
    );
  };

  const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  const callModelOnce = async (
    model: 'gemini-4-hydrogen' | 'gemini-3.1-flash-lite',
    prompt: string
  ): Promise<Record<string, unknown>> => {
    const config =
      model === 'gemini-4-hydrogen'
        ? {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema,
          }
        : {
            responseMimeType: 'application/json',
            responseSchema,
          };
    const response = await ai.models.generateContent({
      model,
      contents: { parts: [imagePart, { text: prompt }] },
      config,
    });
    return JSON.parse((response.text || '{}').trim()) as Record<string, unknown>;
  };

  const runAttempt = async (extraReminder?: string): Promise<Record<string, unknown>> => {
    const prompt = extraReminder ? `${basePromptText}\n\n【重要補充校驗】${extraReminder}` : basePromptText;
    const plan: Array<{ model: 'gemini-4-hydrogen' | 'gemini-3.1-flash-lite'; delayMs: number }> = [
      { model: 'gemini-4-hydrogen', delayMs: 0 },
      { model: 'gemini-4-hydrogen', delayMs: 1200 },
      { model: 'gemini-3.1-flash-lite', delayMs: 600 },
    ];
    let lastErr: unknown;
    for (const step of plan) {
      if (step.delayMs > 0) await sleep(step.delayMs);
      try {
        return await callModelOnce(step.model, prompt);
      } catch (err) {
        lastErr = err;
        if (!isTransientError(err)) throw err;
      }
    }
    throw lastErr;
  };

  const extractReport = (parsed: Record<string, unknown>): PalmReadingReport => {
    const rawScores = (parsed.scores || {}) as Record<string, unknown>;
    const rawLines = (parsed.lines || {}) as Record<string, Record<string, unknown>>;
    const parseLine = (key: string, fallbackTrait: string) => ({
      trait: String(rawLines[key]?.trait || fallbackTrait).trim().slice(0, 72),
      reading: String(rawLines[key]?.reading || '').trim().slice(0, 320),
    });

    const seenAux = new Set<PalmAuxiliaryLine['key']>();
    const auxiliaryLines: PalmAuxiliaryLine[] = Array.isArray(parsed.auxiliaryLines)
      ? parsed.auxiliaryLines
          .map((item): PalmAuxiliaryLine | null => {
            const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
            const normKey = normalizeAuxKey(rec.key, rec.name);
            if (!normKey || seenAux.has(normKey)) return null;
            const rawPresence = String(rec.presence || '').trim().toLowerCase();
            const presence: PalmAuxiliaryLine['presence'] =
              rawPresence === 'clear' || rawPresence === 'faint' || rawPresence === 'absent'
                ? rawPresence
                : 'faint';
            const name = String(rec.name || '').trim().slice(0, 36);
            const reading = String(rec.reading || '').trim().slice(0, 280);
            if (!name || !reading) return null;
            seenAux.add(normKey);
            return {
              key: normKey,
              name,
              presence,
              trait: String(rec.trait || '').trim().slice(0, 68),
              reading,
            };
          })
          .filter((x): x is PalmAuxiliaryLine => Boolean(x))
      : [];

    const seenMounts = new Set<PalmMountReading['key']>();
    const mounts: PalmMountReading[] = Array.isArray(parsed.mounts)
      ? parsed.mounts
          .map((item): PalmMountReading | null => {
            const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
            const normKey = normalizeMountKey(rec.key, rec.name);
            if (!normKey || seenMounts.has(normKey)) return null;
            const name = String(rec.name || '').trim().slice(0, 32);
            const note = String(rec.note || '').trim().slice(0, 150);
            if (!name || !note) return null;
            seenMounts.add(normKey);
            return {
              key: normKey,
              name,
              level: clampScore(rec.level, 72, 36, 96),
              note,
            };
          })
          .filter((x): x is PalmMountReading => Boolean(x))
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
              location: String(rec.location || '').trim().slice(0, 36),
              rarity,
              meaning: String(rec.meaning || '').trim().slice(0, 220),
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
              focus: String(rec.focus || '').trim().slice(0, 30),
              note: String(rec.note || '').trim().slice(0, 190),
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
              meaning: String(rec.meaning || '').trim().slice(0, 190),
            };
          })
          .filter((m) => Boolean(m.name && m.meaning))
      : rareMarks.map((r) => ({ name: r.name, meaning: r.meaning })).slice(0, 3);

    return {
      id: `palm-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      createdAt: new Date().toISOString(),
      handSide: params.handSide,
      gender: params.gender,
      focusArea: params.focusArea,
      handElementType: String(parsed.handElementType || '木形清秀掌').trim().slice(0, 48),
      handShapeTagline: String(parsed.handShapeTagline || '').trim().slice(0, 110),
      palmColorAndTexture: String(parsed.palmColorAndTexture || '').trim().slice(0, 220) || undefined,
      overallSummary: String(parsed.overallSummary || '').trim().slice(0, 500),
      scores: {
        vitality: clampScore(rawScores.vitality, 74),
        wisdom: clampScore(rawScores.wisdom, 84),
        love: clampScore(rawScores.love, 68),
        wealth: clampScore(rawScores.wealth, 79),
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
      nearTermAdvice: String(parsed.nearTermAdvice || '').trim().slice(0, 360),
      upsellHook: String(parsed.upsellHook || '').trim().slice(0, 280),
    };
  };

  let parsed = await runAttempt();
  if (!parsed.isValidPalmPhoto) {
    return {
      isValidPalmPhoto: false,
      rejectionReason:
        String(parsed.rejectionReason || '').trim() ||
        '未偵測到清晰展開的手掌掌心照片，請參考左側「標準拍攝示範」，在自然光下關閉濾鏡、平攤五指重新拍攝（本次不扣除解鎖次數）。',
    };
  }

  let report = extractReport(parsed);

  // Guard against partial/truncated output: verify major line readings, all 5 auxiliary lines, and mounts are present
  const hasFullLines =
    Boolean(report.lines.lifeLine.reading) &&
    Boolean(report.lines.headLine.reading) &&
    Boolean(report.lines.heartLine.reading) &&
    Boolean(report.lines.fateLine.reading);
  const hasAuxAndMounts =
    (report.auxiliaryLines?.length ?? 0) >= 5 && (report.mounts?.length ?? 0) >= 6;

  if (!hasFullLines || !hasAuxAndMounts) {
    const retryParsed = await runAttempt(
      '上一次輸出遺漏了四大主線完整解讀、五大進階輔線（venusRing, sunLine, mercuryLine, marriageLine, braceletLine）或六大星丘（jupiter, saturn, apollo, mercury, venus, luna）。本次請務必完整填寫每一個物件與陣列元素，並拉開四維評分跨度（最高與最低至少差距 20 分以上）。'
    );
    if (retryParsed.isValidPalmPhoto) {
      report = extractReport(retryParsed);
    }
  }

  return { isValidPalmPhoto: true, report };
}
