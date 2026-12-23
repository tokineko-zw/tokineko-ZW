import { resolveLineContact } from './src/lib/lineOfficial';
import 'dotenv/config';
import { digitalCheckout, policyNav, policyPaths, renderPolicy, supportEmail } from './server/policies';
import express, { type Request, type Response, type NextFunction } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import net from 'net';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { Solar } from 'lunar-javascript';
import { computeDualChart } from './src/lib/astroEngine';
import type { Lang } from './src/lib/i18n';
import {
  buildToolPageSeo,
  buildHomeJsonLd,
  renderHomeFaqHtml,
  hreflangCluster,
  singleLangHreflangs,
  rssAlternateLink,
  localizedPath,
  LOCALE_META,
  HOME_KEYWORDS,
  TOOL_PATHS,
  SEO_LANGS,
} from './server/seoPages';
import {
  WIKI_TOPICS,
  getWikiTopicBySlug,
  type WikiTopicEntry,
} from './src/lib/seoWikiTopics';
import type {
  AutoSchedulerConfig,
  AutomationStatus,
  BioAnalyticsData,
  BioLinkItem,
  BioLinkTarget,
  BioPageConfig,
  BookingChartSnapshot,
  BookingContactChannel,
  BookingServiceType,
  BookingStatus,
  CmsArticle,
  ConsultationBooking,
  PalmFocusArea,
  PalmHandSide,
  SiteSettings,
  SocialPostBatchRecord,
  SocialPostToneKey,
  TrendDomainKey,
  TrendReportRecord,
  UnlockCodeItem,
} from './src/lib/cmsTypes';
import {
  generateTrendArticleDraft,
  sanitizeScanInput,
  scanSocialMetaphysicsTrends,
} from './server/trendRadarService';
import {
  buildDailyAstronomicalContext,
  buildSocialPublishMap,
  dispatchPushNotification,
  formatSocialBatchForPush,
  generateDailySeoArticle,
  generateDailySocialPosts,
  isTelegramConfigured,
  sanitizeSocialPostInput,
} from './server/socialPostService';
import {
  analyzePalmImage,
  validatePalmImagePayload,
} from './server/palmReadingService';
import { isQwenConfigured } from './server/qwenClient';
import { registerMemberRoutes } from './server/memberService';
import {
  atomicWriteJson,
  buildSanitizedBackupSnapshot,
  readJsonWithBackup,
} from './server/storeUtils';

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'cms-store.json');
const MEMBER_STORE_PATH = path.resolve(DATA_DIR, 'members-store.json');

// Session signing key stays strictly in server memory / env (never written to files)
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

interface StoredAdminHash {
  salt: string;
  hash: string;
}

interface StoredAutomationConfig {
  keyHash: string | null;
  keyPrefix: string;
  createdAt: string | null;
  lastUsedAt: string | null;
  totalPublished: number;
}

interface StoredSeoAutoConfig {
  indexNowKey: string;
  lastIndexNowAt: string | null;
  lastIndexNowStatus: string;
}

interface CmsStoreData {
  seedVersion?: number;
  adminHash: StoredAdminHash | null;
  settings: SiteSettings;
  articles: CmsArticle[];
  bioPage: BioPageConfig;
  analytics: BioAnalyticsData;
  automation: StoredAutomationConfig;
  unlockCodes: UnlockCodeItem[];
  bookings: ConsultationBooking[];
  trendReports: TrendReportRecord[];
  socialPosts: SocialPostBatchRecord[];
  seoAuto: StoredSeoAutoConfig;
  scheduler: AutoSchedulerConfig;
}

const CURRENT_SEED_VERSION = 4;

function createDefaultSeoAuto(): StoredSeoAutoConfig {
  return {
    indexNowKey: crypto.randomBytes(16).toString('hex'),
    lastIndexNowAt: null,
    lastIndexNowStatus: '',
  };
}

function createDefaultScheduler(): AutoSchedulerConfig {
  return {
    enabled: false,
    runHourUtc8: 8,
    lang: 'zh-TW',
    tone: 'friend_casual',
    generateArticle: true,
    autoPublishArticle: false,
    generateSocialPosts: true,
    autoPushSocial: true,
    lastRunDate: null,
    lastRunAt: null,
    lastRunStatus: '',
  };
}

function createEmptyAutomation(): StoredAutomationConfig {
  return {
    keyHash: null,
    keyPrefix: '',
    createdAt: null,
    lastUsedAt: null,
    totalPublished: 0,
  };
}

function createEmptyAnalytics(): BioAnalyticsData {
  return {
    totalViews: 0,
    totalClicks: 0,
    totalFortuneDraws: 0,
    daily: [],
    sources: {},
    links: {},
    socials: {},
    updatedAt: new Date().toISOString(),
  };
}

const RESERVED_SLUGS = new Set([
  ...policyPaths.map(p => p.slice(1)),
  'api',
  'article',
  'articles',
  'ziwei',
  'palm',
  'compatibility',
  'daily',
  'about',
  'links',
  'assets',
  'src',
  'dist',
  'admin',
  'me',
  'c',
  'wiki',
  'sitemap.xml',
  'robots.txt',
  'favicon.ico',
  'zh-cn',
  'zh-tw',
  'ja',
]);

function sanitizeVanitySlug(input: unknown): string {
  const cleaned = String(input || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '')
    .slice(0, 32);
  if (cleaned.length < 2 || RESERVED_SLUGS.has(cleaned)) return 'tokineko';
  return cleaned;
}

const ALLOWED_SOURCES = new Set([
  'threads',
  'instagram',
  'x',
  'xiaohongshu',
  'line',
  'wechat',
  'google',
  'direct',
  'other',
]);

function classifyTrafficSource(rawSource: unknown, rawReferrer: unknown): string {
  const src = String(rawSource || '').trim().toLowerCase();
  if (src) {
    if (src === 'ig' || src === 'insta') return 'instagram';
    if (src === 'twitter') return 'x';
    if (src === 'xhs' || src === 'red' || src === 'rednote') return 'xiaohongshu';
    if (ALLOWED_SOURCES.has(src)) return src;
  }
  const ref = String(rawReferrer || '').trim().toLowerCase();
  if (!ref) return 'direct';
  if (ref.includes('threads.net') || ref.includes('threads.com')) return 'threads';
  if (ref.includes('instagram.com') || ref.includes('instagr.am')) return 'instagram';
  if (ref.includes('t.co') || ref.includes('twitter.com') || ref.includes('x.com')) return 'x';
  if (ref.includes('xiaohongshu.com') || ref.includes('xhslink.com')) return 'xiaohongshu';
  if (ref.includes('line.me') || ref.includes('liff.line.me')) return 'line';
  if (ref.includes('weixin') || ref.includes('wechat')) return 'wechat';
  if (ref.includes('google.')) return 'google';
  return 'other';
}

const ALLOWED_SOCIAL_KEYS = new Set(['threads', 'instagram', 'x', 'line_copy', 'wechat_copy', 'share_url']);

