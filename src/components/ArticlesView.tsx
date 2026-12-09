import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Calendar, Search, Tag } from 'lucide-react';
import type { CmsArticle } from '../lib/cmsTypes';
import type { Lang } from '../lib/i18n';

interface ArticlesViewProps {
  lang: Lang;
  initialSlug?: string | null;
  onSlugChange?: (slug: string | null) => void;
  onNavigate: (tab: 'single' | 'compatibility' | 'master' | 'about') => void;
}

const COPY: Record<
  Lang,
  {
    eyebrow: string;
    title: string;
    subtitle: string;
    allLangs: string;
    searchPlaceholder: string;
    loading: string;
    empty: string;
    backToList: string;
    readMore: string;
    ctaHeading: string;
    ctaSub: string;
    ctaSingle: string;
    ctaCompat: string;
    aboutLink: string;
  }
> = {
  'zh-TW': {
    eyebrow: 'EDITORIAL & SEO KNOWLEDGE · 觀象專欄',
    title: '命理專欄與流年指南',
    subtitle: '深入淺出解析八字喜用、紫微斗數十二宮與真太陽時實戰心法，每篇文章均支援獨立搜尋引擎收錄',
    allLangs: '全部語系',
    searchPlaceholder: '搜尋文章標題或關鍵字…',
    loading: '正在讀取專欄文章…',
    empty: '目前沒有符合條件的文章，您可前往「後台管理」發布新文章。',
    backToList: '返回文章列表',
    readMore: '閱讀全文',
    ctaHeading: '讀完心法，不妨落筆看看自己的星圖',
    ctaSub: '支援台灣、港澳、大陸、日本與全球主要城市真太陽時精準校準',
    ctaSingle: '免費個人命盤排盤',
    ctaCompat: '測測雙人命盤契合度',
    aboutLink: '關於時猫觀象與社群入口',
  },
  'zh-CN': {
    eyebrow: 'EDITORIAL & SEO KNOWLEDGE · 观象专栏',
    title: '命理专栏与流年指南',
    subtitle: '深入浅出解析八字喜用、紫微斗数十二宫与真太阳时实战心法，每篇文章均支持独立搜索引擎收录',
    allLangs: '全部语系',
    searchPlaceholder: '搜索文章标题或关键词…',
    loading: '正在读取专栏文章…',
    empty: '目前没有符合条件的文章，您可前往「后台管理」发布新文章。',
    backToList: '返回文章列表',
    readMore: '阅读全文',
    ctaHeading: '读完心法，不妨落笔看看自己的星图',
    ctaSub: '支持大陆、台湾、港澳、日本与全球主要城市真太阳时精准校准',
    ctaSingle: '免费个人命盘排盘',
    ctaCompat: '测测双人命盘契合度',
    aboutLink: '关于時猫观象与社媒入口',
  },
  'ja-JP': {
    eyebrow: 'EDITORIAL & SEO COLUMN · 観象コラム',
    title: '四柱推命・紫微斗数コラム',
    subtitle: '真太陽時・五行バランス・相性診断・年運の読み解き方をわかりやすく解説する SEO 記事ライブラリ',
    allLangs: 'すべて',
    searchPlaceholder: 'タイトルやキーワードで検索…',
    loading: '記事を読み込んでいます…',
    empty: '該当する記事がまだありません。「管理画面」から記事を追加できます。',
    backToList: '記事一覧へ戻る',
    readMore: '続きを読む',
    ctaHeading: '読み終えたら、ご自身の星図を静かに開いてみる',
    ctaSub: '日本・台湾・海外主要都市の真太陽時補正に対応しています',
    ctaSingle: '無料・個人命盤を作成',
    ctaCompat: '二人の相性を診断する',
    aboutLink: '時猫観象について・SNS導線',
  },
};

