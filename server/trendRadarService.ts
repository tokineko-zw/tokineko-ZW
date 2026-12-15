import crypto from 'crypto';
import { GoogleGenAI, Type } from '@google/genai';
import type { Lang } from '../src/lib/i18n';
import type {
  TrendDomainKey,
  TrendPlatformKey,
  TrendPlatformPulse,
  TrendReportRecord,
  TrendSourceCitation,
  TrendTopicItem,
} from '../src/lib/cmsTypes';

const ALLOWED_DOMAINS: TrendDomainKey[] = ['bazi', 'ziwei', 'xiangshu', 'annual'];
const ALLOWED_PLATFORMS: TrendPlatformKey[] = [
  'xiaohongshu',
  'threads',
  'youtube',
  'zhihu_dcard',
  'x',
];

const DOMAIN_LABELS: Record<TrendDomainKey, string> = {
  bazi: '八字命理（四柱、十神、神煞、格局、大運）',
  ziwei: '紫微斗數（十二宮、十四主星、四化飛星、夫妻/官祿宮）',
  xiangshu: '相術（面相、手相掌紋、氣色、痣相、體相）',
  annual: '流年運勢與玄學熱點（丙午火年、離火九運、開運節氣）',
};

const PLATFORM_LABELS: Record<TrendPlatformKey, string> = {
  xiaohongshu: '小紅書 (Xiaohongshu)',
  threads: 'Threads (脆)',
  youtube: 'YouTube',
  zhihu_dcard: '知乎 / Dcard / 論壇',
  x: 'X (Twitter)',
};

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

function isSafeHttpUrl(url: unknown): url is string {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  return /^https?:\/\//i.test(trimmed) && trimmed.length <= 600;
}

function normalizeDomain(raw: unknown): TrendDomainKey {
  const s = String(raw || '').toLowerCase();
  if (s.includes('ziwei') || s.includes('紫微')) return 'ziwei';
  if (s.includes('xiang') || s.includes('相術') || s.includes('相术') || s.includes('面相') || s.includes('手相')) {
    return 'xiangshu';
  }
  if (s.includes('annual') || s.includes('流年') || s.includes('九運') || s.includes('九运')) {
    return 'annual';
  }
  return 'bazi';
}

function extractJsonObject(rawText: string): Record<string, unknown> {
  const trimmed = rawText.trim();
  // Try fenced ```json ... ``` first
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenceMatch ? fenceMatch[1].trim() : trimmed;
  const firstBrace = candidate.indexOf('{');
  const lastBrace = candidate.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    throw new Error('AI_JSON_PARSE_FAILED');
  }
  return JSON.parse(candidate.slice(firstBrace, lastBrace + 1)) as Record<string, unknown>;
}

export function sanitizeScanInput(body: Record<string, unknown>): {
  domains: TrendDomainKey[];
  platforms: TrendPlatformKey[];
  lang: Lang;
  focusKeyword: string;
} {
  const rawDomains = Array.isArray(body.domains) ? body.domains : [];
  const domains = rawDomains
    .map((d) => String(d).trim() as TrendDomainKey)
    .filter((d): d is TrendDomainKey => ALLOWED_DOMAINS.includes(d));

  const rawPlatforms = Array.isArray(body.platforms) ? body.platforms : [];
  const platforms = rawPlatforms
    .map((p) => String(p).trim() as TrendPlatformKey)
    .filter((p): p is TrendPlatformKey => ALLOWED_PLATFORMS.includes(p));

  const langRaw = String(body.lang || 'zh-TW').trim();
  const lang: Lang =
    langRaw === 'zh-CN' || langRaw === 'ja-JP' || langRaw === 'zh-TW' ? langRaw : 'zh-TW';

  const focusKeyword = String(body.focusKeyword || '').trim().slice(0, 60);

  return {
    domains: domains.length > 0 ? Array.from(new Set(domains)) : ['bazi', 'ziwei', 'xiangshu', 'annual'],
    platforms:
      platforms.length > 0
        ? Array.from(new Set(platforms))
        : ['xiaohongshu', 'threads', 'youtube', 'zhihu_dcard'],
    lang,
    focusKeyword,
  };
}

