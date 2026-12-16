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
    '小紅書（嚴格合規版）：活人感超強的普通人日常文化筆記！標題嚴格控制在 10–18 字以內（符合小紅書 20 字上限，勿用「救命」「最準」「必看」等極限詞）。220–380 字、自然分段，以「傳統文化趣味科普／干支節氣生活／性格心理觀察」切入，嚴禁任何算命迷信詞、嚴禁任何網址域名、嚴禁「私訊／加V／微信／點主頁／看簡介」等任何引流字眼；ctaLine 只寫純評論區互動提問，文末自然帶一句輕鬆理性提示（如「傳統文化趣味分享，開心參考就好」）。',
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

const XHS_REPLACEMENTS_TW: Array<[RegExp, string]> = [
  [/https?:\/\/\S+/gi, ''],
  [/www\.\S+/gi, ''],
  [/\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|cn|net|org|io|tw|jp|co)(?:\/\S*)?/gi, ''],
  [/加\s*(?:微信|微|v|vx|wx|line|賴)/gi, '評論區聊聊'],
  [/(?:微信號|微信号|微信|加V|私訊我|私信我|滴滴我|找我測|找我测|公眾號|公众号|二維碼|二维码|掃碼|扫码|點主頁|点主页|主頁連結|主页链接|看簡介|看简介|免費領|免费领)/gi, '評論區互動'],
  [/(?:算命|算卦|占卜|批命|算八字|測八字|测八字|看手相|看面相|看相)/g, '傳統文化趣味觀察'],
  [/(?:改命|轉運|转运|化煞|招財符|招财符|招財|招财)/g, '調整生活節奏'],
  [/(?:血光之災|血光之灾|大凶|災禍|灾祸|克夫|克妻|破財|破财)/g, '留意情緒與溝通節奏'],
  [/(?:神準|神准|準到嚇人|准到吓人|百分百準|百分百准|全網最準|全网最准)/g, '挺有生活共鳴'],
  [/(?:命理大師|命理大师|算命大師|算命大师|大師親批|大师亲批|大師|大师)/g, '傳統文化愛好者'],
  [/(?:全網第一|全网第一|最強|最强|絕對有效|绝对有效|必看神器|神器|救命！|救命…|救命)/g, '小發現'],
];

const XHS_REPLACEMENTS_CN: Array<[RegExp, string]> = [
  [/https?:\/\/\S+/gi, ''],
  [/www\.\S+/gi, ''],
  [/\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|cn|net|org|io|tw|jp|co)(?:\/\S*)?/gi, ''],
  [/加\s*(?:微信|微|v|vx|wx|line|賴)/gi, '评论区聊聊'],
  [/(?:微信號|微信号|微信|加V|私訊我|私信我|滴滴我|找我測|找我测|公眾號|公众号|二維碼|二维码|掃碼|扫码|點主頁|点主页|主頁連結|主页链接|看簡介|看简介|免費領|免费领)/gi, '评论区互动'],
  [/(?:算命|算卦|占卜|批命|算八字|測八字|测八字|看手相|看面相|看相)/g, '传统文化趣味观察'],
  [/(?:改命|轉運|转运|化煞|招財符|招财符|招財|招财)/g, '调整生活节奏'],
  [/(?:血光之災|血光之灾|大凶|災禍|灾祸|克夫|克妻|破財|破财)/g, '留意情绪与沟通节奏'],
  [/(?:神準|神准|準到嚇人|准到吓人|百分百準|百分百准|全網最準|全网最准)/g, '挺有生活共鸣'],
  [/(?:命理大師|命理大师|算命大師|算命大师|大師親批|大师亲批|大師|大师)/g, '传统文化爱好者'],
  [/(?:全網第一|全网第一|最強|最强|絕對有效|绝对有效|必看神器|神器|救命！|救命…|救命)/g, '小发现'],
];

const XHS_BANNED_TAG_RE =
  /(算命|占卜|算卦|看相|改命|轉運|转运|大師|大师|化煞|招財|招财|微信|私訊|私信|主頁|主页|算八字|測八字|测八字|免費領|免费领|加v|vx|line|二維碼|二维码)/i;

function cleanXhsText(text: string, lang: Lang): string {
  const rules = lang === 'zh-CN' ? XHS_REPLACEMENTS_CN : XHS_REPLACEMENTS_TW;
  let out = text;
  for (const [pattern, replacement] of rules) {
    out = out.replace(pattern, replacement);
  }
  return out
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/^[，。、：；\s]+/, '')
    .trim();
}

