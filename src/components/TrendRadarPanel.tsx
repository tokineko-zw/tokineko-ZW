import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  ExternalLink,
  FilePenLine,
  Flame,
  Loader2,
  Radar,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  CmsArticle,
  TrendDomainKey,
  TrendPlatformKey,
  TrendReportRecord,
  TrendTopicItem,
} from '../lib/cmsTypes';
import type { Lang } from '../lib/i18n';

interface TrendRadarPanelProps {
  reports: TrendReportRecord[];
  loading: boolean;
  onScan: (payload: {
    domains: TrendDomainKey[];
    platforms: TrendPlatformKey[];
    lang: Lang;
    focusKeyword: string;
  }) => Promise<{ report?: TrendReportRecord; error?: string }>;
  onGenerateDraft: (payload: {
    reportId: string;
    topic: TrendTopicItem;
    lang: Lang;
  }) => Promise<{ article?: CmsArticle; error?: string }>;
  onDeleteReport: (id: string) => Promise<void>;
  onRefresh: () => void;
  onOpenDraftArticle: (articleId: string) => void;
}

const DOMAIN_OPTIONS: Array<{ id: TrendDomainKey; label: string; short: string }> = [
  { id: 'bazi', label: '八字命理', short: '八字' },
  { id: 'ziwei', label: '紫微斗數', short: '紫微' },
  { id: 'xiangshu', label: '相術（面相 / 手相）', short: '相術' },
  { id: 'annual', label: '流年與九運熱點', short: '流年' },
];

const PLATFORM_OPTIONS: Array<{ id: TrendPlatformKey; label: string }> = [
  { id: 'xiaohongshu', label: '小紅書' },
  { id: 'threads', label: 'Threads' },
  { id: 'youtube', label: 'YouTube' },
  { id: 'zhihu_dcard', label: '知乎 / Dcard' },
  { id: 'x', label: 'X (Twitter)' },
];

const DOMAIN_LABEL_MAP: Record<TrendDomainKey, string> = {
  bazi: '八字命理',
  ziwei: '紫微斗數',
  xiangshu: '相術面相手相',
  annual: '流年運勢',
};

function isSafeHttpUrl(url: string): boolean {
  return /^https?:\/\//i.test(url.trim());
}

function formatShortTime(iso: string): string {
  try {
    const d = new Date(iso);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  } catch {
    return iso.slice(0, 16);
  }
}

