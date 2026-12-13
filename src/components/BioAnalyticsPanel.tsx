import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Check,
  Copy,
  Eye,
  MousePointerClick,
  Percent,
  RefreshCw,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import type { BioAnalyticsData, BioPageConfig } from '../lib/cmsTypes';

interface BioAnalyticsPanelProps {
  analytics: BioAnalyticsData | null;
  bioPage: BioPageConfig;
  loading: boolean;
  onRefresh: () => void;
  onReset: () => void;
  onOpenPreview: () => void;
}

const SOURCE_LABELS: Record<string, string> = {
  threads: 'Threads',
  instagram: 'Instagram',
  x: 'X (Twitter)',
  xiaohongshu: '小紅書',
  douyin: '抖音',
  line: 'LINE',
  wechat: '微信 WeChat',
  google: 'Google 搜尋',
  direct: '直接訪問 / 書籤',
  other: '其他來源',
};

const TRACKABLE_CHANNELS = [
  { id: 'threads', label: 'Threads 簡介專用' },
  { id: 'instagram', label: 'Instagram Bio 專用' },
  { id: 'x', label: 'X (Twitter) 專用' },
  { id: 'xiaohongshu', label: '小紅書主頁專用' },
  { id: 'douyin', label: '抖音主頁專用' },
  { id: 'wechat', label: '微信公眾號 / 朋友圈專用' },
  { id: 'line', label: 'LINE 圖文選單專用' },
];

function formatCtr(clicks: number, views: number): string {
  if (views <= 0) return '0.0%';
  return `${((clicks / views) * 100).toFixed(1)}%`;
}

function getLast7Days(daily: BioAnalyticsData['daily']): { date: string; label: string; views: number; clicks: number }[] {
  const map = new Map(daily.map((d) => [d.date, d]));
  const result: { date: string; label: string; views: number; clicks: number }[] = [];
  for (let i = 6; i >= 0; i -= 1) {
    const dt = new Date();
    dt.setDate(dt.getDate() - i);
    const key = dt.toISOString().slice(0, 10);
    const hit = map.get(key);
    result.push({
      date: key,
      label: key.slice(5),
      views: hit?.views || 0,
      clicks: hit?.clicks || 0,
    });
  }
  return result;
}