function sanitizeXiaohongshuPost(post: SocialPostItem, lang: Lang): SocialPostItem {
  const safeTitleRaw = cleanXhsText(post.title, lang).replace(/\s+/g, ' ');
  // Xiaohongshu hard limit: 20 characters for note title
  const titleChars = Array.from(safeTitleRaw);
  const title = titleChars.length > 20 ? titleChars.slice(0, 20).join('').replace(/[，。、：；！？\s]+$/, '') : safeTitleRaw;

  const hook = cleanXhsText(post.hook, lang);
  let body = cleanXhsText(post.body, lang);

  // Append a light, natural rational reminder if missing (compliant with XHS cultural content rules)
  const hasRationalNote = /(娛樂|娱乐|趣味|參考|参考|傳統文化|传统文化|僅供|仅供)/.test(body);
  if (!hasRationalNote && body) {
    const suffix =
      lang === 'zh-CN'
        ? '\n\n（传统文化趣味分享，开心参考就好，日子还是自己过出来的～）'
        : lang === 'ja-JP'
          ? '\n\n（伝統文化の読み物として気軽に楽しんでみてください）'
          : '\n\n（傳統文化趣味分享，開心參考就好，生活還是自己過出來的～）';
    body = `${body}${suffix}`;
  }

  let ctaLine = cleanXhsText(post.ctaLine, lang);
  // Ensure CTA has zero link/DM solicitation
  if (!ctaLine || /(連結|链接|網址|网址|官網|官网|主頁|主页|私訊|私信|留言區取|留言区取)/.test(ctaLine)) {
    ctaLine =
      lang === 'zh-CN'
        ? '你平时会按节气调整自己的工作和休息节奏吗？评论区聊聊今天的状态吧～'
        : lang === 'ja-JP'
          ? 'みなさんは季節の変わり目、どうやって気分転換していますか？コメントで教えてください。'
          : '你平時會跟著節氣調整工作和休息節奏嗎？評論區聊聊今天的狀態吧～';
  }

  const safeFallbackTags =
    lang === 'zh-CN'
      ? ['传统文化', '节气生活', '性格观察', '日常碎碎念', '情绪价值', '自我成长']
      : lang === 'ja-JP'
        ? ['伝統文化', '季節の暮らし', '性格タイプ', '日々の気づき', 'ライフスタイル']
        : ['傳統文化', '節氣生活', '性格觀察', '日常碎碎念', '情緒價值', '自我成長'];

  const filteredTags = post.hashtags
    .map((h) => cleanXhsText(h, lang).replace(/^#+/, '').trim())
    .filter((h) => h.length > 0 && h.length <= 16 && !XHS_BANNED_TAG_RE.test(h));

  const tagSet = new Set<string>(filteredTags);
  for (const fallback of safeFallbackTags) {
    if (tagSet.size >= 5) break;
    tagSet.add(fallback);
  }

  const visualCue = cleanXhsText(post.visualCue, lang);

  return {
    ...post,
    title: title || (lang === 'zh-CN' ? '今日节气生活小记' : '今日節氣生活小記'),
    hook,
    body,
    ctaLine,
    visualCue,
    hashtags: Array.from(tagSet).slice(0, 6),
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

  const hasXiaohongshu = params.platforms.includes('xiaohongshu');
  const xhsComplianceBlock = hasXiaohongshu
    ? `
【小紅書專屬合規紅線（針對 xiaohongshu 篇必須 100% 嚴守，違規會限流下架）】
1. **嚴禁封建迷信與玄學高危詞**：小紅書篇的標題、正文、標籤、ctaLine 全程**絕不可出現**「算命、算卦、占卜、看相、算八字、批命、改命、轉運、招財、化煞、大師、破財、克夫、克妻、血光之災、大凶、災禍、神準、準到嚇人、天命注定」等詞！請全部轉化為「傳統文化趣味科普、古人干支曆法、節氣生活節奏、性格觀察、相處默契小互動」。
2. **嚴禁任何站外引流與聯絡誘導**：小紅書篇全程**絕不可出現任何網址或域名**（如 https://、shimaolab.com、.com），也**絕不可出現**「微信、加V、vx、LINE、私訊、滴滴、點主頁、主頁連結、看簡介、掃碼、公眾號、免費領、找我測」等導流詞！
3. **嚴禁極限詞與標題超長**：小紅書標題嚴格控制在 **18 字以內**（官方上限 20 字），不用「第一、最強、最準、絕對、100%、神器、必看、救命」。
4. **安全互動與合規標籤**：小紅書篇的 ctaLine 只能寫純社區討論提問（如「大家今天狀態怎麼樣？評論區聊聊」「@你的好朋友來看看像不像」）；hashtags 只選安全文化／生活標籤（如「傳統文化」「節氣生活」「性格觀察」「日常碎碎念」「情緒價值」「自我成長」），勿放「算命」「占卜」「看相」「轉運」。
`
    : '';

  const prompt = `你現在不是廣告文案，而是一個平常愛喝咖啡、偶爾看看傳統干支文化與性格觀察調劑生活的普通人（剛好很喜歡「時猫觀象」這個免費小工具，像跟身邊朋友閒聊一樣分享）。

【嚴格去廣告紅線（務必遵守）】
1. **嚴禁任何生硬廣告詞與推銷口吻**：絕不出現「立即點擊」「限時解鎖」「重磅推薦」「命理神器」「私訊預約大師」「立即體驗」「專屬福利」「快來解鎖你的命運」這類機器人行銷話術！
2. **要像活人、像朋友推薦**：可以從日常小事切入（例如上班不想努力、跟朋友喝飲料閒聊、睡前亂滑手機），語氣親民、溫暖或帶點輕鬆搞笑。
3. **提及網站時要雲淡風輕**（僅限 Threads / X / Instagram；**小紅書篇禁止提網址與導流**）：像朋友順口分享免費小工具，不推銷。
4. **絕不恐嚇、不賣焦慮**，讓刷到的人會心一笑或覺得被安慰到。
${xhsComplianceBlock}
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
- 參考網址（僅供 Threads / X / Instagram 留言區參考，**小紅書篇嚴禁放入任何網址或主頁導流詞**）：${bioUrl}

【語言要求】
${langDirective}

【請為以下平台各寫 1 篇超有活人感的貼文（共 ${params.platforms.length} 篇）】
${platformBlock}

輸出為嚴格 JSON，posts 陣列順序對應所選平台，每項包含：
- platform: 平台鍵值（${params.platforms.join(' / ')}）
- title: 像真人說話的標題或主題句（去廣告感；小紅書嚴格 ≤ 18 字）
- hook: 第一句吸睛開場（15–35字，像聊天開場白）
- body: 完整可複製發布的貼文內文（自然分段、有生活感與互動提問）
- hashtags: 4–6 個自然搜尋標籤（不帶 # 號；小紅書僅用生活／文化安全標籤）
- visualCue: 簡單好做的日常配圖建議（例如咖啡桌＋手寫小紙條、節氣風景照等；小紅書避免出現二維碼或網址截圖）
- ctaLine: 1 句自然互動句（小紅書嚴禁任何網址、微信、私訊、主頁引流，只寫純評論區交流問題）`;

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
      const rawPost: SocialPostItem = {
        platform,
        title: String(obj.title || '').trim() || `${astro.dayGanZhi}日碎念`,
        hook: String(obj.hook || '').trim(),
        body,
        hashtags,
        visualCue: String(obj.visualCue || '').trim(),
        ctaLine: String(obj.ctaLine || '').trim(),
      };
      return platform === 'xiaohongshu' ? sanitizeXiaohongshuPost(rawPost, params.lang) : rawPost;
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

export interface SocialPublishEntry {
  title: string;
  body: string;
  ctaLine: string;
  hashtags: string[];
  visualCue: string;
  fullText: string;
}

function clampPostText(text: string, maxChars: number): string {
  const chars = Array.from(text.trim());
  if (chars.length <= maxChars) return text.trim();
  return `${chars.slice(0, maxChars - 1).join('').trimEnd()}…`;
}

export function buildSocialPublishMap(batch: SocialPostBatchRecord): Record<string, SocialPublishEntry> {
  const map: Record<string, SocialPublishEntry> = {};

  for (const post of batch.posts) {
    const tags = post.hashtags.map((h) => `#${h}`).join(' ');
    const combined = [post.title, '', post.body, tags ? `\n${tags}` : '']
      .filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''))
      .join('\n')
      .trim();

    let fullText = combined;
    if (post.platform === 'x') {
      // Keep X/Twitter posts concise for standard API character limits
      const xRaw = [post.body, tags].filter(Boolean).join('\n\n').trim();
      fullText = clampPostText(xRaw, 260);
    } else if (post.platform === 'threads') {
      // Meta Threads API text post hard limit is 500 characters
      fullText = clampPostText(combined, 480);
    }

    map[post.platform] = {
      title: post.title,
      body: post.body,
      ctaLine: post.ctaLine,
      hashtags: post.hashtags,
      visualCue: post.visualCue,
      fullText,
    };
  }

  // Provide a ready-to-broadcast Telegram channel entry (prefers threads or first post)
  const tgSource =
    batch.posts.find((p) => p.platform === 'threads') ||
    batch.posts.find((p) => p.platform === 'instagram') ||
    batch.posts[0];
  if (tgSource) {
    const tags = tgSource.hashtags.map((h) => `#${h}`).join(' ');
    map.telegram = {
      title: tgSource.title,
      body: tgSource.body,
      ctaLine: tgSource.ctaLine,
      hashtags: tgSource.hashtags,
      visualCue: tgSource.visualCue,
      fullText: [
        `🐾 ${tgSource.title}`,
        `📅 ${batch.date} · ${batch.dayGanZhi}`,
        '',
        tgSource.body,
        tgSource.ctaLine ? `\n💬 ${tgSource.ctaLine}` : '',
        tags ? `\n${tags}` : '',
      ]
        .filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''))
        .join('\n')
        .trim(),
    };
  }

  return map;
}

