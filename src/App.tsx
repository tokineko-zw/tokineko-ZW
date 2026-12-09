import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Compass,
  HeartHandshake,
  Sparkles,
  FileText,
  Info,
  ArrowRight,
  Link2,
  Share2,
  CalendarCheck2,
} from 'lucide-react';
import {
  computeCompatibility,
  computeDualChart,
  type BirthInput,
  type RelationType,
} from './lib/astroEngine';
import { I18N, type Lang } from './lib/i18n';
import type { BioPageConfig, BookingServiceType, SiteSettings } from './lib/cmsTypes';
import { CatSealSquare, InstagramIcon, ThreadsIcon, XSocialIcon } from './components/BrandMarks';
import { BirthInputFields } from './components/BirthInputForm';
import { BaziChartSection } from './components/BaziChartSection';
import { ZiweiGridSection } from './components/ZiweiGridSection';
import { CompatibilityView } from './components/CompatibilityView';
import { MasterPaywallCard } from './components/MasterPaywallCard';
import { AboutHubView } from './components/AboutHubView';
import { CatConcierge } from './components/CatConcierge';
import { HomePricingAndQrSection } from './components/HomePricingAndQrSection';
import { DailyFortuneSection } from './components/DailyFortuneSection';
import { ArticlesView } from './components/ArticlesView';
import { AdminPanelView } from './components/AdminPanelView';
import { LinksBioView } from './components/LinksBioView';
import { HomeHeroPhilosophy, HomePhilosophyRows } from './components/HomePhilosophySections';
import { HomeSpiritGallery } from './components/HomeSpiritGallery';
import { ChartPersonaCard } from './components/ChartPersonaCard';
import { ShareChartModal } from './components/ShareChartModal';
import { BookingConsultModal } from './components/BookingConsultModal';
import { HomeFaqSection } from './components/HomeFaqSection';
import type { SpiritId } from './lib/spiritPersonas';

type ActiveTab = 'single' | 'compatibility' | 'daily' | 'master' | 'articles' | 'admin' | 'about' | 'links';

const DEFAULT_PERSON_A: BirthInput = {
  name: '林小姐',
  gender: 'female',
  calendar: 'solar',
  date: '1995-08-16',
  hour: 14,
  minute: 30,
  regionId: 'cn',
  city: '上海市',
};

const DEFAULT_PERSON_B: BirthInput = {
  name: '陈先生',
  gender: 'male',
  calendar: 'solar',
  date: '1993-11-22',
  hour: 9,
  minute: 15,
  regionId: 'cn',
  city: '北京市',
};