export function TrendRadarPanel({
  reports,
  loading,
  onScan,
  onGenerateDraft,
  onDeleteReport,
  onRefresh,
  onOpenDraftArticle,
}: TrendRadarPanelProps) {
  const [selectedDomains, setSelectedDomains] = useState<TrendDomainKey[]>([
    'bazi',
    'ziwei',
    'xiangshu',
    'annual',
  ]);
  const [selectedPlatforms, setSelectedPlatforms] = useState<TrendPlatformKey[]>([
    'xiaohongshu',
    'threads',
    'youtube',
    'zhihu_dcard',
  ]);
  const [reportLang, setReportLang] = useState<Lang>('zh-TW');
  const [focusKeyword, setFocusKeyword] = useState('');

  const [scanning, setScanning] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [noticeMsg, setNoticeMsg] = useState('');

  const [activeReportId, setActiveReportId] = useState<string | null>(null);
  const [domainFilter, setDomainFilter] = useState<'all' | TrendDomainKey>('all');
  const [draftingTopicId, setDraftingTopicId] = useState<string | null>(null);
  const [copiedTopicId, setCopiedTopicId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const activeReport = useMemo(() => {
    if (reports.length === 0) return null;
    if (activeReportId) {
      const found = reports.find((r) => r.id === activeReportId);
      if (found) return found;
    }
    return reports[0];
  }, [reports, activeReportId]);

  const filteredTopics = useMemo(() => {
    if (!activeReport) return [];
    if (domainFilter === 'all') return activeReport.topics;
    return activeReport.topics.filter((t) => t.domain === domainFilter);
  }, [activeReport, domainFilter]);

  const toggleDomain = (id: TrendDomainKey) => {
    setSelectedDomains((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((item) => item !== id) : prev;
      }
      return [...prev, id];
    });
  };

  const togglePlatform = (id: TrendPlatformKey) => {
    setSelectedPlatforms((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((item) => item !== id) : prev;
      }
      return [...prev, id];
    });
  };

  const handleRunScan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (scanning) return;
    setScanning(true);
    setErrorMsg('');
    setNoticeMsg('');
    try {
      const res = await onScan({
        domains: selectedDomains,
        platforms: selectedPlatforms,
        lang: reportLang,
        focusKeyword: focusKeyword.trim(),
      });
      if (res.error) {
        setErrorMsg(res.error);
      } else if (res.report) {
        setActiveReportId(res.report.id);
        setDomainFilter('all');
        setNoticeMsg(
          `已完成即時社媒掃描，共彙整 ${res.report.topics.length} 則爆款選題與 ${res.report.sources.length} 筆檢索來源。`
        );
      }
    } finally {
      setScanning(false);
    }
  };

  const handleDraftTopic = async (topic: TrendTopicItem) => {
    if (!activeReport || draftingTopicId) return;
    setDraftingTopicId(topic.id);
    setErrorMsg('');
    setNoticeMsg('');
    try {
      const res = await onGenerateDraft({
        reportId: activeReport.id,
        topic,
        lang: activeReport.lang,
      });
      if (res.error) {
        setErrorMsg(res.error);
      } else if (res.article) {
        setNoticeMsg(`已將《${res.article.title}》寫入文章草稿箱（含對照表格），可點擊「前往編輯草稿」審閱發布。`);
      }
    } finally {
      setDraftingTopicId(null);
    }
  };

  const handleCopyTitle = async (topic: TrendTopicItem) => {
    try {
      await navigator.clipboard.writeText(topic.sampleTitle || topic.title);
      setCopiedTopicId(topic.id);
      window.setTimeout(() => setCopiedTopicId(null), 1600);
    } catch {
      // Ignore clipboard restriction
    }
  };

  const handleConfirmDelete = async (id: string) => {
    await onDeleteReport(id);
    setConfirmDeleteId(null);
    if (activeReportId === id) {
      setActiveReportId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1">
          <div className="text-[11px] font-medium tracking-[0.14em] text-[#B25749]">
            社媒熱點採集 · LIVE SEARCH GROUNDING
          </div>
          <h1 className="text-xl sm:text-2xl font-serif font-semibold text-[#1E1D1B]">
            社媒爆款命理選題雷達
          </h1>
          <p className="text-xs text-[#6A655D]">
            即時檢索小紅書、Threads、YouTube、Dcard 等社群最火的八字、紫微斗數與面相手相相術話題，拆解爆紅切入點並一鍵生成帶表格的專欄草稿。
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="h-9 px-3.5 rounded-lg border border-[#DFD9CE] bg-[#FCFBF8] hover:border-[#1E1D1B]/40 text-xs text-[#4A463F] inline-flex items-center gap-1.5 self-start sm:self-auto whitespace-nowrap cursor-pointer disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>重新整理紀錄</span>
        </button>
      </div>

      {/* Scan Control Form */}
      <form
        onSubmit={handleRunScan}
        className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 space-y-4"
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Domain Selector */}
          <div className="space-y-2">
            <label className="text-xs font-medium text-[#4A463F] block">
              監測命理領域（可複選）
            </label>
            <div className="flex flex-wrap gap-1.5">
              {DOMAIN_OPTIONS.map((opt) => {
                const active = selectedDomains.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => toggleDomain(opt.id)}
                    className={`h-8 px-3 rounded-lg text-xs transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#1E1D1B] text-[#FCFBF8] font-medium'
                        : 'bg-[#F3EFE7] text-[#5C574F] hover:text-[#1E1D1B]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Platform Selector */}
          <div className="space-y-2">
            <label className="text-xs font-medium text-[#4A463F] block">
              優先追蹤社媒平台（可複選）
            </label>
            <div className="flex flex-wrap gap-1.5">
              {PLATFORM_OPTIONS.map((opt) => {
                const active = selectedPlatforms.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => togglePlatform(opt.id)}
                    className={`h-8 px-3 rounded-lg text-xs transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#B25749] text-[#FCFBF8] font-medium'
                        : 'bg-[#F3EFE7] text-[#5C574F] hover:text-[#1E1D1B]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Keyword + Language + Submit */}
        <div className="pt-2 border-t border-[#EDE8DF] flex flex-col md:flex-row md:items-end gap-3">
          <div className="flex-1 space-y-1.5">
            <label htmlFor="trend-focus-keyword" className="text-xs font-medium text-[#4A463F] block">
              聚焦關鍵詞（選填，留空則掃描全領域最火話題）
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#9A9389] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="trend-focus-keyword"
                type="text"
                value={focusKeyword}
                onChange={(e) => setFocusKeyword(e.target.value)}
                maxLength={60}
                placeholder="例如：丙午流年、夫妻宮化忌、手相川字掌、華蓋星、九運轉運…"
                className="w-full h-10 pl-8 pr-3 rounded-xl border border-[#DFD9CE] bg-[#F6F3EC]/60 text-xs text-[#1E1D1B] placeholder:text-[#9A9389] focus:outline-none focus:border-[#1E1D1B]"
              />
            </div>
          </div>

          <div className="w-full md:w-36 space-y-1.5">
            <label htmlFor="trend-lang" className="text-xs font-medium text-[#4A463F] block">
              分析報告語系
            </label>
            <select
              id="trend-lang"
              value={reportLang}
              onChange={(e) => setReportLang(e.target.value as Lang)}
              className="w-full h-10 px-3 rounded-xl border border-[#DFD9CE] bg-[#FCFBF8] text-xs text-[#1E1D1B] focus:outline-none focus:border-[#1E1D1B]"
            >
              <option value="zh-TW">繁體中文</option>
              <option value="zh-CN">簡體中文</option>
              <option value="ja-JP">日本語</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={scanning}
            className="h-10 px-5 rounded-xl bg-[#B25749] hover:bg-[#9C493C] disabled:opacity-65 text-[#FCFBF8] text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {scanning ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>即時全網檢索分析中…</span>
              </>
            ) : (
              <>
                <Radar className="w-4 h-4" />
                <span>立即全網掃描爆款</span>
              </>
            )}
          </button>
        </div>

        {/* Status / Error Feedback */}
        {errorMsg && (
          <div className="rounded-xl bg-[#FDEEEB] border border-[#E7C0B8] px-3.5 py-2.5 text-xs text-[#9C3D31] flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}
        {noticeMsg && !errorMsg && (
          <div className="rounded-xl bg-[#EEF5F0] border border-[#C6DEC9] px-3.5 py-2.5 text-xs text-[#2E5E44] flex items-start gap-2">
            <Check className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{noticeMsg}</span>
          </div>
        )}
      </form>

      {/* Main Content: Saved Report History + Active Report Detail */}
      {!activeReport ? (
        <div className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-10 text-center space-y-2.5">
          <Radar className="w-8 h-8 text-[#B25749]/75 mx-auto" />
          <h2 className="text-base font-serif font-semibold text-[#1E1D1B]">
            尚未建立社媒爆款分析報告
          </h2>
          <p className="text-xs text-[#6A655D] max-w-md mx-auto leading-relaxed">
            點擊上方「立即全網掃描爆款」，系統會透過即時搜尋檢索目前小紅書、Threads、YouTube、Dcard 上最熱門的八字、紫微斗數與相術文章，並自動整理出可直接轉寫為含表格草稿的選題清單。
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Active Report Main Column */}
          <div className="xl:col-span-9 space-y-5">
            {/* Executive Summary + Platform Pulses */}
            <section className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EDE8DF] pb-3">
                <div className="space-y-0.5">
                  <div className="text-xs text-[#6A655D] font-mono tabular-nums">
                    掃描時間：{formatShortTime(activeReport.createdAt)} · 共 {activeReport.topics.length} 則爆款選題 · {activeReport.sources.length} 筆來源引用
                    {activeReport.focusKeyword ? ` · 聚焦「${activeReport.focusKeyword}」` : ''}
                  </div>
                  <h2 className="text-base sm:text-lg font-serif font-semibold text-[#1E1D1B]">
                    本期社媒命理熱點總覽
                  </h2>
                </div>
              </div>

              {activeReport.executiveSummary && (
                <p className="text-sm text-[#35322D] leading-relaxed">
                  {activeReport.executiveSummary}
                </p>
              )}

              {activeReport.platformPulses.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
                  {activeReport.platformPulses.map((pulse, idx) => (
                    <div
                      key={`${pulse.platform}-${idx}`}
                      className="rounded-xl bg-[#F6F3EC]/85 border border-[#E7E0D4] p-3.5 space-y-1.5"
                    >
                      <div className="text-xs font-serif font-semibold text-[#1E1D1B]">
                        {pulse.platform}
                      </div>
                      <p className="text-xs text-[#4A463F] leading-relaxed">{pulse.highlight}</p>
                      {pulse.bestFormat && (
                        <div className="text-[11px] text-[#8C7A62] pt-1 border-t border-[#E6DFD2]">
                          高互動形式：{pulse.bestFormat}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Domain Filter Strip + Topics List */}
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setDomainFilter('all')}
                    className={`h-8 px-3 rounded-lg text-xs transition-colors cursor-pointer ${
                      domainFilter === 'all'
                        ? 'bg-[#1E1D1B] text-[#FCFBF8] font-medium'
                        : 'bg-[#FCFBF8] border border-[#DFD9CE] text-[#5C574F] hover:text-[#1E1D1B]'
                    }`}
                  >
                    全部 ({activeReport.topics.length})
                  </button>
                  {DOMAIN_OPTIONS.map((opt) => {
                    const count = activeReport.topics.filter((t) => t.domain === opt.id).length;
                    if (count === 0) return null;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setDomainFilter(opt.id)}
                        className={`h-8 px-3 rounded-lg text-xs transition-colors cursor-pointer ${
                          domainFilter === opt.id
                            ? 'bg-[#1E1D1B] text-[#FCFBF8] font-medium'
                            : 'bg-[#FCFBF8] border border-[#DFD9CE] text-[#5C574F] hover:text-[#1E1D1B]'
                        }`}
                      >
                        {opt.short} ({count})
                      </button>
                    );
                  })}
                </div>
                <span className="text-[11px] text-[#8A8277]">
                  點擊「一鍵生成文章草稿」將自動寫入含 Markdown 對照表的完整長文
                </span>
              </div>

              <div className="space-y-3">
                {filteredTopics.map((topic, idx) => {
                  const isDrafting = draftingTopicId === topic.id;
                  const isCopied = copiedTopicId === topic.id;
                  return (
                    <article
                      key={topic.id}
                      className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-4 sm:p-5 space-y-3"
                    >
                      {/* Unboxed Metadata Row */}
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex flex-wrap items-center gap-2 text-[#6A655D]">
                          <span className="font-mono tabular-nums text-[#9A9389]">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-[#B25749]">
                            {DOMAIN_LABEL_MAP[topic.domain]}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{topic.platform}</span>
                        </div>
                        <div className="inline-flex items-center gap-1 font-mono tabular-nums text-xs text-[#9C493C] font-medium">
                          <Flame className="w-3.5 h-3.5" />
                          <span>熱度 {topic.heatScore}/100</span>
                        </div>
                      </div>

                      {/* Topic Title & Recommended SEO Title */}
                      <div className="space-y-1">
                        <h3 className="text-base font-serif font-semibold text-[#1E1D1B] leading-snug">
                          {topic.title}
                        </h3>
                        {topic.sampleTitle && topic.sampleTitle !== topic.title && (
                          <div className="flex items-center gap-2 text-xs text-[#5C574F]">
                            <span>建議 SEO 標題：{topic.sampleTitle}</span>
                            <button
                              type="button"
                              onClick={() => handleCopyTitle(topic)}
                              className="inline-flex items-center gap-1 text-[11px] text-[#8C7A62] hover:text-[#1E1D1B] cursor-pointer shrink-0"
                            >
                              {isCopied ? (
                                <>
                                  <Check className="w-3 h-3 text-[#2E7D5B]" />
                                  <span>已複製</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3" />
                                  <span>複製標題</span>
                                </>
                              )}
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Analysis Grid */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                        <div className="rounded-xl bg-[#F6F3EC]/70 border border-[#EAE3D7] p-3 space-y-1">
                          <div className="text-[11px] font-medium text-[#8C7A62]">爆紅誘因與讀者痛點</div>
                          <p className="text-xs text-[#3F3B35] leading-relaxed">
                            {topic.viralHook || '社群高度討論的自我探索與避坑切入點。'}
                          </p>
                        </div>
                        <div className="rounded-xl bg-[#F6F3EC]/70 border border-[#EAE3D7] p-3 space-y-1">
                          <div className="text-[11px] font-medium text-[#B25749]">時猫觀象差異化切入與表格方向</div>
                          <p className="text-xs text-[#3F3B35] leading-relaxed">
                            {topic.contentAngle || '以溫柔理性的宋式科普口吻結合對照表格進行深度解析。'}
                          </p>
                        </div>
                      </div>

                      {/* Keywords + Actions Footer */}
                      <div className="pt-2 border-t border-[#EDE8DF] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-0.5 min-w-0">
                          {topic.targetKeywords.length > 0 && (
                            <div className="text-[11px] text-[#6A655D] truncate">
                              關鍵詞：{topic.targetKeywords.join(' · ')}
                            </div>
                          )}
                          {topic.sourceNote && (
                            <div className="text-[11px] text-[#8A8277] truncate">
                              觀察場景：{topic.sourceNote}
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {topic.draftArticleId ? (
                            <button
                              type="button"
                              onClick={() => onOpenDraftArticle(topic.draftArticleId!)}
                              className="h-9 px-3.5 rounded-lg bg-[#2E5E44] hover:bg-[#234A35] text-[#FCFBF8] text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                            >
                              <FilePenLine className="w-3.5 h-3.5" />
                              <span>前往編輯草稿 →</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleDraftTopic(topic)}
                              disabled={Boolean(draftingTopicId)}
                              className="h-9 px-3.5 rounded-lg bg-[#1E1D1B] hover:bg-[#B25749] disabled:opacity-60 text-[#FCFBF8] text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                            >
                              {isDrafting ? (
                                <>
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  <span>撰寫含表格草稿中…</span>
                                </>
                              ) : (
                                <>
                                  <Sparkles className="w-3.5 h-3.5" />
                                  <span>一鍵生成含表格草稿</span>
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>

            {/* Verified Google Search Grounding Sources */}
            {activeReport.sources.length > 0 && (
              <section className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-serif font-semibold text-[#1E1D1B]">
                    即時搜尋參考來源（Google Search Grounding）
                  </h3>
                  <span className="text-[11px] font-mono tabular-nums text-[#8A8277]">
                    {activeReport.sources.length} 筆連結
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {activeReport.sources
                    .filter((s) => isSafeHttpUrl(s.uri))
                    .map((src, idx) => (
                      <a
                        key={`${src.uri}-${idx}`}
                        href={src.uri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg border border-[#E8E2D7] bg-[#F6F3EC]/55 hover:border-[#1E1D1B]/40 px-3 py-2 flex items-center justify-between gap-2 text-xs text-[#4A463F] hover:text-[#1E1D1B] transition-colors"
                      >
                        <span className="truncate">{src.title}</span>
                        <ExternalLink className="w-3 h-3 shrink-0 text-[#9A9389]" />
                      </a>
                    ))}
                </div>
              </section>
            )}
          </div>

          {/* Right Sidebar: Saved Scan History */}
          <aside className="xl:col-span-3 bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-[#EDE8DF] pb-2.5">
              <h3 className="text-sm font-serif font-semibold text-[#1E1D1B]">歷史掃描紀錄</h3>
              <span className="text-[11px] font-mono tabular-nums text-[#8A8277]">
                {reports.length} 份
              </span>
            </div>

            <div className="space-y-2 max-h-[540px] overflow-y-auto pr-0.5">
              {reports.map((rep) => {
                const isSelected = activeReport?.id === rep.id;
                const confirming = confirmDeleteId === rep.id;
                return (
                  <div
                    key={rep.id}
                    className={`rounded-xl border p-3 transition-colors ${
                      isSelected
                        ? 'bg-[#F6F3EC] border-[#B25749]/65'
                        : 'bg-[#FCFBF8] border-[#EAE3D7] hover:border-[#CFC7BA]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setActiveReportId(rep.id);
                        setDomainFilter('all');
                      }}
                      className="w-full text-left space-y-1 cursor-pointer"
                    >
                      <div className="text-[11px] font-mono tabular-nums text-[#8A8277]">
                        {formatShortTime(rep.createdAt)}
                      </div>
                      <div className="text-xs font-medium text-[#1E1D1B] line-clamp-2">
                        {rep.focusKeyword
                          ? `聚焦：${rep.focusKeyword}`
                          : rep.domains.map((d) => DOMAIN_LABEL_MAP[d]).join(' / ')}
                      </div>
                      <div className="text-[11px] text-[#6A655D]">
                        {rep.topics.length} 則選題 · {rep.sources.length} 筆引用
                      </div>
                    </button>

                    <div className="pt-2 mt-2 border-t border-[#EAE3D7] flex justify-end">
                      {confirming ? (
                        <div className="flex items-center gap-2 text-[11px]">
                          <button
                            type="button"
                            onClick={() => handleConfirmDelete(rep.id)}
                            className="text-[#B25749] font-medium hover:underline cursor-pointer"
                          >
                            確認刪除
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="text-[#6A655D] hover:text-[#1E1D1B] cursor-pointer"
                          >
                            取消
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(rep.id)}
                          className="text-[11px] text-[#9A9389] hover:text-[#B25749] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>刪除</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