function splitMessageByChars(text: string, maxChars: number): string[] {
  const clean = text.trim();
  if (!clean) return [];
  if (clean.length <= maxChars) return [clean];

  const sections = clean.split(/\n{2,}──────────\n{2,}|\n──────────\n/);
  const chunks: string[] = [];
  let current = '';

  const pushCurrent = () => {
    if (current.trim()) {
      chunks.push(current.trim());
      current = '';
    }
  };

  for (const sec of sections) {
    const piece = sec.trim();
    if (!piece) continue;
    const sep = current ? '\n\n──────────\n\n' : '';
    if (current.length + sep.length + piece.length <= maxChars) {
      current += sep + piece;
      continue;
    }
    pushCurrent();
    if (piece.length <= maxChars) {
      current = piece;
    } else {
      // Split oversized single section on line breaks or hard boundary
      let rest = piece;
      while (rest.length > maxChars) {
        let cut = rest.lastIndexOf('\n', maxChars);
        if (cut < Math.floor(maxChars * 0.5)) cut = maxChars;
        chunks.push(rest.slice(0, cut).trim());
        rest = rest.slice(cut).trim();
      }
      if (rest) current = rest;
    }
  }
  pushCurrent();
  return chunks.length > 0 ? chunks : [clean.slice(0, maxChars)];
}