function renderSafeArticleBlocks(content: string): React.ReactNode[] {
  const blocks = content
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  return blocks.map((block, idx) => {
    if (block.startsWith('## ')) {
      return (
        <h2
          key={idx}
          className="text-lg sm:text-xl font-serif font-semibold text-[#1E1D1B] pt-4 pb-1 border-b border-[#EDE8DF]"
        >
          {block.slice(3).trim()}
        </h2>
      );
    }
    if (block.startsWith('### ')) {
      return (
        <h3 key={idx} className="text-base sm:text-lg font-serif font-semibold text-[#1E1D1B] pt-2">
          {block.slice(4).trim()}
        </h3>
      );
    }
    const lines = block.split('\n');
    const isBulletList = lines.every((l) => l.trim().startsWith('- ') || l.trim().startsWith('• '));
    if (isBulletList) {
      return (
        <ul key={idx} className="list-disc pl-5 space-y-1.5 text-sm sm:text-base text-[#3F3C36] leading-relaxed">
          {lines.map((line, li) => (
            <li key={li}>{line.trim().replace(/^[-•]\s+/, '')}</li>
          ))}
        </ul>
      );
    }
    return (
      <p key={idx} className="text-sm sm:text-base text-[#3F3C36] leading-[1.85] whitespace-pre-line">
        {block}
      </p>
    );
  });
}

function estimateReadMinutes(text: string): number {
  return Math.max(1, Math.round(text.length / 320));
}

