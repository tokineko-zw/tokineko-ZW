import { ChartWait, ChartIndicator, type ChartWaitHandle } from './components/ChartWait';
import { chartEvent } from './lib/chartEvents';
import { PolicyLinks, policyUrl } from './components/PolicyLinks';
import { loadJapanese } from './lib/readingLocale';
import { LINE_OFFICIAL_ID } from './lib/lineOfficial';
import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import {
  Boxes,
  ArrowLeft,
  Bookmark,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Compass,
  Eye,
  HeartHandshake,
  LayoutGrid,
  Sparkles,
  FileText,
  ArrowRight,
  Link2,
  Share2,
  ShieldCheck,
  User,
  Users,
} from 'lucide-react';
import type { BirthInput, FullChartResult, RelationType } from './lib/astroEngine';
import { chartSession, loadEngine, loadedEngine, warmEngine } from './lib/chartSession';
import { placeLabel } from './lib/locations';
import { I18N, type Lang } from './lib/i18n';
import type { BioPageConfig, BookingServiceType, SiteSettings } from './lib/cmsTypes';
import { CatSealSquare, InstagramIcon, ThreadsIcon, XSocialIcon } from './components/BrandMarks';
import { BirthInputFields, RememberBirth, BirthReviewNote, UnknownTimeNote } from './components/BirthInputForm';
import { isBirthDate } from './lib/birthDate';
import { CatConcierge } from './components/CatConcierge';
import type { SpiritId } from './lib/spiritPersonas';
import {
  useMember, pick, authErrorMessage, type ChartResultDraft,
  loadLocalSelfInput,
  saveLocalSelfInput,
  type SavedChartItem,
  type SavedProfileItem,
} from './lib/memberClient';
import type { AuthPromptReason } from './components/MemberAuthModal';
import { CelestialBioBackdrop } from './components/CelestialBioBackdrop';
import { memberReturnSource, visitKey } from './lib/memberReturn';

import type { SampleReportTab } from './components/SampleReportModal';

function isChunkFetchError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err || '');
  return (
    msg.includes('Failed to fetch dynamically imported module') ||
    msg.includes('Importing a module script failed') ||
    msg.includes('Loading chunk') ||
    msg.includes('ChunkLoadError')
  );
}

function lazyWithRetry<T extends React.ComponentType<any>>(
  importer: () => Promise<{ default: T }>
): React.LazyExoticComponent<T> {
  return lazy(async () => {
    try {
      return await importer();
    } catch (firstErr) {
      if (!isChunkFetchError(firstErr)) throw firstErr;
      // Short retry handles transient dev-server restart or brief network blip
      await new Promise((r) => setTimeout(r, 350));
      try {
        return await importer();
      } catch (secondErr) {
        // After a fresh deploy, old hashed chunk filenames may no longer exist: reload once safely
        try {
          const key = 'tokineko_chunk_reload_ts';
          const last = Number(sessionStorage.getItem(key) || '0');
          if (Date.now() - last > 15_000) {
            sessionStorage.setItem(key, String(Date.now()));
            window.location.reload();
            return await new Promise<never>(() => {});
          }
        } catch {
          // Ignore storage restrictions
        }
        throw secondErr;
      }
    }
  });
}

class RouteErrorBoundary extends React.Component<
  { resetKey: string; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { resetKey: string; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  componentDidUpdate(prevProps: { resetKey: string }) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false });
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[45vh] w-full flex flex-col items-center justify-center gap-4 px-4 py-16 text-center">
          <p className="font-serif text-base text-[#FAF7F2]">頁面模組載入逾時，請重新整理後再試</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="btn-imperial-gold px-5 py-2 text-xs font-serif tracking-widest rounded-lg cursor-pointer"
          >
            重新載入頁面
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const PersonalDailyCard = lazyWithRetry(() =>
  import('./components/PersonalDailyCard').then(m => ({ default: m.PersonalDailyCard }))
);
const MemberAuthModal = lazyWithRetry(() =>
  import('./components/MemberAuthModal').then((m) => ({ default: m.MemberAuthModal }))
);
const CompatInviteModal = lazyWithRetry(() =>
  import('./components/CompatInviteModal').then((m) => ({ default: m.CompatInviteModal }))
);
const BaziChartSection = lazyWithRetry(() =>
  import('./components/BaziChartSection').then((m) => ({ default: m.BaziChartSection }))
);
const MasterPaywallCard = lazyWithRetry(() =>
  import('./components/MasterPaywallCard').then((m) => ({ default: m.MasterPaywallCard }))
);
const ChartPersonaCard = lazyWithRetry(() =>
  import('./components/ChartPersonaCard').then((m) => ({ default: m.ChartPersonaCard }))
);
const RarePatternMasterCard = lazyWithRetry(() =>
  import('./components/RarePatternMasterCard').then((m) => ({ default: m.RarePatternMasterCard }))
);
const ZiweiPageView = lazyWithRetry(() =>
  import('./components/ZiweiPageView').then((m) => ({ default: m.ZiweiPageView }))
);
const CompatibilityView = lazyWithRetry(() =>
  import('./components/CompatibilityView').then((m) => ({ default: m.CompatibilityView }))
);
const AboutHubView = lazyWithRetry(() =>
  import('./components/AboutHubView').then((m) => ({ default: m.AboutHubView }))
);
const DailyFortuneSection = lazyWithRetry(() =>
  import('./components/DailyFortuneSection').then((m) => ({ default: m.DailyFortuneSection }))
);
const ArticlesView = lazyWithRetry(() =>
  import('./components/ArticlesView').then((m) => ({ default: m.ArticlesView }))
);
const AdminPanelView = lazyWithRetry(() =>
  import('./components/AdminPanelView').then((m) => ({ default: m.AdminPanelView }))
);
const LinksBioView = lazyWithRetry(() =>
  import('./components/LinksBioView').then((m) => ({ default: m.LinksBioView }))
);
const ShareChartModal = lazyWithRetry(() =>
  import('./components/ShareChartModal').then((m) => ({ default: m.ShareChartModal }))
);
const BookingConsultModal = lazyWithRetry(() =>
  import('./components/BookingConsultModal').then((m) => ({ default: m.BookingConsultModal }))
);
const FloorPlan = lazyWithRetry(() => import('./components/FloorPlan'));
const SynthesisReadingCard = lazyWithRetry(() => import('./components/SynthesisReadingCard').then(m => ({ default: m.SynthesisReadingCard })));
const ExploreView = lazyWithRetry(() => import('./components/ExploreView'));
const LiuyaoView = lazyWithRetry(() => import('./components/LiuyaoView'));
const PalmReadingPageView = lazyWithRetry(() =>
  import('./components/PalmReadingPageView').then((m) => ({ default: m.PalmReadingPageView }))
);
const MemberCenterView = lazyWithRetry(() =>
  import('./components/MemberCenterView').then((m) => ({ default: m.MemberCenterView }))
);
const CompatInviteLandingView = lazyWithRetry(() =>
  import('./components/CompatInviteLandingView').then((m) => ({
    default: m.CompatInviteLandingView,
  }))
);
const SampleReportModal = lazyWithRetry(() =>
  import('./components/SampleReportModal').then((m) => ({ default: m.SampleReportModal }))
);
const WikiHubView = lazyWithRetry(() =>
  import('./components/WikiHubView').then((m) => ({ default: m.WikiHubView }))
);

const HomeHeroPhilosophy = lazyWithRetry(() => import('./components/HomePhilosophySections').then(m => ({ default: m.HomeHeroPhilosophy })));
const HomePhilosophyRows = lazyWithRetry(() => import('./components/HomePhilosophySections').then(m => ({ default: m.HomePhilosophyRows })));
const HomeSpiritGallery = lazyWithRetry(() => import('./components/HomeSpiritGallery').then(m => ({ default: m.HomeSpiritGallery })));
const HomePricingAndQrSection = lazyWithRetry(() => import('./components/HomePricingAndQrSection').then(m => ({ default: m.HomePricingAndQrSection })));
const HomeFaqSection = lazyWithRetry(() => import('./components/HomeFaqSection').then(m => ({ default: m.HomeFaqSection })));

function HomePanel({ desktop, title, children }: { desktop: boolean; title: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const marker = useRef<HTMLDivElement>(null);
  const [nearby, setNearby] = useState(false);
  useEffect(() => {
    if (!desktop || nearby || !marker.current) return;
    if (typeof IntersectionObserver === 'undefined') {
      setNearby(true);
      return;
    }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) setNearby(true);
    }, { rootMargin: '350px' });
    observer.observe(marker.current);
    return () => observer.disconnect();
  }, [desktop, nearby]);
  if (desktop && !nearby) return <div ref={marker} className="min-h-44" aria-hidden="true" />;
  const content = <Suspense fallback={<RouteLoadingFallback />}>{children}</Suspense>;
  if (desktop) return content;
  return <details className="rounded-xl border border-[#DCCAF6]/20 bg-[#211638]/80"
    onToggle={event => setOpen(event.currentTarget.open)}>
    <summary className="cursor-pointer px-4 py-4 font-serif text-[#EFDBB6]">{title}</summary>
    {open && <div className="space-y-5 pb-3">{content}</div>}
  </details>;
}

function RouteLoadingFallback() {
  return (
    <div role="status" className="min-h-[45vh] w-full flex flex-col gap-4 items-center justify-center py-16">
      <span aria-hidden="true" className="size-9 rounded-full border-2 border-[#DDD4F6]/25 border-t-[#EAD4AC] motion-safe:animate-spin" />
      <div className="text-sm font-serif tracking-wider text-[#DDD4F6]">
        {document.documentElement.lang === 'ja' ? '読み込み中…' : document.documentElement.lang === 'zh-Hant' ? '正在載入…' : '正在加载…'}
      </div>
    </div>
  );
}

type ActiveTab =
  | 'single'
  | 'ziwei'
  | 'palm'
  | 'compatibility'
  | 'floor-plan'
  | 'explore'
  | 'liuyao'
  | 'daily'
  | 'master'
  | 'articles'
  | 'wiki'
  | 'admin'
  | 'about'
  | 'links'
  | 'me'
  | 'invite';

const DEFAULT_PERSON_A: BirthInput = {
  name: '',
  gender: 'female',
  calendar: 'solar',
  date: '1995-08-16',
  hour: 14,
  minute: 30,
  regionId: 'cn',
  city: '上海市',
};

const EMPTY_A: BirthInput = { ...DEFAULT_PERSON_A, date: '', hour: -1, minute: -1 };
const EMPTY_B: BirthInput = { ...EMPTY_A, gender: 'male', city: '北京市' };


