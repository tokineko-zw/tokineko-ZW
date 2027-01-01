import ModelKeyPanel from './ModelKeyPanel';
import React, { useEffect, useState } from 'react';
import {
  FileText,
  Settings,
  Plus,
  Save,
  Trash2,
  LogOut,
  ExternalLink,
  Check,
  ShieldCheck,
  Globe,
  Link2,
  ArrowUp,
  ArrowDown,
  Copy,
  BarChart3,
  Bot,
  LayoutDashboard,
  ArrowLeft,
  Menu,
  X,
  Eye,
  MousePointerClick,
  Sparkles,
  PenSquare,
  KeyRound,
  CalendarCheck2,
  Radar,
  Rss,
  Users,
} from 'lucide-react';
import type {
  AdminAuthStatus,
  ArticleStatus,
  AutomationStatus,
  BioAnalyticsData,
  BioLinkItem,
  BioLinkTarget,
  BioPageConfig,
  BookingStatus,
  CmsArticle,
  ConsultationBooking,
  SiteSettings,
  TrendDomainKey,
  TrendPlatformKey,
  TrendReportRecord,
  TrendTopicItem,
  UnlockCodeItem,
} from '../lib/cmsTypes';
import type { Lang } from '../lib/i18n';
import { CatSealSquare } from './BrandMarks';
import { BioAnalyticsPanel } from './BioAnalyticsPanel';
import { AgentIntegrationPanel } from './AgentIntegrationPanel';
import { UnlockCodesPanel } from './UnlockCodesPanel';
import { BookingsAdminPanel } from './BookingsAdminPanel';
import { TrendRadarPanel } from './TrendRadarPanel';
import { MembersAdminPanel, type AdminMembersData } from './MembersAdminPanel';
import { useQrCodeSrc } from '../lib/qrGenerator';

function AdminLiveQrPreview({ url, label }: { url: string; label: string }) {
  const { imgSrc, isGenerated, loading } = useQrCodeSrc(url, undefined, '#1A0F33');
  const trimmed = url.trim();
  if (!trimmed) return null;
  return (
    <div className="mt-2 flex items-center gap-3 p-2.5 rounded-xl bg-[#F6F3EC] border border-[#E5DFD5]">
      <div className="w-20 h-20 rounded-lg bg-white border border-[#DFD9CE] p-1 flex items-center justify-center shrink-0 overflow-hidden">
        {loading ? (
          <span className="text-[10px] text-[#8C847A]">生成中…</span>
        ) : imgSrc ? (
          <img
            src={imgSrc}
            alt={`${label} QR 預覽`}
            className="w-full h-full object-contain"
          />
        ) : (
          <span className="text-[10px] text-[#B25749] text-center leading-tight">請輸入有效網址</span>
        )}
      </div>
      <div className="min-w-0 space-y-1 text-[11px]">
        <div className="font-medium text-[#1E1D1B]">
          {isGenerated ? `已依網址即時生成 ${label} 二維碼` : `${label} 二維碼圖片預覽`}
        </div>
        <div className="text-[#6A655D] break-all line-clamp-2 font-mono">{trimmed}</div>
        {imgSrc && isGenerated && (
          <a
            href={imgSrc}
            download={`tokineko-${label.toLowerCase()}-qr.png`}
            className="inline-block text-[#B25749] hover:underline font-medium"
          >
            下載此二維碼 PNG
          </a>
        )}
      </div>
    </div>
  );
}

interface AdminPanelViewProps {
  lang: Lang;
  onSettingsUpdated: (settings: SiteSettings) => void;
  onBioPageUpdated: (bioPage: BioPageConfig) => void;
  onPreviewArticle: (slug: string) => void;
  onOpenBioLinks: () => void;
  onExitToSite: () => void;
}

type AdminSection = 'dashboard' | 'bookings' | 'members' | 'articles' | 'trends' | 'unlock' | 'settings' | 'model' | 'links' | 'analytics' | 'agent';

interface ArticleDraft {
  id?: string;
  title: string;
  slug: string;
  lang: Lang;
  category: string;
  status: ArticleStatus;
  excerpt: string;
  content: string;
  seoTitle: string;
  seoDescription: string;
  keywordsText: string;
}

const EMPTY_DRAFT: ArticleDraft = {
  title: '',
  slug: '',
  lang: 'zh-TW',
  category: '星曜科普',
  status: 'published',
  excerpt: '',
  content: '',
  seoTitle: '',
  seoDescription: '',
  keywordsText: '',
};

const CATEGORY_PRESETS = ['星曜科普', '排盤心法', '雙人合盤', '流年札記', '年運コラム'];

function slugifyHint(title: string): string {
  const ascii = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (ascii.length >= 4) return ascii.slice(0, 64);
  return `post-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(100 + Math.random() * 900)}`;
}