// Lightweight in-memory rate limiter for /api/track (max 120 events per IP per minute)
const trackRateMap = new Map<string, { count: number; resetAt: number }>();
function checkTrackRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = trackRateMap.get(ip);
  if (!entry || entry.resetAt < now) {
    trackRateMap.set(ip, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (entry.count >= 120) return false;
  entry.count += 1;
  return true;
}

// Rate limiter for n8n automation endpoints (max 30 requests per IP per minute)
const autoRateMap = new Map<string, { count: number; resetAt: number }>();
function checkAutomationRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = autoRateMap.get(ip);
  if (!entry || entry.resetAt < now) {
    autoRateMap.set(ip, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (entry.count >= 30) return false;
  entry.count += 1;
  return true;
}

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

const DEFAULT_SETTINGS: SiteSettings = {
  brandName: '時猫觀象',
  brandSub: '八字 × 紫微斗數合參',
  announcementText: '',
  heroLine1: '',
  heroLine2: '',
  heroLead: '',
  conciergeWelcome:
    '你好，歡迎來到時猫觀象。站內排盤皆可免費使用；若想預約一對一私人看盤、時辰反推，或對命盤中的「華蓋、太極貴人、七殺」等星曜有疑問，歡迎直接加 LINE 或微信留言，看到便會親自回覆。',
  hoursNote: '私人接單採預約制，每日限量細讀 · 平日及週末 10:00–22:00 (UTC+8) 依序回覆',
  disclaimerText:
    '本網站內容屬傳統民俗文化科普與自我探索參考，請理性看待，不構成醫療、心理諮商、法律或投資建議。',
  ...resolveLineContact(),
  wechatHandle: '',
  wechatQrUrl: '/assets/qr-wechat-song.png',
  threadsUrl: '',
  instagramUrl: '',
  xUrl: '',
  xiaohongshuUrl: '',
  douyinUrl: '',
  linktreeUrl: '',
  priceCompatTw: 'NT$ 390',
  priceMasterTw: 'NT$ 890',
  priceCompatCn: '¥ 89',
  priceMasterCn: '¥ 199',
  priceCompatJp: '¥ 1,980',
  priceMasterJp: '¥ 4,280',
  pricePalmTw: 'NT$ 99',
  pricePalmCn: '¥ 19.9',
  pricePalmJp: '¥ 450',
  palmCheckoutUrl: '',
};

const DEFAULT_BIO_PAGE: BioPageConfig = {
  slug: 'tokineko',
  displayName: '時猫觀象 TOKINEKO',
  handle: '@tokineko_ai',
  tagline: '八字 × 紫微斗數合參｜真太陽時校準 · 繁／簡／日三語免費排盤',
  showDailyFortune: true,
  showQrCard: true,
  links: [
    {
      id: 'bio-compat',
      title: '免費測雙人合盤 · 觀二人相處溫度',
      subtitle: '情侶 · 曖昧 · 夫妻 · 事業合夥五行互補與契合度',
      badge: '人氣必測',
      target: 'compatibility',
      featured: true,
      enabled: true,
    },
    {
      id: 'bio-single',
      title: '免費個人命盤排盤 · 八字 × 紫微十二宮',
      subtitle: '內建台灣 / 港澳 / 大陸 / 日本真太陽時與三方四正互動盤',
      badge: '免費',
      target: 'single',
      featured: false,
      enabled: true,
    },
    {
      id: 'bio-master',
      title: '2026–2028 三年流年大師詳批報告',
      subtitle: '事業財富 · 感情關鍵節點 · 可存 PDF 並附 5 次追問',
      badge: '深度詳批',
      target: 'master',
      featured: false,
      enabled: true,
    },
    {
      id: 'bio-articles',
      title: '觀象專欄 · 八字與紫微實戰心法',
      subtitle: '真太陽時原理、流年避坑與合盤攻略長文精選',
      target: 'articles',
      featured: false,
      enabled: true,
    },
    {
      id: 'bio-qr',
      title: '掃碼加 LINE / 微信 · 預約一對一定盤',
      subtitle: '不確定出生時辰反推定盤、私人諮詢與詳批下單協助',
      badge: '專屬顧問',
      target: 'qr',
      featured: false,
      enabled: true,
    },
  ],
};

const SEED_ARTICLES: CmsArticle[] = [
  {
    id: 'art-true-solar-time-cn',
    slug: 'why-true-solar-time-matters-zh-cn',
    lang: 'zh-CN',
    category: '排盘心法',
    title: '为什么排八字与紫微斗数一定要校准「真太阳时」？',
    excerpt: '出生在中国西部、东北或海外的朋友，若直接用北京时间排盘，遇到时辰交界点可能差之毫厘、整张紫微十二宫全盘偏移。',
    content: `很多人第一次排八字或紫微斗数时，习惯直接把出生证明上的钟表时间填进去，却忽略了现代「北京时间」是以东经 120° 划定的行政标准时，并非太阳真正在出生地头顶运行的位置。\n\n## 一、经度差如何改变你的时柱与命宫？\n地球每相差 15 度经度，地方太阳时就相差整整 1 小时（每 1 度约 4 分钟）。例如出生在上海（121.47°E）大约只快 6 分钟，但若出生在成都（104.06°E），真太阳时比北京时间慢了整整 64 分钟；出生在乌鲁木齐甚至相差近 2 小时。\n\n如果刚好出生在奇数整点前后（如 13:05 或 23:10），这 1 小时的落差会直接让你的「八字时柱」与「紫微斗数十二宫」整体移动一格。\n\n## 二、天文均时差与 1986–1991 历史夏令时\n除了经度之外，由于地球公转轨道是椭圆形且地轴倾斜，一年四季太阳经过正午的时间还会有正负 14 分钟的波动（均时差）。此外，1986 至 1991 年中国大陆夏季曾实行夏令时，期间出生还需先扣减 1 小时。时猫观象已全部自动纳入换算。\n\n## 三、不确定准确出生时辰怎么办？\n在首页勾选「不确定出生时辰（三柱排盘）」，即可先以年、月、日三柱锚定先天五行底色与大运主轴，避免随意填选造成误判。`,
    seoTitle: '为什么八字与紫微斗数必须校准真太阳时？完整原理解析｜时猫观象',
    seoDescription: '深入解析经度差、天文均时差与历史夏令时如何影响八字时柱与紫微斗数十二宫，教你正确使用真太阳时在线排盘。',
    keywords: ['真太阳时', '八字排盘', '紫微斗数', '夏令时校准'],
    status: 'published',
    createdAt: '2026-12-01T08:00:00.000Z',
    updatedAt: '2026-12-08T10:00:00.000Z',
  },
  {
    id: 'art-compatibility-guide-cn',
    slug: 'bazi-ziwei-compatibility-guide-zh-cn',
    lang: 'zh-CN',
    category: '双人合盘',
    title: '双人合盘怎么看才准？八字五行互补 × 紫微夫妻宫全景攻略',
    excerpt: '感情里最怕的从来不是性格不同，而是节奏错频。本文教你从五行互补、日主互动与紫微宫位节律，客观看懂两人的相处模式。',
    content: `很多人会问：「合盘分数高就一定不会吵架吗？或者生肖相冲是不是就没戏了？」其实恰恰相反——专业命理合盘从来不凭单一属相或一颗星曜就轻率下结论，而是看两人全局的五行补缺与相处节奏。\n\n## 一、八字合盘看底层磁场与五行互补\n当一方原局偏燥缺水，而另一方水木清润，两人相处时自然会生出一种「待在对方身边很安心」的体感。若日干构成天干五合或日支六合，更说明彼此在生活习惯与底层需求上容易同频。\n\n## 二、紫微斗数看沟通风格与情感期待\n八字看大势与耐力，紫微则把日常互动的细节照得清清楚楚。例如夫妻宫或命宫见天机、太阴的人重情绪细腻度；见武曲、七杀的人更习惯用行动表达爱意。读懂彼此的星曜语言，能化解大半无谓的猜疑。\n\n## 三、理性看待双人合盘\n合盘的价值不是给感情判分，而是提前看见彼此的情绪开关与磨合重点，让关系走得更从容温和。`,
    seoTitle: '双人合盘怎么看？八字五行互补与紫微夫妻宫实战攻略｜时猫观象',
    seoDescription: '情侣、暧昧与伴侣必看！结合子平八字五行互补与紫微斗数夫妻宫互动，客观看懂两人契合度与相处节奏。',
    keywords: ['双人合盘', '八字合婚', '紫微夫妻宫', '情侣契合度'],
    status: 'published',
    createdAt: '2026-12-03T09:30:00.000Z',
    updatedAt: '2026-12-08T10:20:00.000Z',
  },
  {
    id: 'art-huagai-taiji-cn',
    slug: 'huagai-and-taiji-guiren-zh-cn',
    lang: 'zh-CN',
    category: '星曜科普',
    title: '命盘里出现「华盖」与「太极贵人」，真的代表孤独吗？',
    excerpt: '很多人排完八字看见神煞栏写着「华盖」或「太极贵人」就先紧张。其实这两组符号真正指向的，是审美敏锐度、独处充电与洞察天赋。',
    content: `不少朋友第一次排出自己的八字四柱时，看到神煞里写着「华盖」或「太极贵人」，容易被陈旧口诀吓一跳。其实放回现代生活语境里看，这两个星曜符号反而很有魅力。\n\n## 一、华盖：不是孤僻，而是「精神世界比较宽」\n「华盖」本意是古代仪仗上的丝绸伞盖，自带静气与格调。命带华盖的人，在人群里懂得顾及礼貌，但内心很需要独处来把电充满，对音乐、设计、文字、美学或哲学天生有感应。\n\n## 二、太极贵人：对万物规律的好奇与定力\n如果说华盖偏向「审美与安静」，那么「太极贵人」就偏向「洞察与悟性」。带着太极贵人的人，往往不满足于表面热闹，总想看懂事物背后的因果脉络，遇到起伏时也更容易在沉淀中生出定力。\n\n## 三、温柔提醒\n传统神煞只是性格底色的一笔注脚，从来不是命运标签。本文为传统文化与自我探索参考，请理性看待。`,
    seoTitle: '八字「华盖」与「太极贵人」是什么意思？温和白话解读｜时猫观象',
    seoDescription: '命盘出现华盖与太极贵人代表孤独吗？从传统文化与现代性格原型切入，白话解析这两大星曜的审美天赋与独处需求。',
    keywords: ['华盖', '太极贵人', '八字神煞', '命盘科普'],
    status: 'published',
    createdAt: '2026-12-06T03:00:00.000Z',
    updatedAt: '2026-12-08T10:40:00.000Z',
  },
  {
    id: 'art-qisha-guide-cn',
    slug: 'understanding-qisha-zh-cn',
    lang: 'zh-CN',
    category: '星曜科普',
    title: '盘里见「七杀」不用慌：看懂内在张力与破局节奏',
    excerpt: '一听到「七杀」两个字，许多人直觉联想到压力与波折。换个现代视角来看，七杀其实是一股极强的行动力、边界感与扛事底气。',
    content: `无论在子平八字的十神里，还是紫微斗数的十四主星里，「七杀」大概是最容易被名字误会的符号之一。\n\n## 一、七杀的本质：不服输的推进力与清晰边界\n正官像温和的秩序与规范，七杀则像开疆拓土的将星——不爱拖泥带水，遇到问题第一反应是「怎么破局」。盘里七杀鲜明的人往往反应快、能扛事、界线分明，只是习惯在心里悄悄给自己加压。\n\n## 二、如何把七杀走成自己的顺风局？\n八字常讲「食神制杀」或「印星化杀」，白话来说就是用「持续输出」或「沉淀学习」来引导这股锋芒。把大目标拆解成一件件可攻克的小节点，再刻意留出放松的余白，七杀往往是成就独立与专业的最好推手。\n\n注：以上为传统命理符号之文化科普与性格参考，请理性阅读。`,
    seoTitle: '八字与紫微「七杀」是什么意思？别被名字吓到｜时猫观象',
    seoDescription: '白话解析八字十神与紫微主星「七杀」的真实含义：内在推进力、边界感，以及如何把压力转化为破局动能。',
    keywords: ['七杀', '八字十神', '紫微斗数七杀', '食神制杀'],
    status: 'published',
    createdAt: '2026-12-06T06:00:00.000Z',
    updatedAt: '2026-12-08T11:00:00.000Z',
  },
  {
    id: 'art-true-solar-time',
    slug: 'why-true-solar-time-matters-bazi-ziwei',
    lang: 'zh-TW',
    category: '排盤心法',
    title: '為什麼算八字與紫微斗數一定要校準「真太陽時」？',
    excerpt: '出生在台灣、香港、日本或中國西部的朋友，若直接用標準時區排盤，遇到時辰交界點可能差之毫釐、整張紫微十二宮全變。',
    content: `許多人第一次排八字或紫微斗數時，習慣直接把出生證明上的鐘錶時間填進去，卻忽略了現代「標準時區」是為了行政統一而劃定的平均時間，並非太陽真正在出生地頭頂運行的位置。\n\n## 一、經度差如何改變你的時柱與命宮？\n地球每相差 15 度經度，太陽時就相差整整 1 小時（每 1 度約 4 分鐘）。例如東八區以東經 120° 為基準，出生在台北（121.56°E）會快約 6 分鐘，但若出生在成都（104.06°E），真太陽時竟然會比北京時間慢上 64 分鐘！\n\n如果剛好出生在奇數整點前後（如 13:05 或 23:10），這 1 小時的落差會直接讓你的「八字時柱」與「紫微斗數十二宮」整個偏移一格。\n\n## 二、天文均時差（Equation of Time）的影響\n除了經度之外，由於地球公轉軌道是橢圓形且地軸傾斜，一年四季太陽實際經過正午的時間還會有正負 14 分鐘的波動。時猫觀象在排盤時已同步納入「經度差 + 天文均時差」雙重計算。\n\n## 三、不知道準確分鐘怎麼辦？\n建議先向家人確認出生醫院的大致區間，並在首頁選擇對應的「國家 / 地區」與「詳細縣市」進行校準；若確實落在時辰交界處，也可以聯繫專屬顧問透過過往人生大事進行「反推定盤」。`,
    seoTitle: '為什麼八字與紫微斗數必須校準真太陽時？完整原理解析｜時猫觀象',
    seoDescription: '深入解析經度差與天文均時差如何影響八字時柱與紫微斗數十二宮，教你正確使用台灣、港澳、大陸與日本真太陽時排盤。',
    keywords: ['真太陽時', '八字排盤', '紫微斗數', '時辰交界'],
    status: 'published',
    createdAt: '2026-12-01T08:00:00.000Z',
    updatedAt: '2026-12-06T10:00:00.000Z',
  },
  {
    id: 'art-compatibility-guide',
    slug: 'bazi-ziwei-compatibility-guide-2026',
    lang: 'zh-TW',
    category: '雙人合盤',
    title: '雙人合盤怎麼看才準？八字五行互補 × 紫微夫妻宮三方四正全攻略',
    excerpt: '感情裡最怕不是性格不同，而是節奏錯頻。本文教你從日主五合、地支六合與紫微夫妻宮四化，看透兩人的真實相處模式。',
    content: `很多人問：「合盤分數高就一定不會吵架嗎？」答案其實恰恰相反——真正長久的親密關係，看的從來不是毫無摩擦，而是兩人有沒有「互相托底」的五行結構。\n\n## 一、八字合盤看底層磁場與五行互補\n當甲方原局偏燥缺水，而乙方命盤水木清潤，兩人相處時自然會有一種「待在對方身邊特別安心」的體感。若日主構成天干五合（如甲己合、乙庚合）或日支六合，更代表彼此在價值觀與生活習慣上極易同頻。\n\n## 二、紫微斗數看溝通節奏與情感期待\n八字看大方向，紫微則把日常相處的細節照得清清楚楚。例如命宮或夫妻宮見天機、太陰的人重視情緒細膩度；見武曲、七殺的人表達愛意偏重實際行動。看懂雙方的星曜語言，就能避開八成無謂的猜疑。\n\n## 三、2026 丙午年感情合盤提醒\n丙午年火氣偏旺，雙方都容易因為一句氣話放大情緒。點擊本站「雙人合盤」功能，即可免費查看兩人的四柱對照與五行互補條，提早讀懂彼此的情緒開關。`,
    seoTitle: '雙人合盤怎麼看？八字五行互補與紫微夫妻宮實戰攻略｜時猫觀象',
    seoDescription: '情侶、曖昧與夫妻必看！結合子平八字日主五合與紫微斗數夫妻宮三方四正，讀懂兩人契合度與 2026 年感情節奏。',
    keywords: ['雙人合盤', '八字合婚', '紫微夫妻宮', '感情契合度'],
    status: 'published',
    createdAt: '2026-12-03T09:30:00.000Z',
    updatedAt: '2026-12-06T11:20:00.000Z',
  },
  {
    id: 'art-2026-bingwu-jp',
    slug: '2026-bingwu-shichu-suimei-ziwei-jp',
    lang: 'ja-JP',
    category: '年運コラム',
    title: '2026年（丙午）の運勢を四柱推命と紫微斗数で読み解く｜変化を味方にする3つの視点',
    excerpt: '火の気が高まる丙午年は、停滞していた流れが一気に動き出す転換期。自分の日干と五行バランスから2026年の歩き方を整理しましょう。',
    content: `2026年は十干十二支で「丙午（ひのえうま）」にあたります。太陽を象徴する丙と、真夏の盛んな火を表す午が重なるため、社会全体としてもスピード感と自己表現が強調される一年になります。\n\n## 1. 自分の五行バランスを知ることが最優先\n火のエネルギーが強い年は、命式に「木」や「水」が多い人にとっては才能が一気に花開くチャンス期になります。一方で、もともと火や土が強い方は、抱え込みすぎや焦りに注意し、意識的に休息の余白を作ることが開運の鍵です。\n\n## 2. 紫微斗数の流年四化で「動くべき領域」を見極める\n四柱推命で全体の追い風を確認したら、紫微斗数の十二宮で「仕事（官禄宮）」「財運（財帛宮）」「恋愛（夫妻宮）」のどこに流年四化が巡るかを重ねて見てみましょう。\n\n## 3. 毎日の小さなリズムを整える\n時猫観象のトップページでは、今日の干支と連動した「毎日のおみくじ（観象霊籤）」を無料で引けます。日々の小さな気づきを積み重ねながら、2026年を心地よく歩んでいきましょう。`,
    seoTitle: '2026年（丙午）の運勢｜四柱推命 × 紫微斗数で読む開運ガイド｜時猫観象',
    seoDescription: '2026年丙午年の流れを四柱推命の五行バランスと紫微斗数の流年四化で徹底解説。無料の精密命盤と毎日おみくじも公開中。',
    keywords: ['2026年 運勢', '四柱推命', '紫微斗数', '丙午', '相性診断'],
    status: 'published',
    createdAt: '2026-12-05T04:00:00.000Z',
    updatedAt: '2026-12-06T12:00:00.000Z',
  },
  {
    id: 'art-huagai-taiji',
    slug: 'huagai-and-taiji-guiren-explained',
    lang: 'zh-TW',
    category: '星曜科普',
    title: '命盤裡出現「華蓋」與「太極貴人」，真的代表孤獨嗎？',
    excerpt: '很多人一排完八字，看見神煞欄寫著「華蓋」或「太極貴人」就先緊張。其實這兩組符號在古籍裡真正指向的，是審美敏銳度、精神潔癖與獨處充電的天賦。',
    content: `不少朋友第一次排出自己的八字四柱時，看到神煞裡寫著「華蓋」或「太極貴人」，上網一搜常被老派口訣嚇一跳，以為這輩子注定清冷孤獨。其實把古文放回現代生活的語境裡看，這兩個星曜符號反而非常迷人。\n\n## 一、華蓋：不是孤僻，而是「精神世界比較寬」\n「華蓋」本意是古代帝王車駕上的絲綢傘蓋，自帶一層靜氣與格調。命帶華蓋的人，往往在人群裡很會顧及禮貌，但內心有一塊只留給自己的清靜地——你很需要獨處來把電充滿，對音樂、設計、文字、美學或哲學特別有感應。\n\n所謂的「孤」，多半是因為你不喜歡無效社交，寧願一個人喝茶看書，也不想勉強自己迎合聊不來的場合。只要把這份敏銳放進創作、策劃、研究或專業深耕裡，華蓋反而是極佳的靈感天線。\n\n## 二、太極貴人：對萬物背後規律的好奇心\n如果說華蓋偏向「審美與安靜」，那「太極貴人」就偏向「洞察與悟性」。帶著太極貴人的人，通常不滿足於只看表面熱鬧，總想追問一句「為什麼會這樣」。\n\n這也是為什麼許多對心理學、歷史、人文、古籍文化甚至身心探索感興趣的朋友，盤裡常會同時見到太極貴人與華蓋。它代表你遇到起伏時，比別人更容易從反思中長出定力，慢慢把焦慮消化成智慧。\n\n## 三、給帶華蓋／太極貴人的溫柔提醒\n傳統神煞只是性格底色的其中一筆註腳，從來不是貼在身上的標籤。下次在盤裡看見它們，不妨輕輕告訴自己：你不是不合群，只是天生適合慢熱、深交，以及把注意力留給真正熱愛的事物。\n\n本文為傳統民俗文化與自我覺察角度的閱讀筆記，請理性看待，不構成任何人生決定之唯一依據。`,
    seoTitle: '八字「華蓋」與「太極貴人」是什麼意思？溫和白話解讀｜時猫觀象',
    seoDescription: '命盤出現華蓋與太極貴人代表孤獨嗎？從傳統文化與現代性格原型切入，白話解析這兩大星曜的審美天賦、獨處需求與相處心法。',
    keywords: ['華蓋', '太極貴人', '八字神煞', '命盤科普', '自我探索'],
    status: 'published',
    createdAt: '2026-12-06T03:00:00.000Z',
    updatedAt: '2026-12-07T04:00:00.000Z',
  },
  {
    id: 'art-qisha-guide',
    slug: 'understanding-qisha-in-bazi-and-ziwei',
    lang: 'zh-TW',
    category: '星曜科普',
    title: '盤裡見「七殺」不用慌：看懂內在張力與破局節奏',
    excerpt: '一聽到「七殺」兩個字，許多人直覺聯想到壓力與波折。換個現代視角來看，七殺其實是一股極強的行動力、邊界感與扛事的底氣。',
    content: `無論在子平八字的十神裡，還是紫微斗數的十四主星裡，「七殺」大概是最容易被名字誤會的符號之一。因為字面帶著鋒芒，許多新手一看到自己命宮或月柱有七殺，就忍不住擔心是不是一路坎坷。\n\n## 一、七殺的本質：不服輸的推進力與清脆的邊界\n在古籍裡，正官像溫和的制度與規範，而七殺則像開疆闢土的將星——它不愛拖泥帶水，遇到問題第一反應是「怎麼解決」，而不是停在原地抱怨。\n\n盤裡七殺能量鮮明的人，往往有以下幾個可愛的特質：\n1. 反應快、能扛事，越是緊要關頭反而越冷靜。\n2. 內心其實很重義氣，但界線分明，不喜歡被情緒勒索。\n3. 對自己的要求常常比別人給的還高，容易在心裡悄悄給自己加壓。\n\n## 二、為什麼帶七殺的人有時會覺得累？\n七殺是一把鋒利的刀，如果沒有適當的節奏去引導（八字裡常講「食神制殺」或「印星化殺」，白話來說就是「用創作輸出」或「用沉澱學習」來平衡），就容易變成對自己太嚴苛——事情還沒做完就先焦慮，或者太快想看到結果。\n\n## 三、如何把七殺走成自己的順風局？\n如果你在排盤裡看見七殺，完全不必害怕。試著給自己安排具體、有挑戰感但可拆解的小目標，把那股急切的能量轉成「一次攻克一件事」的爽感；同時刻意為生活留一點慢下來的時間，讓緊繃的神經能鬆口氣。懂得收放之後，七殺往往是成就獨立與專業的最好推手。\n\n註：以上為傳統命理符號之文化科普與性格參考，請以輕鬆、理性的心態閱讀。`,
    seoTitle: '八字與紫微「七殺」是什麼意思？別被名字嚇到｜時猫觀象',
    seoDescription: '白話解析八字十神與紫微主星「七殺」的真實含義：內在推進力、邊界感，以及如何透過輸出與沉澱把壓力轉成破局動能。',
    keywords: ['七殺', '八字十神', '紫微斗數七殺', '食神制殺', '東方文化科普'],
    status: 'published',
    createdAt: '2026-12-06T06:00:00.000Z',
    updatedAt: '2026-12-07T04:30:00.000Z',
  },
  {
    id: 'art-bazi-beginner-day-master-tw',
    slug: 'bazi-beginner-guide-day-master-five-elements-zh-tw',
    lang: 'zh-TW',
    category: '新手入門',
    title: '八字排盤完全零基礎指南：3 分鐘看懂「日主」與「五行」，原來算命不是在看吉凶',
    excerpt: '完全看不懂八字排盤？這篇新手零基礎指南用白話帶你看懂「日主」與「五行」，附十天干性格速查表與真太陽時校準說明，免註冊即可免費排盤。',
    content: `每次跟朋友聊到算命，很多人第一反應都是打開排盤網站，輸入生日後看見滿滿的「甲乙丙丁、傷官七殺、十二長生」，看三秒就默默關掉視窗——**「這些字我都認識，但連在一起完全看不懂啊！」**

其實，八字從來不是用來背誦古書名詞、也不是非黑即白的「好命／壞命」判決書。如果把人生比喻成一場季節旅行，**八字就是你出生那一刻的天氣預報與體質說明書**。只要先抓對三個觀念，外行新手也能在 3 分鐘內看懂自己的盤。

---

## 一、八字到底是什麼？四根柱子代表你人生的四個切面

所謂「八字」（又稱四柱推命），就是把你出生的 **年、月、日、時** 換算成中國傳統的干支曆法，每一柱各由「一個天干＋一個地支」組成，4 柱 × 2 個字 ＝ 總共 8 個字。

| 四柱位置 | 對應生活領域 | 新手可以這樣理解 |
| :--- | :--- | :--- |
| **年柱** | 祖輩背景、早年環境、第一印象 | 你出廠時的「時代氛圍」與別人第一眼看見你的樣子 |
| **月柱** | 父母、性格主軸、事業環境、季節冷暖 | 決定你這張命盤是生在「盛夏」還是「寒冬」的關鍵 |
| **日柱（最重要）** | **「日干」代表你自己**；「日支」代表親密關係 | 整張命盤的真正主角！看自己先看「日柱天干」 |
| **時柱** | 晚年、子女、內心深處的真實渴望 | 你私底下不輕易給人看的一面，也是最需要精準校對的一柱 |

> **新手小技巧**：排完盤先別管旁邊一整排小字，請直接鎖定 **「日柱」最上面的那個字（稱為「日主」或「元神」）**，它就是整張盤裡的「你」。

---

## 二、十天干「日主」五行性格速查表：你是哪一種自然能量？

日主只有十種可能，分別對應 **木、火、土、金、水** 五行的陰與陽。你可以先去 [時猫觀象免費八字排盤](/zh-TW) 輸入生辰（不需註冊），對照下面這張表看看自己的核心底色：

| 日主天干 | 所屬五行 | 自然意象 | 性格亮點（順風時） | 容易內耗的雷區（逆風時） |
| :--- | :--- | :--- | :--- | :--- |
| **甲木** | 陽木 | 參天大樹 | 正直有擔當、抗壓力強、不輕易低頭 | 過於固執、什麼都想自己扛 |
| **乙木** | 陰木 | 藤蔓花草 | 彈性極佳、善於察言觀色、人緣好 | 容易隨波逐流、心事藏太深 |
| **丙火** | 陽火 | 太陽之光 | 熱情大方、感染力強、不記仇 | 急躁、三分鐘熱度、太在乎面子 |
| **丁火** | 陰火 | 燭光星火 | 細膩專注、洞察力強、外冷內熱 | 思慮過度、容易自我懷疑 |
| **戊土** | 陽土 | 高山大地 | 穩重可靠、包容力大、值得託付 | 反應偏慢、不喜歡臨時被改變計畫 |
| **己土** | 陰土 | 田園濕土 | 務實細心、善於整合資源、耐力足 | 容易猶豫不決、太在意他人看法 |
| **庚金** | 陽金 | 刀劍礦石 | 果斷講義氣、執行力快、愛恨分明 | 說話太直容易傷人、對自己太嚴苛 |
| **辛金** | 陰金 | 珠玉首飾 | 審美極佳、精緻敏感、注重質感 | 玻璃心、完美主義導致遲遲不敢出手 |
| **壬水** | 陽水 | 江河大海 | 聰明機智、格局大、適應力超強 | 想法太多容易發散、缺乏耐心收尾 |
| **癸水** | 陰水 | 雨露泉水 | 溫柔共情、想像力豐富、擅長幕後策畫 | 情緒起伏大、容易過度悲觀 |

---

## 三、「五行缺什麼」就一定要補嗎？新手最常誤會的迷思

很多新手看到命盤寫「缺水」或「缺火」，就急著想買水晶、改名字。但其實 **「五行齊全」不等於好命，「五行缺一」也不代表會倒楣**！

八字真正看重的是 **「寒暖燥濕與平衡」**：
- 舉例來說，如果你是生在夏天的「丙火」人，命盤已經火旺到像正午沙漠，這時候 **最需要的是「水」來降溫潤局**；如果又補木（木生火），反而會覺得整個人更焦躁。
- 相反地，若你生在寒冬，哪怕命盤缺水，也往往反而是件好事，因為你需要的是 **火與木的溫暖**。

---

## 四、為什麼很多免費網站算不準？關鍵在「真太陽時」與「紫微合參」

新手排盤最容易踩到兩個坑：**沒校準真太陽時**，以及 **只看單一系統就下定論**。

| 比較項目 | 一般免費排盤網站 | 時猫觀象（TOKINEKO）雙盤 |
| :--- | :--- | :--- |
| **時間基準** | 直接用手機時鐘（東經 120° 標準時間） | 依出生縣市經緯度＋均時差，自動換算 **真太陽時** |
| **系統維度** | 單一八字（或單一紫微），術語密密麻麻 | **子平八字 × 紫微斗數十二宮** 雙盤互相印證 |
| **新手友善度** | 充斥凶煞嚇人詞彙，外行看不懂 | 將術語轉譯為溫和的白話日常建議，零廣告不製造焦慮 |
| **開盤門檻** | 常需先註冊或看長串彈窗 | 免註冊直接展開個人命盤，亦提供示例命盤先體驗 |

如果你出生在台北、台中、高雄，或中國大陸西部、日本各地，只要出生時間剛好卡在兩個時辰交界（例如奇數點的 00 分上下），沒校準真太陽時就可能讓 **「時柱」與「紫微命宮」整個錯位**。

---

## 常見問題 FAQ

**Q1：八字和紫微斗數有什麼差別？新手該先看哪一個？**  
八字擅長看「人生大季節的冷暖與十年大運趨勢」，紫微斗數（可在 [紫微十二宮專頁](/zh-TW/ziwei) 單獨排盤）則像高畫質顯微鏡，能細看個性動機、伴侶相處與職場宮位細節。兩者合參最能互相印證。

**Q2：看一次命盤就決定一輩子了嗎？**  
不是。原局只是出廠設定，隨著大運（每十年）與流年（每年）轉換，原本缺少或過旺的能量都會流動。看盤是為了知道「何時順風衝刺、何時留白休息」。

👉 **現在就試試看**：前往 [時猫觀象 TOKINEKO](/zh-TW) 輸入生日與出生縣市，3 秒展開你的第一張真太陽時雙盤。`,
    seoTitle: '八字怎麼看？新手 3 分鐘看懂「日主」與「五行缺什麼」｜時猫觀象',
    seoDescription: '完全看不懂八字排盤？這篇新手零基礎指南用白話帶你看懂「日主」與「五行」，附十天干性格速查表與真太陽時校準說明，免註冊即可免費排盤。',
    keywords: ['八字怎麼看', '免費八字排盤', '日主五行', '五行缺什麼怎麼看', '真太陽時排盤'],
    status: 'published',
    createdAt: '2026-12-17T08:00:00.000Z',
    updatedAt: '2026-12-17T08:00:00.000Z',
  },
  {
    id: 'art-palm-reading-beginner-myths-tw',
    slug: 'palm-reading-beginner-myths-five-elements-zh-tw',
    lang: 'zh-TW',
    category: '手相入門',
    title: '新手看手相不求人：看懂生命線、智慧線、感情線的 5 個常見誤區（附左右手對照表）',
    excerpt: '生命線短就是壽命短？看手相該看左手還是右手？這篇手相入門長文用白話拆解三大主線常見誤區與五行手型性格，並介紹手相與八字的合參邏輯。',
    content: `跟朋友喝下午茶時，「伸出手來看看手相」永遠是最快破冰的話題。但上網一查，常常被各種嚇人的說法搞得心慌慌——「生命線這麼短是不是不健康？」「感情線分叉是不是一定會分手？」

在東亞傳統相法裡，手相從來不是刻在石頭上的死刑判決。**掌紋會隨著你的作息、壓力與心境微調，它更像是身體與潛意識寫給你的「即時狀態報告」**。這篇帶你一次打破 5 個新手最常誤信的迷思。

---

## 一、該看左手還是右手？一張表秒懂「先天 vs. 後天」

很多人會聽到「男左女右」，但現代手相學（包含專業手相初診）其實更常用 **「慣用手 vs. 非慣用手」** 來區分：

| 手別 | 代表意義 | 觀察重點 |
| :--- | :--- | :--- |
| **非慣用手（多數人為左手）** | **先天潛質與出廠設定** | 你天生帶來的性格底色、早期家庭影響、內心最原始的需求 |
| **慣用手（多數人為右手）** | **後天歷練與當前狀態** | 你經過社會打磨、自我選擇與努力後，**現在正在走的真實狀態** |

> **實用判斷法**：如果非慣用手紋路很亂、慣用手卻變得清澈有力，代表你透過後天努力把原本混沌的人生梳理得越來越好；反之若慣用手出現雜紋，往往是在提醒你最近壓力太大、該休息了。

---

## 二、三大主線「新手誤區 vs. 正確解讀」對照表

別再被網路標題黨嚇到了！下面這張表幫你快速校正生命線、智慧線與感情線的真正含義：

| 掌紋主線 | 新手最常見誤區 | 正確的現代相法解讀 |
| :--- | :--- | :--- |
| **生命線**（繞大拇指根部） | 「生命線短＝壽命短」 | **完全錯誤！** 生命線看的是 **體力儲備、恢復力與生活活力**。線條深長代表耐力足、愛運動或底氣穩；偏短或偏淺只是提醒你體力條較短，適合「少量多次」的作息，不適合長期熬夜硬撐。 |
| **智慧線**（橫貫掌心中央） | 「越長越聰明，越短越笨」 | 它看的是 **思考模式與決策風格**。偏直偏短代表務實、反應快、重視結果；向下彎向月丘則代表想像力與共情力豐富，很適合創意、寫作或諮詢類工作。 |
| **感情線**（小指下方橫紋） | 「有分叉＝一定會劈腿或離婚」 | 它看的是 **情感表達方式與付出習慣**。末端小分叉（尤其往上彎向食指中指之間）常代表懂得體貼與包容；紋路清淺者重精神共鳴，深濃者用情專一且投入度高。 |
| **紋路數量多寡** | 「手紋越乾淨越沒煩惱，越多越勞碌」 | 細紋多代表 **心思敏銳、觀察力強、腦袋轉得快**，並不是不好，只是這類人更容易把小事放在心上，需要學會替情緒留白。 |
| **斷掌** | 「斷掌剋親或大起大落」 | 斷掌是智慧線與感情線合而為一，代表 **目標感極強、專注度高、不容易被左右**。只要學會不過度鑽牛角尖，執行力往往勝過常人。 |

---

## 三、進階一眼看懂：你的手屬於「五行掌型」哪一類？

除了掌紋線條，在 [時猫觀象手相初診](/zh-TW/palm) 中，還會結合手掌的 **寬窄比例、手指長短與掌丘氣色**，歸納出五種五行掌型：

| 五行掌型 | 外觀特徵 | 天賦特質與適合節奏 |
| :--- | :--- | :--- |
| **木形手** | 掌形修長、手指骨節較明顯、指尖偏圓 | 重視精神理念與學習成長，適合策畫、教育、寫作或獨立創作 |
| **火形手** | 掌心偏窄長、手指比掌長、掌丘有彈性 | 直覺敏銳、點子多、行動有熱情，適合表達、舞台、設計與社群 |
| **土形手** | 掌厚方正、指頭偏短實、握起來踏實 | 穩重務實、執行力與抗壓性強，適合管理、工程、財務與長期經營 |
| **金形手** | 掌方指直、線條俐落、邊界感清晰 | 邏輯力與秩序感佳、重視效率與品質，適合法律、數據、分析與顧問 |
| **水形手** | 掌肉柔潤偏圓、手指靈活、掌紋較細膩 | 共情力與溝通彈性極強，適合人際協調、身心療癒、品牌或服務業 |

---

## 四、為什麼「手相＋八字」一起看更準？

有時候出生時辰真的記不清楚，或者你想看看自己這幾年「實際心境有沒有改變」，**手相就是極佳的動態補充**：
- **八字與紫微** 幫你看的是 **先天結構與大運時間軸**；
- **手相與氣色** 反映的則是你 **當下的精力分配與心理負荷**。

如果你對掌紋有好奇，可以先體驗 [時猫觀象手相初診](/zh-TW/palm)，再搭配免費的 [八字與紫微雙盤](/zh-TW)，會對自己有一種「原來內外完全對得起來」的踏實感。`,
    seoTitle: '新手看手相不求人：生命線、智慧線、感情線 5 大常見誤區（附對照表）｜時猫觀象',
    seoDescription: '生命線短就是壽命短？看手相該看左手還是右手？這篇手相入門長文用白話拆解三大主線常見誤區與五行手型性格，並介紹手相與八字的合參邏輯。',
    keywords: ['手相怎麼看', '生命線短', '手相看左手還是右手', '免費看手相', '掌紋五行'],
    status: 'published',
    createdAt: '2026-12-17T08:10:00.000Z',
    updatedAt: '2026-12-17T08:10:00.000Z',
  },
  {
    id: 'art-unknown-birth-time-twelve-hours-tw',
    slug: 'unknown-birth-time-twelve-hours-guide-zh-tw',
    lang: 'zh-TW',
    category: '排盤心法',
    title: '不知道出生時辰還能算八字和紫微嗎？十二時辰對照表＋新手起盤常見 6 大疑問一次解答',
    excerpt: '只知道大概是早上還是晚上出生，還能排八字與紫微斗數嗎？這篇整理完整十二時辰對照表、早晚子時迷思與無時辰時的替代功能建議，新手必收藏。',
    content: `想體驗排盤時，最常卡關的一題就是：**「問了爸媽半天，只記得是吃飽飯後還是天亮前，確切幾點幾分完全不記得，這樣還能算嗎？」**

答案是：**可以！只是能看的重點不同，而且有些小細節要先弄清楚，才不會拿錯劇本。** 這篇文章幫你整理好最實用的「十二時辰速查表」，以及新手最常問的 6 個問題。

---

## 一、十二時辰現代時間對照表（附真太陽時提醒）

中國傳統把一天分為十二個時辰，每個時辰等於現代的 **2 個小時**。排盤前可先用下表抓出對應區間：

| 傳統時辰 | 現代鐘錶時段（約略） | 常見生活記憶參照 | 特別注意提醒 |
| :--- | :--- | :--- | :--- |
| **子時** | \`23:00 – 01:00\` | 深夜、準備入睡時 | 分「晚子時 (23-24點)」與「早子時 (0-1點)」，跨日最易混淆 |
| **丑時** | \`01:00 – 03:00\` | 凌晨萬籟俱寂 | — |
| **寅時** | \`03:00 – 05:00\` | 天色將亮未亮之際 | — |
| **卯時** | \`05:00 – 07:00\` | 日出前後、晨光初現 | — |
| **辰時** | \`07:00 – 09:00\` | 上學上班、吃早餐時段 | — |
| **巳時** | \`09:00 – 11:00\` | 上午工作與陽光漸強時 | — |
| **午時** | \`11:00 – 13:00\` | 正午太陽最高、午餐時分 | 台灣或大陸東部與西部在此時辰經度差很有感 |
| **未時** | \`13:00 – 15:00\` | 午後微熱、午休剛醒 | — |
| **申時** | \`15:00 – 17:00\` | 下午茶、放學前後 | — |
| **酉時** | \`17:00 – 19:00\` | 黃昏日落、晚餐時間 | — |
| **戌時** | \`19:00 – 21:00\` | 入夜亮燈、飯後散步 | — |
| **亥時** | \`21:00 – 23:00\` | 夜晚安靜、準備休息 | 接近 23:00 務必確認出生地經度，以免跨入子時 |

---

## 二、沒有準確出生時間，哪些功能可以直接用？哪些建議先別硬猜？

與其盲猜一個時辰導致整個紫微命宮跑偏，不如依照你手邊掌握的資訊精準率來選擇工具：

| 你目前的生辰掌握度 | 推薦使用的分析工具 | 能看準什麼？ | 需要注意什麼？ |
| :--- | :--- | :--- | :--- |
| **完全不知道幾點幾分** | 1. **八字前三柱**（年／月／日） · 2. [手相初診](/zh-TW/palm) · 3. [每日觀象靈籤](/zh-TW/daily) | 日主性格、五行大氣候、情感相處底色與當日運勢節奏 | 紫微十二宮高度依賴時辰，無時辰時建議先不硬套紫微主星 |
| **只知道大概區間（如中午、下午）** | 在 [時猫觀象](/zh-TW) 先試排相鄰 2 個時辰對比 | 透過「生命重大節點、個性細節與親緣描述」比對哪個盤更貼合自己 | 若遇交界邊緣，可預約或諮詢「反推定盤」協助核對 |
| **有出生證明上的準確幾點幾分** | **完整八字四柱 ＋ [紫微斗數十二宮](/zh-TW/ziwei) ＋ [雙人合盤](/zh-TW/compatibility)** | 精準定盤、十年大運、三年流年與伴侶／閨蜜互動細節 | 記得務必選擇 **真實出生縣市**，讓系統自動換算真太陽時 |

---

## 三、新手起盤最常問的 6 個問題

### 1. 醫院出生證明寫的時間，一定是真太陽時嗎？
不是。醫院紀錄的是「當地標準時鐘時間」（例如台灣與中國大陸統一用東經 120° 時間），但太陽實際照射每個城市的角度不同。**時猫觀象** 內建台灣、港澳、中國大陸、日本及海外主要城市經緯度，填好出生城市就會自動換算真太陽時，不用自己查公式。

### 2. 什麼是「早子時」和「晚子時」？
晚上 23:00 到 24:00 之間稱為「晚子時」，凌晨 00:00 到 01:00 稱為「早子時」。因為關係到日期是否換日，出生在 23:00–01:00 的朋友排盤時要特別留意分鐘數與出生地經度。

### 3. 國曆（陽曆）跟農曆（陰曆）輸入哪一個比較好？
輸入你最確定的那一個就好！在 [時猫觀象排盤表單](/zh-TW) 中支援陽曆與農曆一鍵切換，系統會自動精準換算（包含農曆閏月處理）。

### 4. 想跟曖昧對象或好朋友合盤，但不知道對方幾點出生怎麼辦？
一樣可以測！在 [雙人合盤頁面](/zh-TW/compatibility) 中，就算對方只知道年月日（或僅大概區間），系統依然能從 **日柱互動、五行互補與關係軸線** 看出你們的吸引點與磨合節奏，還支援 **「曖昧期」、「閨蜜摯友」、「婚姻」、「事業合夥」** 等多種關係模式。

### 5. 為什麼有些網站算出來跟這裡不一樣？
常見原因有三個：(1) 是否校準了「真太陽時」；(2) 節氣交界點（例如立春前後幾小時）是否精確到分鐘；(3) 紫微斗數的安星派別與晚子時換日規則設定不同。

### 6. 每天都要排一次盤嗎？
不用。本命盤看大方向與自我理解，平常如果想抓每天的生活節奏，只要每天花 10 秒抽一支 [每日觀象靈籤](/zh-TW/daily) 看今日真實干支與宜忌就足夠療癒了。

---

👉 **延伸閱讀與免費體驗**：  
- [免費排盤（八字 × 紫微雙盤）](/zh-TW)  
- [雙人合盤契合度測算](/zh-TW/compatibility)  
- [每日觀象靈籤](/zh-TW/daily)`,
    seoTitle: '不知道出生時辰怎麼辦？十二時辰對照表＋新手排盤 6 大疑問一次看懂｜時猫觀象',
    seoDescription: '只知道大概是早上還是晚上出生，還能排八字與紫微斗數嗎？這篇整理完整十二時辰對照表、早晚子時迷思與無時辰時的替代功能建議，新手必收藏。',
    keywords: ['不知道出生時辰怎麼辦', '十二時辰對照表', '早子時晚子時', '沒出生時間算命'],
    status: 'published',
    createdAt: '2026-12-17T08:20:00.000Z',
    updatedAt: '2026-12-17T08:20:00.000Z',
  },
];

function ensureStore(): CmsStoreData {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH) && !fs.existsSync(`${STORE_PATH}.bak`)) {
    const initial: CmsStoreData = {
      seedVersion: CURRENT_SEED_VERSION,
      adminHash: null,
      settings: DEFAULT_SETTINGS,
      articles: SEED_ARTICLES,
      bioPage: DEFAULT_BIO_PAGE,
      analytics: createEmptyAnalytics(),
      automation: createEmptyAutomation(),
      unlockCodes: [],
      bookings: [],
      trendReports: [],
      socialPosts: [],
      seoAuto: createDefaultSeoAuto(),
      scheduler: createDefaultScheduler(),
    };
    atomicWriteJson(STORE_PATH, initial);
    return initial;
  }
  try {
    const readRes = readJsonWithBackup<Partial<CmsStoreData>>(STORE_PATH);
    if (!readRes.data) {
      throw new Error('STORE_UNREADABLE');
    }
    const parsed = readRes.data;
    let articles = Array.isArray(parsed.articles) ? parsed.articles : SEED_ARTICLES;
    const prevVersion = typeof parsed.seedVersion === 'number' ? parsed.seedVersion : 1;
    let shouldPersistMigration = readRes.recoveredFromBackup;

    if (prevVersion < CURRENT_SEED_VERSION) {
      const existingIds = new Set(articles.map((a) => a.id));
      const existingSlugs = new Set(articles.map((a) => a.slug));
      const newSeeds = SEED_ARTICLES.filter(
        (a) => !existingIds.has(a.id) && !existingSlugs.has(a.slug)
      );
      if (newSeeds.length > 0) {
        articles = [...newSeeds, ...articles];
      }
      shouldPersistMigration = true;
    }

    const seoAuto: StoredSeoAutoConfig = parsed.seoAuto?.indexNowKey
      ? { ...createDefaultSeoAuto(), ...parsed.seoAuto }
      : createDefaultSeoAuto();
    if (!parsed.seoAuto?.indexNowKey) {
      shouldPersistMigration = true;
    }

    const hydrated: CmsStoreData = {
      seedVersion: CURRENT_SEED_VERSION,
      adminHash: parsed.adminHash ?? null,
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}), ...resolveLineContact(parsed.settings) },
      articles,
      bioPage: parsed.bioPage
        ? {
            ...DEFAULT_BIO_PAGE,
            ...parsed.bioPage,
            slug: sanitizeVanitySlug(parsed.bioPage.slug || DEFAULT_BIO_PAGE.slug),
            links: Array.isArray(parsed.bioPage.links) ? parsed.bioPage.links : DEFAULT_BIO_PAGE.links,
          }
        : DEFAULT_BIO_PAGE,
      analytics: parsed.analytics
        ? {
            ...createEmptyAnalytics(),
            ...parsed.analytics,
            daily: Array.isArray(parsed.analytics.daily) ? parsed.analytics.daily : [],
            sources: parsed.analytics.sources && typeof parsed.analytics.sources === 'object' ? parsed.analytics.sources : {},
            links: parsed.analytics.links && typeof parsed.analytics.links === 'object' ? parsed.analytics.links : {},
            socials: parsed.analytics.socials && typeof parsed.analytics.socials === 'object' ? parsed.analytics.socials : {},
          }
        : createEmptyAnalytics(),
      automation: parsed.automation
        ? { ...createEmptyAutomation(), ...parsed.automation }
        : createEmptyAutomation(),
      unlockCodes: Array.isArray(parsed.unlockCodes) ? parsed.unlockCodes : [],
      bookings: Array.isArray(parsed.bookings) ? parsed.bookings : [],
      trendReports: Array.isArray(parsed.trendReports) ? parsed.trendReports : [],
      socialPosts: Array.isArray(parsed.socialPosts) ? parsed.socialPosts : [],
      seoAuto,
      scheduler: parsed.scheduler
        ? { ...createDefaultScheduler(), ...parsed.scheduler }
        : createDefaultScheduler(),
    };

    if (shouldPersistMigration) {
      writeStore(hydrated);
    }
    return hydrated;
  } catch {
    return {
      seedVersion: CURRENT_SEED_VERSION,
      adminHash: null,
      settings: DEFAULT_SETTINGS,
      articles: SEED_ARTICLES,
      bioPage: DEFAULT_BIO_PAGE,
      analytics: createEmptyAnalytics(),
      automation: createEmptyAutomation(),
      unlockCodes: [],
      bookings: [],
      trendReports: [],
      socialPosts: [],
      seoAuto: createDefaultSeoAuto(),
      scheduler: createDefaultScheduler(),
    };
  }
}