function splitMessageByUtf8Bytes(text: string, maxBytes: number): string[] {
  const clean = text.trim();
  if (!clean) return [];
  if (Buffer.byteLength(clean, 'utf8') <= maxBytes) return [clean];

  const lines = clean.split('\n');
  const chunks: string[] = [];
  let current = '';

  for (const line of lines) {
    const next = current ? `${current}\n${line}` : line;
    if (Buffer.byteLength(next, 'utf8') <= maxBytes) {
      current = next;
      continue;
    }
    if (current) {
      chunks.push(current);
      current = '';
    }
    if (Buffer.byteLength(line, 'utf8') <= maxBytes) {
      current = line;
    } else {
      let buf = '';
      for (const ch of Array.from(line)) {
        if (Buffer.byteLength(buf + ch, 'utf8') > maxBytes) {
          if (buf) chunks.push(buf);
          buf = ch;
        } else {
          buf += ch;
        }
      }
      if (buf) current = buf;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

type WebhookVendor =
  | 'feishu'
  | 'wecom'
  | 'dingtalk'
  | 'discord'
  | 'bark'
  | 'serverchan'
  | 'pushplus'
  | 'generic';

function detectWebhookVendor(urlStr: string): { vendor: WebhookVendor; label: string } {
  try {
    const u = new URL(urlStr);
    const host = u.hostname.toLowerCase();
    if (host.includes('feishu.cn') || host.includes('larksuite.com') || host.includes('larkoffice.com')) {
      return { vendor: 'feishu', label: '飛書 / Lark 機器人' };
    }
    if (host.includes('qyapi.weixin.qq.com')) {
      return { vendor: 'wecom', label: '企業微信機器人' };
    }
    if (host.includes('oapi.dingtalk.com')) {
      return { vendor: 'dingtalk', label: '釘釘機器人' };
    }
    if (host.includes('discord.com') || host.includes('discordapp.com')) {
      return { vendor: 'discord', label: 'Discord Webhook' };
    }
    if (host.includes('api.day.app') || u.pathname.toLowerCase().includes('/bark')) {
      return { vendor: 'bark', label: 'Bark 推播' };
    }
    if (host.includes('ftqq.com') || host.includes('ft07.com')) {
      return { vendor: 'serverchan', label: 'Server醬 推播' };
    }
    if (host.includes('pushplus.plus')) {
      return { vendor: 'pushplus', label: 'PushPlus 推播' };
    }
  } catch {
    // ignore URL parse error
  }
  return { vendor: 'generic', label: 'Webhook / n8n 推播' };
}

function inspectVendorResponseError(vendor: WebhookVendor, rawBody: string): string | null {
  const trimmed = rawBody.trim();
  if (!trimmed) return null;
  let parsed: Record<string, unknown> | null = null;
  try {
    const val = JSON.parse(trimmed) as unknown;
    if (val && typeof val === 'object' && !Array.isArray(val)) {
      parsed = val as Record<string, unknown>;
    }
  } catch {
    return null;
  }
  if (!parsed) return null;

  if (vendor === 'feishu') {
    const code = typeof parsed.code === 'number' ? parsed.code : typeof parsed.StatusCode === 'number' ? parsed.StatusCode : 0;
    if (code !== 0) {
      return `飛書拒收 (code ${code}): ${String(parsed.msg || parsed.StatusMessage || '格式或權限異常')}`.slice(0, 180);
    }
    return null;
  }
  if (vendor === 'wecom' || vendor === 'dingtalk') {
    const errcode = typeof parsed.errcode === 'number' ? parsed.errcode : 0;
    if (errcode !== 0) {
      return `機器人拒收 (errcode ${errcode}): ${String(parsed.errmsg || '參數或關鍵字校驗未通過')}`.slice(0, 180);
    }
    return null;
  }
  if (vendor === 'bark' || vendor === 'pushplus') {
    const code = typeof parsed.code === 'number' ? parsed.code : 200;
    if (code !== 200) {
      return `推播服務拒收 (code ${code}): ${String(parsed.message || parsed.msg || '請求被拒')}`.slice(0, 180);
    }
    return null;
  }
  if (vendor === 'serverchan') {
    const code = typeof parsed.code === 'number' ? parsed.code : 0;
    if (code !== 0) {
      return `Server醬拒收 (code ${code}): ${String(parsed.message || parsed.info || '推送失敗')}`.slice(0, 180);
    }
    return null;
  }
  if (parsed.ok === false) {
    return String(parsed.error || parsed.message || parsed.description || 'Webhook 回傳 ok: false').slice(0, 180);
  }
  if (typeof parsed.errcode === 'number' && parsed.errcode !== 0) {
    return `Webhook errcode ${parsed.errcode}: ${String(parsed.errmsg || '')}`.slice(0, 180);
  }
  return null;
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

  // 1. Direct Telegram Bot Push (zero n8n required; supports automatic multi-chunk sending)
  const tgToken = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
  const tgChatId = (process.env.TELEGRAM_CHAT_ID || '').trim();
  if (tgToken && tgChatId && tgToken.includes(':')) {
    const started = Date.now();
    // Validate strict Telegram Bot Token format so ':' is NOT percent-encoded into '%3A'
    if (!/^\d{5,16}:[A-Za-z0-9_-]{20,120}$/.test(tgToken)) {
      channels.push({
        channel: 'telegram',
        label: 'Telegram Bot 直推',
        configured: true,
        ok: false,
        latencyMs: 0,
        error: 'TELEGRAM_BOT_TOKEN 格式不正確（應為 數字:密鑰，不可含空格或引號）',
      });
    } else {
      try {
        const chunks = splitMessageByChars(fullMessage, 3800);
        let lastStatus = 200;
        let tgError: string | undefined;

        for (let i = 0; i < chunks.length; i += 1) {
          const chunkText = chunks.length > 1 ? `(${i + 1}/${chunks.length})\n${chunks[i]}` : chunks[i];
          const resp = await fetch(`https://api.telegram.org/bot${tgToken}/sendMessage`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              chat_id: tgChatId,
              text: chunkText,
              disable_web_page_preview: true,
            }),
            signal: AbortSignal.timeout(15000),
          });
          lastStatus = resp.status;
          const rawBody = await resp.text().catch(() => '');
          let parsed: { ok?: boolean; description?: string; error_code?: number } | null = null;
          try {
            parsed = JSON.parse(rawBody) as { ok?: boolean; description?: string; error_code?: number };
          } catch {
            parsed = null;
          }
          if (!resp.ok || parsed?.ok === false) {
            tgError =
              parsed?.description ||
              rawBody.slice(0, 180) ||
              `Telegram HTTP ${resp.status}`;
            break;
          }
        }

        const latencyMs = Date.now() - started;
        channels.push({
          channel: 'telegram',
          label: chunks.length > 1 ? `Telegram Bot 直推（分 ${chunks.length} 則）` : 'Telegram Bot 直推',
          configured: true,
          ok: !tgError,
          statusCode: lastStatus,
          latencyMs,
          error: tgError,
        });
      } catch (err) {
        channels.push({
          channel: 'telegram',
          label: 'Telegram Bot 直推',
          configured: true,
          ok: false,
          latencyMs: Date.now() - started,
          error: err instanceof Error ? err.message : 'Telegram 連線逾時（請確認 VPS 可連通 api.telegram.org）',
        });
      }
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

  // 2. Webhook Push (auto-adapts payload for Feishu / WeCom / DingTalk / Discord / Bark / ServerChan / PushPlus / n8n)
  if (params.safeWebhookUrl) {
    const started = Date.now();
    const { vendor, label } = detectWebhookVendor(params.safeWebhookUrl);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (params.webhookToken && vendor === 'generic') {
        headers.Authorization = `Bearer ${params.webhookToken}`;
      }

      const chunks =
        vendor === 'wecom'
          ? splitMessageByUtf8Bytes(fullMessage, 1900)
          : vendor === 'discord'
            ? splitMessageByChars(fullMessage, 1900)
            : vendor === 'feishu' || vendor === 'dingtalk'
              ? splitMessageByChars(fullMessage, 3500)
              : [fullMessage];

      let lastStatus = 200;
      let webhookError: string | undefined;

      for (let i = 0; i < chunks.length; i += 1) {
        const part = chunks.length > 1 ? `(${i + 1}/${chunks.length})\n${chunks[i]}` : chunks[i];
        let bodyObj: Record<string, unknown>;
        if (vendor === 'feishu') {
          bodyObj = { msg_type: 'text', content: { text: part } };
        } else if (vendor === 'wecom' || vendor === 'dingtalk') {
          bodyObj = { msgtype: 'text', text: { content: part } };
        } else if (vendor === 'discord') {
          bodyObj = { content: part };
        } else if (vendor === 'bark') {
          bodyObj = { title: params.title, body: part, group: '時猫觀象' };
        } else if (vendor === 'serverchan') {
          bodyObj = { title: params.title, desp: part };
        } else if (vendor === 'pushplus') {
          bodyObj = { title: params.title, content: part, template: 'txt' };
        } else {
          bodyObj = {
            event: params.event,
            title: params.title,
            text: part,
            content: part,
            ...(params.payload || {}),
          };
        }

        const resp = await fetch(params.safeWebhookUrl, {
          method: 'POST',
          headers,
          body: JSON.stringify(bodyObj),
          signal: AbortSignal.timeout(15000),
        });
        lastStatus = resp.status;
        const rawBody = await resp.text().catch(() => '');
        if (!resp.ok) {
          webhookError = `Webhook 回傳 HTTP ${resp.status}${rawBody ? ` · ${rawBody.slice(0, 120)}` : ''}`;
          break;
        }
        const vendorErr = inspectVendorResponseError(vendor, rawBody);
        if (vendorErr) {
          webhookError = vendorErr;
          break;
        }
      }

      const latencyMs = Date.now() - started;
      channels.push({
        channel: 'webhook',
        label: chunks.length > 1 ? `${label}（分 ${chunks.length} 則）` : label,
        configured: true,
        ok: !webhookError,
        statusCode: lastStatus,
        latencyMs,
        error: webhookError,
      });
    } catch (err) {
      channels.push({
        channel: 'webhook',
        label,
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

  const configuredChannels = channels.filter((c) => c.configured);
  const anyConfigured = configuredChannels.length > 0;
  const anySucceeded = configuredChannels.some((c) => c.ok);

  return {
    ok: anySucceeded,
    anyConfigured,
    sentAt: new Date().toISOString(),
    previewText: fullMessage,
    channels,
  };
}