export function AdminPanelView({
  lang,
  onSettingsUpdated,
  onBioPageUpdated,
  onPreviewArticle,
  onOpenBioLinks,
  onExitToSite,
}: AdminPanelViewProps) {
  const billing = {
    'zh-CN': {
      email: '公开客服邮箱', master: '个人八卷数字报告', compat: '双人合盘数字报告', palm: '手相数字报告',
      help: '支持运营方核准的自动发码结账链接（含 Creem）。HTTPS 网址须与对应的服务器环境变量完全一致，并提供有效的公开客服邮箱（优先使用 PUBLIC_SUPPORT_EMAIL）。禁止使用聊天或人工预约链接。',
    },
    'zh-TW': {
      email: '公開客服信箱', master: '個人八卷數位報告', compat: '雙人合盤數位報告', palm: '手相數位報告',
      help: '支援營運方核准的自動發碼結帳連結（含 Creem）。HTTPS 網址須與對應的伺服器環境變數完全一致，並提供有效的公開客服信箱（優先使用 PUBLIC_SUPPORT_EMAIL）。禁止使用聊天或人工預約連結。',
    },
    'ja-JP': {
      email: '公開サポートメール', master: '個人全八巻デジタルレポート', compat: '相性デジタルレポート', palm: '手相デジタルレポート',
      help: '運営者が承認したコード自動発行決済（Creem を含む）に対応します。HTTPS URL は対応するサーバー環境変数と完全に一致し、有効な公開サポートメールが必要です（PUBLIC_SUPPORT_EMAIL を優先）。チャットや個別予約のリンクは使用できません。',
    },
  }[lang];
  // Security: Bearer token lives strictly in React memory (never localStorage/sessionStorage)
  const [token, setToken] = useState<string | null>(null);
  const [authStatus, setAuthStatus] = useState<AdminAuthStatus | null>(null);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loadWarning, setLoadWarning] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [subTab, setSubTab] = useState<AdminSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [articles, setArticles] = useState<CmsArticle[]>([]);
  const [draft, setDraft] = useState<ArticleDraft>(EMPTY_DRAFT);
  const [savingArticle, setSavingArticle] = useState(false);
  const [articleMessage, setArticleMessage] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [settingsForm, setSettingsForm] = useState<SiteSettings | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsMessage, setSettingsMessage] = useState('');

  const [bioForm, setBioForm] = useState<BioPageConfig | null>(null);
  const [savingBio, setSavingBio] = useState(false);
  const [bioMessage, setBioMessage] = useState('');
  const [copiedBioLink, setCopiedBioLink] = useState(false);

  const [analytics, setAnalytics] = useState<BioAnalyticsData | null>(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);

  const [automationStatus, setAutomationStatus] = useState<AutomationStatus | null>(null);
  const [loadingAutomation, setLoadingAutomation] = useState(false);
  const [freshApiKey, setFreshApiKey] = useState<string | null>(null);

  const [unlockCodes, setUnlockCodes] = useState<UnlockCodeItem[]>([]);
  const [loadingUnlockCodes, setLoadingUnlockCodes] = useState(false);

  const [bookings, setBookings] = useState<ConsultationBooking[]>([]);
  const [loadingBookings, setLoadingBookings] = useState(false);

  const [trendReports, setTrendReports] = useState<TrendReportRecord[]>([]);
  const [loadingTrends, setLoadingTrends] = useState(false);

  const [membersData, setMembersData] = useState<AdminMembersData | null>(null);
  const [loadingMembers, setLoadingMembers] = useState(false);

  const [baiduStatus, setBaiduStatus] = useState<{
    verifyConfigured: boolean;
    pushConfigured: boolean;
    tongjiConfigured: boolean;
    site?: string;
    sitemapUrl: string;
    cnArticleCount: number;
  } | null>(null);
  const [baiduPushing, setBaiduPushing] = useState(false);
  const [baiduPushResult, setBaiduPushResult] = useState<{ ok: boolean; text: string } | null>(null);

  const loadMembers = async (activeToken: string) => {
    setLoadingMembers(true);
    try {
      const res = await fetch('/api/admin/members', {
        headers: { Authorization: `Bearer ${activeToken}` },
      });
      if (!res.ok) throw new Error('Members unavailable');
      setMembersData(await res.json() as AdminMembersData);
    } catch {
      window.alert('會員資料重新載入失敗，請重新整理後確認返佣狀態');
    } finally {
      setLoadingMembers(false);
    }
  };

  const handleUpdateRebateStatus = async (
    id: string,
    status: 'settled' | 'cancelled' | 'pending'
  ) => {
    if (!token) throw new Error('登入已逾時');
    const res = await fetch(`/api/admin/rebates/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) throw new Error('返佣更新失敗');
    await loadMembers(token);
  };

  useEffect(() => {
    fetch('/api/admin/status')
      .then(async r => {
        if (!r.ok) throw new Error('Admin service unavailable');
        const status = await r.json();
        if (!['env','claimed','needs_setup','unconfigured'].includes(status.mode)) throw new Error('Invalid status');
        setAuthStatus(status);
      })
      .catch(() => setAuthStatus({ mode: 'offline', authenticated: false }));
  }, []);

  const loadAnalytics = async (activeToken: string) => {
    setLoadingAnalytics(true);
    try {
      const res = await fetch('/api/admin/analytics', {
        headers: { Authorization: `Bearer ${activeToken}` },
      });
      if (res.status === 401) {
        setToken(null);
        return;
      }
      const data = (await res.json()) as { analytics?: BioAnalyticsData };
      if (data.analytics) setAnalytics(data.analytics);
    } finally {
      setLoadingAnalytics(false);
    }
  };

  const handleResetAnalytics = async () => {
    if (!token) return;
    setLoadingAnalytics(true);
    try {
      const res = await fetch('/api/admin/analytics/reset', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = (await res.json()) as { analytics?: BioAnalyticsData };
      if (data.analytics) setAnalytics(data.analytics);
    } finally {
      setLoadingAnalytics(false);
    }
  };

  const loadAutomation = async (activeToken: string) => {
    setLoadingAutomation(true);
    try {
      const res = await fetch('/api/admin/automation', {
        headers: { Authorization: `Bearer ${activeToken}` },
      });
      if (res.ok) {
        const data = (await res.json()) as { status?: AutomationStatus };
        if (data.status) setAutomationStatus(data.status);
      }
    } finally {
      setLoadingAutomation(false);
    }
  };

  const handleGenerateApiKey = async () => {
    if (!token) return;
    setLoadingAutomation(true);
    try {
      const res = await fetch('/api/admin/automation/key', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = (await res.json()) as { apiKey?: string; status?: AutomationStatus };
        if (data.apiKey) setFreshApiKey(data.apiKey);
        if (data.status) setAutomationStatus(data.status);
      }
    } finally {
      setLoadingAutomation(false);
    }
  };

  const handleRevokeApiKey = async () => {
    if (!token) return;
    setLoadingAutomation(true);
    try {
      const res = await fetch('/api/admin/automation/key', {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = (await res.json()) as { status?: AutomationStatus };
        setFreshApiKey(null);
        if (data.status) setAutomationStatus(data.status);
      }
    } finally {
      setLoadingAutomation(false);
    }
  };

  const selectArticleForEdit = (art: CmsArticle) => {
    setConfirmDeleteId(null);
    setArticleMessage('');
    setDraft({
      id: art.id,
      title: art.title,
      slug: art.slug,
      lang: art.lang,
      category: art.category,
      status: art.status,
      excerpt: art.excerpt,
      content: art.content,
      seoTitle: art.seoTitle,
      seoDescription: art.seoDescription,
      keywordsText: art.keywords.join(', '),
    });
  };

  const loadUnlockCodes = async (activeToken: string) => {
    setLoadingUnlockCodes(true);
    try {
      const res = await fetch('/api/admin/unlock-codes', {
        headers: { Authorization: `Bearer ${activeToken}` },
      });
      if (res.ok) {
        const data = (await res.json()) as { codes?: UnlockCodeItem[] };
        if (Array.isArray(data.codes)) setUnlockCodes(data.codes);
      }
    } finally {
      setLoadingUnlockCodes(false);
    }
  };

  const handleCreateUnlockCode = async (payload: {
    note: string;
    maxUses: number;
    validDays: number;
    customCode?: string;
  }): Promise<string | null> => {
    if (!token) return '登入已逾時，請重新登入';
    try {
      const res = await fetch('/api/admin/unlock-codes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { codes?: UnlockCodeItem[]; error?: string };
      if (!res.ok) return data.error || '產生解鎖碼失敗';
      if (Array.isArray(data.codes)) setUnlockCodes(data.codes);
      return null;
    } catch {
      return '產生解鎖碼失敗，請檢查連線後再試';
    }
  };

  const handleBatchCreateUnlockCodes = async (payload: {
    count: number;
    maxUses: number;
    validDays: number;
    prefix: string;
    note: string;
  }): Promise<{ createdCodes?: string[]; error?: string }> => {
    if (!token) return { error: '登入已逾時，請重新登入' };
    try {
      const res = await fetch('/api/admin/unlock-codes/batch', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        createdCodes?: string[];
        codes?: UnlockCodeItem[];
        error?: string;
      };
      if (!res.ok) return { error: data.error || '批次產生失敗' };
      if (Array.isArray(data.codes)) setUnlockCodes(data.codes);
      return { createdCodes: data.createdCodes || [] };
    } catch {
      return { error: '網路連線異常，請稍後再試' };
    }
  };

  const handleDeleteUnlockCode = async (id: string) => {
    if (!token) return;
    const res = await fetch(`/api/admin/unlock-codes/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const data = (await res.json()) as { codes?: UnlockCodeItem[] };
      if (Array.isArray(data.codes)) setUnlockCodes(data.codes);
    }
  };

  const loadBookings = async (activeToken: string) => {
    setLoadingBookings(true);
    try {
      const res = await fetch('/api/admin/bookings', {
        headers: { Authorization: `Bearer ${activeToken}` },
      });
      if (res.ok) {
        const data = (await res.json()) as { bookings?: ConsultationBooking[] };
        if (Array.isArray(data.bookings)) setBookings(data.bookings);
      }
    } finally {
      setLoadingBookings(false);
    }
  };

  const handleUpdateBooking = async (
    id: string,
    patch: { status?: BookingStatus; adminNote?: string }
  ) => {
    if (!token) throw new Error('登入已逾時');
    const res = await fetch(`/api/admin/bookings/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(patch),
    });
    if (!res.ok) throw new Error('預約更新失敗');
    const data = (await res.json()) as { bookings?: ConsultationBooking[] };
    if (!Array.isArray(data.bookings)) throw new Error('預約資料異常');
    setBookings(data.bookings);
  };

  const handleDeleteBooking = async (id: string) => {
    if (!token) return;
    const res = await fetch(`/api/admin/bookings/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const data = (await res.json()) as { bookings?: ConsultationBooking[] };
      if (Array.isArray(data.bookings)) setBookings(data.bookings);
    }
  };

  const loadTrendReports = async (activeToken: string) => {
    setLoadingTrends(true);
    try {
      const res = await fetch('/api/admin/trends', {
        headers: { Authorization: `Bearer ${activeToken}` },
      });
      if (res.ok) {
        const data = (await res.json()) as { reports?: TrendReportRecord[] };
        if (Array.isArray(data.reports)) setTrendReports(data.reports);
      }
    } finally {
      setLoadingTrends(false);
    }
  };

  const handleScanTrends = async (payload: {
    domains: TrendDomainKey[];
    platforms: TrendPlatformKey[];
    lang: Lang;
    focusKeyword: string;
  }): Promise<{ report?: TrendReportRecord; error?: string }> => {
    if (!token) return { error: '登入已逾時，請重新登入' };
    try {
      const res = await fetch('/api/admin/trends/scan', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const rawText = await res.text();
      let data: {
        report?: TrendReportRecord;
        reports?: TrendReportRecord[];
        error?: string;
      } = {};
      try {
        data = JSON.parse(rawText) as typeof data;
      } catch {
        return {
          error: `伺服器回應異常或逾時（HTTP ${res.status || '網路錯誤'}），請稍後重試`,
        };
      }
      if (!res.ok) return { error: data.error || `社媒趨勢掃描失敗（HTTP ${res.status}）` };
      if (Array.isArray(data.reports)) setTrendReports(data.reports);
      return { report: data.report };
    } catch (err) {
      const detail = err instanceof Error && err.message ? `（${err.message.slice(0, 80)}）` : '';
      return { error: `網路連線異常${detail}，請稍後重試` };
    }
  };

  const handleGenerateTrendDraft = async (payload: {
    reportId: string;
    topic: TrendTopicItem;
    lang: Lang;
  }): Promise<{ article?: CmsArticle; error?: string }> => {
    if (!token) return { error: '登入已逾時，請重新登入' };
    try {
      const res = await fetch('/api/admin/trends/generate-draft', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          reportId: payload.reportId,
          topicId: payload.topic.id,
          title: payload.topic.title,
          sampleTitle: payload.topic.sampleTitle,
          domain: payload.topic.domain,
          platform: payload.topic.platform,
          viralHook: payload.topic.viralHook,
          contentAngle: payload.topic.contentAngle,
          targetKeywords: payload.topic.targetKeywords,
          lang: payload.lang,
        }),
      });
      const rawText = await res.text();
      let data: {
        article?: CmsArticle;
        articles?: CmsArticle[];
        reports?: TrendReportRecord[];
        error?: string;
      } = {};
      try {
        data = JSON.parse(rawText) as typeof data;
      } catch {
        return {
          error: `伺服器回應異常或逾時（HTTP ${res.status || '網路錯誤'}），請稍後重試`,
        };
      }
      if (!res.ok) return { error: data.error || `生成草稿失敗（HTTP ${res.status}）` };
      if (Array.isArray(data.articles)) setArticles(data.articles);
      if (Array.isArray(data.reports)) setTrendReports(data.reports);
      return { article: data.article };
    } catch (err) {
      const detail = err instanceof Error && err.message ? `（${err.message.slice(0, 80)}）` : '';
      return { error: `網路連線異常${detail}，請稍後重試` };
    }
  };

  const handleDeleteTrendReport = async (id: string) => {
    if (!token) return;
    const res = await fetch(`/api/admin/trends/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const data = (await res.json()) as { reports?: TrendReportRecord[] };
      if (Array.isArray(data.reports)) setTrendReports(data.reports);
    }
  };

  const handleOpenTrendDraftArticle = (articleId: string) => {
    const found = articles.find((a) => a.id === articleId);
    if (found) {
      selectArticleForEdit(found);
    }
    setSubTab('articles');
  };

  const loadAdminData = async (activeToken: string) => {
    const modules = [
      ['articles', '文章'], ['links', '連結設定'], ['analytics', '統計'],
      ['automation', '自動化'], ['unlock-codes', '解鎖碼'], ['bookings', '預約'],
      ['trends', '趨勢'], ['members', '會員'], ['seo/baidu-status', '百度 SEO'],
    ];
    const results = await Promise.allSettled(modules.map(async ([path]) => {
      const res = await fetch(`/api/admin/${path}`, {
        headers: { Authorization: `Bearer ${activeToken}` },
      });
      if (!res.ok) throw res.status;
      const data = await res.json();
      if (!data || typeof data !== 'object') throw new Error('Invalid response');
      return data;
    }));
    if (results.some(result => result.status === 'rejected' && result.reason === 401)) {
      setToken(null);
      setAuthError('登入已逾時，請重新登入');
      return;
    }
    const failed = modules.filter((_, i) => results[i].status === 'rejected');
    setLoadWarning(failed.length ? failed.map(([, name]) => name).join('、') + '暫未載入，請稍後重試' : '');
    const [art, links, stats, auto, unlock, bookings, trends, members, baidu] =
      results.map(result => result.status === 'fulfilled' ? result.value : null);
    if (Array.isArray(art?.articles)) {
      setArticles(art.articles);
      if (art.articles.length && !draft.id && !draft.title) selectArticleForEdit(art.articles[0]);
    }
    if (links?.settings) setSettingsForm(links.settings);
    if (links?.bioPage) setBioForm(links.bioPage);
    if (stats?.analytics) setAnalytics(stats.analytics);
    if (auto?.status) setAutomationStatus(auto.status);
    if (Array.isArray(unlock?.codes)) setUnlockCodes(unlock.codes);
    if (Array.isArray(bookings?.bookings)) setBookings(bookings.bookings);
    if (Array.isArray(trends?.reports)) setTrendReports(trends.reports);
    if (members) setMembersData(members);
    if (baidu) setBaiduStatus(baidu);
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!authStatus) return;

    if (authStatus.mode === 'needs_setup') {
      if (password.trim().length < 6) {
        setAuthError('管理密碼至少需要 6 個字元');
        return;
      }
      if (password !== confirmPassword) {
        setAuthError('兩次輸入的密碼不一致');
        return;
      }
    }

    setAuthLoading(true);
    try {
      const endpoint = authStatus.mode === 'needs_setup' ? '/api/admin/setup' : '/api/admin/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error || '驗證失敗，請檢查密碼');
        setAuthLoading(false);
        return;
      }
      setToken(data.token);
      setPassword('');
      setConfirmPassword('');
      setAuthStatus({ mode: authStatus.mode === 'needs_setup' ? 'claimed' : authStatus.mode, authenticated: true });
      await loadAdminData(data.token);
    } catch {
      setAuthError('無法連線至後端伺服器');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSaveArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSavingArticle(true);
    setArticleMessage('');

    const payload = {
      title: draft.title.trim(),
      slug: draft.slug.trim() || slugifyHint(draft.title),
      lang: draft.lang,
      category: draft.category.trim() || '星曜科普',
      status: draft.status,
      excerpt: draft.excerpt.trim(),
      content: draft.content.trim(),
      seoTitle: draft.seoTitle.trim() || `${draft.title.trim()}｜時猫觀象`,
      seoDescription: draft.seoDescription.trim() || draft.excerpt.trim().slice(0, 155),
      keywords: draft.keywordsText
        .split(/[,，、]/)
        .map((k) => k.trim())
        .filter(Boolean),
    };

    try {
      const url = draft.id ? `/api/admin/articles/${draft.id}` : '/api/admin/articles';
      const method = draft.id ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { article?: CmsArticle; error?: string };
      if (!res.ok || !data.article) {
        setArticleMessage(`儲存失敗：${data.error || '請檢查必填欄位'}`);
        setSavingArticle(false);
        return;
      }
      await loadAdminData(token);
      selectArticleForEdit(data.article);
      setArticleMessage('文章與 SEO 設定已儲存並即時生效');
    } catch {
      setArticleMessage('網路連線失敗，請稍後再試');
    } finally {
      setSavingArticle(false);
    }
  };

  const handleDeleteArticle = async (id: string) => {
    if (!token) return;
    try {
      const res = await fetch(`/api/admin/articles/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const remaining = articles.filter((a) => a.id !== id);
        setArticles(remaining);
        setConfirmDeleteId(null);
        if (remaining.length > 0) {
          selectArticleForEdit(remaining[0]);
        } else {
          setDraft(EMPTY_DRAFT);
        }
        setArticleMessage('文章已刪除');
      }
    } catch {
      setArticleMessage('刪除失敗');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !settingsForm) return;
    setSavingSettings(true);
    setSettingsMessage('');
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(settingsForm),
      });
      const data = (await res.json()) as { settings?: SiteSettings; publicSettings?: SiteSettings; error?: string };
      if (!res.ok || !data.settings) {
        setSettingsMessage(`儲存失敗：${data.error || '請確認網址格式為 https://'}`);
        setSavingSettings(false);
        return;
      }
      setSettingsForm(data.settings);
      onSettingsUpdated(data.publicSettings ?? { ...data.settings, masterCheckoutUrl: '', compatCheckoutUrl: '', palmCheckoutUrl: '', supportEmail: '' });
      setSettingsMessage('網站外觀文案、價格方案與聯絡設定已即時更新');
    } catch {
      setSettingsMessage('無法連線至後端伺服器');
    } finally {
      setSavingSettings(false);
    }
  };

  // Standalone WordPress-Style Login Screen (/admin)
  if (!token && (authStatus?.mode === 'offline' || authStatus?.mode === 'unconfigured')) {
    return (
      <main className="min-h-screen flex items-center justify-center p-6">
        <section className="jade-scroll-card rounded-2xl p-6 max-w-md space-y-4">
          <h1 className="font-serif text-xl">時貓觀象 · 網站管理</h1>
          <p role="status">{authStatus.mode === 'offline'
            ? '目前無法連線至管理服務，請確認所在環境是否提供後台。'
            : '管理員尚未啟用。請由網站擁有者在伺服器設定 ADMIN_PASSWORD 後重新啟動。'}</p>
          <button type="button" className="underline underline-offset-4" onClick={() => window.location.reload()}>重新檢查</button>
        </section>
      </main>
    );
  }
  if (!token) {
    const needsSetup = authStatus?.mode === 'needs_setup';
    return (
      <div className="ziwei-theme min-h-screen bg-paper-warm text-ink flex flex-col items-center justify-center px-4 py-10">
        <div className="w-full max-w-md space-y-5">
          <div className="flex flex-col items-center gap-2.5 text-center">
            <CatSealSquare className="w-11 h-11" />
            <div>
              <div className="font-serif text-xl font-semibold tracking-[0.14em] text-[#1E1D1B]">
                時猫觀象 · 站長控制台
              </div>
              <div className="text-[11px] font-mono tracking-widest text-[#7A746A] mt-0.5">
                TOKINEKO CMS · /admin
              </div>
            </div>
          </div>

          <form
            onSubmit={handleAuthSubmit}
            className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-6 sm:p-7 space-y-5 shadow-[0_14px_40px_-24px_rgba(30,29,27,0.16)]"
          >
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B25749]">
                <ShieldCheck className="w-4 h-4" />
                <span>{needsSetup ? '首次啟用後台' : '獨立管理入口'}</span>
              </div>
              <h1 className="text-xl font-serif font-semibold text-[#1E1D1B]">
                {needsSetup ? '設定站長管理密碼' : '登入內容與網站後台'}
              </h1>
              <p className="text-xs text-[#6A655D] leading-relaxed">
                {needsSetup
                  ? '此後台已與主站前台完全分離。設定密碼後即可像 WordPress 一樣管理文章科普、首頁文案、公告條、LINE / 微信聯絡方式與傳送門。'
                  : '請輸入站長密碼以進入獨立控制台。'}
              </p>
            </div>

            <div className="space-y-3">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-[#3F3C36]">
                  {needsSetup ? '設定管理密碼（至少 6 字元）' : '管理密碼'}
                </span>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  autoComplete={needsSetup ? 'new-password' : 'current-password'}
                  className="w-full h-11 px-3.5 rounded-lg bg-[#F6F3EC] border border-[#DFD9CE] text-sm text-[#1E1D1B] focus:outline-none focus:border-[#1E1D1B]"
                />
              </label>

              {needsSetup && (
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[#3F3C36]">再次確認管理密碼</span>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    className="w-full h-11 px-3.5 rounded-lg bg-[#F6F3EC] border border-[#DFD9CE] text-sm text-[#1E1D1B] focus:outline-none focus:border-[#1E1D1B]"
                  />
                </label>
              )}
            </div>

            {authError && <p className="text-xs text-[#B25749]">{authError}</p>}

            <button
              type="submit"
              disabled={authLoading || !authStatus}
              className="w-full h-11 rounded-xl bg-[#1E1D1B] text-[#FCFBF8] text-sm font-medium hover:bg-[#32302C] disabled:opacity-60 transition-colors"
            >
              {authLoading ? '驗證中…' : needsSetup ? '建立密碼並進入後台' : '登入後台'}
            </button>
          </form>

          <div className="text-center">
            <button
              type="button"
              onClick={onExitToSite}
              className="inline-flex items-center gap-1.5 text-xs text-[#6A655D] hover:text-[#1E1D1B] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>回到「時猫觀象」前台首頁</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const publishedCount = articles.filter((a) => a.status === 'published').length;
  const draftCount = articles.length - publishedCount;
  const totalViews = analytics?.totalViews ?? 0;
  const totalClicks = analytics?.totalClicks ?? 0;
  const ctr = totalViews > 0 ? ((totalClicks / totalViews) * 100).toFixed(1) : '0.0';

  const serpTitle =
    draft.seoTitle.trim() || (draft.title.trim() ? `${draft.title.trim()}｜時猫觀象` : '文章標題｜時猫觀象');
  const serpDesc =
    draft.seoDescription.trim() ||
    draft.excerpt.trim() ||
    '在這裡填寫適合搜尋引擎點擊的 120–160 字摘要說明…';
  const serpSlug = draft.slug.trim() || 'your-article-slug';

  const newBookingsCount = bookings.filter((b) => b.status === 'new').length;

  const sidebarItems: {
    id: AdminSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string;
  }[] = [
    { id: 'dashboard', label: '儀表板總覽', icon: LayoutDashboard },
    {
      id: 'bookings',
      label: '客戶帶盤預約單',
      icon: CalendarCheck2,
      badge: newBookingsCount > 0 ? `${newBookingsCount} 新` : String(bookings.length),
    },
    {
      id: 'members',
      label: '會員與裂變邀請',
      icon: Users,
      badge: membersData ? String(membersData.totals.members) : undefined,
    },
    { id: 'articles', label: '文章與星曜科普', icon: FileText, badge: String(articles.length) },
    {
      id: 'trends',
      label: '社媒爆款選題雷達',
      icon: Radar,
      badge: trendReports.length > 0 ? String(trendReports.length) : undefined,
    },
    { id: 'unlock', label: '解鎖碼管理 (一客一碼)', icon: KeyRound, badge: String(unlockCodes.length) },
    { id: 'model', label: 'AI 模型密鑰', icon: KeyRound },
    { id: 'settings', label: '外觀文案與設定', icon: Settings },
    { id: 'links', label: `社群傳送門 (/${bioForm?.slug || 'tokineko'})`, icon: Link2 },
    { id: 'analytics', label: '流量與點擊分析', icon: BarChart3 },
    { id: 'agent', label: '推播與自動推文', icon: Bot },
  ];

  const handleSelectSection = (id: AdminSection) => {
    setSubTab(id);
    setMobileMenuOpen(false);
    if (id === 'bookings' && token) void loadBookings(token);
    if (id === 'trends' && token) void loadTrendReports(token);
    if (id === 'analytics' && token) void loadAnalytics(token);
    if (id === 'agent' && token) void loadAutomation(token);
    if (id === 'unlock' && token) void loadUnlockCodes(token);
    if (id === 'members' && token) void loadMembers(token);
  };

  return (
    <div className="ziwei-theme min-h-screen bg-paper-warm text-ink flex flex-col">
      {/* Classic WordPress-Style Top Admin Utility Bar */}
      <header className="sticky top-0 z-40 h-12 bg-[#181715] text-[#E8E2D7] border-b border-[#2D2A26] px-3 sm:px-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="lg:hidden w-8 h-8 rounded-md hover:bg-[#2C2925] flex items-center justify-center text-[#E8E2D7]"
            aria-label="切換選單"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
          <CatSealSquare className="w-5 h-5 shrink-0" />
          <span className="font-serif text-sm font-medium tracking-wider truncate">
            {settingsForm?.brandName || '時猫觀象'} · 控制台
          </span>
          <span className="hidden sm:inline text-[#5C564E]">|</span>
          <button
            type="button"
            onClick={onExitToSite}
            className="hidden sm:inline-flex items-center gap-1 text-xs text-[#CFC7BA] hover:text-[#FCFBF8] transition-colors whitespace-nowrap"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>查看前台網站</span>
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs shrink-0">
          <button
            type="button"
            onClick={onOpenBioLinks}
            className="h-7 px-2.5 rounded-md bg-[#2A2824] hover:bg-[#383530] text-[#E5C1B9] inline-flex items-center gap-1 transition-colors whitespace-nowrap"
          >
            <Link2 className="w-3 h-3" />
            <span className="hidden sm:inline">/{bioForm?.slug || 'tokineko'}</span>
          </button>
          <a
            href="/sitemap.xml"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden md:inline-flex h-7 px-2.5 rounded-md bg-[#2A2824] hover:bg-[#383530] text-[#CFC7BA] items-center gap-1"
          >
            <Globe className="w-3 h-3 text-[#7EA289]" />
            <span>Sitemap</span>
          </a>
          <a
            href="/rss.xml"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden md:inline-flex h-7 px-2.5 rounded-md bg-[#2A2824] hover:bg-[#383530] text-[#CFC7BA] items-center gap-1"
          >
            <Rss className="w-3 h-3 text-[#E07A6A]" />
            <span>RSS</span>
          </a>
          <button
            type="button"
            onClick={() => setToken(null)}
            className="h-7 px-2.5 rounded-md border border-[#3B3731] text-[#CFC7BA] hover:text-[#FCFBF8] hover:border-[#6A6359] inline-flex items-center gap-1 transition-colors"
          >
            <LogOut className="w-3 h-3" />
            <span>登出</span>
          </button>
        </div>
      </header>

      {/* WordPress-Style Dark Sidebar + Warm Paper Main Workspace */}
      <div className="flex-1 flex relative">
        {/* Desktop & Mobile Slide-Over Sidebar */}
        <aside
          className={`${
            mobileMenuOpen ? 'fixed inset-y-12 left-0 z-30 flex' : 'hidden'
          } lg:static lg:flex w-60 shrink-0 bg-[#1E1D1B] text-[#CFC7BA] flex-col justify-between border-r border-[#2E2B27]`}
        >
          <nav className="py-4 space-y-1">
            {sidebarItems.map((item) => {
              const Icon = item.icon;
              const isActive = subTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectSection(item.id)}
                  className={`w-full px-4 py-2.5 text-left text-xs sm:text-[13px] flex items-center justify-between gap-2 transition-colors border-l-[3px] ${
                    isActive
                      ? 'bg-[#2B2926] text-[#FCFBF8] font-medium border-[#B25749]'
                      : 'border-transparent text-[#BDB5A8] hover:bg-[#262421] hover:text-[#FCFBF8]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5 truncate">
                    <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#E07A6A]' : 'text-[#8C847A]'}`} />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge && (
                    <span className="px-1.5 py-0.5 rounded bg-[#34312C] text-[10px] font-mono text-[#D5CEC2]">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="p-4 border-t border-[#2E2B27] space-y-2 text-[11px] text-[#8E877D]">
            <button
              type="button"
              onClick={onExitToSite}
              className="w-full h-9 px-3 rounded-lg bg-[#2A2824] hover:bg-[#35322D] text-[#E8E2D7] text-xs inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>回到主站前台</span>
            </button>
            <div className="text-center font-mono text-[10px] text-[#6E685F]">
              TOKINEKO WP-CMS v2.0
            </div>
          </div>
        </aside>

        {/* Mobile Backdrop */}
        {mobileMenuOpen && (
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 top-12 z-20 bg-black/40 lg:hidden"
            aria-hidden="true"
          />
        )}

        {/* Main Workspace Panel */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-6xl">
          {loadWarning && <p role="alert" className="mb-4 text-sm text-[#B25749]">{loadWarning}</p>}
          {/* 1. WordPress-Style Dashboard Overview */}
          {subTab === 'dashboard' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-serif font-semibold text-[#1E1D1B]">儀表板</h1>
                  <p className="text-xs text-[#6A655D] mt-1">
                    私人接單與內容經營中樞：在這裡管理星曜科普文章、首頁文案、接單公告與傳送門數據。
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setDraft(EMPTY_DRAFT);
                    setArticleMessage('');
                    setSubTab('articles');
                  }}
                  className="self-start sm:self-auto h-9 px-4 rounded-lg bg-[#B25749] text-[#FCFBF8] text-xs font-medium hover:bg-[#9B483B] inline-flex items-center gap-1.5 transition-colors"
                >
                  <PenSquare className="w-3.5 h-3.5" />
                  <span>寫一篇星曜科普文</span>
                </button>
              </div>

              {/* KPI Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-xl p-4 space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-[#6A655D]">
                    <span>專欄與科普文章</span>
                    <FileText className="w-4 h-4 text-[#B25749]" />
                  </div>
                  <div className="text-2xl font-mono font-semibold text-[#1E1D1B]">{publishedCount}</div>
                  <div className="text-[11px] text-[#8C847A]">已發布 · 草稿 {draftCount} 篇</div>
                </div>

                <div className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-xl p-4 space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-[#6A655D]">
                    <span>傳送門總瀏覽</span>
                    <Eye className="w-4 h-4 text-[#6B8874]" />
                  </div>
                  <div className="text-2xl font-mono font-semibold text-[#1E1D1B]">{totalViews}</div>
                  <div className="text-[11px] text-[#8C847A]">/{bioForm?.slug || 'tokineko'} 累計</div>
                </div>

                <div className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-xl p-4 space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-[#6A655D]">
                    <span>按鈕點擊 / CTR</span>
                    <MousePointerClick className="w-4 h-4 text-[#7A5D3A]" />
                  </div>
                  <div className="text-2xl font-mono font-semibold text-[#1E1D1B]">
                    {totalClicks} <span className="text-sm font-normal text-[#6B8874]">({ctr}%)</span>
                  </div>
                  <div className="text-[11px] text-[#8C847A]">零廣告原生轉換</div>
                </div>

                <div className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-xl p-4 space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-[#6A655D]">
                    <span>每日觀象搖籤</span>
                    <Sparkles className="w-4 h-4 text-[#B25749]" />
                  </div>
                  <div className="text-2xl font-mono font-semibold text-[#1E1D1B]">
                    {analytics?.totalFortuneDraws ?? 0}
                  </div>
                  <div className="text-[11px] text-[#8C847A]">訪客互動留存次數</div>
                </div>
              </div>

              {/* Quick Actions + Recent Articles Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <section className="lg:col-span-7 bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between border-b border-[#EDE8DF] pb-3">
                    <h2 className="text-base font-serif font-semibold text-[#1E1D1B]">近期文章與科普</h2>
                    <button
                      type="button"
                      onClick={() => setSubTab('articles')}
                      className="text-xs text-[#B25749] hover:underline"
                    >
                      管理全部文章 →
                    </button>
                  </div>
                  <div className="divide-y divide-[#EDE8DF]">
                    {articles.slice(0, 5).map((art) => (
                      <div key={art.id} className="py-3 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-[#1E1D1B] truncate">{art.title}</div>
                          <div className="text-[11px] text-[#8C847A] flex items-center gap-2 mt-0.5">
                            <span className={art.status === 'published' ? 'text-[#6B8874]' : 'text-[#9A9389]'}>
                              {art.status === 'published' ? '已發布' : '草稿'}
                            </span>
                            <span>·</span>
                            <span>{art.category}</span>
                            <span>·</span>
                            <span className="font-mono">{art.updatedAt.slice(0, 10)}</span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            selectArticleForEdit(art);
                            setSubTab('articles');
                          }}
                          className="shrink-0 h-8 px-3 rounded-lg border border-[#DFD9CE] text-xs text-[#4A463F] hover:text-[#1E1D1B] hover:bg-[#F6F3EC]"
                        >
                          編輯
                        </button>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="lg:col-span-5 bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 space-y-4">
                  <div className="border-b border-[#EDE8DF] pb-3">
                    <h2 className="text-base font-serif font-semibold text-[#1E1D1B]">私人接單常用操作</h2>
                  </div>
                  <div className="space-y-2.5 text-xs">
                    <button
                      type="button"
                      onClick={() => handleSelectSection('bookings')}
                      className="w-full p-3.5 rounded-xl bg-[#FDECE9]/55 border border-[#B25749]/40 hover:border-[#B25749] text-left transition-colors space-y-0.5 cursor-pointer"
                    >
                      <div className="font-semibold text-[#1E1D1B]">
                        處理客戶帶盤預約單（待跟進 {newBookingsCount} 筆）
                      </div>
                      <div className="text-[#6A655D]">
                        查看訪客留資帳號、問題與伺服器核驗的八字紫微摘要，一鍵複製開單
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSelectSection('agent')}
                      className="w-full p-3.5 rounded-xl bg-[#EEF4F0]/75 border border-[#C6D8CC] hover:border-[#2E6B49] text-left transition-colors space-y-0.5 cursor-pointer"
                    >
                      <div className="font-semibold text-[#1E1D1B]">
                        推播測試、自動推文與每日 SEO 排程
                      </div>
                      <div className="text-[#4F6356]">
                        一鍵測試 Telegram / Webhook 推播、生成零廣告感日常推文，並管理每日自動寫文與 IndexNow 推送
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSelectSection('trends')}
                      className="w-full p-3.5 rounded-xl bg-[#F6F3EC] border border-[#E5DFD5] hover:border-[#B25749] text-left transition-colors space-y-0.5 cursor-pointer"
                    >
                      <div className="font-semibold text-[#1E1D1B]">
                        社媒爆款命理選題雷達（八字 / 紫微 / 相術）
                      </div>
                      <div className="text-[#6A655D]">
                        即時檢索小紅書、Threads、YouTube 最火話題，一鍵生成含對照表的專欄草稿
                      </div>
                    </button>

                    <div className="p-3.5 rounded-xl bg-[#FAF4EA] border border-[#E5D7C1] space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#1E1D1B]">百度收錄與主動推送 (SEO)</span>
                        <a
                          href="/sitemap-baidu.xml"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] text-[#B25749] hover:underline font-mono"
                        >
                          /sitemap-baidu.xml
                        </a>
                      </div>
                      <div className="text-[11px] text-[#5C5346] space-y-0.5">
                        <div>
                          站長驗證：{baiduStatus?.verifyConfigured ? '✅ 已配置' : '未配置 (BAIDU_SITE_VERIFICATION)'} ·
                          主動推送：{baiduStatus?.pushConfigured ? '✅ 已配置' : '未配置 (BAIDU_PUSH_TOKEN)'}
                        </div>
                        {baiduStatus?.site && (
                          <div className="font-mono text-[10px] text-[#7A6F61]">
                            推送站點：{baiduStatus.site}（須與百度站長平台登記的協議與域名完全一致）
                          </div>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        <button
                          type="button"
                          disabled={baiduPushing || !baiduStatus?.pushConfigured}
                          onClick={async () => {
                            if (!token) return;
                            setBaiduPushing(true);
                            setBaiduPushResult(null);
                            try {
                              const r = await fetch('/api/admin/seo/baidu-push', {
                                method: 'POST',
                                headers: {
                                  Authorization: `Bearer ${token}`,
                                  'Content-Type': 'application/json',
                                },
                                body: JSON.stringify({}),
                              });
                              const d = (await r.json()) as {
                                ok?: boolean;
                                success?: number;
                                remain?: number;
                                notSameSite?: string[];
                                quotaFallbackUsed?: boolean;
                                error?: string;
                              };
                              if (d.ok) {
                                const extras = [
                                  d.quotaFallbackUsed ? '已自動切換優先前 10 條' : '',
                                  d.notSameSite?.length ? `略過非同站 ${d.notSameSite.length} 條` : '',
                                ]
                                  .filter(Boolean)
                                  .join(' · ');
                                setBaiduPushResult({
                                  ok: (d.success ?? 0) > 0,
                                  text: `推送成功 ${d.success ?? 0} 條（今日剩餘配額 ${d.remain ?? '-'}）${extras ? ` · ${extras}` : ''}`,
                                });
                              } else {
                                setBaiduPushResult({
                                  ok: false,
                                  text: `推送失敗：${d.error || `HTTP ${r.status}`}`,
                                });
                              }
                            } catch (e) {
                              setBaiduPushResult({
                                ok: false,
                                text: `請求異常：${e instanceof Error ? e.message : '網路錯誤'}`,
                              });
                            } finally {
                              setBaiduPushing(false);
                            }
                          }}
                          className="h-8 px-3 rounded-lg bg-[#1E1D1B] hover:bg-[#B25749] disabled:opacity-45 text-[#FCFBF8] text-[11px] font-medium cursor-pointer"
                        >
                          {baiduPushing ? '推送中…' : '一鍵向百度推送全站 URL'}
                        </button>
                        <button
                          type="button"
                          disabled={baiduPushing || !baiduStatus?.pushConfigured}
                          onClick={async () => {
                            if (!token) return;
                            setBaiduPushing(true);
                            setBaiduPushResult(null);
                            try {
                              const r = await fetch('/api/admin/seo/baidu-push', {
                                method: 'POST',
                                headers: {
                                  Authorization: `Bearer ${token}`,
                                  'Content-Type': 'application/json',
                                },
                                body: JSON.stringify({ limit: 10 }),
                              });
                              const d = (await r.json()) as {
                                ok?: boolean;
                                success?: number;
                                remain?: number;
                                error?: string;
                              };
                              setBaiduPushResult(
                                d.ok
                                  ? {
                                      ok: (d.success ?? 0) > 0,
                                      text: `精選前 10 條推送成功 ${d.success ?? 0} 條（今日剩餘配額 ${d.remain ?? '-'}）`,
                                    }
                                  : {
                                      ok: false,
                                      text: `推送失敗：${d.error || `HTTP ${r.status}`}`,
                                    }
                              );
                            } catch (e) {
                              setBaiduPushResult({
                                ok: false,
                                text: `請求異常：${e instanceof Error ? e.message : '網路錯誤'}`,
                              });
                            } finally {
                              setBaiduPushing(false);
                            }
                          }}
                          className="h-8 px-3 rounded-lg bg-[#FCFBF8] border border-[#D8CFC0] hover:border-[#B25749] disabled:opacity-45 text-[#1E1D1B] text-[11px] font-medium cursor-pointer"
                        >
                          僅推核心前 10 條（新站配額）
                        </button>
                        {baiduPushResult && (
                          <div
                            className={`w-full text-[11px] leading-relaxed ${
                              baiduPushResult.ok ? 'text-[#2E6B49]' : 'text-[#B25749]'
                            }`}
                          >
                            {baiduPushResult.text}
                          </div>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSubTab('settings')}
                      className="w-full p-3.5 rounded-xl bg-[#F6F3EC] border border-[#E5DFD5] hover:border-[#B25749] text-left transition-colors space-y-0.5"
                    >
                      <div className="font-semibold text-[#1E1D1B]">修改首頁文案、接單公告與 LINE / 微信</div>
                      <div className="text-[#6A655D]">
                        目前 LINE：{settingsForm?.lineHandle || '未設定'} · 微信：{settingsForm?.wechatHandle || '未設定'}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSubTab('links')}
                      className="w-full p-3.5 rounded-xl bg-[#F6F3EC] border border-[#E5DFD5] hover:border-[#B25749] text-left transition-colors space-y-0.5"
                    >
                      <div className="font-semibold text-[#1E1D1B]">
                        編輯社群傳送門 (/{bioForm?.slug || 'tokineko'})
                      </div>
                      <div className="text-[#6A655D]">
                        放進小紅書、抖音、IG、Threads 主頁簡介，零廣告直達排盤與私訊
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSelectSection('analytics')}
                      className="w-full p-3.5 rounded-xl bg-[#F6F3EC] border border-[#E5DFD5] hover:border-[#B25749] text-left transition-colors space-y-0.5"
                    >
                      <div className="font-semibold text-[#1E1D1B]">查看哪個平台導流最多</div>
                      <div className="text-[#6A655D]">
                        即時追蹤 Threads / IG / 小紅書來源與每個按鈕點擊率
                      </div>
                    </button>
                  </div>
                </section>
              </div>
            </div>
          )}

          {/* 2. Articles & Cultural SEO Manager */}
          {subTab === 'articles' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-serif font-semibold text-[#1E1D1B]">文章與星曜科普管理</h1>
                  <p className="text-xs text-[#6A655D] mt-0.5">
                    撰寫華蓋、太極貴人、七殺等一般人難以看懂的命盤名詞詳解，發布時同步更新 Sitemap、RSS 訂閱源並主動推送 IndexNow 收錄。
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setDraft(EMPTY_DRAFT);
                    setArticleMessage('');
                    setConfirmDeleteId(null);
                  }}
                  className="h-9 px-3.5 rounded-lg bg-[#1E1D1B] text-[#FCFBF8] text-xs font-medium hover:bg-[#32302C] inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>新增文章</span>
                </button>
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
                <aside className="xl:col-span-4 bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-4 space-y-2.5">
                  <div className="text-xs font-medium text-[#6A655D] pb-2 border-b border-[#EDE8DF]">
                    全部文章（{articles.length}）
                  </div>
                  <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1">
                    {articles.map((art) => {
                      const isSelected = draft.id === art.id;
                      return (
                        <button
                          key={art.id}
                          type="button"
                          onClick={() => selectArticleForEdit(art)}
                          className={`w-full text-left p-3 rounded-xl border transition-colors space-y-1 ${
                            isSelected
                              ? 'bg-[#F6F3EC] border-[#B25749]'
                              : 'bg-[#FCFBF8] border-[#EDE8DF] hover:border-[#CFC7BA]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className={art.status === 'published' ? 'text-[#6B8874] font-medium' : 'text-[#9A9389]'}>
                              {art.status === 'published' ? '已發布' : '草稿'} · {art.category}
                            </span>
                            <span className="font-mono text-[#9A9389]">{art.updatedAt.slice(0, 10)}</span>
                          </div>
                          <div className="text-sm font-serif font-semibold text-[#1E1D1B] line-clamp-2">
                            {art.title}
                          </div>
                          <div className="text-[11px] font-mono text-[#9A9389] truncate">/article/{art.slug}</div>
                        </button>
                      );
                    })}
                  </div>
                </aside>

                <form
                  onSubmit={handleSaveArticle}
                  className="xl:col-span-8 bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 sm:p-6 space-y-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EDE8DF] pb-3">
                    <h2 className="text-lg font-serif font-semibold text-[#1E1D1B]">
                      {draft.id ? '編輯文章與 SEO' : '撰寫新文章'}
                    </h2>
                    <div className="flex items-center gap-2">
                      {draft.id && draft.status === 'published' && (
                        <button
                          type="button"
                          onClick={() => onPreviewArticle(draft.slug)}
                          className="h-8 px-3 rounded-lg border border-[#DFD9CE] text-xs text-[#4A463F] hover:text-[#1E1D1B] inline-flex items-center gap-1"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>前台預覽</span>
                        </button>
                      )}
                      {draft.id &&
                        (confirmDeleteId === draft.id ? (
                          <button
                            type="button"
                            onClick={() => handleDeleteArticle(draft.id!)}
                            className="h-8 px-3 rounded-lg bg-[#B25749] text-[#FCFBF8] text-xs font-medium"
                          >
                            確認刪除
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(draft.id!)}
                            className="h-8 px-3 rounded-lg border border-[#DFD9CE] text-xs text-[#B25749] hover:bg-[#F6F3EC] inline-flex items-center gap-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>刪除</span>
                          </button>
                        ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="sm:col-span-2 block space-y-1">
                      <span className="text-xs font-medium text-[#3F3C36]">文章標題 *</span>
                      <input
                        type="text"
                        required
                        value={draft.title}
                        onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                        placeholder="例：命盤裡出現「華蓋」與「太極貴人」，真的代表孤獨嗎？"
                        className="w-full h-10 px-3 rounded-lg bg-[#F6F3EC] border border-[#DFD9CE] text-sm text-[#1E1D1B] focus:outline-none focus:border-[#1E1D1B]"
                      />
                    </label>

                    <label className="block space-y-1">
                      <span className="text-xs font-medium text-[#3F3C36]">網址代碼 (URL Slug)</span>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={draft.slug}
                          onChange={(e) => setDraft({ ...draft, slug: e.target.value })}
                          placeholder="huagai-and-taiji-guiren"
                          className="flex-1 h-10 px-3 rounded-lg bg-[#F6F3EC] border border-[#DFD9CE] text-xs font-mono text-[#1E1D1B] focus:outline-none focus:border-[#1E1D1B]"
                        />
                        <button
                          type="button"
                          onClick={() => setDraft({ ...draft, slug: slugifyHint(draft.title) })}
                          className="h-10 px-2.5 rounded-lg border border-[#DFD9CE] text-[11px] text-[#6A655D] hover:text-[#1E1D1B] whitespace-nowrap"
                        >
                          自動產生
                        </button>
                      </div>
                    </label>

                    <div className="grid grid-cols-3 gap-2">
                      <label className="block space-y-1">
                        <span className="text-xs font-medium text-[#3F3C36]">語系</span>
                        <select
                          value={draft.lang}
                          onChange={(e) => setDraft({ ...draft, lang: e.target.value as Lang })}
                          className="w-full h-10 px-2 rounded-lg bg-[#F6F3EC] border border-[#DFD9CE] text-xs text-[#1E1D1B]"
                        >
                          <option value="zh-TW">繁體</option>
                          <option value="zh-CN">简体</option>
                          <option value="ja-JP">日本語</option>
                        </select>
                      </label>

                      <label className="block space-y-1">
                        <span className="text-xs font-medium text-[#3F3C36]">分類</span>
                        <input
                          type="text"
                          list="tokineko-cat-presets"
                          value={draft.category}
                          onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                          className="w-full h-10 px-2.5 rounded-lg bg-[#F6F3EC] border border-[#DFD9CE] text-xs text-[#1E1D1B]"
                        />
                        <datalist id="tokineko-cat-presets">
                          {CATEGORY_PRESETS.map((cat) => (
                            <option key={cat} value={cat} />
                          ))}
                        </datalist>
                      </label>

                      <label className="block space-y-1">
                        <span className="text-xs font-medium text-[#3F3C36]">狀態</span>
                        <select
                          value={draft.status}
                          onChange={(e) => setDraft({ ...draft, status: e.target.value as ArticleStatus })}
                          className="w-full h-10 px-2 rounded-lg bg-[#F6F3EC] border border-[#DFD9CE] text-xs text-[#1E1D1B]"
                        >
                          <option value="published">已發布</option>
                          <option value="draft">草稿</option>
                        </select>
                      </label>
                    </div>
                  </div>

                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-[#3F3C36]">列表引言摘要</span>
                    <textarea
                      rows={2}
                      value={draft.excerpt}
                      onChange={(e) => setDraft({ ...draft, excerpt: e.target.value })}
                      placeholder="1–2 句溫和清楚的導讀引言…"
                      className="w-full p-3 rounded-lg bg-[#F6F3EC] border border-[#DFD9CE] text-xs text-[#1E1D1B] focus:outline-none focus:border-[#1E1D1B]"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[#3F3C36]">
                        文章正文 *（支援 <code className="font-mono">## 小標題</code>、Markdown 表格、粗體、清單、引言與連結）
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setDraft({
                              ...draft,
                              content: `${draft.content.trimEnd()}${draft.content.trim() ? '\n\n' : ''}| 五行日主 | 今日氣場 | 適宜行動 | 溫柔提醒 |\n| :--- | :--- | :--- | :--- |\n| 甲乙木 | 生發舒展 | 規劃與溝通 | 忌急躁貪多 |\n| 丙丁火 | 明朗推進 | 展示與創作 | 注意留白休息 |\n`,
                            })
                          }
                          className="h-6 px-2 rounded border border-[#DFD9CE] bg-[#F6F3EC] text-[11px] text-[#4A463F] hover:text-[#1E1D1B] hover:border-[#B25749]"
                        >
                          + 插入表格
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDraft({
                              ...draft,
                              content: `${draft.content.trimEnd()}${draft.content.trim() ? '\n\n' : ''}> [!TIP]\n> 在這裡填寫重點提示或觀象金句…\n`,
                            })
                          }
                          className="h-6 px-2 rounded border border-[#DFD9CE] bg-[#F6F3EC] text-[11px] text-[#4A463F] hover:text-[#1E1D1B] hover:border-[#B25749]"
                        >
                          + 插入提示框
                        </button>
                      </div>
                    </div>
                    <textarea
                      rows={12}
                      required
                      value={draft.content}
                      onChange={(e) => setDraft({ ...draft, content: e.target.value })}
                      placeholder={'第一段內容…\n\n## 一、核心重點\n| 項目 | 說明 |\n| :--- | :--- |\n| 範例 | 內容… |'}
                      className="w-full p-3 rounded-lg bg-[#F6F3EC] border border-[#DFD9CE] text-sm text-[#1E1D1B] leading-relaxed focus:outline-none focus:border-[#1E1D1B]"
                    />
                  </label>

                  {/* SEO Panel + Google SERP Preview */}
                  <div className="rounded-xl bg-[#F6F3EC] border border-[#E5DFD5] p-4 space-y-3.5">
                    <div className="text-xs font-semibold text-[#1E1D1B]">
                      SEO 搜尋引擎設定（自動同步 Meta 標籤、Sitemap、RSS 與 IndexNow 推送）
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label className="block space-y-1">
                        <span className="text-[11px] text-[#6A655D]">SEO Title</span>
                        <input
                          type="text"
                          value={draft.seoTitle}
                          onChange={(e) => setDraft({ ...draft, seoTitle: e.target.value })}
                          placeholder="留空則自動使用「文章標題｜時猫觀象」"
                          className="w-full h-9 px-3 rounded-lg bg-[#FCFBF8] border border-[#DFD9CE] text-xs text-[#1E1D1B]"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="text-[11px] text-[#6A655D]">關鍵字（逗號分隔）</span>
                        <input
                          type="text"
                          value={draft.keywordsText}
                          onChange={(e) => setDraft({ ...draft, keywordsText: e.target.value })}
                          placeholder="華蓋, 太極貴人, 七殺, 八字科普"
                          className="w-full h-9 px-3 rounded-lg bg-[#FCFBF8] border border-[#DFD9CE] text-xs text-[#1E1D1B]"
                        />
                      </label>
                      <label className="sm:col-span-2 block space-y-1">
                        <span className="text-[11px] text-[#6A655D]">
                          Meta Description（目前 {draft.seoDescription.length} 字）
                        </span>
                        <textarea
                          rows={2}
                          value={draft.seoDescription}
                          onChange={(e) => setDraft({ ...draft, seoDescription: e.target.value })}
                          className="w-full p-2.5 rounded-lg bg-[#FCFBF8] border border-[#DFD9CE] text-xs text-[#1E1D1B]"
                        />
                      </label>
                    </div>
                    <div className="rounded-lg bg-[#FCFBF8] border border-[#DFD9CE] p-3 space-y-1">
                      <div className="text-[11px] text-[#6A655D] font-mono">
                        Google 預覽 · /article/{serpSlug}
                      </div>
                      <div className="text-sm font-medium text-[#2A4B7C] line-clamp-1">{serpTitle}</div>
                      <div className="text-xs text-[#4A463F] line-clamp-2 leading-relaxed">{serpDesc}</div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="text-xs text-[#6B8874]">
                      {articleMessage && (
                        <span className="inline-flex items-center gap-1">
                          <Check className="w-3.5 h-3.5" />
                          {articleMessage}
                        </span>
                      )}
                    </div>
                    <button
                      type="submit"
                      disabled={savingArticle}
                      className="h-11 px-6 rounded-xl bg-[#B25749] text-[#FCFBF8] text-sm font-medium hover:bg-[#9C493C] disabled:opacity-60 transition-colors inline-flex items-center gap-1.5"
                    >
                      <Save className="w-4 h-4" />
                      <span>{savingArticle ? '儲存中…' : '發布 / 更新文章'}</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {subTab === 'model' && <ModelKeyPanel token={token} />}

          {/* 3. WordPress-Style Appearance, Copy, Private-Order & Contact Customizer */}
          {subTab === 'settings' && settingsForm && (
            <form onSubmit={handleSaveSettings} className="space-y-6 max-w-4xl">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-serif font-semibold text-[#1E1D1B]">外觀文案與網站設定</h1>
                  <p className="text-xs text-[#6A655D] mt-0.5">
                    像 WordPress 自訂器一樣，隨時調整站名、頂部接單公告、首頁標題文案、小助手歡迎語、免責聲明、價格與社群二維碼。
                  </p>
                </div>
                <button
                  type="submit"
                  disabled={savingSettings}
                  className="h-10 px-5 rounded-xl bg-[#B25749] text-[#FCFBF8] text-xs sm:text-sm font-medium hover:bg-[#9B483B] disabled:opacity-60 inline-flex items-center gap-1.5"
                >
                  <Save className="w-4 h-4" />
                  <span>{savingSettings ? '儲存中…' : '儲存全部設定'}</span>
                </button>
              </div>

              {settingsMessage && (
                <div className="rounded-xl bg-[#EEF4F0] border border-[#C6D8CC] px-4 py-2.5 text-xs text-[#3C5C47] inline-flex items-center gap-1.5">
                  <Check className="w-4 h-4" />
                  <span>{settingsMessage}</span>
                </div>
              )}

              {/* Card A: Brand Identity & Top Announcement Banner */}
              <section className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 sm:p-6 space-y-4">
                <h2 className="text-base font-serif font-semibold text-[#1E1D1B] border-b border-[#EDE8DF] pb-2.5">
                  一、品牌識別與頂部私單公告條
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-[#3F3C36]">品牌主名稱</span>
                    <input
                      type="text"
                      value={settingsForm.brandName}
                      onChange={(e) => setSettingsForm({ ...settingsForm, brandName: e.target.value })}
                      className="w-full h-10 px-3 rounded-lg bg-[#F6F3EC] border border-[#DFD9CE] text-sm"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-[#3F3C36]">頁尾品牌副標</span>
                    <input
                      type="text"
                      value={settingsForm.brandSub}
                      onChange={(e) => setSettingsForm({ ...settingsForm, brandSub: e.target.value })}
                      placeholder="八字 × 紫微斗數合參"
                      className="w-full h-10 px-3 rounded-lg bg-[#F6F3EC] border border-[#DFD9CE] text-sm"
                    />
                  </label>
                  <label className="sm:col-span-2 block space-y-1">
                    <span className="text-xs font-medium text-[#3F3C36]">
                      網站頂部公告條（選填，例如排期通知；留空則前台自動隱藏）
                    </span>
                    <input
                      type="text"
                      value={settingsForm.announcementText}
                      onChange={(e) => setSettingsForm({ ...settingsForm, announcementText: e.target.value })}
                      placeholder="例：本月一對一私人看盤採限量預約制，急件請先加 LINE / 微信詢問排期"
                      className="w-full h-10 px-3 rounded-lg bg-[#F6F3EC] border border-[#DFD9CE] text-xs sm:text-sm"
                    />
                  </label>
                </div>
              </section>

              {/* Card B: Homepage Hero Copy Customizer */}
              <section className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 sm:p-6 space-y-4">
                <div className="border-b border-[#EDE8DF] pb-2.5">
                  <h2 className="text-base font-serif font-semibold text-[#1E1D1B]">
                    二、首頁主視覺哲理文案（留空則沿用預設文藝文案）
                  </h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-[#3F3C36]">主標題第一行</span>
                    <input
                      type="text"
                      value={settingsForm.heroLine1}
                      onChange={(e) => setSettingsForm({ ...settingsForm, heroLine1: e.target.value })}
                      placeholder="預設：借星辰一盞燈，"
                      className="w-full h-10 px-3 rounded-lg bg-[#F6F3EC] border border-[#DFD9CE] text-sm"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-[#3F3C36]">主標題第二行（琥珀色強調）</span>
                    <input
                      type="text"
                      value={settingsForm.heroLine2}
                      onChange={(e) => setSettingsForm({ ...settingsForm, heroLine2: e.target.value })}
                      placeholder="預設：緩步讀懂歲月的章法"
                      className="w-full h-10 px-3 rounded-lg bg-[#F6F3EC] border border-[#DFD9CE] text-sm"
                    />
                  </label>
                  <label className="sm:col-span-2 block space-y-1">
                    <span className="text-xs font-medium text-[#3F3C36]">首頁副標題引言</span>
                    <textarea
                      rows={3}
                      value={settingsForm.heroLead}
                      onChange={(e) => setSettingsForm({ ...settingsForm, heroLead: e.target.value })}
                      placeholder="留空則使用預設宋式文藝介紹…"
                      className="w-full p-3 rounded-lg bg-[#F6F3EC] border border-[#DFD9CE] text-xs sm:text-sm leading-relaxed"
                    />
                  </label>
                </div>
              </section>

              {/* Card C: Private-Order Receptionist & Compliance Disclaimer */}
              <section className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 sm:p-6 space-y-4">
                <h2 className="text-base font-serif font-semibold text-[#1E1D1B] border-b border-[#EDE8DF] pb-2.5">
                  三、右下角私聊小助手、接單時間與文化合規聲明
                </h2>
                <div className="space-y-4">
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-[#3F3C36]">
                      右下角「時猫小助手」開場歡迎語（繁體前台顯示，引導加 LINE / 微信私訊）
                    </span>
                    <textarea
                      rows={2}
                      value={settingsForm.conciergeWelcome}
                      onChange={(e) => setSettingsForm({ ...settingsForm, conciergeWelcome: e.target.value })}
                      className="w-full p-3 rounded-lg bg-[#F6F3EC] border border-[#DFD9CE] text-xs sm:text-sm leading-relaxed"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-[#3F3C36]">接單與回覆時間說明</span>
                    <input
                      type="text"
                      value={settingsForm.hoursNote}
                      onChange={(e) => setSettingsForm({ ...settingsForm, hoursNote: e.target.value })}
                      className="w-full h-10 px-3 rounded-lg bg-[#F6F3EC] border border-[#DFD9CE] text-xs sm:text-sm"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-[#3F3C36]">
                      頁尾合規免責聲明（建議保留「傳統民俗文化科普與自我探索參考」）
                    </span>
                    <textarea
                      rows={2}
                      value={settingsForm.disclaimerText}
                      onChange={(e) => setSettingsForm({ ...settingsForm, disclaimerText: e.target.value })}
                      className="w-full p-3 rounded-lg bg-[#F6F3EC] border border-[#DFD9CE] text-xs leading-relaxed"
                    />
                  </label>
                </div>
              </section>

              {/* Card D: LINE / WeChat Handles & QR Codes */}
              <section className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 sm:p-6 space-y-4">
                <div className="border-b border-[#EDE8DF] pb-2.5 space-y-1">
                  <h2 className="text-base font-serif font-semibold text-[#1E1D1B]">
                    四、LINE / 微信聯絡帳號與二維碼網址（自動生成二維碼）
                  </h2>
                  <p className="text-xs text-[#6A655D]">
                    直接貼入 LINE 加好友連結（如 <span className="font-mono">https://line.me/ti/p/...</span>）或微信二維碼連結（如 <span className="font-mono">https://u.wechat.com/...</span>），前台全站會自動即時生成高清可掃描二維碼（亦相容圖片網址）。
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-[#3F3C36]">LINE ID / 官方帳號</span>
                    <input
                      type="text"
                      value={settingsForm.lineHandle}
                      onChange={(e) => setSettingsForm({ ...settingsForm, lineHandle: e.target.value })}
                      placeholder="留空則僅顯示二維碼（填入真實 LINE ID 後才會顯示複製按鈕）"
                      className="w-full h-10 px-3 rounded-lg bg-[#F6F3EC] border border-[#DFD9CE] text-sm font-mono"
                    />
                  </label>
                  <div className="space-y-1">
                    <label className="block space-y-1">
                      <span className="text-xs font-medium text-[#3F3C36]">LINE 網址（自動生成二維碼）</span>
                      <input
                        type="url"
                        value={settingsForm.lineQrUrl}
                        onChange={(e) => setSettingsForm({ ...settingsForm, lineQrUrl: e.target.value })}
                        placeholder="https://line.me/ti/p/...（輸入網址即自動生成二維碼）"
                        className="w-full h-10 px-3 rounded-lg bg-[#F6F3EC] border border-[#DFD9CE] text-xs font-mono"
                      />
                    </label>
                    <AdminLiveQrPreview url={settingsForm.lineQrUrl} label="LINE" />
                  </div>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-[#3F3C36]">微信號 (WeChat ID)</span>
                    <input
                      type="text"
                      value={settingsForm.wechatHandle}
                      onChange={(e) => setSettingsForm({ ...settingsForm, wechatHandle: e.target.value })}
                      placeholder="留空則僅顯示二維碼（填入真實微信號後才會顯示複製按鈕）"
                      className="w-full h-10 px-3 rounded-lg bg-[#F6F3EC] border border-[#DFD9CE] text-sm font-mono"
                    />
                  </label>
                  <div className="space-y-1">
                    <label className="block space-y-1">
                      <span className="text-xs font-medium text-[#3F3C36]">微信網址（自動生成二維碼）</span>
                      <input
                        type="url"
                        value={settingsForm.wechatQrUrl}
                        onChange={(e) => setSettingsForm({ ...settingsForm, wechatQrUrl: e.target.value })}
                        placeholder="https://u.wechat.com/...（輸入網址即自動生成二維碼）"
                        className="w-full h-10 px-3 rounded-lg bg-[#F6F3EC] border border-[#DFD9CE] text-xs font-mono"
                      />
                    </label>
                    <AdminLiveQrPreview url={settingsForm.wechatQrUrl} label="WeChat" />
                  </div>
                </div>
              </section>

              {/* Card E: Pricing Tiers & Social Channels */}
              <section className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 sm:p-6 space-y-5">
                <h2 className="text-base font-serif font-semibold text-[#1E1D1B] border-b border-[#EDE8DF] pb-2.5">
                  五、三語參考定價與社群媒體連結
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-2 p-3.5 rounded-xl bg-[#F6F3EC] border border-[#E5DFD5]">
                    <div className="text-xs font-medium text-[#B25749]">繁體中文（台灣 / 港澳）</div>
                    <label className="block space-y-1">
                      <span className="text-[11px] text-[#6A655D]">雙人合盤價</span>
                      <input
                        type="text"
                        value={settingsForm.priceCompatTw}
                        onChange={(e) => setSettingsForm({ ...settingsForm, priceCompatTw: e.target.value })}
                        className="w-full h-9 px-2.5 rounded-lg bg-[#FCFBF8] border border-[#DFD9CE] text-xs font-mono"
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-[11px] text-[#6A655D]">大師詳批價</span>
                      <input
                        type="text"
                        value={settingsForm.priceMasterTw}
                        onChange={(e) => setSettingsForm({ ...settingsForm, priceMasterTw: e.target.value })}
                        className="w-full h-9 px-2.5 rounded-lg bg-[#FCFBF8] border border-[#DFD9CE] text-xs font-mono"
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-[11px] text-[#6A655D]">手相初診價 (/palm)</span>
                      <input
                        type="text"
                        value={settingsForm.pricePalmTw || 'NT$ 99'}
                        onChange={(e) => setSettingsForm({ ...settingsForm, pricePalmTw: e.target.value })}
                        className="w-full h-9 px-2.5 rounded-lg bg-[#FCFBF8] border border-[#DFD9CE] text-xs font-mono"
                      />
                    </label>
                  </div>

                  <div className="space-y-2 p-3.5 rounded-xl bg-[#F6F3EC] border border-[#E5DFD5]">
                    <div className="text-xs font-medium text-[#B25749]">简体中文（大陆）</div>
                    <label className="block space-y-1">
                      <span className="text-[11px] text-[#6A655D]">双人合盘价</span>
                      <input
                        type="text"
                        value={settingsForm.priceCompatCn}
                        onChange={(e) => setSettingsForm({ ...settingsForm, priceCompatCn: e.target.value })}
                        className="w-full h-9 px-2.5 rounded-lg bg-[#FCFBF8] border border-[#DFD9CE] text-xs font-mono"
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-[11px] text-[#6A655D]">大师详批价</span>
                      <input
                        type="text"
                        value={settingsForm.priceMasterCn}
                        onChange={(e) => setSettingsForm({ ...settingsForm, priceMasterCn: e.target.value })}
                        className="w-full h-9 px-2.5 rounded-lg bg-[#FCFBF8] border border-[#DFD9CE] text-xs font-mono"
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-[11px] text-[#6A655D]">手相初诊价 (/palm)</span>
                      <input
                        type="text"
                        value={settingsForm.pricePalmCn || '¥19.9'}
                        onChange={(e) => setSettingsForm({ ...settingsForm, pricePalmCn: e.target.value })}
                        className="w-full h-9 px-2.5 rounded-lg bg-[#FCFBF8] border border-[#DFD9CE] text-xs font-mono"
                      />
                    </label>
                  </div>

                  <div className="space-y-2 p-3.5 rounded-xl bg-[#F6F3EC] border border-[#E5DFD5]">
                    <div className="text-xs font-medium text-[#B25749]">日本語</div>
                    <label className="block space-y-1">
                      <span className="text-[11px] text-[#6A655D]">相性レポート</span>
                      <input
                        type="text"
                        value={settingsForm.priceCompatJp}
                        onChange={(e) => setSettingsForm({ ...settingsForm, priceCompatJp: e.target.value })}
                        className="w-full h-9 px-2.5 rounded-lg bg-[#FCFBF8] border border-[#DFD9CE] text-xs font-mono"
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-[11px] text-[#6A655D]">本格鑑定書</span>
                      <input
                        type="text"
                        value={settingsForm.priceMasterJp}
                        onChange={(e) => setSettingsForm({ ...settingsForm, priceMasterJp: e.target.value })}
                        className="w-full h-9 px-2.5 rounded-lg bg-[#FCFBF8] border border-[#DFD9CE] text-xs font-mono"
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-[11px] text-[#6A655D]">手相初診 (/palm)</span>
                      <input
                        type="text"
                        value={settingsForm.pricePalmJp || '¥450'}
                        onChange={(e) => setSettingsForm({ ...settingsForm, pricePalmJp: e.target.value })}
                        className="w-full h-9 px-2.5 rounded-lg bg-[#FCFBF8] border border-[#DFD9CE] text-xs font-mono"
                      />
                    </label>
                  </div>
                </div>

                {/* Dedicated Paid Palm Checkout Link */}
                <div className="p-4 rounded-xl bg-[#F6F3EC] border border-[#DFD9CE] space-y-1.5">
                  {([
                    ['supportEmail', billing.email, 'email'],
                    ['masterCheckoutUrl', billing.master + ' · MASTER_DIGITAL_CHECKOUT_URL', 'url'],
                    ['compatCheckoutUrl', billing.compat + ' · COMPAT_DIGITAL_CHECKOUT_URL', 'url'],
                    ['palmCheckoutUrl', billing.palm + ' · PALM_DIGITAL_CHECKOUT_URL', 'url'],
                  ] as const).map(([key, label, type]) => (
                    <label key={key} className="block space-y-1">
                      <span className="text-xs font-medium text-[#1E1D1B] break-words">{label}</span>
                      <input
                        type={type}
                        value={settingsForm[key] || ''}
                        onChange={(e) => setSettingsForm({ ...settingsForm, [key]: e.target.value })}
                        className="w-full h-10 px-3 rounded-lg bg-[#FCFBF8] border border-[#DFD9CE] text-xs font-mono text-[#1E1D1B]"
                      />
                    </label>
                  ))}
                  <p className="text-[11px] text-[#6A655D]">
                    {billing.help}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#EDE8DF]">
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-[#3F3C36]">小紅書主頁連結</span>
                    <input
                      type="url"
                      value={settingsForm.xiaohongshuUrl}
                      onChange={(e) => setSettingsForm({ ...settingsForm, xiaohongshuUrl: e.target.value })}
                      placeholder="https://www.xiaohongshu.com/user/profile/..."
                      className="w-full h-9 px-3 rounded-lg bg-[#F6F3EC] border border-[#DFD9CE] text-xs font-mono"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-[#3F3C36]">抖音主頁連結</span>
                    <input
                      type="url"
                      value={settingsForm.douyinUrl}
                      onChange={(e) => setSettingsForm({ ...settingsForm, douyinUrl: e.target.value })}
                      placeholder="https://www.douyin.com/user/..."
                      className="w-full h-9 px-3 rounded-lg bg-[#F6F3EC] border border-[#DFD9CE] text-xs font-mono"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-[#3F3C36]">Threads 連結</span>
                    <input
                      type="url"
                      value={settingsForm.threadsUrl}
                      onChange={(e) => setSettingsForm({ ...settingsForm, threadsUrl: e.target.value })}
                      className="w-full h-9 px-3 rounded-lg bg-[#F6F3EC] border border-[#DFD9CE] text-xs font-mono"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-[#3F3C36]">Instagram 連結</span>
                    <input
                      type="url"
                      value={settingsForm.instagramUrl}
                      onChange={(e) => setSettingsForm({ ...settingsForm, instagramUrl: e.target.value })}
                      className="w-full h-9 px-3 rounded-lg bg-[#F6F3EC] border border-[#DFD9CE] text-xs font-mono"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-[#3F3C36]">X (Twitter) 連結</span>
                    <input
                      type="url"
                      value={settingsForm.xUrl}
                      onChange={(e) => setSettingsForm({ ...settingsForm, xUrl: e.target.value })}
                      className="w-full h-9 px-3 rounded-lg bg-[#F6F3EC] border border-[#DFD9CE] text-xs font-mono"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-[#3F3C36]">外部備用聚合頁（選填）</span>
                    <input
                      type="url"
                      value={settingsForm.linktreeUrl}
                      onChange={(e) => setSettingsForm({ ...settingsForm, linktreeUrl: e.target.value })}
                      className="w-full h-9 px-3 rounded-lg bg-[#F6F3EC] border border-[#DFD9CE] text-xs font-mono"
                    />
                  </label>
                </div>
              </section>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingSettings}
                  className="h-11 px-7 rounded-xl bg-[#1E1D1B] text-[#FCFBF8] text-sm font-medium hover:bg-[#32302C] disabled:opacity-60 transition-colors inline-flex items-center gap-1.5"
                >
                  <Save className="w-4 h-4" />
                  <span>{savingSettings ? '儲存中…' : '儲存全部設定'}</span>
                </button>
              </div>
            </form>
          )}

          {/* 4. Zero-Ad Bio Links Manager (/tokineko) */}
          {subTab === 'links' && bioForm && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!token) return;
                setSavingBio(true);
                setBioMessage('');
                try {
                  const res = await fetch('/api/admin/links', {
                    method: 'PUT',
                    headers: {
                      'Content-Type': 'application/json',
                      Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify(bioForm),
                  });
                  const data = (await res.json()) as { bioPage?: BioPageConfig; error?: string };
                  if (!res.ok || !data.bioPage) {
                    setBioMessage(`儲存失敗：${data.error || '請確認外部連結為 https:// 開頭'}`);
                    setSavingBio(false);
                    return;
                  }
                  setBioForm(data.bioPage);
                  onBioPageUpdated(data.bioPage);
                  setBioMessage(`無廣告傳送門 (/${data.bioPage.slug}) 已儲存並即時生效`);
                } catch {
                  setBioMessage('無法連線至後端伺服器');
                } finally {
                  setSavingBio(false);
                }
              }}
              className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 sm:p-8 space-y-6 max-w-4xl"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EDE8DF] pb-4">
                <div className="space-y-1">
                  <h1 className="text-xl font-serif font-semibold text-[#1E1D1B]">
                    零廣告社群傳送門（/{bioForm.slug || 'tokineko'}）
                  </h1>
                  <p className="text-xs text-[#6A655D]">
                    完全無第三方廣告與浮水印，可自由增刪連結按鈕，並於「流量與點擊分析」監測點擊率。
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(`${window.location.origin}/${bioForm.slug || 'tokineko'}`);
                      } catch {
                        // Ignore
                      }
                      setCopiedBioLink(true);
                      window.setTimeout(() => setCopiedBioLink(false), 1800);
                    }}
                    className="h-9 px-3 rounded-lg border border-[#DFD9CE] bg-[#F6F3EC] text-xs text-[#1E1D1B] inline-flex items-center gap-1.5"
                  >
                    {copiedBioLink ? <Check className="w-3.5 h-3.5 text-[#6B8874]" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedBioLink ? `已複製 /${bioForm.slug || 'tokineko'}` : `複製網址`}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onOpenBioLinks}
                    className="h-9 px-3 rounded-lg bg-[#1E1D1B] text-[#FCFBF8] text-xs inline-flex items-center gap-1.5"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>開啟預覽</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="sm:col-span-2 block space-y-1">
                  <span className="text-xs font-medium text-[#3F3C36]">專屬短網址路徑</span>
                  <div className="flex items-center rounded-lg bg-[#F6F3EC] border border-[#DFD9CE] overflow-hidden">
                    <span className="px-3 text-xs font-mono text-[#9A9389] border-r border-[#DFD9CE] h-10 inline-flex items-center bg-[#EDE8DF]/60">
                      {typeof window !== 'undefined' ? window.location.origin : ''}/
                    </span>
                    <input
                      type="text"
                      value={bioForm.slug || 'tokineko'}
                      onChange={(e) =>
                        setBioForm({
                          ...bioForm,
                          slug: e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ''),
                        })
                      }
                      className="flex-1 h-10 px-3 bg-transparent text-sm font-mono text-[#1E1D1B] focus:outline-none"
                    />
                  </div>
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[#3F3C36]">顯示名稱</span>
                  <input
                    type="text"
                    value={bioForm.displayName}
                    onChange={(e) => setBioForm({ ...bioForm, displayName: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg bg-[#F6F3EC] border border-[#DFD9CE] text-sm"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[#3F3C36]">帳號 Handle</span>
                  <input
                    type="text"
                    value={bioForm.handle}
                    onChange={(e) => setBioForm({ ...bioForm, handle: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg bg-[#F6F3EC] border border-[#DFD9CE] text-sm font-mono"
                  />
                </label>
                <label className="sm:col-span-2 block space-y-1">
                  <span className="text-xs font-medium text-[#3F3C36]">個人簡介一句話</span>
                  <input
                    type="text"
                    value={bioForm.tagline}
                    onChange={(e) => setBioForm({ ...bioForm, tagline: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg bg-[#F6F3EC] border border-[#DFD9CE] text-sm"
                  />
                </label>
                <label className="inline-flex items-center gap-2 text-xs text-[#3F3C36] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={bioForm.showDailyFortune}
                    onChange={(e) => setBioForm({ ...bioForm, showDailyFortune: e.target.checked })}
                    className="rounded border-[#CFC7BA]"
                  />
                  <span>顯示「今日免費搖一籤」互動卡片</span>
                </label>
                <label className="inline-flex items-center gap-2 text-xs text-[#3F3C36] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={bioForm.showQrCard}
                    onChange={(e) => setBioForm({ ...bioForm, showQrCard: e.target.checked })}
                    className="rounded border-[#CFC7BA]"
                  />
                  <span>允許頁內展開 LINE / 微信二維碼</span>
                </label>
              </div>

              <div className="space-y-3 pt-2 border-t border-[#EDE8DF]">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#1E1D1B]">
                    導流連結卡片（共 {bioForm.links.length} 項）
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const newItem: BioLinkItem = {
                        id: `bio-${Date.now()}`,
                        title: '新導流連結標題',
                        subtitle: '一句話說明點擊後能獲得什麼',
                        target: 'external',
                        url: 'https://',
                        featured: false,
                        enabled: true,
                      };
                      setBioForm({ ...bioForm, links: [...bioForm.links, newItem] });
                    }}
                    className="h-8 px-3 rounded-lg bg-[#1E1D1B] text-[#FCFBF8] text-xs inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>新增卡片</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {bioForm.links.map((item, idx) => {
                    const updateItem = (patch: Partial<BioLinkItem>) => {
                      const next = bioForm.links.map((l, i) => (i === idx ? { ...l, ...patch } : l));
                      setBioForm({ ...bioForm, links: next });
                    };
                    const moveItem = (dir: -1 | 1) => {
                      const targetIdx = idx + dir;
                      if (targetIdx < 0 || targetIdx >= bioForm.links.length) return;
                      const next = [...bioForm.links];
                      const [moved] = next.splice(idx, 1);
                      next.splice(targetIdx, 0, moved);
                      setBioForm({ ...bioForm, links: next });
                    };
                    const removeItem = () => {
                      setBioForm({ ...bioForm, links: bioForm.links.filter((_, i) => i !== idx) });
                    };

                    return (
                      <div key={item.id} className="rounded-xl bg-[#F6F3EC] border border-[#E5DFD5] p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-mono text-[#9A9389]">#{idx + 1}</span>
                          <div className="flex items-center gap-3 text-xs">
                            <label className="inline-flex items-center gap-1 text-[#4A463F] cursor-pointer">
                              <input
                                type="checkbox"
                                checked={Boolean(item.featured)}
                                onChange={(e) => updateItem({ featured: e.target.checked })}
                              />
                              <span>主推黑底</span>
                            </label>
                            <label className="inline-flex items-center gap-1 text-[#4A463F] cursor-pointer">
                              <input
                                type="checkbox"
                                checked={item.enabled}
                                onChange={(e) => updateItem({ enabled: e.target.checked })}
                              />
                              <span>顯示</span>
                            </label>
                            <button
                              type="button"
                              onClick={() => moveItem(-1)}
                              disabled={idx === 0}
                              className="p-1 text-[#6A655D] hover:text-[#1E1D1B] disabled:opacity-30"
                              aria-label="上移"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveItem(1)}
                              disabled={idx === bioForm.links.length - 1}
                              className="p-1 text-[#6A655D] hover:text-[#1E1D1B] disabled:opacity-30"
                              aria-label="下移"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={removeItem}
                              className="p-1 text-[#B25749] hover:opacity-80"
                              aria-label="刪除"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          <input
                            type="text"
                            value={item.title}
                            onChange={(e) => updateItem({ title: e.target.value })}
                            placeholder="按鈕主標題"
                            className="sm:col-span-2 h-9 px-3 rounded-lg bg-[#FCFBF8] border border-[#DFD9CE] text-xs text-[#1E1D1B]"
                          />
                          <input
                            type="text"
                            value={item.badge || ''}
                            onChange={(e) => updateItem({ badge: e.target.value })}
                            placeholder="角標（選填）"
                            className="h-9 px-3 rounded-lg bg-[#FCFBF8] border border-[#DFD9CE] text-xs text-[#1E1D1B]"
                          />
                          <input
                            type="text"
                            value={item.subtitle}
                            onChange={(e) => updateItem({ subtitle: e.target.value })}
                            placeholder="副標題說明"
                            className="sm:col-span-2 h-9 px-3 rounded-lg bg-[#FCFBF8] border border-[#DFD9CE] text-xs text-[#1E1D1B]"
                          />
                          <select
                            value={item.target}
                            onChange={(e) => updateItem({ target: e.target.value as BioLinkTarget })}
                            className="h-9 px-2.5 rounded-lg bg-[#FCFBF8] border border-[#DFD9CE] text-xs text-[#1E1D1B]"
                          >
                            <option value="compatibility">站內：雙人合盤</option>
                            <option value="single">站內：免費個人命盤排盤</option>
                            <option value="master">站內：大師詳批報告</option>
                            <option value="articles">站內：觀象專欄</option>
                            <option value="qr">站內：展開 LINE / 微信碼</option>
                            <option value="external">外部網址 (https://)</option>
                          </select>

                          {item.target === 'external' && (
                            <input
                              type="url"
                              value={item.url || ''}
                              onChange={(e) => updateItem({ url: e.target.value })}
                              placeholder="https://example.com"
                              className="sm:col-span-3 h-9 px-3 rounded-lg bg-[#FCFBF8] border border-[#DFD9CE] text-xs font-mono text-[#1E1D1B]"
                            />
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <div className="text-xs text-[#6B8874]">
                  {bioMessage && (
                    <span className="inline-flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" />
                      {bioMessage}
                    </span>
                  )}
                </div>
                <button
                  type="submit"
                  disabled={savingBio}
                  className="h-11 px-6 rounded-xl bg-[#B25749] text-[#FCFBF8] text-sm font-medium hover:bg-[#9C493C] disabled:opacity-60 transition-colors inline-flex items-center gap-1.5"
                >
                  <Save className="w-4 h-4" />
                  <span>{savingBio ? '儲存中…' : '儲存傳送門設定'}</span>
                </button>
              </div>
            </form>
          )}

          {/* 5. First-Party Analytics */}
          {subTab === 'analytics' && bioForm && (
            <BioAnalyticsPanel
              analytics={analytics}
              bioPage={bioForm}
              loading={loadingAnalytics}
              onRefresh={() => token && loadAnalytics(token)}
              onReset={handleResetAnalytics}
              onOpenPreview={onOpenBioLinks}
            />
          )}

          {/* 6. Native Push Test Bench & Auto Social Post Studio */}
          {subTab === 'agent' && (
            <AgentIntegrationPanel
              adminToken={token || ''}
              status={automationStatus}
              loading={loadingAutomation}
              freshApiKey={freshApiKey}
              onGenerateKey={handleGenerateApiKey}
              onRevokeKey={handleRevokeApiKey}
              onRefresh={() => token && loadAutomation(token)}
            />
          )}

          {/* 7. Per-Customer Master Report & Palm Unlock Codes */}
          {subTab === 'unlock' && (
            <UnlockCodesPanel
              codes={unlockCodes}
              loading={loadingUnlockCodes}
              onCreate={handleCreateUnlockCode}
              onBatchCreate={handleBatchCreateUnlockCodes}
              onDelete={handleDeleteUnlockCode}
              onRefresh={() => token && loadUnlockCodes(token)}
            />
          )}

          {/* 8. Client Chart-Attached Bookings CRM */}
          {subTab === 'bookings' && (
            <BookingsAdminPanel
              bookings={bookings}
              loading={loadingBookings}
              bookingWebhookConfigured={Boolean(
                automationStatus?.bookingWebhookConfigured || automationStatus?.telegramConfigured
              )}
              onUpdate={handleUpdateBooking}
              onDelete={handleDeleteBooking}
              onRefresh={() => token && loadBookings(token)}
              onGoAgent={() => handleSelectSection('agent')}
            />
          )}

          {/* 9. Live Social Media Metaphysics Trend Radar & Auto-Draft */}
          {subTab === 'trends' && (
            <TrendRadarPanel
              reports={trendReports}
              loading={loadingTrends}
              onScan={handleScanTrends}
              onGenerateDraft={handleGenerateTrendDraft}
              onDeleteReport={handleDeleteTrendReport}
              onRefresh={() => token && loadTrendReports(token)}
              onOpenDraftArticle={handleOpenTrendDraftArticle}
            />
          )}
          {/* 10. Member System, Palm Referral Rewards & Compatibility Invites */}
          {subTab === 'members' && (
            <MembersAdminPanel
              data={membersData}
              loading={loadingMembers}
              onRefresh={() => token && loadMembers(token)}
              onUpdateRebateStatus={handleUpdateRebateStatus}
            />
          )}
        </main>
      </div>
    </div>
  );
}