const FALLBACK_BIO_PAGE: BioPageConfig = {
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

function parseRouteFromUrl(vanitySlug = 'tokineko'): { tab: ActiveTab; slug: string | null } {
  const p = window.location.pathname.replace(/\/+$/, '') || '/';
  if (p === '/admin') {
    return { tab: 'admin', slug: null };
  }
  if (p === '/compatibility') {
    return { tab: 'compatibility', slug: null };
  }
  if (p === '/daily') {
    return { tab: 'daily', slug: null };
  }
  if (p === '/articles') {
    return { tab: 'articles', slug: null };
  }
  if (p === '/about') {
    return { tab: 'about', slug: null };
  }
  if (p === '/links' || p === '/tokineko' || p === `/${vanitySlug}`) {
    return { tab: 'links', slug: null };
  }
  const m = p.match(/^\/article\/([^/?#]+)/);
  if (m) {
    return { tab: 'articles', slug: decodeURIComponent(m[1]) };
  }
  return { tab: 'single', slug: null };
}

const LANG_STORAGE_KEY = 'tokineko_user_lang';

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

export default function App() {
  const initialRoute = useMemo(() => parseRouteFromUrl(), []);
  const initialSavedLang = useMemo(() => readSavedLang(), []);

  const [lang, setLang] = useState<Lang>(initialSavedLang ?? 'zh-CN');
  const manualLangRef = useRef<boolean>(initialSavedLang !== null);
  const formTouchedRef = useRef<boolean>(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>(initialRoute.tab);
  const [articleSlug, setArticleSlug] = useState<string | null>(initialRoute.slug);
  const [siteSettings, setSiteSettings] = useState<SiteSettings | null>(null);
  const [bioPage, setBioPage] = useState<BioPageConfig>(FALLBACK_BIO_PAGE);

  const [singleInput, setSingleInput] = useState<BirthInput>(DEFAULT_PERSON_A);
  const [singleDraft, setSingleDraft] = useState<BirthInput>(DEFAULT_PERSON_A);
  const [hasGeneratedChart, setHasGeneratedChart] = useState<boolean>(false);
  const [singleFormOpen, setSingleFormOpen] = useState<boolean>(false);

  const [compatA, setCompatA] = useState<BirthInput>(DEFAULT_PERSON_A);
  const [compatB, setCompatB] = useState<BirthInput>(DEFAULT_PERSON_B);
  const [relationType, setRelationType] = useState<RelationType>('romantic');

  const [conciergeOpen, setConciergeOpen] = useState<boolean>(false);
  const [conciergePrompt, setConciergePrompt] = useState<string | undefined>(undefined);
  const [shareModalOpen, setShareModalOpen] = useState<boolean>(false);
  const [shareSpiritId, setShareSpiritId] = useState<SpiritId | undefined>(undefined);
  const [bookingModalOpen, setBookingModalOpen] = useState<boolean>(false);
  const [bookingService, setBookingService] = useState<BookingServiceType>('master_report');

  const handleSelectLang = (nextLang: Lang) => {
    manualLangRef.current = true;
    setLang(nextLang);
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, nextLang);
    } catch {
      // Ignore storage access errors
    }
  };

  const openSharePoster = (spiritId?: SpiritId) => {
    setShareSpiritId(spiritId);
    setShareModalOpen(true);
  };

  const handleOpenBooking = (serviceType: BookingServiceType = 'master_report') => {
    setBookingService(serviceType);
    setBookingModalOpen(true);
  };

  const t = I18N[lang];

  useEffect(() => {
    document.documentElement.lang =
      lang === 'zh-CN' ? 'zh-Hans' : lang === 'ja-JP' ? 'ja' : 'zh-Hant';
  }, [lang]);

  // Auto-detect default language from visitor IP on first visit (unless user manually picked a language)
  useEffect(() => {
    if (manualLangRef.current) return;
    const controller = new AbortController();

    fetch('/api/geo-lang', { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { lang?: string; country?: string } | null) => {
        if (!data || manualLangRef.current) return;
        const detected = data.lang;
        if (detected === 'zh-CN' || detected === 'zh-TW' || detected === 'ja-JP') {
          setLang(detected);
        }

        // Gently align default birth region/city to visitor's region before user edits the form
        if (!formTouchedRef.current) {
          const cc = String(data.country || '').toUpperCase();
          if (cc === 'JP') {
            setSingleDraft((prev) => ({
              ...prev,
              regionId: 'jp',
              city: '东京都（涩谷 / 新宿 / 港区）',
            }));
            setSingleInput((prev) => ({
              ...prev,
              regionId: 'jp',
              city: '东京都（涩谷 / 新宿 / 港区）',
            }));
          } else if (cc === 'TW') {
            setSingleDraft((prev) => ({ ...prev, regionId: 'tw', city: '台北市' }));
            setSingleInput((prev) => ({ ...prev, regionId: 'tw', city: '台北市' }));
          } else if (cc === 'HK') {
            setSingleDraft((prev) => ({
              ...prev,
              regionId: 'hkmo',
              city: '香港岛（中环 / 铜锣湾）',
            }));
            setSingleInput((prev) => ({
              ...prev,
              regionId: 'hkmo',
              city: '香港岛（中环 / 铜锣湾）',
            }));
          } else if (cc === 'MO') {
            setSingleDraft((prev) => ({
              ...prev,
              regionId: 'hkmo',
              city: '澳门（半岛 / 氹仔）',
            }));
            setSingleInput((prev) => ({
              ...prev,
              regionId: 'hkmo',
              city: '澳门（半岛 / 氹仔）',
            }));
          }
        }
      })
      .catch(() => {
        // Keep default zh-CN silently on network/abort errors
      });

    return () => controller.abort();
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

  useEffect(() => {
    const onPopState = () => {
      const next = parseRouteFromUrl(bioPage.slug);
      setActiveTab(next.tab);
      setArticleSlug(next.slug);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [bioPage.slug]);

  const syncUrlPath = (nextPath: string) => {
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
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

  const navigateTab = (tab: ActiveTab) => {
    if (tab === 'master') {
      // Master detailed report is only revealed as a paywall beside the user's generated chart
      setActiveTab('single');
      setArticleSlug(null);
      syncUrlPath('/');
      document.title = '时猫观象 TOKINEKO — 免费真太阳时八字排盘 × 紫微斗数合参 · 双人合盘';
      setTimeout(() => {
        const targetId = hasGeneratedChart ? 'master-unlock-panel' : 'birth-intake-section';
        document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
      return;
    }
    if (tab === 'single') {
      setHasGeneratedChart(false);
      setSingleFormOpen(false);
    }
    setActiveTab(tab);
    if (tab === 'admin') {
      setArticleSlug(null);
      syncUrlPath('/admin');
      document.title = '站长控制台｜时猫观象 TOKINEKO';
    } else if (tab === 'compatibility') {
      setArticleSlug(null);
      syncUrlPath('/compatibility');
      document.title = '免费双人合盘 · 八字合婚与紫微斗数情侣契合度测算｜时猫观象';
    } else if (tab === 'daily') {
      setArticleSlug(null);
      syncUrlPath('/daily');
      document.title = '每日观象灵签 · 今日真实干支运势抽签与黄历宜忌｜时猫观象';
    } else if (tab === 'articles') {
      setArticleSlug(null);
      syncUrlPath('/articles');
      document.title = '观象专栏 · 八字神煞、紫微斗数与流年科普百科｜时猫观象';
    } else if (tab === 'about') {
      setArticleSlug(null);
      syncUrlPath('/about');
      document.title = '关于时猫观象 · 真太阳时八字与紫微斗数排盘说明｜TOKINEKO';
    } else if (tab === 'links') {
      setArticleSlug(null);
      syncUrlPath(`/${bioPage.slug || 'tokineko'}`);
      document.title = `${bioPage.displayName}｜官方社群传送门`;
    } else {
      setArticleSlug(null);
      syncUrlPath('/');
      document.title = '时猫观象 TOKINEKO — 免费真太阳时八字排盘 × 紫微斗数合参 · 双人合盘';
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleArticleSlugChange = (slug: string | null) => {
    setArticleSlug(slug);
    syncUrlPath(slug ? `/article/${encodeURIComponent(slug)}` : '/articles');
  };

  const handlePreviewArticle = (slug: string) => {
    setActiveTab('articles');
    setArticleSlug(slug);
    syncUrlPath(`/article/${encodeURIComponent(slug)}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const singleChart = useMemo(() => computeDualChart(singleInput, lang), [singleInput, lang]);
  const compatResult = useMemo(
    () => computeCompatibility(compatA, compatB, relationType, lang),
    [compatA, compatB, relationType, lang]
  );

  const handleOpenConcierge = (prompt?: string) => {
    if (prompt) setConciergePrompt(prompt);
    setConciergeOpen(true);
  };

  const handleSingleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSingleInput(singleDraft);
    setCompatA(singleDraft);
    setHasGeneratedChart(true);
    setSingleFormOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenSampleChart = () => {
    setSingleInput(DEFAULT_PERSON_A);
    setSingleDraft(DEFAULT_PERSON_A);
    setCompatA(DEFAULT_PERSON_A);
    setHasGeneratedChart(true);
    setSingleFormOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Dedicated Standalone WordPress-Style Admin Backend Mode (/admin)
  if (activeTab === 'admin') {
    return (
      <AdminPanelView
        onSettingsUpdated={(next) => setSiteSettings(next)}
        onBioPageUpdated={(next) => setBioPage(next)}
        onPreviewArticle={handlePreviewArticle}
        onOpenBioLinks={() => navigateTab('links')}
        onExitToSite={() => navigateTab('single')}
      />
    );
  }

  // Dedicated Standalone Linktree / Linksgood Bio Page Mode (/tokineko)
  if (activeTab === 'links') {
    return (
      <LinksBioView
        lang={lang}
        onChangeLang={handleSelectLang}
        t={t}
        bioPage={bioPage}
        settings={siteSettings}
        onEnterMainSite={(targetTab) => navigateTab(targetTab)}
      />
    );
  }

  // Public Top Bar Contract: 5 pure public links (Daily Fortune on its own page; Master Report behind chart paywall)
  const navItems: { id: ActiveTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'single', label: t.nav.single, icon: Compass },
    { id: 'compatibility', label: t.nav.compatibility, icon: HeartHandshake },
    {
      id: 'daily',
      label: lang === 'ja-JP' ? '毎日おみくじ' : lang === 'zh-CN' ? '每日抽签' : '每日抽籤',
      icon: Sparkles,
    },
    { id: 'articles', label: t.nav.articles, icon: FileText },
    { id: 'about', label: t.nav.about, icon: Info },
  ];

  const brandLabel = siteSettings?.brandName && lang !== 'ja-JP' ? siteSettings.brandName : t.brandName;
  const brandSubLabel = siteSettings?.brandSub?.trim() && lang !== 'ja-JP' ? siteSettings.brandSub.trim() : t.brandSub;

  return (
    <div className="min-h-screen paper-canvas text-[#1E1D1B] flex flex-col">
      {/* Top Bar Contract: Single Row, 3 Zones */}
      <header className="sticky top-0 z-30 h-14 bg-[#F6F3EC]/92 backdrop-blur-md border-b border-[#DFD9CE] no-print">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          {/* Zone 1: Single-line Brand Wordmark + Cinnabar Cat Seal */}
          <button
            type="button"
            onClick={() => navigateTab('single')}
            className="inline-flex items-center gap-2.5 text-[#1E1D1B] whitespace-nowrap shrink-0 focus-visible:outline-none"
          >
            <CatSealSquare className="w-6 h-6 shrink-0" />
            <span className="font-serif text-lg font-semibold tracking-[0.12em]">
              {brandLabel}
            </span>
          </button>

          {/* Zone 2: Clean Single-Line Text Nav Links (Desktop, 5 items) */}
          <nav className="hidden md:flex items-center gap-7 text-sm">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTab(item.id)}
                  className={`relative py-4 transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'text-[#1E1D1B] font-medium'
                      : 'text-[#6A655D] hover:text-[#1E1D1B]'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#1E1D1B]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Language Switcher (简 / 繁 / 日) */}
          <div className="flex items-center gap-1.5 text-xs shrink-0">
            {(
              [
                { code: 'zh-CN', label: '简' },
                { code: 'zh-TW', label: '繁' },
                { code: 'ja-JP', label: '日' },
              ] as const
            ).map((opt, idx) => (
              <React.Fragment key={opt.code}>
                {idx > 0 && <span className="text-[#CFC7BA] select-none">/</span>}
                <button
                  type="button"
                  onClick={() => handleSelectLang(opt.code)}
                  className={`px-1.5 py-1 rounded transition-colors whitespace-nowrap ${
                    lang === opt.code
                      ? 'text-[#B25749] font-semibold'
                      : 'text-[#6A655D] hover:text-[#1E1D1B]'
                  }`}
                >
                  {opt.label}
                </button>
              </React.Fragment>
            ))}
          </div>
        </div>
      </header>

      {/* Optional Private-Order Announcement Bar (controlled from /admin) */}
      {siteSettings?.announcementText?.trim() && (
        <div className="bg-[#EFE9DC] border-b border-[#DFD9CE] px-4 py-2 text-center text-xs text-[#5C4934] no-print">
          {siteSettings.announcementText.trim()}
        </div>
      )}

      {/* Main Content Container */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-5 pb-24 md:pb-14 overflow-x-clip">
        {activeTab === 'single' && !hasGeneratedChart && (
          <div className="space-y-10">
            {/* Serene Original Song-Literary Hero + Twelve-Branch Moon Dial */}
            <HomeHeroPhilosophy
              lang={lang}
              brandName={brandLabel}
              settings={siteSettings}
              onStartReading={() => {
                document.getElementById('birth-intake-section')?.scrollIntoView({ behavior: 'smooth' });
              }}
              onGoCompat={() => navigateTab('compatibility')}
            />

            {/* 01 · 靜心起盤（主頁核心焦點：緊接首屏展開生辰起盤表單） */}
            <section id="birth-intake-section" className="space-y-5 pt-1 scroll-mt-20">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#DFD9CE] pb-5">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-3 text-xs text-[#8C7A62]">
                    <span className="font-mono tracking-widest">01</span>
                    <span className="w-8 h-px bg-[#C7B79E]" aria-hidden="true" />
                    <span>{t.singleHero.enSub.replace(/^0[12]\s*·\s*/, '')}</span>
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-serif font-semibold tracking-wide text-[#1E1D1B]">
                    {t.singleHero.title}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#6A655D] max-w-2xl leading-relaxed">
                    {t.singleHero.subtitle}
                  </p>
                </div>
              </div>

              <form
                onSubmit={handleSingleSubmit}
                className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 sm:p-7 space-y-6 shadow-[0_12px_34px_-24px_rgba(30,29,27,0.1)]"
              >
                <BirthInputFields
                  value={singleDraft}
                  onChange={(next) => {
                    formTouchedRef.current = true;
                    setSingleDraft(next);
                  }}
                  lang={lang}
                  t={t}
                  idPrefix="home-intake"
                />

                <div className="pt-3 border-t border-[#EDE8DF] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={handleOpenSampleChart}
                    className="text-xs text-[#7A6A55] hover:text-[#B25749] underline underline-offset-4 transition-colors text-left"
                  >
                    {t.singleHero.samplePreview} →
                  </button>

                  <button
                    type="submit"
                    className="w-full sm:w-auto h-12 px-8 rounded-xl bg-[#1E1D1B] text-[#FCFBF8] text-sm font-medium hover:bg-[#32302C] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap"
                  >
                    <span>{t.form.submitSingle}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                {/* Compact ShenSha Spirit Preview Strip merged quietly inside the bottom of the charting card */}
                <HomeSpiritGallery lang={lang} />
              </form>
            </section>

            {/* 02 · 觀象三境（原創文藝哲理長卷） */}
            <HomePhilosophyRows lang={lang} />

            {/* 03 · 問途隨緣（價格說明與 LINE / 微信掃碼滑塊） */}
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
            />

            {/* 04 · 觀象解惑（對應 FAQPage 結構化資料，提升 Google 搜尋摘要收錄） */}
            <HomeFaqSection lang={lang} />
          </div>
        )}

        {activeTab === 'single' && hasGeneratedChart && (
          <div className="space-y-6 pt-1">
            {/* Post-Submit Chart Reading Header */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#DFD9CE] pb-5">
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    setHasGeneratedChart(false);
                    setSingleFormOpen(false);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="inline-flex items-center gap-1.5 text-xs text-[#6A655D] hover:text-[#B25749] transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>{t.singleHero.backHome}</span>
                </button>
                <h1 className="text-2xl sm:text-3xl font-serif font-semibold tracking-wide text-[#1E1D1B]">
                  {t.singleHero.resultTitle}
                </h1>
                <p className="text-xs sm:text-sm text-[#6A655D]">
                  {t.singleHero.resultSubtitle}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between md:justify-end gap-2.5">
                <div className="text-xs text-[#6A655D] font-mono tabular-nums">
                  {singleChart.input.name || '命主'} · {singleChart.trueSolar.cityLabel} ·{' '}
                  {singleChart.solarDateText}
                </div>
                <button
                  type="button"
                  onClick={() => handleOpenBooking('master_report')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#B25749] text-[#FCFBF8] text-xs font-medium hover:bg-[#9B483B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <CalendarCheck2 className="w-3.5 h-3.5" />
                  <span>
                    {lang === 'ja-JP'
                      ? '命盤付き個別予約'
                      : lang === 'zh-TW'
                        ? '帶盤預約詳批'
                        : '带盘预约详批'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => openSharePoster()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#B25749] bg-[#FDECE9]/55 text-[#9A3327] text-xs font-medium hover:bg-[#B25749] hover:text-[#FCFBF8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>
                    {lang === 'ja-JP'
                      ? 'シェア画像を生成'
                      : lang === 'zh-TW'
                        ? '生成分享海報'
                        : '生成分享海报'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setSingleFormOpen((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1E1D1B] text-[#FCFBF8] text-xs font-medium hover:bg-[#32302C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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

            {/* Collapsible Re-Calculate Birth Drawer */}
            {singleFormOpen && (
              <form
                onSubmit={handleSingleSubmit}
                className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 sm:p-6 space-y-5"
              >
                <BirthInputFields
                  value={singleDraft}
                  onChange={setSingleDraft}
                  lang={lang}
                  t={t}
                  idPrefix="single-edit"
                />
                <div className="flex justify-end pt-1">
                  <button
                    type="submit"
                    className="w-full sm:w-auto px-7 py-2.5 rounded-lg bg-[#1E1D1B] text-[#FCFBF8] text-sm font-medium hover:bg-[#32302C] transition-colors"
                  >
                    {t.form.submitSingle}
                  </button>
                </div>
              </form>
            )}

            {/* Full-Width Wenzhen-Grade BaZi Pro Fine Chart + Spacious Ziwei 4x4 Palace Grid */}
            <div className="space-y-6">
              <BaziChartSection chart={singleChart} t={t} lang={lang} />
              <ZiweiGridSection chart={singleChart} t={t} lang={lang} />
            </div>

            {/* Split Row: Left 7 Cols Free 6-Dimension Quick Reading + Right 5 Cols Paid Master Detailed Report Unlock */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <section className="lg:col-span-7 bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 sm:p-6 flex flex-col justify-between space-y-5 print-card">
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
                      {singleChart.juniorReading.overviewLead}
                    </p>
                  </div>

                  {/* 6 Structured Panoramic Dimensions in Clean 2-Column Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {(
                      [
                        {
                          num: '壹',
                          title: lang === 'ja-JP' ? '気質と命宮の骨格' : lang === 'zh-CN' ? '性格底色与命身格局' : '性格底色與命身格局',
                          body: singleChart.juniorReading.corePortrait,
                        },
                        {
                          num: '貳',
                          title: lang === 'ja-JP' ? '仕事運と財の巡り' : lang === 'zh-CN' ? '事业发展与财富脉络' : '事業發展與財富脈絡',
                          body: singleChart.juniorReading.careerWealth,
                        },
                        {
                          num: '參',
                          title: lang === 'ja-JP' ? '恋愛観と人付き合いの温度' : lang === 'zh-CN' ? '感情模式与人际温度' : '感情模式與人際溫度',
                          body: singleChart.juniorReading.loveRelations,
                        },
                        {
                          num: '肆',
                          title: lang === 'ja-JP' ? '五行バランスと神煞の翻訳' : lang === 'zh-CN' ? '五行冷暖与神煞白话' : '五行冷暖與神煞白話',
                          body: singleChart.juniorReading.elementAndStars,
                        },
                        {
                          num: '伍',
                          title: lang === 'ja-JP' ? '現在の大運と今年のリズム' : lang === 'zh-CN' ? '当前大运与今岁节奏' : '當前大運與今歲節奏',
                          body: singleChart.juniorReading.timingRhythm,
                        },
                        {
                          num: '陸',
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
                        <p className="text-xs text-[#3F3C36] leading-[1.8]">{item.body}</p>
                      </article>
                    ))}
                  </div>

                  {/* Explicit BaZi × Ziwei Role Division & Tension Reconciliation */}
                  <div className="rounded-xl bg-[#FAF4EA]/85 border border-[#E5D7C1] px-4 py-3 text-xs text-[#4A4035] leading-[1.8]">
                    {singleChart.juniorReading.synergyNote}
                  </div>
                </div>

                {/* Next-Step Actions */}
                <div className="pt-3 border-t border-[#EDE8DF] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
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

                  <button
                    type="button"
                    onClick={() => navigateTab('compatibility')}
                    className="h-10 px-5 rounded-xl border border-[#CFC7BA] bg-[#FCFBF8] text-xs font-medium text-[#1E1D1B] hover:bg-[#F6F3EC] transition-colors whitespace-nowrap shrink-0"
                  >
                    {t.junior.ctaCompat}
                  </button>
                </div>
              </section>

              {/* Right 5 Cols: Master Detailed Report Paid Unlock Panel (Frosted Locked by Default) */}
              <div className="lg:col-span-5">
                <MasterPaywallCard
                  chart={singleChart}
                  lang={lang}
                  t={t}
                  settings={siteSettings}
                  onOpenConcierge={handleOpenConcierge}
                  onOpenBooking={handleOpenBooking}
                />
              </div>
            </div>

            {/* MBTI64-Inspired Shareable Cartoon Spirit Persona & 5-Dimension Spectrum Card (After Quick Reading) */}
            <ChartPersonaCard
              chart={singleChart}
              lang={lang}
              onAskConcierge={handleOpenConcierge}
              onOpenShare={(spiritId) => openSharePoster(spiritId)}
            />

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

            <ShareChartModal
              open={shareModalOpen}
              onClose={() => setShareModalOpen(false)}
              chart={singleChart}
              lang={lang}
              initialSpiritId={shareSpiritId}
            />
          </div>
        )}

        {activeTab === 'compatibility' && (
          <CompatibilityView
            inputA={compatA}
            inputB={compatB}
            relationType={relationType}
            result={compatResult}
            onUpdate={(a, b, rel) => {
              setCompatA(a);
              setCompatB(b);
              setRelationType(rel);
            }}
            onOpenConcierge={handleOpenConcierge}
            lang={lang}
            t={t}
          />
        )}

        {activeTab === 'daily' && (
          <div className="space-y-6 pt-2 w-full max-w-5xl mx-auto min-w-0">
            <header className="text-center space-y-2 max-w-2xl mx-auto">
              <div className="text-xs font-display tracking-[0.22em] text-[#8C7A62]">
                DAILY OMIKUJI · {lang === 'ja-JP' ? '今日の観象霊籤' : lang === 'zh-CN' ? '每日观象灵签' : '每日觀象靈籤'}
              </div>
              <h1 className="text-2xl sm:text-3xl font-serif font-semibold tracking-wide text-[#1E1D1B]">
                {lang === 'ja-JP'
                  ? '今日の干支おみくじ'
                  : lang === 'zh-CN'
                    ? '静心摇一签，观今日天时'
                    : '靜心搖一籤，觀今日天時'}
              </h1>
              <p className="text-xs sm:text-sm text-[#6A655D] leading-relaxed">
                {lang === 'ja-JP'
                  ? 'その日の干支暦と竹筒おみくじを合わせて、今日の過ごし方と小さな開運のヒントを受け取れます。'
                  : lang === 'zh-CN'
                    ? '依当日真实干支历法与宋式竹签，每天一抽，为当下的心情与行动校准温柔的节奏。'
                    : '依當日真實干支曆法與宋式竹籤，每天一抽，為當下的心情與行動校準溫柔的節奏。'}
              </p>
            </header>

            <DailyFortuneSection lang={lang} onAskAi={handleOpenConcierge} />

            {/* Calm Cross-Link Footer back to Personal & Dual Charting */}
            <div className="rounded-2xl bg-[#FCFBF8] border border-[#DFD9CE] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="font-serif text-base font-semibold text-[#1E1D1B]">
                  {lang === 'ja-JP'
                    ? 'より詳しく自分の運気の流れを観てみませんか？'
                    : lang === 'zh-CN'
                      ? '想结合自己的生辰看更细致的流年与合盘？'
                      : '想結合自己的生辰看更細緻的流年與合盤？'}
                </div>
                <div className="text-xs text-[#6A655D]">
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
                  className="h-10 px-5 rounded-xl bg-[#1E1D1B] text-[#FCFBF8] text-xs font-medium hover:bg-[#32302C] transition-colors whitespace-nowrap"
                >
                  {lang === 'ja-JP' ? '個人命盤へ' : lang === 'zh-CN' ? '去排个人命盘' : '去排個人命盤'}
                </button>
                <button
                  type="button"
                  onClick={() => navigateTab('compatibility')}
                  className="h-10 px-5 rounded-xl border border-[#CFC7BA] bg-[#FCFBF8] text-[#1E1D1B] text-xs font-medium hover:bg-[#F6F3EC] transition-colors whitespace-nowrap"
                >
                  {lang === 'ja-JP' ? '二人合盤へ' : lang === 'zh-CN' ? '去测双人合盘' : '去測雙人合盤'}
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'articles' && (
          <ArticlesView
            lang={lang}
            initialSlug={articleSlug}
            onSlugChange={handleArticleSlugChange}
            onNavigate={(tab) => navigateTab(tab)}
          />
        )}

        {activeTab === 'about' && (
          <AboutHubView t={t} onNavigate={(tab) => navigateTab(tab)} />
        )}
      </main>

      {/* Quiet Public Footer + Cultural Compliance Disclaimer */}
      <footer className="border-t border-[#DFD9CE] py-6 pb-20 md:pb-6 no-print">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-3 text-xs text-[#6A655D]">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <CatSealSquare className="w-5 h-5" />
              <span className="font-serif text-[#1E1D1B]">{brandLabel}</span>
              <span aria-hidden="true">·</span>
              <span>{brandSubLabel}</span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => navigateTab('links')}
                className="text-[#B25749] hover:underline transition-colors"
              >
                社群傳送門 (/{bioPage.slug || 'tokineko'})
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => navigateTab('admin')}
                className="text-[#9A9389] hover:text-[#1E1D1B] transition-colors"
              >
                站長入口
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              {siteSettings?.xiaohongshuUrl && (
                <a
                  href={siteSettings.xiaohongshuUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#1E1D1B] transition-colors"
                >
                  小紅書
                </a>
              )}
              {siteSettings?.douyinUrl && (
                <a
                  href={siteSettings.douyinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#1E1D1B] transition-colors"
                >
                  抖音
                </a>
              )}
              <a
                href={siteSettings?.threadsUrl || '#'}
                target={siteSettings?.threadsUrl ? '_blank' : undefined}
                rel="noopener noreferrer"
                onClick={(e) => {
                  if (!siteSettings?.threadsUrl) {
                    e.preventDefault();
                    navigateTab('about');
                  }
                }}
                className="inline-flex items-center gap-1 hover:text-[#1E1D1B] transition-colors"
              >
                <ThreadsIcon className="w-3.5 h-3.5" /> Threads
              </a>
              <a
                href={siteSettings?.instagramUrl || '#'}
                target={siteSettings?.instagramUrl ? '_blank' : undefined}
                rel="noopener noreferrer"
                onClick={(e) => {
                  if (!siteSettings?.instagramUrl) {
                    e.preventDefault();
                    navigateTab('about');
                  }
                }}
                className="inline-flex items-center gap-1 hover:text-[#1E1D1B] transition-colors"
              >
                <InstagramIcon className="w-3.5 h-3.5" /> Instagram
              </a>
              <a
                href={siteSettings?.xUrl || '#'}
                target={siteSettings?.xUrl ? '_blank' : undefined}
                rel="noopener noreferrer"
                onClick={(e) => {
                  if (!siteSettings?.xUrl) {
                    e.preventDefault();
                    navigateTab('about');
                  }
                }}
                className="inline-flex items-center gap-1 hover:text-[#1E1D1B] transition-colors"
              >
                <XSocialIcon className="w-3 h-3" /> X
              </a>
            </div>
          </div>

          <div className="pt-2 border-t border-[#E8E2D7] text-[11px] text-[#8C847A] leading-relaxed">
            {siteSettings?.disclaimerText?.trim() ||
              '本網站內容屬傳統民俗文化科普與自我探索參考，請理性看待，不構成醫療、心理諮商、法律或投資建議。'}
          </div>
        </div>
      </footer>

      {/* Mobile Thumb-Zone Bottom Tab Bar (5 pure public tabs) */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 h-14 bg-[#FCFBF8]/95 backdrop-blur-md border-t border-[#DFD9CE] grid grid-cols-5 no-print"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigateTab(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 transition-colors ${
                isActive ? 'text-[#B25749] font-medium' : 'text-[#6A655D]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="text-[10px] leading-none whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Chart-Attached Consultation Booking Modal */}
      <BookingConsultModal
        open={bookingModalOpen}
        onClose={() => setBookingModalOpen(false)}
        chart={hasGeneratedChart ? singleChart : null}
        defaultService={bookingService}
        lang={lang}
        settings={siteSettings}
      />

      {/* Floating Song Cinnabar Private-Order LINE/WeChat Receptionist Drawer */}
      <CatConcierge
        open={conciergeOpen}
        onToggle={setConciergeOpen}
        initialPrompt={conciergePrompt}
        onClearInitialPrompt={() => setConciergePrompt(undefined)}
        chart={singleChart}
        settings={siteSettings}
        lang={lang}
        t={t}
      />
    </div>
  );
}
