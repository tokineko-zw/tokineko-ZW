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
}

export interface AdminAuthStatus {
  mode: 'env' | 'claimed' | 'needs_setup';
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