interface LiveRssItem {
  title: string;
  link: string;
  source: string;
  pubDate: string;
}

function decodeXmlEntities(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseRssItems(xml: string, fallbackSource: string): LiveRssItem[] {
  const items: LiveRssItem[] = [];
  const itemMatches = xml.match(/<item\b[\s\S]*?<\/item>/gi) || [];
  for (const block of itemMatches) {
    const titleMatch = block.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
    const linkMatch = block.match(/<link\b[^>]*>([\s\S]*?)<\/link>/i);
    const sourceMatch = block.match(/<source\b[^>]*>([\s\S]*?)<\/source>/i);
    const pubDateMatch = block.match(/<pubDate\b[^>]*>([\s\S]*?)<\/pubDate>/i);

    const title = decodeXmlEntities(titleMatch?.[1] || '').slice(0, 140);
    const link = decodeXmlEntities(linkMatch?.[1] || '').trim();
    const source = decodeXmlEntities(sourceMatch?.[1] || fallbackSource).slice(0, 48);
    const pubDate = decodeXmlEntities(pubDateMatch?.[1] || '').slice(0, 40);

    if (title && isSafeHttpUrl(link)) {
      items.push({ title, link, source, pubDate });
    }
    if (items.length >= 12) break;
  }
  return items;
}

async function fetchLiveWebTrendItems(params: {
  domains: TrendDomainKey[];
  platforms: TrendPlatformKey[];
  lang: Lang;
  focusKeyword: string;
}): Promise<LiveRssItem[]> {
  const domainQueryMap: Record<TrendDomainKey, string> = {
    bazi: params.lang === 'ja-JP' ? '四柱推命 運勢' : '八字 命理 神煞',
    ziwei: params.lang === 'ja-JP' ? '紫微斗数 占い' : '紫微斗數 命盤',
    xiangshu: params.lang === 'ja-JP' ? '手相 人相 占い' : '手相 面相 掌紋',
    annual: params.lang === 'ja-JP' ? '2026年 運勢 開運' : '2026 流年 離火九運 運勢',
  };

  const queries: string[] = [];
  if (params.focusKeyword) {
    queries.push(params.focusKeyword);
  }
  for (const d of params.domains.slice(0, 3)) {
    const base = domainQueryMap[d];
    queries.push(params.focusKeyword ? `${params.focusKeyword} ${base}` : base);
  }
  if (queries.length === 0) {
    queries.push('八字 紫微斗數 運勢');
  }

  const localeParams =
    params.lang === 'ja-JP'
      ? 'hl=ja&gl=JP&ceid=JP:ja'
      : params.lang === 'zh-CN'
        ? 'hl=zh-CN&gl=CN&ceid=CN:zh-Hans'
        : 'hl=zh-TW&gl=TW&ceid=TW:zh-Hant';

  const fetchTasks: Promise<LiveRssItem[]>[] = [];
  for (const q of queries.slice(0, 3)) {
    const googleUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&${localeParams}`;
    fetchTasks.push(
      fetch(googleUrl, {
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; TokinekoTrendRadar/1.0)' },
        signal: AbortSignal.timeout(7000),
      })
        .then((r) => (r.ok ? r.text() : ''))
        .then((xml) => (xml ? parseRssItems(xml, 'Google News') : []))
        .catch(() => [])
    );
  }

  const primaryQuery = params.focusKeyword || domainQueryMap[params.domains[0] || 'bazi'];
  const bingUrl = `https://www.bing.com/news/search?q=${encodeURIComponent(primaryQuery)}&format=rss`;
  fetchTasks.push(
    fetch(bingUrl, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; TokinekoTrendRadar/1.0)' },
      signal: AbortSignal.timeout(7000),
    })
      .then((r) => (r.ok ? r.text() : ''))
      .then((xml) => (xml ? parseRssItems(xml, 'Bing News') : []))
      .catch(() => [])
  );

  const settled = await Promise.all(fetchTasks);
  const seen = new Set<string>();
  const merged: LiveRssItem[] = [];
  for (const list of settled) {
    for (const item of list) {
      const key = item.title.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        merged.push(item);
        if (merged.length >= 24) return merged;
      }
    }
  }
  return merged;
}

