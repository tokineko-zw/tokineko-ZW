import crypto from 'crypto';
import { GoogleGenAI, Type } from '@google/genai';
import { Solar } from 'lunar-javascript';
import type { Lang } from '../src/lib/i18n';
import type {
  PushChannelResult,
  PushTestResult,
  SocialPlatformKey,
  SocialPostBatchRecord,
  SocialPostItem,
  SocialPostThemeKey,
  SocialPostToneKey,
} from '../src/lib/cmsTypes';

const ALLOWED_PLATFORMS: SocialPlatformKey[] = ['threads', 'x', 'xiaohongshu', 'instagram'];
const ALLOWED_THEMES: SocialPostThemeKey[] = ['daily_ganzhi', 'compat_hook', 'ziwei_story', 'shensha_viral', 'custom'];
const ALLOWED_TONES: SocialPostToneKey[] = ['friend_casual', 'funny_relatable', 'warm_story'];

const TONE_GUIDES: Record<SocialPostToneKey, string> = {
  friend_casual:
    '【朋友安利／普通人日常視角】像一個剛發現好玩免費小工具的普通上班族／朋友在聊天，帶點真實生活瑣事與小驚喜（例如「剛摸魚隨手測了一下」「前天幫閨蜜看盤笑死」），語氣完全口語自然、不端架子，最後順口提一句「免費免登入、有興趣去主頁自己玩」，絕不像官方廣告。',
  funny_relatable:
    '【幽默吐槽／接地氣搞笑視角】帶點輕鬆自嘲、反差感與生活共鳴（例如水逆摸魚、曖昧內耗、社恐發瘋、打工人日常），把高冷八字／紫微名詞翻譯成大家秒懂的笑點，讓人忍不住截圖傳給朋友或 @對象 一起看，好笑之餘又覺得「欸還挺準」。',
  warm_story:
    '【溫暖陪伴／深夜朋友聊天視角】像下班後跟好朋友散步喝杯熱茶聊天，溫柔安撫焦慮、給出一句戳心的小提醒，不說教不裝大師，順手把好用的小網站像分享歌單一樣推薦給需要靜一靜的人。',
};

const PLATFORM_GUIDES: Record<SocialPlatformKey, string> = {
  threads:
    'Threads（脆）：超真實碎念口吻、短句分行、100–220字。像真人半夜或午休隨手發的動態，開頭先講一個生活小插曲或好笑發現，結尾自然問一句大家的情況引發留言，不要放一堆官方標語。',
  x:
    'X（Twitter）：簡短有梗或一針見血的普通人觀察，120–220字。像推友真誠分享自己的小發現或吐槽，好讀好轉發，文末最多用半句話順口帶到免費小工具（像分享寶藏網站一樣）。',
  xiaohongshu:
    '小紅書：活人感超強的普通人分享筆記！標題像真人說話（例如「救命…隨手測了雙人六邊形笑到停不下來」「打工人別亂衝，今天這日子只適合摸魚」），250–420字，分段好讀，分享真實體感而非產品說明書，完全去廣告味。',
  instagram:
    'Instagram：生活感＋溫柔美學的日常分享，140–260字。像質感生活博主隨手記錄今日節氣心情與小發現，文字輕盈真誠，搭配簡單好拍的日常畫面建議。',
};

const THEME_DESCRIPTIONS: Record<SocialPostThemeKey, string> = {
  daily_ganzhi: '結合今日真實公曆、農曆、干支與節氣宜忌，用普通人上班／生活／感情的日常場景來聊「今天適合幹嘛、別跟什麼較勁」',
  compat_hook: '以普通情侶／曖昧對象／閨蜜一起玩「雙人合盤＆六邊形戰力對比圖」的搞笑或暖心小插曲切入，讓人想順手傳給身邊的人玩',
  ziwei_story: '用大家身邊常見的朋友類型，把紫微主星或宮位（如命宮、夫妻宮、官祿宮）講成好笑又有共鳴的性格反差觀察',
  shensha_viral: '用輕鬆白話聊八字神煞或稀有格局（如華蓋、紅鸞、天乙貴人、魁罡），吐槽以前總被嚇唬、其實測出來挺可愛挺有意思',
  custom: '依據站長提供的自訂生活靈感，用完全不像廣告的普通人視角寫出自然分享貼文',
};