export function BioAnalyticsPanel({
  analytics,
  bioPage,
  loading,
  onRefresh,
  onReset,
  onOpenPreview,
}: BioAnalyticsPanelProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [copiedChannel, setCopiedChannel] = useState<string | null>(null);

  const totalViews = analytics?.totalViews || 0;
  const totalClicks = analytics?.totalClicks || 0;
  const totalFortuneDraws = analytics?.totalFortuneDraws || 0;
  const overallCtr = formatCtr(totalClicks, totalViews);

  const last7Days = useMemo(
    () => getLast7Days(analytics?.daily || []),
    [analytics]
  );

  const maxDailyVal = useMemo(
    () => Math.max(1, ...last7Days.map((d) => Math.max(d.views, d.clicks))),
    [last7Days]
  );

  const linkRows = useMemo(() => {
    const linkStats = analytics?.links || {};
    return bioPage.links
      .map((item) => {
        const clicks = linkStats[item.id]?.clicks || 0;
        const lastClickedAt = linkStats[item.id]?.lastClickedAt || '';
        return {
          ...item,
          clicks,
          ctr: formatCtr(clicks, totalViews),
          pct: totalViews > 0 ? Math.min(100, (clicks / totalViews) * 100) : 0,
          lastClickedAt,
        };
      })
      .sort((a, b) => b.clicks - a.clicks);
  }, [analytics, bioPage.links, totalViews]);

  const sourceRows = useMemo(() => {
    const raw = analytics?.sources || {};
    return Object.entries(raw)
      .map(([key, val]) => ({
        key,
        label: SOURCE_LABELS[key] || key,
        views: val.views || 0,
        clicks: val.clicks || 0,
        ctr: formatCtr(val.clicks || 0, val.views || 0),
      }))
      .sort((a, b) => b.views - a.views);
  }, [analytics]);

  const slug = bioPage.slug || 'tokineko';

  const handleCopyChannelUrl = async (channelId: string) => {
    const url = `${window.location.origin}/${slug}?src=${channelId}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // Ignore
    }
    setCopiedChannel(channelId);
    window.setTimeout(() => setCopiedChannel(null), 1800);
  };

  return (
    <div className="space-y-6">
      {/* Header Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5">
        <div className="space-y-1">
          <div className="text-xs font-display tracking-[0.2em] text-[#9A9389]">
            FIRST-PARTY ANALYTICS · 無廣告自建數據觀測
          </div>
          <h2 className="text-lg font-serif font-semibold text-[#1E1D1B]">
            /{slug} 社群流量與按鈕點擊率觀測
          </h2>
          <p className="text-xs text-[#6A655D]">
            全程零第三方廣告腳本，即時統計每一頁瀏覽、各按鈕點擊率 (CTR) 與社群來源轉化。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 text-xs">
          <button
            type="button"
            onClick={onOpenPreview}
            className="h-9 px-3 rounded-lg bg-[#1E1D1B] text-[#FCFBF8] hover:bg-[#32302C] transition-colors"
          >
            前往 /{slug} 實測
          </button>
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="h-9 px-3 rounded-lg border border-[#DFD9CE] bg-[#F6F3EC] text-[#1E1D1B] hover:bg-[#EDE8DF] inline-flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>刷新數據</span>
          </button>
          {confirmReset ? (
            <button
              type="button"
              onClick={() => {
                onReset();
                setConfirmReset(false);
              }}
              className="h-9 px-3 rounded-lg bg-[#B25749] text-[#FCFBF8] font-medium"
            >
              確認歸零
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="h-9 px-3 rounded-lg border border-[#DFD9CE] text-[#6A655D] hover:text-[#B25749] inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>清空測試數據</span>
            </button>
          )}
        </div>
      </div>

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-[#6A655D]">
            <span>頁面總瀏覽量</span>
            <Eye className="w-4 h-4 text-[#9A9389]" />
          </div>
          <div className="text-3xl font-mono font-medium tabular-nums text-[#1E1D1B]">
            {totalViews}
          </div>
          <div className="text-[11px] text-[#9A9389]">/{slug} 累積造訪次數</div>
        </div>

        <div className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-[#6A655D]">
            <span>按鈕總點擊數</span>
            <MousePointerClick className="w-4 h-4 text-[#B25749]" />
          </div>
          <div className="text-3xl font-mono font-medium tabular-nums text-[#1E1D1B]">
            {totalClicks}
          </div>
          <div className="text-[11px] text-[#9A9389]">所有導流卡片點擊加總</div>
        </div>

        <div className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-[#6A655D]">
            <span>整體按鈕點擊率 (CTR)</span>
            <Percent className="w-4 h-4 text-[#6B8874]" />
          </div>
          <div className="text-3xl font-mono font-medium tabular-nums text-[#B25749]">
            {overallCtr}
          </div>
          <div className="text-[11px] text-[#9A9389]">點擊數 ÷ 瀏覽量</div>
        </div>

        <div className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-[#6A655D]">
            <span>頁內每日搖籤互動</span>
            <Sparkles className="w-4 h-4 text-[#A17D57]" />
          </div>
          <div className="text-3xl font-mono font-medium tabular-nums text-[#1E1D1B]">
            {totalFortuneDraws}
          </div>
          <div className="text-[11px] text-[#9A9389]">訪客留存互動次數</div>
        </div>
      </div>

      {/* Main 12-Col Analytics Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 Cols: Per-Button Clicks & CTR + 7-Day Trend */}
        <div className="lg:col-span-7 space-y-6">
          {/* Per-Button CTR Breakdown */}
          <section className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-baseline justify-between border-b border-[#EDE8DF] pb-3">
              <h3 className="text-base font-serif font-semibold text-[#1E1D1B]">
                各連結按鈕點擊率 (CTR) 排行
              </h3>
              <span className="text-xs text-[#9A9389]">按點擊數排序</span>
            </div>

            {linkRows.length === 0 ? (
              <p className="text-xs text-[#6A655D] py-4">尚未設定任何連結卡片。</p>
            ) : (
              <div className="space-y-4">
                {linkRows.map((row) => (
                  <div key={row.id} className="space-y-1.5">
                    <div className="flex items-baseline justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <span className="font-medium text-[#1E1D1B] truncate block">
                          {row.title}
                        </span>
                        <span className="text-[11px] text-[#9A9389]">
                          {row.enabled ? '顯示中' : '已隱藏'}
                          {row.featured ? ' · 主推卡' : ''}
                          {row.lastClickedAt ? ` · 最近點擊 ${row.lastClickedAt.slice(5, 16).replace('T', ' ')}` : ''}
                        </span>
                      </div>
                      <div className="text-right font-mono tabular-nums shrink-0">
                        <span className="font-semibold text-[#1E1D1B]">{row.clicks}</span>
                        <span className="text-[#9A9389] mx-1">次</span>
                        <span className="text-[#B25749] font-medium">({row.ctr})</span>
                      </div>
                    </div>
                    <div className="h-2 rounded-full bg-[#EDE8DF] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#B25749] transition-all duration-300"
                        style={{ width: `${Math.max(row.clicks > 0 ? 4 : 0, row.pct)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 7-Day Views & Clicks Bar Chart */}
          <section className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#EDE8DF] pb-3">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-[#6A655D]" />
                <h3 className="text-base font-serif font-semibold text-[#1E1D1B]">
                  近 7 日瀏覽量與點擊趨勢
                </h3>
              </div>
              <div className="flex items-center gap-3 text-[11px] text-[#6A655D]">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#CFC7BA] inline-block" /> 瀏覽
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#B25749] inline-block" /> 點擊
                </span>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-2 pt-2 items-end h-36">
              {last7Days.map((day) => {
                const viewH = Math.round((day.views / maxDailyVal) * 100);
                const clickH = Math.round((day.clicks / maxDailyVal) * 100);
                return (
                  <div key={day.date} className="flex flex-col items-center gap-1.5 h-full justify-end">
                    <div className="text-[10px] font-mono tabular-nums text-[#6A655D]">
                      {day.views}/{day.clicks}
                    </div>
                    <div className="w-full flex items-end justify-center gap-1 h-24">
                      <div
                        className="w-3 rounded-t bg-[#CFC7BA] transition-all"
                        style={{ height: `${Math.max(day.views > 0 ? 10 : 3, viewH)}%` }}
                        title={`${day.date} 瀏覽 ${day.views}`}
                      />
                      <div
                        className="w-3 rounded-t bg-[#B25749] transition-all"
                        style={{ height: `${Math.max(day.clicks > 0 ? 10 : 3, clickH)}%` }}
                        title={`${day.date} 點擊 ${day.clicks}`}
                      />
                    </div>
                    <div className="text-[10px] font-mono text-[#9A9389]">{day.label}</div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right 5 Cols: Social Source Breakdown + Platform Tracking Link Generator */}
        <div className="lg:col-span-5 space-y-6">
          {/* Social Traffic Sources */}
          <section className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="border-b border-[#EDE8DF] pb-3">
              <h3 className="text-base font-serif font-semibold text-[#1E1D1B]">
                社群平台來源觀測
              </h3>
              <p className="text-[11px] text-[#9A9389] mt-0.5">
                自動識別 Threads / IG / X / 小紅書 / LINE 導流效果
              </p>
            </div>

            {sourceRows.length === 0 ? (
              <p className="text-xs text-[#6A655D] py-3">
                目前尚無流量紀錄。您可以點右上方「前往 /{slug} 實測」並點擊任一按鈕，再回來按「刷新數據」立即查看變化。
              </p>
            ) : (
              <div className="divide-y divide-[#EDE8DF]">
                {sourceRows.map((src) => (
                  <div
                    key={src.key}
                    className="py-2.5 flex items-center justify-between text-xs"
                  >
                    <span className="font-medium text-[#1E1D1B]">{src.label}</span>
                    <div className="font-mono tabular-nums text-[#4A463F] space-x-3">
                      <span>{src.views} 覽</span>
                      <span>{src.clicks} 點</span>
                      <span className="text-[#B25749] font-medium">{src.ctr}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Social Icons & QR Copy Counts */}
            {analytics && Object.keys(analytics.socials).length > 0 && (
              <div className="pt-3 border-t border-[#EDE8DF] space-y-1.5">
                <div className="text-[11px] font-medium text-[#6A655D]">社群圖示與聯絡複製次數</div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-mono text-[#4A463F]">
                  {Object.entries(analytics.socials).map(([k, count]) => (
                    <span key={k}>
                      {k}: <strong className="text-[#1E1D1B]">{count}</strong>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Platform-Specific Tracking Link Generator */}
          <section className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 sm:p-6 space-y-3">
            <div className="border-b border-[#EDE8DF] pb-3">
              <h3 className="text-base font-serif font-semibold text-[#1E1D1B]">
                各社群專屬追蹤短鏈（零廣告）
              </h3>
              <p className="text-[11px] text-[#6A655D] mt-0.5">
                把對應網址貼到不同社群的個人簡介 (Bio)，系統會自動歸因每個平台的瀏覽量與點擊率。
              </p>
            </div>

            <div className="space-y-2">
              {TRACKABLE_CHANNELS.map((ch) => {
                const isCopied = copiedChannel === ch.id;
                return (
                  <div
                    key={ch.id}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#F6F3EC] border border-[#E5DFD5]"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-[#1E1D1B]">{ch.label}</div>
                      <div className="text-[11px] font-mono text-[#6A655D] truncate">
                        /{slug}?src={ch.id}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyChannelUrl(ch.id)}
                      className="h-8 px-2.5 rounded-lg bg-[#FCFBF8] border border-[#DFD9CE] hover:border-[#1E1D1B]/45 text-[11px] text-[#1E1D1B] inline-flex items-center gap-1 shrink-0"
                    >
                      {isCopied ? (
                        <Check className="w-3 h-3 text-[#6B8874]" />
                      ) : (
                        <Copy className="w-3 h-3 text-[#6A655D]" />
                      )}
                      <span>{isCopied ? '已複製' : '複製'}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
