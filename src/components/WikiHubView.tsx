import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  Search,
  Sparkles,
  Users,
} from 'lucide-react';
import { computeDualChart, needsBirthReview, type BirthInput } from '../lib/astroEngine';
import type { Lang } from '../lib/i18n';
import type { SavedProfileItem } from '../lib/memberClient';
import {
  WIKI_TOPICS,
  searchWikiTopics,
  checkTopicMatchInChart,
  getWikiTopicBySlug,
  type WikiCategory,
  type WikiTopicEntry,
} from '../lib/seoWikiTopics';

interface WikiHubViewProps {
  lang: Lang;
  initialSlug: string | null;
  onSlugChange: (slug: string | null) => void;
  primaryInput: BirthInput | null;
  savedProfiles?: SavedProfileItem[];
  onStartChartTool: (tool: WikiTopicEntry['recommendedTool'], presetInput?: BirthInput) => void;
  onOpenArticles: () => void;
}

const CATEGORY_ORDER: ('all' | WikiCategory)[] = ['all', 'shensha', 'tengod', 'ziwei', 'timing'];

function scrollToTop() {
  const reduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: 0, behavior: reduced ? 'instant' : 'smooth' });
}

export function WikiHubView({
  lang,
  initialSlug,
  onSlugChange,
  primaryInput,
  savedProfiles = [],
  onStartChartTool,
  onOpenArticles,
}: WikiHubViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<'all' | WikiCategory>('all');
  const [query, setQuery] = useState(() => typeof window === 'undefined' ? '' : new URLSearchParams(window.location.search).get('q') ?? '');
  const [checkerProfileId, setCheckerProfileId] = useState<string | null>(null);

  const activeTopic: WikiTopicEntry | null = useMemo(() => {
    if (!initialSlug) return null;
    return getWikiTopicBySlug(initialSlug) || null;
  }, [initialSlug]);

  // Sync browser tab title on client navigation
  useEffect(() => {
    if (activeTopic) {
      document.title = activeTopic.copy[lang].seoTitle;
    } else {
      document.title =
        lang === 'ja-JP'
          ? '命理百科図鑑 · 四柱推命神煞・紫微主星｜時猫観象'
          : lang === 'zh-CN'
            ? '命理百科图鉴 · 八字神煞、十神格局与紫微主星详解｜时猫观象'
            : '命理百科圖鑑 · 八字神煞、十神格局與紫微主星詳解｜時猫觀象';
    }
  }, [activeTopic, lang]);

  const checkerTargetInput: BirthInput | null = useMemo(() => {
    if (checkerProfileId) {
      const picked = savedProfiles.find((p) => p.id === checkerProfileId);
      if (picked) return picked.input;
    }
    return primaryInput;
  }, [checkerProfileId, savedProfiles, primaryInput]);

  const checkerLabel = useMemo(() => {
    if (checkerProfileId) {
      const picked = savedProfiles.find((p) => p.id === checkerProfileId);
      if (picked) return picked.label;
    }
    return checkerTargetInput?.name?.trim() || (lang === 'ja-JP' ? '現在の命盤' : lang === 'zh-CN' ? '当前命盘' : '當前命盤');
  }, [checkerProfileId, savedProfiles, checkerTargetInput, lang]);

  const liveMatch = useMemo(() => {
    if (!activeTopic || activeTopic.matchType === 'always_guide' || !checkerTargetInput || checkerTargetInput.unknownTime) return null;
    try {
      const chart = computeDualChart(checkerTargetInput, lang);
      if (needsBirthReview(chart)) return null;
      const match = checkTopicMatchInChart(activeTopic, chart, lang);
      return { chart, match };
    } catch {
      return null;
    }
  }, [activeTopic, checkerTargetInput, lang]);

  const ui =
    lang === 'ja-JP'
      ? {
          kicker: 'ENCYCLOPEDIA ARCHIVE · 命理百科図鑑',
          hubTitle: '四柱推命 × 紫微斗数 命理百科',
          hubLead:
            '通変星や紫微斗数の十四主星を身近な例で解説。五行の読み方や六爻の立卦も学べます。',
          searchPlaceholder: '星名やキーワードで検索（例：華蓋、七殺、紫微、真太陽時）',
          categories: {
            all: 'すべて',
            shensha: '八字神煞',
            tengod: '通変星・格局',
            ziwei: '紫微斗数',
            timing: '暦法・年運・占い',
          },
          backHub: '百科図鑑一覧に戻る',
          goArticles: '観象コラム記事も読む',
          classicLabel: '古典出典',
          strengthsTitle: '良い面・活かし方',
          cautionsTitle: '注意点・バランス調整',
          careerTitle: '仕事・適職',
          loveTitle: '恋愛・人間関係',
          wealthTitle: '財運・資産形成',
          faqTitle: 'よくある質問',
          relatedTitle: '関連トピック',
          checkerTitle: (name: string) => `命盤と照合 · ${name}`,
          checkerGuideTitle: 'ツールで試してみる',
          checkerMatched: (who: string, locs: string[]) =>
            `${who}の命盤での位置 · ${locs.join("・")}`,
          checkerNotMatched: (who: string) =>
            `${who}の命盤に該当する位置はありません。`,
          checkerEmpty:
            '出生情報を入力して命盤を開きましょう。',
          openChartBtn: '自分の完全な命盤を開く',
          startFreeBtn: '無料で生辰を入力して判定する',
          switchProfileLabel: '保存済み命盤で切替判定:',
          readEntry: '解説を読む',
          noResults: '一致する項目が見つかりませんでした。別のキーワードをお試しください。',
        }
      : lang === 'zh-CN'
        ? {
            kicker: 'ENCYCLOPEDIA ARCHIVE · 命理百科图鉴',
            hubTitle: '八字神煞 × 紫微主星 命理百科',
            hubLead:
              '从日常例子读懂十神、神煞和紫微十四主星。也可以跟着指南练习五行取用、六爻起卦和小六壬。',
            searchPlaceholder: '搜索星曜、格局或关键词（如：华盖、七杀、紫微、真太阳时）',
            categories: {
              all: '全部专题',
              shensha: '八字神煞',
              tengod: '十神格局',
              ziwei: '紫微斗数',
              timing: '历法、流年与占法',
            },
            backHub: '返回命理百科图鉴',
            goArticles: '前往观象深度专栏',
            classicLabel: '古籍出处',
            strengthsTitle: '正面显化 · 天赋优势',
            cautionsTitle: '盲点提醒 · 调和心法',
            careerTitle: '事业与赛道方向',
            loveTitle: '感情与人际温度',
            wealthTitle: '财富脉络与变现',
            faqTitle: '常见问答 FAQ',
            relatedTitle: '延伸阅读条目',
            checkerTitle: (name: string) => `对照命盘 · ${name}`,
            checkerGuideTitle: '结合工具练习',
            checkerMatched: (who: string, locs: string[]) =>
              `${who}的命盘 · ${locs.join("、")}`,
            checkerNotMatched: (who: string) =>
              `${who}的命盘中未找到对应位置。`,
            checkerEmpty:
              '输入出生资料，查看自己的命盘。',
            openChartBtn: '展开我的完整命盘',
            startFreeBtn: '免费排盘检测我的命盘',
            switchProfileLabel: '切换档案库命盘秒测：',
            readEntry: '阅读详解',
            noResults: '没有找到匹配的百科条目，试试更换关键词或切换分类。',
          }
        : {
            kicker: 'ENCYCLOPEDIA ARCHIVE · 命理百科圖鑑',
            hubTitle: '八字神煞 × 紫微主星 命理百科',
            hubLead:
              '從日常例子讀懂十神、神煞和紫微十四主星。也可以跟著指南練習五行取用、六爻起卦和小六壬。',
            searchPlaceholder: '搜尋星曜、格局或關鍵字（如：華蓋、七殺、紫微、真太陽時）',
            categories: {
              all: '全部專題',
              shensha: '八字神煞',
              tengod: '十神格局',
              ziwei: '紫微斗數',
              timing: '曆法、流年與占法',
            },
            backHub: '返回命理百科圖鑑',
            goArticles: '前往觀象深度專欄',
            classicLabel: '古籍出處',
            strengthsTitle: '正面顯化 · 天賦優勢',
            cautionsTitle: '盲點提醒 · 調和心法',
            careerTitle: '事業與賽道方向',
            loveTitle: '感情與人際溫度',
            wealthTitle: '財富脈絡與變現',
            faqTitle: '常見問答 FAQ',
            relatedTitle: '延伸閱讀條目',
            checkerTitle: (name: string) => `對照命盤 · ${name}`,
            checkerGuideTitle: '結合工具練習',
            checkerMatched: (who: string, locs: string[]) =>
              `${who}的命盤 · ${locs.join("、")}`,
            checkerNotMatched: (who: string) =>
              `${who}的命盤中未找到對應位置。`,
            checkerEmpty:
              '輸入出生資料，查看自己的命盤。',
            openChartBtn: '展開我的完整命盤',
            startFreeBtn: '免費排盤檢測我的命盤',
            switchProfileLabel: '切換檔案庫命盤秒測：',
            readEntry: '閱讀詳解',
            noResults: '沒有找到符合的百科條目，試試更換關鍵字或切換分類。',
          };

  const filteredTopics = useMemo(
    () => searchWikiTopics(query, selectedCategory, lang),
    [selectedCategory, query, lang]
  );

  // ==================== DETAIL VIEW (/wiki/:slug) ====================
  if (activeTopic) {
    const copy = activeTopic.copy[lang];
    const isGuide = activeTopic.matchType === 'always_guide';
    const guideButton = {
      'zh-CN': '打开相关工具',
      'zh-TW': '開啟相關工具',
      'ja-JP': '関連ツールを開く',
    }[lang];
    const guideTitles: Record<string, string[]> = {
      'true-solar-time': {
        'zh-CN': ['时柱与流年影响', '紫微宫位影响', '财库与长远影响'],
        'zh-TW': ['時柱與流年影響', '紫微宮位影響', '財庫與長遠影響'],
        'ja-JP': ['時柱と流年への影響', '紫微斗数の宮位への影響', '財帛宮と長期的な資産形成'],
      }[lang],
      'bingwu-2026': {
        'zh-CN': ['展示专业成果', '沟通与情绪', '现金流管理'],
        'zh-TW': ['展示專業成果', '溝通與情緒', '現金流管理'],
        'ja-JP': ['実績の伝え方', '感情と対話', '資金管理'],
      }[lang],
      'bazi-hehun': {
        'zh-CN': ['合作分工', '相处与互补', '共同发展'],
        'zh-TW': ['合作分工', '相處與互補', '共同發展'],
        'ja-JP': ['役割分担', '相性と五行の補完', '二人の成長'],
      }[lang],
    };
    const [careerTitle, loveTitle, wealthTitle] = (isGuide && guideTitles[activeTopic.slug])
      || [ui.careerTitle, ui.loveTitle, ui.wealthTitle];
    const relatedEntries = activeTopic.relatedSlugs
      .map((s) => getWikiTopicBySlug(s))
      .filter((x): x is WikiTopicEntry => Boolean(x));

    return (
      <div className="max-w-4xl mx-auto space-y-6 pt-2">
        {/* Clean Breadcrumb & Return Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              onSlugChange(null);
              scrollToTop();
            }}
            className="min-h-10 sm:min-h-9 inline-flex items-center gap-1.5 text-xs sm:text-sm text-[#DDD4F6] hover:text-[#F5C96B] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{ui.backHub}</span>
          </button>

          <div className="text-xs text-[#B8ACD8]">
            <span>{ui.categories[activeTopic.category]}</span>
            <span aria-hidden="true" className="mx-2 text-[#A78BFA]/45">·</span>
            <span>{activeTopic.rarityNote[lang]}</span>
          </div>
        </div>

        {/* Archival Warm Paper Main Essay Card */}
        <article className="jade-scroll-card rounded-2xl p-6 sm:p-9 space-y-7">
          {/* Editorial Header */}
          <header className="space-y-3 border-b border-[#DFD4BE] pb-6">
            <div className="text-xs font-medium text-[#8C6420]">
              <span>{ui.categories[activeTopic.category]}</span>
              <span aria-hidden="true" className="mx-2 text-[#C8BBA3]">·</span>
              <span>{activeTopic.rarityNote[lang]}</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-serif font-semibold text-[#1B1230] tracking-wide leading-tight text-balance">
              {copy.name}
            </h1>
            <p className="text-sm sm:text-base text-[#5A4E73] leading-relaxed">{copy.subtitle}</p>
          </header>

          {/* Plain-Language Overview */}
          <p className="text-[15px] sm:text-base text-[#281F3D] leading-[1.9] max-w-prose">
            {copy.plainSummary}
          </p>

          {/* Classical Text Citation (Hairline top/bottom dividers — no thick left accent border) */}
          <blockquote className="py-4 border-y border-[#DFD4BE] space-y-1.5">
            <div className="text-xs font-semibold tracking-[0.14em] text-[#8E6520]">
              {ui.classicLabel}
            </div>
            <p className="font-serif text-[15px] sm:text-base text-[#362852] leading-[1.85]">
              {copy.classicSource}
            </p>
          </blockquote>

          {/* Interactive Live Chart Hit-Checker Conversion Block */}
          <section className="rounded-xl bg-[#1C0E3A] text-[#FAF7F2] p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#F5C96B]">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>
                    {activeTopic.matchType === 'always_guide'
                      ? ui.checkerGuideTitle
                      : ui.checkerTitle(copy.name)}
                  </span>
                </div>
                {liveMatch && !isGuide ? (
                  <p className="text-xs sm:text-sm text-[#EDE6FF] leading-relaxed flex items-start gap-2">
                    {liveMatch.match.matched && (
                      <CheckCircle2 className="w-4 h-4 text-[#6BD3A7] shrink-0 mt-0.5" />
                    )}
                    <span>
                      {liveMatch.match.matched
                        ? ui.checkerMatched(checkerLabel, liveMatch.match.locations)
                        : ui.checkerNotMatched(checkerLabel)}
                      {activeTopic.matchType === 'tengod' && (
                        <span className="block mt-1 text-xs text-[#CFC5EC]">
                          {lang === 'ja-JP' ? '天干と蔵干の通変星を照合します。格局の判定には他の条件も必要です。'
                            : lang === 'zh-CN' ? '比对天干与藏干的十神。出现该十神，不代表格局成立。' : '比對天干與藏干的十神。出現該十神，不代表格局成立。'}
                        </span>
                      )}
                      {activeTopic.matchType === 'ziwei_star' && (
                        <span className="block mt-1 text-xs text-[#CFC5EC]">
                          {lang === 'ja-JP' ? '十二宮すべてを調べます。命宮にある場合だけが命宮の主星です。'
                            : lang === 'zh-CN' ? '这里查看全部十二宫。只有落在命宫，才称为坐命。' : '這裡查看全部十二宮。只有落在命宮，才稱為坐命。'}
                        </span>
                      )}
                    </span>
                  </p>
                ) : (
                  <p className="text-xs sm:text-sm text-[#CFC5EC] leading-relaxed">
                    {checkerTargetInput && !isGuide
                      ? lang === 'ja-JP' ? '照合できません。出生時刻と場所を確認してください。'
                        : lang === 'zh-CN' ? '暂时无法比对，请确认出生时间和地点。' : '暫時無法比對，請確認出生時間和地點。'
                      : isGuide ? copy.subtitle : ui.checkerEmpty}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() =>
                  onStartChartTool(
                    activeTopic.recommendedTool,
                    activeTopic.recommendedTool === 'liuyao' || activeTopic.recommendedTool === 'explore' ? undefined : checkerTargetInput || undefined
                  )
                }
                className="btn-imperial-gold h-11 px-5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Compass className="w-4 h-4" />
                <span>{isGuide ? guideButton : checkerTargetInput ? ui.openChartBtn : ui.startFreeBtn}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {savedProfiles.length > 0 && !isGuide && (
              <div className="pt-3 border-t border-[#A78BFA]/20 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 text-xs text-[#B8ACD8]">
                  <Users className="w-3.5 h-3.5 text-[#F5C96B]" />
                  {ui.switchProfileLabel}
                </span>
                {savedProfiles.slice(0, 8).map((p) => {
                  const isActive = checkerProfileId === p.id || (!checkerProfileId && p.isSelf);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setCheckerProfileId(p.id)}
                      className={`min-h-10 sm:min-h-9 px-3 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#F0B94B] text-[#140828] font-semibold'
                          : 'bg-[#2A1657] text-[#DDD4F6] hover:bg-[#381E73]'
                      }`}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Strengths vs Cautions 2-Column Split */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-1">
            <div className="space-y-3 border-t border-[#DFD4BE] pt-4">
              <h2 className="text-base font-serif font-semibold text-[#1B1230]">
                {ui.strengthsTitle}
              </h2>
              <ul className="space-y-2.5 text-sm sm:text-[15px] text-[#382E50] leading-[1.75]">
                {copy.strengths.map((line, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-[#2D7A58] font-semibold shrink-0 tabular-nums">0{i + 1}.</span>
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-3 border-t border-[#DFD4BE] pt-4">
              <h2 className="text-base font-serif font-semibold text-[#1B1230]">
                {ui.cautionsTitle}
              </h2>
              <ul className="space-y-2.5 text-sm sm:text-[15px] text-[#382E50] leading-[1.75]">
                {copy.cautions.map((line, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-[#B25749] font-semibold shrink-0 tabular-nums">0{i + 1}.</span>
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* 3-Domain Career / Love / Wealth Reading */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 border-t border-[#DFD4BE] pt-6">
            <div className="space-y-1.5">
              <h3 className="text-sm sm:text-[15px] font-serif font-semibold text-[#1B1230]">{careerTitle}</h3>
              <p className="text-sm text-[#453B5E] leading-[1.85]">{copy.career}</p>
            </div>
            <div className="space-y-1.5">
              <h3 className="text-sm sm:text-[15px] font-serif font-semibold text-[#1B1230]">{loveTitle}</h3>
              <p className="text-sm text-[#453B5E] leading-[1.85]">{copy.love}</p>
            </div>
            <div className="space-y-1.5">
              <h3 className="text-sm sm:text-[15px] font-serif font-semibold text-[#1B1230]">{wealthTitle}</h3>
              <p className="text-sm text-[#453B5E] leading-[1.85]">{copy.wealth}</p>
            </div>
          </div>

          {/* Structured FAQ Block */}
          {copy.faqs.length > 0 && (
            <section className="border-t border-[#DFD4BE] pt-6 space-y-4">
              <h2 className="text-base sm:text-lg font-serif font-semibold text-[#1B1230]">
                {ui.faqTitle}
              </h2>
              <div className="divide-y divide-[#E7DEC9]">
                {copy.faqs.map((faq, idx) => (
                  <div key={idx} className="py-3.5 first:pt-0 last:pb-0 space-y-1.5">
                    <h3 className="text-sm sm:text-[15px] font-serif font-semibold text-[#23183C]">{faq.q}</h3>
                    <p className="text-sm text-[#4A4063] leading-[1.85]">{faq.a}</p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </article>

        {/* Related Topics Internal Link Mesh */}
        {relatedEntries.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-base font-serif font-semibold text-[#FAF7F2]">
              {ui.relatedTitle}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {relatedEntries.map((rel) => {
                const rc = rel.copy[lang];
                return (
                  <button
                    key={rel.slug}
                    type="button"
                    onClick={() => {
                      onSlugChange(rel.slug);
                      scrollToTop();
                    }}
                    className="velvet-card rounded-xl p-4 text-left space-y-1.5 hover:border-[#F5C96B]/60 transition-colors cursor-pointer"
                  >
                    <div className="text-xs text-[#E5C17B]">
                      {ui.categories[rel.category]} · {rel.rarityNote[lang]}
                    </div>
                    <div className="font-serif text-base font-semibold text-[#FAF7F2]">
                      {rc.name}
                    </div>
                    <p className="text-xs text-[#CFC5EC] line-clamp-2 leading-relaxed">
                      {rc.subtitle}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>
        )}
      </div>
    );
  }

  // ==================== HUB INDEX VIEW (/wiki) ====================
  return (
    <div className="space-y-8 pt-2">
      <header className="space-y-3 border-b border-[#A78BFA]/22 pb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs font-display tracking-[0.2em] text-[#F5C96B]">
            {ui.kicker}
          </div>
          <button
            type="button"
            onClick={onOpenArticles}
            className="inline-flex items-center gap-1.5 text-xs text-[#DDD4F6] hover:text-[#F5C96B] transition-colors cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>{ui.goArticles}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
        <h1 className="text-2xl sm:text-4xl font-serif font-semibold text-[#FAF7F2] tracking-wide text-balance">
          {ui.hubTitle}
        </h1>
        <p className="text-xs sm:text-sm text-[#CFC5EC] max-w-3xl leading-relaxed">
          {ui.hubLead}
        </p>
      </header>

      {/* Search + Interactive Segmented Category Filter */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-nowrap overflow-x-auto md:flex-wrap items-center gap-1.5 p-1 rounded-xl bg-[#170A33]/85 border border-[#A78BFA]/25 ziwei-scroll-thin">
          {CATEGORY_ORDER.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                aria-pressed={active}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`min-h-10 sm:min-h-9 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#F0B94B] text-[#140828] font-semibold'
                    : 'text-[#CFC5EC] hover:text-[#FAF7F2]'
                }`}
              >
                {ui.categories[cat]} · {cat === 'all' ? WIKI_TOPICS.length : WIKI_TOPICS.filter(t => t.category === cat).length}
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-[#B8ACD8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label={ui.searchPlaceholder}
            placeholder={ui.searchPlaceholder}
            className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-[#170A33]/85 border border-[#A78BFA]/30 text-sm sm:text-xs text-[#FAF7F2] placeholder:text-[#9F92C2] focus:outline-none focus:border-[#F5C96B]"
          />
        </div>
      </div>

      {(query.trim() || selectedCategory !== 'all') && (
        <div className="flex items-center justify-between text-sm text-[#CFC5EC]">
          <span role="status">{filteredTopics.length}{lang === 'ja-JP' ? ' 件' : ' 篇'}</span>
          <button type="button" className="min-h-10 px-2 inline-flex items-center text-[#EAD4AC] hover:underline cursor-pointer"
            onClick={() => { setQuery(''); setSelectedCategory('all'); }}>
            {lang === 'ja-JP' ? '条件をクリア' : lang === 'zh-CN' ? '清除筛选' : '清除篩選'}
          </button>
        </div>
      )}

      {/* Encyclopedia Index Grid */}
      {filteredTopics.length === 0 ? (
        <div className="velvet-card rounded-2xl p-10 text-center text-sm text-[#CFC5EC]">
          {ui.noResults}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredTopics.map((item) => {
            const c = item.copy[lang];
            return (
              <button
                key={item.slug}
                type="button"
                onClick={() => {
                  onSlugChange(item.slug);
                  scrollToTop();
                }}
                className="group velvet-card rounded-2xl p-5 text-left flex flex-col justify-between gap-4 hover:border-[#F5C96B]/60 transition-all cursor-pointer"
              >
                <div className="space-y-2.5">
                  <div className="text-xs text-[#E5C17B]">
                    <span>{ui.categories[item.category]}</span>
                    <span aria-hidden="true" className="mx-1.5 text-[#A78BFA]/50">·</span>
                    <span className="text-[#C7BBE8]">{item.rarityNote[lang]}</span>
                  </div>
                  <h2 className="text-lg font-serif font-semibold text-[#FAF7F2] group-hover:text-[#F5C96B] transition-colors">
                    {c.name}
                  </h2>
                  <p className="text-xs text-[#D5CBEF] leading-relaxed line-clamp-2">
                    {c.subtitle}
                  </p>
                  <p className="text-xs text-[#ABA0CC] leading-relaxed line-clamp-3">
                    {c.plainSummary}
                  </p>
                </div>

                <div className="pt-3 border-t border-[#A78BFA]/18 flex items-center justify-between text-xs font-medium text-[#F5C96B]">
                  <span>{ui.readEntry}</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
