import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  RefreshCw,
  Trash2,
  CalendarCheck2,
  Bell,
  Search,
  Save,
  Sparkles,
} from 'lucide-react';
import type {
  BookingServiceType,
  BookingStatus,
  ConsultationBooking,
} from '../lib/cmsTypes';

interface BookingsAdminPanelProps {
  bookings: ConsultationBooking[];
  loading: boolean;
  bookingWebhookConfigured?: boolean;
  onUpdate: (id: string, patch: { status?: BookingStatus; adminNote?: string }) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onRefresh: () => void;
  onGoAgent: () => void;
}

const SERVICE_LABELS: Record<BookingServiceType, string> = {
  master_report: '三年大師詳批',
  rectify_hour: '反推定盤',
  annual_consult: '1對1事業感情諮詢',
  compat_deep: '雙人合盤深讀',
};

const CHANNEL_LABELS: Record<string, string> = {
  wechat: '微信',
  line: 'LINE',
  email: 'Email',
};

const STATUS_META: Record<BookingStatus, { label: string; color: string }> = {
  new: { label: '待跟進', color: 'text-[#B25749]' },
  contacted: { label: '已聯繫', color: 'text-[#7A5D3A]' },
  completed: { label: '已完成', color: 'text-[#2E7D5B]' },
  archived: { label: '已歸檔', color: 'text-[#8C847A]' },
};

