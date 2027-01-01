import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Calendar, Search, Tag } from 'lucide-react';
import type { CmsArticle } from '../lib/cmsTypes';
import type { Lang } from '../lib/i18n';

interface ArticlesViewProps {
  lang: Lang;
  initialSlug?: string | null;
  onSlugChange?: (slug: string | null) => void;
  onNavigate: (tab: 'single' | 'compatibility' | 'master' | 'about' | 'links') => void;
  onOpenWiki?: () => void;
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
    aboutLink: '关于时猫观象',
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

function isSafeHref(url: string): boolean {
  const trimmed = url.trim();
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function renderInlineMarkdown(text: string, keyPrefix: string): React.ReactNode[] {
  // Matches [label](url), **bold**, `code`, ~~strike~~, *italic*, or bare https:// URLs via pure React nodes
  const tokenRegex =
    /\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*|`([^`]+)`|~~([^~]+)~~|\*([^*\n]+)\*|(https?:\/\/[^\s)）\]】。,，;；!?！？]+)/g;
  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let part = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    if (match[1] && match[2]) {
      const label = match[1];
      const href = match[2];
      if (isSafeHref(href)) {
        const isSameOrigin =
          typeof window !== 'undefined' && href.startsWith(window.location.origin);
        nodes.push(
          <a
            key={`${keyPrefix}-lnk-${part++}`}
            href={href}
            target={isSameOrigin || href.startsWith('/') ? undefined : '_blank'}
            rel={isSameOrigin || href.startsWith('/') ? undefined : 'noopener noreferrer'}
            className="text-[#B25749] underline underline-offset-4 hover:text-[#8E3F33] break-all transition-colors"
          >
            {label}
          </a>
        );
      } else {
        nodes.push(label);
      }
    } else if (match[3]) {
      nodes.push(
        <strong key={`${keyPrefix}-b-${part++}`} className="font-semibold text-[#1E1D1B]">
          {match[3]}
        </strong>
      );
    } else if (match[4]) {
      nodes.push(
        <code
          key={`${keyPrefix}-c-${part++}`}
          className="px-1.5 py-0.5 rounded bg-[#F0EAE0] text-[#7A3E33] font-mono text-[0.88em]"
        >
          {match[4]}
        </code>
      );
    } else if (match[5]) {
      nodes.push(
        <del key={`${keyPrefix}-s-${part++}`} className="text-[#8C847A] line-through">
          {match[5]}
        </del>
      );
    } else if (match[6]) {
      nodes.push(
        <em key={`${keyPrefix}-i-${part++}`} className="italic text-[#4A463F]">
          {match[6]}
        </em>
      );
    } else if (match[7]) {
      const bareUrl = match[7];
      if (isSafeHref(bareUrl)) {
        nodes.push(
          <a
            key={`${keyPrefix}-url-${part++}`}
            href={bareUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#B25749] underline underline-offset-4 hover:text-[#8E3F33] break-all transition-colors"
          >
            {bareUrl}
          </a>
        );
      } else {
        nodes.push(bareUrl);
      }
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes;
}

type TableAlign = 'left' | 'center' | 'right';

function splitTableRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  return trimmed.split('|').map((cell) => cell.trim());
}

function isTableSeparatorLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes('-')) return false;
  const cells = splitTableRow(trimmed);
  return cells.length >= 2 && cells.every((c) => /^:?-{2,}:?$/.test(c));
}

function parseTableAlignments(line: string): TableAlign[] {
  return splitTableRow(line).map((cell) => {
    const starts = cell.startsWith(':');
    const ends = cell.endsWith(':');
    if (starts && ends) return 'center';
    if (ends) return 'right';
    return 'left';
  });
}

function alignClass(align: TableAlign | undefined): string {
  if (align === 'center') return 'text-center';
  if (align === 'right') return 'text-right';
  return 'text-left';
}

interface ParsedArticleOutput {
  nodes: React.ReactNode[];
  toc: { id: string; text: string }[];
}

function renderSafeArticleBlocks(content: string, lang: Lang): ParsedArticleOutput {
  const rawLines = content.replace(/\r\n/g, '\n').split('\n');
  const nodes: React.ReactNode[] = [];
  const toc: { id: string; text: string }[] = [];

  let i = 0;
  let keyIdx = 0;

  while (i < rawLines.length) {
    const line = rawLines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Horizontal Rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      nodes.push(<hr key={keyIdx++} className="my-5 border-t border-[#E5DFD5]" />);
      i += 1;
      continue;
    }

    // Standalone Safe Image: ![caption](url)
    const imgMatch = trimmed.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/);
    if (imgMatch && isSafeHref(imgMatch[2])) {
      const alt = imgMatch[1].trim();
      const src = imgMatch[2].trim();
      const defaultAlt = lang === 'ja-JP' ? '記事の挿絵' : lang === 'zh-TW' ? '文章插圖' : '文章插图';
      nodes.push(
        <figure key={keyIdx++} className="my-4 space-y-2">
          <img
            decoding="async"
            src={src}
            alt={alt || defaultAlt}
            loading="lazy"
            referrerPolicy="no-referrer"
            className="w-full rounded-xl border border-[#DFD9CE] object-cover max-h-[420px]"
          />
          {alt && (
            <figcaption className="text-center text-xs text-[#8C847A]">{alt}</figcaption>
          )}
        </figure>
      );
      i += 1;
      continue;
    }

    // H2 Heading (collect into TOC)
    if (trimmed.startsWith('## ')) {
      const headingText = trimmed.slice(3).trim();
      const headingId = `sec-${toc.length + 1}`;
      toc.push({ id: headingId, text: headingText.replace(/\*\*/g, '') });
      nodes.push(
        <h2
          key={keyIdx++}
          id={headingId}
          className="scroll-mt-20 text-lg sm:text-xl font-serif font-semibold text-[#1E1D1B] pt-4 pb-1.5 border-b border-[#EDE8DF]"
        >
          {renderInlineMarkdown(headingText, `h2-${keyIdx}`)}
        </h2>
      );
      i += 1;
      continue;
    }

    // H3 Heading
    if (trimmed.startsWith('### ')) {
      nodes.push(
        <h3 key={keyIdx++} className="text-base sm:text-lg font-serif font-semibold text-[#1E1D1B] pt-2">
          {renderInlineMarkdown(trimmed.slice(4).trim(), `h3-${keyIdx}`)}
        </h3>
      );
      i += 1;
      continue;
    }

    // GFM Markdown Table (Header line + Separator line + Body rows)
    if (
      trimmed.includes('|') &&
      i + 1 < rawLines.length &&
      isTableSeparatorLine(rawLines[i + 1])
    ) {
      const headers = splitTableRow(trimmed);
      const alignments = parseTableAlignments(rawLines[i + 1]);
      i += 2;

      const bodyRows: string[][] = [];
      while (i < rawLines.length) {
        const rowLine = rawLines[i].trim();
        if (!rowLine || !rowLine.includes('|')) break;
        bodyRows.push(splitTableRow(rowLine));
        i += 1;
      }

      const tableKey = keyIdx++;
      nodes.push(
        <div
          key={tableKey}
          className="my-4 overflow-x-auto rounded-xl border border-[#DFD9CE] bg-[#FCFBF8]"
        >
          <table className="w-full border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-[#F6F3EC] border-b border-[#DFD9CE]">
                {headers.map((h, ci) => (
                  <th
                    key={ci}
                    className={`px-3.5 py-2.5 font-serif font-semibold text-[#1E1D1B] whitespace-nowrap ${alignClass(
                      alignments[ci]
                    )}`}
                  >
                    {renderInlineMarkdown(h, `th-${tableKey}-${ci}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDE8DF]">
              {bodyRows.map((row, ri) => (
                <tr key={ri} className="hover:bg-[#F6F3EC]/55 transition-colors">
                  {headers.map((_, ci) => (
                    <td
                      key={ci}
                      className={`px-3.5 py-2.5 text-[#3F3C36] leading-relaxed align-top ${alignClass(
                        alignments[ci]
                      )}`}
                    >
                      {renderInlineMarkdown(row[ci] ?? '', `td-${tableKey}-${ri}-${ci}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // Blockquote / Callout Box (> ...)
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < rawLines.length && rawLines[i].trim().startsWith('>')) {
        quoteLines.push(rawLines[i].trim().replace(/^>\s?/, ''));
        i += 1;
      }
      let calloutBadge: string | null = null;
      if (quoteLines[0] && /^\[!(TIP|NOTE|WARN|IMPORTANT)\]$/i.test(quoteLines[0].trim())) {
        const kind = quoteLines.shift()!.trim().toUpperCase();
        if (lang === 'ja-JP') {
          calloutBadge =
            kind === '[!TIP]'
              ? '観象ヒント'
              : kind === '[!WARN]'
                ? 'やさしい注意'
                : kind === '[!IMPORTANT]'
                  ? '重要ポイント'
                  : 'メモ';
        } else if (lang === 'zh-CN') {
          calloutBadge =
            kind === '[!TIP]'
              ? '观象贴士'
              : kind === '[!WARN]'
                ? '温柔提醒'
                : kind === '[!IMPORTANT]'
                  ? '核心要点'
                  : '注记';
        } else {
          calloutBadge =
            kind === '[!TIP]'
              ? '觀象貼士'
              : kind === '[!WARN]'
                ? '溫柔提醒'
                : kind === '[!IMPORTANT]'
                  ? '核心要點'
                  : '註記';
        }
      }
      const bqKey = keyIdx++;
      nodes.push(
        <blockquote
          key={bqKey}
          className="my-3 border-l-2 border-[#B25749]/70 px-4 py-3 text-xs sm:text-sm text-[#4A463F] bg-[#F6F3EC]/75 rounded-r-xl leading-relaxed space-y-1"
        >
          {calloutBadge && (
            <div className="text-[11px] font-serif font-semibold text-[#B25749]">
              {calloutBadge}
            </div>
          )}
          <div className="whitespace-pre-line">
            {renderInlineMarkdown(quoteLines.join('\n'), `bq-${bqKey}`)}
          </div>
        </blockquote>
      );
      continue;
    }

    // Bullet List (- / * / •)
    if (/^[-•*]\s+/.test(trimmed)) {
      const listItems: string[] = [];
      while (i < rawLines.length && /^[-•*]\s+/.test(rawLines[i].trim())) {
        listItems.push(rawLines[i].trim().replace(/^[-•*]\s+/, ''));
        i += 1;
      }
      const ulKey = keyIdx++;
      nodes.push(
        <ul
          key={ulKey}
          className="list-disc pl-5 space-y-1.5 text-sm sm:text-base text-[#3F3C36] leading-relaxed"
        >
          {listItems.map((item, li) => (
            <li key={li}>{renderInlineMarkdown(item, `ul-${ulKey}-${li}`)}</li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered List (1. / 1、)
    if (/^\d+[.、]\s+/.test(trimmed)) {
      const listItems: string[] = [];
      while (i < rawLines.length && /^\d+[.、]\s+/.test(rawLines[i].trim())) {
        listItems.push(rawLines[i].trim().replace(/^\d+[.、]\s+/, ''));
        i += 1;
      }
      const olKey = keyIdx++;
      nodes.push(
        <ol
          key={olKey}
          className="list-decimal pl-5 space-y-1.5 text-sm sm:text-base text-[#3F3C36] leading-relaxed"
        >
          {listItems.map((item, li) => (
            <li key={li}>{renderInlineMarkdown(item, `ol-${olKey}-${li}`)}</li>
          ))}
        </ol>
      );
      continue;
    }

    // Normal Paragraph (consume consecutive plain lines until blank line or next block syntax)
    const paraLines: string[] = [];
    while (i < rawLines.length) {
      const cur = rawLines[i].trim();
      if (
        !cur ||
        cur.startsWith('## ') ||
        cur.startsWith('### ') ||
        cur.startsWith('>') ||
        /^[-•*]\s+/.test(cur) ||
        /^\d+[.、]\s+/.test(cur) ||
        /^(-{3,}|\*{3,}|_{3,})$/.test(cur) ||
        /^!\[([^\]]*)\]\(([^)\s]+)\)$/.test(cur) ||
        (cur.includes('|') && i + 1 < rawLines.length && isTableSeparatorLine(rawLines[i + 1]))
      ) {
        break;
      }
      paraLines.push(rawLines[i]);
      i += 1;
    }
    const pKey = keyIdx++;
    nodes.push(
      <p key={pKey} className="text-sm sm:text-base text-[#3F3C36] leading-[1.85] whitespace-pre-line">
        {renderInlineMarkdown(paraLines.join('\n'), `p-${pKey}`)}
      </p>
    );
  }

  return { nodes, toc };
}

function estimateReadMinutes(text: string): number {
  return Math.max(1, Math.round(text.length / 320));
}

export function ArticlesView({
  lang,
  initialSlug,
  onSlugChange,
  onNavigate,
  onOpenWiki,
}: ArticlesViewProps) {
  const [articles, setArticles] = useState<CmsArticle[]>([]);
  const [loading, setLoading] = useState(true);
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
      const brandSuffix =
        lang === 'ja-JP' ? '時猫観象' : lang === 'zh-CN' ? '时猫观象' : '時猫觀象';
      document.title = selectedArticle.seoTitle || `${selectedArticle.title}｜${brandSuffix}`;
    } else {
      document.title =
        lang === 'ja-JP'
          ? '観象コラム｜時猫観象 TOKINEKO'
          : lang === 'zh-CN'
            ? '观象专栏｜时猫观象 TOKINEKO'
            : '觀象專欄｜時猫觀象 TOKINEKO';
    }
  }, [selectedArticle, lang]);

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
      // Strictly isolate each locale's column list so languages never mix
      if (a.lang !== lang) return false;
      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        a.excerpt.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q) ||
        a.keywords.some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [articles, lang, search]);

  if (selectedArticle) {
    const parsedArticle = renderSafeArticleBlocks(selectedArticle.content, lang);

    return (
      <article className="max-w-3xl mx-auto space-y-6">
        <button
          type="button"
          onClick={closeArticle}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#DDD4F6] hover:text-[#F5C96B] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{c.backToList}</span>
        </button>

        <div className="jade-scroll-card rounded-2xl p-6 sm:p-10 space-y-6">
          <header className="space-y-3 border-b border-[#E3D8C2] pb-6">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#635682]">
              <span className="font-semibold text-[#D9483B]">{selectedArticle.category}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                <Calendar className="w-3.5 h-3.5 text-[#8A7D9E]" />
                {selectedArticle.updatedAt.slice(0, 10)}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <BookOpen className="w-3.5 h-3.5 text-[#8A7D9E]" />
                {estimateReadMinutes(selectedArticle.content)} min
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-[#635682]">{selectedArticle.lang}</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-serif font-semibold text-[#1A0F33] leading-snug">
              {selectedArticle.title}
            </h1>

            {selectedArticle.excerpt && (
              <p className="text-sm sm:text-base text-[#4A3E66] leading-relaxed">
                {selectedArticle.excerpt}
              </p>
            )}
          </header>

          {/* Auto Table of Contents when article has 3+ sections */}
          {parsedArticle.toc.length >= 3 && (
            <nav
              aria-label="Article table of contents"
              className="rounded-xl bg-[#F1ECE1]/85 border border-[#DFD4BE] p-4 space-y-2"
            >
              <div className="text-[11px] font-serif font-semibold tracking-wider text-[#8A5A1E]">
                {lang === 'ja-JP' ? '目次' : lang === 'zh-TW' ? '本文目錄' : '本文目录'}
              </div>
              <ol className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-1 text-xs text-[#342754]">
                {parsedArticle.toc.map((item, idx) => (
                  <li key={item.id} className="truncate">
                    <a
                      href={`#${item.id}`}
                      onClick={(e) => {
                        e.preventDefault();
                        document.getElementById(item.id)?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="hover:text-[#D9483B] transition-colors"
                    >
                      <span className="font-mono text-[#635682] mr-1.5">0{idx + 1}.</span>
                      <span>{item.text}</span>
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          )}

          {/* Safe React Block Renderer (GFM Tables, Callouts, Lists, Links — No dangerouslySetInnerHTML) */}
          <div className="space-y-4">{parsedArticle.nodes}</div>

          {/* Keywords Footer */}
          {selectedArticle.keywords.length > 0 && (
            <div className="pt-6 border-t border-[#E3D8C2] flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[#635682]">
              <Tag className="w-3.5 h-3.5 text-[#8A7D9E]" />
              {selectedArticle.keywords.map((kw, i) => (
                <span key={i} className="text-[#4A3E66]">
                  #{kw}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Conversion CTA Card + Quiet End-of-Article Social Portal Link */}
        <section className="velvet-card rounded-2xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-lg font-serif font-semibold text-[#FAF7F2]">{c.ctaHeading}</h2>
              <p className="text-xs sm:text-sm text-[#CFC5EC]">{c.ctaSub}</p>
            </div>
            <div className="flex flex-wrap gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate('single')}
                className="btn-imperial-gold h-10 px-4 rounded-xl text-xs transition-all whitespace-nowrap cursor-pointer"
              >
                {c.ctaSingle}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('compatibility')}
                className="h-10 px-4 rounded-xl border border-[#A78BFA]/38 bg-[#24114E]/75 text-[#FAF7F2] text-xs font-medium hover:bg-[#3B1973] hover:border-[#E5C17B]/55 transition-colors whitespace-nowrap cursor-pointer"
              >
                {c.ctaCompat}
              </button>
            </div>
          </div>

          <div className="pt-3 border-t border-[#A78BFA]/22 flex flex-wrap items-center justify-between gap-2 text-xs text-[#B8ACD8]">
            <span>
              {lang === 'ja-JP'
                ? '日々の観象ノートやSNS・個別鑑定の窓口はこちら'
                : lang === 'zh-CN'
                  ? '想继续关注命理随笔、社媒更新或预约一对一定盘？'
                  : '想繼續關注命理隨筆、社群更新或預約一對一定盤？'}
            </span>
            <button
              type="button"
              onClick={() => onNavigate('links')}
              className="text-[#F5C96B] hover:underline underline-offset-4 font-medium whitespace-nowrap cursor-pointer"
            >
              {lang === 'ja-JP' ? '公式リンク集へ →' : lang === 'zh-CN' ? '前往社媒传送门 →' : '前往社群傳送門 →'}
            </button>
          </div>
        </section>
      </article>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#A78BFA]/22 pb-5">
        <div className="space-y-1">
          <div className="text-xs font-display tracking-[0.2em] text-[#F5C96B] font-semibold">{c.eyebrow}</div>
          <h1 className="text-2xl sm:text-3xl font-serif font-semibold text-[#FAF7F2]">{c.title}</h1>
          <p className="text-xs sm:text-sm text-[#DDD4F6] max-w-2xl">{c.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3 self-start md:self-end">
          {onOpenWiki && (
            <button
              type="button"
              onClick={onOpenWiki}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-[#24114E] border border-[#E5C17B]/45 text-xs font-medium text-[#F5C96B] hover:bg-[#34196D] transition-colors whitespace-nowrap cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>
                {lang === 'ja-JP'
                  ? '命理百科図鑑→'
                  : lang === 'zh-TW'
                    ? '命理百科圖鑑→'
                    : '命理百科图鉴→'}
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('about')}
            className="text-xs font-medium text-[#F5C96B] hover:text-[#F9D685] underline underline-offset-4 whitespace-nowrap cursor-pointer"
          >
            {c.aboutLink}
          </button>
        </div>
      </div>

      {/* Locale Scope Label & Search Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="text-xs text-[#B8ACD8]">
          {lang === 'ja-JP'
            ? '表示中の語系：日本語コラム（右上の「简 / 繁 / 日」から切替可能）'
            : lang === 'zh-TW'
              ? '目前顯示語系：繁體中文專欄（可由右上角「简 / 繁 / 日」切換）'
              : '当前显示语系：简体中文专栏（可由右上角「简 / 繁 / 日」切换）'}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-3.5 h-3.5 text-[#B8ACD8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={c.searchPlaceholder}
            className="w-full h-9 pl-9 pr-3 rounded-lg bg-[#180B36]/80 border border-[#A78BFA]/30 text-xs text-[#FAF7F2] placeholder:text-[#B8ACD8] focus:outline-none focus:border-[#E5C17B]"
          />
        </div>
      </div>

      {/* Articles Grid */}
      {loading ? (
        <div className="py-12 text-center text-sm text-[#CFC5EC]">{c.loading}</div>
      ) : filtered.length === 0 ? (
        <div className="velvet-card text-[#CFC5EC] rounded-2xl p-10 text-center text-sm">
          {c.empty}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((art) => (
            <article
              key={art.id}
              onClick={() => openArticle(art.slug)}
              className="group cursor-pointer velvet-card hover:border-[#E5C17B]/55 rounded-2xl p-5 sm:p-6 flex flex-col justify-between space-y-5 transition-colors"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-[#B8ACD8]">
                  <span className="font-semibold text-[#F5C96B]">{art.category}</span>
                  <span className="font-mono tabular-nums text-[#B8ACD8]">
                    {art.updatedAt.slice(0, 10)} · {art.lang}
                  </span>
                </div>

                <h2 className="text-lg font-serif font-semibold text-[#FAF7F2] group-hover:text-[#F5C96B] transition-colors leading-snug">
                  {art.title}
                </h2>

                <p className="text-xs sm:text-sm text-[#CFC5EC] leading-relaxed line-clamp-3">
                  {art.excerpt}
                </p>
              </div>

              <div className="pt-3 border-t border-[#A78BFA]/20 flex items-center justify-between text-xs">
                <span className="text-[#B8ACD8] truncate max-w-[65%]">
                  {art.keywords.slice(0, 3).map((k) => `#${k}`).join(' ')}
                </span>
                <span className="inline-flex items-center gap-1 font-medium text-[#FAF7F2] group-hover:text-[#F5C96B] whitespace-nowrap">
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
