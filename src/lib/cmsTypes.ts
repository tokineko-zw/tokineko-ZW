import type { Lang } from './i18n';

export type ArticleStatus = 'published' | 'draft';

export interface CmsArticle {
  id: string;
  slug: string;
  lang: Lang;
  category: string;
  title: string;
  excerpt: string;
  content: string;
  seoTitle: string;
  seoDescription: string;
  keywords: string[];
  status: ArticleStatus;
  createdAt: string;
  updatedAt: string;
}

export interface SiteSettings {
  brandName: string;
  brandSub: string;
  announcementText: string;
  heroLine1: string;
  heroLine2: string;
  heroLead: string;
  conciergeWelcome: string;
  hoursNote: string;
  disclaimerText: string;
  lineHandle: string;
  lineQrUrl: string;
  wechatHandle: string;
  wechatQrUrl: string;
  threadsUrl: string;
  instagramUrl: string;
  xUrl: string;
  xiaohongshuUrl: string;
  douyinUrl: string;
  linktreeUrl: string;
  priceCompatTw: string;
  priceMasterTw: string;
  priceCompatCn: string;
  priceMasterCn: string;
  priceCompatJp: string;
  priceMasterJp: string;
  pricePalmTw?: string;
  pricePalmCn?: string;
  pricePalmJp?: string;
  masterCheckoutUrl?: string;
  compatCheckoutUrl?: string;
  palmCheckoutUrl?: string;
  supportEmail?: string;
}

export interface AdminAuthStatus {
  mode: 'env' | 'claimed' | 'needs_setup' | 'unconfigured' | 'offline';
  authenticated: boolean;
}

export type BioLinkTarget = 'single' | 'compatibility' | 'master' | 'articles' | 'qr' | 'external';

export interface BioLinkItem {
  id: string;
  title: string;
  subtitle: string;
  badge?: string;
  target: BioLinkTarget;
  url?: string;
  featured?: boolean;
  enabled: boolean;
}

export interface BioPageConfig {
  slug: string;
  displayName: string;
  handle: string;
  tagline: string;
  showDailyFortune: boolean;
  showQrCard: boolean;
  links: BioLinkItem[];
}

export interface DailyAnalyticsPoint {
  date: string;
  views: number;
  clicks: number;
}

export interface SourceAnalyticsStat {
  views: number;
  clicks: number;
}

export interface LinkClickStat {
  clicks: number;
  lastClickedAt: string;
}

export interface BioAnalyticsData {
  totalViews: number;
  totalClicks: number;
  totalFortuneDraws: number;
  daily: DailyAnalyticsPoint[];
  sources: Record<string, SourceAnalyticsStat>;
  links: Record<string, LinkClickStat>;
  socials: Record<string, number>;
  updatedAt: string;
}

export interface AutomationStatus {
  configured: boolean;
  source: 'env' | 'generated' | 'none';
  keyPrefix: string;
  createdAt: string | null;
  lastUsedAt: string | null;
  totalPublished: number;
  difyConfigured: boolean;
  n8nChatConfigured: boolean;
  bookingWebhookConfigured?: boolean;
  telegramConfigured?: boolean;
  geminiConfigured?: boolean;
  qwenConfigured?: boolean;
  indexNowKey?: string;
  lastIndexNowAt?: string | null;
  lastIndexNowStatus?: string;
  scheduler?: AutoSchedulerConfig;
}

export type SocialPlatformKey = 'threads' | 'x' | 'xiaohongshu' | 'instagram';
export type SocialPostThemeKey = 'daily_ganzhi' | 'compat_hook' | 'ziwei_story' | 'shensha_viral' | 'custom';
export type SocialPostToneKey = 'friend_casual' | 'funny_relatable' | 'warm_story';

export interface AutoSchedulerConfig {
  enabled: boolean;
  runHourUtc8: number;
  lang: Lang;
  tone: SocialPostToneKey;
  generateArticle: boolean;
  autoPublishArticle: boolean;
  generateSocialPosts: boolean;
  autoPushSocial: boolean;
  lastRunDate: string | null;
  lastRunAt: string | null;
  lastRunStatus: string;
}

export interface SocialPostItem {
  platform: SocialPlatformKey;
  title: string;
  hook: string;
  body: string;
  hashtags: string[];
  visualCue: string;
  ctaLine: string;
}

export interface SocialPostBatchRecord {
  id: string;
  createdAt: string;
  date: string;
  dayGanZhi: string;
  lang: Lang;
  theme: SocialPostThemeKey;
  tone?: SocialPostToneKey;
  customTopic: string;
  dailySummary: string;
  posts: SocialPostItem[];
  pushedAt: string | null;
}

export interface PushChannelResult {
  channel: 'telegram' | 'webhook';
  label: string;
  configured: boolean;
  ok: boolean;
  statusCode?: number;
  latencyMs?: number;
  error?: string;
}