const TREND_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    executiveSummary: {
      type: Type.STRING,
      description: '2-3 sentences summarizing current social metaphysics & fortune trends and audience pain points.',
    },
    platformPulses: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          platform: { type: Type.STRING },
          highlight: { type: Type.STRING },
          bestFormat: { type: Type.STRING },
        },
        required: ['platform', 'highlight', 'bestFormat'],
      },
    },
    topics: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          domain: { type: Type.STRING },
          platform: { type: Type.STRING },
          heatScore: { type: Type.NUMBER },
          viralHook: { type: Type.STRING },
          contentAngle: { type: Type.STRING },
          targetKeywords: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          sampleTitle: { type: Type.STRING },
          sourceNote: { type: Type.STRING },
        },
        required: [
          'title',
          'domain',
          'platform',
          'heatScore',
          'viralHook',
          'contentAngle',
          'targetKeywords',
          'sampleTitle',
          'sourceNote',
        ],
      },
    },
  },
  required: ['executiveSummary', 'platformPulses', 'topics'],
};

export async function scanSocialMetaphysicsTrends(params: {
  domains: TrendDomainKey[];
  platforms: TrendPlatformKey[];
  lang: Lang;
  focusKeyword: string;
}): Promise<TrendReportRecord> {
  const ai = getGeminiClient();

  const langDirective =
    params.lang === 'zh-CN'
      ? '请全程使用自然流畅的简体中文输出所有分析与标题。'
      : params.lang === 'ja-JP'
        ? 'すべての分析とタイトルを自然な日本語で出力してください。'
        : '請全程使用自然流暢的繁體中文輸出所有分析與標題。';

  const domainText = params.domains.map((d) => DOMAIN_LABELS[d]).join('；');
  const platformText = params.platforms.map((p) => PLATFORM_LABELS[p]).join('、');
  const todayIso = new Date().toISOString().slice(0, 10);
  const focusClause = params.focusKeyword
    ? `\n特別聚焦關鍵詞：「${params.focusKeyword}」（優先檢索與此關鍵詞直接相關的最新爆款與熱議延伸話題）。`
    : '';

  const basePrompt = `你是「時猫觀象 TOKINEKO」的新媒體內容總編兼東亞玄學命理趨勢分析師。今天日期為 ${todayIso}。
請檢索並分析目前社交媒體（${platformText}）上討論度最高、互動最火的東方命理與相術熱門文章、貼文、短影音與話題，涵蓋領域：${domainText}。${focusClause}

請整理出 **8 個最具傳播力與 SEO 轉化潛力的實時爆款選題**（務必涵蓋用戶勾選的各個領域，例如八字、紫微斗數、面相手相相術、流年運勢），並提煉出各平台的內容風向。
${langDirective}

嚴格要求：
1. 所有選題必須基於即時檢索觀察到的真實熱議方向（例如：小紅書爆火的八字神煞/日柱自查、Threads/Dcard 熱議的紫微夫妻宮/四化、YouTube 與社群高點擊的面相/手相特徵拆解、離火九運/丙午流年趨勢等），絕不憑空捏造假數據。
2. 每個選題的 contentAngle 要體現「時猫觀象」宋式極簡、理性克制、白話易懂、不恐嚇製造焦慮的品牌調性，並建議適合搭配哪種對照表格（例如「五大特徵速查表」或「三柱／四化對照表」）。
3. 請僅輸出一個合法的 JSON 物件（可包裹於 \`\`\`json 區塊中），Schema 如下：
{
  "executiveSummary": "2-3句話精準總結當前社媒命理與相術的整體爆款趨勢與用戶核心心理需求",
  "platformPulses": [
    {
      "platform": "平台名稱（如 小紅書 / Threads / YouTube）",
      "highlight": "該平台目前最受歡迎的命理切入點（40字內）",
      "bestFormat": "高互動表現形式（如 3:4 圖卡對照表 / 串文互動自查 / 長文深度解析）"
    }
  ],
  "topics": [
    {
      "title": "社媒熱議原題或爆款話題焦點（18-32字）",
      "domain": "bazi | ziwei | xiangshu | annual",
      "platform": "主要爆火平台（如 小紅書 / Threads / YouTube / Dcard）",
      "heatScore": 88,
      "viralHook": "為什麼這題現在很火？拆解點擊心理與轉發痛點（40-75字）",
      "contentAngle": "時猫觀象差異化寫法＋建議插入的 Markdown 對照表格方向（45-85字）",
      "targetKeywords": ["長尾關鍵詞1", "長尾關鍵詞2", "長尾關鍵詞3", "長尾關鍵詞4"],
      "sampleTitle": "建議直接發表於專欄的高點擊 SEO 標題（24-36字）",
      "sourceNote": "觀察到的社媒討論場景與受眾提問特徵（25-50字）"
    }
  ]
}`;

  let parsed: Record<string, unknown> | null = null;
  const seenUris = new Set<string>();
  const sources: TrendSourceCitation[] = [];
  let groundingErr: unknown = null;

  // Stage 1: Try Gemini with built-in Google Search Grounding
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: basePrompt,
      config: {
        tools: [{ googleSearch: {} }],
      },
    });

    const rawText = response.text || '';
    parsed = extractJsonObject(rawText);

    const rawChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    for (const chunk of rawChunks) {
      const web = chunk?.web;
      if (web && isSafeHttpUrl(web.uri) && !seenUris.has(web.uri)) {
        seenUris.add(web.uri);
        sources.push({
          title: String(web.title || web.uri).trim().slice(0, 120),
          uri: web.uri.trim(),
        });
        if (sources.length >= 16) break;
      }
    }
  } catch (err) {
    groundingErr = err;
  }

  // Stage 2: If Google Search Grounding is unavailable on the key/project or returned malformed JSON,
  // fetch live real-time news/search headlines via Google News & Bing News RSS and analyze with standard Gemini JSON mode.
  if (!parsed) {
    const liveItems = await fetchLiveWebTrendItems(params);
    const liveContextBlock =
      liveItems.length > 0
        ? `\n\n【即時全網檢索到的真實最新標題與討論動態（${liveItems.length} 筆，請優先參考歸納）】\n${liveItems
            .slice(0, 18)
            .map((item, idx) => `${idx + 1}. [${item.source}] ${item.title}${item.pubDate ? ` (${item.pubDate})` : ''}`)
            .join('\n')}`
        : '';

    const fallbackModels = ['gemini-4-hydrogen', 'gemini-3.5-flash-lite'] as const;
    let lastFallbackErr: unknown = groundingErr;

    for (const modelName of fallbackModels) {
      try {
        const response = await ai.models.generateContent({
          model: modelName,
          contents: `${basePrompt}${liveContextBlock}`,
          config: {
            responseMimeType: 'application/json',
            responseSchema: TREND_RESPONSE_SCHEMA,
          },
        });
        const rawText = (response.text || '').trim();
        parsed = JSON.parse(rawText) as Record<string, unknown>;
        for (const item of liveItems) {
          if (!seenUris.has(item.link)) {
            seenUris.add(item.link);
            sources.push({
              title: `${item.title} · ${item.source}`.slice(0, 120),
              uri: item.link,
            });
            if (sources.length >= 16) break;
          }
        }
        break;
      } catch (err) {
        lastFallbackErr = err;
      }
    }

    if (!parsed) {
      throw lastFallbackErr || new Error('AI_EMPTY_TRENDS');
    }
  }

  const rawTopics = Array.isArray(parsed.topics) ? parsed.topics : [];
  const topics: TrendTopicItem[] = rawTopics
    .slice(0, 10)
    .map((item, idx) => {
      const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
      const rawScore = Number(rec.heatScore);
      const heatScore = Number.isFinite(rawScore)
        ? Math.max(60, Math.min(99, Math.round(rawScore)))
        : 85;
      const keywords = Array.isArray(rec.targetKeywords)
        ? rec.targetKeywords
            .map((k) => String(k || '').trim())
            .filter(Boolean)
            .slice(0, 8)
        : [];

      return {
        id: `topic-${Date.now()}-${idx}-${crypto.randomBytes(2).toString('hex')}`,
        title: String(rec.title || '').trim().slice(0, 120) || `熱門命理選題 #${idx + 1}`,
        domain: normalizeDomain(rec.domain),
        platform: String(rec.platform || '小紅書 / Threads').trim().slice(0, 40),
        heatScore,
        viralHook: String(rec.viralHook || '').trim().slice(0, 260),
        contentAngle: String(rec.contentAngle || '').trim().slice(0, 280),
        targetKeywords: keywords,
        sampleTitle: String(rec.sampleTitle || rec.title || '').trim().slice(0, 120),
        sourceNote: String(rec.sourceNote || '').trim().slice(0, 180),
      };
    })
    .filter((t) => Boolean(t.title));

  if (topics.length === 0) {
    throw new Error('AI_EMPTY_TRENDS');
  }

  const rawPulses = Array.isArray(parsed.platformPulses) ? parsed.platformPulses : [];
  const platformPulses: TrendPlatformPulse[] = rawPulses.slice(0, 5).map((p) => {
    const rec = (p && typeof p === 'object' ? p : {}) as Record<string, unknown>;
    return {
      platform: String(rec.platform || '').trim().slice(0, 40),
      highlight: String(rec.highlight || '').trim().slice(0, 140),
      bestFormat: String(rec.bestFormat || '').trim().slice(0, 100),
    };
  }).filter((p) => Boolean(p.platform && p.highlight));

  return {
    id: `trend-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
    createdAt: new Date().toISOString(),
    lang: params.lang,
    domains: params.domains,
    platforms: params.platforms,
    focusKeyword: params.focusKeyword,
    executiveSummary: String(parsed.executiveSummary || '').trim().slice(0, 480),
    topics,
    platformPulses,
    sources,
  };
}

export interface GeneratedTrendDraft {
  title: string;
  seoTitle: string;
  seoDescription: string;
  slug: string;
  category: string;
  excerpt: string;
  keywords: string[];
  content: string;
}

export async function generateTrendArticleDraft(params: {
  title: string;
  sampleTitle?: string;
  domain: TrendDomainKey;
  platform?: string;
  viralHook?: string;
  contentAngle?: string;
  targetKeywords?: string[];
  lang: Lang;
}): Promise<GeneratedTrendDraft> {
  const ai = getGeminiClient();

  const langName =
    params.lang === 'zh-CN'
      ? '简体中文'
      : params.lang === 'ja-JP'
        ? '日本語'
        : '繁體中文';

  const defaultCategory =
    params.domain === 'ziwei'
      ? params.lang === 'zh-CN'
        ? '紫微星曜'
        : params.lang === 'ja-JP'
          ? '紫微斗数'
          : '紫微星曜'
      : params.domain === 'xiangshu'
        ? params.lang === 'zh-CN'
          ? '相术观人'
          : params.lang === 'ja-JP'
            ? '人相・手相'
            : '相術觀人'
        : params.domain === 'annual'
          ? params.lang === 'zh-CN'
            ? '流年札记'
            : params.lang === 'ja-JP'
              ? '年運コラム'
              : '流年札記'
          : params.lang === 'zh-CN'
            ? '星曜科普'
            : params.lang === 'ja-JP'
              ? '四柱推命'
              : '星曜科普';

  const prompt = `你是「時猫觀象 TOKINEKO」主編。請根據以下社媒爆款選題分析，撰寫一篇可直接發表於網站觀象專欄的高品質長文（全篇使用${langName}）。

選題資訊：
- 爆款焦點：${params.title}
- 建議標題：${params.sampleTitle || params.title}
- 所屬領域：${DOMAIN_LABELS[params.domain]}
- 爆火平台：${params.platform || '社媒綜合'}
- 傳播痛點：${params.viralHook || '讀者希望用白話看懂命理特徵並獲得實用改善建議'}
- 切入建議：${params.contentAngle || '以溫柔克制的宋式美學語氣拆解，不販賣焦慮，搭配對照表格方便讀者秒懂自查'}
- 核心關鍵詞：${(params.targetKeywords || []).join('、') || '八字排盤、紫微斗數、相術'}

寫作與排版規範：
1. 字數約 1,200 至 1,600 字，文風宋式極簡、溫柔理性、有古籍依據但不掉書袋、嚴禁宿命論恐嚇。
2. 正文必須使用標準 Markdown：
   - 以 3 至 4 個清晰的 \`##\` 二級標題分節；
   - **必須包含至少 1 個結構完整的標準 Markdown 表格**（例如 4 欄 × 4-6 列的「核心特徵 / 星曜或相理表現 / 現實生活映射 / 溫柔優化建議」速查表）；
   - 包含 1 段 \`>\` 引用區塊（古籍短句白話點睛或觀象金句）；
   - 包含 2–3 題簡潔實用的常見問題 Q&A；
   - 文末自然嵌入免費站內排盤引導連結（例如：[免費真太陽時八字排盤](/)、[紫微十二宮互動命盤](/ziwei)、[雙人合盤契合度測算](/compatibility)）。
3. slug 僅使用英文小寫字母、數字與短橫線（例如 \`2026-bazi-huagai-guide\`），長度 12–52 字元。
4. seoTitle 控制在 26–38 字，seoDescription 控制在 110–150 字，keywords 提供 5–7 個精準長尾關鍵詞。`;

  const draftSchema = {
    type: Type.OBJECT,
    properties: {
      title: { type: Type.STRING, description: 'Article display title' },
      seoTitle: { type: Type.STRING, description: 'SEO meta title' },
      seoDescription: { type: Type.STRING, description: 'SEO meta description (110-150 chars)' },
      slug: { type: Type.STRING, description: 'URL-friendly lowercase ASCII slug' },
      category: { type: Type.STRING, description: 'Article category label' },
      excerpt: { type: Type.STRING, description: 'Concise 2-sentence article excerpt' },
      keywords: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: '5-7 SEO long-tail keywords',
      },
      content: {
        type: Type.STRING,
        description: 'Full Markdown article body including ## headings, a Markdown table, blockquote, Q&A, and internal links',
      },
    },
    required: ['title', 'seoTitle', 'seoDescription', 'slug', 'category', 'excerpt', 'keywords', 'content'],
  };

  let responseText = '';
  let lastDraftErr: unknown = null;
  for (const modelName of ['gemini-4-hydrogen', 'gemini-3.5-flash-lite'] as const) {
    try {
      const response = await ai.models.generateContent({
        model: modelName,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: draftSchema,
        },
      });
      responseText = (response.text || '').trim();
      if (responseText) break;
    } catch (err) {
      lastDraftErr = err;
    }
  }
  if (!responseText) {
    throw lastDraftErr || new Error('AI_DRAFT_INCOMPLETE');
  }

  const parsed = JSON.parse(responseText) as Record<string, unknown>;
  const content = String(parsed.content || '').trim();
  const title = String(parsed.title || params.sampleTitle || params.title).trim().slice(0, 140);
  if (!title || content.length < 120) {
    throw new Error('AI_DRAFT_INCOMPLETE');
  }

  const rawSlug = String(parsed.slug || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);

  const slug =
    rawSlug.length >= 6
      ? rawSlug
      : `trend-${params.domain}-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${crypto.randomBytes(2).toString('hex')}`;

  const keywords = Array.isArray(parsed.keywords)
    ? parsed.keywords
        .map((k) => String(k || '').trim())
        .filter(Boolean)
        .slice(0, 8)
    : (params.targetKeywords || []).slice(0, 8);

  return {
    title,
    seoTitle: String(parsed.seoTitle || title).trim().slice(0, 140),
    seoDescription: String(parsed.seoDescription || parsed.excerpt || title).trim().slice(0, 260),
    slug,
    category: String(parsed.category || defaultCategory).trim().slice(0, 32) || defaultCategory,
    excerpt: String(parsed.excerpt || parsed.seoDescription || title).trim().slice(0, 300),
    keywords,
    content,
  };
}
