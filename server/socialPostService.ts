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
} from '../src/lib/cmsTypes';

const ALLOWED_PLATFORMS: SocialPlatformKey[] = ['threads', 'x', 'xiaohongshu', 'instagram'];
const ALLOWED_THEMES: SocialPostThemeKey[] = ['daily_ganzhi', 'compat_hook', 'ziwei_story', 'shensha_viral', 'custom'];

const PLATFORM_GUIDES: Record<SocialPlatformKey, string> = {
  threads:
    'Threads（脆）：口語真實、節奏輕快有留白，120–240字，用第一人稱「茶桌聊命」語氣開場，結尾拋出 1 個讓人想留言互動的問題，並附輕量引導（主頁免費起盤）。',
  x:
    'X（Twitter）：精煉金句＋洞察型，140–240字（適合單篇爆款或短串文），開頭第一句抓眼球，用條列或短句分行提高轉發收藏率，結尾附 1 行自然網站導流。',
  xiaohongshu:
    '小紅書：爆款圖文筆記風格，給出強情緒共鳴標題（20字內）、結構化分段（含溫和 emoji 或項目符號，避免過度花俏）、實用日運／自我覺察清單，300–450字＋精準標籤。',
  instagram:
    'Instagram：宋式極簡美學氛圍感文案，150–280字，留白克制、溫柔治癒、適合搭配宣紙／墨韻／星圖卡片發布，含畫面構圖建議與 5–8 個精準標籤。',
};

const THEME_DESCRIPTIONS: Record<SocialPostThemeKey, string> = {
  daily_ganzhi: '結合今日真實公曆、農曆、干支、納音與節氣宜忌，寫出今日宇宙氣候與木火土金水日主的溫柔提醒',
  compat_hook: '以「雙人合盤／伴侶或曖昧相處節奏、五行互補與六邊形戰力對比」為切入點，引發情侶／好友互相標記測合盤',
  ziwei_story: '用白話故事拆解紫微斗數主星（如紫微、天機、貪狼、七殺、太陰等）或夫妻宮／官祿宮的真實性格反差',
  shensha_viral: '科普八字神煞或特殊格局（如華蓋、紅鸞、天乙貴人、魁罡、食神生財），打破恐嚇迷思並帶出「原來這是天賦」的共鳴',
  custom: '依據站長提供的自訂靈感主題撰寫高共鳴社群推文',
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
  const y = now.getFullYear();
  const m = now.getMonth() + 1;
  const d = now.getDate();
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
  customTopic: string;
  platforms: SocialPlatformKey[];
  autoPush: boolean;
} {
  const langRaw = String(body.lang || 'zh-TW').trim();
  const lang: Lang =
    langRaw === 'zh-CN' || langRaw === 'ja-JP' || langRaw === 'zh-TW' ? langRaw : 'zh-TW';

  const themeRaw = String(body.theme || 'daily_ganzhi').trim() as SocialPostThemeKey;
  const theme: SocialPostThemeKey = ALLOWED_THEMES.includes(themeRaw) ? themeRaw : 'daily_ganzhi';

  const rawPlatforms = Array.isArray(body.platforms) ? body.platforms : [];
  const platforms = rawPlatforms
    .map((p) => String(p || '').trim() as SocialPlatformKey)
    .filter((p): p is SocialPlatformKey => ALLOWED_PLATFORMS.includes(p));

  const customTopic = String(body.customTopic || '').trim().slice(0, 220);
  const autoPush = body.autoPush === true;

  return {
    lang,
    theme,
    customTopic,
    platforms: platforms.length > 0 ? Array.from(new Set(platforms)) : ['threads', 'x', 'xiaohongshu', 'instagram'],
    autoPush,
  };
}