export interface DailyAstronomicalContext {
  date: string;
  solarDate: string;
  lunarDate: string;
  yearGanZhi: string;
  monthGanZhi: string;
  dayGanZhi: string;
  dayNaYin: string;
  jieQi: string;
  yi: string[];
  ji: string[];
}

export function buildDailyAstronomicalContext(now = new Date()): DailyAstronomicalContext {
  // Align daily calendar to UTC+8 (Taipei / Shanghai / HK) so daily posts match Asian morning schedule
  const utc8 = new Date(now.getTime() + 8 * 60 * 60 * 1000);
  const y = utc8.getUTCFullYear();
  const m = utc8.getUTCMonth() + 1;
  const d = utc8.getUTCDate();
  const solar = Solar.fromYmd(y, m, d);
  const lunar = solar.getLunar();
  const date = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  return {
    date,
    solarDate: `${y}年${m}月${d}日`,
    lunarDate: `${lunar.getMonthInChinese()}月${lunar.getDayInChinese()}`,
    yearGanZhi: lunar.getYearInGanZhi(),
    monthGanZhi: lunar.getMonthInGanZhi(),
    dayGanZhi: lunar.getDayInGanZhi(),
    dayNaYin: lunar.getDayNaYin(),
    jieQi: lunar.getJieQi() || '',
    yi: lunar.getDayYi().slice(0, 6),
    ji: lunar.getDayJi().slice(0, 5),
  };
}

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

export function sanitizeSocialPostInput(body: Record<string, unknown>): {
  lang: Lang;
  theme: SocialPostThemeKey;
  tone: SocialPostToneKey;
  customTopic: string;
  platforms: SocialPlatformKey[];
  autoPush: boolean;
} {
  const langRaw = String(body.lang || 'zh-TW').trim();
  const lang: Lang =
    langRaw === 'zh-CN' || langRaw === 'ja-JP' || langRaw === 'zh-TW' ? langRaw : 'zh-TW';

  const themeRaw = String(body.theme || 'daily_ganzhi').trim() as SocialPostThemeKey;
  const theme: SocialPostThemeKey = ALLOWED_THEMES.includes(themeRaw) ? themeRaw : 'daily_ganzhi';

  const toneRaw = String(body.tone || 'friend_casual').trim() as SocialPostToneKey;
  const tone: SocialPostToneKey = ALLOWED_TONES.includes(toneRaw) ? toneRaw : 'friend_casual';

  const rawPlatforms = Array.isArray(body.platforms) ? body.platforms : [];
  const platforms = rawPlatforms
    .map((p) => String(p || '').trim() as SocialPlatformKey)
    .filter((p): p is SocialPlatformKey => ALLOWED_PLATFORMS.includes(p));

  const customTopic = String(body.customTopic || '').trim().slice(0, 220);
  const autoPush = body.autoPush === true;

  return {
    lang,
    theme,
    tone,
    customTopic,
    platforms: platforms.length > 0 ? Array.from(new Set(platforms)) : ['threads', 'x', 'xiaohongshu', 'instagram'],
    autoPush,
  };
}