export interface PushTestResult {
  ok: boolean;
  anyConfigured: boolean;
  sentAt: string;
  previewText: string;
  channels: PushChannelResult[];
}

export interface UnlockCodeItem {
  id: string;
  code: string;
  note: string;
  maxUses: number;
  usedCount: number;
  enabled: boolean;
  createdAt: string;
  expiresAt: string | null;
  lastUsedAt: string | null;
}

export type BookingContactChannel = 'wechat' | 'line' | 'email';
export type BookingServiceType = 'master_report' | 'rectify_hour' | 'compat_deep' | 'annual_consult';
export type BookingStatus = 'new' | 'contacted' | 'completed' | 'archived';

export interface BookingChartSnapshot {
  solarDate: string;
  lunarDate: string;
  cityLabel: string;
  gender: 'female' | 'male';
  pillarsText: string;
  dayMaster: string;
  strengthLabel: string;
  ziweiMing: string;
  fiveElementsClass: string;
  shenSha: string[];
  promptSummary: string;
}

export interface ConsultationBooking {
  id: string;
  referenceCode: string;
  name: string;
  contactChannel: BookingContactChannel;
  contactValue: string;
  serviceType: BookingServiceType;
  question: string;
  lang: Lang;
  status: BookingStatus;
  adminNote: string;
  chartSnapshot: BookingChartSnapshot | null;
  webhookDispatched: boolean;
  createdAt: string;
  updatedAt: string;
}

export type TrendDomainKey = 'bazi' | 'ziwei' | 'xiangshu' | 'annual';
export type TrendPlatformKey = 'xiaohongshu' | 'threads' | 'youtube' | 'zhihu_dcard' | 'x';

export interface TrendSourceCitation {
  title: string;
  uri: string;
}

export interface TrendTopicItem {
  id: string;
  title: string;
  domain: TrendDomainKey;
  platform: string;
  heatScore: number;
  viralHook: string;
  contentAngle: string;
  targetKeywords: string[];
  sampleTitle: string;
  sourceNote: string;
  draftArticleId?: string;
}

export interface TrendPlatformPulse {
  platform: string;
  highlight: string;
  bestFormat: string;
}

export interface TrendReportRecord {
  id: string;
  createdAt: string;
  lang: Lang;
  domains: TrendDomainKey[];
  platforms: TrendPlatformKey[];
  focusKeyword: string;
  executiveSummary: string;
  topics: TrendTopicItem[];
  platformPulses: TrendPlatformPulse[];
  sources: TrendSourceCitation[];
}

export type PalmHandSide = 'left' | 'right';
export type PalmFocusArea = 'overall' | 'love' | 'career' | 'turning';

export interface PalmLineReading {
  trait: string;
  reading: string;
}

export interface PalmAuxiliaryLine {
  key: 'venusRing' | 'sunLine' | 'mercuryLine' | 'marriageLine' | 'braceletLine';
  name: string;
  presence: 'clear' | 'faint' | 'absent';
  trait: string;
  reading: string;
}

export interface PalmMountReading {
  key: 'jupiter' | 'saturn' | 'apollo' | 'mercury' | 'venus' | 'luna';
  name: string;
  level: number;
  note: string;
}

export interface PalmRareMark {
  name: string;
  location: string;
  rarity: 'rare' | 'uncommon' | 'notable';
  meaning: string;
}

export interface PalmAgeMilestone {
  ageRange: string;
  focus: string;
  note: string;
}

export interface PalmSpecialMark {
  name: string;
  meaning: string;
}

export interface PalmReadingReport {
  id: string;
  createdAt: string;
  handSide: PalmHandSide;
  gender: 'female' | 'male';
  focusArea: PalmFocusArea;
  handElementType: string;
  handShapeTagline: string;
  palmColorAndTexture?: string;
  overallSummary: string;
  scores: {
    vitality: number;
    wisdom: number;
    love: number;
    wealth: number;
  };
  lines: {
    lifeLine: PalmLineReading;
    headLine: PalmLineReading;
    heartLine: PalmLineReading;
    fateLine: PalmLineReading;
  };
  auxiliaryLines?: PalmAuxiliaryLine[];
  mounts?: PalmMountReading[];
  rareMarks?: PalmRareMark[];
  ageMilestones?: PalmAgeMilestone[];
  specialMarks: PalmSpecialMark[];
  nearTermAdvice: string;
}

export interface ReferralInviteeSummary {
  nickname: string;
  joinedAt: string;
}

export interface PublicUserProfile {
  id: string;
  email: string;
  nickname: string;
  referralCode: string;
  qualifiedReferrals: number;
  referralVisits: number;
  referralsPerReward: number;
  nextRewardRemaining: number;
  referralCreditsEarned: number;
  maxReferralCredits: number;
  freePalmCredits: number;
  palmFreeUsedCount: number;
  invitees: ReferralInviteeSummary[];
  createdAt: string;
}