export async function generateDailySocialPosts(params: {
  lang: Lang;
  theme: SocialPostThemeKey;
  customTopic: string;
  platforms: SocialPlatformKey[];
  baseUrl: string;
  bioSlug: string;
}): Promise<SocialPostBatchRecord> {
  const ai = getGeminiClient();
  const astro = buildDailyAstronomicalContext();
  const bioUrl = `${params.baseUrl.replace(/\/$/, '')}/${params.bioSlug || 'tokineko'}`;

  const langDirective =
    params.lang === 'ja-JP'
      ? 'すべての投稿本文・タイトル・ハッシュタグは自然で洗練された日本語（宋代ミニマリズムの静謐で温かい語り口）で執筆してください。'
      : params.lang === 'zh-CN'
        ? '所有推文标题、正文、互动钩子与标签必须使用自然地道的简体中文，宋式极简、克制温柔、白话好读。'
        : '所有推文標題、內文、互動鉤子與標籤必須使用自然流暢的繁體中文（台灣／港澳語感），宋式極簡、溫潤克制、白話好讀。';

  const platformBlock = params.platforms
    .map((p) => `- ${p}: ${PLATFORM_GUIDES[p]}`)
    .join('\n');

  const prompt = `你是東方命理美學品牌「時猫觀象（TOKINEKO）」的首席社群主編。
品牌調性：宋式極簡美學、理性溫暖、像懂八字與紫微的茶友聊天，絕不恐嚇、不賣焦慮、不下宿命論斷言，擅長把玄學轉譯成現代人的生活節奏與情緒共鳴。

【今日真實曆法數據（禁止自行編造干支）】
- 公曆：${astro.solarDate}（${astro.date}）
- 農曆：${astro.lunarDate}
- 干支：${astro.yearGanZhi}年 ${astro.monthGanZhi}月 ${astro.dayGanZhi}日（日柱納音：${astro.dayNaYin}）
- 節氣：${astro.jieQi || '平日無交節'}
- 今日宜：${astro.yi.join('、') || '平常心行事'}
- 今日忌：${astro.ji.join('、') || '急躁冒進'}

【本次選題方向】
- 主題類型：${THEME_DESCRIPTIONS[params.theme]}
${params.customTopic ? `- 站長指定補充靈感：${params.customTopic}` : ''}
- 導流入口連結（適度自然融入 CTA，不要像硬廣）：${bioUrl}

【語言要求】
${langDirective}

【請為以下平台各生成 1 篇可直接發布的高品質推文（共 ${params.platforms.length} 篇）】
${platformBlock}

輸出為嚴格 JSON，posts 陣列順序需對應所選平台，每個項目包含：
- platform: 平台鍵值（${params.platforms.join(' / ')}）
- title: 吸睛標題（Threads / X 亦可填一句精煉主題句）
- hook: 第一句吸睛鉤子（15–35字）
- body: 完整可複製發布的貼文正文（含分段換行與溫和互動結尾）
- hashtags: 4–6 個不帶 # 號的精準標籤詞陣列
- visualCue: 給設計或配圖的 1 句視覺建議（如宣紙底色、手寫金句字卡、六邊形雷達截圖等）
- ctaLine: 獨立 1 句自然導流短句（可放留言區或文末）`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      systemInstruction:
        'You are the editorial strategist for TOKINEKO (時猫觀象). Always obey the exact astronomical Gan-Zhi provided and return strictly valid JSON matching the schema.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          dailySummary: {
            type: Type.STRING,
            description: 'One concise sentence summarizing today Gan-Zhi energy and post angle.',
          },
          posts: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                platform: {
                  type: Type.STRING,
                  description: 'One of: threads, x, xiaohongshu, instagram',
                },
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
        title: String(obj.title || '').trim() || `${astro.dayGanZhi}日觀象`,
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
    customTopic: params.customTopic,
    dailySummary: String(parsed.dailySummary || '').trim() || `${astro.solarDate} ${astro.dayGanZhi}日社群推文包`,
    posts,
    pushedAt: null,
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
      p.ctaLine ? `👉 ${p.ctaLine}` : '',
      tags,
    ]
      .filter(Boolean)
      .join('\n');
  });
  return [
    `🐾 時猫觀象 · 自動推文包（${batch.date}）`,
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
      // Telegram sendMessage max length is 4096 chars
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
          // Compatibility fields for Discord (`content`) & Feishu/WeCom (`msgtype`)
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