export function ArticlesView({
  lang,
  initialSlug,
  onSlugChange,
  onNavigate,
}: ArticlesViewProps) {
  const [articles, setArticles] = useState<CmsArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterLang, setFilterLang] = useState<'all' | Lang>('all');
  const [search, setSearch] = useState('');
  const [activeSlug, setActiveSlug] = useState<string | null>(initialSlug || null);

  const c = COPY[lang];

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetch('/api/articles')
      .then((r) => (r.ok ? r.json() : { articles: [] }))
      .then((data: { articles?: CmsArticle[] }) => {
        if (!cancelled) {
          setArticles(Array.isArray(data.articles) ? data.articles : []);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setArticles([]);
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (initialSlug !== undefined) {
      setActiveSlug(initialSlug);
    }
  }, [initialSlug]);

  const selectedArticle = useMemo(
    () => (activeSlug ? articles.find((a) => a.slug === activeSlug) || null : null),
    [articles, activeSlug]
  );

  useEffect(() => {
    if (selectedArticle) {
      document.title = selectedArticle.seoTitle || `${selectedArticle.title}｜時猫觀象`;
    } else {
      document.title = '時猫觀象 TOKINEKO｜八字 × 紫微斗數合參排盤';
    }
  }, [selectedArticle]);

  const openArticle = (slug: string) => {
    setActiveSlug(slug);
    onSlugChange?.(slug);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const closeArticle = () => {
    setActiveSlug(null);
    onSlugChange?.(null);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return articles.filter((a) => {
      if (filterLang !== 'all' && a.lang !== filterLang) return false;
      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        a.excerpt.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q) ||
        a.keywords.some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [articles, filterLang, search]);

  if (selectedArticle) {
    return (
      <article className="max-w-3xl mx-auto space-y-6">
        <button
          type="button"
          onClick={closeArticle}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6A655D] hover:text-[#1E1D1B] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{c.backToList}</span>
        </button>

        <div className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-6 sm:p-10 space-y-6">
          <header className="space-y-3 border-b border-[#EDE8DF] pb-6">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6A655D]">
              <span className="font-medium text-[#B25749]">{selectedArticle.category}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                <Calendar className="w-3.5 h-3.5 text-[#9A9389]" />
                {selectedArticle.updatedAt.slice(0, 10)}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <BookOpen className="w-3.5 h-3.5 text-[#9A9389]" />
                {estimateReadMinutes(selectedArticle.content)} min
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-[#9A9389]">{selectedArticle.lang}</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-serif font-semibold text-[#1E1D1B] leading-snug">
              {selectedArticle.title}
            </h1>

            {selectedArticle.excerpt && (
              <p className="text-sm sm:text-base text-[#6A655D] leading-relaxed">
                {selectedArticle.excerpt}
              </p>
            )}
          </header>

          {/* Safe React Block Renderer (No dangerouslySetInnerHTML) */}
          <div className="space-y-4">{renderSafeArticleBlocks(selectedArticle.content)}</div>

          {/* Keywords Footer */}
          {selectedArticle.keywords.length > 0 && (
            <div className="pt-6 border-t border-[#EDE8DF] flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[#6A655D]">
              <Tag className="w-3.5 h-3.5 text-[#9A9389]" />
              {selectedArticle.keywords.map((kw, i) => (
                <span key={i} className="text-[#4A463F]">
                  #{kw}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Conversion CTA Card */}
        <section className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-lg font-serif font-semibold text-[#1E1D1B]">{c.ctaHeading}</h2>
            <p className="text-xs sm:text-sm text-[#6A655D]">{c.ctaSub}</p>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('single')}
              className="h-10 px-4 rounded-xl bg-[#1E1D1B] text-[#FCFBF8] text-xs font-medium hover:bg-[#32302C] transition-colors whitespace-nowrap"
            >
              {c.ctaSingle}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('compatibility')}
              className="h-10 px-4 rounded-xl border border-[#CFC7BA] bg-[#F6F3EC] text-[#1E1D1B] text-xs font-medium hover:bg-[#EDE8DF] transition-colors whitespace-nowrap"
            >
              {c.ctaCompat}
            </button>
          </div>
        </section>
      </article>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#DFD9CE] pb-5">
        <div className="space-y-1">
          <div className="text-xs font-display tracking-[0.2em] text-[#9A9389]">{c.eyebrow}</div>
          <h1 className="text-2xl sm:text-3xl font-serif font-semibold text-[#1E1D1B]">{c.title}</h1>
          <p className="text-xs sm:text-sm text-[#6A655D] max-w-2xl">{c.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('about')}
          className="text-xs text-[#6A655D] hover:text-[#1E1D1B] underline underline-offset-4 whitespace-nowrap self-start md:self-end"
        >
          {c.aboutLink}
        </button>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-4 text-xs border-b sm:border-b-0 border-[#EDE8DF] pb-2 sm:pb-0">
          {(
            [
              { id: 'all', label: c.allLangs },
              { id: 'zh-CN', label: '简体' },
              { id: 'zh-TW', label: '繁體' },
              { id: 'ja-JP', label: '日本語' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setFilterLang(opt.id)}
              className={`pb-1 transition-colors whitespace-nowrap ${
                filterLang === opt.id
                  ? 'text-[#B25749] font-semibold border-b-2 border-[#B25749]'
                  : 'text-[#6A655D] hover:text-[#1E1D1B]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-3.5 h-3.5 text-[#9A9389] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={c.searchPlaceholder}
            className="w-full h-9 pl-9 pr-3 rounded-lg bg-[#FCFBF8] border border-[#DFD9CE] text-xs text-[#1E1D1B] placeholder:text-[#9A9389] focus:outline-none focus:border-[#1E1D1B]"
          />
        </div>
      </div>

      {/* Articles Grid */}
      {loading ? (
        <div className="py-12 text-center text-sm text-[#6A655D]">{c.loading}</div>
      ) : filtered.length === 0 ? (
        <div className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-10 text-center text-sm text-[#6A655D]">
          {c.empty}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((art) => (
            <article
              key={art.id}
              onClick={() => openArticle(art.slug)}
              className="group cursor-pointer bg-[#FCFBF8] border border-[#DFD9CE] hover:border-[#1E1D1B]/45 rounded-2xl p-5 sm:p-6 flex flex-col justify-between space-y-5 transition-colors"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-[#6A655D]">
                  <span className="font-medium text-[#B25749]">{art.category}</span>
                  <span className="font-mono tabular-nums text-[#9A9389]">
                    {art.updatedAt.slice(0, 10)} · {art.lang}
                  </span>
                </div>

                <h2 className="text-lg font-serif font-semibold text-[#1E1D1B] group-hover:text-[#B25749] transition-colors leading-snug">
                  {art.title}
                </h2>

                <p className="text-xs sm:text-sm text-[#6A655D] leading-relaxed line-clamp-3">
                  {art.excerpt}
                </p>
              </div>

              <div className="pt-3 border-t border-[#EDE8DF] flex items-center justify-between text-xs">
                <span className="text-[#9A9389] truncate max-w-[65%]">
                  {art.keywords.slice(0, 3).map((k) => `#${k}`).join(' ')}
                </span>
                <span className="inline-flex items-center gap-1 font-medium text-[#1E1D1B] group-hover:text-[#B25749] whitespace-nowrap">
                  <span>{c.readMore}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
