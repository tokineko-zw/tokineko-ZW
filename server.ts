import { publicArticle } from './server/publicArticle';
import { localizeBioLink } from './src/lib/bioCopy';
import { READING_NOTES } from './server/readingNotes';
import { SEED_ARTICLES } from './server/seedArticles';
import { resolveLineContact, LINE_OFFICIAL_ID } from './src/lib/lineOfficial';
import 'dotenv/config';
import { digitalCheckout, policyNav, policyPaths, renderPolicy, publicSupportEmail, supportEmail } from './server/policies';
import express, { type Request, type Response, type NextFunction } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import net from 'net';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { Solar } from 'lunar-javascript';
import { computeDualChart } from './src/lib/astroEngine';
import { visitorLanguage, unknownLocation } from './server/visitorLanguage';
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
  NAV_LABELS,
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
import { registerModelSettings } from './server/modelSettings';
import { isQwenConfigured } from './server/qwenClient';
import { checkRateBucket, sharedAiGuard } from './server/aiGuard';
import { registerMemberRoutes } from './server/memberService';
import {
  atomicWriteJson,
  buildSanitizedBackupSnapshot,
  readExistingStore,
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

const CURRENT_SEED_VERSION = 5;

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
    autoPushSocial: false,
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
  return checkRateBucket(trackRateMap, ip, 120, 60_000, 4096, false);
}