const FALLBACK_BIO_PAGE: BioPageConfig = {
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

function parseRouteFromUrl(vanitySlug = 'tokineko'): {
  tab: ActiveTab;
  slug: string | null;
  wikiSlug: string | null;
  inviteToken: string | null;
  urlLang: Lang | null;
} {
  const raw = window.location.pathname.replace(/\/+$/, '') || '/';
  let urlLang: Lang | null = null;
  let p = raw;
  const langMatch = raw.match(/^\/(zh-CN|zh-TW|ja)(\/.*)?$/i);
  if (langMatch) {
    const code = langMatch[1].toLowerCase();
    urlLang = code === 'zh-tw' ? 'zh-TW' : code === 'ja' ? 'ja-JP' : 'zh-CN';
    p = (langMatch[2] || '/').replace(/\/+$/, '') || '/';
  }

  if (p === '/admin') {
    return { tab: 'admin', slug: null, wikiSlug: null, inviteToken: null, urlLang };
  }
  if (p === '/me') {
    return { tab: 'me', slug: null, wikiSlug: null, inviteToken: null, urlLang };
  }
  const invMatch = p.match(/^\/c\/([^/?#]+)/);
  if (invMatch) {
    return { tab: 'invite', slug: null, wikiSlug: null, inviteToken: decodeURIComponent(invMatch[1]), urlLang };
  }
  if (p === '/ziwei') {
    return { tab: 'ziwei', slug: null, wikiSlug: null, inviteToken: null, urlLang };
  }
  if (p === '/palm') {
    return { tab: 'palm', slug: null, wikiSlug: null, inviteToken: null, urlLang };
  }
  if (p === '/compatibility') {
    return { tab: 'compatibility', slug: null, wikiSlug: null, inviteToken: null, urlLang };
  }
  if (p === '/floor-plan') {
    return { tab: 'floor-plan', slug: null, wikiSlug: null, inviteToken: null, urlLang };
  }
  if (p === '/explore') {
    return { tab: 'explore', slug: null, wikiSlug: null, inviteToken: null, urlLang };
  }
  if (p === '/liuyao') {
    return { tab: 'liuyao', slug: null, wikiSlug: null, inviteToken: null, urlLang };
  }
  if (p === '/daily') {
    return { tab: 'daily', slug: null, wikiSlug: null, inviteToken: null, urlLang };
  }
  if (p === '/articles') {
    return { tab: 'articles', slug: null, wikiSlug: null, inviteToken: null, urlLang };
  }
  if (p === '/wiki') {
    return { tab: 'wiki', slug: null, wikiSlug: null, inviteToken: null, urlLang };
  }
  const wikiMatch = p.match(/^\/wiki\/([^/?#]+)/);
  if (wikiMatch) {
    return { tab: 'wiki', slug: null, wikiSlug: decodeURIComponent(wikiMatch[1]), inviteToken: null, urlLang };
  }
  if (p === '/about') {
    return { tab: 'about', slug: null, wikiSlug: null, inviteToken: null, urlLang };
  }
  if (p === '/links' || p === '/tokineko' || p === `/${vanitySlug}`) {
    return { tab: 'links', slug: null, wikiSlug: null, inviteToken: null, urlLang };
  }
  const m = p.match(/^\/article\/([^/?#]+)/);
  if (m) {
    return { tab: 'articles', slug: decodeURIComponent(m[1]), wikiSlug: null, inviteToken: null, urlLang };
  }
  return { tab: 'single', slug: null, wikiSlug: null, inviteToken: null, urlLang };
}

const LANG_STORAGE_KEY = 'tokineko_user_lang';

// Paths that have per-language URLs (/zh-TW/..., /ja/...) rendered server-side for SEO
const LOCALIZABLE_PATHS = ['/', '/ziwei', '/palm', '/compatibility', '/liuyao', '/explore', '/floor-plan', '/daily', '/articles', '/wiki', '/about'];

function isLocalizablePath(path: string): boolean {
  return LOCALIZABLE_PATHS.includes(path) || path.startsWith('/wiki/');
}

function stripLangPrefix(pathname: string): string {
  const raw = pathname.replace(/\/+$/, '') || '/';
  const m = raw.match(/^\/(zh-CN|zh-TW|ja)(\/.*)?$/i);
  if (!m) return raw;
  return (m[2] || '/').replace(/\/+$/, '') || '/';
}

function withLangPrefix(path: string, lang: Lang): string {
  if (!isLocalizablePath(path)) return path;
  const prefix = lang === 'zh-TW' ? '/zh-TW' : lang === 'ja-JP' ? '/ja' : '';
  if (path === '/') return prefix || '/';
  return `${prefix}${path}`;
}

function readSavedLang(): Lang | null {
  try {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'zh-CN' || saved === 'zh-TW' || saved === 'ja-JP') {
      return saved;
    }
  } catch {
    // Ignore storage access errors in restricted iframe/private contexts
  }
  return null;
}

function detectBrowserLang(): Lang | null {
  try {
    const candidates =
      Array.isArray(navigator.languages) && navigator.languages.length > 0
        ? navigator.languages
        : navigator.language
          ? [navigator.language]
          : [];
    for (const raw of candidates) {
      const code = String(raw || '').toLowerCase();
      if (code.startsWith('ja')) return 'ja-JP';
      if (
        code.startsWith('zh-tw') ||
        code.startsWith('zh-hk') ||
        code.startsWith('zh-mo') ||
        code.includes('hant')
      ) {
        return 'zh-TW';
      }
      if (code.startsWith('zh')) return 'zh-CN';
    }
  } catch {
    // Ignore navigator access errors
  }
  return null;
}

function hasRealSocialUrl(raw?: string): string | null {
  const trimmed = (raw || '').trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    // Hide bare platform homepage links (e.g. https://x.com or https://www.threads.net/)
    const cleanPath = parsed.pathname.replace(/\/+$/, '');
    if (!cleanPath && !parsed.search) return null;
    return trimmed;
  } catch {
    return null;
  }
}

function ResultSeen({onSeen}: {onSeen: () => void}) {
  useEffect(onSeen, [onSeen]);
  return null;
}

export default function App() {
  return (
    <RouteErrorBoundary resetKey="chart-engine">
      <Suspense fallback={<RouteLoadingFallback />}>
        <Site />
      </Suspense>
    </RouteErrorBoundary>
  );
}

function Site() {
  const initialRoute = useMemo(() => parseRouteFromUrl(), []);
  const initialSavedLang = useMemo(() => readSavedLang(), []);
  const initialBrowserLang = useMemo(() => detectBrowserLang(), []);

  const [lang, setLang] = useState<Lang>(
    initialRoute.urlLang ?? initialSavedLang ?? initialBrowserLang ?? 'zh-CN'
  );
  if (lang === 'ja-JP') React.use(loadJapanese());
  const manualLangRef = useRef<boolean>(
    initialRoute.urlLang !== null || initialSavedLang !== null
  );
  const [geoPending, setGeoPending] = useState(!manualLangRef.current);
  const [wideHome, setWideHome] = useState(() => window.matchMedia("(min-width: 640px)").matches);
  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 640px)');
    const updateWidth = () => setWideHome(desktop.matches);
    desktop.addEventListener('change', updateWidth);
    return () => {
      desktop.removeEventListener('change', updateWidth);
    };
  }, []);
  const [activeTab, setActiveTab] = useState<ActiveTab>(initialRoute.tab);
  const [articleSlug, setArticleSlug] = useState<string | null>(initialRoute.slug);
  const exploreQuery = useRef('');
  const [wikiSlug, setWikiSlug] = useState<string | null>(initialRoute.wikiSlug);
  const [inviteToken, setInviteToken] = useState<string | null>(initialRoute.inviteToken);
  const [siteSettings, setSiteSettings] = useState<SiteSettings | null>(null);
  const [bioPage, setBioPage] = useState<BioPageConfig>(FALLBACK_BIO_PAGE);

  const member = useMember();
  const [authResult, setAuthResult] = useState<ChartResultDraft>();
  const [notice, setNotice] = useState('');
  const savedText = pick(lang, { tw: '已儲存，可在會員中心查看', cn: '已保存，可在会员中心查看', ja: '保存しました。マイページで確認できます。' });
  useEffect(() => {
    if (member.loading) return;
    const url = new URL(window.location.href);
    const status = url.searchParams.get('auth');
    const error = url.searchParams.get('auth_error');
    if (!status && !error) return;
    url.searchParams.delete('auth');
    url.searchParams.delete('auth_error');
    window.history.replaceState(window.history.state, '', url);
    if (error === 'line_link') setNotice(pick(lang, {
      tw: '綁定未完成。請重新登入並確認此 LINE 帳號尚未綁定其他會員。',
      cn: '绑定未完成。请重新登录并确认此 LINE 账号尚未绑定其他会员。',
      ja: '連携できませんでした。再ログインし、別の会員に連携していない LINE アカウントをご利用ください。'
    }));
    else if (error === 'link') setNotice(pick(lang, {
      tw: '綁定未完成。請使用與會員信箱相同且未綁定的 Google 帳號。', cn: '绑定未完成。请使用与会员邮箱一致且未绑定的 Google 账号。', ja: '同じメールの未連携の Google アカウントを選んでください。'
    }));
    else if (error === 'existing') setNotice(pick(lang, {
      tw: '此信箱已有帳號，請使用原登入方式。', cn: '该邮箱已有账号，请使用原登录方式。', ja: 'このメールは登録済みです。元の方法でログインしてください。'
    }));
    else if (error || !member.user) setNotice(pick(lang, {
      tw: '登入未完成，請重試。', cn: '登录未完成，请重试。', ja: 'ログインできませんでした。再度お試しください。'
    }));
    else if (status === 'linked' && member.user.googleLinked) setNotice(pick(lang, {
      tw:'下次可直接用 Google 登入', cn:'下次可直接用 Google 登录', ja:'次回から Google でログインできます'
    }));
    else if (status === 'line_linked' && member.user.lineLinked) setNotice(pick(lang, {
      tw:'下次可直接用 LINE 登入', cn:'下次可直接用 LINE 登录', ja:'次回から LINE でログインできます'
    }));
    else if (status === 'saved') setNotice(savedText);
    else if (status === 'unsaved') setNotice(pick(lang, {
      tw: '登入成功，但命盤未儲存。請檢查檔案庫容量並重新排盤。', cn: '登录成功，但命盘未保存。请检查档案库容量并重新排盘。', ja: 'ログインしましたが、保存できませんでした。保存件数を確認し、再作成してください。'
    }));
  }, [member.loading, member.user, lang, savedText]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(''), 8000);
    return () => clearTimeout(timer);
  }, [notice]);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('register');
  const [authReason, setAuthReason] = useState<AuthPromptReason>('general');
  const [pendingCompatAfterAuth, setPendingCompatAfterAuth] = useState(false);
  const [compatInviteModalOpen, setCompatInviteModalOpen] = useState(false);
  const [shareOverrideUrl, setShareOverrideUrl] = useState<string | undefined>(undefined);
  const [presetPalmCode, setPresetPalmCode] = useState<string | null>(null);
  const [autoCompatGenerated, setAutoCompatGenerated] = useState(false);
  const [invitedByName, setInvitedByName] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.lang =
      lang === 'ja-JP' ? 'ja' : lang === 'zh-TW' ? 'zh-Hant' : 'zh-Hans';
    if (geoPending && !manualLangRef.current) return;
    // Keep the address bar on the language-specific URL so shared links open in the same language
    const logicalPath = stripLangPrefix(window.location.pathname);
    if (isLocalizablePath(logicalPath)) {
      const target = withLangPrefix(logicalPath, lang);
      if (window.location.pathname !== target) {
        window.history.replaceState(window.history.state, '', `${target}${window.location.search}${window.location.hash}`);
        const canonicalEl = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
        if (canonicalEl) canonicalEl.href = `${window.location.origin}${target}`;
        const ogUrlEl = document.querySelector<HTMLMetaElement>('meta[property="og:url"]');
        if (ogUrlEl) ogUrlEl.content = `${window.location.origin}${target}`;
      }
    }
  }, [lang, geoPending]);

  useEffect(() => {
    if (activeTab === 'links') return; // Handled by LinksBioView with localized bioPage.displayName
    if (activeTab === 'articles' && articleSlug) return; // Handled by ArticlesView per article
    if (activeTab === 'wiki') return; // Handled by WikiHubView per topic/hub
    const titles: Record<Exclude<ActiveTab, 'links' | 'wiki'>, Record<Lang, string>> = {
      single: {
        'zh-CN': '时猫观象 TOKINEKO — 免费真太阳时八字排盘 × 紫微斗数合参',
        'zh-TW': '時猫觀象 TOKINEKO — 免費真太陽時八字排盤 × 紫微斗數合參',
        'ja-JP': '時猫観象 TOKINEKO — 無料真太陽時四柱推命 × 紫微斗数・星霊カード',
      },
      master: {
        'zh-CN': '时猫观象 TOKINEKO — 免费真太阳时八字排盘 × 紫微斗数合参 · 流年详批',
        'zh-TW': '時猫觀象 TOKINEKO — 免費真太陽時八字排盤 × 紫微斗數合參 · 流年詳批',
        'ja-JP': '時猫観象 TOKINEKO — 四柱推命 × 紫微斗数 本格流年鑑定',
      },
      ziwei: {
        'zh-CN': '免费紫微斗数排盘 · 十二宫三方四正与生年四化｜时猫观象',
        'zh-TW': '免費紫微斗數排盤 · 十二宮三方四正與生年四化｜時猫觀象',
        'ja-JP': '無料紫微斗数命盤 · 十二宮三方四正と生年四化｜時猫観象',
      },
      palm: {
        'zh-CN': '宋式宣纸手相初诊报告 · 掌纹五行气色解析｜时猫观象',
        'zh-TW': '宋式宣紙手相初診報告 · 掌紋五行氣色解析｜時猫觀象',
        'ja-JP': '宋式和紙・AI手相診断レポート · 掌紋五行解析｜時猫観象',
      },
      compatibility: {
        'zh-CN': '双人合盘 · 八字合婚与紫微斗数六维关系契合度测算｜时猫观象',
        'zh-TW': '雙人合盤 · 八字合婚與紫微斗數六維關係契合度測算｜時猫觀象',
        'ja-JP': '相性診断 · 四柱推命 × 紫微斗数 二人の相性鑑定｜時猫観象',
      },
      'floor-plan': {
        'zh-CN': '户型风水 · 九宫叠图与户型分析｜时猫观象',
        'zh-TW': '戶型風水 · 九宮疊圖與戶型分析｜時猫觀象',
        'ja-JP': '間取り風水 · 九宮と間取り診断｜時猫観象',
      },
      explore: {
        'zh-CN': '其他工具 · 手相、六爻与命理百科查询｜时猫观象',
        'zh-TW': '其他工具 · 手相、六爻與命理百科查詢｜時猫觀象',
        'ja-JP': 'その他のツール · 手相・六爻と用語検索｜時猫観象',
      },
      liuyao: {
        'zh-CN': '六爻起卦 · 金钱卦与纳甲排盘｜时猫观象',
        'zh-TW': '六爻起卦 · 金錢卦與納甲排盤｜時猫觀象',
        'ja-JP': '六爻占い · 擲銭法と納甲｜時猫観象',
      },
      daily: {
        'zh-CN': '每日观象灵签 · 今日真实干支运势抽签与黄历宜忌｜时猫观象',
        'zh-TW': '每日觀象靈籤 · 今日真實干支運勢抽籤與黃曆宜忌｜時猫觀象',
        'ja-JP': '今日の観象おみくじ · 干支暦の運勢と開運ヒント｜時猫観象',
      },
      articles: {
        'zh-CN': '观象专栏 · 八字神煞、紫微斗数与流年科普百科｜时猫观象',
        'zh-TW': '觀象專欄 · 八字神煞、紫微斗數與流年科普百科｜時猫觀象',
        'ja-JP': '観象コラム · 四柱推命・紫微斗数と開運知識｜時猫観象',
      },
      about: {
        'zh-CN': '关于时猫观象 · 真太阳时八字与紫微斗数排盘说明｜TOKINEKO',
        'zh-TW': '關於時猫觀象 · 真太陽時八字與紫微斗數排盤說明｜TOKINEKO',
        'ja-JP': '時猫観象について · 真太陽時命盤と鑑定方針｜TOKINEKO',
      },
      me: {
        'zh-CN': '会员中心｜时猫观象 TOKINEKO',
        'zh-TW': '會員中心｜時猫觀象 TOKINEKO',
        'ja-JP': 'マイページ｜時猫観象 TOKINEKO',
      },
      invite: {
        'zh-CN': '双人合盘邀请 · 测测我们的命盘契合度｜时猫观象',
        'zh-TW': '雙人合盤邀請 · 測測我們的命盤契合度｜時猫觀象',
        'ja-JP': '相性診断の招待 · 二人のご縁を占う｜時猫観象',
      },
      admin: {
        'zh-CN': '站长控制台｜时猫观象 TOKINEKO',
        'zh-TW': '站長控制台｜時猫觀象 TOKINEKO',
        'ja-JP': '管理コンソール｜時猫観象 TOKINEKO',
      },
    };
    document.title = titles[activeTab][lang];
  }, [activeTab, articleSlug, lang]);

  // Even submitting identical birth data starts a new, collapsed spirit section.
  const [{ input: singleInput, readingId }, setSingleInput] = React.useReducer(
    (previous: { input: BirthInput; readingId: number }, input: BirthInput) =>
      ({ input, readingId: previous.readingId + 1 }),
    { input: DEFAULT_PERSON_A, readingId: 0 }
  );
  const [localSelfInput, setLocalSelfInput] = useState<BirthInput | null>(() => loadLocalSelfInput());
  const [singleDraft, setSingleDraft] = useState<BirthInput>(localSelfInput ?? EMPTY_A);
  const liuyaoPrefill = useRef('');
  const [isSampleChart, setSampleChart] = useState(false);
  const [hasGeneratedChart, setHasGeneratedChart] = useState<boolean>(false);
  const [singleFormOpen, setSingleFormOpen] = useState<boolean>(false);

  const [compatA, setCompatA] = useState<BirthInput>(EMPTY_A);
  const [compatB, setCompatB] = useState<BirthInput>(EMPTY_B);
  const [relationType, setRelationType] = useState<RelationType>('romantic');

  const [conciergeOpen, setConciergeOpen] = useState<boolean>(false);
  const [conciergePrompt, setConciergePrompt] = useState<string | undefined>(undefined);
  const [shareModalOpen, setShareModalOpen] = useState<boolean>(false);
  const [shareSpiritId, setShareSpiritId] = useState<SpiritId | undefined>(undefined);
  const [bookingModalOpen, setBookingModalOpen] = useState<boolean>(false);
  const [bookingService, setBookingService] = useState<BookingServiceType>('master_report');
  const [bookingPresetQuestion, setBookingPresetQuestion] = useState<string | undefined>(undefined);
  const [masterUnlocked, setMasterUnlocked] = useState<boolean>(false);
  const [sampleReportModal, setSampleReportModal] = useState<{
    open: boolean;
    tab: SampleReportTab;
  }>({ open: false, tab: 'master' });
  const [selectedDailyProfileId, setSelectedDailyProfileId] = useState<string | null>(null);
  useEffect(() => setSelectedDailyProfileId(null), [member.user?.id, readingId]);
  const [savingToVault, setSavingToVault] = useState<boolean>(false);
  const [vaultSavedToast, setVaultSavedToast] = useState<boolean>(false);
  const handleSelectLang = (nextLang: Lang) => {
    manualLangRef.current = true;
    setLang(nextLang);
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, nextLang);
    } catch {
      // Ignore storage access errors
    }
  };

  const openSharePoster = (spiritId?: SpiritId, customUrl?: string) => {
    setShareSpiritId(spiritId);
    setShareOverrideUrl(customUrl);
    setShareModalOpen(true);
  };

  const openAuthModal = (
    reason: AuthPromptReason = 'general',
    mode: 'login' | 'register' = 'register',
    vault = false
  ) => {
    const current = (activeTab === 'single' || activeTab === 'ziwei') && hasGeneratedChart && !isSampleChart && !reviewBirth;
    setAuthResult(current && singleChart ? { ...singleResult(singleChart), vault } :
      activeTab === 'compatibility' ? guestCompat.current : undefined);
    setAuthReason(reason);
    setAuthMode(mode);
    setAuthModalOpen(true);
  };

  const openCompatInviteModal = () => {
    if (!member.user) {
      setPendingCompatAfterAuth(true);
      openAuthModal('compat_invite', 'register');
      return;
    }
    setCompatInviteModalOpen(true);
  };

  const handleOpenBooking = (
    serviceType: BookingServiceType = 'master_report',
    initialQuestion?: string
  ) => {
    chartEvent('booking_click');
    setBookingService(serviceType);
    setBookingPresetQuestion(initialQuestion);
    setBookingModalOpen(true);
  };

  const t = I18N[lang];

  // Auto-detect default language from visitor IP on first visit (unless user manually picked a language)
  useEffect(() => {
    if (manualLangRef.current) return;
    const controller = new AbortController();

    const timeout = window.setTimeout(() => {
      controller.abort();
      setGeoPending(false);
    }, 5500);
    fetch('/api/geo-lang', { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (controller.signal.aborted || manualLangRef.current) return;
        if (data?.source !== 'header' && data?.source !== 'ip') return;
        const detected = data.lang;
        if (detected === 'zh-CN' || detected === 'zh-TW' || detected === 'ja-JP') {
          setLang(detected);
        }
      })
      .catch(() => { /* Keep the browser language if the lookup fails. */ })
      .finally(() => {
        window.clearTimeout(timeout);
        if (!controller.signal.aborted) setGeoPending(false);
      });

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, []);

  useEffect(() => {
    fetch('/api/links')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { settings?: SiteSettings; bioPage?: BioPageConfig } | null) => {
        if (data?.settings) setSiteSettings(data.settings);
        if (data?.bioPage) {
          setBioPage(data.bioPage);
          const customRoute = parseRouteFromUrl(data.bioPage.slug);
          if (customRoute.tab === 'links') {
            setActiveTab('links');
          }
        }
      })
      .catch(() => {
        // Fallback to defaults if backend is unavailable
      });
  }, []);

  // The fragment is an opaque local lookup key. Only the opt-in record survives reload.
  const chartKey = useRef('');
  const currentReading = useRef<{ key: string; input: BirthInput } | null>(null);
  const rememberReading = (input: BirthInput, remember: boolean, sample = false) => {
    const key = sample ? 'sample' : Array.from(crypto.getRandomValues(new Uint8Array(16)),
      byte => byte.toString(16).padStart(2, '0')).join('');
    chartKey.current = key;
    currentReading.current = { key, input };
    if (remember) {
      saveLocalSelfInput(input, key);
      const stored = loadLocalSelfInput(key);
      if (stored) setLocalSelfInput(stored);
      else setNotice(pick(lang, { cn: '无法在此浏览器保存命盘', tw: '無法在此瀏覽器儲存命盤', ja: 'このブラウザには保存できません' }));
    }
    history.pushState({}, '', location.pathname + location.search + '#chart=' + key);
  };
  const closeReading = () => {
    chartKey.current = '';
    if (location.hash.startsWith('#chart=')) history.pushState({}, '', location.pathname);
    setHasGeneratedChart(false);
  };
  useEffect(() => {
    const restore = (tab: ActiveTab) => {
      if (tab !== 'single' && tab !== 'ziwei') return;
      const key = location.hash.match(/^#chart=(sample|[a-f0-9]{32})$/)?.[1];
      if (!key && !chartKey.current) return;
      const input = !key ? null : key === 'sample' ? DEFAULT_PERSON_A
        : currentReading.current?.key === key ? currentReading.current.input : loadLocalSelfInput(key);
      chartKey.current = input && key ? key : '';
      setHasGeneratedChart(Boolean(input));
      setSingleFormOpen(false);
      setSampleChart(key === 'sample');
      if (input) {
        setSingleInput(input);
        if (key !== 'sample') {
          setSingleDraft(input);
          setCompatA(input);
        }
      } else if (key) {
        setNotice(pick(lang, {
          cn: '此浏览器没有对应记录，请在原设备打开或重新排盘。',
          tw: '此瀏覽器沒有對應紀錄，請在原裝置開啟或重新排盤。',
          ja: 'このブラウザに記録がありません。元の端末で開くか、再入力してください。',
        }));
      }
    };
    restore(parseRouteFromUrl(bioPage.slug).tab);
    const onPopState = () => {
      const next = parseRouteFromUrl(bioPage.slug);
      restore(next.tab);
      setActiveTab(next.tab);
      setArticleSlug(next.slug);
      setWikiSlug(next.wikiSlug);
      setInviteToken(next.inviteToken);
      if (next.urlLang) {
        manualLangRef.current = true;
        setLang(next.urlLang);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [bioPage.slug]);

  const syncUrlPath = (rawNextPath: string) => {
    const nextPath = withLangPrefix(rawNextPath, lang);
    const fragment = chartKey.current && ['/', '/ziwei'].includes(rawNextPath) ? '#chart=' + chartKey.current : '';
    if (window.location.pathname !== nextPath || (location.hash.startsWith('#chart=') && location.hash !== fragment)) {
      window.history.pushState({}, '', nextPath + fragment);
    }
    const canonicalEl = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (canonicalEl) {
      canonicalEl.href = `${window.location.origin}${nextPath}`;
    }
    const ogUrlEl = document.querySelector<HTMLMetaElement>('meta[property="og:url"]');
    if (ogUrlEl) {
      ogUrlEl.content = `${window.location.origin}${nextPath}`;
    }
  };

  const navigateTab = (tab: ActiveTab, opts?: { resetChart?: boolean }) => {
    if (tab === 'master') {
      // Master detailed report is only revealed as a paywall beside the user's generated chart
      setActiveTab('single');
      setArticleSlug(null);
      setWikiSlug(null);
      syncUrlPath('/');
      setTimeout(() => {
        const targetId = hasGeneratedChart ? 'master-unlock-panel' : 'birth-intake-section';
        document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
      return;
    }
    if (tab === 'single' && opts?.resetChart) {
      closeReading();
      setSingleFormOpen(false);
    }
    setActiveTab(tab);
    if (tab !== 'wiki') {
      setWikiSlug(null);
    }
    if (tab === 'admin') {
      setArticleSlug(null);
      syncUrlPath('/admin');
    } else if (tab === 'me') {
      setArticleSlug(null);
      syncUrlPath('/me');
    } else if (tab === 'ziwei') {
      setArticleSlug(null);
      syncUrlPath('/ziwei');
    } else if (tab === 'palm') {
      setArticleSlug(null);
      syncUrlPath('/palm');
    } else if (tab === 'compatibility') {
      setArticleSlug(null);
      syncUrlPath('/compatibility');
    } else if (tab === 'floor-plan') {
      setArticleSlug(null);
      syncUrlPath('/floor-plan');
    } else if (tab === 'explore') {
      setArticleSlug(null);
      syncUrlPath('/explore');
    } else if (tab === 'liuyao') {
      setArticleSlug(null);
      syncUrlPath('/liuyao');
    } else if (tab === 'daily') {
      setArticleSlug(null);
      syncUrlPath('/daily');
    } else if (tab === 'articles') {
      setArticleSlug(null);
      syncUrlPath('/articles');
    } else if (tab === 'wiki') {
      setArticleSlug(null);
      setWikiSlug(null);
      syncUrlPath('/wiki');
    } else if (tab === 'about') {
      setArticleSlug(null);
      syncUrlPath('/about');
    } else if (tab === 'links') {
      setArticleSlug(null);
      syncUrlPath(`/${bioPage.slug || 'tokineko'}`);
    } else {
      setArticleSlug(null);
      syncUrlPath('/');
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleArticleSlugChange = (slug: string | null) => {
    setArticleSlug(slug);
    syncUrlPath(slug ? `/article/${encodeURIComponent(slug)}` : '/articles');
  };

  const handleWikiSlugChange = (slug: string | null) => {
    setWikiSlug(slug);
    syncUrlPath(slug ? `/wiki/${encodeURIComponent(slug)}` : '/wiki');
  };

  const handlePreviewArticle = (slug: string) => {
    setActiveTab('articles');
    setArticleSlug(slug);
    setWikiSlug(null);
    syncUrlPath(`/article/${encodeURIComponent(slug)}`);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  // The Ziwei form already imports the engine. Resolve its promise before the first click.
  useEffect(() => {
    if (activeTab === 'ziwei') warmEngine();
  }, [activeTab]);

  const charts = useMemo(() => chartSession(lang), [lang]);
  const needsCompat = (activeTab === 'compatibility' || (bookingModalOpen && bookingService === 'compat_deep'))
    && Boolean(compatA.date && compatB.date);
  const engine = hasGeneratedChart || needsCompat ? (loadedEngine() ?? React.use(loadEngine())) : null;
  const singleChart = hasGeneratedChart && engine ? charts.single(engine, singleInput) : null;
  useEffect(() => {
    setMasterUnlocked(false);
  }, [singleInput]);
  const reviewBirth = Boolean(singleChart && engine?.needsBirthReview(singleChart));
  const fullChart = singleChart && !reviewBirth && !singleChart.input.unknownTime;
  const dayPillar = singleChart ? singleChart.bazi.pillars[2].gan + singleChart.bazi.pillars[2].zhi : '';
  const inviteFromChart = !isSampleChart && fullChart ? openCompatInviteModal : undefined;
  const compatResult = needsCompat && engine ? charts.compatibility(engine, compatA, compatB, relationType) : null;

  const handleOpenConcierge = (prompt?: string) => {
    if (prompt) setConciergePrompt(prompt);
    setConciergeOpen(true);
  };

  const guestCompat = useRef<ChartResultDraft | undefined>(undefined);
  const compatRequest = useRef(0);
  const singleResult = (ch: FullChartResult): ChartResultDraft => {
    const targetInput = ch.input;

    const ownerLabel =
      targetInput.name?.trim() ||
      (lang === 'ja-JP' ? 'ご本人' : '命主');
    return {
      kind: 'single',
      title: !targetInput.unknownTime
        ? `${ownerLabel} · ${ch.bazi.dayMaster} · ${pick(lang, {cn:"四柱命盘",tw:"四柱命盤",ja:"四柱命式"})}`
        : `${ownerLabel} · ${ch.bazi.dayMaster} · 三柱`,
      subtitle: `${ch.solarDateText} · ${placeLabel(ch.trueSolar.cityLabel, lang)}`,
      inputA: targetInput,
    };
  };
  const saveHistory = async (result: ChartResultDraft) => {
    if (!await member.saveChartHistory(result)) setNotice(pick(lang, {
      tw: '未能儲存紀錄，請確認登入狀態與出生資料。',
      cn: '未能保存记录，请确认登录状态与出生资料。',
      ja: '保存できませんでした。ログイン状態と出生情報をご確認ください。'
    }));
  };
  const persistSingleChartToHistory = async (targetInput: BirthInput) => {
    if (!member.user) return void member.reportChartDone();
    try {
      void saveHistory(singleResult(charts.single(await loadEngine(), targetInput)));
    } catch {
      void member.reportChartDone();
    }
  };

  const persistCompatChartToHistory = async (a: BirthInput, b: BirthInput, rel: RelationType) => {
    guestCompat.current = undefined;
    const request = ++compatRequest.current;
    try {
      const res = charts.compatibility(await loadEngine(), a, b, rel);
      if (!member.user && request !== compatRequest.current) return;
      const labelA = a.name?.trim() || (lang === 'ja-JP' ? 'ご本人(A)' : '甲方');
      const labelB = b.name?.trim() || (lang === 'ja-JP' ? 'お相手(B)' : '乙方');
      const result: ChartResultDraft = {
        kind: 'compat',
        title: `${labelA} × ${labelB}`,
        subtitle: `${t.form.relations[rel]} · ${res.chartA.bazi.dayMaster}×${res.chartB.bazi.dayMaster}`,
        relationType: rel,
        score: res.score ?? undefined,
        inputA: a,
        inputB: b,
      };
      if (member.user) void saveHistory(result);
      else {
        guestCompat.current = result;
        void member.reportChartDone();
      }
    } catch {
      void member.reportChartDone();
    }
  };
  useEffect(() => {
    if (member.user || activeTab !== 'compatibility') {
      compatRequest.current++;
      guestCompat.current = undefined;
    }
  }, [member.user, activeTab]);

  const handleRestoreSavedChart = (item: SavedChartItem) => {
    if (item.kind === 'compat' && item.inputB) {
      setCompatA(item.inputA);
      setCompatB(item.inputB);
      setRelationType(item.relationType || 'friendship');
      setAutoCompatGenerated(true);
      navigateTab('compatibility');
      return;
    }
    setSampleChart(false);
    chartKey.current = '';
    setSingleInput(item.inputA);
    setSingleDraft(item.inputA);
    setCompatA(item.inputA);
    setHasGeneratedChart(true);
    setSingleFormOpen(false);
    navigateTab('single');
  };

  const savedProfiles = member.user?.savedProfiles || [];
  // Share one selection across home, daily and member center. Re-evaluate expiring results.
  const [historyTick, tickHistory] = useState(0);
  useEffect(() => {
    const now = Date.now();
    const expiry = Math.min(...(member.user?.recentCharts ?? [])
      .map(item => Date.parse(item.expiresAt)).filter(time => time > now));
    if (!Number.isFinite(expiry)) return;
    const timer = window.setTimeout(() => tickHistory(value => value + 1), Math.min(2147483647, expiry - now + 50));
    return () => window.clearTimeout(timer);
  }, [member.user?.recentCharts, historyTick]);
  const currentBirth = hasGeneratedChart && !isSampleChart && !reviewBirth ? singleInput : undefined;
  const source = member.user ? memberReturnSource(member.user, selectedDailyProfileId, Date.now(), currentBirth) : null;
  const primaryDailyProfile = source?.profile;
  const primaryDailyInput = source?.input ?? currentBirth ?? localSelfInput;
  const primaryDailyLabel = source?.label || primaryDailyInput?.name?.trim() || undefined;
  const dailyMemberKey = member.user && primaryDailyProfile ? visitKey(member.user.id, primaryDailyProfile.id) : undefined;

  const handleOpenSampleReport = (tab: SampleReportTab) => {
    setSampleReportModal({ open: true, tab });
  };

  const handleSaveCurrentChartToVault = async () => {
    if (isSampleChart) return;
    if (!member.user) {
      openAuthModal('general', 'register', true);
      return;
    }
    if (savingToVault) return;
    setSavingToVault(true);
    try {
      const fallbackLabel =
        singleInput.name?.trim() ||
        (savedProfiles.length === 0
          ? lang === 'ja-JP'
            ? '自分（本命）'
            : lang === 'zh-CN'
              ? '本人主档'
              : '本人主檔'
          : `${singleInput.date}`);
      await member.saveProfile({
        label: fallbackLabel,
        relationTag: savedProfiles.length === 0 ? 'self' : 'other',
        isSelf: savedProfiles.length === 0,
        input: singleInput,
      });
      setVaultSavedToast(true);
      if (savedProfiles.length === 0) setNotice(pick(lang, {
        cn: '已存入档案库。到会员中心即可记录今日小事，也可以开启节气月提醒。',
        tw: '已存入檔案庫。到會員中心即可記錄今日小事，也可以開啟節氣月提醒。',
        ja: '命盤を保存しました。マイページで今日の記録や節入りの通知を設定できます。',
      }));
      setTimeout(() => setVaultSavedToast(false), 2600);
    } catch (error) {
      setNotice(authErrorMessage(error instanceof Error ? error.message : 'UNKNOWN', lang));
    } finally {
      setSavingToVault(false);
    }
  };

  const handleRunSingleProfile = (profile: SavedProfileItem) => {
    const nextInput: BirthInput = {
      ...profile.input,
      name: profile.input.name?.trim() || profile.label,
    };
    setSampleChart(false);
    chartKey.current = '';
    setSingleInput(nextInput);
    setSingleDraft(nextInput);
    setCompatA(nextInput);
    setHasGeneratedChart(true);
    setSingleFormOpen(false);
    persistSingleChartToHistory(nextInput);
    navigateTab('single');
  };

  const handleRunCompatPair = (
    a: SavedProfileItem,
    b: SavedProfileItem,
    rel: RelationType
  ) => {
    const inputA: BirthInput = { ...a.input, name: a.input.name?.trim() || a.label };
    const inputB: BirthInput = { ...b.input, name: b.input.name?.trim() || b.label };
    setCompatA(inputA);
    setCompatB(inputB);
    setRelationType(rel);
    setAutoCompatGenerated(true);
    persistCompatChartToHistory(inputA, inputB, rel);
    navigateTab('compatibility');
  };

  const handleOpenDailyFullChart = (input: BirthInput) => {
    setSampleChart(false);
    chartKey.current = '';
    setSingleInput(input);
    setSingleDraft(input);
    setCompatA(input);
    setHasGeneratedChart(true);
    setSingleFormOpen(false);
    navigateTab('single');
  };

  const chartWait = useRef<ChartWaitHandle>(null);
  const started = useRef(false);
  const submitted = useRef<BirthInput | null>(null);
  const startChart = () => {
    if (!started.current) {
      warmEngine();
      void import('./components/BaziChartSection').catch(() => {});
      chartEvent('chart_form_start');
    }
    started.current = true;
  };
  const handleSingleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!singleDraft.unknownTime && (singleDraft.hour < 0 || singleDraft.minute < 0)) return;
    if (!isBirthDate(singleDraft.date, singleDraft.calendar, singleDraft.isLeapMonth)) return;
    const remember = new FormData(e.currentTarget as HTMLFormElement).has('rememberBirth');
    chartWait.current?.run(activeTab === 'ziwei' && !singleDraft.unknownTime ? 'ziwei' : 'single', () => {
      if (activeTab === 'ziwei' && singleDraft.unknownTime) navigateTab('single');
      if (activeTab === 'single') {
        startChart();
        submitted.current = singleDraft;
      }
      setSampleChart(false);
      setSingleInput(singleDraft);
      setCompatA(singleDraft);
      rememberReading(singleDraft, remember);
      setShareOverrideUrl(undefined);
      setHasGeneratedChart(true);
      setSingleFormOpen(false);
      persistSingleChartToHistory(singleDraft);
      window.scrollTo({ top: 0, behavior: 'instant' });
    });
  };

  const handleOpenSampleChart = () => {
    chartWait.current?.run(activeTab === 'ziwei' ? 'ziwei' : 'single', () => {
      rememberReading(DEFAULT_PERSON_A, false, true);
      setSampleChart(true);
      setSingleInput(DEFAULT_PERSON_A);
      setHasGeneratedChart(true);
      setSingleFormOpen(false);
      window.scrollTo({ top: 0, behavior: 'instant' });
    });
  };

  // Dedicated Standalone WordPress-Style Admin Backend Mode (/admin)
  if (activeTab === 'admin') {
    return (
      <RouteErrorBoundary resetKey={activeTab}>
        <Suspense fallback={<RouteLoadingFallback />}>
          <AdminPanelView
            onSettingsUpdated={(next) => setSiteSettings(next)}
            onBioPageUpdated={(next) => setBioPage(next)}
            onPreviewArticle={handlePreviewArticle}
            onOpenBioLinks={() => navigateTab('links')}
            onExitToSite={() => navigateTab('single')}
          />
        </Suspense>
      </RouteErrorBoundary>
    );
  }

  // Dedicated Standalone Linktree / Linksgood Bio Page Mode (/tokineko)
  if (activeTab === 'links') {
    return (
      <RouteErrorBoundary resetKey={activeTab}>
        <Suspense fallback={<RouteLoadingFallback />}>
          <LinksBioView
            lang={lang}
            onChangeLang={handleSelectLang}
            t={t}
            bioPage={bioPage}
            settings={siteSettings}
            onEnterMainSite={(targetTab) => navigateTab(targetTab)}
          />
        </Suspense>
      </RouteErrorBoundary>
    );
  }

  // Keep the first four tools in the mobile bar and the rest in More.
  const navItems: {
    id: ActiveTab;
    label: string;
    mobileLabel: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      id: 'single',
      label: lang === 'ja-JP' ? '八字排盤' : lang === 'zh-CN' ? '八字排盘' : '八字排盤',
      mobileLabel: '八字',
      icon: Compass,
    },
    {
      id: 'ziwei',
      label: lang === 'ja-JP' ? '紫微命盤' : lang === 'zh-CN' ? '紫微命盘' : '紫微命盤',
      mobileLabel: '紫微',
      icon: LayoutGrid,
    },
    {
      id: 'compatibility',
      label: t.nav.compatibility,
      mobileLabel: lang === 'ja-JP' ? '相性' : lang === 'zh-CN' ? '合盘' : '合盤',
      icon: HeartHandshake,
    },
    {
      id: 'explore',
      label: lang === 'ja-JP' ? 'その他のツール' : '其他工具',
      mobileLabel: lang === 'ja-JP' ? 'ツール' : '其他工具',
      icon: Boxes,
    },
    {
      id: 'articles',
      label: t.nav.articles,
      mobileLabel: lang === 'ja-JP' ? 'コラム' : lang === 'zh-CN' ? '专栏' : '專欄',
      icon: FileText,
    },
    {
      id: 'wiki',
      label: '命理百科',
      mobileLabel: '百科',
      icon: BookOpen,
    },
  ];

  function followTab(event: React.MouseEvent<HTMLAnchorElement>, id: ActiveTab) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigateTab(id);
  }

  const customBrand = siteSettings?.brandName?.trim();
  const brandLabel = customBrand && !/^[时時]猫[观觀]象$/.test(customBrand) && lang !== 'ja-JP' ? customBrand : t.brandName;
  const customSub = siteSettings?.brandSub?.trim();
  const brandSubLabel = customSub && customSub !== '八字 × 紫微斗數合參' && lang !== 'ja-JP' ? customSub : t.brandSub;

  return (
    <div className="ziwei-theme relative min-h-screen ziwei-cosmic-canvas text-[#FAF7F2] flex flex-col overflow-x-clip">
      {/* Permanent Full-Viewport Shimmering Purple Cosmic Starfield + Eastern Ziwei Astrolabe */}
      <ChartWait ref={chartWait} lang={lang}/>
      <CelestialBioBackdrop />

      {/* Keep navigation at the top on medium screens, wrapping below account controls. */}
      <header className="sticky top-0 z-30 bg-[#100924]/95 backdrop-blur-md border-b border-[#A78BFA]/22 no-print">
        <div className="max-w-6xl mx-auto px-2 min-[390px]:px-4 sm:px-6 flex sm:flex-wrap min-[1100px]:flex-nowrap items-center justify-between gap-x-1 sm:gap-x-4">
          {/* Zone 1: Single-line Brand Wordmark + Circular Mystical Cat Medallion */}
          <button
            type="button"
            onClick={() => navigateTab('single')}
            aria-label={brandLabel}
            className="inline-flex h-14 min-w-0 items-center gap-1.5 sm:gap-2.5 text-[#FAF7F2] whitespace-nowrap cursor-pointer"
          >
            <CatSealSquare className="w-8 h-8 shrink-0" />
            <span className="hidden min-[355px]:inline truncate font-serif text-base sm:text-lg font-bold tracking-[0.06em] sm:tracking-[0.12em]">
              {brandLabel}
            </span>
          </button>

          {/* Zone 2: Clean Single-Line Text Nav Links (Desktop) */}
          <nav className="hidden sm:flex order-last basis-full justify-between border-t border-white/10 min-[1100px]:order-none min-[1100px]:basis-auto min-[1100px]:border-0 min-[1100px]:gap-2 xl:gap-3 items-center text-sm">
            {navItems.map((item) => {
              const isActive = activeTab === item.id || (item.id === 'explore' && ['palm','floor-plan','liuyao','daily'].includes(activeTab));
              return (
                <a
                  key={item.id}
                  href={withLangPrefix(item.id === 'single' ? '/' : '/' + item.id, lang)}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={(event) => followTab(event, item.id)}
                  className={`relative inline-flex items-center h-11 min-[1100px]:h-14 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'text-[#EAD4AC] font-semibold'
                      : 'text-[#D8D0F0] hover:text-[#FAF7F2]'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#DDC296]" />
                  )}
                </a>
              );
            })}
          </nav>

          {/* Zone 3: Language Switcher (简 / 繁 / 日) + Member Login / Register */}
          <div className="flex items-center gap-1 sm:gap-2 text-xs shrink-0">
            <div className="flex items-center sm:gap-1">
              {(
                [
                  { code: 'zh-CN', label: '简' },
                  { code: 'zh-TW', label: '繁' },
                  { code: 'ja-JP', label: '日' },
                ] as const
              ).map((opt, idx) => (
                <React.Fragment key={opt.code}>
                  {idx > 0 && <span className="hidden sm:inline text-[#A78BFA]/40 select-none">/</span>}
                  <button
                    type="button"
                    onClick={() => handleSelectLang(opt.code)}
                    aria-pressed={lang === opt.code}
                    className={`min-w-9 min-h-9 px-1.5 rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                      lang === opt.code
                        ? 'text-[#EAD4AC] font-semibold'
                        : 'text-[#B8ACD8] hover:text-[#FAF7F2]'
                    }`}
                  >
                    {opt.label}
                  </button>
                </React.Fragment>
              ))}
            </div>

            <span className="hidden sm:inline text-[#A78BFA]/30 select-none">|</span>

            {member.user ? (
              <button
                type="button"
                onClick={() => navigateTab('me')}
                className={`relative min-h-9 px-3 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  activeTab === 'me'
                    ? 'bg-[#DDC296] text-[#140828] border-[#DDC296] font-semibold'
                    : 'bg-[#1D0E3D]/70 text-[#FAF7F2] border-[#A78BFA]/35 hover:border-[#EAD4AC]/70'
                }`}
              >
                <User className={`w-3.5 h-3.5 ${activeTab === 'me' ? 'text-[#140828]' : 'text-[#EAD4AC]'}`} />
                <span className="max-w-[84px] truncate">{member.user.displayName}</span>
                {(member.user.referral.rewards.length > 0 || member.user.rebates.pendingCount > 0) && (
                  <span className="w-2 h-2 rounded-full bg-[#D9483B]" title="Member rewards available" />
                )}
              </button>
            ) : (
              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => openAuthModal('general', 'login')}
                  className="min-h-9 px-2.5 rounded-lg border border-[#A78BFA]/35 bg-[#1D0E3D]/60 hover:bg-[#2B165C] hover:border-[#A78BFA]/60 text-[#FAF7F2] text-xs font-medium inline-flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <span>{lang === 'ja-JP' ? 'ログイン' : lang === 'zh-TW' ? '登入' : '登录'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => openAuthModal('general', 'register')}
                  className="min-h-9 px-2.5 sm:px-3 rounded-lg bg-[#DDC296] hover:bg-[#EDDBBB] text-[#140828] text-xs font-semibold inline-flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer shadow-[0_6px_18px_-6px_rgba(221,194,150,0.24)]"
                >
                  <User className="w-3.5 h-3.5 hidden sm:inline" />
                  <span>{lang === 'ja-JP' ? '会員登録' : lang === 'zh-TW' ? '免費註冊' : '免费注册'}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Optional Private-Order Announcement Bar (controlled from /admin) */}
      {siteSettings?.announcementText?.trim() && (
        <div className="relative z-10 bg-[#1B0D3A]/85 backdrop-blur-sm border-b border-[#E5C17B]/25 px-4 py-2 text-center text-xs text-[#F5C96B] no-print">
          {siteSettings.announcementText.trim()}
        </div>
      )}

      {/* Main Content Container */}
      <main className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-5 pb-24 sm:pb-14 overflow-x-clip">
        {member.providers.preview && ['single','compatibility','palm','me'].includes(activeTab) && !(activeTab === 'palm' && !member.providers.palmReady) && (
          <aside className="mb-4 rounded-xl bg-[#21133E] px-4 py-2 text-xs leading-relaxed text-[#EAD4AC] no-print">
            {lang === 'ja-JP' ? '非公開テスト · 招待は閲覧権限のある方のみ · テストコード '
              : lang === 'zh-CN' ? '私密预览 · 邀请仅限有访问权限的用户 · 测试码 ' : '私密預覽 · 邀請僅限有存取權限的用戶 · 測試碼 '}
            <code>V2-PREVIEW</code>
          </aside>
        )}
        {activeTab === 'single' && !hasGeneratedChart && (
          <div className="space-y-3 sm:space-y-12">
            {/* Layer 1: Open Purple-Starfield Hero + Translucent Twelve-Branch Astrolabe */}
            {wideHome && <Suspense fallback={<RouteLoadingFallback />}>
            <HomeHeroPhilosophy
              lang={lang}
              brandName={brandLabel}
              settings={siteSettings}
              onStartReading={() => {
                document.getElementById('birth-intake-section')?.scrollIntoView({ behavior: 'smooth' });
              }}
            />

            </Suspense>}
            {/* Returning-User Personal Daily Transit Strip (only renders when user has a saved/local chart) */}
            {primaryDailyInput && (
              <Suspense fallback={null}>
                <PersonalDailyCard
                  lang={lang}
                  variant="compact"
                  onDaily={() => navigateTab('daily')}
                  storageKey={dailyMemberKey}
                  primaryInput={primaryDailyInput}
                  primaryLabel={primaryDailyLabel}
                  profiles={savedProfiles}
                  selectedProfileId={primaryDailyProfile?.id || null}
                  onSelectProfile={(p) => setSelectedDailyProfileId(p.id)}
                  onOpenFullChart={handleOpenDailyFullChart}
                />
              </Suspense>
            )}

            {/* Layer 2 (30% Focal Zone): 01 · 靜心起盤 — 月華暖玉實色撞色卷軸 */}
            <section id="birth-intake-section" className="space-y-3 sm:space-y-5 pt-1 scroll-mt-20 sm:scroll-mt-28 min-[1100px]:scroll-mt-20">
              <div className="sm:hidden">
                <h1 className="font-serif text-xl text-[#FAF7F2]">{pick(lang,{cn:'八字排盘 · 紫微斗数',tw:'八字排盤 · 紫微斗數',ja:'四柱推命と紫微斗数'})}</h1>
                <p className="mt-1 text-sm text-[#D6CBEF]">{pick(lang,{cn:'填写一次生辰，即可查看两张命盘。',tw:'填寫一次生辰，即可查看兩張命盤。',ja:'一度の入力で、二つの命盤が見られます。'})}</p>
              </div>
              <div className="hidden sm:flex md:flex-row md:items-end justify-between gap-4 border-b border-[#A78BFA]/22 pb-5">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-3 text-xs font-medium text-[#E5C17B]">
                    <span className="font-mono tracking-widest text-[#F5C96B] font-semibold">01</span>
                    <span className="w-8 h-px bg-[#E5C17B]/45" aria-hidden="true" />
                    <span>{t.singleHero.enSub.replace(/^0[12]\s*·\s*/, '')}</span>
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-serif font-semibold tracking-wide text-[#FAF7F2]">
                    {t.singleHero.title}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#CFC5EC] max-w-2xl leading-relaxed">
                    {t.singleHero.subtitle}
                  </p>
                </div>
              </div>

              <form
                onInputCapture={startChart}
                onSubmit={handleSingleSubmit}
                className="jade-scroll-card rounded-2xl p-3 sm:p-7 space-y-3 sm:space-y-6"
              >
                {savedProfiles.length > 0 && (
                  <div className="rounded-xl bg-[#F4EEE1] border border-[#E2D6BF] px-3.5 py-2.5 flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#5C4B32] mr-1">
                      <Users className="w-3.5 h-3.5 text-[#8E6520]" />
                      {lang === 'ja-JP'
                        ? '保存済み命盤から1タップ入力:'
                        : lang === 'zh-CN'
                          ? '从档案库一键带入:'
                          : '從檔案庫一鍵帶入：'}
                    </span>
                    {savedProfiles.slice(0, 8).map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setSingleDraft({ ...p.input, name: p.input.name?.trim() || p.label });
                        }}
                        className="px-2.5 py-1 rounded-lg bg-[#FCFBF8] border border-[#D8CBB3] hover:border-[#B25749] hover:text-[#B25749] text-[11px] font-medium text-[#2A1F3D] transition-colors cursor-pointer"
                      >
                        {p.isSelf ? '★ ' : ''}
                        {p.label}
                      </button>
                    ))}
                  </div>
                )}

                <BirthInputFields
                  value={singleDraft}
                  onChange={setSingleDraft}
                  lang={lang}
                  t={t}
                  idPrefix="home-intake"
                />
                <RememberBirth lang={lang} />

                <div className="pt-4 border-t border-[#DFD4BE] space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={handleOpenSampleChart}
                        className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl border border-[#C7B38B] bg-[#FBF6EB] hover:bg-[#F5EBD6] text-xs font-semibold text-[#3B1973] transition-colors cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-[#B87D20]" />
                        <span>{t.singleHero.samplePreview} →</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenSampleReport('master')}
                        className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl border border-[#DFD4BE] bg-white/75 hover:border-[#B25749] hover:text-[#B25749] text-xs font-medium text-[#55476E] transition-colors cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5 text-[#B25749]" />
                        <span>
                          {lang === 'ja-JP'
                            ? '本格鑑定サンプルを見る'
                            : lang === 'zh-CN'
                              ? '试阅完整大师样本报告'
                              : '試閱完整大師樣本報告'}
                        </span>
                      </button>
                    </div>

                    <button
                      type="submit"
                      className="btn-imperial-gold max-sm:order-first w-full sm:w-auto h-12 px-8 rounded-xl bg-gradient-to-b from-[#F5C767] to-[#E5A737] hover:from-[#F8D17B] hover:to-[#EDA323] text-[#140828] text-sm font-bold active:scale-[0.99] inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                    >
                      <span>{t.form.submitSingle}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Subtle Local-Only Privacy Trust Cue */}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#635682]">
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#2D7A58] shrink-0" />
                      <span>
                        {lang === 'ja-JP'
                          ? '性別・生年月日・出生地は必須（お名前は任意）· ブラウザで計算し、ログイン中は履歴を最長7日間保存します'
                          : lang === 'zh-TW'
                            ? '性別、出生日期與城市必填（姓名選填）· 本機計算，登入後紀錄最多保留 7 天'
                            : '性别、出生日期与城市必填（姓名选填）· 本地计算，登录后记录最多保留 7 天'}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => window.open(policyUrl(lang,'privacy'), '_blank', 'noopener,noreferrer')}
                      className="underline underline-offset-2 text-[#4A3E66] hover:text-[#1A0F33] transition-colors cursor-pointer"
                    >
                      {lang === 'ja-JP' ? 'プライバシー・免責' : lang === 'zh-TW' ? '隱私政策與刪除說明' : '隐私政策与删除说明'}
                    </button>
                  </div>
                </div>
              </form>

              <HomePanel desktop={wideHome} title={pick(lang,{cn:'星灵图鉴',tw:'星靈圖鑑',ja:'星霊図鑑'})}>
                <HomeSpiritGallery
                  lang={lang}
                  onStartReading={() => {
                    document.getElementById('birth-intake-section')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                />
              </HomePanel>
            </section>

            {/* 02 · 觀象三境（原創文藝哲理長卷） */}
            <HomePanel desktop={wideHome} title={pick(lang,{cn:'关于时猫观象',tw:'關於時猫觀象',ja:'時猫観象について'})}>
              <HomePhilosophyRows lang={lang} />
            </HomePanel>

            {/* 03 · 問途隨緣（價格說明與 LINE / 微信掃碼滑塊） */}
            <HomePanel desktop={wideHome} title={pick(lang,{cn:'报告价格与预约咨询',tw:'報告價格與預約諮詢',ja:'鑑定料金と相談予約'})}>
              <HomePricingAndQrSection
                lang={lang}
                t={t}
                settings={siteSettings}
                onNavigate={(tab) => {
                  if (tab === 'single') {
                    document.getElementById('birth-intake-section')?.scrollIntoView({ behavior: 'smooth' });
                  } else {
                    navigateTab(tab);
                  }
                }}
                onOpenConcierge={handleOpenConcierge}
                onOpenBooking={handleOpenBooking}
                onOpenSampleReport={handleOpenSampleReport}
              />

            </HomePanel>
            {/* 04 · 觀象解惑（對應 FAQPage 結構化資料，提升 Google 搜尋摘要收錄） */}
            <HomePanel desktop={wideHome} title={pick(lang,{cn:'常见问题',tw:'常見問題',ja:'よくある質問'})}>
              <HomeFaqSection lang={lang} />
            </HomePanel>
          </div>
        )}

        {isSampleChart && hasGeneratedChart && (activeTab === 'single' || activeTab === 'ziwei') && (
          <div className="flex flex-wrap items-center gap-3 text-sm text-[#EAD4AC]">
            {pick(lang, { cn: '示例命盘', tw: '範例命盤', ja: 'サンプル命盤' })}
            <button type="button" className="underline underline-offset-4" onClick={() => closeReading()}>
              {pick(lang, { cn: '填写我的出生资料', tw: '填寫我的出生資料', ja: '自分の出生情報を入力' })}
            </button>
          </div>
        )}
        {activeTab === 'single' && singleChart && (
          <div className="space-y-6 pt-1">
            {/* Post-Submit Chart Reading Header */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#A78BFA]/22 pb-5">
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    closeReading();
                    setSingleFormOpen(false);
                    window.scrollTo({ top: 0, behavior: 'instant' });
                  }}
                  className="inline-flex items-center gap-1.5 text-xs text-[#DDD4F6] hover:text-[#F5C96B] transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>{t.singleHero.backHome}</span>
                </button>
                <h1 className="text-2xl sm:text-3xl font-serif font-semibold tracking-wide text-[#FAF7F2]">
                  {t.singleHero.resultTitle}
                </h1>
                <p className="text-xs sm:text-sm text-[#CFC5EC]">
                  {t.singleHero.resultSubtitle}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between md:justify-end gap-2.5">
                <div className="text-xs text-[#B8ACD8] font-mono tabular-nums">
                  {singleChart.input.name || '命主'} · {reviewBirth ? singleChart.input.city : placeLabel(singleChart.trueSolar.cityLabel, lang)} ·{' '}
                  {reviewBirth ? singleChart.input.date : singleChart.solarDateText}
                </div>
                {fullChart && !isSampleChart && <button
                  type="button"
                  onClick={() => openSharePoster()}
                  className="btn-imperial-gold inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>
                    {lang === 'ja-JP'
                      ? 'シェア画像を生成'
                      : lang === 'zh-TW'
                        ? '生成分享海報'
                        : '生成分享海报'}
                  </span>
                </button>}
                {fullChart && !isSampleChart && <button
                  type="button"
                  onClick={openCompatInviteModal}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#A78BFA]/35 bg-[#1D0E3D]/70 text-[#FAF7F2] text-xs font-medium hover:bg-[#2B165C] hover:border-[#F5C96B]/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <HeartHandshake className="w-3.5 h-3.5 text-[#F5C96B]" />
                  <span>
                    {lang === 'ja-JP'
                      ? '友だちを相性合盤に招待'
                      : lang === 'zh-TW'
                        ? '分享邀好友合盤'
                        : '分享邀好友合盘'}
                  </span>
                </button>}
                {!isSampleChart && <button
                  type="button"
                  onClick={handleSaveCurrentChartToVault}
                  disabled={savingToVault}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#A78BFA]/35 bg-[#1D0E3D]/70 text-[#FAF7F2] text-xs font-medium hover:bg-[#2B165C] hover:border-[#F5C96B]/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                >
                  {vaultSavedToast ? (
                    <Check className="w-3.5 h-3.5 text-[#6BD3A7]" />
                  ) : (
                    <Bookmark className="w-3.5 h-3.5 text-[#F5C96B]" />
                  )}
                  <span>
                    {vaultSavedToast
                      ? lang === 'ja-JP'
                        ? '命盤庫に保存済'
                        : lang === 'zh-CN'
                          ? '已存入档案库'
                          : '已存入檔案庫'
                      : lang === 'ja-JP'
                        ? '命盤庫に保存'
                        : lang === 'zh-CN'
                          ? '存入档案库'
                          : '存入檔案庫'}
                  </span>
                </button>}
                <button
                  type="button"
                  onClick={() => setSingleFormOpen((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E5C17B]/40 bg-[#271254]/75 text-[#F5C96B] text-xs font-medium hover:bg-[#3B1973] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>{singleFormOpen ? t.form.collapseToggle : t.form.editToggle}</span>
                  {singleFormOpen ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>

            {/* Collapsible Re-Calculate Birth Drawer (Moonlit Warm Jade Scroll) */}
            {singleFormOpen && (
              <form
                onInputCapture={startChart}
                onSubmit={handleSingleSubmit}
                className="jade-scroll-card rounded-2xl p-5 sm:p-6 space-y-5"
              >
                <BirthInputFields
                  value={singleDraft}
                  onChange={setSingleDraft}
                  lang={lang}
                  t={t}
                  idPrefix="single-edit"
                />
                <RememberBirth lang={lang} />
                <div className="flex justify-end pt-1">
                  <button
                    type="submit"
                    className="btn-imperial-gold w-full sm:w-auto px-7 py-2.5 rounded-xl bg-gradient-to-b from-[#F5C767] to-[#E5A737] text-[#140828] text-sm font-bold transition-all cursor-pointer"
                  >
                    {t.form.submitSingle}
                  </button>
                </div>
              </form>
            )}

            {reviewBirth ? <BirthReviewNote lang={lang} /> : singleChart.input.unknownTime && <UnknownTimeNote lang={lang} />}
            <RouteErrorBoundary resetKey={singleChart.solarDateText}>
            <Suspense fallback={<div className="py-16"><ChartIndicator kind="single" lang={lang}/></div>}>
            {!reviewBirth && !isSampleChart && <ResultSeen onSeen={() => {
              if (submitted.current !== singleInput) return;
              submitted.current = null;
              started.current = false;
              chartEvent('chart_result_view');
            }} />}
            {!reviewBirth && <BaziChartSection journalOwner={isSampleChart ? undefined : member.user ? "member-"+member.user.id : "guest"} key={JSON.stringify(singleInput)} chart={singleChart} t={t} lang={lang} compactFirst />}
            {!reviewBirth && <SynthesisReadingCard memberId={member.user?.id} isSample={isSampleChart} onLogin={() => openAuthModal('general','login')} chart={singleChart} lang={lang} />}
            {fullChart && <>
              <section className="rounded-2xl border border-[#DDD4F6]/25 bg-[#211638]/90 p-5 text-[#FAF7F2]">
                <h2 className="font-serif text-lg text-[#EAD4AC]">
                  {lang === 'ja-JP' ? '命盤の要点' : lang === 'zh-CN' ? '命盘重点' : '命盤重點'}
                </h2>
                <p className="mt-2 leading-loose">{singleChart.juniorReading.corePortrait}</p>
              </section>
            <RarePatternMasterCard key={readingId} chart={singleChart} lang={lang} unlocked={masterUnlocked}>
              <ChartPersonaCard
                chart={singleChart}
                lang={lang}
                onAskConcierge={handleOpenConcierge}
                onOpenShare={isSampleChart ? undefined : (spiritId) => openSharePoster(spiritId)}
              />
            </RarePatternMasterCard>

            {/* Split Row: Left 7 Cols Free 6-Dimension Quick Reading + Right 5 Cols Paid Master Detailed Report Unlock (expands full-width once unlocked) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <section className={`${masterUnlocked ? 'lg:col-span-12' : 'lg:col-span-7'} bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 sm:p-6 flex flex-col justify-between space-y-5 print-card`}>
                <div className="space-y-5">
                  <div className="space-y-2 border-b border-[#EDE8DF] pb-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs text-[#B25749] font-medium">
                        <span>{t.junior.badge}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#8C7A62]">
                          {lang === 'ja-JP'
                            ? '六視点・全体俯瞰'
                            : lang === 'zh-CN'
                              ? '六维全面速览'
                              : '六維全面速覽'}
                        </span>
                      </div>

                      <div className="text-[11px] text-[#6A655D]">
                        {singleChart.juniorReading.keywords.slice(0, 3).join(' · ')}
                      </div>
                    </div>

                    <h2 className="text-xl sm:text-2xl font-serif font-semibold text-[#1E1D1B]">
                      {t.junior.title}
                    </h2>
                    <p className="text-xs sm:text-sm text-[#4A463F] leading-relaxed">
                      {lang === 'ja-JP'
                        ? '四柱推命で日々の習慣を、紫微斗数で仕事や人間関係を見ていきます。'
                        : lang === 'zh-CN'
                          ? '从八字看做事习惯，从紫微看工作和相处方式。读到感兴趣的星曜，可以打开紫微命盘查看所在宫位。'
                          : '從八字看做事習慣，從紫微看工作和相處方式。讀到感興趣的星曜，可以打開紫微命盤查看所在宮位。'}
                    </p>
                  </div>

                  {/* 6 Structured Panoramic Dimensions in Clean 2-Column Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {(
                      [
                        {
                          num: lang === 'zh-TW' ? '壹' : '一',
                          title: lang === 'ja-JP' ? '日干の強弱の読み方' : lang === 'zh-CN' ? '怎样理解日主强弱' : '怎樣理解日主強弱',
                          body: singleChart.juniorReading.synergyNote,
                        },
                        {
                          num: lang === 'zh-TW' ? '貳' : '二',
                          title: lang === 'ja-JP' ? '仕事運と財の巡り' : lang === 'zh-CN' ? '工作与用钱习惯' : '工作與用錢習慣',
                          body: singleChart.juniorReading.careerWealth,
                        },
                        {
                          num: lang === 'zh-TW' ? '參' : '三',
                          title: lang === 'ja-JP' ? '恋愛観と人付き合いの温度' : lang === 'zh-CN' ? '感情模式与人际温度' : '感情模式與人際溫度',
                          body: singleChart.juniorReading.loveRelations,
                        },
                        {
                          num: lang === 'zh-TW' ? '肆' : '四',
                          title: lang === 'ja-JP' ? '五行バランスと神煞の翻訳' : lang === 'zh-CN' ? '五行冷暖与神煞白话' : '五行冷暖與神煞白話',
                          body: singleChart.juniorReading.elementAndStars,
                        },
                        {
                          num: lang === 'zh-TW' ? '伍' : '五',
                          title: lang === 'ja-JP' ? '現在の大運と今年のリズム' : lang === 'zh-CN' ? '当前大运与今岁节奏' : '當前大運與今歲節奏',
                          body: singleChart.juniorReading.timingRhythm,
                        },
                        {
                          num: lang === 'zh-TW' ? '陸' : '六',
                          title: lang === 'ja-JP' ? 'この星図への穏やかな助言' : lang === 'zh-CN' ? '盲点与温柔提醒' : '盲點與溫柔提醒',
                          body: singleChart.juniorReading.bottleneck,
                        },
                      ] as const
                    ).map((item) => (
                      <article
                        key={item.num}
                        className="rounded-xl bg-[#F6F3EC]/70 border border-[#E8E2D7] p-3.5 sm:p-4 space-y-1.5"
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-serif text-sm font-semibold text-[#B25749]">{item.num}</span>
                          <span className="w-3 h-px bg-[#CFC7BA]" aria-hidden="true" />
                          <h3 className="text-xs sm:text-sm font-serif font-semibold text-[#1E1D1B]">{item.title}</h3>
                        </div>
                        <p className="text-[15px] sm:text-base text-[#3F3C36] leading-[1.85] whitespace-pre-line">{item.body}</p>
                      </article>
                    ))}
                  </div>

                </div>

                <button
                  type="button"
                  className="inline-flex items-center justify-center gap-2 text-sm font-medium rounded-xl border border-[#D5CDDF] py-3 px-4 hover:bg-[#EDE9F3]"
                  onClick={() => navigateTab('ziwei')}
                >
                  <LayoutGrid className="size-4" />
                  {lang === 'ja-JP' ? '紫微斗数の十二宮を見る' : lang === 'zh-CN' ? '查看我的紫微十二宫' : '查看我的紫微十二宮'}
                  <ArrowRight className="size-4" />
                </button>
                {/* Next-Step Actions */}
                {!isSampleChart && <div className="pt-3 border-t border-[#EDE8DF] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => handleOpenBooking('annual_consult')}
                    className="text-xs text-[#7A5D3A] hover:text-[#B25749] underline underline-offset-4 transition-colors text-left"
                  >
                    {lang === 'ja-JP'
                      ? '盤上の星の意味や個別鑑定を予約相談する →'
                      : lang === 'zh-CN'
                        ? '对盘里的华盖、七杀或某段大运有疑问？一键带盘预约咨询 →'
                        : '對盤裡的華蓋、七殺或某段大運有疑問？一鍵帶盤預約諮詢 →'}
                  </button>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => navigateTab('compatibility')}
                      className="h-10 px-4 rounded-xl border border-[#CFC7BA] bg-[#FCFBF8] text-xs font-medium text-[#1E1D1B] hover:bg-[#F6F3EC] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      {t.junior.ctaCompat}
                    </button>
                  </div>
                </div>}
              </section>

              {/* Right 5 Cols (Full 12 Cols when Unlocked): Master Detailed Report */}
              <div className={masterUnlocked ? 'lg:col-span-12' : 'lg:col-span-5'}>
                {isSampleChart ? (
                  <button type="button" id="master-unlock-panel" className="btn-imperial-gold w-full rounded-xl p-4"
                    onClick={() => handleOpenSampleReport('master')}>
                    {pick(lang, { cn: '查看完整样本报告', tw: '查看完整樣本報告', ja: '鑑定書のサンプルを見る' })}
                  </button>
                ) : <MasterPaywallCard
                  chart={singleChart}
                  lang={lang}
                  t={t}
                  settings={siteSettings}
                  unlocked={masterUnlocked}
                  onUnlockedChange={setMasterUnlocked}
                  onOpenConcierge={handleOpenConcierge}
                  onOpenBooking={handleOpenBooking}
                  onOpenSampleReport={() => handleOpenSampleReport('master')}
                />}
              </div>
            </div>



            </>}
            </Suspense>
            </RouteErrorBoundary>

            {/* Quiet Post-Reading Social Portal Link (moved from top of intake so visitors experience the chart first) */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#F6F3EC]/70 border border-[#E5DFD5] px-4 py-3 text-xs text-[#6A655D]">
              <span>
                {lang === 'ja-JP'
                  ? 'Threads・Instagram・X・個別鑑定リンクはこちらにまとめています。'
                  : lang === 'zh-CN'
                    ? '想关注日常命理随笔、小红书 / Threads 更新或更多测算入口？'
                    : '想關注日常命理隨筆、Threads / IG 更新或更多測算入口？'}
              </span>
              <button
                type="button"
                onClick={() => navigateTab('links')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#CFC7BA] bg-[#FCFBF8] text-[#1E1D1B] hover:border-[#B25749] hover:text-[#B25749] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Link2 className="w-3.5 h-3.5 text-[#B25749]" />
                <span>{lang === 'ja-JP' ? '公式リンク集を開く' : lang === 'zh-CN' ? '打开社媒传送门' : '打開社群傳送門'}</span>
              </button>
            </div>

            {shareModalOpen && (
              <Suspense fallback={null}>
                <ShareChartModal
                  open={shareModalOpen}
                  onClose={() => setShareModalOpen(false)}
                  chart={singleChart}
                  lang={lang}
                  initialSpiritId={shareSpiritId}
                  overrideShareUrl={shareOverrideUrl}
                  onOpenCompatInvite={inviteFromChart}
                />
              </Suspense>
            )}
          </div>
        )}

        <RouteErrorBoundary resetKey={activeTab}>
        <Suspense fallback={<RouteLoadingFallback />}>
        {activeTab === 'ziwei' && (
          <ZiweiPageView memberId={member.user?.id} isSampleChart={isSampleChart} onLogin={() => openAuthModal('general','login')}
            chart={singleChart}
            draft={singleDraft}
            onDraftChange={setSingleDraft}
            hasGeneratedChart={hasGeneratedChart}
            onSubmitBirth={handleSingleSubmit}
            onResetToForm={() => {
              closeReading();
              setSingleFormOpen(false);
              window.scrollTo({ top: 0, behavior: 'instant' });
            }}
            onLoadSample={handleOpenSampleChart}
            onGoBazi={() => navigateTab('single')}
            onGoCompat={() => navigateTab('compatibility')}
            onOpenBooking={handleOpenBooking}
            onOpenCompatInvite={inviteFromChart}
            onOpenPrivacy={() => window.open(policyUrl(lang,'privacy'), '_blank', 'noopener,noreferrer')}
            lang={lang}
            t={t}
          />
        )}

        {activeTab === 'compatibility' && (
          <CompatibilityView
            runChart={work => chartWait.current?.run('compatibility', work)}
            inputA={compatA}
            inputB={compatB}
            relationType={relationType}
            result={compatResult}
            onUpdate={(a, b, rel) => {
              setCompatA(a);
              setCompatB(b);
              setRelationType(rel);
              persistCompatChartToHistory(a, b, rel);
            }}
            onOpenConcierge={handleOpenConcierge}
            lang={lang}
            t={t}
            autoGenerated={autoCompatGenerated}
            onSaveGuestResult={() => openAuthModal('general', 'register')}
            onClearGuestResult={() => { compatRequest.current++; guestCompat.current = undefined; }}
            onClearAutoGenerated={() => setAutoCompatGenerated(false)}
            invitedByName={invitedByName}
            isLoggedIn={Boolean(member.user)}
            onOpenAuth={member.providers.preview ? undefined : () => openAuthModal('palm_referral', 'register')}
            onOpenCompatInvite={inviteFromChart}
            memberRefCode={member.user?.referral.code || null}
            settings={siteSettings}
            onOpenBooking={handleOpenBooking}
            savedProfiles={savedProfiles}
            onOpenSampleReport={() => handleOpenSampleReport('compat')}
          />
        )}

        {activeTab === 'me' && (
          <MemberCenterView
            key={member.user?.id || 'guest'}
            dailySource={source}
            onSelectDailyProfile={setSelectedDailyProfileId}
            onOpenFullChart={handleOpenDailyFullChart}
            lang={lang}
            t={t}
            user={member.user}
            providers={member.providers}
            settings={siteSettings}
            defaultNewInput={EMPTY_A}
            onOpenAuth={openAuthModal}
            onLogout={member.logout}
            onRefresh={member.refresh}
            onUsePalmCode={(code) => {
              setPresetPalmCode(code);
              navigateTab('palm');
            }}
            onGoPalm={() => navigateTab('palm')}
            onGoSingle={() => navigateTab('single', { resetChart: true })}
            onGoCompat={() => navigateTab('compatibility')}
            onOpenCompatInvite={inviteFromChart}
            onRestoreChart={handleRestoreSavedChart}
            onDeleteChart={member.deleteChartHistory}
            onRevokeInvite={member.revokeInvite}
            onSavePayout={member.savePayout}
            onSaveProfile={member.saveProfile}
            onUpdateProfile={member.updateProfile}
            onDeleteProfile={async id => {
              const updated = await member.deleteProfile(id);
              if (member.user) {
                try { localStorage.removeItem(visitKey(member.user.id, id)); } catch { /* Storage disabled. */ }
              }
              return updated;
            }}
            onRunSingleProfile={handleRunSingleProfile}
            onRunCompatPair={handleRunCompatPair}
          />
        )}

        {activeTab === 'invite' && inviteToken && (
          <CompatInviteLandingView
            token={inviteToken}
            lang={lang}
            t={t}
            defaultGuestInput={EMPTY_B}
            onComplete={(inviterInput, guestInput, rel, inviterLabel) => {
              setCompatA(inviterInput);
              setCompatB(guestInput);
              setRelationType(rel);
              setInvitedByName(inviterLabel);
              setAutoCompatGenerated(true);
              persistCompatChartToHistory(inviterInput, guestInput, rel);
              navigateTab('compatibility');
            }}
            onGoHome={() => navigateTab('single')}
          />
        )}

        {activeTab === 'floor-plan' && <FloorPlan lang={lang} memberId={member.user?.id} onLogin={() => openAuthModal('general','login')} />}
        {activeTab === 'explore' && <ExploreView onPrefillLiuyao={q => { liuyaoPrefill.current = q; navigateTab('liuyao'); }} personalProfile={hasGeneratedChart && singleChart && !isSampleChart && !reviewBirth ? {
          label: pick(lang, {
            cn: '日主 ' + singleChart.bazi.dayMaster + ' · 日柱 ' + dayPillar,
            tw: '日主 ' + singleChart.bazi.dayMaster + ' · 日柱 ' + dayPillar,
            ja: '日主 ' + singleChart.bazi.dayMaster + ' · 日柱 ' + dayPillar,
          }),
          dayBranch: singleChart.bazi.pillars[2].zhi,
          yearBranch: singleChart.bazi.pillars[0].zhi,
          favorableElements: singleChart.bazi.strength.favorableElements,
        } : undefined} queryRef={exploreQuery} lang={lang} onNavigate={navigateTab} onTopic={slug => {
          setActiveTab('wiki');
          handleWikiSlugChange(slug);
          window.scrollTo(0, 0);
        }} />}
        {activeTab === 'liuyao' && <LiuyaoView prefillRef={liuyaoPrefill} lang={lang} memberId={member.user?.id} onLogin={() => openAuthModal('general','login')} />}

        {activeTab === 'daily' && (
          <div className="space-y-6 pt-2 w-full max-w-5xl mx-auto min-w-0">
            <header className="text-center space-y-2 max-w-2xl mx-auto">
              <div className="text-xs font-display tracking-[0.22em] text-[#F5C96B]">
                DAILY OMIKUJI · {lang === 'ja-JP' ? '今日の観象霊籤' : lang === 'zh-CN' ? '每日观象灵签' : '每日觀象靈籤'}
              </div>
              <h1 className="text-2xl sm:text-3xl font-serif font-semibold tracking-wide text-[#FAF7F2]">
                {lang === 'ja-JP'
                  ? '今日の干支おみくじ'
                  : lang === 'zh-CN'
                    ? '静心摇一签，观今日天时'
                    : '靜心搖一籤，觀今日天時'}
              </h1>
              <p className="text-xs sm:text-sm text-[#DDD4F6] leading-relaxed">
                {lang === 'ja-JP'
                  ? 'その日の干支暦と竹筒おみくじを合わせて、今日の過ごし方と小さな開運のヒントを受け取れます。'
                  : lang === 'zh-CN'
                    ? '依当日真实干支历法与宋式竹签，每天一抽，为当下的心情与行动校准温柔的节奏。'
                    : '依當日真實干支曆法與宋式竹籤，每天一抽，為當下的心情與行動校準溫柔的節奏。'}
              </p>
            </header>

            <PersonalDailyCard
              lang={lang}
              variant="full"
              storageKey={dailyMemberKey}
              primaryInput={primaryDailyInput}
              primaryLabel={primaryDailyLabel}
              profiles={savedProfiles}
              selectedProfileId={primaryDailyProfile?.id || null}
              onSelectProfile={(p) => setSelectedDailyProfileId(p.id)}
              onBindChart={() => {
                navigateTab('single', { resetChart: true });
                setTimeout(() => {
                  document.getElementById('birth-intake-section')?.scrollIntoView({ behavior: 'smooth' });
                }, 80);
              }}
              onOpenFullChart={handleOpenDailyFullChart}
            />

            <DailyFortuneSection lang={lang} onAskAi={handleOpenConcierge} />

            {/* Translucent Velvet Cross-Link Footer back to Personal & Dual Charting */}
            <div className="velvet-card rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="font-serif text-base font-semibold text-[#FAF7F2]">
                  {lang === 'ja-JP'
                    ? 'より詳しく自分の運気の流れを観てみませんか？'
                    : lang === 'zh-CN'
                      ? '想结合自己的生辰看更细致的流年与合盘？'
                      : '想結合自己的生辰看更細緻的流年與合盤？'}
                </div>
                <div className="text-xs text-[#DDD4F6]">
                  {lang === 'ja-JP'
                    ? '四柱推命と紫微斗数の合参排盤は無料でご利用いただけます。'
                    : lang === 'zh-CN'
                      ? '输入出生日期即可免费排定八字四柱、紫微十二宫与专属星灵卡。'
                      : '輸入出生日期即可免費排定八字四柱、紫微十二宮與專屬星靈卡。'}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => navigateTab('single')}
                  className="btn-imperial-gold h-10 px-5 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer"
                >
                  {lang === 'ja-JP' ? '個人命盤へ' : lang === 'zh-CN' ? '去排个人命盘' : '去排個人命盤'}
                </button>
                <button
                  type="button"
                  onClick={() => navigateTab('compatibility')}
                  className="h-10 px-5 rounded-xl border border-[#A78BFA]/40 bg-[#1E0F42]/60 text-[#F3EEFF] text-xs font-medium hover:bg-[#2B165C] transition-colors whitespace-nowrap cursor-pointer"
                >
                  {lang === 'ja-JP' ? '二人合盤へ' : lang === 'zh-CN' ? '去测双人合盘' : '去測雙人合盤'}
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'palm' && (
          <PalmReadingPageView
            localOnly={member.providers.preview && !member.providers.palmReady}
            lang={lang}
            settings={siteSettings}
            onGoBazi={() => navigateTab('single')}
            onGoZiwei={() => navigateTab('ziwei')}
            member={member.user}
            referralThreshold={member.providers.threshold}
            presetUnlockCode={presetPalmCode}
            onClearPresetCode={() => setPresetPalmCode(null)}
            onOpenAuth={member.providers.preview ? undefined : openAuthModal}
            onRefreshMember={member.refresh}
          />
        )}

        {activeTab === 'articles' && (
          <ArticlesView
            lang={lang}
            initialSlug={articleSlug}
            onSlugChange={handleArticleSlugChange}
            onNavigate={(tab) => navigateTab(tab)}
            onOpenWiki={() => navigateTab('wiki')}
          />
        )}

        {activeTab === 'wiki' && (
          <WikiHubView
            lang={lang}
            initialSlug={wikiSlug}
            onSlugChange={handleWikiSlugChange}
            primaryInput={primaryDailyInput}
            savedProfiles={savedProfiles}
            onStartChartTool={(tool, presetInput) => {
              if (presetInput) {
                setSampleChart(false);
                chartKey.current = '';
                setSingleInput(presetInput);
                setSingleDraft(presetInput);
                setCompatA(presetInput);
                setHasGeneratedChart(true);
                setSingleFormOpen(false);
              }
              navigateTab(tool);
            }}
            onOpenArticles={() => navigateTab('articles')}
          />
        )}

        {activeTab === 'about' && (
          <AboutHubView
            t={t}
            lang={lang}
            settings={siteSettings}
            onNavigate={(tab) => navigateTab(tab)}
          />
        )}
        </Suspense>
        </RouteErrorBoundary>
      </main>

      {/* Translucent Velvet Cosmic Footer + Cultural Compliance Disclaimer */}
      <footer className="relative z-10 border-t border-[#A78BFA]/22 bg-[#0E0522]/80 backdrop-blur-md py-6 pb-20 md:pb-6 no-print">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-3 text-xs text-[#DDD4F6]">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <CatSealSquare className="w-6 h-6" />
              <span className="font-serif font-semibold text-[#FAF7F2]">{brandLabel}</span>
              <span aria-hidden="true" className="text-[#A78BFA]/45">·</span>
              <span className="text-[#B8ACD8]">{brandSubLabel}</span>
              <span aria-hidden="true" className="text-[#A78BFA]/45">·</span>
              <button
                type="button"
                onClick={() => navigateTab('wiki')}
                className="text-[#DDD4F6] hover:text-[#F5C96B] underline underline-offset-2 transition-colors cursor-pointer"
              >
                {lang === 'ja-JP'
                  ? '命理百科図鑑'
                  : lang === 'zh-TW'
                    ? '命理百科圖鑑'
                    : '命理百科图鉴'}
              </button>
              <span aria-hidden="true" className="text-[#A78BFA]/45">·</span>
              <button
                type="button"
                onClick={() => navigateTab('about')}
                className="text-[#DDD4F6] hover:text-[#F5C96B] underline underline-offset-2 transition-colors cursor-pointer"
              >
                {t.nav.about}
              </button>
              <span aria-hidden="true" className="text-[#A78BFA]/45">·</span>
              <PolicyLinks lang={lang} email={siteSettings?.supportEmail} />
              <span aria-hidden="true" className="text-[#A78BFA]/45">·</span>
              <button
                type="button"
                onClick={() => navigateTab('links')}
                className="text-[#F5C96B] hover:text-[#F7CE72] font-medium transition-colors cursor-pointer"
              >
                {lang === 'ja-JP'
                  ? `公式リンク集 (/${bioPage.slug || 'tokineko'})`
                  : lang === 'zh-TW'
                    ? `社群傳送門 (/${bioPage.slug || 'tokineko'})`
                    : `社媒传送门 (/${bioPage.slug || 'tokineko'})`}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-[#DDD4F6]">
              {(() => {
                const xhs = hasRealSocialUrl(siteSettings?.xiaohongshuUrl);
                const douyin = hasRealSocialUrl(siteSettings?.douyinUrl);
                const threads = hasRealSocialUrl(siteSettings?.threadsUrl);
                const instagram = hasRealSocialUrl(siteSettings?.instagramUrl);
                const x = hasRealSocialUrl(siteSettings?.xUrl);
                return (
                  <>
                    {xhs && (
                      <a
                        href={xhs}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-[#F5C96B] transition-colors"
                      >
                        {lang === 'zh-CN' ? '小红书' : '小紅書'}
                      </a>
                    )}
                    {douyin && (
                      <a
                        href={douyin}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-[#F5C96B] transition-colors"
                      >
                        抖音
                      </a>
                    )}
                    {threads && (
                      <a
                        href={threads}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 hover:text-[#F5C96B] transition-colors"
                      >
                        <ThreadsIcon className="w-3.5 h-3.5" /> Threads
                      </a>
                    )}
                    {instagram && (
                      <a
                        href={instagram}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 hover:text-[#F5C96B] transition-colors"
                      >
                        <InstagramIcon className="w-3.5 h-3.5" /> Instagram
                      </a>
                    )}
                    {x && (
                      <a
                        href={x}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 hover:text-[#F5C96B] transition-colors"
                      >
                        <XSocialIcon className="w-3 h-3" /> X
                      </a>
                    )}
                  </>
                );
              })()}
            </div>
          </div>

          <div className="pt-2 border-t border-[#A78BFA]/20 text-[11px] text-[#B8ACD8] leading-relaxed">
            {lang === 'ja-JP'
              ? '本サイトの内容は東洋の伝統文化・暦法に基づく自己理解の参考情報です。個人生辰データはブラウザで計算し、ログイン中は履歴を最長7日間保存します。医療・心理・法律・投資の助言を構成するものではありません。'
              : lang === 'zh-CN'
                ? '本网站内容属东方传统历法文化科普与自我探索参考，排盘在浏览器中完成，登录后记录最多保留 7 天，请理性看待，不构成医疗、心理咨询、法律或投资建议。'
                : siteSettings?.disclaimerText?.trim() ||
                  '本網站內容屬東方傳統曆法文化科普與自我探索參考，排盤在瀏覽器中完成，登入後紀錄最多保留 7 天，請理性看待，不構成醫療、心理諮商、法律或投資建議。'}
          </div>
        </div>
      </footer>

      {/* Mobile Thumb-Zone Bottom Tab Bar */}
      <nav
        aria-label={lang === 'ja-JP' ? 'メインメニュー' : lang === 'zh-CN' ? '主导航' : '主導航'}
        className="mobile-tab-bar sm:hidden fixed bottom-0 left-0 right-0 z-30 min-h-14 pb-[env(safe-area-inset-bottom)] bg-[#0E0522]/88 backdrop-blur-md border-t border-[#A78BFA]/24 grid grid-cols-5 no-print"
      >
        {navItems.slice(0, 4).map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id || (item.id === 'explore' && ['palm','floor-plan','daily','wiki','articles','liuyao'].includes(activeTab));
          return (
            <a
              key={item.id}
              href={withLangPrefix(item.id === 'single' ? '/' : '/' + item.id, lang)}
              aria-current={isActive ? 'page' : undefined}
              onClick={(event) => followTab(event, item.id)}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-1 px-0.5 transition-colors cursor-pointer ${
                isActive ? 'text-[#EAD4AC] font-semibold' : 'text-[#B8ACD8]'
              }`}
            >
              <Icon className="size-5 shrink-0" />
              <span className="text-xs leading-none whitespace-nowrap max-w-full overflow-hidden text-ellipsis">{item.mobileLabel}</span>
            </a>
          );
        })}
        <button type="button" aria-current={activeTab === 'me' ? 'page' : undefined}
          onClick={() => member.user ? navigateTab('me') : openAuthModal('general','login')}
          className="flex min-h-12 flex-col items-center justify-center gap-1 text-xs text-[#B8ACD8] aria-[current=page]:text-[#EAD4AC]">
          <User className="size-5" />
          {lang === 'ja-JP' ? 'マイページ' : '我的'}
        </button>
      </nav>

      {notice && <div role="status" className="fixed z-50 bottom-24 sm:bottom-8 left-1/2 -translate-x-1/2 w-max max-w-[90vw] bg-[#352752] rounded-xl border border-[#DDC296]/50 text-white pl-5 pr-2 py-2 text-sm shadow-lg inline-flex items-center gap-2">
        <span>{notice}</span>
        <button type="button" className="min-w-9 min-h-9 rounded-lg inline-flex items-center justify-center hover:bg-white/10 transition-colors cursor-pointer" aria-label={pick(lang,{tw:'關閉',cn:'关闭',ja:'閉じる'})} onClick={() => setNotice('')}>×</button>
      </div>}
      {/* Member Registration / Login Modal */}
      {authModalOpen && (
        <RouteErrorBoundary resetKey={activeTab}>
          <Suspense fallback={null}>
            <MemberAuthModal
              open={authModalOpen}
              initialMode={authMode}
              reason={authReason}
              lang={lang}
              providers={member.providers}
              onClose={() => {
                setAuthModalOpen(false);
                setAuthResult(undefined);
                setPendingCompatAfterAuth(false);
              }}
              result={authResult}
              onLogin={member.login}
              onRegister={member.register}
              onAuthenticated={(_, saved) => {
                if (saved) {
                  setNotice(savedText);
                  if (authResult?.vault) {
                    setVaultSavedToast(true);
      if (savedProfiles.length === 0) setNotice(pick(lang, {
        cn: '已存入档案库。到会员中心即可记录今日小事，也可以开启节气月提醒。',
        tw: '已存入檔案庫。到會員中心即可記錄今日小事，也可以開啟節氣月提醒。',
        ja: '命盤を保存しました。マイページで今日の記録や節入りの通知を設定できます。',
      }));
                    setTimeout(() => setVaultSavedToast(false), 2600);
                  }
                }
                if (member.providers.preview && !pendingCompatAfterAuth && !['liuyao','explore','floor-plan'].includes(activeTab)) navigateTab('me');
                if (pendingCompatAfterAuth) {
                  setPendingCompatAfterAuth(false);
                  setCompatInviteModalOpen(true);
                }
              }}
            />
          </Suspense>
        </RouteErrorBoundary>
      )}

      {/* Post-Chart Compatibility Friend Invite Modal */}
      {compatInviteModalOpen && inviteFromChart && singleChart && (
        <RouteErrorBoundary resetKey={activeTab}>
          <Suspense fallback={null}>
            <CompatInviteModal
              preview={member.providers.preview}
              open={compatInviteModalOpen}
              onCreated={() => void member.refresh()}
              onClose={() => setCompatInviteModalOpen(false)}
              chart={singleChart}
              lang={lang}
              member={member.user}
              onRequireAuth={() => {
                setCompatInviteModalOpen(false);
                setPendingCompatAfterAuth(true);
                openAuthModal('compat_invite');
              }}
              onOpenPosterWithInviteUrl={(url) => openSharePoster(undefined, url)}
            />
          </Suspense>
        </RouteErrorBoundary>
      )}

      {/* Chart-Attached Consultation Booking Modal */}
      {bookingModalOpen && (() => {
        const isCompatBooking = Boolean(compatA.date && compatB.date) && compatResult !== null && compatResult.score !== null;
        const attachedChart = isCompatBooking
          ? compatResult.chartA
          : hasGeneratedChart && !isSampleChart
            ? singleChart
            : null;
        let effectiveQuestion = bookingPresetQuestion;
        if (isCompatBooking) {
          const nameA = compatResult.chartA.input.name?.trim() || (lang === 'ja-JP' ? 'ご本人(A)' : '甲方(A)');
          const nameB = compatResult.chartB.input.name?.trim() || (lang === 'ja-JP' ? 'お相手(B)' : '乙方(B)');
          const pillarsA = compatResult.chartA.bazi.pillars.slice(0, compatResult.chartA.input.unknownTime ? 3 : 4).map((p) => `${p.gan}${p.zhi}`).join(' ');
          const pillarsB = compatResult.chartB.bazi.pillars.slice(0, compatResult.chartB.input.unknownTime ? 3 : 4).map((p) => `${p.gan}${p.zhi}`).join(' ');
          const relLabel = t.form.relations[relationType];
          const dualSummary =
            lang === 'ja-JP'
              ? `【双盤データ】${nameA}（${compatResult.chartA.solarDateText} / ${pillarsA}）× ${nameB}（${compatResult.chartB.solarDateText} / ${pillarsB}）｜${relLabel}・相性 ${compatResult.score}%`
              : lang === 'zh-CN'
                ? `【双盘数据】${nameA}（${compatResult.chartA.solarDateText} / ${pillarsA}）× ${nameB}（${compatResult.chartB.solarDateText} / ${pillarsB}）｜${relLabel} · 契合度 ${compatResult.score}%`
                : `【雙盤資料】${nameA}（${compatResult.chartA.solarDateText} / ${pillarsA}）× ${nameB}（${compatResult.chartB.solarDateText} / ${pillarsB}）｜${relLabel} · 契合度 ${compatResult.score}%`;
          effectiveQuestion = bookingPresetQuestion?.trim()
            ? `${bookingPresetQuestion.trim()}\n${dualSummary}`
            : dualSummary;
        }
        return (
          <Suspense fallback={null}>
            <BookingConsultModal
              preview={member.providers.preview}
              open={bookingModalOpen}
              onClose={() => setBookingModalOpen(false)}
              chart={attachedChart}
              defaultService={bookingService}
              initialQuestion={effectiveQuestion}
              lang={lang}
              settings={siteSettings}
            />
          </Suspense>
        );
      })()}

      {/* Floating Song Cinnabar Private-Order LINE/WeChat Receptionist Drawer */}
      {activeTab !== 'palm' && (!['liuyao','explore','floor-plan'].includes(activeTab) || wideHome) && <CatConcierge
        open={conciergeOpen}
        onToggle={setConciergeOpen}
        initialPrompt={conciergePrompt}
        onClearInitialPrompt={() => setConciergePrompt(undefined)}
        settings={siteSettings}
        lang={lang}
        t={t}
      />}

      {/* Complete Public Sample Master / Compatibility Report Modal */}
      {sampleReportModal.open && (
        <Suspense fallback={null}>
          <SampleReportModal
            open={sampleReportModal.open}
            initialTab={sampleReportModal.tab}
            lang={lang}
            t={t}
            settings={siteSettings}
            onClose={() => setSampleReportModal((prev) => ({ ...prev, open: false }))}
            onStartOwnChart={() => {
              const wasCompat = sampleReportModal.tab === 'compat';
              setSampleReportModal((prev) => ({ ...prev, open: false }));
              if (wasCompat) {
                navigateTab('compatibility');
              } else {
                navigateTab('single', { resetChart: true });
                setTimeout(() => {
                  document.getElementById('birth-intake-section')?.scrollIntoView({ behavior: 'smooth' });
                }, 80);
              }
            }}
            onOpenBooking={(serviceType) => {
              setSampleReportModal((prev) => ({ ...prev, open: false }));
              handleOpenBooking(serviceType);
            }}
            onOpenConcierge={(prompt) => {
              setSampleReportModal((prev) => ({ ...prev, open: false }));
              handleOpenConcierge(prompt);
            }}
          />
        </Suspense>
      )}

    </div>
  );
}