export async function generateDailySocialPosts(params: {
  lang: Lang;
  theme: SocialPostThemeKey;
  tone?: SocialPostToneKey;
  customTopic: string;
  platforms: SocialPlatformKey[];
  baseUrl: string;
  bioSlug: string;
}): Promise<SocialPostBatchRecord> {
  const ai = getGeminiClient();
  const astro = buildDailyAstronomicalContext();
  const bioUrl = `${params.baseUrl.replace(/\/$/, '')}/${params.bioSlug || 'tokineko'}`;
  const tone: SocialPostToneKey = params.tone && ALLOWED_TONES.includes(params.tone) ? params.tone : 'friend_casual';

  const langDirective =
    params.lang === 'ja-JP'
      ? 'すべての投稿は「広告っぽさゼロ・友だちに雑談でおすすめするリアルな一般人の口調」の自然な日本語で書いてください（宣伝文句・硬い敬語・押し売り表現はNG）。'
      : params.lang === 'zh-CN'
        ? '所有推文必须用「完全像普通活人发朋友圈／跟朋友聊天安利」的自然简体中文口语，接地气、有温度或带点小幽默，绝对不要写成官方硬广。'
        : '所有推文必須用「完全像普通活人發脆／跟朋友聊天隨口推薦」的自然繁體中文口語（台灣／港澳日常語感），親切溫暖或帶點小搞笑，絕對不要寫成生硬廣告。';

  const platformBlock = params.platforms
    .map((p) => `- ${p}: ${PLATFORM_GUIDES[p]}`)
    .join('\n');

  const prompt = `你現在不是廣告文案，而是一個平常愛喝咖啡、偶爾看看八字紫微調劑生活的普通人（剛好很喜歡「時猫觀象」這個免費小工具，像跟身邊朋友閒聊一樣分享）。

【嚴格去廣告紅線（務必遵守）】
1. **嚴禁任何生硬廣告詞與推銷口吻**：絕不出現「立即點擊」「限時解鎖」「重磅推薦」「命理神器」「私訊預約大師」「立即體驗」「專屬福利」「快來解鎖你的命運」這類機器人行銷話術！
2. **要像活人、像朋友推薦**：可以從日常小事切入（例如上班不想努力、跟朋友喝飲料閒聊、睡前亂滑手機），語氣親民、溫暖或帶點輕鬆搞笑。
3. **提及網站時要雲淡風輕**：像朋友順口說「我用的是叫時猫觀象的免費小網站，不用註冊也沒彈窗廣告，放留言區／主頁有興趣自己玩看看」，甚至正文裡可以只聊內容，把推薦留在 ctaLine 當作置頂留言。
4. **絕不恐嚇、不賣焦慮**，讓刷到的人會心一笑或覺得被安慰到。

【今日真實曆法數據（禁止編造干支）】
- 公曆：${astro.solarDate}（${astro.date}）
- 農曆：${astro.lunarDate}
- 干支：${astro.yearGanZhi}年 ${astro.monthGanZhi}月 ${astro.dayGanZhi}日（納音：${astro.dayNaYin}）
- 節氣：${astro.jieQi || '平日無交節'}
- 今日宜：${astro.yi.join('、') || '放輕鬆慢慢來'}
- 今日忌：${astro.ji.join('、') || '硬碰硬、自己跟自己生氣'}

【本次語氣風格】
${TONE_GUIDES[tone]}

【本次內容切入點】
- 主題：${THEME_DESCRIPTIONS[params.theme]}
${params.customTopic ? `- 補充日常靈感：${params.customTopic}` : ''}
- 參考網址（可放留言區自取，不要硬塞在正文開頭）：${bioUrl}

【語言要求】
${langDirective}

【請為以下平台各寫 1 篇超有活人感的貼文（共 ${params.platforms.length} 篇）】
${platformBlock}

輸出為嚴格 JSON，posts 陣列順序對應所選平台，每項包含：
- platform: 平台鍵值（${params.platforms.join(' / ')}）
- title: 像真人說話的標題或主題句（去廣告感）
- hook: 第一句吸睛開場（15–35字，像聊天開場白）
- body: 完整可複製發布的貼文內文（自然分段、有生活感與互動提問）
- hashtags: 4–6 個自然搜尋標籤（不帶 # 號）
- visualCue: 簡單好做的日常配圖建議（例如咖啡桌＋手機截圖、手寫小紙條、六邊形對比截圖等）
- ctaLine: 1 句超自然、像朋友放留言區的溫和分享句（不推銷，純分享免費工具）`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      systemInstruction:
        'You write warm, funny, down-to-earth social posts from an ordinary person perspective—like casually recommending a cool free tool to a close friend. Never sound like a corporate ad or hard-sell marketer. Obey the exact Gan-Zhi provided and return strictly valid JSON.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          dailySummary: {
            type: Type.STRING,
            description: 'One friendly everyday sentence summarizing today Gan-Zhi vibe and topic angle.',
          },
          posts: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                platform: { type: Type.STRING },
                title: { type: Type.STRING },
                hook: { type: Type.STRING },
                body: { type: Type.STRING },
                hashtags: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                visualCue: { type: Type.STRING },
                ctaLine: { type: Type.STRING },
              },
              required: ['platform', 'title', 'hook', 'body', 'hashtags', 'visualCue', 'ctaLine'],
            },
          },
        },
        required: ['dailySummary', 'posts'],
      },
    },
  });

  const rawText = (response.text ?? '').trim();
  if (!rawText) {
    throw new Error('AI_DRAFT_INCOMPLETE');
  }

  let parsed: { dailySummary?: unknown; posts?: unknown };
  try {
    parsed = JSON.parse(rawText) as { dailySummary?: unknown; posts?: unknown };
  } catch {
    throw new Error('AI_JSON_PARSE_FAILED');
  }

  const rawPosts = Array.isArray(parsed.posts) ? parsed.posts : [];
  const posts: SocialPostItem[] = rawPosts
    .map((item, idx): SocialPostItem | null => {
      const obj = (item || {}) as Record<string, unknown>;
      const rawPlat = String(obj.platform || params.platforms[idx] || 'threads').toLowerCase() as SocialPlatformKey;
      const platform: SocialPlatformKey = ALLOWED_PLATFORMS.includes(rawPlat)
        ? rawPlat
        : params.platforms[idx] || 'threads';
      const body = String(obj.body || '').trim();
      if (!body) return null;
      const hashtags = Array.isArray(obj.hashtags)
        ? obj.hashtags
            .map((h) => String(h || '').replace(/^#+/, '').trim())
            .filter(Boolean)
            .slice(0, 8)
        : [];
      return {
        platform,
        title: String(obj.title || '').trim() || `${astro.dayGanZhi}日碎念`,
        hook: String(obj.hook || '').trim(),
        body,
        hashtags,
        visualCue: String(obj.visualCue || '').trim(),
        ctaLine: String(obj.ctaLine || '').trim(),
      };
    })
    .filter((p): p is SocialPostItem => Boolean(p));

  if (posts.length === 0) {
    throw new Error('AI_DRAFT_INCOMPLETE');
  }

  return {
    id: `post-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
    createdAt: new Date().toISOString(),
    date: astro.date,
    dayGanZhi: `${astro.yearGanZhi}年 ${astro.monthGanZhi}月 ${astro.dayGanZhi}日（${astro.dayNaYin}）`,
    lang: params.lang,
    theme: params.theme,
    tone,
    customTopic: params.customTopic,
    dailySummary: String(parsed.dailySummary || '').trim() || `${astro.solarDate} ${astro.dayGanZhi}日日常分享推文包`,
    posts,
    pushedAt: null,
  };
}

export interface GeneratedDailySeoArticle {
  title: string;
  seoTitle: string;
  seoDescription: string;
  slug: string;
  category: string;
  excerpt: string;
  keywords: string[];
  content: string;
}

export async function generateDailySeoArticle(params: {
  lang: Lang;
  baseUrl: string;
  bioSlug: string;
}): Promise<GeneratedDailySeoArticle> {
  const ai = getGeminiClient();
  const astro = buildDailyAstronomicalContext();
  const homeUrl = params.baseUrl.replace(/\/$/, '');
  const compatUrl = `${homeUrl}/compatibility`;

  const langRule =
    params.lang === 'ja-JP'
      ? '自然で温かく親しみやすい日本語で、専門用語を日常の例えで噛み砕いて執筆してください。'
      : params.lang === 'zh-CN'
        ? '请用亲民温暖、接地气的大白话简体中文写作，像朋友泡茶聊天科普一样好读，绝不故弄玄虚或恐吓。'
        : '請用親民溫暖、接地氣的白話繁體中文寫作，像朋友聊天科普一樣好讀，絕不故弄玄虛、不製造焦慮、不硬推銷。';

  const prompt = `你是「時猫觀象（TOKINEKO）」專欄作者，擅長把傳統干支、八字與紫微寫成普通人日常看得懂、讀完覺得安心有趣的實用長文。

【今日真實曆法（禁止自行修改干支）】
- 公曆：${astro.solarDate}（${astro.date}）
- 農曆：${astro.lunarDate}
- 干支：${astro.yearGanZhi}年 ${astro.monthGanZhi}月 ${astro.dayGanZhi}日（納音：${astro.dayNaYin}）
- 節氣：${astro.jieQi || '平日'}
- 今日宜：${astro.yi.join('、') || '順其自然'}
- 今日忌：${astro.ji.join('、') || '急躁硬拗'}

【語言與文風】
${langRule}

【SEO 與結構要求】
1. 篇幅約 950–1,250 字，包含 3–4 個 \`##\` 小節，讀起來像朋友分享今日生活指南，不要像冷冰冰的百科或廣告軟文。
2. 必須包含 1 個標準 Markdown 表格：「五行日主今日生活節律速查表」（欄位：日主五行 | 今日體感 | 適合做的小事 | 暖心提醒，完整涵蓋木、火、土、金、水）。
3. 必須包含 1 段 \`>\` 引用金句，以及 1 個生活化小科普（白話解釋今天納音「${astro.dayNaYin}」或一個常見神煞／十神名詞）。
4. 文末用超自然的口吻附上免費工具連結（[免費真太陽時八字紫微排盤](${homeUrl}) 與 [雙人合盤測相處節奏](${compatUrl})），像順手分享好用網站。
5. \`slug\` 僅用英文小寫字母、數字與短橫線，並包含日期 \`${astro.date}\`。
6. \`seoTitle\` 控制在 28–38 字內，\`seoDescription\` 控制在 110–150 字內，自然包含今日干支（${astro.dayGanZhi}日）與八字／紫微長尾搜尋詞。`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      systemInstruction:
        'You write approachable, warm, SEO-friendly daily Gan-Zhi & BaZi cultural essays grounded strictly in the provided calendar facts. Return strictly valid JSON.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          seoTitle: { type: Type.STRING },
          seoDescription: { type: Type.STRING },
          slug: { type: Type.STRING },
          category: { type: Type.STRING },
          excerpt: { type: Type.STRING },
          keywords: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          content: { type: Type.STRING },
        },
        required: ['title', 'seoTitle', 'seoDescription', 'slug', 'category', 'excerpt', 'keywords', 'content'],
      },
    },
  });

  const rawText = (response.text ?? '').trim();
  if (!rawText) throw new Error('AI_DRAFT_INCOMPLETE');
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(rawText) as Record<string, unknown>;
  } catch {
    throw new Error('AI_JSON_PARSE_FAILED');
  }

  const title = String(parsed.title || '').trim();
  const content = String(parsed.content || '').trim();
  if (!title || !content) throw new Error('AI_DRAFT_INCOMPLETE');

  return {
    title: title.slice(0, 140),
    seoTitle: String(parsed.seoTitle || title).trim().slice(0, 120),
    seoDescription: String(parsed.seoDescription || parsed.excerpt || '').trim().slice(0, 220),
    slug: String(parsed.slug || `daily-${astro.date}`).trim(),
    category:
      String(parsed.category || '').trim().slice(0, 30) ||
      (params.lang === 'ja-JP' ? '毎日の干支' : params.lang === 'zh-CN' ? '每日观象' : '每日觀象'),
    excerpt: String(parsed.excerpt || '').trim().slice(0, 260),
    keywords: Array.isArray(parsed.keywords)
      ? parsed.keywords.map((k) => String(k || '').trim()).filter(Boolean).slice(0, 8)
      : [`${astro.dayGanZhi}日`, '八字排盤', '紫微斗數', '真太陽時'],
    content,
  };
}