function writeStore(data: CmsStoreData): void {
  atomicWriteJson(STORE_PATH, data);
}

// Password hashing & timing-safe comparison
function hashPassword(password: string): StoredAdminHash {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

function verifyPasswordHash(password: string, stored: StoredAdminHash): boolean {
  const derived = crypto.scryptSync(password, stored.salt, 64);
  const expected = Buffer.from(stored.hash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function safeEqualStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function signToken(): string {
  const payload = Buffer.from(JSON.stringify({ role: 'admin', exp: Date.now() + TOKEN_TTL_MS })).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token: string | undefined): boolean {
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  if (!safeEqualStrings(sig, expectedSig)) return false;
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as { role?: string; exp?: number };
    return decoded.role === 'admin' && typeof decoded.exp === 'number' && decoded.exp > Date.now();
  } catch {
    return false;
  }
}

function extractBearer(req: Request): string | undefined {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return undefined;
  return auth.slice(7).trim();
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (!verifyToken(extractBearer(req))) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  next();
}

function sanitizeUrl(input: unknown, fallback = ''): string {
  const str = typeof input === 'string' ? input.trim() : '';
  if (!str) return '';
  if (str.startsWith('/') && !str.startsWith('//')) return str;
  try {
    const u = new URL(str);
    if (u.protocol === 'https:' || u.protocol === 'http:') return u.toString();
  } catch {
    return fallback;
  }
  return fallback;
}

function isSafeOutboundAgentUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
  if (parsed.username || parsed.password) return null;

  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    !host ||
    host === 'localhost' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.startsWith('fe80:') ||
    host.startsWith('fc') ||
    host.startsWith('fd')
  ) {
    return null;
  }

  // Block IPv4 loopback, private RFC1918, and cloud link-local metadata ranges
  const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const [a, b] = [Number(ipv4Match[1]), Number(ipv4Match[2])];
    if (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168)
    ) {
      return null;
    }
  }
  return parsed.toString().replace(/\/+$/, '');
}

const BOOKING_SERVICE_LABELS: Record<BookingServiceType, string> = {
  master_report: '大師八卷精批全書',
  rectify_hour: '不確定時辰 · 反推定盤',
  annual_consult: '1 對 1 事業感情諮詢',
  compat_deep: '完整合盤六卷全書',
};

const BOOKING_STATUS_LABELS: Record<BookingStatus, string> = {
  new: '待聯繫',
  contacted: '已聯繫',
  completed: '已完成',
  archived: '已封存',
};

function formatUtc8DateTime(iso: string): string {
  const ts = Date.parse(iso);
  const d = Number.isFinite(ts) ? new Date(ts + 8 * 60 * 60 * 1000) : new Date(Date.now() + 8 * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
}

function buildBookingSheetRow(
  booking: ConsultationBooking,
  referredByCode = '',
  isTest = false
): Record<string, string> {
  return {
    預約時間: formatUtc8DateTime(booking.createdAt),
    預約編號: booking.referenceCode,
    服務項目: BOOKING_SERVICE_LABELS[booking.serviceType] || booking.serviceType,
    客戶稱呼: booking.name,
    聯繫管道: booking.contactChannel.toUpperCase(),
    聯繫帳號: booking.contactValue,
    語系: booking.lang,
    出生陽曆: booking.chartSnapshot?.solarDate || '',
    八字四柱: booking.chartSnapshot?.pillarsText || '',
    紫微命宮: booking.chartSnapshot?.ziweiMing || '',
    諮詢問題: booking.question || '',
    推廣來源: referredByCode || '',
    狀態: BOOKING_STATUS_LABELS[booking.status] || booking.status,
    是否測試: isTest ? '測試單' : '正式單',
  };
}

const chatRateBuckets = new Map<string, { count: number; resetAt: number }>();

function checkChatRateLimit(ip: string): boolean {
  const now = Date.now();
  const bucket = chatRateBuckets.get(ip);
  if (!bucket || bucket.resetAt <= now) {
    chatRateBuckets.set(ip, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (bucket.count >= 20) return false;
  bucket.count += 1;
  return true;
}

const unlockRateBuckets = new Map<string, { count: number; resetAt: number }>();

function checkUnlockRateLimit(ip: string): boolean {
  const now = Date.now();
  const bucket = unlockRateBuckets.get(ip);
  if (!bucket || bucket.resetAt <= now) {
    unlockRateBuckets.set(ip, { count: 1, resetAt: now + 15 * 60_000 });
    return true;
  }
  if (bucket.count >= 15) return false;
  bucket.count += 1;
  return true;
}

function generateReadableUnlockCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(8);
  let raw = '';
  for (let i = 0; i < 8; i += 1) {
    raw += alphabet[bytes[i] % alphabet.length];
  }
  return `TK-${raw.slice(0, 4)}-${raw.slice(4, 8)}`;
}

function sanitizeSlug(input: unknown): string {
  return String(input || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 96);
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeXml(str: string): string {
  return escapeHtml(str);
}

function getBaseUrl(req: Request): string {
  const proto = (req.headers['x-forwarded-proto'] as string)?.split(',')[0]?.trim() || req.protocol || 'https';
  const host = (req.headers['x-forwarded-host'] as string)?.split(',')[0]?.trim() || req.get('host') || '';
  const hostWithoutPort = host.replace(/:\d+$/, '');
  const isDomainHost = Boolean(hostWithoutPort && !net.isIP(hostWithoutPort) && hostWithoutPort !== 'localhost');

  const envUrl = (process.env.APP_URL || '').trim();
  if (envUrl && envUrl !== 'MY_APP_URL' && /^https?:\/\//.test(envUrl)) {
    try {
      const envHost = new URL(envUrl).hostname;
      const envIsRawIp = Boolean(net.isIP(envHost));
      if (!envIsRawIp || !isDomainHost) {
        return envUrl.replace(/\/+$/, '');
      }
    } catch {
      // Fall through to request host
    }
  }
  if (host) {
    return `${proto}://${host}`;
  }
  return `http://localhost:${PORT}`;
}

interface RouteSeoOptions {
  title: string;
  description: string;
  keywords?: string;
  canonicalUrl: string;
  htmlLang?: string;
  ogLocale?: string;
  ogSiteName?: string;
  hreflangs?: { lang: string; href: string }[];
  rssFeed?: { title: string; href: string };
  articleMeta?: { publishedTime?: string; modifiedTime?: string; section?: string };
  ogType?: 'website' | 'article' | 'profile';
  ogImage?: string;
  robots?: string;
  jsonLd?: Record<string, unknown>;
  rootHtml?: string;
}

const ALL_OG_LOCALES = ['zh_CN', 'zh_TW', 'ja_JP'] as const;

function applySeoToHtml(templateHtml: string, opts: RouteSeoOptions): string {
  const safeTitle = escapeHtml(opts.title);
  const safeDesc = escapeHtml(opts.description);
  const safeCanonical = escapeHtml(opts.canonicalUrl);
  const safeOgType = escapeHtml(opts.ogType || 'website');
  const safeOgImage = escapeHtml(opts.ogImage || `${new URL(opts.canonicalUrl).origin}/og-cover.png`);
  const safeRobots = escapeHtml(
    opts.robots || 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
  );

  let html = templateHtml.replace(/<title>[\s\S]*?<\/title>/, () => `<title>${safeTitle}</title>`);
  if (opts.htmlLang) {
    html = html.replace(/<html\s+lang="[^"]*"/, () => `<html lang="${escapeHtml(opts.htmlLang!)}"`);
  }
  if (opts.ogSiteName) {
    html = html.replace(
      /<meta\s+property="og:site_name"\s+content="[^"]*"\s*\/>/,
      () => `<meta property="og:site_name" content="${escapeHtml(opts.ogSiteName!)}" />`
    );
  }
  if (opts.ogLocale) {
    const activeLocale = opts.ogLocale;
    const altLocales = ALL_OG_LOCALES.filter((loc) => loc !== activeLocale);
    const localeBlock = [
      `<meta property="og:locale" content="${escapeHtml(activeLocale)}" />`,
      ...altLocales.map((loc) => `<meta property="og:locale:alternate" content="${escapeHtml(loc)}" />`),
    ].join('\n    ');
    html = html.replace(
      /<meta\s+property="og:locale"\s+content="[^"]*"\s*\/>(?:\s*<meta\s+property="og:locale:alternate"\s+content="[^"]*"\s*\/>)*/g,
      () => localeBlock
    );
  }
  html = html.replace(
    /<meta\s+name="description"[\s\S]*?\/>/,
    () => `<meta name="description" content="${safeDesc}" />`
  );
  if (opts.keywords) {
    const safeKeywords = escapeHtml(opts.keywords);
    html = html.replace(
      /<meta\s+name="keywords"[\s\S]*?\/>/,
      () => `<meta name="keywords" content="${safeKeywords}" />`
    );
  }
  html = html.replace(
    /<meta\s+name="robots"[\s\S]*?\/>/,
    () => `<meta name="robots" content="${safeRobots}" />`
  );
  const hreflangTags = (opts.hreflangs || [])
    .map((h) => `\n    <link rel="alternate" hreflang="${escapeHtml(h.lang)}" href="${escapeHtml(h.href)}" />`)
    .join('');
  const rssTag = opts.rssFeed
    ? `\n    <link rel="alternate" type="application/rss+xml" title="${escapeHtml(opts.rssFeed.title)}" href="${escapeHtml(opts.rssFeed.href)}" />`
    : '';
  html = html.replace(
    /<link\s+rel="canonical"[\s\S]*?\/>/,
    () => `<link rel="canonical" href="${safeCanonical}" />${hreflangTags}${rssTag}`
  );
  html = html.replace(
    /<meta\s+property="og:url"[\s\S]*?\/>/,
    () => `<meta property="og:url" content="${safeCanonical}" />`
  );
  html = html.replace(
    /<meta\s+property="og:title"[\s\S]*?\/>/,
    () => `<meta property="og:title" content="${safeTitle}" />`
  );
  html = html.replace(
    /<meta\s+property="og:description"[\s\S]*?\/>/,
    () => `<meta property="og:description" content="${safeDesc}" />`
  );
  const articleMetaTags =
    opts.ogType === 'article' && opts.articleMeta
      ? [
          opts.articleMeta.publishedTime
            ? `\n    <meta property="article:published_time" content="${escapeHtml(opts.articleMeta.publishedTime)}" />`
            : '',
          opts.articleMeta.modifiedTime
            ? `\n    <meta property="article:modified_time" content="${escapeHtml(opts.articleMeta.modifiedTime)}" />`
            : '',
          opts.articleMeta.section
            ? `\n    <meta property="article:section" content="${escapeHtml(opts.articleMeta.section)}" />`
            : '',
        ].join('')
      : '';
  html = html.replace(
    /<meta\s+property="og:type"[\s\S]*?\/>/,
    () => `<meta property="og:type" content="${safeOgType}" />${articleMetaTags}`
  );
  html = html.replace(
    /<meta\s+property="og:image"[\s\S]*?\/>/,
    () => `<meta property="og:image" content="${safeOgImage}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:title"[\s\S]*?\/>/,
    () => `<meta name="twitter:title" content="${safeTitle}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:description"[\s\S]*?\/>/,
    () => `<meta name="twitter:description" content="${safeDesc}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:image"[\s\S]*?\/>/,
    () => `<meta name="twitter:image" content="${safeOgImage}" />`
  );

  if (opts.jsonLd) {
    const safeJsonLd = JSON.stringify(opts.jsonLd).replace(/</g, '\\u003c');
    html = html.replace(
      /<script\s+type="application\/ld\+json">[\s\S]*?<\/script>/,
      () => `<script type="application/ld+json">${safeJsonLd}</script>`
    );
  }

  if (opts.rootHtml) {
    const safeRoot = opts.rootHtml;
    html = html.replace('<div id="root"></div>', () => `<div id="root">${safeRoot}</div>`);
  }

  // Optional zero-code analytics & Search Console verification injection via environment variables
  const analyticsSnippets: string[] = [];
  const googleVerify = (process.env.GOOGLE_SITE_VERIFICATION || '').trim();
  if (/^[a-z0-9_-]{8,128}$/i.test(googleVerify)) {
    analyticsSnippets.push(`<meta name="google-site-verification" content="${escapeHtml(googleVerify)}" />`);
  }
  const bingVerify = (process.env.BING_SITE_VERIFICATION || '').trim();
  if (/^[a-f0-9]{16,64}$/i.test(bingVerify)) {
    analyticsSnippets.push(`<meta name="msvalidate.01" content="${escapeHtml(bingVerify)}" />`);
  }
  const ga4Id = (process.env.GA_MEASUREMENT_ID || '').trim();
  if (/^G-[A-Z0-9]+$/i.test(ga4Id)) {
    const safeGa = escapeHtml(ga4Id);
    analyticsSnippets.push(
      `<script async src="https://www.googletagmanager.com/gtag/js?id=${safeGa}"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${safeGa}');</script>`
    );
  }
  const clarityId = (process.env.CLARITY_PROJECT_ID || '').trim();
  if (/^[a-z0-9]{6,24}$/i.test(clarityId)) {
    const safeClarity = escapeHtml(clarityId);
    analyticsSnippets.push(
      `<script>(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","${safeClarity}");</script>`
    );
  }
  const baiduId = (process.env.BAIDU_TONGJI_ID || '').trim();
  if (/^[a-f0-9]{32}$/i.test(baiduId)) {
    const safeBaidu = escapeHtml(baiduId);
    analyticsSnippets.push(
      `<script>var _hmt=_hmt||[];(function(){var hm=document.createElement("script");hm.src="https://hm.baidu.com/hm.js?${safeBaidu}";var s=document.getElementsByTagName("script")[0];s.parentNode.insertBefore(hm,s);})();</script>`
    );
  }
  const baiduVerify = (process.env.BAIDU_SITE_VERIFICATION || '').trim();
  if (/^[a-z0-9_-]{6,64}$/i.test(baiduVerify)) {
    const safeVerify = escapeHtml(baiduVerify);
    if (!html.includes(`content="${safeVerify}"`)) {
      analyticsSnippets.push(`<meta name="baidu-site-verification" content="${safeVerify}" />`);
    }
  }
  if (opts.robots !== 'noindex, nofollow') {
    analyticsSnippets.push(
      '<meta name="applicable-device" content="pc,mobile" />',
      '<meta http-equiv="Cache-Control" content="no-transform" />'
    );
  }
  if (analyticsSnippets.length > 0 && opts.robots !== 'noindex, nofollow') {
    html = html.replace('</head>', () => `    ${analyticsSnippets.join('\n    ')}\n  </head>`);
  }

  return html;
}

function renderMarkdownToSafeCrawlerHtml(markdown: string): string {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const out: string[] = [];
  const splitRow = (line: string) =>
    line
      .trim()
      .replace(/^\|/, '')
      .replace(/\|$/, '')
      .split('|')
      .map((c) => c.trim());
  const isSep = (line: string) => {
    const cells = splitRow(line);
    return cells.length >= 2 && cells.every((c) => /^:?-{2,}:?$/.test(c));
  };

  let i = 0;
  while (i < lines.length) {
    const t = lines[i].trim();
    if (!t) {
      i += 1;
      continue;
    }
    if (t.startsWith('## ')) {
      out.push(`<h2>${escapeHtml(t.slice(3).trim())}</h2>`);
      i += 1;
      continue;
    }
    if (t.startsWith('### ')) {
      out.push(`<h3>${escapeHtml(t.slice(4).trim())}</h3>`);
      i += 1;
      continue;
    }
    if (t.includes('|') && i + 1 < lines.length && isSep(lines[i + 1])) {
      const headers = splitRow(t);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().includes('|')) {
        rows.push(splitRow(lines[i]));
        i += 1;
      }
      const thHtml = headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('');
      const trHtml = rows
        .map(
          (r) => `<tr>${headers.map((_, ci) => `<td>${escapeHtml(r[ci] ?? '')}</td>`).join('')}</tr>`
        )
        .join('');
      out.push(`<table><thead><tr>${thHtml}</tr></thead><tbody>${trHtml}</tbody></table>`);
      continue;
    }
    if (/^[-•*]\s+/.test(t)) {
      const items: string[] = [];
      while (i < lines.length && /^[-•*]\s+/.test(lines[i].trim())) {
        items.push(`<li>${escapeHtml(lines[i].trim().replace(/^[-•*]\s+/, ''))}</li>`);
        i += 1;
      }
      out.push(`<ul>${items.join('')}</ul>`);
      continue;
    }
    const para: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trim().startsWith('## ') &&
      !lines[i].trim().startsWith('### ') &&
      !/^[-•*]\s+/.test(lines[i].trim()) &&
      !(lines[i].trim().includes('|') && i + 1 < lines.length && isSep(lines[i + 1]))
    ) {
      para.push(escapeHtml(lines[i].trim()));
      i += 1;
    }
    if (para.length) {
      out.push(`<p>${para.join('<br />')}</p>`);
    }
  }
  return out.join('\n');
}

function injectArticleSeoHtml(
  templateHtml: string,
  article: CmsArticle,
  baseUrl: string,
  relatedArticles: CmsArticle[]
): string {
  const pageTitle = article.seoTitle || `${article.title}｜时猫观象`;
  const pageDesc = article.seoDescription || article.excerpt;
  const canonicalUrl = `${baseUrl}/article/${encodeURIComponent(article.slug)}`;
  const ogImage = `${baseUrl}/og-cover.png`;

  const relatedLinksHtml = relatedArticles
    .filter((a) => a.id !== article.id && a.lang === article.lang)
    .slice(0, 4)
    .map(
      (a) =>
        `<li><a href="${escapeHtml(baseUrl)}/article/${encodeURIComponent(a.slug)}">${escapeHtml(a.title)}</a></li>`
    )
    .join('');

  const meta = LOCALE_META[article.lang];
  const langPrefix = meta.prefix;
  const homeLabel = meta.homeLabel;
  const colLabel = article.lang === 'ja-JP' ? '観象コラム' : article.lang === 'zh-TW' ? '觀象專欄' : '观象专栏';
  const moreLabel = article.lang === 'ja-JP' ? '関連記事' : article.lang === 'zh-TW' ? '延伸閱讀' : '延伸阅读';
  const htmlLang = meta.htmlLang;
  const ogLocale = meta.ogLocale;

  const rootHtml = `<main style="max-width:760px;margin:0 auto;padding:32px 20px;font-family:system-ui,sans-serif;color:#2D263D;background:#F8F7FC;border-radius:18px"><nav><a href="${escapeHtml(baseUrl)}${langPrefix || '/'}">${homeLabel}</a> / <a href="${escapeHtml(baseUrl)}${langPrefix}/articles">${colLabel}</a></nav><article><h1>${escapeHtml(article.title)}</h1><p>${escapeHtml(article.excerpt)}</p>${renderMarkdownToSafeCrawlerHtml(article.content)}</article>${relatedLinksHtml ? `<section><h2>${moreLabel}</h2><ul>${relatedLinksHtml}</ul></section>` : ''}</main>`;

  return applySeoToHtml(templateHtml, {
    title: pageTitle,
    description: pageDesc,
    keywords: article.keywords.join(','),
    canonicalUrl,
    htmlLang,
    ogLocale,
    ogSiteName: meta.siteName,
    hreflangs: singleLangHreflangs(article.lang, canonicalUrl),
    rssFeed: rssAlternateLink(baseUrl, article.lang),
    articleMeta: {
      publishedTime: article.createdAt,
      modifiedTime: article.updatedAt,
      section: article.category,
    },
    ogType: 'article',
    ogImage,
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Article',
          headline: article.title,
          description: pageDesc,
          image: [ogImage],
          inLanguage: meta.contentLang,
          keywords: article.keywords.join(', '),
          datePublished: article.createdAt,
          dateModified: article.updatedAt,
          author: {
            '@type': 'Organization',
            name: meta.siteName,
            url: `${baseUrl}/`,
          },
          publisher: {
            '@type': 'Organization',
            name: meta.siteName,
            logo: {
              '@type': 'ImageObject',
              url: `${baseUrl}/favicon.svg`,
            },
          },
          mainEntityOfPage: {
            '@type': 'WebPage',
            '@id': canonicalUrl,
          },
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: homeLabel, item: `${baseUrl}${localizedPath(article.lang, '/')}` },
            { '@type': 'ListItem', position: 2, name: colLabel, item: `${baseUrl}${localizedPath(article.lang, '/articles')}` },
            { '@type': 'ListItem', position: 3, name: article.title, item: canonicalUrl },
          ],
        },
      ],
    },
    rootHtml,
  });
}

function injectBioSeoHtml(templateHtml: string, bio: BioPageConfig, baseUrl: string): string {
  const pageTitle = `${bio.displayName} (${bio.handle})｜官方社群传送门`;
  const pageDesc = bio.tagline || '八字 × 紫微斗数合参｜免费真太阳时个人排盘、双人合盘与预约咨询';
  const canonicalUrl = `${baseUrl}/${encodeURIComponent(bio.slug)}`;
  const linksListHtml = bio.links
    .filter((l) => l.enabled)
    .map((l) => `<li><strong>${escapeHtml(l.title)}</strong> — ${escapeHtml(l.subtitle)}</li>`)
    .join('');

  return applySeoToHtml(templateHtml, {
    title: pageTitle,
    description: pageDesc,
    canonicalUrl,
    ogType: 'profile',
    ogImage: `${baseUrl}/og-cover.png`,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'ProfilePage',
      name: pageTitle,
      url: canonicalUrl,
      mainEntity: {
        '@type': 'Organization',
        name: bio.displayName,
        description: pageDesc,
        url: `${baseUrl}/`,
      },
    },
    rootHtml: `<main style="max-width:640px;margin:0 auto;padding:32px 20px"><h1>${escapeHtml(bio.displayName)}</h1><p>${escapeHtml(pageDesc)}</p><ul>${linksListHtml}</ul><p><a href="${escapeHtml(baseUrl)}/">进入免费八字 × 紫微排盘主页</a></p></main>`,
  });
}

function injectWikiHubSeoHtml(templateHtml: string, routeLang: Lang, baseUrl: string): string {
  const meta = LOCALE_META[routeLang];
  const canonicalUrl = `${baseUrl}${localizedPath(routeLang, '/wiki')}`;
  const hubCopy =
    routeLang === 'ja-JP'
      ? {
          title: '四柱推命・紫微斗数 命理百科図鑑（神煞・通変星・十四主星）｜時猫観象',
          description:
            '華蓋星・天乙貴人・魁罡・桃花・七殺・紫微星・貪狼星・真太陽時など24の重要星と格局を古籍出典付きで徹底解説。生年月日から無料命盤で自分の原局に該当するか即判定できます。',
          keywords: '四柱推命 百科,神煞 一覧,紫微斗数 主星,華蓋,天乙貴人,魁罡,真太陽時,時猫観象',
          h1: '四柱推命 × 紫微斗数 命理百科図鑑',
          lead: '古籍の原典と現代のキャリア・恋愛・財運の視点を結び、各星があなたの命盤に宿っているかを即時に確認できます。',
          wikiName: '命理百科図鑑',
        }
      : routeLang === 'zh-TW'
        ? {
            title: '八字神煞 × 紫微主星命理百科圖鑑（古籍出處＋白話解析）｜時猫觀象',
            description:
              '完整收錄華蓋星、天乙貴人、魁罡格、咸池桃花、紅鸞天喜、七殺格、傷官配印、紫微星、貪狼星、真太陽時與2026丙午流年等核心命理專題，附免費即時排盤命中檢測。',
            keywords: '八字神煞百科,紫微主星解析,華蓋星,天乙貴人,魁罡格,傷官配印,七殺格,真太陽時,時猫觀象',
            h1: '八字神煞 × 紫微主星 命理百科圖鑑',
            lead: '結合古籍原典與現代職場、感情、財富視角，點擊任一條目即可查閱完整解讀，並一鍵檢測自己的命盤是否帶有此星。',
            wikiName: '命理百科圖鑑',
          }
        : {
            title: '八字神煞 × 紫微主星命理百科图鉴（古籍出处＋白话解析）｜时猫观象',
            description:
              '完整收录华盖星、天乙贵人、魁罡格、咸池桃花、红鸾天喜、七杀格、伤官配印、紫微星、贪狼星、真太阳时与2026丙午流年等核心命理专题，附免费即时排盘命中检测。',
            keywords: '八字神煞百科,紫微主星解析,华盖星,天乙贵人,魁罡格,伤官配印,七杀格,真太阳时,时猫观象',
            h1: '八字神煞 × 紫微主星 命理百科图鉴',
            lead: '结合古籍原典与现代职场、感情、财富视角，点击任一条目即可查阅完整解读，并一键检测自己的命盘是否带有此星。',
            wikiName: '命理百科图鉴',
          };

  const listHtml = WIKI_TOPICS.map((item) => {
    const c = item.copy[routeLang];
    const href = `${baseUrl}${localizedPath(routeLang, `/wiki/${encodeURIComponent(item.slug)}`)}`;
    return `<li><a href="${escapeHtml(href)}"><strong>${escapeHtml(c.name)}</strong></a> — ${escapeHtml(c.subtitle)}：${escapeHtml(c.plainSummary.slice(0, 80))}…</li>`;
  }).join('');

  return applySeoToHtml(templateHtml, {
    title: hubCopy.title,
    description: hubCopy.description,
    keywords: hubCopy.keywords,
    canonicalUrl,
    htmlLang: meta.htmlLang,
    ogLocale: meta.ogLocale,
    ogSiteName: meta.siteName,
    hreflangs: hreflangCluster(baseUrl, '/wiki'),
    rssFeed: rssAlternateLink(baseUrl, routeLang),
    ogImage: `${baseUrl}/og-cover.png`,
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'CollectionPage',
          name: hubCopy.h1,
          description: hubCopy.description,
          url: canonicalUrl,
          inLanguage: meta.contentLang,
          mainEntity: {
            '@type': 'ItemList',
            itemListElement: WIKI_TOPICS.map((item, idx) => ({
              '@type': 'ListItem',
              position: idx + 1,
              url: `${baseUrl}${localizedPath(routeLang, `/wiki/${encodeURIComponent(item.slug)}`)}`,
              name: item.copy[routeLang].name,
            })),
          },
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: meta.homeLabel, item: `${baseUrl}${localizedPath(routeLang, '/')}` },
            { '@type': 'ListItem', position: 2, name: hubCopy.wikiName, item: canonicalUrl },
          ],
        },
      ],
    },
    rootHtml: `<main style="max-width:820px;margin:0 auto;padding:32px 20px;color:#1E1D1B"><h1>${escapeHtml(hubCopy.h1)}</h1><p>${escapeHtml(hubCopy.lead)}</p><ul>${listHtml}</ul></main>`,
  });
}

