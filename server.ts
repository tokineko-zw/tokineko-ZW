import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import net from 'net';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { Solar } from 'lunar-javascript';
import { computeDualChart } from './src/lib/astroEngine';
import type { Lang } from './src/lib/i18n';
import type {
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
  SiteSettings,
  UnlockCodeItem,
} from './src/lib/cmsTypes';

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'cms-store.json');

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
}

const CURRENT_SEED_VERSION = 2;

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
  'api',
  'article',
  'articles',
  'assets',
  'src',
  'dist',
  'admin',
  'sitemap.xml',
  'robots.txt',
  'favicon.ico',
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
  lineHandle: '@tokineko_ai',
  lineQrUrl: '/assets/qr-line-song.png',
  wechatHandle: 'tokineko_bazi',
  wechatQrUrl: '/assets/qr-wechat-song.png',
  threadsUrl: 'https://www.threads.net',
  instagramUrl: 'https://www.instagram.com',
  xUrl: 'https://x.com',
  xiaohongshuUrl: '',
  douyinUrl: '',
  linktreeUrl: 'https://linktr.ee',
  priceCompatTw: 'NT$ 390',
  priceMasterTw: 'NT$ 890',
  priceCompatCn: '¥ 89',
  priceMasterCn: '¥ 199',
  priceCompatJp: '¥ 1,980',
  priceMasterJp: '¥ 4,280',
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
];

function ensureStore(): CmsStoreData {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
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
    };
    fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<CmsStoreData>;
    let articles = Array.isArray(parsed.articles) ? parsed.articles : SEED_ARTICLES;
    const prevVersion = typeof parsed.seedVersion === 'number' ? parsed.seedVersion : 1;
    let shouldPersistMigration = false;

    if (prevVersion < CURRENT_SEED_VERSION) {
      const existingIds = new Set(articles.map((a) => a.id));
      const newSeeds = SEED_ARTICLES.filter((a) => !existingIds.has(a.id));
      if (newSeeds.length > 0) {
        articles = [...newSeeds, ...articles];
      }
      shouldPersistMigration = true;
    }

    const hydrated: CmsStoreData = {
      seedVersion: CURRENT_SEED_VERSION,
      adminHash: parsed.adminHash ?? null,
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) },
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
    };

    if (shouldPersistMigration) {
      fs.writeFileSync(STORE_PATH, JSON.stringify(hydrated, null, 2), 'utf8');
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
    };
  }
}