export function isTelegramConfigured(): boolean {
  const token = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
  const chatId = (process.env.TELEGRAM_CHAT_ID || '').trim();
  return Boolean(token && chatId && token.includes(':'));
}

export function formatSocialBatchForPush(batch: SocialPostBatchRecord): string {
  const platformName: Record<SocialPlatformKey, string> = {
    threads: 'Threads',
    x: 'X (Twitter)',
    xiaohongshu: '小紅書',
    instagram: 'Instagram',
  };
  const blocks = batch.posts.map((p) => {
    const tags = p.hashtags.map((t) => `#${t}`).join(' ');
    return [
      `【${platformName[p.platform]}】${p.title}`,
      p.body,
      p.ctaLine ? `💬 留言區可放：${p.ctaLine}` : '',
      tags,
    ]
      .filter(Boolean)
      .join('\n');
  });
  return [
    `🐾 時猫觀象 · 今日自然風推文包（${batch.date}）`,
    `干支：${batch.dayGanZhi}`,
    batch.dailySummary,
    '──────────',
    blocks.join('\n\n──────────\n\n'),
  ].join('\n');
}

export async function dispatchPushNotification(params: {
  title: string;
  text: string;
  event: string;
  payload?: Record<string, unknown>;
  safeWebhookUrl: string | null;
  webhookToken?: string;
}): Promise<PushTestResult> {
  const channels: PushChannelResult[] = [];
  const fullMessage = `${params.title}\n\n${params.text}`.trim();

  // 1. Direct Telegram Bot Push (zero n8n required)
  const tgToken = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
  const tgChatId = (process.env.TELEGRAM_CHAT_ID || '').trim();
  if (tgToken && tgChatId && tgToken.includes(':')) {
    const started = Date.now();
    try {
      const tgText = fullMessage.length > 3900 ? `${fullMessage.slice(0, 3890)}…` : fullMessage;
      const resp = await fetch(`https://api.telegram.org/bot${encodeURIComponent(tgToken)}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: tgChatId,
          text: tgText,
          disable_web_page_preview: true,
        }),
        signal: AbortSignal.timeout(8000),
      });
      const latencyMs = Date.now() - started;
      if (resp.ok) {
        channels.push({
          channel: 'telegram',
          label: 'Telegram Bot 直推',
          configured: true,
          ok: true,
          statusCode: resp.status,
          latencyMs,
        });
      } else {
        const errBody = await resp.text().catch(() => '');
        channels.push({
          channel: 'telegram',
          label: 'Telegram Bot 直推',
          configured: true,
          ok: false,
          statusCode: resp.status,
          latencyMs,
          error: errBody.slice(0, 180) || `HTTP ${resp.status}`,
        });
      }
    } catch (err) {
      channels.push({
        channel: 'telegram',
        label: 'Telegram Bot 直推',
        configured: true,
        ok: false,
        latencyMs: Date.now() - started,
        error: err instanceof Error ? err.message : 'Telegram 連線逾時',
      });
    }
  } else {
    channels.push({
      channel: 'telegram',
      label: 'Telegram Bot 直推',
      configured: false,
      ok: false,
      error: '尚未設定 TELEGRAM_BOT_TOKEN 與 TELEGRAM_CHAT_ID',
    });
  }

  // 2. Webhook Push (n8n / Discord / Feishu / WeCom compatible)
  if (params.safeWebhookUrl) {
    const started = Date.now();
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (params.webhookToken) {
        headers.Authorization = `Bearer ${params.webhookToken}`;
      }
      const resp = await fetch(params.safeWebhookUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          event: params.event,
          title: params.title,
          text: fullMessage,
          content: fullMessage.slice(0, 1900),
          ...(params.payload || {}),
        }),
        signal: AbortSignal.timeout(8000),
      });
      const latencyMs = Date.now() - started;
      channels.push({
        channel: 'webhook',
        label: 'Webhook / n8n 推播',
        configured: true,
        ok: resp.ok,
        statusCode: resp.status,
        latencyMs,
        error: resp.ok ? undefined : `Webhook 回傳 HTTP ${resp.status}`,
      });
    } catch (err) {
      channels.push({
        channel: 'webhook',
        label: 'Webhook / n8n 推播',
        configured: true,
        ok: false,
        latencyMs: Date.now() - started,
        error: err instanceof Error ? err.message : 'Webhook 連線逾時',
      });
    }
  } else {
    channels.push({
      channel: 'webhook',
      label: 'Webhook / n8n 推播',
      configured: false,
      ok: false,
      error: '尚未設定 N8N_BOOKING_WEBHOOK_URL',
    });
  }

  const anyConfigured = channels.some((c) => c.configured);
  const anySucceeded = channels.some((c) => c.ok);

  return {
    ok: anySucceeded,
    anyConfigured,
    sentAt: new Date().toISOString(),
    previewText: fullMessage,
    channels,
  };
}