function injectWikiTopicSeoHtml(
  templateHtml: string,
  topic: WikiTopicEntry,
  routeLang: Lang,
  baseUrl: string
): string {
  const meta = LOCALE_META[routeLang];
  const copy = topic.copy[routeLang];
  const wikiPath = `/wiki/${encodeURIComponent(topic.slug)}`;
  const canonicalUrl = `${baseUrl}${localizedPath(routeLang, wikiPath)}`;
  const wikiHubUrl = `${baseUrl}${localizedPath(routeLang, '/wiki')}`;
  const wikiHubLabel =
    routeLang === 'ja-JP' ? '命理百科図鑑' : routeLang === 'zh-TW' ? '命理百科圖鑑' : '命理百科图鉴';
  const labels =
    routeLang === 'ja-JP'
      ? { source: '古典出典', career: '仕事・適職', love: '恋愛・結婚', wealth: '財運傾向', faq: 'よくある質問', related: '関連トピック', cta: '無料命盤でこの星があるか判定する' }
      : routeLang === 'zh-TW'
        ? { source: '古籍出處', career: '事業發展', love: '感情關係', wealth: '財富脈絡', faq: '常見問答', related: '延伸閱讀條目', cta: '免費排盤檢測我的命盤有沒有此星' }
        : { source: '古籍出处', career: '事业发展', love: '感情关系', wealth: '财富脉络', faq: '常见问答', related: '延伸阅读条目', cta: '免费排盘检测我的命盘有没有此星' };

  const relatedHtml = topic.relatedSlugs
    .map((s) => getWikiTopicBySlug(s))
    .filter((x): x is WikiTopicEntry => Boolean(x))
    .map((rel) => {
      const href = `${baseUrl}${localizedPath(routeLang, `/wiki/${encodeURIComponent(rel.slug)}`)}`;
      return `<li><a href="${escapeHtml(href)}">${escapeHtml(rel.copy[routeLang].name)}</a> — ${escapeHtml(rel.copy[routeLang].subtitle)}</li>`;
    })
    .join('');

  const faqHtml = copy.faqs
    .map((f) => `<h3>${escapeHtml(f.q)}</h3><p>${escapeHtml(f.a)}</p>`)
    .join('');

  const rootHtml = `<main style="max-width:780px;margin:0 auto;padding:32px 20px;font-family:system-ui,sans-serif;color:#2D263D;background:#F8F7FC;border-radius:18px"><nav><a href="${escapeHtml(baseUrl)}${escapeHtml(localizedPath(routeLang, '/'))}">${escapeHtml(meta.homeLabel)}</a> / <a href="${escapeHtml(wikiHubUrl)}">${escapeHtml(wikiHubLabel)}</a></nav><article><h1>${escapeHtml(copy.name)} — ${escapeHtml(copy.subtitle)}</h1><p>${escapeHtml(copy.plainSummary)}</p><blockquote><strong>${escapeHtml(labels.source)}：</strong>${escapeHtml(copy.classicSource)}</blockquote><h2>${escapeHtml(labels.career)}</h2><p>${escapeHtml(copy.career)}</p><h2>${escapeHtml(labels.love)}</h2><p>${escapeHtml(copy.love)}</p><h2>${escapeHtml(labels.wealth)}</h2><p>${escapeHtml(copy.wealth)}</p>${faqHtml ? `<section><h2>${escapeHtml(labels.faq)}</h2>${faqHtml}</section>` : ''}<p><a href="${escapeHtml(baseUrl)}${escapeHtml(localizedPath(routeLang, topic.recommendedTool === 'ziwei' ? '/ziwei' : topic.recommendedTool === 'compatibility' ? '/compatibility' : '/'))}">${escapeHtml(labels.cta)}</a></p></article>${relatedHtml ? `<section><h2>${escapeHtml(labels.related)}</h2><ul>${relatedHtml}</ul></section>` : ''}</main>`;

  const graphNodes: Record<string, unknown>[] = [
    {
      '@type': 'DefinedTerm',
      name: copy.name,
      description: copy.plainSummary,
      inDefinedTermSet: wikiHubUrl,
      url: canonicalUrl,
    },
    {
      '@type': 'Article',
      headline: copy.seoTitle,
      description: copy.seoDescription,
      image: [`${baseUrl}/og-cover.png`],
      inLanguage: meta.contentLang,
      keywords: copy.keywords.join(', '),
      author: { '@type': 'Organization', name: meta.siteName, url: `${baseUrl}/` },
      publisher: { '@type': 'Organization', name: meta.siteName, logo: { '@type': 'ImageObject', url: `${baseUrl}/favicon.svg` } },
      mainEntityOfPage: { '@type': 'WebPage', '@id': canonicalUrl },
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: meta.homeLabel, item: `${baseUrl}${localizedPath(routeLang, '/')}` },
        { '@type': 'ListItem', position: 2, name: wikiHubLabel, item: wikiHubUrl },
        { '@type': 'ListItem', position: 3, name: copy.name, item: canonicalUrl },
      ],
    },
  ];

  if (copy.faqs.length > 0) {
    graphNodes.push({
      '@type': 'FAQPage',
      mainEntity: copy.faqs.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    });
  }

  return applySeoToHtml(templateHtml, {
    title: copy.seoTitle,
    description: copy.seoDescription,
    keywords: copy.keywords.join(','),
    canonicalUrl,
    htmlLang: meta.htmlLang,
    ogLocale: meta.ogLocale,
    ogSiteName: meta.siteName,
    hreflangs: hreflangCluster(baseUrl, wikiPath),
    rssFeed: rssAlternateLink(baseUrl, routeLang),
    ogType: 'article',
    ogImage: `${baseUrl}/og-cover.png`,
    jsonLd: { '@context': 'https://schema.org', '@graph': graphNodes },
    rootHtml,
  });
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', true);
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
    if (isHttps) {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    next();
  });
  // Allow larger base64 palm photo payloads on /api/palm/analyze before the global 1MB parser runs
  app.use('/api/palm/analyze', express.json({ limit: '6mb' }));
  app.use(express.json({ limit: '1mb' }));

  // Prevent CDNs and browsers from caching dynamic API responses
  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.setHeader('Pragma', 'no-cache');
    next();
  });

  // Ensure initial store exists
  ensureStore();

  // ========================
  // Member Accounts + Palm Referral Rewards + Compatibility Invites + 7d History + Master Rebates
  // ========================
  const memberHooks = registerMemberRoutes(app, {
    sessionSecret: SESSION_SECRET,
    getBaseUrl,
    requireAdmin,
    getMasterPriceSummary: () => {
      const s = ensureStore().settings;
      return `${s.priceMasterTw} / ${s.priceMasterCn} / ${s.priceMasterJp}`;
    },
    issuePalmRewardCode: (note, validDays) => {
      const store = ensureStore();
      const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      const seg = () => {
        const bytes = crypto.randomBytes(4);
        let out = '';
        for (let i = 0; i < 4; i += 1) out += alphabet[bytes[i] % alphabet.length];
        return out;
      };
      let code = `PALM-${seg()}-${seg()}`;
      while (store.unlockCodes.some((c) => c.code === code)) code = `PALM-${seg()}-${seg()}`;
      const now = new Date();
      store.unlockCodes.unshift({
        id: `uc-${crypto.randomBytes(4).toString('hex')}`,
        code,
        note: note.slice(0, 80),
        maxUses: 1,
        usedCount: 0,
        enabled: true,
        createdAt: now.toISOString(),
        expiresAt: new Date(now.getTime() + validDays * 86_400_000).toISOString(),
        lastUsedAt: null,
      });
      writeStore(store);
      return code;
    },
  });

  // ========================
  // Public Read APIs
  // ========================
  for (const route of policyPaths) {
    app.get(route, (_req, res) => {
      res.set('Content-Language', 'zh-Hant, en').type('html').send(renderPolicy(route));
    });
  }

  const publicSettings = (settings: SiteSettings) => ({
    ...settings, supportEmail: supportEmail(),
    palmCheckoutUrl: isQwenConfigured() ? digitalCheckout(settings.palmCheckoutUrl) : '',
  });

  app.get('/api/settings', (_req, res) => {
    res.json({ settings: publicSettings(ensureStore().settings) });
  });

  app.get('/api/admin/links', requireAdmin, (_req, res) => {
    const { bioPage, settings } = ensureStore();
    res.json({ bioPage, settings });
  });

  app.get('/api/links', (_req, res) => {
    const { bioPage, settings } = ensureStore();
    res.json({ bioPage, settings: publicSettings(settings) });
  });

  // Rate-limited server-side Master Report unlock code verification
  app.post('/api/unlock/verify', (req, res) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    if (!checkUnlockRateLimit(ip)) {
      res.status(429).json({ ok: false, error: 'Too many attempts, please try again later' });
      return;
    }

    const rawCode = typeof req.body?.code === 'string' ? req.body.code.trim().toUpperCase() : '';
    if (!rawCode || rawCode.length > 64) {
      res.status(400).json({ ok: false, error: 'Unlock code is required' });
      return;
    }

    const store = ensureStore();
    const matched = store.unlockCodes.find((item) => safeEqualStrings(item.code.toUpperCase(), rawCode));

    if (!matched || !matched.enabled) {
      res.status(403).json({ ok: false, error: 'Invalid unlock code' });
      return;
    }
    if (matched.expiresAt && Date.now() > Date.parse(matched.expiresAt)) {
      res.status(403).json({ ok: false, error: 'Unlock code has expired' });
      return;
    }
    if (matched.usedCount >= matched.maxUses) {
      res.status(403).json({ ok: false, error: 'Unlock code usage limit reached' });
      return;
    }

    matched.usedCount += 1;
    matched.lastUsedAt = new Date().toISOString();
    writeStore(store);

    // Credit Master Reading referral rebate if the redeemer arrived via a member's invite link
    try {
      memberHooks.recordMasterUnlockRebate({
        req,
        unlockCodeId: matched.id,
        unlockCode: matched.code,
        refCodeFromBody: req.body?.ref,
      });
    } catch {
      // non-blocking
    }

    res.json({
      ok: true,
      note: matched.note,
      remainingUses: Math.max(0, matched.maxUses - matched.usedCount),
    });
  });

  // Public First-Party Bio Analytics Event Collector (Ad-Free Self-Hosted Tracking)
  app.post('/api/track', (req, res) => {
    const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown')
      .split(',')[0]
      .trim();
    if (!checkTrackRateLimit(ip)) {
      res.status(429).json({ error: 'Too many events' });
      return;
    }

    const body = req.body || {};
    const event = String(body.event || '');
    if (
      event !== 'page_view' &&
      event !== 'link_click' &&
      event !== 'social_click' &&
      event !== 'fortune_draw'
    ) {
      res.status(400).json({ error: 'Invalid event' });
      return;
    }

    const store = ensureStore();
    const today = new Date().toISOString().slice(0, 10);
    const source = classifyTrafficSource(body.source, body.referrer);
    const analytics = store.analytics;

    let dayEntry = analytics.daily.find((d) => d.date === today);
    if (!dayEntry) {
      dayEntry = { date: today, views: 0, clicks: 0 };
      analytics.daily.push(dayEntry);
      analytics.daily = analytics.daily.slice(-30);
    }

    if (!analytics.sources[source]) {
      analytics.sources[source] = { views: 0, clicks: 0 };
    }

    if (event === 'page_view') {
      analytics.totalViews += 1;
      dayEntry.views += 1;
      analytics.sources[source].views += 1;
    } else if (event === 'link_click') {
      const linkId = String(body.linkId || '').trim().slice(0, 48);
      const isKnownLink = store.bioPage.links.some((l) => l.id === linkId);
      if (!isKnownLink) {
        res.status(400).json({ error: 'Unknown linkId' });
        return;
      }
      analytics.totalClicks += 1;
      dayEntry.clicks += 1;
      analytics.sources[source].clicks += 1;
      const prev = analytics.links[linkId]?.clicks || 0;
      analytics.links[linkId] = {
        clicks: prev + 1,
        lastClickedAt: new Date().toISOString(),
      };
    } else if (event === 'social_click') {
      const socialKey = String(body.social || '').trim().toLowerCase();
      if (!ALLOWED_SOCIAL_KEYS.has(socialKey)) {
        res.status(400).json({ error: 'Invalid social key' });
        return;
      }
      analytics.socials[socialKey] = (analytics.socials[socialKey] || 0) + 1;
    } else if (event === 'fortune_draw') {
      analytics.totalFortuneDraws += 1;
    }

    analytics.updatedAt = new Date().toISOString();
    store.analytics = analytics;
    writeStore(store);
    res.json({ ok: true });
  });

  // ========================
  // Public AI Concierge Proxy (Routes safely to Dify or n8n via server-side env secrets)
  // ========================
  app.post('/api/ai/chat', async (req, res) => {
    const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown')
      .split(',')[0]
      .trim();
    if (!checkChatRateLimit(ip)) {
      res.status(429).json({ error: 'Too many requests, please wait a moment.' });
      return;
    }

    const body = req.body || {};
    const query = String(body.query || '').trim().slice(0, 1000);
    if (!query) {
      res.status(400).json({ error: 'query is required' });
      return;
    }

    const lang: Lang = body.lang === 'zh-TW' || body.lang === 'ja-JP' ? body.lang : 'zh-CN';
    const rawConvId = String(body.conversationId || '').trim().slice(0, 80);
    const conversationId = /^[a-zA-Z0-9_-]+$/.test(rawConvId) ? rawConvId : '';

    const rawCtx = (body.chartContext && typeof body.chartContext === 'object' ? body.chartContext : {}) as Record<
      string,
      unknown
    >;
    const cleanField = (v: unknown, max = 120) => String(v ?? '').trim().slice(0, max);
    const chartInputs = {
      lang,
      day_master: cleanField(rawCtx.dayMaster, 12),
      life_stars: cleanField(rawCtx.lifeStars, 60),
      career_stars: cleanField(rawCtx.careerStars, 60),
      spouse_stars: cleanField(rawCtx.spouseStars, 60),
      five_elements: cleanField(rawCtx.fiveElementsClass, 40),
      lunar_date: cleanField(rawCtx.lunarDate, 60),
      solar_date: cleanField(rawCtx.solarDate, 40),
      city: cleanField(rawCtx.city, 60),
      chart_summary: cleanField(rawCtx.summary, 400),
    };

    const difyBase = isSafeOutboundAgentUrl(process.env.DIFY_API_URL || '');
    const difyKey = (process.env.DIFY_API_KEY || '').trim();
    const n8nWebhook = isSafeOutboundAgentUrl(process.env.N8N_CHAT_WEBHOOK_URL || '');
    const n8nToken = (process.env.N8N_CHAT_WEBHOOK_TOKEN || '').trim();

    if (difyBase && difyKey) {
      try {
        const endpoint = difyBase.endsWith('/chat-messages') ? difyBase : `${difyBase}/chat-messages`;
        const userHash = crypto.createHash('sha256').update(ip).digest('hex').slice(0, 16);
        const upstream = await fetch(endpoint, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${difyKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            inputs: chartInputs,
            query,
            response_mode: 'blocking',
            conversation_id: conversationId,
            user: `tokineko-${userHash}`,
          }),
          signal: AbortSignal.timeout(25_000),
        });

        if (upstream.ok) {
          const data = (await upstream.json()) as { answer?: string; conversation_id?: string };
          if (typeof data.answer === 'string' && data.answer.trim()) {
            res.json({
              ok: true,
              mode: 'dify',
              answer: data.answer.trim(),
              conversationId: typeof data.conversation_id === 'string' ? data.conversation_id : conversationId,
            });
            return;
          }
        }
      } catch {
        // Fall through to graceful local fallback
      }
    } else if (n8nWebhook) {
      try {
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (n8nToken) {
          headers.Authorization = `Bearer ${n8nToken}`;
        }
        const upstream = await fetch(n8nWebhook, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            query,
            lang,
            conversationId,
            chartContext: chartInputs,
          }),
          signal: AbortSignal.timeout(25_000),
        });

        if (upstream.ok) {
          const data = (await upstream.json()) as { answer?: string; reply?: string; text?: string; conversationId?: string };
          const answerText = (data.answer || data.reply || data.text || '').trim();
          if (answerText) {
            res.json({
              ok: true,
              mode: 'n8n',
              answer: answerText,
              conversationId: typeof data.conversationId === 'string' ? data.conversationId : conversationId,
            });
            return;
          }
        }
      } catch {
        // Fall through to graceful local fallback
      }
    }

    res.json({ ok: true, mode: 'fallback', answer: null, conversationId });
  });

  app.get('/api/articles', (req, res) => {
    const store = ensureStore();
    const lang = typeof req.query.lang === 'string' ? req.query.lang : '';
    const published = store.articles
      .filter((a) => a.status === 'published' && (!lang || lang === 'all' || a.lang === lang))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    res.json({ articles: published });
  });

  app.get('/api/articles/:slug', (req, res) => {
    const store = ensureStore();
    const article = store.articles.find((a) => a.slug === req.params.slug && a.status === 'published');
    if (!article) {
      res.status(404).json({ error: 'Article not found' });
      return;
    }
    res.json({ article });
  });

  // ========================
  // IP Geolocation Default Language Detection
  // JP -> ja-JP | TW / HK / MO -> zh-TW | CN & all other regions -> zh-CN
  // ========================
  const GEO_CACHE_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours
  const geoIpCache = new Map<string, { country: string; expiresAt: number }>();

  const normalizeIp = (raw: string): string => {
    let cleaned = raw.trim().replace(/^\[|\]$/g, '');
    if (cleaned.startsWith('::ffff:')) {
      cleaned = cleaned.slice(7);
    }
    // Strip IPv4 port if present (e.g. "1.2.3.4:54321")
    if (/^\d{1,3}(\.\d{1,3}){3}:\d+$/.test(cleaned)) {
      cleaned = cleaned.split(':')[0];
    }
    return cleaned;
  };

  const isPublicIp = (ip: string): boolean => {
    const version = net.isIP(ip);
    if (version === 4) {
      const parts = ip.split('.').map(Number);
      if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
        return false;
      }
      const [a, b] = parts;
      if (
        a === 0 ||
        a === 10 ||
        a === 127 ||
        (a === 100 && b >= 64 && b <= 127) ||
        (a === 169 && b === 254) ||
        (a === 172 && b >= 16 && b <= 31) ||
        (a === 192 && b === 168) ||
        (a === 192 && b === 0 && parts[2] === 2) ||
        (a === 198 && (b === 18 || b === 19)) ||
        a >= 224
      ) {
        return false;
      }
      return true;
    }
    if (version === 6) {
      const lower = ip.toLowerCase();
      if (
        lower === '::' ||
        lower === '::1' ||
        lower.startsWith('fc') ||
        lower.startsWith('fd') ||
        lower.startsWith('fe8') ||
        lower.startsWith('fe9') ||
        lower.startsWith('fea') ||
        lower.startsWith('feb') ||
        lower.startsWith('ff')
      ) {
        return false;
      }
      return true;
    }
    return false;
  };

  const extractPublicClientIp = (req: Request): string | null => {
    const candidates: string[] = [];
    const cfIp = req.headers['cf-connecting-ip'];
    if (typeof cfIp === 'string') candidates.push(cfIp);
    const xff = req.headers['x-forwarded-for'];
    if (typeof xff === 'string') {
      candidates.push(...xff.split(','));
    }
    const realIp = req.headers['x-real-ip'];
    if (typeof realIp === 'string') candidates.push(realIp);
    if (req.socket?.remoteAddress) candidates.push(req.socket.remoteAddress);

    for (const raw of candidates) {
      const ip = normalizeIp(raw);
      if (ip && isPublicIp(ip)) return ip;
    }
    return null;
  };

  const mapCountryCodeToLang = (countryCode: string): Lang => {
    const cc = countryCode.trim().toUpperCase();
    if (cc === 'JP') return 'ja-JP';
    if (cc === 'TW' || cc === 'HK' || cc === 'MO') return 'zh-TW';
    return 'zh-CN';
  };

  const lookupCountryCodeByIp = async (ip: string): Promise<string | null> => {
    const now = Date.now();
    const cached = geoIpCache.get(ip);
    if (cached && cached.expiresAt > now) {
      return cached.country;
    }

    let country: string | null = null;

    // Primary fast HTTPS geo lookup (api.country.is)
    try {
      const resp = await fetch(`https://api.country.is/${encodeURIComponent(ip)}`, {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(2500),
      });
      if (resp.ok) {
        const data = (await resp.json()) as { country?: string };
        if (typeof data.country === 'string' && /^[A-Z]{2}$/i.test(data.country.trim())) {
          country = data.country.trim().toUpperCase();
        }
      }
    } catch {
      // Fall through to backup provider
    }

    // Secondary fallback HTTPS geo lookup (ipwho.is)
    if (!country) {
      try {
        const resp = await fetch(
          `https://ipwho.is/${encodeURIComponent(ip)}?fields=success,country_code`,
          {
            headers: { Accept: 'application/json' },
            signal: AbortSignal.timeout(2500),
          }
        );
        if (resp.ok) {
          const data = (await resp.json()) as { success?: boolean; country_code?: string };
          if (
            data.success &&
            typeof data.country_code === 'string' &&
            /^[A-Z]{2}$/i.test(data.country_code.trim())
          ) {
            country = data.country_code.trim().toUpperCase();
          }
        }
      } catch {
        // Graceful fallback
      }
    }

    if (country) {
      if (geoIpCache.size >= 5000) {
        const oldestKey = geoIpCache.keys().next().value;
        if (oldestKey) geoIpCache.delete(oldestKey);
      }
      geoIpCache.set(ip, { country, expiresAt: now + GEO_CACHE_TTL_MS });
    }
    return country;
  };

  app.get('/api/geo-lang', async (req, res) => {
    res.setHeader('Cache-Control', 'private, no-store');

    // 1. Prefer trusted edge/CDN country headers when present (Cloudflare, Cloud Run, Vercel)
    const headerCandidates = [
      req.headers['cf-ipcountry'],
      req.headers['x-vercel-ip-country'],
      req.headers['x-appengine-country'],
      req.headers['x-country-code'],
    ];
    for (const h of headerCandidates) {
      if (typeof h === 'string') {
        const code = h.trim().toUpperCase();
        if (/^[A-Z]{2}$/.test(code) && code !== 'XX' && code !== 'T1' && code !== 'ZZ') {
          res.json({ lang: mapCountryCodeToLang(code), country: code, source: 'header' });
          return;
        }
      }
    }

    // 2. Look up visitor's public IP via server-side geolocation with caching
    const publicIp = extractPublicClientIp(req);
    if (publicIp) {
      const country = await lookupCountryCodeByIp(publicIp);
      if (country) {
        res.json({ lang: mapCountryCodeToLang(country), country, source: 'ip' });
        return;
      }
    }

    // 3. Default to Simplified Chinese (Mainland China & all other countries)
    res.json({ lang: 'zh-CN', country: 'DEFAULT', source: 'fallback' });
  });

  // ========================
  // SEO Endpoints (sitemap.xml & robots.txt)
  // ========================
  app.get('/sitemap.xml', (req, res) => {
    const store = ensureStore();
    const baseUrl = getBaseUrl(req);
    const published = store.articles
      .filter((a) => a.status === 'published')
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    const bioSlug = sanitizeVanitySlug(store.bioPage.slug);
    const today = new Date().toISOString().slice(0, 10);
    const latestArticleDate = published[0]?.updatedAt.slice(0, 10) || today;

    const altLinks = (p: string) =>
      hreflangCluster(baseUrl, p)
        .map((h) => `<xhtml:link rel="alternate" hreflang="${escapeXml(h.lang)}" href="${escapeXml(h.href)}"/>`)
        .join('');
    const localizedEntries = (p: string, lastmod: string, changefreq: string, priorities: [string, string, string]) =>
      SEO_LANGS.map(
        (l, idx) =>
          `<url><loc>${escapeXml(baseUrl)}${escapeXml(localizedPath(l, p))}</loc><lastmod>${lastmod}</lastmod><changefreq>${changefreq}</changefreq><priority>${priorities[idx]}</priority>${altLinks(p)}</url>`
      );
    const toolPriority: Record<string, [string, string, string]> = {
      '/ziwei': ['0.95', '0.9', '0.9'],
      '/palm': ['0.9', '0.85', '0.85'],
      '/compatibility': ['0.9', '0.85', '0.85'],
      '/daily': ['0.9', '0.85', '0.85'],
      '/about': ['0.6', '0.5', '0.5'],
    };

    const urls = [
      ...policyPaths.map(p => `<url><loc>${escapeXml(baseUrl)}${p}</loc></url>`),
      ...localizedEntries('/', today, 'daily', ['1.0', '0.95', '0.95']),
      ...TOOL_PATHS.flatMap((p) =>
        localizedEntries(p, today, p === '/daily' ? 'daily' : p === '/about' ? 'monthly' : 'weekly', toolPriority[p])
      ),
      ...localizedEntries('/articles', latestArticleDate, 'daily', ['0.9', '0.85', '0.85']),
      ...localizedEntries('/wiki', today, 'weekly', ['0.9', '0.85', '0.85']),
      ...WIKI_TOPICS.flatMap((topic) =>
        localizedEntries(`/wiki/${encodeURIComponent(topic.slug)}`, today, 'monthly', ['0.85', '0.8', '0.8'])
      ),
      `<url><loc>${escapeXml(baseUrl)}/${escapeXml(bioSlug)}</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>0.8</priority></url>`,
      ...published.map(
        (a) =>
          `<url><loc>${escapeXml(baseUrl)}/article/${escapeXml(encodeURIComponent(a.slug))}</loc><lastmod>${escapeXml(a.updatedAt.slice(0, 10))}</lastmod><changefreq>weekly</changefreq><priority>0.8</priority></url>`
      ),
    ];
    res
      .set('Cache-Control', 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400')
      .type('application/xml')
      .send(
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>`
      );
  });

  app.get('/sitemap-baidu.xml', (req, res) => {
    const store = ensureStore();
    const baseUrl = getBaseUrl(req);
    const publishedCn = store.articles
      .filter((a) => a.status === 'published' && a.lang === 'zh-CN')
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    const bioSlug = sanitizeVanitySlug(store.bioPage.slug);
    const today = new Date().toISOString().slice(0, 10);
    const latestArticleDate = publishedCn[0]?.updatedAt.slice(0, 10) || today;

    const corePaths = [
      { path: '/', lastmod: today, freq: 'daily', prio: '1.0' },
      { path: '/ziwei', lastmod: today, freq: 'weekly', prio: '0.9' },
      { path: '/palm', lastmod: today, freq: 'weekly', prio: '0.9' },
      { path: '/compatibility', lastmod: today, freq: 'weekly', prio: '0.9' },
      { path: '/daily', lastmod: today, freq: 'daily', prio: '0.9' },
      { path: '/articles', lastmod: latestArticleDate, freq: 'daily', prio: '0.9' },
      { path: '/wiki', lastmod: today, freq: 'weekly', prio: '0.9' },
      { path: '/about', lastmod: today, freq: 'monthly', prio: '0.6' },
      { path: `/${bioSlug}`, lastmod: today, freq: 'weekly', prio: '0.8' },
    ];
    const urls = [
      ...policyPaths.map(p => `<url><loc>${escapeXml(baseUrl)}${p}</loc></url>`),
      ...corePaths.map(
        (u) =>
          `<url><loc>${escapeXml(baseUrl)}${escapeXml(u.path)}</loc><lastmod>${u.lastmod}</lastmod><changefreq>${u.freq}</changefreq><priority>${u.prio}</priority></url>`
      ),
      ...WIKI_TOPICS.map(
        (topic) =>
          `<url><loc>${escapeXml(baseUrl)}/wiki/${escapeXml(encodeURIComponent(topic.slug))}</loc><lastmod>${today}</lastmod><changefreq>monthly</changefreq><priority>0.85</priority></url>`
      ),
      ...publishedCn.map(
        (a) =>
          `<url><loc>${escapeXml(baseUrl)}/article/${escapeXml(encodeURIComponent(a.slug))}</loc><lastmod>${escapeXml(a.updatedAt.slice(0, 10))}</lastmod><changefreq>weekly</changefreq><priority>0.8</priority></url>`
      ),
    ];
    res
      .set('Cache-Control', 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400')
      .type('application/xml')
      .send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`);
  });

  // Standard Multi-Language RSS 2.0 Feeds for Pinterest / Buffer / Postiz / n8n / Blogger auto-syndication
  const serveRssFeed = (req: Request, res: Response, forcedLang?: Lang) => {
    const store = ensureStore();
    const baseUrl = getBaseUrl(req);
    const queryLang = typeof req.query.lang === 'string' ? req.query.lang.trim() : '';
    const filterLang: Lang | null =
      forcedLang ||
      (queryLang === 'zh-TW' || queryLang === 'zh-CN' || queryLang === 'ja-JP' ? queryLang : null);

    const items = store.articles
      .filter((a) => a.status === 'published' && (!filterLang || a.lang === filterLang))
      .slice(0, 40);

    const feedTitle =
      filterLang === 'ja-JP'
        ? '時猫観象 TOKINEKO — 四柱推命 × 紫微斗数コラム'
        : filterLang === 'zh-CN'
          ? '时猫观象 TOKINEKO — 每日干支与命理科普专栏'
          : '時猫觀象 TOKINEKO — 每日干支與八字紫微專欄';
    const feedLang = filterLang === 'ja-JP' ? 'ja' : filterLang === 'zh-CN' ? 'zh-CN' : 'zh-TW';
    const selfUrl = `${baseUrl}${req.originalUrl}`;

    const itemsXml = items
      .map((a) => {
        const link = `${baseUrl}/article/${encodeURIComponent(a.slug)}`;
        const pubDate = new Date(a.createdAt || a.updatedAt).toUTCString();
        const desc = a.seoDescription || a.excerpt || a.content.slice(0, 220);
        return [
          '  <item>',
          `    <title>${escapeXml(a.title)}</title>`,
          `    <link>${escapeXml(link)}</link>`,
          `    <guid isPermaLink="true">${escapeXml(link)}</guid>`,
          `    <pubDate>${escapeXml(pubDate)}</pubDate>`,
          `    <category>${escapeXml(a.category || '觀象專欄')}</category>`,
          `    <description>${escapeXml(desc)}</description>`,
          '  </item>',
        ].join('\n');
      })
      .join('\n');

    const rssXml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
  <title>${escapeXml(feedTitle)}</title>
  <link>${escapeXml(baseUrl)}</link>
  <description>${escapeXml(store.settings.brandSub || '子平八字 × 紫微斗數合參 · 每日觀象專欄')}</description>
  <language>${feedLang}</language>
  <atom:link href="${escapeXml(selfUrl)}" rel="self" type="application/rss+xml" />
  <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${itemsXml}
</channel>
</rss>`;

    res
      .set('Cache-Control', 'public, max-age=1800, s-maxage=1800, stale-while-revalidate=3600')
      .type('application/rss+xml; charset=utf-8')
      .send(rssXml);
  };

  app.get('/rss.xml', (req, res) => serveRssFeed(req, res));
  app.get('/rss-tw.xml', (req, res) => serveRssFeed(req, res, 'zh-TW'));
  app.get('/rss-cn.xml', (req, res) => serveRssFeed(req, res, 'zh-CN'));
  app.get('/rss-jp.xml', (req, res) => serveRssFeed(req, res, 'ja-JP'));

  const getEffectiveIndexNowKey = (store: CmsStoreData): string => {
    const envKey = (process.env.INDEXNOW_KEY || '').trim();
    if (envKey && /^[a-zA-Z0-9-]{8,128}$/.test(envKey)) return envKey;
    return store.seoAuto.indexNowKey;
  };

  const pingIndexNow = async (
    baseUrl: string,
    urlList: string[]
  ): Promise<{ ok: boolean; statusCode?: number; message: string; submittedCount: number }> => {
    const store = ensureStore();
    const key = getEffectiveIndexNowKey(store);
    const cleanUrls = Array.from(new Set(urlList.filter(Boolean))).slice(0, 100);
    if (cleanUrls.length === 0) {
      return { ok: false, message: '沒有可推送的公開網址', submittedCount: 0 };
    }
    let parsedHost = '';
    try {
      const u = new URL(baseUrl);
      parsedHost = u.hostname;
    } catch {
      return { ok: false, message: '站點網址格式異常', submittedCount: 0 };
    }
    if (!parsedHost || parsedHost === 'localhost' || parsedHost === '127.0.0.1' || parsedHost.endsWith('.local')) {
      const msg = `本地開發域名 (${parsedHost}) 略過外部 IndexNow 推送；部署至正式域名後會自動推送`;
      store.seoAuto.lastIndexNowAt = new Date().toISOString();
      store.seoAuto.lastIndexNowStatus = msg;
      writeStore(store);
      return { ok: false, message: msg, submittedCount: cleanUrls.length };
    }
    try {
      const resp = await fetch('https://api.indexnow.org/indexnow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: JSON.stringify({
          host: parsedHost,
          key,
          keyLocation: `${baseUrl.replace(/\/$/, '')}/${key}.txt`,
          urlList: cleanUrls,
        }),
        signal: AbortSignal.timeout(8000),
      });
      const ok = resp.status === 200 || resp.status === 202;
      const msg = ok
        ? `IndexNow 已受理 ${cleanUrls.length} 個網址（HTTP ${resp.status}）`
        : `IndexNow 回傳 HTTP ${resp.status}`;
      store.seoAuto.lastIndexNowAt = new Date().toISOString();
      store.seoAuto.lastIndexNowStatus = msg;
      writeStore(store);
      return { ok, statusCode: resp.status, message: msg, submittedCount: cleanUrls.length };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'IndexNow 連線逾時';
      store.seoAuto.lastIndexNowAt = new Date().toISOString();
      store.seoAuto.lastIndexNowStatus = `推送失敗：${msg}`;
      writeStore(store);
      return { ok: false, message: msg, submittedCount: cleanUrls.length };
    }
  };

  // IndexNow ownership verification text file (`/{key}.txt`)
  app.get('/:keyFile.txt', (req, res, next) => {
    const store = ensureStore();
    const expected = getEffectiveIndexNowKey(store);
    if (req.params.keyFile === expected) {
      res.type('text/plain; charset=utf-8').send(expected);
      return;
    }
    next();
  });

  // Baidu Webmaster file verification route (serves exact public/dist baidu_verify_*.html first, with env fallback)
  const hasStaticBaiduVerifyFile = (): boolean => {
    for (const dir of [path.resolve(process.cwd(), 'dist'), path.resolve(process.cwd(), 'public')]) {
      try {
        if (fs.existsSync(dir) && fs.readdirSync(dir).some((f) => /^baidu_verify_[A-Za-z0-9_-]+\.html$/.test(f))) {
          return true;
        }
      } catch {
        // ignore missing directory
      }
    }
    return false;
  };

  app.get(/^\/baidu_verify_([A-Za-z0-9_-]{4,80})\.html$/, (req, res) => {
    const rawCode = String(req.params[0] || '').trim();
    const fileName = `baidu_verify_${rawCode}.html`;
    for (const dir of [path.resolve(process.cwd(), 'dist'), path.resolve(process.cwd(), 'public')]) {
      const candidate = path.join(dir, fileName);
      if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
        const content = fs.readFileSync(candidate, 'utf8').trim();
        res.set('Cache-Control', 'no-cache').type('text/html; charset=utf-8').send(content);
        return;
      }
    }
    const envVerify = (process.env.BAIDU_SITE_VERIFICATION || '').trim();
    if (envVerify && (rawCode === envVerify || rawCode === `codeva-${envVerify}` || `codeva-${rawCode}` === envVerify)) {
      res.type('text/plain').send(envVerify);
      return;
    }
    res.status(404).send('Not found');
  });

  app.get('/robots.txt', (req, res) => {
    const baseUrl = getBaseUrl(req);
    res
      .set('Cache-Control', 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400')
      .type('text/plain')
      .send(
        [
          'User-agent: *',
          'Allow: /',
          'Disallow: /admin',
          'Disallow: /api/',
          'Disallow: /me',
          'Disallow: /c/',
          `Sitemap: ${baseUrl}/sitemap.xml`,
          `Sitemap: ${baseUrl}/sitemap-baidu.xml`,
          '',
        ].join('\n')
      );
  });

  // ========================
  // Baidu Search Indexing Push Helper (http://data.zz.baidu.com/urls)
  // ========================
  function resolveBaiduPushSite(baseUrl: string): string {
    const rawSite = (process.env.BAIDU_PUSH_SITE || '').trim() || (process.env.APP_DOMAIN || '').trim();
    if (rawSite) {
      const cleaned = rawSite.replace(/\/+$/, '');
      if (/^https?:\/\//i.test(cleaned)) return cleaned;
      return `https://${cleaned}`;
    }
    try {
      return new URL(baseUrl).origin;
    } catch {
      return baseUrl.replace(/\/+$/, '');
    }
  }

  async function pushUrlsToBaidu(baseUrl: string, urls: string[]): Promise<{
    ok: boolean;
    configured: boolean;
    site?: string;
    pushedCount?: number;
    success?: number;
    remain?: number;
    notSameSite?: string[];
    notValid?: string[];
    quotaFallbackUsed?: boolean;
    error?: string;
  }> {
    const token = (process.env.BAIDU_PUSH_TOKEN || '').trim();
    const siteParam = resolveBaiduPushSite(baseUrl);
    if (!token) {
      return { ok: false, configured: false, site: siteParam, error: 'BAIDU_PUSH_TOKEN 未配置，請在 VPS 的 .env 加入後重建容器' };
    }

    // Rewrite every URL's origin to strictly match siteParam (prevents Baidu not_same_site errors)
    const normalizedUrls = Array.from(
      new Set(
        urls
          .map((u) => {
            try {
              const parsed = new URL(u);
              return `${siteParam}${parsed.pathname}${parsed.search}`;
            } catch {
              return u.startsWith('/') ? `${siteParam}${u}` : u;
            }
          })
          .filter((u) => /^https?:\/\//i.test(u))
      )
    );

    if (normalizedUrls.length === 0) {
      return { ok: false, configured: true, site: siteParam, error: '沒有可推送的有效 URL' };
    }

    // Baidu official endpoint expects raw site=https://domain.com (NOT percent-encoded https%3A%2F%2F...)
    const endpoint = `http://data.zz.baidu.com/urls?site=${siteParam}&token=${encodeURIComponent(token)}`;

    const sendBatch = async (batch: string[]) => {
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'text/plain',
          'User-Agent': 'curl/7.88.1',
        },
        body: batch.join('\n'),
        signal: AbortSignal.timeout(12000),
      });
      const rawText = await resp.text();
      let json: {
        success?: number;
        remain?: number;
        not_same_site?: string[];
        not_valid?: string[];
        message?: string;
        error?: number;
      } = {};
      try {
        json = JSON.parse(rawText);
      } catch {
        // Baidu occasionally returns non-JSON on gateway/network errors
      }
      return { resp, rawText, json };
    };

    try {
      let batch = normalizedUrls;
      let quotaFallbackUsed = false;
      let { resp, rawText, json } = await sendBatch(batch);

      // New sites on Baidu Search Console often have a strict 10 URLs/day quota.
      // If full-site push hits "over quota", automatically retry with top 10 priority URLs.
      if (!resp.ok && /over quota/i.test(json.message || rawText) && batch.length > 10) {
        batch = normalizedUrls.slice(0, 10);
        quotaFallbackUsed = true;
        ({ resp, rawText, json } = await sendBatch(batch));
      }

      if (!resp.ok) {
        const msg = json.message || rawText.slice(0, 160) || `HTTP_${resp.status}`;
        const friendlyHint = /site error/i.test(msg)
          ? `（百度站點域名不符：目前送出 ${siteParam}，請確認與百度站長平台登記的 http/https 與 www 一致，可在 .env 設 BAIDU_PUSH_SITE）`
          : /token is not valid/i.test(msg)
            ? '（Token 無效，請核對百度「普通收錄 → API提交」中的 token）'
            : /over quota/i.test(msg)
              ? '（今日百度推送配額已用完，新站通常每日限 10 條，請明日再試）'
              : '';
        return {
          ok: false,
          configured: true,
          site: siteParam,
          error: `${msg}${friendlyHint}`,
        };
      }

      return {
        ok: true,
        configured: true,
        site: siteParam,
        pushedCount: batch.length,
        success: json.success ?? 0,
        remain: json.remain,
        notSameSite: json.not_same_site,
        notValid: json.not_valid,
        quotaFallbackUsed,
      };
    } catch (err) {
      return {
        ok: false,
        configured: true,
        site: siteParam,
        error: err instanceof Error ? err.message : 'Network error',
      };
    }
  }

  app.get('/api/admin/seo/baidu-status', requireAdmin, (req, res) => {
    const baseUrl = getBaseUrl(req);
    const store = ensureStore();
    const cnCount = store.articles.filter((a) => a.status === 'published' && a.lang === 'zh-CN').length;
    res.json({
      verifyConfigured: Boolean((process.env.BAIDU_SITE_VERIFICATION || '').trim()) || hasStaticBaiduVerifyFile(),
      pushConfigured: Boolean((process.env.BAIDU_PUSH_TOKEN || '').trim()),
      tongjiConfigured: Boolean((process.env.BAIDU_TONGJI_ID || '').trim()),
      site: resolveBaiduPushSite(baseUrl),
      sitemapUrl: `${baseUrl}/sitemap-baidu.xml`,
      cnArticleCount: cnCount,
    });
  });

  app.post('/api/admin/seo/baidu-push', requireAdmin, async (req, res) => {
    const store = ensureStore();
    const baseUrl = getBaseUrl(req);
    const bioSlug = sanitizeVanitySlug(store.bioPage.slug);
    const cnArticles = store.articles
      .filter((a) => a.status === 'published' && a.lang === 'zh-CN')
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .map((a) => `${baseUrl}/article/${encodeURIComponent(a.slug)}`);
    // Put highest-priority core pages + latest CN articles first so a 10-URL new-site quota pushes the best pages
    const allUrls = [
      `${baseUrl}/`,
      `${baseUrl}/ziwei`,
      `${baseUrl}/palm`,
      `${baseUrl}/compatibility`,
      `${baseUrl}/articles`,
      `${baseUrl}/wiki`,
      ...cnArticles.slice(0, 4),
      `${baseUrl}/daily`,
      `${baseUrl}/about`,
      `${baseUrl}/${bioSlug}`,
      ...cnArticles.slice(4),
      ...WIKI_TOPICS.map((t) => `${baseUrl}/wiki/${encodeURIComponent(t.slug)}`),
    ];
    const requestedLimit = typeof req.body?.limit === 'number' && req.body.limit > 0 ? Math.min(2000, Math.floor(req.body.limit)) : allUrls.length;
    const result = await pushUrlsToBaidu(baseUrl, allUrls.slice(0, requestedLimit));
    res.status(result.ok ? 200 : result.configured ? 502 : 400).json(result);
  });

  // ========================
  // Admin Auth & First-Run Setup
  // ========================
  app.get('/api/admin/status', (req, res) => {
    const store = ensureStore();
    const envPass = (process.env.ADMIN_PASSWORD || '').trim();
    const mode = envPass ? 'env' : store.adminHash ? 'claimed' : IS_PROD ? 'unconfigured' : 'needs_setup';
    const authenticated = verifyToken(extractBearer(req));
    res.json({ mode, authenticated });
  });

  app.post('/api/admin/setup', (req, res) => {
    if (IS_PROD) {
      res.status(403).json({ error: 'Configure ADMIN_PASSWORD on the server' });
      return;
    }
    const envPass = (process.env.ADMIN_PASSWORD || '').trim();
    const store = ensureStore();
    if (envPass || store.adminHash) {
      res.status(409).json({ error: 'Admin password already configured' });
      return;
    }
    const password = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 6 and 128 characters' });
      return;
    }
    store.adminHash = hashPassword(password);
    writeStore(store);
    res.json({ token: signToken(), mode: 'claimed' });
  });

  app.post('/api/admin/login', (req, res) => {
    const password = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
    if (!password) {
      res.status(400).json({ error: 'Password required' });
      return;
    }
    const envPass = (process.env.ADMIN_PASSWORD || '').trim();
    const store = ensureStore();

    let ok = false;
    if (envPass) {
      ok = safeEqualStrings(password, envPass);
    } else if (store.adminHash) {
      ok = verifyPasswordHash(password, store.adminHash);
    } else {
      res.status(400).json({ error: 'Admin setup required first' });
      return;
    }

    if (!ok) {
      res.status(401).json({ error: 'Invalid admin password' });
      return;
    }
    res.json({ token: signToken() });
  });

  // ========================
  // Protected Admin CMS Routes
  // ========================
  app.get('/api/admin/articles', requireAdmin, (_req, res) => {
    const store = ensureStore();
    const sorted = [...store.articles].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    res.json({ articles: sorted });
  });

  app.post('/api/admin/articles', requireAdmin, (req, res) => {
    const store = ensureStore();
    const body = req.body || {};
    const title = String(body.title || '').trim().slice(0, 160);
    const content = String(body.content || '').trim().slice(0, 50000);
    if (!title || !content) {
      res.status(400).json({ error: 'Title and content are required' });
      return;
    }

    const rawSlug = sanitizeSlug(body.slug) || `article-${Date.now()}`;
    const slug = store.articles.some((a) => a.slug === rawSlug) ? `${rawSlug}-${Date.now().toString().slice(-4)}` : rawSlug;
    const lang = body.lang === 'zh-TW' || body.lang === 'ja-JP' ? body.lang : 'zh-CN';
    const status = body.status === 'draft' ? 'draft' : 'published';
    const keywords = Array.isArray(body.keywords)
      ? body.keywords.map((k: unknown) => String(k).trim()).filter(Boolean).slice(0, 12)
      : String(body.keywords || '')
          .split(/[,，、]/)
          .map((k) => k.trim())
          .filter(Boolean)
          .slice(0, 12);

    const now = new Date().toISOString();
    const article: CmsArticle = {
      id: `art-${crypto.randomBytes(4).toString('hex')}`,
      slug,
      lang,
      category: String(body.category || '命理專欄').trim().slice(0, 40),
      title,
      excerpt: String(body.excerpt || content.slice(0, 120)).trim().slice(0, 300),
      content,
      seoTitle: String(body.seoTitle || `${title}｜時猫觀象`).trim().slice(0, 160),
      seoDescription: String(body.seoDescription || body.excerpt || content.slice(0, 150)).trim().slice(0, 300),
      keywords,
      status,
      createdAt: now,
      updatedAt: now,
    };

    store.articles.unshift(article);
    writeStore(store);
    if (article.status === 'published') {
      const baseUrl = getBaseUrl(req);
      const articleUrl = `${baseUrl}${localizedPath(article.lang, `/article/${encodeURIComponent(article.slug)}`)}`;
      void pingIndexNow(baseUrl, [articleUrl, `${baseUrl}/articles`]);
      if (article.lang === 'zh-CN') {
        void pushUrlsToBaidu(baseUrl, [`${baseUrl}/article/${encodeURIComponent(article.slug)}`]);
      }
    }
    res.status(201).json({ article });
  });

  app.put('/api/admin/articles/:id', requireAdmin, (req, res) => {
    const store = ensureStore();
    const idx = store.articles.findIndex((a) => a.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Article not found' });
      return;
    }

    const body = req.body || {};
    const existing = store.articles[idx];
    const title = String(body.title ?? existing.title).trim().slice(0, 160);
    const content = String(body.content ?? existing.content).trim().slice(0, 50000);
    if (!title || !content) {
      res.status(400).json({ error: 'Title and content are required' });
      return;
    }

    const nextSlug = sanitizeSlug(body.slug ?? existing.slug) || existing.slug;
    const duplicate = store.articles.some((a) => a.slug === nextSlug && a.id !== existing.id);
    if (duplicate) {
      res.status(409).json({ error: 'Slug already exists' });
      return;
    }

    const keywords = Array.isArray(body.keywords)
      ? body.keywords.map((k: unknown) => String(k).trim()).filter(Boolean).slice(0, 12)
      : typeof body.keywords === 'string'
        ? body.keywords
            .split(/[,，、]/)
            .map((k: string) => k.trim())
            .filter(Boolean)
            .slice(0, 12)
        : existing.keywords;

    const updated: CmsArticle = {
      ...existing,
      slug: nextSlug,
      lang: body.lang === 'zh-CN' || body.lang === 'ja-JP' || body.lang === 'zh-TW' ? body.lang : existing.lang,
      category: String(body.category ?? existing.category).trim().slice(0, 40),
      title,
      excerpt: String(body.excerpt ?? existing.excerpt).trim().slice(0, 300),
      content,
      seoTitle: String(body.seoTitle ?? existing.seoTitle).trim().slice(0, 160),
      seoDescription: String(body.seoDescription ?? existing.seoDescription).trim().slice(0, 300),
      keywords,
      status: body.status === 'draft' ? 'draft' : 'published',
      updatedAt: new Date().toISOString(),
    };

    store.articles[idx] = updated;
    writeStore(store);
    if (updated.status === 'published') {
      const baseUrl = getBaseUrl(req);
      const articleUrl = `${baseUrl}${localizedPath(updated.lang, `/article/${encodeURIComponent(updated.slug)}`)}`;
      void pingIndexNow(baseUrl, [articleUrl]);
    }
    res.json({ article: updated });
  });

  app.delete('/api/admin/articles/:id', requireAdmin, (req, res) => {
    const store = ensureStore();
    const before = store.articles.length;
    store.articles = store.articles.filter((a) => a.id !== req.params.id);
    if (store.articles.length === before) {
      res.status(404).json({ error: 'Article not found' });
      return;
    }
    writeStore(store);
    res.json({ ok: true });
  });

  app.put('/api/admin/settings', requireAdmin, (req, res) => {
    const store = ensureStore();
    const body = req.body || {};
    const next: SiteSettings = {
      brandName: String(body.brandName ?? store.settings.brandName).trim().slice(0, 40) || '時猫觀象',
      brandSub: String(body.brandSub ?? store.settings.brandSub).trim().slice(0, 60),
      announcementText: String(body.announcementText ?? store.settings.announcementText).trim().slice(0, 140),
      heroLine1: String(body.heroLine1 ?? store.settings.heroLine1).trim().slice(0, 40),
      heroLine2: String(body.heroLine2 ?? store.settings.heroLine2).trim().slice(0, 40),
      heroLead: String(body.heroLead ?? store.settings.heroLead).trim().slice(0, 260),
      conciergeWelcome: String(body.conciergeWelcome ?? store.settings.conciergeWelcome).trim().slice(0, 260),
      hoursNote: String(body.hoursNote ?? store.settings.hoursNote).trim().slice(0, 140),
      disclaimerText: String(body.disclaimerText ?? store.settings.disclaimerText).trim().slice(0, 240),
      lineHandle: String(body.lineHandle ?? store.settings.lineHandle).trim().slice(0, 60),
      lineQrUrl: sanitizeUrl(body.lineQrUrl, ''),
      wechatHandle: String(body.wechatHandle ?? store.settings.wechatHandle).trim().slice(0, 60),
      wechatQrUrl: sanitizeUrl(body.wechatQrUrl, ''),
      threadsUrl: sanitizeUrl(body.threadsUrl, store.settings.threadsUrl),
      instagramUrl: sanitizeUrl(body.instagramUrl, store.settings.instagramUrl),
      xUrl: sanitizeUrl(body.xUrl, store.settings.xUrl),
      xiaohongshuUrl: sanitizeUrl(body.xiaohongshuUrl, ''),
      douyinUrl: sanitizeUrl(body.douyinUrl, ''),
      linktreeUrl: sanitizeUrl(body.linktreeUrl, store.settings.linktreeUrl),
      priceCompatTw: String(body.priceCompatTw ?? store.settings.priceCompatTw).trim().slice(0, 30),
      priceMasterTw: String(body.priceMasterTw ?? store.settings.priceMasterTw).trim().slice(0, 30),
      priceCompatCn: String(body.priceCompatCn ?? store.settings.priceCompatCn).trim().slice(0, 30),
      priceMasterCn: String(body.priceMasterCn ?? store.settings.priceMasterCn).trim().slice(0, 30),
      priceCompatJp: String(body.priceCompatJp ?? store.settings.priceCompatJp).trim().slice(0, 30),
      priceMasterJp: String(body.priceMasterJp ?? store.settings.priceMasterJp).trim().slice(0, 30),
      pricePalmTw: String(body.pricePalmTw ?? store.settings.pricePalmTw ?? 'NT$ 99').trim().slice(0, 30),
      pricePalmCn: String(body.pricePalmCn ?? store.settings.pricePalmCn ?? '¥ 19.9').trim().slice(0, 30),
      pricePalmJp: String(body.pricePalmJp ?? store.settings.pricePalmJp ?? '¥ 450').trim().slice(0, 30),
      palmCheckoutUrl: sanitizeUrl(body.palmCheckoutUrl, ''),
    };
    store.settings = next;
    writeStore(store);
    res.json({ settings: next, publicSettings: publicSettings(next) });
  });

  app.put('/api/admin/links', requireAdmin, (req, res) => {
    const store = ensureStore();
    const body = req.body || {};
    const allowedTargets: BioLinkTarget[] = [
      'single',
      'compatibility',
      'master',
      'articles',
      'qr',
      'external',
    ];

    const rawLinks = Array.isArray(body.links) ? body.links : store.bioPage.links;
    const sanitizedLinks: BioLinkItem[] = rawLinks
      .slice(0, 20)
      .map((item: Partial<BioLinkItem>, index: number) => {
        const target: BioLinkTarget = allowedTargets.includes(item.target as BioLinkTarget)
          ? (item.target as BioLinkTarget)
          : 'external';
        const safeUrl = target === 'external' ? sanitizeUrl(item.url, '') : '';
        return {
          id:
            typeof item.id === 'string' && item.id.trim()
              ? item.id.trim().slice(0, 48)
              : `bio-${Date.now()}-${index}`,
          title: String(item.title || '').trim().slice(0, 80),
          subtitle: String(item.subtitle || '').trim().slice(0, 140),
          badge: String(item.badge || '').trim().slice(0, 24) || undefined,
          target,
          url: safeUrl || undefined,
          featured: Boolean(item.featured),
          enabled: item.enabled !== false,
        };
      })
      .filter((item: BioLinkItem) => item.title.length > 0 && (item.target !== 'external' || Boolean(item.url)));

    const nextBio: BioPageConfig = {
      slug: sanitizeVanitySlug(body.slug ?? store.bioPage.slug),
      displayName: String(body.displayName ?? store.bioPage.displayName).trim().slice(0, 60) || '時猫觀象 TOKINEKO',
      handle: String(body.handle ?? store.bioPage.handle).trim().slice(0, 48) || '@tokineko_ai',
      tagline: String(body.tagline ?? store.bioPage.tagline).trim().slice(0, 180),
      showDailyFortune: body.showDailyFortune !== false,
      showQrCard: body.showQrCard !== false,
      links: sanitizedLinks,
    };

    store.bioPage = nextBio;
    writeStore(store);
    res.json({ bioPage: nextBio });
  });

  app.get('/api/admin/analytics', requireAdmin, (_req, res) => {
    const store = ensureStore();
    res.json({ analytics: store.analytics, bioPage: store.bioPage });
  });

  app.post('/api/admin/analytics/reset', requireAdmin, (_req, res) => {
    const store = ensureStore();
    store.analytics = createEmptyAnalytics();
    writeStore(store);
    res.json({ analytics: store.analytics });
  });

  // ========================
  // Admin n8n Automation Key Management
  // ========================
  const buildAutomationStatus = (store: CmsStoreData): AutomationStatus => {
    const envKey = (process.env.N8N_API_KEY || '').trim();
    const difyConfigured = Boolean(
      isSafeOutboundAgentUrl(process.env.DIFY_API_URL || '') && (process.env.DIFY_API_KEY || '').trim()
    );
    const n8nChatConfigured = Boolean(isSafeOutboundAgentUrl(process.env.N8N_CHAT_WEBHOOK_URL || ''));
    const bookingWebhookConfigured = Boolean(isSafeOutboundAgentUrl(process.env.N8N_BOOKING_WEBHOOK_URL || ''));
    const telegramConfigured = isTelegramConfigured();
    const qwenConfigured = isQwenConfigured();

    const baseStatus = {
      lastUsedAt: store.automation.lastUsedAt,
      totalPublished: store.automation.totalPublished,
      difyConfigured,
      n8nChatConfigured,
      bookingWebhookConfigured,
      telegramConfigured,
      geminiConfigured: qwenConfigured,
      qwenConfigured,
      indexNowKey: getEffectiveIndexNowKey(store),
      lastIndexNowAt: store.seoAuto.lastIndexNowAt,
      lastIndexNowStatus: store.seoAuto.lastIndexNowStatus,
      scheduler: store.scheduler,
    };

    if (envKey) {
      return {
        configured: true,
        source: 'env',
        keyPrefix: `${envKey.slice(0, 6)}••••`,
        createdAt: store.automation.createdAt,
        ...baseStatus,
      };
    }
    if (store.automation.keyHash) {
      return {
        configured: true,
        source: 'generated',
        keyPrefix: store.automation.keyPrefix,
        createdAt: store.automation.createdAt,
        ...baseStatus,
      };
    }
    return {
      configured: false,
      source: 'none',
      keyPrefix: '',
      createdAt: null,
      ...baseStatus,
    };
  };

  app.get('/api/admin/automation', requireAdmin, (_req, res) => {
    const store = ensureStore();
    res.json({ status: buildAutomationStatus(store) });
  });

  app.post('/api/admin/automation/key', requireAdmin, (_req, res) => {
    const store = ensureStore();
    const rawKey = `tk_live_${crypto.randomBytes(24).toString('hex')}`;
    const now = new Date().toISOString();
    store.automation = {
      ...store.automation,
      keyHash: sha256Hex(rawKey),
      keyPrefix: `${rawKey.slice(0, 14)}••••`,
      createdAt: now,
    };
    writeStore(store);
    // Plaintext key is returned ONCE upon generation and never persisted unhashed
    res.json({ apiKey: rawKey, status: buildAutomationStatus(store) });
  });

  app.delete('/api/admin/automation/key', requireAdmin, (_req, res) => {
    const store = ensureStore();
    store.automation = {
      ...store.automation,
      keyHash: null,
      keyPrefix: '',
      createdAt: null,
    };
    writeStore(store);
    res.json({ status: buildAutomationStatus(store) });
  });

  // Admin: Live Test Push Notification (Telegram Bot + Webhook/n8n)
  app.post('/api/admin/automation/test-push', requireAdmin, async (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const mode = body.mode === 'custom' ? 'custom' : 'booking_sample';
    const customTitle = String(body.title || '').trim().slice(0, 120);
    const customMessage = String(body.message || '').trim().slice(0, 2800);

    const sampleRef = `TK-TEST-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const title =
      mode === 'custom' && customTitle
        ? customTitle
        : mode === 'custom'
          ? '🐾 時猫觀象 · 測試推播通知'
          : `🐾 時猫觀象 · 新預約通知測試（${sampleRef}）`;

    const text =
      mode === 'custom' && customMessage
        ? customMessage
        : [
            `預約編號：${sampleRef}`,
            `服務項目：大師八卷精批全書（測試單）`,
            `客戶稱呼：林小姐（測試）`,
            `聯繫方式：LINE / @tokineko_test`,
            `附帶命盤：1995-08-16 14:30｜乙亥 申月 丙午 乙未｜紫微命宮：天機太陰`,
            `諮詢備註：這是一則由後台發出的即時推播測試訊息，確認手機端能正常接收。`,
          ].join('\n');

    const safeWebhookUrl = isSafeOutboundAgentUrl(process.env.N8N_BOOKING_WEBHOOK_URL || '');
    const webhookToken = (process.env.N8N_BOOKING_WEBHOOK_TOKEN || '').trim();

    const sampleCreatedIso = new Date().toISOString();
    const sampleBooking: ConsultationBooking = {
      id: `bk-test-${crypto.randomBytes(3).toString('hex')}`,
      referenceCode: sampleRef,
      name: '林小姐（測試）',
      contactChannel: 'line',
      contactValue: '@tokineko_test',
      serviceType: 'master_report',
      question:
        mode === 'custom' && customMessage
          ? customMessage
          : '這是一則由後台發出的即時推播測試訊息，確認 Google Sheets 與手機端皆能正常接收。',
      lang: 'zh-TW',
      status: 'new',
      adminNote: '',
      chartSnapshot: {
        solarDate: '1995-08-16 14:30',
        lunarDate: '乙亥年 七月 廿一日',
        cityLabel: '台北市',
        gender: 'female',
        pillarsText: '乙亥 甲申 丙午 乙未',
        dayMaster: '丙火',
        strengthLabel: '身旺',
        ziweiMing: '天機、太陰',
        fiveElementsClass: '水二局',
        shenSha: ['天乙貴人', '文昌'],
        promptSummary: '1995-08-16 14:30｜乙亥 甲申 丙午 乙未｜紫微命宮：天機、太陰',
      },
      webhookDispatched: false,
      createdAt: sampleCreatedIso,
      updatedAt: sampleCreatedIso,
    };

    const result = await dispatchPushNotification({
      title,
      text,
      event: mode === 'custom' ? 'tokineko.push.test_custom' : 'tokineko.booking.test',
      payload: {
        isTest: true,
        booking: sampleBooking,
        sheetRow: buildBookingSheetRow(sampleBooking, '', true),
      },
      safeWebhookUrl,
      webhookToken,
    });

    res.json({ result });
  });

  // Admin: Built-In Social Post Auto-Generator (Gemini + Real Daily Gan-Zhi)
  app.get('/api/admin/automation/social-posts', requireAdmin, (_req, res) => {
    const store = ensureStore();
    res.json({ batches: store.socialPosts });
  });

  app.post('/api/admin/automation/generate-posts', requireAdmin, async (req, res) => {
    try {
      const store = ensureStore();
      const input = sanitizeSocialPostInput((req.body || {}) as Record<string, unknown>);
      const batch = await generateDailySocialPosts({
        lang: input.lang,
        theme: input.theme,
        tone: input.tone,
        customTopic: input.customTopic,
        platforms: input.platforms,
        baseUrl: getBaseUrl(req),
        bioSlug: sanitizeVanitySlug(store.bioPage.slug),
      });

      let pushResult = null;
      if (input.autoPush) {
        const safeWebhookUrl = isSafeOutboundAgentUrl(process.env.N8N_BOOKING_WEBHOOK_URL || '');
        const webhookToken = (process.env.N8N_BOOKING_WEBHOOK_TOKEN || '').trim();
        pushResult = await dispatchPushNotification({
          title: `🐾 時猫觀象 · 今日自動推文包（${batch.date}）`,
          text: formatSocialBatchForPush(batch),
          event: 'tokineko.social_posts.generated',
          payload: { batch },
          safeWebhookUrl,
          webhookToken,
        });
        if (pushResult.ok) {
          batch.pushedAt = pushResult.sentAt;
        }
      }

      store.socialPosts.unshift(batch);
      if (store.socialPosts.length > 30) {
        store.socialPosts = store.socialPosts.slice(0, 30);
      }
      writeStore(store);

      res.status(201).json({
        ok: true,
        batch,
        batches: store.socialPosts,
        pushResult,
      });
    } catch (err) {
      const mapped = formatTrendApiError(err);
      res.status(mapped.status).json({ error: mapped.error });
    }
  });

  app.post('/api/admin/automation/social-posts/:id/push', requireAdmin, async (req, res) => {
    const store = ensureStore();
    const batch = store.socialPosts.find((b) => b.id === req.params.id);
    if (!batch) {
      res.status(404).json({ error: '找不到該推文批次' });
      return;
    }
    const body = (req.body || {}) as Record<string, unknown>;
    const singlePlatform = typeof body.platform === 'string' ? body.platform.trim() : '';
    const singlePost = singlePlatform
      ? batch.posts.find((p) => p.platform === singlePlatform)
      : undefined;

    const text = singlePost
      ? [
          `【${singlePost.platform.toUpperCase()}】${singlePost.title}`,
          singlePost.body,
          singlePost.ctaLine ? `👉 ${singlePost.ctaLine}` : '',
          singlePost.hashtags.map((h) => `#${h}`).join(' '),
        ]
          .filter(Boolean)
          .join('\n')
      : formatSocialBatchForPush(batch);

    const safeWebhookUrl = isSafeOutboundAgentUrl(process.env.N8N_BOOKING_WEBHOOK_URL || '');
    const webhookToken = (process.env.N8N_BOOKING_WEBHOOK_TOKEN || '').trim();

    const result = await dispatchPushNotification({
      title: singlePost
        ? `🐾 時猫觀象推文（${singlePost.platform.toUpperCase()} · ${batch.date}）`
        : `🐾 時猫觀象 · 自動推文包（${batch.date}）`,
      text,
      event: 'tokineko.social_posts.pushed',
      payload: {
        batchId: batch.id,
        platform: singlePost?.platform || 'all',
        batch,
        publishMap: buildSocialPublishMap(batch),
      },
      safeWebhookUrl,
      webhookToken,
    });

    if (result.ok) {
      batch.pushedAt = result.sentAt;
      writeStore(store);
    }

    res.json({ result, batches: store.socialPosts });
  });

  app.delete('/api/admin/automation/social-posts/:id', requireAdmin, (req, res) => {
    const store = ensureStore();
    const idx = store.socialPosts.findIndex((b) => b.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: '找不到該推文批次' });
      return;
    }
    store.socialPosts.splice(idx, 1);
    writeStore(store);
    res.json({ ok: true, batches: store.socialPosts });
  });

  // Admin: One-Click IndexNow Push (Bing / Yandex / Seznam instant crawling)
  app.post('/api/admin/seo/indexnow-push', requireAdmin, async (req, res) => {
    const store = ensureStore();
    const baseUrl = getBaseUrl(req);
    const bioSlug = sanitizeVanitySlug(store.bioPage.slug);
    const urls = [
      `${baseUrl}/`,
      `${baseUrl}/tw`,
      `${baseUrl}/jp`,
      `${baseUrl}/ziwei`,
      `${baseUrl}/palm`,
      `${baseUrl}/compatibility`,
      `${baseUrl}/daily`,
      `${baseUrl}/articles`,
      `${baseUrl}/wiki`,
      `${baseUrl}/zh-TW/wiki`,
      `${baseUrl}/ja/wiki`,
      `${baseUrl}/${bioSlug}`,
      ...WIKI_TOPICS.slice(0, 24).map((t) => `${baseUrl}/wiki/${encodeURIComponent(t.slug)}`),
      ...store.articles
        .filter((a) => a.status === 'published')
        .slice(0, 60)
        .map((a) => `${baseUrl}${localizedPath(a.lang, `/article/${encodeURIComponent(a.slug)}`)}`),
    ];
    const result = await pingIndexNow(baseUrl, urls);
    const refreshed = ensureStore();
    res.json({ result, status: buildAutomationStatus(refreshed) });
  });

  // Built-In Daily SEO & Auto-Post Scheduler (Zero n8n Required)
  let dailyJobRunning = false;
  const runDailySeoAutomationJob = async (
    baseUrl: string,
    manual = false
  ): Promise<{
    ok: boolean;
    summary: string;
    article: CmsArticle | null;
    batch: SocialPostBatchRecord | null;
    indexNowMessage: string;
    pushOk: boolean;
  }> => {
    if (dailyJobRunning) {
      return {
        ok: false,
        summary: '每日自動化任務正在執行中，請稍候再試',
        article: null,
        batch: null,
        indexNowMessage: '',
        pushOk: false,
      };
    }
    dailyJobRunning = true;
    const astro = buildDailyAstronomicalContext();
    let createdArticle: CmsArticle | null = null;
    let createdBatch: SocialPostBatchRecord | null = null;
    let indexNowMessage = '';
    let pushOk = false;
    const steps: string[] = [];

    try {
      const store = ensureStore();
      const cfg = store.scheduler;
      const bioSlug = sanitizeVanitySlug(store.bioPage.slug);

      if (cfg.generateArticle) {
        const gen = await generateDailySeoArticle({
          lang: cfg.lang,
          baseUrl,
          bioSlug,
        });
        let slug = sanitizeSlug(gen.slug) || `daily-${astro.date}`;
        if (store.articles.some((a) => a.slug === slug)) {
          slug = `${slug.slice(0, 52)}-${crypto.randomBytes(2).toString('hex')}`;
        }
        const now = new Date().toISOString();
        const status: 'published' | 'draft' = cfg.autoPublishArticle ? 'published' : 'draft';
        createdArticle = {
          id: `art-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
          slug,
          lang: cfg.lang,
          category: gen.category,
          title: gen.title,
          excerpt: gen.excerpt,
          content: gen.content,
          seoTitle: gen.seoTitle,
          seoDescription: gen.seoDescription,
          keywords: gen.keywords,
          status,
          createdAt: now,
          updatedAt: now,
        };
        store.articles.unshift(createdArticle);
        store.automation.totalPublished += 1;
        writeStore(store);
        steps.push(status === 'published' ? `已自動發布專欄《${gen.title}》` : `已寫入專欄草稿《${gen.title}》`);

        if (status === 'published') {
          const artUrl = `${baseUrl.replace(/\/$/, '')}${localizedPath(cfg.lang, `/article/${encodeURIComponent(slug)}`)}`;
          const idxRes = await pingIndexNow(baseUrl, [artUrl, `${baseUrl.replace(/\/$/, '')}/articles`]);
          indexNowMessage = idxRes.message;
          steps.push(idxRes.message);
          if (cfg.lang === 'zh-CN') {
            void pushUrlsToBaidu(baseUrl, [`${baseUrl.replace(/\/$/, '')}/article/${encodeURIComponent(slug)}`]);
          }
        }
      }

      if (cfg.generateSocialPosts) {
        createdBatch = await generateDailySocialPosts({
          lang: cfg.lang,
          theme: 'daily_ganzhi',
          tone: cfg.tone || 'friend_casual',
          customTopic: createdArticle ? `今天剛寫好一篇《${createdArticle.title}》，可以自然聊裡面的日常體感` : '',
          platforms: ['threads', 'x', 'xiaohongshu', 'instagram'],
          baseUrl,
          bioSlug,
        });

        if (cfg.autoPushSocial) {
          const safeWebhookUrl = isSafeOutboundAgentUrl(process.env.N8N_BOOKING_WEBHOOK_URL || '');
          const webhookToken = (process.env.N8N_BOOKING_WEBHOOK_TOKEN || '').trim();
          const pushRes = await dispatchPushNotification({
            title: `🐾 時猫觀象 · ${astro.date} 每日自動推文包`,
            text: formatSocialBatchForPush(createdBatch),
            event: 'tokineko.scheduler.daily_posts',
            payload: { batch: createdBatch, article: createdArticle },
            safeWebhookUrl,
            webhookToken,
          });
          pushOk = pushRes.ok;
          if (pushRes.ok) {
            createdBatch.pushedAt = pushRes.sentAt;
            steps.push('推文包已推送手機');
          } else {
            steps.push(pushRes.anyConfigured ? '推播發送失敗' : '未設推播管道（已存站內）');
          }
        }

        const latestStore = ensureStore();
        latestStore.socialPosts.unshift(createdBatch);
        if (latestStore.socialPosts.length > 30) {
          latestStore.socialPosts = latestStore.socialPosts.slice(0, 30);
        }
        writeStore(latestStore);
        steps.push(`已生成 ${createdBatch.posts.length} 平台自然風推文`);
      }

      const finalStore = ensureStore();
      const summary = `${manual ? '手動試跑' : '定時執行'}完成：${steps.join(' · ') || '無勾選項目'}`;
      finalStore.scheduler.lastRunDate = astro.date;
      finalStore.scheduler.lastRunAt = new Date().toISOString();
      finalStore.scheduler.lastRunStatus = summary;
      writeStore(finalStore);

      return {
        ok: true,
        summary,
        article: createdArticle,
        batch: createdBatch,
        indexNowMessage,
        pushOk,
      };
    } catch (err) {
      const mapped = formatTrendApiError(err);
      const errStore = ensureStore();
      errStore.scheduler.lastRunAt = new Date().toISOString();
      errStore.scheduler.lastRunStatus = `執行失敗：${mapped.error}`;
      writeStore(errStore);
      return {
        ok: false,
        summary: mapped.error,
        article: createdArticle,
        batch: createdBatch,
        indexNowMessage,
        pushOk,
      };
    } finally {
      dailyJobRunning = false;
    }
  };

  app.put('/api/admin/automation/scheduler', requireAdmin, (req, res) => {
    const store = ensureStore();
    const body = (req.body || {}) as Record<string, unknown>;
    const hourNum = Number(body.runHourUtc8);
    const validTones: SocialPostToneKey[] = ['friend_casual', 'funny_relatable', 'warm_story'];
    const rawTone = String(body.tone || store.scheduler.tone) as SocialPostToneKey;
    const rawLang = String(body.lang || store.scheduler.lang);

    store.scheduler = {
      ...store.scheduler,
      enabled: typeof body.enabled === 'boolean' ? body.enabled : store.scheduler.enabled,
      runHourUtc8: Number.isFinite(hourNum) ? Math.max(0, Math.min(23, Math.floor(hourNum))) : store.scheduler.runHourUtc8,
      lang: rawLang === 'zh-CN' || rawLang === 'ja-JP' || rawLang === 'zh-TW' ? rawLang : store.scheduler.lang,
      tone: validTones.includes(rawTone) ? rawTone : store.scheduler.tone,
      generateArticle:
        typeof body.generateArticle === 'boolean' ? body.generateArticle : store.scheduler.generateArticle,
      autoPublishArticle:
        typeof body.autoPublishArticle === 'boolean'
          ? body.autoPublishArticle
          : store.scheduler.autoPublishArticle,
      generateSocialPosts:
        typeof body.generateSocialPosts === 'boolean'
          ? body.generateSocialPosts
          : store.scheduler.generateSocialPosts,
      autoPushSocial:
        typeof body.autoPushSocial === 'boolean' ? body.autoPushSocial : store.scheduler.autoPushSocial,
    };
    writeStore(store);
    res.json({ ok: true, status: buildAutomationStatus(store) });
  });

  app.post('/api/admin/automation/scheduler/run-now', requireAdmin, async (req, res) => {
    const baseUrl = getBaseUrl(req);
    const runResult = await runDailySeoAutomationJob(baseUrl, true);
    const refreshed = ensureStore();
    res.status(runResult.ok ? 200 : 502).json({
      ...runResult,
      status: buildAutomationStatus(refreshed),
      batches: refreshed.socialPosts,
    });
  });

  // Admin: Per-Customer Master Unlock Codes Management
  app.get('/api/admin/unlock-codes', requireAdmin, (_req, res) => {
    const store = ensureStore();
    res.json({ codes: store.unlockCodes });
  });

  app.post('/api/admin/unlock-codes', requireAdmin, (req, res) => {
    const store = ensureStore();
    const body = req.body || {};
    const note = String(body.note || '').trim().slice(0, 80) || '私人預約顧客';
    const maxUsesRaw = Number(body.maxUses);
    const maxUses = Number.isFinite(maxUsesRaw) ? Math.max(1, Math.min(50, Math.round(maxUsesRaw))) : 3;
    const validDaysRaw = Number(body.validDays);
    const validDays = Number.isFinite(validDaysRaw) ? Math.max(0, Math.min(365, Math.round(validDaysRaw))) : 30;

    let code = '';
    const customInput =
      typeof body.customCode === 'string'
        ? body.customCode.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '')
        : '';
    if (customInput) {
      if (customInput.length < 6 || customInput.length > 24) {
        res.status(400).json({ error: '自訂解鎖碼長度需為 6 至 24 位英數字' });
        return;
      }
      code = customInput;
    } else {
      code = generateReadableUnlockCode();
      while (store.unlockCodes.some((c) => c.code === code)) {
        code = generateReadableUnlockCode();
      }
    }

    if (store.unlockCodes.some((c) => c.code === code)) {
      res.status(409).json({ error: '此解鎖碼已存在，請換一個或留空自動產生' });
      return;
    }

    const now = new Date();
    const expiresAt = validDays > 0 ? new Date(now.getTime() + validDays * 86_400_000).toISOString() : null;
    const item: UnlockCodeItem = {
      id: `uc-${crypto.randomBytes(4).toString('hex')}`,
      code,
      note,
      maxUses,
      usedCount: 0,
      enabled: true,
      createdAt: now.toISOString(),
      expiresAt,
      lastUsedAt: null,
    };

    store.unlockCodes.unshift(item);
    writeStore(store);
    res.status(201).json({ item, codes: store.unlockCodes });
  });

  app.delete('/api/admin/unlock-codes/:id', requireAdmin, (req, res) => {
    const store = ensureStore();
    const idx = store.unlockCodes.findIndex((c) => c.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Unlock code not found' });
      return;
    }
    store.unlockCodes.splice(idx, 1);
    writeStore(store);
    res.json({ ok: true, codes: store.unlockCodes });
  });

  // Admin: Batch-generate unlock codes for auto-delivery platforms (微店 / 麵包多 / 小紅書店鋪 / Stripe)
  app.post('/api/admin/unlock-codes/batch', requireAdmin, (req, res) => {
    const store = ensureStore();
    const body = (req.body || {}) as Record<string, unknown>;
    const countRaw = Number(body.count);
    const count = Number.isFinite(countRaw) ? Math.max(1, Math.min(50, Math.round(countRaw))) : 10;
    const maxUsesRaw = Number(body.maxUses);
    const maxUses = Number.isFinite(maxUsesRaw) ? Math.max(1, Math.min(20, Math.round(maxUsesRaw))) : 2;
    const validDaysRaw = Number(body.validDays);
    const validDays = Number.isFinite(validDaysRaw) ? Math.max(0, Math.min(365, Math.round(validDaysRaw))) : 90;
    const prefixClean = String(body.prefix || 'PALM')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 6) || 'PALM';
    const note = String(body.note || '').trim().slice(0, 80) || '19.9手相初診自動發卡';

    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const genWithPrefix = () => {
      const seg = () => {
        const bytes = crypto.randomBytes(4);
        let out = '';
        for (let i = 0; i < 4; i += 1) {
          out += alphabet[bytes[i] % alphabet.length];
        }
        return out;
      };
      return `${prefixClean}-${seg()}-${seg()}`;
    };

    const existingSet = new Set(store.unlockCodes.map((c) => c.code));
    const now = new Date();
    const expiresAt = validDays > 0 ? new Date(now.getTime() + validDays * 86_400_000).toISOString() : null;
    const createdCodes: string[] = [];

    for (let i = 0; i < count; i += 1) {
      let code = genWithPrefix();
      while (existingSet.has(code)) {
        code = genWithPrefix();
      }
      existingSet.add(code);
      createdCodes.push(code);
      store.unlockCodes.unshift({
        id: `uc-${crypto.randomBytes(4).toString('hex')}`,
        code,
        note: `${note} #${i + 1}`,
        maxUses,
        usedCount: 0,
        enabled: true,
        createdAt: now.toISOString(),
        expiresAt,
        lastUsedAt: null,
      });
    }

    writeStore(store);
    res.status(201).json({ ok: true, createdCodes, codes: store.unlockCodes });
  });

  // ========================
  // Paid AI Palm Reading APIs (Server-Side Unlock Verification + Gemini Multimodal Analysis)
  // ========================
  const palmRateMap = new Map<string, { count: number; resetAt: number }>();
  const checkPalmRateLimit = (ip: string): boolean => {
    const now = Date.now();
    const cur = palmRateMap.get(ip);
    if (!cur || now > cur.resetAt) {
      palmRateMap.set(ip, { count: 1, resetAt: now + 10 * 60 * 1000 });
      return true;
    }
    if (cur.count >= 25) return false;
    cur.count += 1;
    return true;
  };

  const findUsableUnlockCode = (
    store: CmsStoreData,
    rawCode: unknown
  ): { item: UnlockCodeItem } | { status: number; error: string } => {
    const normalized = String(rawCode || '')
      .trim()
      .toUpperCase()
      .replace(/\s+/g, '');
    if (normalized.length < 4 || normalized.length > 32) {
      return { status: 400, error: '請輸入正確格式的解鎖碼（例如 PALM-XXXX-XXXX）。' };
    }
    const found = store.unlockCodes.find((c) => c.code.toUpperCase() === normalized);
    if (!found || !found.enabled) {
      return { status: 403, error: '找不到此解鎖碼或已停用，請核對卡密是否輸入完整。' };
    }
    if (found.expiresAt && Date.now() > Date.parse(found.expiresAt)) {
      return { status: 403, error: '此解鎖碼已過有效期限，請聯繫客服或重新取得。' };
    }
    if (found.usedCount >= found.maxUses) {
      return { status: 403, error: '此解鎖碼的可用次數已用完，如需再次測算請使用新解鎖碼。' };
    }
    return { item: found };
  };

  app.post('/api/palm/verify-code', (req, res) => {
    const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown')
      .split(',')[0]
      .trim();
    if (!checkPalmRateLimit(ip)) {
      res.status(429).json({ error: '驗證次數過於頻繁，請稍候再試。' });
      return;
    }
    const store = ensureStore();
    const check = findUsableUnlockCode(store, req.body?.code);
    if ('error' in check) {
      res.status(check.status).json({ error: check.error });
      return;
    }
    res.json({
      ok: true,
      code: check.item.code,
      remainingUses: Math.max(0, check.item.maxUses - check.item.usedCount),
      maxUses: check.item.maxUses,
    });
  });

  app.post('/api/palm/analyze', async (req, res) => {
    const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown')
      .split(',')[0]
      .trim();
    if (!checkPalmRateLimit(ip)) {
      res.status(429).json({ error: '請求次數過於頻繁，請稍候再試。' });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const store = ensureStore();
    const check = findUsableUnlockCode(store, body.code);
    if ('error' in check) {
      res.status(check.status).json({ error: check.error });
      return;
    }

    const imgCheck = validatePalmImagePayload(body.imageBase64, body.mimeType);
    if ('error' in imgCheck) {
      res.status(400).json({ error: imgCheck.error });
      return;
    }

    const handSide: PalmHandSide = body.handSide === 'right' ? 'right' : 'left';
    const gender: 'female' | 'male' = body.gender === 'male' ? 'male' : 'female';
    const allowedFocus: PalmFocusArea[] = ['overall', 'love', 'career', 'turning'];
    const focusArea: PalmFocusArea = allowedFocus.includes(body.focusArea as PalmFocusArea)
      ? (body.focusArea as PalmFocusArea)
      : 'overall';
    const langRaw = String(body.lang || 'zh-TW').trim();
    const lang: Lang = langRaw === 'zh-CN' || langRaw === 'ja-JP' || langRaw === 'zh-TW' ? langRaw : 'zh-TW';

    try {
      const outcome = await analyzePalmImage({
        imageBase64: imgCheck.base64,
        mimeType: imgCheck.mimeType,
        handSide,
        gender,
        focusArea,
        lang,
      });

      if (!outcome.isValidPalmPhoto || !outcome.report) {
        res.status(422).json({
          error:
            outcome.rejectionReason ||
            '未偵測到清晰展開的手掌照片，請於明亮光線下攤平掌心重新拍攝（未扣除次數）。',
          remainingUses: Math.max(0, check.item.maxUses - check.item.usedCount),
        });
        return;
      }

      // Deduct 1 use only after valid palm analysis succeeds
      const freshStore = ensureStore();
      // Another redemption or revocation may have completed during model inference.
      const latest = findUsableUnlockCode(freshStore, body.code);
      if (!('item' in latest) || latest.item.id !== check.item.id) {
        res.status(409).json({ error: '解鎖碼狀態已變更，請重新驗證。' });
        return;
      }
      const targetCode = latest.item;
      targetCode.usedCount += 1;
      targetCode.lastUsedAt = new Date().toISOString();
      const remainingUses = targetCode.maxUses - targetCode.usedCount;
      writeStore(freshStore);

      res.status(200).json({
        ok: true,
        report: outcome.report,
        remainingUses,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err || '');
      if (msg === 'QWEN_API_KEY_MISSING') {
        res.status(503).json({
          error: '伺服器尚未設定 DASHSCOPE_API_KEY（請於伺服器 .env 或 Settings > Secrets 配置），本次未扣除解鎖次數。',
        });
        return;
      }
      if (/Arrearage|billing|overdue|insufficient_quota/i.test(msg)) {
        res.status(403).json({
          error: 'Qwen API 帳戶餘額不足或未開通對應模型額度，請至阿里雲百鍊控制台檢查計費狀態（本次未扣除解鎖次數）。',
        });
        return;
      }
      if (/HTTP 401|HTTP 403|InvalidApiKey|AccessDenied|PERMISSION_DENIED/i.test(msg)) {
        res.status(403).json({
          error: 'Qwen API 金鑰無效或區域端點不符（請確認 DASHSCOPE_API_KEY 與 DASHSCOPE_BASE_URL），本次未扣除解鎖次數。',
        });
        return;
      }
      if (/HTTP 429|Throttling|rate.?limit|RESOURCE_EXHAUSTED/i.test(msg)) {
        res.status(429).json({
          error: '目前分析請求較多，請稍候片刻再試（本次未扣除解鎖次數）。',
        });
        return;
      }
      if (/HTTP 503|HTTP 502|UNAVAILABLE|timeout|aborted/i.test(msg)) {
        res.status(503).json({
          error: 'AI 視覺辨識高峰忙碌中，請等待 5 秒後重新點擊分析（本次未扣除解鎖次數）。',
        });
        return;
      }
      res.status(502).json({
        error: '手相分析服務暫時忙碌，請重新點擊分析（本次未扣除解鎖次數）。',
      });
    }
  });

  // ========================
  // Chart-Attached Consultation Bookings (Public Submit + Admin CRM + Optional n8n Push)
  // ========================
  const bookingRateMap = new Map<string, { count: number; resetAt: number }>();
  const checkBookingRateLimit = (ip: string): boolean => {
    const now = Date.now();
    const cur = bookingRateMap.get(ip);
    if (!cur || now > cur.resetAt) {
      bookingRateMap.set(ip, { count: 1, resetAt: now + 15 * 60 * 1000 });
      return true;
    }
    if (cur.count >= 6) return false;
    cur.count += 1;
    return true;
  };

  app.post('/api/bookings', async (req, res) => {
    const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown')
      .split(',')[0]
      .trim();
    if (!checkBookingRateLimit(ip)) {
      res.status(429).json({ error: 'Too many requests, please wait a few minutes.' });
      return;
    }

    const body = req.body || {};
    const name = String(body.name || '').trim().slice(0, 40) || '匿名命主';
    const rawChannel = String(body.contactChannel || 'wechat').trim();
    const contactChannel: BookingContactChannel =
      rawChannel === 'line' || rawChannel === 'email' ? rawChannel : 'wechat';
    const contactValue = String(body.contactValue || '').trim().slice(0, 80);
    if (contactValue.length < 2) {
      res.status(400).json({ error: 'contactValue is required' });
      return;
    }

    const rawService = String(body.serviceType || 'master_report').trim();
    const serviceType: BookingServiceType =
      rawService === 'rectify_hour' ||
      rawService === 'compat_deep' ||
      rawService === 'annual_consult'
        ? rawService
        : 'master_report';
    const question = String(body.question || '').trim().slice(0, 800);
    const lang: Lang = body.lang === 'zh-TW' || body.lang === 'ja-JP' ? body.lang : 'zh-CN';

    // Server-side deterministic chart verification from birthInput so owner always receives exact data
    let chartSnapshot: BookingChartSnapshot | null = null;
    const rawBirth = body.birthInput && typeof body.birthInput === 'object' ? body.birthInput : null;
    if (rawBirth && /^\d{4}-\d{2}-\d{2}$/.test(String(rawBirth.date || '').trim())) {
      try {
        const bDate = String(rawBirth.date).trim();
        const bHour = Number.isFinite(Number(rawBirth.hour))
          ? Math.max(0, Math.min(23, Math.floor(Number(rawBirth.hour))))
          : 12;
        const bMin = Number.isFinite(Number(rawBirth.minute))
          ? Math.max(0, Math.min(59, Math.floor(Number(rawBirth.minute))))
          : 0;
        const bGender = rawBirth.gender === 'male' ? 'male' : 'female';
        const bCal = rawBirth.calendar === 'lunar' ? 'lunar' : 'solar';
        const bRegion = String(rawBirth.regionId || 'cn').trim().slice(0, 16);
        const bCity = String(rawBirth.city || '上海市').trim().slice(0, 48);

        const computed = computeDualChart(
          {
            name,
            gender: bGender,
            calendar: bCal,
            date: bDate,
            hour: bHour,
            minute: bMin,
            regionId: bRegion,
            city: bCity,
          },
          lang
        );

        const lifePalace = computed.ziwei.palaces[computed.ziwei.lifePalaceIndex];
        const pillarsText = computed.bazi.pillars.map((p) => `${p.gan}${p.zhi}`).join(' ');
        const lifeStars = lifePalace?.majorStars.map((s) => s.name).join('·') || '命无正曜';
        const ziweiMing = lifePalace
          ? `${lifeStars}（${lifePalace.heavenlyStem}${lifePalace.earthlyBranch}宫）`
          : lifeStars;

        chartSnapshot = {
          solarDate: computed.solarDateText,
          lunarDate: computed.lunarDateText,
          cityLabel: computed.trueSolar.cityLabel,
          gender: bGender,
          pillarsText,
          dayMaster: `${computed.bazi.dayMaster}`,
          strengthLabel: computed.bazi.strength.levelLabel,
          ziweiMing,
          fiveElementsClass: computed.ziwei.fiveElementsClass,
          shenSha: computed.bazi.shenSha.slice(0, 8),
          promptSummary: [
            `称呼：${name}（${bGender === 'male' ? '男/乾造' : '女/坤造'}）`,
            `真太阳时：${computed.solarDateText}（${computed.trueSolar.cityLabel}，校正 ${computed.trueSolar.offsetMinutes} 分）`,
            `农历：${computed.lunarDateText}`,
            `八字四柱：${pillarsText}（日主 ${computed.bazi.dayMaster} · ${computed.bazi.strength.levelLabel} · 旬空 ${computed.bazi.xunKong}）`,
            `紫微格局：${computed.ziwei.fiveElementsClass} · 命宫 ${ziweiMing}`,
            `核心神煞：${computed.bazi.shenSha.slice(0, 6).join('、') || '原局平和'}`,
          ].join('\n'),
        };
      } catch {
        chartSnapshot = null;
      }
    }

    const now = new Date().toISOString();
    const referenceCode = `TK${now.slice(2, 10).replace(/-/g, '')}-${crypto
      .randomBytes(2)
      .toString('hex')
      .toUpperCase()}`;

    const booking: ConsultationBooking = {
      id: `bk-${crypto.randomBytes(5).toString('hex')}`,
      referenceCode,
      name,
      contactChannel,
      contactValue,
      serviceType,
      question,
      lang,
      status: 'new',
      adminNote: '',
      chartSnapshot,
      webhookDispatched: false,
      createdAt: now,
      updatedAt: now,
    };

    const store = ensureStore();
    const referredByCode = memberHooks.recordMasterBookingRebate({
      req,
      bookingRef: booking.referenceCode,
      customerName: name,
      serviceType,
      refCodeFromBody: body.ref,
    });
    if (referredByCode) {
      booking.adminNote = `[好友推廣邀請碼: ${referredByCode}] ${booking.adminNote || ''}`.trim();
    }

    // Optional instant push notification to owner via Telegram Bot and/or n8n/Webhook (env-only, SSRF-checked)
    const bookingWebhookUrl = isSafeOutboundAgentUrl(process.env.N8N_BOOKING_WEBHOOK_URL || '');
    const bookingWebhookToken = (process.env.N8N_BOOKING_WEBHOOK_TOKEN || '').trim();
    if (bookingWebhookUrl || isTelegramConfigured()) {
      const sheetRow = buildBookingSheetRow(booking, referredByCode || '', false);
      const pushBody = [
        `預約編號：${booking.referenceCode}`,
        `服務項目：${sheetRow['服務項目']}`,
        `客戶稱呼：${booking.name}`,
        `聯繫方式：${booking.contactChannel.toUpperCase()} / ${booking.contactValue}`,
        booking.chartSnapshot
          ? `附帶命盤：${booking.chartSnapshot.solarDate}｜${booking.chartSnapshot.pillarsText}｜紫微命宮：${booking.chartSnapshot.ziweiMing}`
          : '附帶命盤：未附單盤（請見下方備註）',
        booking.question ? `諮詢內容：${booking.question}` : '',
        referredByCode ? `推廣邀請碼：${referredByCode}` : '',
      ]
        .filter(Boolean)
        .join('\n');

      try {
        const pushRes = await dispatchPushNotification({
          title: `🐾 時猫觀象 · 新預約（${booking.referenceCode}）`,
          text: pushBody,
          event: 'tokineko.booking.created',
          payload: { booking, sheetRow, referredByCode: referredByCode || '' },
          safeWebhookUrl: bookingWebhookUrl,
          webhookToken: bookingWebhookToken,
        });
        booking.webhookDispatched = pushRes.ok;
      } catch {
        booking.webhookDispatched = false;
      }
    }

    store.bookings.unshift(booking);
    if (store.bookings.length > 500) {
      store.bookings = store.bookings.slice(0, 500);
    }
    writeStore(store);

    res.status(201).json({
      ok: true,
      referenceCode: booking.referenceCode,
      webhookDispatched: booking.webhookDispatched,
    });
  });

  app.get('/api/admin/bookings', requireAdmin, (_req, res) => {
    const store = ensureStore();
    res.json({ bookings: store.bookings });
  });

  app.patch('/api/admin/bookings/:id', requireAdmin, (req, res) => {
    const store = ensureStore();
    const target = store.bookings.find((b) => b.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Booking not found' });
      return;
    }
    const body = req.body || {};
    const validStatuses: BookingStatus[] = ['new', 'contacted', 'completed', 'archived'];
    if (typeof body.status === 'string' && validStatuses.includes(body.status as BookingStatus)) {
      target.status = body.status as BookingStatus;
    }
    if (typeof body.adminNote === 'string') {
      target.adminNote = body.adminNote.trim().slice(0, 500);
    }
    target.updatedAt = new Date().toISOString();
    writeStore(store);
    res.json({ ok: true, booking: target, bookings: store.bookings });
  });

  app.delete('/api/admin/bookings/:id', requireAdmin, (req, res) => {
    const store = ensureStore();
    const idx = store.bookings.findIndex((b) => b.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Booking not found' });
      return;
    }
    store.bookings.splice(idx, 1);
    writeStore(store);
    res.json({ ok: true, bookings: store.bookings });
  });

  // ========================
  // Admin Social Media Metaphysics Trend Radar & Auto-Draft APIs (Server-Side Gemini + Google Search Grounding)
  // ========================
  const formatTrendApiError = (err: unknown): { status: number; error: string } => {
    const msg = err instanceof Error ? err.message : String(err || '');
    if (msg === 'QWEN_API_KEY_MISSING') {
      return {
        status: 503,
        error: '尚未在伺服器環境（.env 或 Settings > Secrets）偵測到有效的 DASHSCOPE_API_KEY，請先設定金鑰後再試。',
      };
    }
    if (/Arrearage|billing|overdue|insufficient_quota/i.test(msg)) {
      return {
        status: 403,
        error: '目前的阿里雲百鍊帳戶額度不足或未開通 qwen4-max 權限，請至百鍊控制台確認帳戶與計費狀態。',
      };
    }
    if (/HTTP 401|HTTP 403|InvalidApiKey|AccessDenied|PERMISSION_DENIED/i.test(msg)) {
      return {
        status: 403,
        error: 'Qwen API 金鑰無效或區域端點不符，請檢查 DASHSCOPE_API_KEY 與 DASHSCOPE_BASE_URL（國際新加坡 / 中國北京端點需與金鑰區域一致）。',
      };
    }
    if (/HTTP 429|Throttling|rate.?limit|RESOURCE_EXHAUSTED/i.test(msg)) {
      return {
        status: 429,
        error: '目前 Qwen API 請求配額已達上限，請稍候片刻再試，或調整呼叫頻率。',
      };
    }
    if (msg === 'AI_JSON_PARSE_FAILED' || msg === 'AI_EMPTY_TRENDS' || msg === 'AI_DRAFT_INCOMPLETE') {
      return {
        status: 502,
        error: '模型回傳格式解析未完整，請點擊重試以重新取得生成結果。',
      };
    }
    return {
      status: 502,
      error: `連線至 Qwen4-Max 服務時發生異常（${msg.slice(0, 140) || '未知錯誤'}），請稍後再試。`,
    };
  };

  app.get('/api/admin/trends', requireAdmin, (_req, res) => {
    const store = ensureStore();
    res.json({ reports: store.trendReports });
  });

  app.post('/api/admin/trends/scan', requireAdmin, async (req, res) => {
    try {
      const input = sanitizeScanInput((req.body || {}) as Record<string, unknown>);
      const report = await scanSocialMetaphysicsTrends(input);
      const store = ensureStore();
      store.trendReports.unshift(report);
      if (store.trendReports.length > 20) {
        store.trendReports = store.trendReports.slice(0, 20);
      }
      writeStore(store);
      res.status(201).json({ ok: true, report, reports: store.trendReports });
    } catch (err) {
      const mapped = formatTrendApiError(err);
      res.status(mapped.status).json({ error: mapped.error });
    }
  });

  app.post('/api/admin/trends/generate-draft', requireAdmin, async (req, res) => {
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const title = String(body.title || '').trim().slice(0, 140);
      if (!title) {
        res.status(400).json({ error: '缺少選題標題' });
        return;
      }
      const allowedDomains: TrendDomainKey[] = ['bazi', 'ziwei', 'xiangshu', 'annual'];
      const rawDomain = String(body.domain || 'bazi').trim() as TrendDomainKey;
      const domain: TrendDomainKey = allowedDomains.includes(rawDomain) ? rawDomain : 'bazi';
      const langRaw = String(body.lang || 'zh-TW').trim();
      const lang: Lang = langRaw === 'zh-CN' || langRaw === 'ja-JP' || langRaw === 'zh-TW' ? langRaw : 'zh-TW';
      const targetKeywords = Array.isArray(body.targetKeywords)
        ? body.targetKeywords.map((k) => String(k || '').trim()).filter(Boolean).slice(0, 8)
        : [];

      const generated = await generateTrendArticleDraft({
        title,
        sampleTitle: String(body.sampleTitle || '').trim().slice(0, 140),
        domain,
        platform: String(body.platform || '').trim().slice(0, 50),
        viralHook: String(body.viralHook || '').trim().slice(0, 300),
        contentAngle: String(body.contentAngle || '').trim().slice(0, 320),
        targetKeywords,
        lang,
      });

      const store = ensureStore();
      let slug = sanitizeSlug(generated.slug) || `trend-${Date.now()}`;
      if (store.articles.some((a) => a.slug === slug)) {
        slug = `${slug.slice(0, 54)}-${crypto.randomBytes(2).toString('hex')}`;
      }

      const now = new Date().toISOString();
      const article: CmsArticle = {
        id: `art-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
        slug,
        lang,
        category: generated.category,
        title: generated.title,
        excerpt: generated.excerpt,
        content: generated.content,
        seoTitle: generated.seoTitle,
        seoDescription: generated.seoDescription,
        keywords: generated.keywords,
        status: 'draft',
        createdAt: now,
        updatedAt: now,
      };
      store.articles.unshift(article);

      const reportId = String(body.reportId || '').trim();
      const topicId = String(body.topicId || '').trim();
      if (reportId && topicId) {
        const rep = store.trendReports.find((r) => r.id === reportId);
        const top = rep?.topics.find((t) => t.id === topicId);
        if (top) {
          top.draftArticleId = article.id;
        }
      }

      writeStore(store);
      res.status(201).json({
        ok: true,
        article,
        articles: store.articles,
        reports: store.trendReports,
      });
    } catch (err) {
      const mapped = formatTrendApiError(err);
      res.status(mapped.status).json({ error: mapped.error });
    }
  });

  app.delete('/api/admin/trends/:id', requireAdmin, (req, res) => {
    const store = ensureStore();
    const idx = store.trendReports.findIndex((r) => r.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Trend report not found' });
      return;
    }
    store.trendReports.splice(idx, 1);
    writeStore(store);
    res.json({ ok: true, reports: store.trendReports });
  });

  // ========================
  // n8n Inbound Automation Webhook APIs (Authenticated by X-API-Key or Bearer)
  // ========================
  const requireAutomationKey = (req: Request, res: Response, next: NextFunction): void => {
    const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown')
      .split(',')[0]
      .trim();
    if (!checkAutomationRateLimit(ip)) {
      res.status(429).json({ error: 'Rate limit exceeded' });
      return;
    }

    const headerKey =
      (typeof req.headers['x-api-key'] === 'string' ? req.headers['x-api-key'].trim() : '') ||
      extractBearer(req) ||
      '';

    if (!headerKey) {
      res.status(401).json({ error: 'Missing X-API-Key header' });
      return;
    }

    const envKey = (process.env.N8N_API_KEY || '').trim();
    const store = ensureStore();
    let valid = false;
    if (envKey && safeEqualStrings(headerKey, envKey)) {
      valid = true;
    } else if (store.automation.keyHash && safeEqualStrings(sha256Hex(headerKey), store.automation.keyHash)) {
      valid = true;
    }

    if (!valid) {
      res.status(401).json({ error: 'Invalid automation API key' });
      return;
    }
    next();
  };

  app.get('/api/automation/daily-brief', requireAutomationKey, (req, res) => {
    const store = ensureStore();
    const baseUrl = getBaseUrl(req);
    const bioSlug = sanitizeVanitySlug(store.bioPage.slug);
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth() + 1;
    const d = now.getDate();
    const solar = Solar.fromYmd(y, m, d);
    const lunar = solar.getLunar();

    store.automation.lastUsedAt = now.toISOString();
    writeStore(store);

    res.json({
      date: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
      solarDate: `${y}年${m}月${d}日`,
      lunarDate: `農曆${lunar.getMonthInChinese()}月${lunar.getDayInChinese()}`,
      yearGanZhi: lunar.getYearInGanZhi(),
      monthGanZhi: lunar.getMonthInGanZhi(),
      dayGanZhi: lunar.getDayInGanZhi(),
      dayNaYin: lunar.getDayNaYin(),
      jieQi: lunar.getJieQi() || '',
      yi: (lunar.getDayYi() || []).slice(0, 5),
      ji: (lunar.getDayJi() || []).slice(0, 5),
      brandName: store.settings.brandName,
      urls: {
        mainSite: `${baseUrl}/`,
        bioPage: `${baseUrl}/${bioSlug}`,
        threadsBio: `${baseUrl}/${bioSlug}?src=threads`,
        instagramBio: `${baseUrl}/${bioSlug}?src=instagram`,
        xBio: `${baseUrl}/${bioSlug}?src=x`,
        xiaohongshuBio: `${baseUrl}/${bioSlug}?src=xiaohongshu`,
        sitemap: `${baseUrl}/sitemap.xml`,
      },
    });
  });

  // Deterministic True-Solar-Time BaZi + Ziwei Tool API for Dify Custom Tools & n8n LINE/WeChat Workflows
  app.post('/api/automation/chart-calc', requireAutomationKey, (req, res) => {
    const body = req.body || {};
    const date = String(body.date || '').trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      res.status(400).json({ error: 'date must be formatted as YYYY-MM-DD' });
      return;
    }

    const rawHour = Number(body.hour ?? 12);
    const rawMinute = Number(body.minute ?? 0);
    const hour = Number.isFinite(rawHour) ? Math.max(0, Math.min(23, Math.floor(rawHour))) : 12;
    const minute = Number.isFinite(rawMinute) ? Math.max(0, Math.min(59, Math.floor(rawMinute))) : 0;
    const gender = body.gender === 'male' ? 'male' : 'female';
    const calendar = body.calendar === 'lunar' ? 'lunar' : 'solar';
    const lang: Lang = body.lang === 'zh-TW' || body.lang === 'ja-JP' ? body.lang : 'zh-CN';
    const regionId = String(body.regionId || 'tw').trim().slice(0, 16);
    const city = String(body.city || '台北市').trim().slice(0, 48);
    const name = String(body.name || '').trim().slice(0, 32);

    try {
      const chart = computeDualChart(
        { name, gender, calendar, date, hour, minute, regionId, city },
        lang
      );

      const store = ensureStore();
      store.automation.lastUsedAt = new Date().toISOString();
      writeStore(store);

      const lifePalace = chart.ziwei.palaces[chart.ziwei.lifePalaceIndex];
      const pillarsText = chart.bazi.pillars.map((p) => `${p.gan}${p.zhi}`).join(' ');
      const majorPalaces = chart.ziwei.palaces.map((p) => ({
        name: p.name,
        branch: `${p.heavenlyStem}${p.earthlyBranch}`,
        majorStars: p.majorStars.map((s) => `${s.name}${s.brightness || ''}${s.mutagen ? `[化${s.mutagen}]` : ''}`),
        minorStars: p.minorStars.map((s) => s.name),
      }));

      res.json({
        ok: true,
        lang,
        solarDate: chart.solarDateText,
        lunarDate: chart.lunarDateText,
        trueSolar: chart.trueSolar,
        bazi: {
          pillarsText,
          dayMaster: chart.bazi.dayMaster,
          dayMasterElement: chart.bazi.dayMasterElement,
          elementCounts: chart.bazi.elementCounts,
          dominantElement: chart.bazi.dominantElement,
          lackingElement: chart.bazi.lackingElement,
          xunKong: chart.bazi.xunKong,
          shenSha: chart.bazi.shenSha,
          interactions: chart.bazi.interactions,
          daYun: chart.bazi.daYun,
        },
        ziwei: {
          fiveElementsClass: chart.ziwei.fiveElementsClass,
          soul: chart.ziwei.soul,
          body: chart.ziwei.body,
          lifePalace: lifePalace ? `${lifePalace.name}(${lifePalace.heavenlyStem}${lifePalace.earthlyBranch})` : '',
          lifeStars: lifePalace?.majorStars.map((s) => s.name) || [],
          decadalStemBranch: chart.ziwei.decadalStemBranch,
          yearlyStemBranch: chart.ziwei.yearlyStemBranch,
          palaces: majorPalaces,
        },
        promptSummary: [
          `真太陽時：${chart.solarDateText}（${chart.trueSolar.cityLabel}，校正 ${chart.trueSolar.offsetMinutes} 分）`,
          `農曆：${chart.lunarDateText}`,
          `八字四柱：${pillarsText}（日主 ${chart.bazi.dayMaster}，旬空 ${chart.bazi.xunKong}）`,
          `五行分佈：木${chart.bazi.elementCounts.wood} 火${chart.bazi.elementCounts.fire} 土${chart.bazi.elementCounts.earth} 金${chart.bazi.elementCounts.metal} 水${chart.bazi.elementCounts.water}`,
          `紫微格局：${chart.ziwei.fiveElementsClass}，命宮主星「${lifePalace?.majorStars.map((s) => s.name).join('、') || '空宮'}」，命主${chart.ziwei.soul}、身主${chart.ziwei.body}`,
          `神煞與刑沖：${[...chart.bazi.shenSha, ...chart.bazi.interactions].join('、') || '原局平和'}`,
        ].join('\n'),
      });
    } catch {
      res.status(400).json({ error: 'Unable to calculate chart for the supplied date/time' });
    }
  });

  app.post('/api/automation/trends/scan', requireAutomationKey, async (req, res) => {
    try {
      const input = sanitizeScanInput((req.body || {}) as Record<string, unknown>);
      const report = await scanSocialMetaphysicsTrends(input);
      const store = ensureStore();
      store.trendReports.unshift(report);
      if (store.trendReports.length > 20) {
        store.trendReports = store.trendReports.slice(0, 20);
      }
      store.automation.lastUsedAt = new Date().toISOString();
      writeStore(store);
      res.status(201).json({ ok: true, report });
    } catch (err) {
      const mapped = formatTrendApiError(err);
      res.status(mapped.status).json({ error: mapped.error });
    }
  });

  app.post('/api/automation/generate-posts', requireAutomationKey, async (req, res) => {
    try {
      const store = ensureStore();
      const input = sanitizeSocialPostInput((req.body || {}) as Record<string, unknown>);
      const batch = await generateDailySocialPosts({
        lang: input.lang,
        theme: input.theme,
        tone: input.tone,
        customTopic: input.customTopic,
        platforms: input.platforms,
        baseUrl: getBaseUrl(req),
        bioSlug: sanitizeVanitySlug(store.bioPage.slug),
      });

      const publishMap = buildSocialPublishMap(batch);

      let pushResult = null;
      if (input.autoPush) {
        const safeWebhookUrl = isSafeOutboundAgentUrl(process.env.N8N_BOOKING_WEBHOOK_URL || '');
        const webhookToken = (process.env.N8N_BOOKING_WEBHOOK_TOKEN || '').trim();
        pushResult = await dispatchPushNotification({
          title: `🐾 時猫觀象 · 每日自動推文包（${batch.date}）`,
          text: formatSocialBatchForPush(batch),
          event: 'tokineko.social_posts.generated',
          payload: { batch, publishMap },
          safeWebhookUrl,
          webhookToken,
        });
        if (pushResult.ok) {
          batch.pushedAt = pushResult.sentAt;
        }
      }

      store.socialPosts.unshift(batch);
      if (store.socialPosts.length > 30) {
        store.socialPosts = store.socialPosts.slice(0, 30);
      }
      store.automation.lastUsedAt = new Date().toISOString();
      writeStore(store);

      res.status(201).json({ ok: true, batch, publishMap, pushResult });
    } catch (err) {
      const mapped = formatTrendApiError(err);
      res.status(mapped.status).json({ error: mapped.error });
    }
  });

  app.get('/api/automation/bookings', requireAutomationKey, (req, res) => {
    const store = ensureStore();
    const limitRaw = Number(req.query.limit);
    const limit = Number.isFinite(limitRaw) ? Math.min(200, Math.max(1, Math.round(limitRaw))) : 50;
    const rows = store.bookings.slice(0, limit).map((b) => ({
      booking: b,
      sheetRow: buildBookingSheetRow(b, '', false),
    }));
    store.automation.lastUsedAt = new Date().toISOString();
    writeStore(store);
    res.json({ ok: true, count: rows.length, rows });
  });

  // Credential-safe daily backup snapshot (n8n via X-API-Key & Admin via Bearer token)
  app.get('/api/automation/backup', requireAutomationKey, (_req, res) => {
    const store = ensureStore();
    store.automation.lastUsedAt = new Date().toISOString();
    writeStore(store);
    const snapshot = buildSanitizedBackupSnapshot(STORE_PATH, MEMBER_STORE_PATH);
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true, ...snapshot });
  });

  app.get('/api/admin/backup', requireAdmin, (req, res) => {
    const snapshot = buildSanitizedBackupSnapshot(STORE_PATH, MEMBER_STORE_PATH);
    res.setHeader('Cache-Control', 'no-store');
    if (req.query.download === '1') {
      res.setHeader('Content-Disposition', `attachment; filename="${snapshot.filename}"`);
    }
    res.json({ ok: true, ...snapshot });
  });

  app.post('/api/automation/articles', requireAutomationKey, (req, res) => {
    const store = ensureStore();
    const body = req.body || {};
    const title = String(body.title || '').trim().slice(0, 160);
    const content = String(body.content || '').trim().slice(0, 50000);
    if (!title || !content) {
      res.status(400).json({ error: 'title and content are required strings' });
      return;
    }

    const baseUrl = getBaseUrl(req);
    const bioSlug = sanitizeVanitySlug(store.bioPage.slug);
    const rawSlug = sanitizeSlug(body.slug) || `post-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${crypto.randomBytes(2).toString('hex')}`;
    const lang = body.lang === 'zh-TW' || body.lang === 'ja-JP' ? body.lang : 'zh-CN';
    const status = body.status === 'draft' ? 'draft' : 'published';
    const upsertBySlug = body.upsertBySlug !== false;
    const keywords = Array.isArray(body.keywords)
      ? body.keywords.map((k: unknown) => String(k).trim()).filter(Boolean).slice(0, 12)
      : String(body.keywords || '')
          .split(/[,，、]/)
          .map((k) => k.trim())
          .filter(Boolean)
          .slice(0, 12);

    const now = new Date().toISOString();
    const existingIdx = store.articles.findIndex((a) => a.slug === rawSlug);

    let savedArticle: CmsArticle;
    let action: 'created' | 'updated' = 'created';

    if (existingIdx !== -1 && upsertBySlug) {
      const existing = store.articles[existingIdx];
      savedArticle = {
        ...existing,
        lang,
        category: String(body.category || existing.category || '命理專欄').trim().slice(0, 40),
        title,
        excerpt: String(body.excerpt || content.slice(0, 120)).trim().slice(0, 300),
        content,
        seoTitle: String(body.seoTitle || `${title}｜${store.settings.brandName}`).trim().slice(0, 160),
        seoDescription: String(body.seoDescription || body.excerpt || content.slice(0, 155)).trim().slice(0, 300),
        keywords,
        status,
        updatedAt: now,
      };
      store.articles[existingIdx] = savedArticle;
      action = 'updated';
    } else {
      const uniqueSlug =
        existingIdx !== -1 ? `${rawSlug}-${Date.now().toString().slice(-4)}` : rawSlug;
      savedArticle = {
        id: `art-${crypto.randomBytes(4).toString('hex')}`,
        slug: uniqueSlug,
        lang,
        category: String(body.category || '命理專欄').trim().slice(0, 40),
        title,
        excerpt: String(body.excerpt || content.slice(0, 120)).trim().slice(0, 300),
        content,
        seoTitle: String(body.seoTitle || `${title}｜${store.settings.brandName}`).trim().slice(0, 160),
        seoDescription: String(body.seoDescription || body.excerpt || content.slice(0, 155)).trim().slice(0, 300),
        keywords,
        status,
        createdAt: now,
        updatedAt: now,
      };
      store.articles.unshift(savedArticle);
    }

    store.automation.lastUsedAt = now;
    store.automation.totalPublished += 1;
    writeStore(store);

    if (savedArticle.status === 'published') {
      const articleUrl = `${baseUrl}${localizedPath(savedArticle.lang, `/article/${encodeURIComponent(savedArticle.slug)}`)}`;
      void pingIndexNow(baseUrl, [articleUrl, `${baseUrl}/articles`]);
      if (savedArticle.lang === 'zh-CN') {
        void pushUrlsToBaidu(baseUrl, [`${baseUrl}/article/${encodeURIComponent(savedArticle.slug)}`]);
      }
    }

    res.status(action === 'created' ? 201 : 200).json({
      ok: true,
      action,
      article: savedArticle,
      articleUrl: `${baseUrl}/article/${encodeURIComponent(savedArticle.slug)}`,
      bioUrl: `${baseUrl}/${bioSlug}`,
      sitemapUrl: `${baseUrl}/sitemap.xml`,
    });
  });

  // ========================
  // Vite Dev Middleware / Production Static + Dynamic Multi-Route SEO & Crawler Fallback
  // ========================
  const applyDynamicSeo = (
    template: string,
    url: string,
    req: Request
  ): { html: string; status: number; contentLanguage: string; privatePage?: boolean } => {
    const rawPath = url.split(/[?#]/)[0].replace(/\/+$/, '') || '/';
    // Detect optional language prefix (/zh-CN, /zh-TW, /ja) so each locale renders strictly isolated content
    let routeLang: Lang = 'zh-CN';
    let langPrefix = '';
    let cleanPath = rawPath;
    const langMatch = rawPath.match(/^\/(zh-CN|zh-TW|ja)(\/.*)?$/i);
    if (langMatch) {
      const code = langMatch[1].toLowerCase();
      if (code === 'zh-tw') {
        routeLang = 'zh-TW';
        langPrefix = '/zh-TW';
      } else if (code === 'ja') {
        routeLang = 'ja-JP';
        langPrefix = '/ja';
      } else {
        routeLang = 'zh-CN';
        langPrefix = '/zh-CN';
      }
      cleanPath = (langMatch[2] || '/').replace(/\/+$/, '') || '/';
    }

    const store = ensureStore();
    const baseUrl = getBaseUrl(req);
    const published = store.articles
      .filter((a) => a.status === 'published')
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    const localizedPublished = published.filter((a) => a.lang === routeLang);

    if (cleanPath === '/me' || cleanPath.startsWith('/c/')) {
      const isInvite = cleanPath.startsWith('/c/');
      return {
        status: 200,
        privatePage: true,
        contentLanguage: LOCALE_META[routeLang].contentLang,
        html: applySeoToHtml(template, {
          title: isInvite
            ? '好友邀请你来测双人合盘｜时猫观象 TOKINEKO'
            : '会员中心｜时猫观象 TOKINEKO',
          description: isInvite
            ? '你的好友在时猫观象排好了命盘，邀请你输入生辰一起看八字 × 紫微双人合盘契合度。'
            : '时猫观象会员中心：邀请好友免费解锁手相、管理合盘邀请。',
          canonicalUrl: `${baseUrl}${isInvite ? '/compatibility' : '/me'}`,
          robots: 'noindex, nofollow',
          ogImage: `${baseUrl}/og-cover.png`,
        }),
      };
    }

    if (cleanPath === '/admin') {
      return {
        status: 200,
        privatePage: true,
        contentLanguage: LOCALE_META[routeLang].contentLang,
        html: applySeoToHtml(template, {
          title: '站长控制台｜时猫观象 TOKINEKO',
          description: '时猫观象站点后台管理入口。',
          canonicalUrl: `${baseUrl}/admin`,
          robots: 'noindex, nofollow',
        }),
      };
    }

    const articleMatch = cleanPath.match(/^\/article\/([^/]+)$/);
    if (articleMatch) {
      const slug = decodeURIComponent(articleMatch[1]);
      const art = published.find((a) => a.slug === slug);
      if (art) {
        return {
          status: 200,
          contentLanguage: LOCALE_META[art.lang].contentLang,
          html: injectArticleSeoHtml(template, art, baseUrl, published),
        };
      }
      return {
        status: 404,
        contentLanguage: LOCALE_META[routeLang].contentLang,
        html: applySeoToHtml(template, {
          title: '未找到该专栏文章｜时猫观象 TOKINEKO',
          description: '您访问的命理专栏页面不存在或已下线，请返回观象专栏浏览全部文章。',
          canonicalUrl: `${baseUrl}/articles`,
          robots: 'noindex, follow',
        }),
      };
    }

    if (cleanPath === '/wiki') {
      return {
        status: 200,
        contentLanguage: LOCALE_META[routeLang].contentLang,
        html: injectWikiHubSeoHtml(template, routeLang, baseUrl),
      };
    }

    const wikiMatch = cleanPath.match(/^\/wiki\/([^/]+)$/);
    if (wikiMatch) {
      const slug = decodeURIComponent(wikiMatch[1]);
      const topic = getWikiTopicBySlug(slug);
      if (topic) {
        return {
          status: 200,
          contentLanguage: LOCALE_META[routeLang].contentLang,
          html: injectWikiTopicSeoHtml(template, topic, routeLang, baseUrl),
        };
      }
      return {
        status: 404,
        contentLanguage: LOCALE_META[routeLang].contentLang,
        html: applySeoToHtml(template, {
          title: '未找到該命理百科條目｜時猫觀象 TOKINEKO',
          description: '您訪問的百科條目不存在，請返回命理百科圖鑑瀏覽全部八字神煞與紫微主星解析。',
          canonicalUrl: `${baseUrl}${localizedPath(routeLang, '/wiki')}`,
          robots: 'noindex, follow',
        }),
      };
    }

    const bioSlug = sanitizeVanitySlug(store.bioPage.slug);
    if (cleanPath === `/${bioSlug}` || cleanPath === '/links' || cleanPath === '/tokineko') {
      return {
        status: 200,
        contentLanguage: LOCALE_META[routeLang].contentLang,
        html: injectBioSeoHtml(template, store.bioPage, baseUrl),
      };
    }

    if (cleanPath === '/articles') {
      const canonicalUrl = `${baseUrl}${langPrefix === '/zh-CN' ? '' : langPrefix}/articles`;
      const itemsHtml = localizedPublished
        .slice(0, 30)
        .map(
          (a) =>
            `<li><a href="${escapeHtml(baseUrl)}/article/${encodeURIComponent(a.slug)}">${escapeHtml(a.title)}</a> — ${escapeHtml(a.excerpt)}</li>`
        )
        .join('');

      const articlesMeta =
        routeLang === 'ja-JP'
          ? {
              htmlLang: 'ja',
              ogLocale: 'ja_JP',
              title: '観象コラム · 四柱推命・紫微斗数・年運ガイド｜時猫観象',
              description:
                '真太陽時の原理、五行バランス、四柱推命と紫微斗数の読み解き方をやさしく解説するコラム一覧。',
              keywords: '四柱推命,紫微斗数,真太陽時,年運コラム,時猫観象',
              h1: '観象コラム · 四柱推命と紫微斗数の解説',
              homeName: 'ホーム',
              colName: '観象コラム',
            }
          : routeLang === 'zh-TW'
            ? {
                htmlLang: 'zh-Hant',
                ogLocale: 'zh_TW',
                title: '觀象專欄 · 八字神煞、紫微斗數與流年科普百科｜時猫觀象',
                description:
                  '用白話溫柔拆解華蓋、太極貴人、七殺、真太陽時校準與紫微十四主星，讓零基礎讀者也能看懂自己的八字與紫微命盤。',
                keywords: '八字科普,紫微斗數教學,神煞解釋,華蓋,太極貴人,真太陽時原理,時猫觀象',
                h1: '觀象專欄 · 八字神煞與紫微斗數科普',
                homeName: '首頁',
                colName: '觀象專欄',
              }
            : {
                htmlLang: 'zh-Hans',
                ogLocale: 'zh_CN',
                title: '观象专栏 · 八字神煞、紫微斗数与流年科普百科｜时猫观象',
                description:
                  '用白话温柔拆解华盖、太极贵人、七杀、真太阳时校准与紫微十四主星，让零基础读者也能看懂自己的八字与紫微命盘。',
                keywords: '八字科普,紫微斗数教程,神煞解释,华盖,太极贵人,真太阳时原理,命理专栏,时猫观象',
                h1: '观象专栏 · 八字神煞与紫微斗数科普',
                homeName: '首页',
                colName: '观象专栏',
              };

      return {
        status: 200,
        contentLanguage: LOCALE_META[routeLang].contentLang,
        html: applySeoToHtml(template, {
          title: articlesMeta.title,
          description: articlesMeta.description,
          keywords: articlesMeta.keywords,
          canonicalUrl,
          htmlLang: articlesMeta.htmlLang,
          ogLocale: articlesMeta.ogLocale,
          ogSiteName: LOCALE_META[routeLang].siteName,
          hreflangs: hreflangCluster(baseUrl, '/articles'),
          rssFeed: rssAlternateLink(baseUrl, routeLang),
          jsonLd: {
            '@context': 'https://schema.org',
            '@graph': [
              {
                '@type': 'CollectionPage',
                name: articlesMeta.h1,
                url: canonicalUrl,
                inLanguage: LOCALE_META[routeLang].contentLang,
                mainEntity: {
                  '@type': 'ItemList',
                  itemListElement: localizedPublished.slice(0, 20).map((a, idx) => ({
                    '@type': 'ListItem',
                    position: idx + 1,
                    url: `${baseUrl}/article/${encodeURIComponent(a.slug)}`,
                    name: a.title,
                  })),
                },
              },
              {
                '@type': 'BreadcrumbList',
                itemListElement: [
                  { '@type': 'ListItem', position: 1, name: articlesMeta.homeName, item: `${baseUrl}${localizedPath(routeLang, '/')}` },
                  { '@type': 'ListItem', position: 2, name: articlesMeta.colName, item: canonicalUrl },
                ],
              },
            ],
          },
          rootHtml: `<main style="max-width:760px;margin:0 auto;padding:32px 20px"><h1>${escapeHtml(articlesMeta.h1)}</h1><ul>${itemsHtml}</ul></main>`,
        }),
      };
    }

    // Tool pages (/ziwei, /palm, /compatibility, /daily, /about) — localized per language prefix
    const toolSeo = buildToolPageSeo(cleanPath, routeLang, baseUrl);
    if (toolSeo) {
      return {
        status: 200,
        contentLanguage: LOCALE_META[routeLang].contentLang,
        html: applySeoToHtml(template, toolSeo),
      };
    }

    if (cleanPath !== '/') {
      const title = routeLang === 'ja-JP' ? 'ページが見つかりません'
        : routeLang === 'zh-TW' ? '找不到此頁面' : '找不到此页面';
      const home = localizedPath(routeLang, '/');
      return {
        status: 404,
        contentLanguage: LOCALE_META[routeLang].contentLang,
        html: applySeoToHtml(template, {
          title: title + ' | TOKINEKO',
          description: title,
          htmlLang: LOCALE_META[routeLang].htmlLang,
          canonicalUrl: baseUrl + home,
          robots: 'noindex, follow',
          rootHtml: `<main data-page-not-found style="max-width:680px;margin:12vh auto;padding:24px;color:#FAF7F2"><h1>404 · ${title}</h1><a style="color:#F5C96B;text-decoration:underline" href="${home}">TOKINEKO</a></main>`,
        }),
      };
    }

    // Home page ('/', '/zh-CN', '/zh-TW', '/ja') — strictly isolated by language, core tools only in nav
    const latestLinksHtml = localizedPublished
      .slice(0, 8)
      .map(
        (a) =>
          `<li><a href="${escapeHtml(baseUrl)}/article/${encodeURIComponent(a.slug)}">${escapeHtml(a.title)}</a></li>`
      )
      .join('');

    const homeCopy =
      routeLang === 'ja-JP'
        ? {
            htmlLang: 'ja',
            ogLocale: 'ja_JP',
            canonical: `${baseUrl}/ja`,
            title: '時猫観象 TOKINEKO — 無料・真太陽時 四柱推命 × 紫微斗数 精密命盤',
            desc: '時猫観象（TOKINEKO）は、日本・台湾・海外主要都市の経度から真太陽時を補正し、四柱推命と紫微斗数十二宮の精密命盤・相性診断・毎日のおみくじを無料で提供します。',
            h1: '時猫観象 TOKINEKO — 無料・真太陽時 四柱推命 × 紫微斗数',
            lead: '生年月日と出生地から真太陽時を自動補正し、ブラウザ内で即時演算（ログイン中は履歴を7日間保存）。',
            navZiwei: '紫微斗数十二宮 精密排盤・三方四正インタラクティブ',
            navPalm: 'AI 宋式手相鑑定・掌紋精析',
            navCompat: '無料・二人の相性合盤（四柱推命 × 紫微斗数）',
            navDaily: '今日の干支おみくじ · 毎日の観象霊籤',
            navArticles: '観象コラム · 四柱推命・紫微斗数ガイド',
            colHeading: '最新コラム',
          }
        : routeLang === 'zh-TW'
          ? {
              htmlLang: 'zh-Hant',
              ogLocale: 'zh_TW',
              canonical: `${baseUrl}/zh-TW`,
              title: '時猫觀象 TOKINEKO — 免費真太陽時八字排盤 × 紫微斗數合參 · 雙人合盤',
              desc: '時猫觀象（TOKINEKO）提供免費線上真太陽時八字排盤與紫微斗數十二宮合參，支援台灣、港澳、大陸與日本經度校準，內建五行喜忌、神煞百科、雙人合盤契合度與每日干支靈籤。',
              h1: '時猫觀象 TOKINEKO — 免費真太陽時八字排盤 × 紫微斗數合參',
              lead: '輸入出生日期、時間與出生城市，純本地即時演算（登入後保留 7 天紀錄），精準呈現真太陽時八字四柱與紫微斗數十二宮互動命盤。',
              navZiwei: '免費紫微斗數十二宮命盤 · 三方四正與古籍出處詳解',
              navPalm: '宋式 AI 手相詳批 · 左右手掌紋精析',
              navCompat: '免費雙人合盤 · 八字合婚與情侶契合度測算',
              navDaily: '每日觀象靈籤 · 今日干支運勢與宜忌',
              navArticles: '觀象專欄 · 八字神煞與紫微斗數科普',
              colHeading: '最新命理科普專欄',
            }
          : {
              htmlLang: 'zh-Hans',
              ogLocale: 'zh_CN',
              canonical: `${baseUrl}/`,
              title: '时猫观象 TOKINEKO — 免费真太阳时八字排盘 × 紫微斗数合参 · 双人合盘',
              desc: '时猫观象（TOKINEKO）提供免费在线真太阳时八字排盘与紫微斗数十二宫合参，支持中国大陆、台湾、香港与日本经度校准，内置五行喜忌、神煞百科、双人合盘契合度与每日干支灵签。',
              h1: '时猫观象 TOKINEKO — 免费真太阳时八字排盘 × 紫微斗数合参',
              lead: '输入出生日期、时间与出生城市，纯本地实时演算（登录后保留 7 天记录），自动计算真太阳时八字四柱、五行强弱、十神、神煞百科与紫微斗数十二宫三方四正互动命盘。',
              navZiwei: '免费紫微斗数十二宫命盘 · 三方四正与古籍出处详解',
              navPalm: '宋式 AI 手相详批 · 左右手掌纹精析',
              navCompat: '免费双人合盘 · 八字合婚与情侣契合度测算',
              navDaily: '每日观象灵签 · 今日干支运势与宜忌',
              navArticles: '观象专栏 · 八字神煞与紫微斗数科普',
              colHeading: '最新命理科普专栏',
            };

    const homeHref = (p: string) => escapeHtml(`${baseUrl}${localizedPath(routeLang, p)}`);
    const wikiNavLabel =
      routeLang === 'ja-JP'
        ? '命理百科図鑑 · 神煞・通変星・紫微主星 24選'
        : routeLang === 'zh-TW'
          ? '命理百科圖鑑 · 八字神煞、十神格局與紫微主星詳解'
          : '命理百科图鉴 · 八字神煞、十神格局与紫微主星详解';
    const homeRootHtml = `<main style="max-width:820px;margin:0 auto;padding:32px 20px;color:#1E1D1B"><h1>${escapeHtml(homeCopy.h1)}</h1><p>${escapeHtml(homeCopy.lead)}</p><nav><ul><li><a href="${homeHref('/ziwei')}">${escapeHtml(homeCopy.navZiwei)}</a></li><li><a href="${homeHref('/palm')}">${escapeHtml(homeCopy.navPalm)}</a></li><li><a href="${homeHref('/compatibility')}">${escapeHtml(homeCopy.navCompat)}</a></li><li><a href="${homeHref('/daily')}">${escapeHtml(homeCopy.navDaily)}</a></li><li><a href="${homeHref('/articles')}">${escapeHtml(homeCopy.navArticles)}</a></li><li><a href="${homeHref('/wiki')}">${escapeHtml(wikiNavLabel)}</a></li></ul></nav>${latestLinksHtml ? `<section><h2>${escapeHtml(homeCopy.colHeading)}</h2><ul>${latestLinksHtml}</ul></section>` : ''}${renderHomeFaqHtml(routeLang)}</main>`;

    return {
      status: 200,
      contentLanguage: LOCALE_META[routeLang].contentLang,
      html: applySeoToHtml(template, {
        title: homeCopy.title,
        description: homeCopy.desc,
        keywords: HOME_KEYWORDS[routeLang],
        canonicalUrl: homeCopy.canonical,
        htmlLang: homeCopy.htmlLang,
        ogLocale: homeCopy.ogLocale,
        ogSiteName: LOCALE_META[routeLang].siteName,
        hreflangs: hreflangCluster(baseUrl, '/'),
        rssFeed: rssAlternateLink(baseUrl, routeLang),
        ogImage: `${baseUrl}/og-cover.png`,
        jsonLd: buildHomeJsonLd(routeLang, baseUrl, homeCopy.h1, homeCopy.desc),
        rootHtml: homeRootHtml,
      }),
    };
  };

  // API callers always expect JSON, including for missing endpoints.
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'NOT_FOUND' });
  });

  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });

    app.use(vite.middlewares);

    app.use('*', async (req, res, next) => {
      try {
        const url = req.originalUrl;
        let template = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
        template = await vite.transformIndexHtml(url, template);
        const result = applyDynamicSeo(template, url, req);
        res
          .status(result.status)
          .set({ 'Content-Type': 'text/html; charset=utf-8', 'Content-Language': result.contentLanguage })
          .end(result.html.replace('</body>', () => `<noscript><footer>${policyNav()}</footer></noscript></body>`));
      } catch (e) {
        next(e);
      }
    });
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    // Only the Vite shell is immutable for the lifetime of a production build.
    // Continue resolving CMS content, language and metadata per request.
    const template = fs.readFileSync(path.resolve(distDir, 'index.html'), 'utf8');
    app.use(
      express.static(distDir, {
        index: false,
        etag: true,
        lastModified: true,
        setHeaders(res, filePath) {
          const rel = path.relative(distDir, filePath).split(path.sep).join('/');
          const isHashedViteAsset =
            rel.startsWith('assets/') &&
            !rel.startsWith('assets/aistudio/') &&
            /-[A-Za-z0-9_-]{8,}\.[a-z0-9]+$/i.test(rel);
          if (isHashedViteAsset) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          } else {
            res.setHeader('Cache-Control', 'public, max-age=86400, stale-while-revalidate=604800');
          }
        },
      })
    );

    app.use('*', (req, res) => {
      const result = applyDynamicSeo(template, req.originalUrl, req);
      if (result.privatePage) {
        res.setHeader('Referrer-Policy', 'no-referrer');
        res.setHeader('X-Robots-Tag', 'noindex, nofollow');
      }
      const cacheControl = result.privatePage
        ? 'no-store, no-cache, must-revalidate, private'
        : result.status >= 400
          ? 'no-store'
          : 'public, max-age=0, s-maxage=60, stale-while-revalidate=300';
      res
        .status(result.status)
        .set({
          'Content-Type': 'text/html; charset=utf-8',
          'Content-Language': result.contentLanguage,
          'Cache-Control': cacheControl,
          Vary: 'Accept-Encoding',
        })
        .end(result.html.replace('</body>', () => `<noscript><footer>${policyNav()}</footer></noscript></body>`));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Tokineko full-stack server running on http://0.0.0.0:${PORT}`);

    // Lightweight built-in daily SEO & auto-post scheduler (checks every 5 min in UTC+8)
    setInterval(() => {
      try {
        const store = ensureStore();
        if (!store.scheduler.enabled) return;
        const now = new Date();
        const utc8 = new Date(now.getTime() + 8 * 60 * 60 * 1000);
        const todayStr = `${utc8.getUTCFullYear()}-${String(utc8.getUTCMonth() + 1).padStart(2, '0')}-${String(utc8.getUTCDate()).padStart(2, '0')}`;
        const currentHour = utc8.getUTCHours();
        if (store.scheduler.lastRunDate === todayStr) return;
        if (currentHour < store.scheduler.runHourUtc8) return;

        const configuredBase = (process.env.APP_URL || '').trim();
        const domain = (process.env.APP_DOMAIN || '').trim();
        const baseUrl =
          configuredBase && configuredBase !== 'MY_APP_URL'
            ? configuredBase.replace(/\/$/, '')
            : domain
              ? `https://${domain}`
              : `http://localhost:${PORT}`;

        void runDailySeoAutomationJob(baseUrl, false);
      } catch {
        // Never crash background ticker
      }
    }, 5 * 60 * 1000);
  });
}

startServer();