function writeStore(data: CmsStoreData): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmp = path.resolve(DATA_DIR, `cms-store.${process.pid}.tmp`);
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmp, STORE_PATH);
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
  ogType?: 'website' | 'article' | 'profile';
  ogImage?: string;
  robots?: string;
  jsonLd?: Record<string, unknown>;
  rootHtml?: string;
}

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
  html = html.replace(
    /<link\s+rel="canonical"[\s\S]*?\/>/,
    () => `<link rel="canonical" href="${safeCanonical}" />`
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
  html = html.replace(
    /<meta\s+property="og:type"[\s\S]*?\/>/,
    () => `<meta property="og:type" content="${safeOgType}" />`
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
    .filter((a) => a.id !== article.id)
    .slice(0, 4)
    .map(
      (a) =>
        `<li><a href="${escapeHtml(baseUrl)}/article/${encodeURIComponent(a.slug)}">${escapeHtml(a.title)}</a></li>`
    )
    .join('');

  const rootHtml = `<main style="max-width:760px;margin:0 auto;padding:32px 20px;font-family:serif;color:#1E1D1B"><nav><a href="${escapeHtml(baseUrl)}/">首页</a> / <a href="${escapeHtml(baseUrl)}/articles">观象专栏</a></nav><article><h1>${escapeHtml(article.title)}</h1><p>${escapeHtml(article.excerpt)}</p>${renderMarkdownToSafeCrawlerHtml(article.content)}</article>${relatedLinksHtml ? `<section><h2>延伸阅读</h2><ul>${relatedLinksHtml}</ul></section>` : ''}</main>`;

  return applySeoToHtml(templateHtml, {
    title: pageTitle,
    description: pageDesc,
    keywords: article.keywords.join(','),
    canonicalUrl,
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
          inLanguage: article.lang,
          keywords: article.keywords.join(', '),
          datePublished: article.createdAt,
          dateModified: article.updatedAt,
          author: {
            '@type': 'Organization',
            name: '时猫观象 TOKINEKO',
            url: `${baseUrl}/`,
          },
          publisher: {
            '@type': 'Organization',
            name: '时猫观象 TOKINEKO',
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
            { '@type': 'ListItem', position: 1, name: '首页', item: `${baseUrl}/` },
            { '@type': 'ListItem', position: 2, name: '观象专栏', item: `${baseUrl}/articles` },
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

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  // Ensure initial store exists
  ensureStore();

  // ========================
  // Public Read APIs
  // ========================
  app.get('/api/settings', (_req, res) => {
    const store = ensureStore();
    res.json({ settings: store.settings });
  });

  app.get('/api/links', (_req, res) => {
    const store = ensureStore();
    res.json({ bioPage: store.bioPage, settings: store.settings });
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

    const urls = [
      `<url><loc>${escapeXml(baseUrl)}/</loc><lastmod>${today}</lastmod><changefreq>daily</changefreq><priority>1.0</priority></url>`,
      `<url><loc>${escapeXml(baseUrl)}/compatibility</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>0.9</priority></url>`,
      `<url><loc>${escapeXml(baseUrl)}/daily</loc><lastmod>${today}</lastmod><changefreq>daily</changefreq><priority>0.9</priority></url>`,
      `<url><loc>${escapeXml(baseUrl)}/articles</loc><lastmod>${latestArticleDate}</lastmod><changefreq>daily</changefreq><priority>0.9</priority></url>`,
      `<url><loc>${escapeXml(baseUrl)}/about</loc><lastmod>${today}</lastmod><changefreq>monthly</changefreq><priority>0.6</priority></url>`,
      `<url><loc>${escapeXml(baseUrl)}/${escapeXml(bioSlug)}</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>0.8</priority></url>`,
      ...published.map(
        (a) =>
          `<url><loc>${escapeXml(baseUrl)}/article/${escapeXml(encodeURIComponent(a.slug))}</loc><lastmod>${escapeXml(a.updatedAt.slice(0, 10))}</lastmod><changefreq>weekly</changefreq><priority>0.8</priority></url>`
      ),
    ];
    res.type('application/xml').send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`
    );
  });

  app.get('/robots.txt', (req, res) => {
    const baseUrl = getBaseUrl(req);
    res
      .type('text/plain')
      .send(`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nSitemap: ${baseUrl}/sitemap.xml\n`);
  });

  // ========================
  // Admin Auth & First-Run Setup
  // ========================
  app.get('/api/admin/status', (req, res) => {
    const store = ensureStore();
    const envPass = (process.env.ADMIN_PASSWORD || '').trim();
    const mode = envPass ? 'env' : store.adminHash ? 'claimed' : 'needs_setup';
    const authenticated = verifyToken(extractBearer(req));
    res.json({ mode, authenticated });
  });

  app.post('/api/admin/setup', (req, res) => {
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
    };
    store.settings = next;
    writeStore(store);
    res.json({ settings: next });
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

    if (envKey) {
      return {
        configured: true,
        source: 'env',
        keyPrefix: `${envKey.slice(0, 6)}••••`,
        createdAt: store.automation.createdAt,
        lastUsedAt: store.automation.lastUsedAt,
        totalPublished: store.automation.totalPublished,
        difyConfigured,
        n8nChatConfigured,
        bookingWebhookConfigured,
      };
    }
    if (store.automation.keyHash) {
      return {
        configured: true,
        source: 'generated',
        keyPrefix: store.automation.keyPrefix,
        createdAt: store.automation.createdAt,
        lastUsedAt: store.automation.lastUsedAt,
        totalPublished: store.automation.totalPublished,
        difyConfigured,
        n8nChatConfigured,
        bookingWebhookConfigured,
      };
    }
    return {
      configured: false,
      source: 'none',
      keyPrefix: '',
      createdAt: null,
      lastUsedAt: store.automation.lastUsedAt,
      totalPublished: store.automation.totalPublished,
      difyConfigured,
      n8nChatConfigured,
      bookingWebhookConfigured,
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

    // Optional instant push notification to owner via n8n webhook (env-only, SSRF-checked)
    const bookingWebhookUrl = isSafeOutboundAgentUrl(process.env.N8N_BOOKING_WEBHOOK_URL || '');
    if (bookingWebhookUrl) {
      const token = (process.env.N8N_BOOKING_WEBHOOK_TOKEN || '').trim();
      try {
        const resp = await fetch(bookingWebhookUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({
            event: 'tokineko.booking.created',
            booking,
          }),
          signal: AbortSignal.timeout(7000),
        });
        booking.webhookDispatched = resp.ok;
      } catch {
        booking.webhookDispatched = false;
      }
    }

    const store = ensureStore();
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
  ): { html: string; status: number } => {
    const cleanPath = url.split(/[?#]/)[0].replace(/\/+$/, '') || '/';
    const store = ensureStore();
    const baseUrl = getBaseUrl(req);
    const published = store.articles
      .filter((a) => a.status === 'published')
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

    if (cleanPath === '/admin') {
      return {
        status: 200,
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
          html: injectArticleSeoHtml(template, art, baseUrl, published),
        };
      }
      return {
        status: 404,
        html: applySeoToHtml(template, {
          title: '未找到该专栏文章｜时猫观象 TOKINEKO',
          description: '您访问的命理专栏页面不存在或已下线，请返回观象专栏浏览全部文章。',
          canonicalUrl: `${baseUrl}/articles`,
          robots: 'noindex, follow',
        }),
      };
    }

    const bioSlug = sanitizeVanitySlug(store.bioPage.slug);
    if (cleanPath === `/${bioSlug}` || cleanPath === '/links') {
      return {
        status: 200,
        html: injectBioSeoHtml(template, store.bioPage, baseUrl),
      };
    }

    if (cleanPath === '/compatibility') {
      const canonicalUrl = `${baseUrl}/compatibility`;
      return {
        status: 200,
        html: applySeoToHtml(template, {
          title: '免费双人合盘 · 八字合婚与紫微斗数情侣契合度测算｜时猫观象',
          description:
            '输入双方出生日期与城市，免费测算真太阳时八字五行互补、日主生克与紫微斗数夫妻宫互动，支持情侣、暧昧、夫妻与商业合伙四维合盘解析。',
          keywords: '双人合盘,八字合婚,紫微斗数合盘,情侣契合度,免费合盘测算,五行互补,时猫观象',
          canonicalUrl,
          jsonLd: {
            '@context': 'https://schema.org',
            '@graph': [
              {
                '@type': 'WebApplication',
                name: '时猫观象免费双人合盘测算',
                url: canonicalUrl,
                applicationCategory: 'LifestyleApplication',
                operatingSystem: 'All',
                offers: { '@type': 'Offer', price: '0', priceCurrency: 'CNY' },
              },
              {
                '@type': 'BreadcrumbList',
                itemListElement: [
                  { '@type': 'ListItem', position: 1, name: '首页', item: `${baseUrl}/` },
                  { '@type': 'ListItem', position: 2, name: '双人合盘', item: canonicalUrl },
                ],
              },
            ],
          },
          rootHtml: `<main style="max-width:760px;margin:0 auto;padding:32px 20px"><h1>免费双人合盘 · 八字 × 紫微斗数契合度测算</h1><p>支持情侣恋爱、暧昧观察、婚姻伴侣与商业合伙关系，精准结合真太阳时五行互补、日主生克与紫微夫妻宫能量给出温柔解析。</p><p><a href="${escapeHtml(baseUrl)}/">返回免费个人排盘</a> · <a href="${escapeHtml(baseUrl)}/daily">今日干支灵签</a></p></main>`,
        }),
      };
    }

    if (cleanPath === '/daily') {
      const canonicalUrl = `${baseUrl}/daily`;
      const now = new Date();
      const solar = Solar.fromYmd(now.getFullYear(), now.getMonth() + 1, now.getDate());
      const lunar = solar.getLunar();
      const todayGanZhi = `${lunar.getYearInGanZhi()}年 ${lunar.getMonthInGanZhi()}月 ${lunar.getDayInGanZhi()}日`;
      const todayLunar = `农历${lunar.getMonthInChinese()}月${lunar.getDayInChinese()}`;
      const todayYi = (lunar.getDayYi() || []).slice(0, 5).join('、') || '静心修身';
      const todayJi = (lunar.getDayJi() || []).slice(0, 5).join('、') || '急躁冲动';

      return {
        status: 200,
        html: applySeoToHtml(template, {
          title: '每日观象灵签 · 今日真实干支运势抽签与黄历宜忌｜时猫观象',
          description: `今日${todayGanZhi}（${todayLunar}），宜${todayYi}。静心摇一支宋式观象灵签，查看今日真实天干地支、五行纳音与温柔行动指引。`,
          keywords: '每日抽签,观象灵签,今日运势,今日干支,黄历宜忌,每日一签,八字日签,时猫观象',
          canonicalUrl,
          jsonLd: {
            '@context': 'https://schema.org',
            '@graph': [
              {
                '@type': 'WebPage',
                name: '每日观象灵签与今日干支运势',
                url: canonicalUrl,
                description: `今日${todayGanZhi}（${todayLunar}），宜${todayYi}，忌${todayJi}。`,
              },
              {
                '@type': 'BreadcrumbList',
                itemListElement: [
                  { '@type': 'ListItem', position: 1, name: '首页', item: `${baseUrl}/` },
                  { '@type': 'ListItem', position: 2, name: '每日抽签', item: canonicalUrl },
                ],
              },
            ],
          },
          rootHtml: `<main style="max-width:760px;margin:0 auto;padding:32px 20px"><h1>每日观象灵签 · 今日干支运势</h1><p>今日干支：${escapeHtml(todayGanZhi)}（${escapeHtml(todayLunar)}）</p><p>今日宜：${escapeHtml(todayYi)}｜今日忌：${escapeHtml(todayJi)}</p><p><a href="${escapeHtml(baseUrl)}/">免费真太阳时八字排盘</a> · <a href="${escapeHtml(baseUrl)}/compatibility">双人合盘测算</a></p></main>`,
        }),
      };
    }

    if (cleanPath === '/articles') {
      const canonicalUrl = `${baseUrl}/articles`;
      const itemsHtml = published
        .slice(0, 30)
        .map(
          (a) =>
            `<li><a href="${escapeHtml(baseUrl)}/article/${encodeURIComponent(a.slug)}">${escapeHtml(a.title)}</a> — ${escapeHtml(a.excerpt)}</li>`
        )
        .join('');

      return {
        status: 200,
        html: applySeoToHtml(template, {
          title: '观象专栏 · 八字神煞、紫微斗数与流年科普百科｜时猫观象',
          description:
            '用白话温柔拆解华盖、太极贵人、七杀、化忌、真太阳时校准与紫微十四主星，让零基础读者也能看懂自己的八字与紫微命盘。',
          keywords: '八字科普,紫微斗数教程,神煞解释,华盖,太极贵人,真太阳时原理,命理专栏,时猫观象',
          canonicalUrl,
          jsonLd: {
            '@context': 'https://schema.org',
            '@graph': [
              {
                '@type': 'CollectionPage',
                name: '时猫观象 · 命理与星曜科普专栏',
                url: canonicalUrl,
                mainEntity: {
                  '@type': 'ItemList',
                  itemListElement: published.slice(0, 20).map((a, idx) => ({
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
                  { '@type': 'ListItem', position: 1, name: '首页', item: `${baseUrl}/` },
                  { '@type': 'ListItem', position: 2, name: '观象专栏', item: canonicalUrl },
                ],
              },
            ],
          },
          rootHtml: `<main style="max-width:760px;margin:0 auto;padding:32px 20px"><h1>观象专栏 · 八字神煞与紫微斗数科普</h1><ul>${itemsHtml}</ul></main>`,
        }),
      };
    }

    if (cleanPath === '/about') {
      const canonicalUrl = `${baseUrl}/about`;
      return {
        status: 200,
        html: applySeoToHtml(template, {
          title: '关于时猫观象 · 真太阳时八字与紫微斗数排盘说明｜TOKINEKO',
          description:
            '了解时猫观象（TOKINEKO）的真太阳时经度校准原理、八字 × 紫微双系统合参方法论、三语支持与一对一定盘咨询服务。',
          canonicalUrl,
          jsonLd: {
            '@context': 'https://schema.org',
            '@type': 'AboutPage',
            name: '关于时猫观象 TOKINEKO',
            url: canonicalUrl,
          },
          rootHtml: `<main style="max-width:760px;margin:0 auto;padding:32px 20px"><h1>关于时猫观象 TOKINEKO</h1><p>融合子平八字与紫微斗数双系统合参，内置全球城市经度真太阳时校准与简体中文、繁体中文、日语三语界面。</p></main>`,
        }),
      };
    }

    // Home page ('/') — ensure canonical matches baseUrl and inject rich internal links for crawlers
    const latestLinksHtml = published
      .slice(0, 8)
      .map(
        (a) =>
          `<li><a href="${escapeHtml(baseUrl)}/article/${encodeURIComponent(a.slug)}">${escapeHtml(a.title)}</a></li>`
      )
      .join('');

    const homeRootHtml = `<main style="max-width:820px;margin:0 auto;padding:32px 20px;color:#1E1D1B"><h1>时猫观象 TOKINEKO — 免费真太阳时八字排盘 × 紫微斗数合参</h1><p>输入出生日期、时间与出生城市，自动计算真太阳时八字四柱、五行强弱、十神、神煞百科与紫微斗数十二宫三方四正互动命盘。</p><nav><ul><li><a href="${escapeHtml(baseUrl)}/compatibility">免费双人合盘 · 八字合婚与情侣契合度测算</a></li><li><a href="${escapeHtml(baseUrl)}/daily">每日观象灵签 · 今日干支运势与宜忌</a></li><li><a href="${escapeHtml(baseUrl)}/articles">观象专栏 · 八字神煞与紫微斗数科普</a></li><li><a href="${escapeHtml(baseUrl)}/${escapeHtml(bioSlug)}">官方社群传送门</a></li></ul></nav>${latestLinksHtml ? `<section><h2>最新命理科普专栏</h2><ul>${latestLinksHtml}</ul></section>` : ''}</main>`;

    return {
      status: 200,
      html: applySeoToHtml(template, {
        title: '时猫观象 TOKINEKO — 免费真太阳时八字排盘 × 紫微斗数合参 · 双人合盘',
        description:
          '时猫观象（TOKINEKO）提供免费在线真太阳时八字排盘与紫微斗数十二宫合参，支持中国大陆、台湾、香港与日本经度校准，内置五行喜忌、神煞百科、双人合盘契合度与每日干支灵签。',
        canonicalUrl: `${baseUrl}/`,
        ogImage: `${baseUrl}/og-cover.png`,
        rootHtml: homeRootHtml,
      }),
    };
  };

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
        res.status(result.status).set({ 'Content-Type': 'text/html' }).end(result.html);
      } catch (e) {
        next(e);
      }
    });
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir, { index: false }));

    app.use('*', (req, res) => {
      let template = fs.readFileSync(path.resolve(distDir, 'index.html'), 'utf8');
      const result = applyDynamicSeo(template, req.originalUrl, req);
      res.status(result.status).set({ 'Content-Type': 'text/html' }).end(result.html);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Tokineko full-stack server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