// Rate limiter for n8n automation endpoints (max 30 requests per IP per minute)
const autoRateMap = new Map<string, { count: number; resetAt: number }>();
function checkAutomationRateLimit(ip: string): boolean {
  return checkRateBucket(autoRateMap, ip, 30, 60_000, 4096, false);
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
  handle: LINE_OFFICIAL_ID,
  tagline: '八字 × 紫微斗數合參｜真太陽時校準 · 繁／簡／日三語免費排盤',
  showDailyFortune: true,
  showQrCard: true,
  links: [
    {
      id: 'bio-compat',
      title: '雙人合盤 · 免費速覽，完整報告付費',
      subtitle: '情侶 · 曖昧 · 夫妻 · 朋友 · 家人 · 事業合夥五行互補與契合度',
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
  const readRes = readExistingStore<Partial<CmsStoreData>>(STORE_PATH, 'articles', ['articles','bookings','unlockCodes','trendReports','socialPosts']);
  const parsed = readRes.data;
  let articles = Array.isArray(parsed.articles) ? parsed.articles : SEED_ARTICLES;
  const prevVersion = typeof parsed.seedVersion === 'number' ? parsed.seedVersion : 1;
  let shouldPersistMigration = readRes.recoveredFromBackup;

  if (prevVersion < CURRENT_SEED_VERSION) {
    const existingIds = new Set(articles.map((a) => a.id));
    const existingSlugs = new Set(articles.map((a) => a.slug));
    // Version 5 only adds the new column. Do not republish deleted articles on existing v4 sites.
    const additions = prevVersion < 4 ? SEED_ARTICLES : READING_NOTES;
    const newSeeds = additions.filter(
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
  return checkRateBucket(chatRateBuckets, ip, 20, 60_000);
}

const unlockRateBuckets = new Map<string, { count: number; resetAt: number }>();

function checkUnlockRateLimit(ip: string): boolean {
  return checkRateBucket(unlockRateBuckets, ip, 15, 15 * 60_000);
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
    () => opts.robots?.startsWith('noindex') ? '' : `<link rel="canonical" href="${safeCanonical}" />${hreflangTags}${rssTag}`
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
    .map(publicArticle)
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

function injectBioSeoHtml(templateHtml: string, bio: BioPageConfig, baseUrl: string, lang: Lang): string {
  const pageTitle = `${bio.displayName} (${bio.handle})｜官方社群传送门`;
  const pageDesc = bio.tagline || '八字 × 紫微斗数合参｜免费真太阳时个人排盘、双人合盘与预约咨询';
  const canonicalUrl = `${baseUrl}/${encodeURIComponent(bio.slug)}`;
  const linksListHtml = bio.links
    .filter((l) => l.enabled)
    .map((l) => localizeBioLink(l, lang))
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
            '五行と喜神・用神、盲派の做功、小六壬、六爻納甲、紫微斗数の四化、三方四正、2027年の丁未を解説。命盤の読み方や立卦の手順を具体例で学べます。',
          keywords: '五行と喜神・用神,盲派の做功,小六壬,六爻納甲,紫微斗数の四化,三方四正,2027年の丁未,四柱推命 百科,神煞 一覧,紫微斗数 主星,華蓋,天乙貴人,魁罡,真太陽時,時猫観象',
          h1: '四柱推命 × 紫微斗数 命理百科図鑑',
          lead: '古籍の原典と現代のキャリア・恋愛・財運の視点を結び、各星があなたの命盤に宿っているかを即時に確認できます。',
          wikiName: '命理百科図鑑',
        }
      : routeLang === 'zh-TW'
        ? {
            title: '八字神煞 × 紫微主星命理百科圖鑑（古籍出處＋白話解析）｜時猫觀象',
            description:
              '五行喜用神、盲派做功、小六壬、六爻納甲、紫微四化、三方四正、2027丁未年等專題，從命盤實例了解取用、宮位與起卦步驟。',
            keywords: '五行喜用神,盲派做功,小六壬,六爻納甲,紫微四化,三方四正,2027丁未年,八字神煞百科,紫微主星解析,華蓋星,天乙貴人,魁罡格,傷官配印,七殺格,真太陽時,時猫觀象',
            h1: '八字神煞 × 紫微主星 命理百科圖鑑',
            lead: '結合古籍原典與現代職場、感情、財富視角，點擊任一條目即可查閱完整解讀，並一鍵檢測自己的命盤是否帶有此星。',
            wikiName: '命理百科圖鑑',
          }
        : {
            title: '八字神煞 × 紫微主星命理百科图鉴（古籍出处＋白话解析）｜时猫观象',
            description:
              '五行喜用神、盲派做功、小六壬、六爻纳甲、紫微四化、三方四正、2027丁未年等专题，从命盘实例了解取用、宫位与起卦步骤。',
            keywords: '五行喜用神,盲派做功,小六壬,六爻纳甲,紫微四化,三方四正,2027丁未年,八字神煞百科,紫微主星解析,华盖星,天乙贵人,魁罡格,伤官配印,七杀格,真太阳时,时猫观象',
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

  const toolPath = topic.recommendedTool === 'single' ? '/' : '/' + topic.recommendedTool;
  const rootHtml = `<main style="max-width:780px;margin:0 auto;padding:32px 20px;font-family:system-ui,sans-serif;color:#2D263D;background:#F8F7FC;border-radius:18px"><nav><a href="${escapeHtml(baseUrl)}${escapeHtml(localizedPath(routeLang, '/'))}">${escapeHtml(meta.homeLabel)}</a> / <a href="${escapeHtml(wikiHubUrl)}">${escapeHtml(wikiHubLabel)}</a></nav><article><h1>${escapeHtml(copy.name)} — ${escapeHtml(copy.subtitle)}</h1><p>${escapeHtml(copy.plainSummary)}</p><blockquote><strong>${escapeHtml(labels.source)}：</strong>${escapeHtml(copy.classicSource)}</blockquote><h2>${escapeHtml(labels.career)}</h2><p>${escapeHtml(copy.career)}</p><h2>${escapeHtml(labels.love)}</h2><p>${escapeHtml(copy.love)}</p><h2>${escapeHtml(labels.wealth)}</h2><p>${escapeHtml(copy.wealth)}</p>${faqHtml ? `<section><h2>${escapeHtml(labels.faq)}</h2>${faqHtml}</section>` : ''}<p><a href="${escapeHtml(baseUrl)}${escapeHtml(localizedPath(routeLang, toolPath))}">${escapeHtml(topic.matchType === 'always_guide' ? NAV_LABELS[routeLang][toolPath] : labels.cta)}</a></p></article>${relatedHtml ? `<section><h2>${escapeHtml(labels.related)}</h2><ul>${relatedHtml}</ul></section>` : ''}</main>`;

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
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Content-Security-Policy', "frame-ancestors 'self'; object-src 'none'; base-uri 'self'");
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
  registerModelSettings(app, requireAdmin, DATA_DIR);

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
    for (const [prefix,lang,locale] of [['','zh-CN','zh-Hans'],['/zh-TW','zh-TW','zh-Hant'],['/ja','ja-JP','ja']] as const) {
      app.get(prefix + route, (_req, res) => {
        res.set('Content-Language', locale + ', en').type('html').send(renderPolicy(route, lang, ensureStore().settings));
      });
    }
  }

  const publicSettings = (settings: SiteSettings) => {
    const email = publicSupportEmail(settings);
    return {
      ...settings, supportEmail: email,
      masterCheckoutUrl: digitalCheckout(settings.masterCheckoutUrl, process.env.MASTER_DIGITAL_CHECKOUT_URL || '', email),
      compatCheckoutUrl: digitalCheckout(settings.compatCheckoutUrl, process.env.COMPAT_DIGITAL_CHECKOUT_URL || '', email),
      palmCheckoutUrl: isQwenConfigured() ? digitalCheckout(settings.palmCheckoutUrl, process.env.PALM_DIGITAL_CHECKOUT_URL || '', email) : '',
    };
  };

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
    res.json({ articles: published.map(publicArticle) });
  });

  app.get('/api/articles/:slug', (req, res) => {
    const store = ensureStore();
    const article = store.articles.find((a) => a.slug === req.params.slug && a.status === 'published');
    if (!article) {
      res.status(404).json({ error: 'Article not found' });
      return;
    }
    res.json({ article: publicArticle(article) });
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
    const edge = visitorLanguage('header', ...headerCandidates);
    if (edge) {
      res.json(edge);
      return;
    }

    const publicIp = extractPublicClientIp(req);
    const location = publicIp ? visitorLanguage('ip', await lookupCountryCodeByIp(publicIp)) : null;
    res.json(location ?? unknownLocation);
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
      '/liuyao': ['0.85', '0.8', '0.8'],
      '/explore': ['0.85', '0.8', '0.8'],
      '/floor-plan': ['0.85', '0.8', '0.8'],
      '/daily': ['0.9', '0.85', '0.85'],
      '/about': ['0.6', '0.5', '0.5'],
    };

    const urls = [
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
      ...policyPaths.flatMap(p => ['', '/zh-TW', '/ja'].map(prefix => `<url><loc>${escapeXml(baseUrl)}${prefix}${p}</loc><priority>0.3</priority></url>`)),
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
      { path: '/liuyao', lastmod: today, freq: 'weekly', prio: '0.85' },
      { path: '/explore', lastmod: today, freq: 'weekly', prio: '0.85' },
      { path: '/floor-plan', lastmod: today, freq: 'weekly', prio: '0.85' },
      { path: '/daily', lastmod: today, freq: 'daily', prio: '0.9' },
      { path: '/articles', lastmod: latestArticleDate, freq: 'daily', prio: '0.9' },
      { path: '/wiki', lastmod: today, freq: 'weekly', prio: '0.9' },
      { path: '/about', lastmod: today, freq: 'monthly', prio: '0.6' },
      { path: `/${bioSlug}`, lastmod: today, freq: 'weekly', prio: '0.8' },
    ];
    const urls = [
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
      ...policyPaths.map(p => `<url><loc>${escapeXml(baseUrl)}${p}</loc><priority>0.3</priority></url>`),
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
      .slice(0, 40).map(publicArticle);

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
      lineQrUrl: body.lineQrUrl === undefined ? store.settings.lineQrUrl : sanitizeUrl(body.lineQrUrl, ''),
      wechatHandle: String(body.wechatHandle ?? store.settings.wechatHandle).trim().slice(0, 60),
      wechatQrUrl: body.wechatQrUrl === undefined ? store.settings.wechatQrUrl : sanitizeUrl(body.wechatQrUrl, ''),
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
      supportEmail: supportEmail(String(body.supportEmail ?? store.settings.supportEmail ?? '')),
      masterCheckoutUrl: sanitizeUrl(body.masterCheckoutUrl ?? store.settings.masterCheckoutUrl, ''),
      compatCheckoutUrl: sanitizeUrl(body.compatCheckoutUrl ?? store.settings.compatCheckoutUrl, ''),
      palmCheckoutUrl: sanitizeUrl(body.palmCheckoutUrl ?? store.settings.palmCheckoutUrl, ''),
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
      handle: String(body.handle ?? store.bioPage.handle).trim().slice(0, 48) || LINE_OFFICIAL_ID,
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
      ...WIKI_TOPICS.flatMap(t => ['', '/zh-TW', '/ja'].map(prefix => `${baseUrl}${prefix}/wiki/${encodeURIComponent(t.slug)}`)),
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
    let createdArticle: CmsArticle | null = null;
    let createdBatch: SocialPostBatchRecord | null = null;
    let indexNowMessage = '';
    let pushOk = false;
    const steps: string[] = [];
    dailyJobRunning = true;
    try {
      const astro = buildDailyAstronomicalContext();
      const initialStore = ensureStore();
      const cfg = initialStore.scheduler;
      const bioSlug = sanitizeVanitySlug(initialStore.bioPage.slug);

      if (cfg.generateArticle) {
        const gen = await generateDailySeoArticle({
          lang: cfg.lang,
          baseUrl,
          bioSlug,
        });
        // AI generation yields to other CMS writes. Merge into a fresh disk snapshot.
        const store = ensureStore();
        let slug = sanitizeSlug(gen.slug) || `daily-${astro.date}`;
        if (store.articles.some((a) => a.slug === slug)) {
          slug = `${slug.slice(0, 52)}-${crypto.randomBytes(2).toString('hex')}`;
        }
        const now = new Date().toISOString();
        const status: 'published' | 'draft' = cfg.autoPublishArticle === true && store.scheduler.autoPublishArticle === true ? 'published' : 'draft';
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
        if (status === 'published') store.automation.totalPublished += 1;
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

        // Never forward drafts. Recheck approval and publication after social generation.
        const current = ensureStore();
        if (
          cfg.autoPushSocial === true && cfg.autoPublishArticle === true &&
          current.scheduler.autoPushSocial === true && current.scheduler.autoPublishArticle === true &&
          createdArticle?.status === 'published' &&
          current.articles.some(a => a.id === createdArticle?.id && a.status === 'published')
        ) {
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
    return checkRateBucket(palmRateMap, ip, 25, 10 * 60_000, 4096, false);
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

    const normalizedCode = check.item.code.toUpperCase();
    const release = sharedAiGuard.acquirePalm(normalizedCode);
    if (typeof release !== 'function') {
      const error = {
        INVALID_LIMIT: '此解鎖碼今日無效圖片重試次數已達上限，請明日再試（未扣除次數）。',
        DAILY_LIMIT: '今日分析次數已達全站上限，請明日再試（未扣除次數）。',
        BUSY: '目前分析請求較多，請稍後再試（未扣除次數）。',
      }[release];
      res.status(429).json({ error });
      return;
    }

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
        sharedAiGuard.palmInvalidDaily.consume(normalizedCode);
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
    } finally {
      release();
    }
  });

  // ========================
  // Chart-Attached Consultation Bookings (Public Submit + Admin CRM + Optional n8n Push)
  // ========================
  const bookingRateMap = new Map<string, { count: number; resetAt: number }>();
  const checkBookingRateLimit = (ip: string): boolean => {
    return checkRateBucket(bookingRateMap, ip, 6, 15 * 60_000, 4096, false);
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
    if (savedArticle.status === 'published') store.automation.totalPublished += 1;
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
          html: injectArticleSeoHtml(template, publicArticle(art), baseUrl, published),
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
        html: injectBioSeoHtml(template, store.bioPage, baseUrl, routeLang),
      };
    }

    if (cleanPath === '/articles') {
      const canonicalUrl = `${baseUrl}${langPrefix === '/zh-CN' ? '' : langPrefix}/articles`;
      const itemsHtml = localizedPublished
        .slice(0, 30).map(publicArticle)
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
                  itemListElement: localizedPublished.slice(0, 20).map(publicArticle).map((a, idx) => ({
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
    const toolSeo = buildToolPageSeo(cleanPath, routeLang, baseUrl,
      cleanPath === '/palm' ? publicSettings(store.settings) : undefined);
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
      .slice(0, 8).map(publicArticle)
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
            navCompat: '二人の相性合盤（四柱推命 × 紫微斗数）',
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
              navCompat: '雙人合盤 · 八字合婚與情侶契合度測算',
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
              navCompat: '双人合盘 · 八字合婚与情侣契合度测算',
              navDaily: '每日观象灵签 · 今日干支运势与宜忌',
              navArticles: '观象专栏 · 八字神煞与紫微斗数科普',
              colHeading: '最新命理科普专栏',
            };

    const homeHref = (p: string) => escapeHtml(`${baseUrl}${localizedPath(routeLang, p)}`);
    const wikiNavLabel =
      routeLang === 'ja-JP'
        ? '命理百科図鑑 · 神煞・通変星・紫微主星'
        : routeLang === 'zh-TW'
          ? '命理百科圖鑑 · 八字神煞、十神格局與紫微主星詳解'
          : '命理百科图鉴 · 八字神煞、十神格局与紫微主星详解';
    const extraToolLinks = ['/liuyao', '/floor-plan', '/daily'].map(path =>
      `<li><a href="${homeHref(path)}">${escapeHtml(NAV_LABELS[routeLang][path])}</a></li>`
    ).join('');
    const featuredLinks = [
      'wuxing-xiyong', 'true-solar-time', 'bazi-hehun', 'mangpai-zuogong', 'ziwei-sihua',
      'ziwei-sanfang-sizheng', 'dayun-liunian', 'liuyao-najia', 'xiaoliuren', 'dingwei-2027',
    ].map(slug => {
      const topic = getWikiTopicBySlug(slug);
      return topic ? `<li><a href="${homeHref('/wiki/' + slug)}">${escapeHtml(topic.copy[routeLang].name)}</a></li>` : '';
    }).join('');
    const homeRootHtml = `<main style="max-width:820px;margin:0 auto;padding:32px 20px;color:#1E1D1B"><h1>${escapeHtml(homeCopy.h1)}</h1><p>${escapeHtml(homeCopy.lead)}</p><nav><ul><li><a href="${homeHref('/ziwei')}">${escapeHtml(homeCopy.navZiwei)}</a></li><li><a href="${homeHref('/palm')}">${escapeHtml(homeCopy.navPalm)}</a></li><li><a href="${homeHref('/compatibility')}">${escapeHtml(homeCopy.navCompat)}</a></li><li><a href="${homeHref('/explore')}">${routeLang === 'ja-JP' ? 'その他のツール' : '其他工具'}</a></li><li><a href="${homeHref('/articles')}">${escapeHtml(homeCopy.navArticles)}</a></li><li><a href="${homeHref('/wiki')}">${escapeHtml(wikiNavLabel)}</a></li>${extraToolLinks}</ul></nav><section><h2>${escapeHtml(wikiNavLabel)}</h2><ul>${featuredLinks}</ul></section>${latestLinksHtml ? `<section><h2>${escapeHtml(homeCopy.colHeading)}</h2><ul>${latestLinksHtml}</ul></section>` : ''}${renderHomeFaqHtml(routeLang)}</main>`;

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
          .end(result.html.replace('</body>', () => `<noscript><footer>${policyNav(true, 'zh-CN', ensureStore().settings)}</footer></noscript></body>`));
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
          if (rel === 'sw.js') {
            res.setHeader('Cache-Control', 'no-cache');
            return;
          }
          if (rel === 'manifest.webmanifest') {
            res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
          }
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
    app.use('/assets', (_req, res) => res.status(404).type('text/plain').send('Not Found'));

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
          : 'public, max-age=0, s-maxage=300, stale-while-revalidate=86400';
      res
        .status(result.status)
        .set({
          'Content-Type': 'text/html; charset=utf-8',
          'Content-Language': result.contentLanguage,
          'Cache-Control': cacheControl,
          Vary: 'Accept-Encoding',
        })
        .end(result.html.replace('</body>', () => `<noscript><footer>${policyNav(true, 'zh-CN', ensureStore().settings)}</footer></noscript></body>`));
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

        void runDailySeoAutomationJob(baseUrl, false).catch(err => console.error('Daily SEO job failed', err));
      } catch {
        // Never crash background ticker
      }
    }, 5 * 60 * 1000);
  });
}

startServer();