export function BookingsAdminPanel({
  bookings,
  loading,
  bookingWebhookConfigured,
  onUpdate,
  onDelete,
  onRefresh,
  onGoAgent,
}: BookingsAdminPanelProps) {
  const [filterStatus, setFilterStatus] = useState<'all' | BookingStatus>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const counts = useMemo(() => {
    const map = { all: bookings.length, new: 0, contacted: 0, completed: 0, archived: 0 };
    for (const b of bookings) {
      map[b.status] = (map[b.status] || 0) + 1;
    }
    return map;
  }, [bookings]);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return bookings.filter((b) => {
      if (filterStatus !== 'all' && b.status !== filterStatus) return false;
      if (!q) return true;
      return (
        b.referenceCode.toLowerCase().includes(q) ||
        b.name.toLowerCase().includes(q) ||
        b.contactValue.toLowerCase().includes(q) ||
        b.question.toLowerCase().includes(q) ||
        (b.chartSnapshot?.pillarsText || '').toLowerCase().includes(q)
      );
    });
  }, [bookings, filterStatus, searchTerm]);

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Ignore clipboard failures
    }
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1800);
  };

  const handleSaveNote = async (booking: ConsultationBooking) => {
    const nextNote = noteDrafts[booking.id] ?? booking.adminNote;
    setSavingId(booking.id);
    try {
      await onUpdate(booking.id, { adminNote: nextNote });
    } finally {
      setSavingId(null);
    }
  };

  const handleStatusChange = async (id: string, status: BookingStatus) => {
    setSavingId(id);
    try {
      await onUpdate(id, { status });
    } finally {
      setSavingId(null);
    }
  };

  const buildFullCopySummary = (b: ConsultationBooking): string => {
    const lines = [
      `【時猫觀象預約單】${b.referenceCode}`,
      `客戶：${b.name}｜${CHANNEL_LABELS[b.contactChannel] || b.contactChannel}：${b.contactValue}`,
      `項目：${SERVICE_LABELS[b.serviceType] || b.serviceType}`,
      b.question ? `問題：${b.question}` : '',
      b.chartSnapshot ? `\n${b.chartSnapshot.promptSummary}` : '\n（未附帶命盤資料）',
    ];
    return lines.filter(Boolean).join('\n');
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-serif font-semibold text-[#1E1D1B]">客戶帶盤預約單</h1>
          <p className="text-xs text-[#6A655D] mt-1">
            訪客於排盤後一鍵提交的諮詢需求，系統已於伺服器端核驗並自動附帶完整真太陽時八字與紫微快照。
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onGoAgent}
            className="h-9 px-3 rounded-lg border border-[#DFD9CE] bg-[#FCFBF8] text-xs text-[#4A463F] hover:text-[#1E1D1B] inline-flex items-center gap-1.5"
          >
            <Bell className={`w-3.5 h-3.5 ${bookingWebhookConfigured ? 'text-[#2E7D5B]' : 'text-[#9A9389]'}`} />
            <span>{bookingWebhookConfigured ? 'n8n 即時通知已啟用' : '設定 n8n 即時通知'}</span>
          </button>
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="h-9 px-3.5 rounded-lg bg-[#1E1D1B] text-[#FCFBF8] text-xs font-medium hover:bg-[#32302C] inline-flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>重新整理</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-xl p-4">
          <div className="text-xs text-[#6A655D]">全部預約</div>
          <div className="text-2xl font-mono font-semibold text-[#1E1D1B] mt-1">{counts.all}</div>
        </div>
        <div className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-xl p-4">
          <div className="text-xs text-[#B25749]">待跟進（新預約）</div>
          <div className="text-2xl font-mono font-semibold text-[#B25749] mt-1">{counts.new}</div>
        </div>
        <div className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-xl p-4">
          <div className="text-xs text-[#7A5D3A]">已聯繫洽談中</div>
          <div className="text-2xl font-mono font-semibold text-[#1E1D1B] mt-1">{counts.contacted}</div>
        </div>
        <div className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-xl p-4">
          <div className="text-xs text-[#2E7D5B]">已完成解讀</div>
          <div className="text-2xl font-mono font-semibold text-[#1E1D1B] mt-1">{counts.completed}</div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#FCFBF8] border border-[#DFD9CE] rounded-xl p-3">
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {(
            [
              { id: 'all', label: `全部 (${counts.all})` },
              { id: 'new', label: `待跟進 (${counts.new})` },
              { id: 'contacted', label: `已聯繫 (${counts.contacted})` },
              { id: 'completed', label: `已完成 (${counts.completed})` },
              { id: 'archived', label: `已歸檔 (${counts.archived})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterStatus(tab.id)}
              className={`h-8 px-3 rounded-lg transition-colors ${
                filterStatus === tab.id
                  ? 'bg-[#1E1D1B] text-[#FCFBF8] font-medium'
                  : 'text-[#6A655D] hover:bg-[#F6F3EC] hover:text-[#1E1D1B]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative sm:w-64">
          <Search className="w-3.5 h-3.5 text-[#8C847A] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="搜尋編號、姓名、微信/LINE…"
            className="w-full h-8 pl-8 pr-3 rounded-lg bg-[#F6F3EC] border border-[#DFD9CE] text-xs text-[#1E1D1B] focus:outline-none focus:border-[#1E1D1B]"
          />
        </div>
      </div>

      {/* Booking Cards */}
      {filtered.length === 0 ? (
        <div className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-10 text-center space-y-2">
          <CalendarCheck2 className="w-8 h-8 text-[#C7B79E] mx-auto" />
          <div className="text-sm font-serif font-semibold text-[#1E1D1B]">目前尚無符合條件的預約紀錄</div>
          <p className="text-xs text-[#6A655D]">
            當訪客在前台排盤頁點擊「預約詳批」或「帶盤預約」並提交後，預約單與命盤摘要就會立即顯示在此。
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((b) => {
            const noteValue = noteDrafts[b.id] ?? b.adminNote;
            const noteDirty = noteValue !== b.adminNote;
            const statusInfo = STATUS_META[b.status] || STATUS_META.new;

            return (
              <article
                key={b.id}
                className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 space-y-4"
              >
                {/* Card Top Meta */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EDE8DF] pb-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-sm font-semibold text-[#1E1D1B]">
                      {b.referenceCode}
                    </span>
                    <span className="text-xs text-[#B25749] font-medium">
                      {SERVICE_LABELS[b.serviceType] || b.serviceType}
                    </span>
                    <span className="text-[11px] font-mono text-[#8C847A]">
                      {b.createdAt.replace('T', ' ').slice(0, 16)}
                    </span>
                    {b.webhookDispatched && (
                      <span className="text-[11px] text-[#2E7D5B]">· 已推播 n8n</span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      aria-label="更新預約狀態"
                      value={b.status}
                      disabled={savingId === b.id}
                      onChange={(e) => void handleStatusChange(b.id, e.target.value as BookingStatus)}
                      className={`h-8 px-2.5 rounded-lg bg-[#F6F3EC] border border-[#DFD9CE] text-xs font-medium ${statusInfo.color}`}
                    >
                      <option value="new">待跟進</option>
                      <option value="contacted">已聯繫</option>
                      <option value="completed">已完成</option>
                      <option value="archived">已歸檔</option>
                    </select>

                    {confirmDeleteId === b.id ? (
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmDeleteId(null);
                          void onDelete(b.id);
                        }}
                        className="h-8 px-3 rounded-lg bg-[#B25749] text-[#FCFBF8] text-xs font-medium"
                      >
                        確認刪除
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(b.id)}
                        className="h-8 w-8 rounded-lg border border-[#DFD9CE] text-[#8C847A] hover:text-[#B25749] flex items-center justify-center"
                        title="刪除此預約"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Client Contact & Question */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                  <div className="lg:col-span-5 space-y-2.5">
                    <div className="space-y-1">
                      <div className="text-xs text-[#8C847A]">客戶稱呼與聯絡方式</div>
                      <div className="text-base font-serif font-semibold text-[#1E1D1B]">{b.name}</div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-medium text-[#4A463F]">
                          {CHANNEL_LABELS[b.contactChannel] || b.contactChannel}：
                        </span>
                        <code className="px-2 py-0.5 rounded bg-[#F6F3EC] border border-[#E5DFD5] text-xs font-mono text-[#1E1D1B]">
                          {b.contactValue}
                        </code>
                        <button
                          type="button"
                          onClick={() => copyText(`contact-${b.id}`, b.contactValue)}
                          className="text-[11px] text-[#B25749] hover:underline inline-flex items-center gap-1"
                        >
                          {copiedId === `contact-${b.id}` ? (
                            <Check className="w-3 h-3 text-[#2E7D5B]" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                          <span>{copiedId === `contact-${b.id}` ? '已複製' : '複製帳號'}</span>
                        </button>
                      </div>
                    </div>

                    {b.question && (
                      <div className="rounded-xl bg-[#F6F3EC]/80 border border-[#EDE8DF] p-3 space-y-1">
                        <div className="text-[11px] text-[#8C847A]">客戶留言問題</div>
                        <p className="text-xs text-[#2E2C28] leading-relaxed whitespace-pre-wrap">
                          {b.question}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Attached Chart Snapshot */}
                  <div className="lg:col-span-7 rounded-xl bg-[#F6F3EC] border border-[#E5DFD5] p-4 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1E1D1B]">
                        <Sparkles className="w-3.5 h-3.5 text-[#B25749]" />
                        <span>附帶命盤快照（真太陽時核驗）</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => copyText(`summary-${b.id}`, buildFullCopySummary(b))}
                        className="h-7 px-2.5 rounded-lg border border-[#CFC7BA] bg-[#FCFBF8] text-[11px] text-[#1E1D1B] hover:bg-[#EDE8DF] inline-flex items-center gap-1"
                      >
                        {copiedId === `summary-${b.id}` ? (
                          <Check className="w-3 h-3 text-[#2E7D5B]" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        <span>{copiedId === `summary-${b.id}` ? '已複製全盤摘要' : '一鍵複製全盤摘要'}</span>
                      </button>
                    </div>

                    {b.chartSnapshot ? (
                      <div className="space-y-1.5 text-xs text-[#3F3C36]">
                        <div className="font-mono text-sm text-[#1E1D1B] font-medium">
                          {b.chartSnapshot.pillarsText} · 日主 {b.chartSnapshot.dayMaster}（
                          {b.chartSnapshot.strengthLabel}）
                        </div>
                        <div>
                          紫微：{b.chartSnapshot.fiveElementsClass} · 命宮 {b.chartSnapshot.ziweiMing}
                        </div>
                        <div className="text-[11px] text-[#6A655D]">
                          {b.chartSnapshot.gender === 'male' ? '乾造（男）' : '坤造（女）'} ·{' '}
                          {b.chartSnapshot.solarDate} · {b.chartSnapshot.cityLabel} ·{' '}
                          {b.chartSnapshot.lunarDate}
                        </div>
                        {b.chartSnapshot.shenSha.length > 0 && (
                          <div className="text-[11px] text-[#7A5D3A]">
                            神煞：{b.chartSnapshot.shenSha.join('、')}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="text-xs text-[#8C847A]">
                        客戶提交時未附帶單人命盤（可透過聯絡方式補充生辰）。
                      </div>
                    )}
                  </div>
                </div>

                {/* Private Admin Note */}
                <div className="flex flex-col sm:flex-row gap-2 pt-1">
                  <input
                    type="text"
                    value={noteValue}
                    onChange={(e) =>
                      setNoteDrafts((prev) => ({ ...prev, [b.id]: e.target.value }))
                    }
                    placeholder="內部備註（例如：已加微信、已發放解鎖碼 TK-XXXX、約週五晚回覆…）"
                    maxLength={500}
                    className="flex-1 h-9 px-3 rounded-lg bg-[#F6F3EC] border border-[#DFD9CE] text-xs text-[#1E1D1B] focus:outline-none focus:border-[#1E1D1B]"
                  />
                  <button
                    type="button"
                    disabled={!noteDirty || savingId === b.id}
                    onClick={() => void handleSaveNote(b)}
                    className="h-9 px-3.5 rounded-lg border border-[#CFC7BA] bg-[#FCFBF8] text-xs font-medium text-[#1E1D1B] hover:bg-[#EDE8DF] disabled:opacity-45 inline-flex items-center justify-center gap-1.5 shrink-0"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>儲存備註</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
