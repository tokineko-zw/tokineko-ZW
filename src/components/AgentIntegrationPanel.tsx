import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  BellRing,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  ExternalLink,
  Globe,
  KeyRound,
  Loader2,
  Play,
  RefreshCw,
  Rss,
  Save,
  Send,
  Sparkles,
  Trash2,
  Workflow,
} from 'lucide-react';
import type { Lang } from '../lib/i18n';
import type {
  AutoSchedulerConfig,
  AutomationStatus,
  PushTestResult,
  SocialPlatformKey,
  SocialPostBatchRecord,
  SocialPostItem,
  SocialPostThemeKey,
  SocialPostToneKey,
} from '../lib/cmsTypes';
import {
  BOOKING_SHEET_HEADERS,
  BOOKING_SHEET_HEADER_TSV,
  buildBookingToSheetsWorkflowJson,
  buildDailyBackupWorkflowJson,
  buildSocialAutoPostWorkflowJson,
} from '../lib/n8nWorkflowTemplates';

interface AgentIntegrationPanelProps {
  adminToken: string;
  status: AutomationStatus | null;
  loading: boolean;
  freshApiKey: string | null;
  onGenerateKey: () => void;
  onRevokeKey: () => void;
  onRefresh: () => void;
}

const PLATFORM_META: Record<
  SocialPlatformKey,
  { label: string; tag: string; accent: string }
> = {
  threads: { label: 'Threads (脆)', tag: '活人碎念型', accent: 'text-[#1E1D1B]' },
  x: { label: 'X (Twitter)', tag: '有梗觀察型', accent: 'text-[#1E1D1B]' },
  xiaohongshu: { label: '小紅書', tag: '合規去引流版', accent: 'text-[#B25749]' },
  instagram: { label: 'Instagram', tag: '日常氛圍型', accent: 'text-[#7A5D3A]' },
};

const TONE_OPTIONS: Array<{ id: SocialPostToneKey; label: string; sub: string }> = [
  { id: 'friend_casual', label: '朋友安利 · 日常碎念', sub: '像朋友順口分享好玩免費網站，零廣告感（推薦）' },
  { id: 'funny_relatable', label: '幽默吐槽 · 搞笑反差', sub: '打工人／曖昧日常自嘲有梗，容易被轉發 @好友' },
  { id: 'warm_story', label: '溫暖陪伴 · 深夜聊天', sub: '像好友散步喝茶安撫焦慮，溫柔真誠有溫度' },
];

const THEME_OPTIONS: Array<{ id: SocialPostThemeKey; label: string; sub: string }> = [
  { id: 'daily_ganzhi', label: '今日真實干支日常', sub: '結合當日干支節氣聊今天適合摸魚還是衝' },
  { id: 'compat_hook', label: '雙人合盤搞笑／暖心日常', sub: '情侶／閨蜜玩六邊形對比圖的真實小插曲' },
  { id: 'ziwei_story', label: '紫微主星性格反差', sub: '把身邊常見朋友的個性用主星講得超有共鳴' },
  { id: 'shensha_viral', label: '神煞迷思輕鬆反轉', sub: '吐槽以前總被嚇唬、其實華蓋貴人超可愛' },
  { id: 'custom', label: '自訂生活靈感', sub: '依下方輸入的生活場景自然展開分享' },
];

const DEFAULT_SCHEDULER: AutoSchedulerConfig = {
  enabled: false,
  runHourUtc8: 8,
  lang: 'zh-TW',
  tone: 'friend_casual',
  generateArticle: true,
  autoPublishArticle: false,
  generateSocialPosts: true,
  autoPushSocial: false,
  lastRunDate: null,
  lastRunAt: null,
  lastRunStatus: '',
};

export function AgentIntegrationPanel({
  adminToken,
  status,
  loading,
  freshApiKey,
  onGenerateKey,
  onRevokeKey,
  onRefresh,
}: AgentIntegrationPanelProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showAdvancedN8n, setShowAdvancedN8n] = useState(true);

  // Live Push Test state
  const [pushMode, setPushMode] = useState<'booking_sample' | 'custom'>('booking_sample');
  const [customPushTitle, setCustomPushTitle] = useState('🐾 時猫觀象 · 手機推播連線測試');
  const [customPushMsg, setCustomPushMsg] = useState(
    '這是一則來自後台的測試推播。收到此訊息即代表新預約與每日自動推文皆可正常送達您的手機。'
  );
  const [pushingTest, setPushingTest] = useState(false);
  const [pushTestResult, setPushTestResult] = useState<PushTestResult | null>(null);
  const [pushError, setPushError] = useState('');

  // Auto Social Post Studio state
  const [postLang, setPostLang] = useState<Lang>('zh-TW');
  const [postTone, setPostTone] = useState<SocialPostToneKey>('friend_casual');
  const [postTheme, setPostTheme] = useState<SocialPostThemeKey>('daily_ganzhi');
  const [customTopic, setCustomTopic] = useState('');
  const [selectedPlatforms, setSelectedPlatforms] = useState<SocialPlatformKey[]>([
    'threads',
    'x',
    'xiaohongshu',
    'instagram',
  ]);
  const [autoPushAfterGen, setAutoPushAfterGen] = useState(false);
  const [generatingPosts, setGeneratingPosts] = useState(false);
  const [genError, setGenError] = useState('');
  const [batches, setBatches] = useState<SocialPostBatchRecord[]>([]);
  const [activeBatchId, setActiveBatchId] = useState<string | null>(null);
  const [loadingBatches, setLoadingBatches] = useState(false);
  const [pushingPostKey, setPushingPostKey] = useState<string | null>(null);
  const [postPushFeedback, setPostPushFeedback] = useState<PushTestResult | null>(null);

  // Built-in SEO & Daily Scheduler state
  const [schedulerForm, setSchedulerForm] = useState<AutoSchedulerConfig>(
    status?.scheduler || DEFAULT_SCHEDULER
  );
  const [savingScheduler, setSavingScheduler] = useState(false);
  const [schedulerSavedMsg, setSchedulerSavedMsg] = useState('');
  const [runningDailyNow, setRunningDailyNow] = useState(false);
  const [dailyRunMsg, setDailyRunMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pushingIndexNow, setPushingIndexNow] = useState(false);
  const [indexNowFeedback, setIndexNowFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [downloadingBackup, setDownloadingBackup] = useState(false);
  const [backupFeedback, setBackupFeedback] = useState<string>('');

  const baseUrl = typeof window !== 'undefined' ? window.location.origin : 'https://shimaolab.com';

  useEffect(() => {
    if (status?.scheduler) {
      setSchedulerForm(status.scheduler);
    }
  }, [status?.scheduler]);

  const loadSavedBatches = async () => {
    if (!adminToken) return;
    setLoadingBatches(true);
    try {
      const res = await fetch('/api/admin/automation/social-posts', {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.ok) {
        const data = (await res.json()) as { batches?: SocialPostBatchRecord[] };
        const list = Array.isArray(data.batches) ? data.batches : [];
        setBatches(list);
        if (list.length > 0 && !activeBatchId) {
          setActiveBatchId(list[0].id);
        }
      }
    } finally {
      setLoadingBatches(false);
    }
  };

  useEffect(() => {
    void loadSavedBatches();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adminToken]);

  const activeBatch = batches.find((b) => b.id === activeBatchId) || batches[0] || null;

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Ignore clipboard failures in restricted iframes
    }
  };

  const togglePlatform = (key: SocialPlatformKey) => {
    setSelectedPlatforms((prev) => {
      if (prev.includes(key)) {
        return prev.length > 1 ? prev.filter((k) => k !== key) : prev;
      }
      return [...prev, key];
    });
  };

  const handleTestPush = async () => {
    if (!adminToken || pushingTest) return;
    setPushingTest(true);
    setPushError('');
    try {
      const res = await fetch('/api/admin/automation/test-push', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          mode: pushMode,
          title: customPushTitle,
          message: customPushMsg,
        }),
      });
      const data = (await res.json()) as { result?: PushTestResult; error?: string };
      if (!res.ok || !data.result) {
        setPushError(data.error || '測試推播請求失敗，請稍後再試');
      } else {
        setPushTestResult(data.result);
      }
    } catch {
      setPushError('無法連線至推播測試介面');
    } finally {
      setPushingTest(false);
    }
  };

  const handleGeneratePosts = async () => {
    if (!adminToken || generatingPosts) return;
    setGeneratingPosts(true);
    setGenError('');
    setPostPushFeedback(null);
    try {
      const res = await fetch('/api/admin/automation/generate-posts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          lang: postLang,
          tone: postTone,
          theme: postTheme,
          customTopic,
          platforms: selectedPlatforms,
          autoPush: autoPushAfterGen,
        }),
      });
      const rawText = await res.text();
      let data: {
        batch?: SocialPostBatchRecord;
        batches?: SocialPostBatchRecord[];
        pushResult?: PushTestResult | null;
        error?: string;
      } = {};
      try {
        data = JSON.parse(rawText) as typeof data;
      } catch {
        setGenError(`伺服器回應異常或逾時（HTTP ${res.status || '網路錯誤'}），請稍後重試`);
        return;
      }
      if (!res.ok || !data.batch) {
        setGenError(data.error || `自動推文生成失敗（HTTP ${res.status}），請確認 DASHSCOPE_API_KEY 設定`);
      } else {
        if (Array.isArray(data.batches)) {
          setBatches(data.batches);
        } else {
          setBatches((prev) => [data.batch!, ...prev]);
        }
        setActiveBatchId(data.batch.id);
        if (data.pushResult) {
          setPostPushFeedback(data.pushResult);
        }
      }
    } catch (err) {
      const detail = err instanceof Error && err.message ? `（${err.message.slice(0, 80)}）` : '';
      setGenError(`連線逾時或網路異常${detail}，請稍後再試`);
    } finally {
      setGeneratingPosts(false);
    }
  };

  const handlePushBatch = async (batchId: string, platform?: SocialPlatformKey) => {
    if (!adminToken) return;
    const key = platform ? `${batchId}:${platform}` : `${batchId}:all`;
    setPushingPostKey(key);
    setPostPushFeedback(null);
    try {
      const res = await fetch(`/api/admin/automation/social-posts/${encodeURIComponent(batchId)}/push`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(platform ? { platform } : {}),
      });
      const data = (await res.json()) as {
        result?: PushTestResult;
        batches?: SocialPostBatchRecord[];
      };
      if (data.result) setPostPushFeedback(data.result);
      if (Array.isArray(data.batches)) setBatches(data.batches);
    } finally {
      setPushingPostKey(null);
    }
  };

  const handleDeleteBatch = async (batchId: string) => {
    if (!adminToken) return;
    const res = await fetch(`/api/admin/automation/social-posts/${encodeURIComponent(batchId)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (res.ok) {
      const data = (await res.json()) as { batches?: SocialPostBatchRecord[] };
      const next = Array.isArray(data.batches) ? data.batches : batches.filter((b) => b.id !== batchId);
      setBatches(next);
      if (activeBatchId === batchId) {
        setActiveBatchId(next[0]?.id || null);
      }
    }
  };

  const handlePushIndexNow = async () => {
    if (!adminToken || pushingIndexNow) return;
    setPushingIndexNow(true);
    setIndexNowFeedback(null);
    try {
      const res = await fetch('/api/admin/seo/indexnow-push', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const data = (await res.json()) as {
        result?: { ok: boolean; message: string };
      };
      if (data.result) {
        setIndexNowFeedback({ ok: data.result.ok, text: data.result.message });
      }
      onRefresh();
    } catch {
      setIndexNowFeedback({ ok: false, text: 'IndexNow 推送請求失敗' });
    } finally {
      setPushingIndexNow(false);
    }
  };

  const handleSaveScheduler = async () => {
    if (!adminToken || savingScheduler) return;
    setSavingScheduler(true);
    setSchedulerSavedMsg('');
    try {
      const res = await fetch('/api/admin/automation/scheduler', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(schedulerForm),
      });
      if (res.ok) {
        setSchedulerSavedMsg(
          schedulerForm.enabled
            ? `已開啟！每天 ${String(schedulerForm.runHourUtc8).padStart(2, '0')}:00 (UTC+8) 將自動執行`
            : '已儲存（目前為關閉狀態）'
        );
        onRefresh();
      }
    } finally {
      setSavingScheduler(false);
    }
  };

  const handleRunDailySchedulerNow = async () => {
    if (!adminToken || runningDailyNow) return;
    setRunningDailyNow(true);
    setDailyRunMsg(null);
    let saved = false;
    try {
      // Save latest toggle choices first so the run reflects current checkboxes
      const saveRes = await fetch('/api/admin/automation/scheduler', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(schedulerForm),
      });
      if (!saveRes.ok) throw new Error('Scheduler save failed');
      saved = true;
      const res = await fetch('/api/admin/automation/scheduler/run-now', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const data = (await res.json()) as {
        ok?: boolean;
        summary?: string;
        batches?: SocialPostBatchRecord[];
        batch?: SocialPostBatchRecord | null;
      };
      setDailyRunMsg({
        ok: Boolean(data.ok),
        text: data.summary || (data.ok ? '試跑完成' : '執行失敗'),
      });
      if (Array.isArray(data.batches)) {
        setBatches(data.batches);
        if (data.batch?.id) setActiveBatchId(data.batch.id);
      }
      onRefresh();
    } catch {
      setDailyRunMsg({ ok: false, text: saved ? '無法連線至排程執行介面' : '排程設定儲存失敗，已中止執行，請重新登入或稍後再試' });
    } finally {
      setRunningDailyNow(false);
    }
  };

  const formatPostCopyText = (item: SocialPostItem) => {
    const tags = item.hashtags.map((h) => `#${h}`).join(' ');
    return [item.title, '', item.body, tags ? `\n${tags}` : '']
      .filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''))
      .join('\n')
      .trim();
  };

  const triggerJsonDownload = (filename: string, content: string) => {
    const blob = new Blob([content], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const downloadSocialAutoPostWorkflow = () => {
    const json = buildSocialAutoPostWorkflowJson({
      baseUrl,
      apiKey: freshApiKey || 'YOUR_TOKINEKO_API_KEY',
    });
    triggerJsonDownload('tokineko-n8n-social-autopost.json', json);
  };

  const downloadBookingSheetsWorkflow = () => {
    const json = buildBookingToSheetsWorkflowJson();
    triggerJsonDownload('tokineko-n8n-booking-to-sheets.json', json);
  };

  const downloadDailyBackupWorkflow = () => {
    const json = buildDailyBackupWorkflowJson({
      baseUrl,
      apiKey: freshApiKey || 'YOUR_TOKINEKO_API_KEY',
    });
    triggerJsonDownload('tokineko-n8n-daily-backup.json', json);
  };

  const handleManualBackupDownload = async () => {
    if (!adminToken || downloadingBackup) return;
    setDownloadingBackup(true);
    setBackupFeedback('');
    try {
      const res = await fetch('/api/admin/backup', {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (!res.ok) {
        setBackupFeedback('下載備份失敗，請重新登入後台後再試。');
        return;
      }
      const data = (await res.json()) as {
        filename?: string;
        stats?: { articles?: number; bookings?: number; members?: number; savedProfiles?: number };
      };
      const filename = data.filename || `tokineko-backup-${new Date().toISOString().slice(0, 10)}.json`;
      triggerJsonDownload(filename, JSON.stringify(data, null, 2));
      setBackupFeedback(
        `已下載安全備份檔（${data.stats?.articles ?? 0} 篇文章 · ${data.stats?.bookings ?? 0} 筆預約 · ${data.stats?.members ?? 0} 位會員 · ${data.stats?.savedProfiles ?? 0} 筆命盤檔案）。`
      );
    } catch {
      setBackupFeedback('連線異常，無法下載備份。');
    } finally {
      setDownloadingBackup(false);
    }
  };

  const rssFeeds = [
    { id: 'rss-all', label: '全語系總源', url: `${baseUrl}/rss.xml` },
    { id: 'rss-tw', label: '繁體中文 RSS', url: `${baseUrl}/rss-tw.xml` },
    { id: 'rss-cn', label: '簡體中文 RSS', url: `${baseUrl}/rss-cn.xml` },
    { id: 'rss-jp', label: '日文 RSS', url: `${baseUrl}/rss-jp.xml` },
  ];

  return (
    <div className="space-y-6">
      {/* Top 4 Live Connection Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#6A655D]">Telegram Bot 直推（免 n8n）</span>
            <span
              className={`text-xs font-medium ${
                status?.telegramConfigured ? 'text-[#2E7D5B]' : 'text-[#9A9389]'
              }`}
            >
              {status?.telegramConfigured ? '已連線就緒' : '待設定環境變數'}
            </span>
          </div>
          <div className="text-sm font-serif font-semibold text-[#1E1D1B]">
            TELEGRAM_BOT_TOKEN + CHAT_ID
          </div>
          <p className="text-xs text-[#6A655D] leading-relaxed">
            免架 n8n，伺服器直接把新預約與每日自動推文推到您的 Telegram 手機端。
          </p>
        </div>

        <div className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#6A655D]">Webhook 推播（n8n / Discord / 飛書）</span>
            <span
              className={`text-xs font-medium ${
                status?.bookingWebhookConfigured ? 'text-[#2E7D5B]' : 'text-[#9A9389]'
              }`}
            >
              {status?.bookingWebhookConfigured ? '已連線推播' : '未啟用'}
            </span>
          </div>
          <div className="text-sm font-serif font-semibold text-[#1E1D1B]">
            N8N_BOOKING_WEBHOOK_URL
          </div>
          <p className="text-xs text-[#6A655D] leading-relaxed">
            相容 n8n、Discord、飛書或企業微信 Webhook，新預約與推文一鍵通知。
          </p>
        </div>

        <div className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#6A655D]">站內自動推文與專欄引擎</span>
            <span
              className={`text-xs font-medium ${
                (status?.qwenConfigured ?? status?.geminiConfigured) ? 'text-[#2E7D5B]' : 'text-[#B25749]'
              }`}
            >
              {(status?.qwenConfigured ?? status?.geminiConfigured) ? '已就緒（Qwen4-Max）' : '缺少 DASHSCOPE_API_KEY'}
            </span>
          </div>
          <div className="text-sm font-serif font-semibold text-[#1E1D1B]">
            去廣告活人語感 × 真實干支
          </div>
          <p className="text-xs text-[#6A655D] leading-relaxed">
            免裝 Dify，直接像朋友聊天一樣產出親民、暖心或搞笑的多平台分享貼文。
          </p>
        </div>

        <div className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#6A655D]">站內每日全自動排程</span>
            <span
              className={`text-xs font-medium ${
                schedulerForm.enabled ? 'text-[#2E7D5B]' : 'text-[#9A9389]'
              }`}
            >
              {schedulerForm.enabled
                ? `已開啟 (${String(schedulerForm.runHourUtc8).padStart(2, '0')}:00)`
                : '尚未開啟'}
            </span>
          </div>
          <div className="text-sm font-serif font-semibold text-[#1E1D1B]">
            RSS ＋ IndexNow ＋ 每日生稿
          </div>
          <p className="text-xs text-[#6A655D] leading-relaxed">
            開啟後每天自動寫專欄、推搜尋引擎、生成推文包送到手機，零手動維運。
          </p>
        </div>
      </div>

      {/* SECTION 1: Live Push Notification Test Bench */}
      <section className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EDE8DF] pb-4">
          <div className="space-y-1">
            <h2 className="text-base font-serif font-semibold text-[#1E1D1B] inline-flex items-center gap-2">
              <BellRing className="w-4 h-4 text-[#B25749]" />
              <span>1. 即時推播測試台（Telegram 直推 ＋ Webhook）</span>
            </h2>
            <p className="text-xs text-[#6A655D]">
              立即發送一則真實推播到已設定的管道，驗證客戶提交預約單或每日推文生成時能否秒收通知。
            </p>
          </div>
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="h-9 px-3 rounded-lg border border-[#CFC7BA] bg-[#F6F3EC] text-xs text-[#1E1D1B] hover:bg-[#EDE8DF] inline-flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>重新檢查狀態</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPushMode('booking_sample')}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
              pushMode === 'booking_sample'
                ? 'bg-[#1E1D1B] text-[#FCFBF8] border-[#1E1D1B]'
                : 'bg-[#F6F3EC] text-[#4A463F] border-[#DFD9CE] hover:border-[#B25749]'
            }`}
          >
            模擬「客戶帶盤預約單」推播
          </button>
          <button
            type="button"
            onClick={() => setPushMode('custom')}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
              pushMode === 'custom'
                ? 'bg-[#1E1D1B] text-[#FCFBF8] border-[#1E1D1B]'
                : 'bg-[#F6F3EC] text-[#4A463F] border-[#DFD9CE] hover:border-[#B25749]'
            }`}
          >
            自訂測試推播內容
          </button>
        </div>

        {pushMode === 'custom' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-xs text-[#6A655D]">推播標題</label>
              <input
                type="text"
                value={customPushTitle}
                onChange={(e) => setCustomPushTitle(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-[#CFC7BA] bg-white text-xs text-[#1E1D1B]"
                placeholder="輸入測試標題"
              />
            </div>
            <div className="md:col-span-2 space-y-1">
              <label className="text-xs text-[#6A655D]">推播內文</label>
              <input
                type="text"
                value={customPushMsg}
                onChange={(e) => setCustomPushMsg(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-[#CFC7BA] bg-white text-xs text-[#1E1D1B]"
                placeholder="輸入要推送到手機的測試內文"
              />
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleTestPush}
            disabled={pushingTest}
            className="h-10 px-5 rounded-xl bg-[#B25749] hover:bg-[#9B483B] disabled:opacity-60 text-[#FCFBF8] text-xs font-medium inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            {pushingTest ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-3.5 h-3.5" />
            )}
            <span>{pushingTest ? '正在發送測試推播…' : '立即發送測試推播'}</span>
          </button>
          <span className="text-xs text-[#6A655D]">
            {status?.telegramConfigured || status?.bookingWebhookConfigured
              ? '將同時發送至所有已設定的推播管道並回報耗時與狀態碼。'
              : '尚未設定推播環境變數時，仍可點擊預覽推播排版與確認設定清單。'}
          </span>
        </div>

        {pushError && (
          <div className="p-3 rounded-xl bg-[#FDF2F0] border border-[#E6B8AF] text-xs text-[#9A3327] flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{pushError}</span>
          </div>
        )}

        {pushTestResult && (
          <div className="rounded-xl border border-[#DFD9CE] bg-[#F6F3EC]/70 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-medium">
                {pushTestResult.ok ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-[#2E7D5B]" />
                    <span className="text-[#2E7D5B]">測試推播已成功送達！請檢查您的手機／接收端。</span>
                  </>
                ) : pushTestResult.anyConfigured ? (
                  <>
                    <AlertCircle className="w-4 h-4 text-[#B25749]" />
                    <span className="text-[#B25749]">推播管道已設定但發送失敗，請檢查下方錯誤詳情。</span>
                  </>
                ) : (
                  <>
                    <AlertCircle className="w-4 h-4 text-[#8C6A3A]" />
                    <span className="text-[#8C6A3A]">
                      目前為預覽模式（尚未配置 Telegram 或 Webhook 環境變數，請於伺服器 .env 或 Settings &gt; Secrets 填入）。
                    </span>
                  </>
                )}
              </div>
              <span className="text-[11px] font-mono text-[#8C847A]">
                {new Date(pushTestResult.sentAt).toLocaleTimeString()}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {pushTestResult.channels.map((ch) => (
                <div
                  key={ch.channel}
                  className="p-3 rounded-lg bg-[#FCFBF8] border border-[#E5DFD5] flex items-start justify-between gap-2"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="text-xs font-medium text-[#1E1D1B]">{ch.label}</div>
                    {ch.error ? (
                      <div className="text-[11px] text-[#8C6A3A] break-all">{ch.error}</div>
                    ) : (
                      <div className="text-[11px] text-[#2E7D5B]">
                        HTTP {ch.statusCode} · {ch.latencyMs}ms 送達
                      </div>
                    )}
                  </div>
                  <span
                    className={`text-[11px] font-mono px-2 py-0.5 rounded shrink-0 ${
                      ch.ok
                        ? 'bg-[#EAF4EE] text-[#2E7D5B]'
                        : ch.configured
                          ? 'bg-[#FDF2F0] text-[#B25749]'
                          : 'bg-[#EDE8DF] text-[#6A655D]'
                    }`}
                  >
                    {ch.ok ? '成功' : ch.configured ? '失敗' : '未設定'}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-1">
              <div className="text-[11px] text-[#6A655D]">本次發送訊息預覽：</div>
              <pre className="p-3 rounded-lg bg-[#FCFBF8] border border-[#E5DFD5] text-[11px] text-[#3F3C36] whitespace-pre-wrap leading-relaxed font-sans">
                {pushTestResult.previewText}
              </pre>
            </div>
          </div>
        )}
      </section>

      {/* SECTION 2: One-Click Natural Social Post Generator Studio */}
      <section className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EDE8DF] pb-4">
          <div className="space-y-1">
            <h2 className="text-base font-serif font-semibold text-[#1E1D1B] inline-flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#B25749]" />
              <span>2. 自動推文生產工坊（去廣告 · 朋友推薦口吻）</span>
            </h2>
            <p className="text-xs text-[#6A655D]">
              結合今日真實干支與普通人生活視角，自動生成親民、暖心或搞笑的活人貼文（把工具推薦自然放在留言區，完全不像硬廣告）。
            </p>
          </div>
          {batches.length > 0 && (
            <div className="text-xs text-[#6A655D] shrink-0">
              已保存 <span className="font-mono text-[#1E1D1B]">{batches.length}</span> 組推文包
            </div>
          )}
        </div>

        {/* Language & Platforms */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-4 space-y-2">
            <label className="text-xs font-medium text-[#4A463F]">1. 推文語系</label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'zh-TW', label: '繁體中文' },
                  { id: 'zh-CN', label: '简体中文' },
                  { id: 'ja-JP', label: '日本語' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setPostLang(item.id)}
                  className={`h-9 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                    postLang === item.id
                      ? 'bg-[#1E1D1B] text-[#FCFBF8] border-[#1E1D1B]'
                      : 'bg-[#F6F3EC] text-[#4A463F] border-[#DFD9CE] hover:border-[#B25749]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-8 space-y-2">
            <label className="text-xs font-medium text-[#4A463F]">2. 目標發布平台（可多選）</label>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(PLATFORM_META) as SocialPlatformKey[]).map((key) => {
                const active = selectedPlatforms.includes(key);
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => togglePlatform(key)}
                    className={`h-9 px-3.5 rounded-lg text-xs font-medium border transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
                      active
                        ? 'bg-[#FDECE9]/75 text-[#9A3327] border-[#B25749]'
                        : 'bg-[#F6F3EC] text-[#6A655D] border-[#DFD9CE] hover:border-[#B25749]/50'
                    }`}
                  >
                    {active && <Check className="w-3.5 h-3.5" />}
                    <span>{PLATFORM_META[key].label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Tone Picker (Anti-Ad Natural Voice) */}
        <div className="space-y-2">
          <label className="text-xs font-medium text-[#4A463F]">3. 說話語氣（去廣告活人風格）</label>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {TONE_OPTIONS.map((opt) => {
              const active = postTone === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPostTone(opt.id)}
                  className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#FDECE9]/55 border-[#B25749] text-[#1E1D1B]'
                      : 'bg-[#F6F3EC]/60 border-[#DFD9CE] text-[#4A463F] hover:border-[#B25749]/50'
                  }`}
                >
                  <div className="text-xs font-semibold">{opt.label}</div>
                  <div className="text-[11px] text-[#6A655D] mt-0.5 leading-snug">{opt.sub}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Theme Picker */}
        <div className="space-y-2">
          <label className="text-xs font-medium text-[#4A463F]">4. 日常切入話題</label>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            {THEME_OPTIONS.map((opt) => {
              const active = postTheme === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPostTheme(opt.id)}
                  className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#FAF4EA] border-[#B25749] text-[#1E1D1B]'
                      : 'bg-[#F6F3EC]/60 border-[#DFD9CE] text-[#4A463F] hover:border-[#B25749]/50'
                  }`}
                >
                  <div className="text-xs font-semibold">{opt.label}</div>
                  <div className="text-[11px] text-[#6A655D] mt-0.5 leading-snug">{opt.sub}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Custom Topic & Submit */}
        <div className="flex flex-col md:flex-row md:items-end gap-3">
          <div className="flex-1 space-y-1">
            <label className="text-xs font-medium text-[#4A463F]">
              補充日常靈感／生活情境（選填）
            </label>
            <input
              type="text"
              value={customTopic}
              onChange={(e) => setCustomTopic(e.target.value)}
              placeholder="例如：週一不想上班摸魚測了一下跟同事的合盤，結果發現他居然剋我財庫笑死…"
              className="w-full h-10 px-3.5 rounded-xl border border-[#CFC7BA] bg-white text-xs text-[#1E1D1B]"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-[#4A463F] h-10 px-3 rounded-xl border border-[#DFD9CE] bg-[#F6F3EC]/70 cursor-pointer shrink-0">
            <input
              type="checkbox"
              checked={autoPushAfterGen}
              onChange={(e) => setAutoPushAfterGen(e.target.checked)}
              className="accent-[#B25749]"
            />
            <span>生成後自動推到手機</span>
          </label>

          <button
            type="button"
            onClick={handleGeneratePosts}
            disabled={generatingPosts}
            className="h-10 px-5 rounded-xl bg-[#1E1D1B] hover:bg-[#B25749] disabled:opacity-60 text-[#FCFBF8] text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors shrink-0 cursor-pointer"
          >
            {generatingPosts ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            <span>{generatingPosts ? '正在生成自然風推文…' : '立即生成多平台推文'}</span>
          </button>
        </div>

        {genError && (
          <div className="p-3 rounded-xl bg-[#FDF2F0] border border-[#E6B8AF] text-xs text-[#9A3327] flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{genError}</span>
          </div>
        )}

        {postPushFeedback && (
          <div className="p-3.5 rounded-xl bg-[#F6F3EC] border border-[#DFD9CE] text-xs space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className={
                  postPushFeedback.ok
                    ? postPushFeedback.channels.some((c) => c.configured && !c.ok)
                      ? 'text-[#8C6A3A] font-medium'
                      : 'text-[#2E7D5B] font-medium'
                    : 'text-[#B25749] font-medium'
                }
              >
                {postPushFeedback.ok
                  ? postPushFeedback.channels.some((c) => c.configured && !c.ok)
                    ? '部分推播管道已送達，另有已設定管道發送失敗（請看下方詳情）：'
                    : '已成功將推文推送至您的手機接收端！'
                  : postPushFeedback.anyConfigured
                    ? `推播失敗：${postPushFeedback.channels.filter((c) => c.configured).map((c) => `${c.label}: ${c.error || '未知錯誤'}`).join(' / ')}`
                    : '尚未設定 Telegram 或 Webhook，無法推播（您仍可直接點擊下方一鍵複製）。'}
              </span>
              <button
                type="button"
                onClick={() => setPostPushFeedback(null)}
                className="text-[#6A655D] hover:text-[#1E1D1B] cursor-pointer"
              >
                關閉
              </button>
            </div>
            {postPushFeedback.channels.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {postPushFeedback.channels.map((ch) => (
                  <div
                    key={ch.channel}
                    className="px-3 py-2 rounded-lg bg-[#FCFBF8] border border-[#E5DFD5] flex items-start justify-between gap-2"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="text-[11px] font-medium text-[#1E1D1B]">{ch.label}</div>
                      {ch.error ? (
                        <div className="text-[11px] text-[#9A3327] break-all">{ch.error}</div>
                      ) : (
                        <div className="text-[11px] text-[#2E7D5B]">
                          HTTP {ch.statusCode} · {ch.latencyMs}ms 送達
                        </div>
                      )}
                    </div>
                    <span
                      className={`text-[10px] font-mono px-1.5 py-0.5 rounded shrink-0 ${
                        ch.ok
                          ? 'bg-[#EAF4EE] text-[#2E7D5B]'
                          : ch.configured
                            ? 'bg-[#FDF2F0] text-[#B25749]'
                            : 'bg-[#EDE8DF] text-[#6A655D]'
                      }`}
                    >
                      {ch.ok ? '成功' : ch.configured ? '失敗' : '未設定'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Saved Batch Switcher */}
        {batches.length > 1 && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-[11px] text-[#6A655D]">歷史推文包：</span>
            {batches.slice(0, 8).map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setActiveBatchId(b.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] border transition-colors cursor-pointer ${
                  activeBatch?.id === b.id
                    ? 'bg-[#1E1D1B] text-[#FCFBF8] border-[#1E1D1B]'
                    : 'bg-[#F6F3EC] text-[#4A463F] border-[#DFD9CE] hover:border-[#B25749]'
                }`}
              >
                {b.date} · {THEME_OPTIONS.find((t) => t.id === b.theme)?.label.slice(0, 6) || b.theme}
              </button>
            ))}
          </div>
        )}

        {/* Active Generated Batch Preview */}
        {loadingBatches && !activeBatch ? (
          <div className="py-8 text-center text-xs text-[#6A655D]">載入歷史推文中…</div>
        ) : activeBatch ? (
          <div className="space-y-4 pt-2 border-t border-[#EDE8DF]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-mono text-[#B25749] font-medium">{activeBatch.date}</span>
                  <span className="text-[#CFC7BA]">·</span>
                  <span className="font-serif font-semibold text-[#1E1D1B]">{activeBatch.dayGanZhi}</span>
                  {activeBatch.tone && (
                    <span className="text-[11px] text-[#7A5D3A] bg-[#FAF4EA] border border-[#E5D7C1] px-2 py-0.5 rounded">
                      {TONE_OPTIONS.find((t) => t.id === activeBatch.tone)?.label.split(' · ')[0] || activeBatch.tone}
                    </span>
                  )}
                  {activeBatch.pushedAt && (
                    <span className="text-[11px] text-[#2E7D5B] bg-[#EAF4EE] px-2 py-0.5 rounded">
                      已推送手機
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#6A655D]">{activeBatch.dailySummary}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handlePushBatch(activeBatch.id)}
                  disabled={pushingPostKey === `${activeBatch.id}:all`}
                  className="h-8 px-3 rounded-lg bg-[#B25749] hover:bg-[#9B483B] text-[#FCFBF8] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {pushingPostKey === `${activeBatch.id}:all` ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Send className="w-3.5 h-3.5" />
                  )}
                  <span>整包推到手機</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteBatch(activeBatch.id)}
                  className="h-8 px-2.5 rounded-lg border border-[#DFD9CE] text-xs text-[#6A655D] hover:text-[#B25749] hover:border-[#B25749]/40 inline-flex items-center gap-1 cursor-pointer"
                  title="刪除此組推文"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {activeBatch.posts.map((post, idx) => {
                const meta = PLATFORM_META[post.platform] || PLATFORM_META.threads;
                const copyId = `post-${activeBatch.id}-${post.platform}-${idx}`;
                const ctaCopyId = `cta-${activeBatch.id}-${post.platform}-${idx}`;
                const fullCopy = formatPostCopyText(post);
                const pushKey = `${activeBatch.id}:${post.platform}`;
                return (
                  <article
                    key={`${post.platform}-${idx}`}
                    className="rounded-xl border border-[#DFD9CE] bg-[#F6F3EC]/55 p-4 flex flex-col justify-between space-y-3"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2 border-b border-[#E5DFD5] pb-2">
                        <div className="flex items-center gap-2">
                          <span className={`text-xs font-serif font-semibold ${meta.accent}`}>
                            {meta.label}
                          </span>
                          <span className="text-[10px] text-[#8C7A62] bg-[#EDE8DF] px-2 py-0.5 rounded">
                            {meta.tag}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handlePushBatch(activeBatch.id, post.platform)}
                            disabled={pushingPostKey === pushKey}
                            className="h-7 px-2.5 rounded-md border border-[#DFD9CE] bg-[#FCFBF8] text-[11px] text-[#4A463F] hover:border-[#B25749] hover:text-[#B25749] inline-flex items-center gap-1 cursor-pointer"
                          >
                            {pushingPostKey === pushKey ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                              <Send className="w-3 h-3" />
                            )}
                            <span>推手機</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => copyText(copyId, fullCopy)}
                            className="h-7 px-2.5 rounded-md bg-[#1E1D1B] hover:bg-[#B25749] text-[#FCFBF8] text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer"
                          >
                            {copiedId === copyId ? (
                              <Check className="w-3 h-3" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                            <span>{copiedId === copyId ? '已複製' : '複製正文'}</span>
                          </button>
                        </div>
                      </div>

                      <div className="text-sm font-serif font-semibold text-[#1E1D1B]">
                        {post.title}
                      </div>

                      {post.platform === 'xiaohongshu' && (
                        <div className="text-[11px] text-[#2E6B49] leading-relaxed">
                          小紅書合規校驗：已去外鏈與私訊導流詞 · 已過濾迷信敏感詞 · 標題 {Array.from(post.title).length}/20 字
                        </div>
                      )}

                      {post.hook && (
                        <div className="text-[11px] text-[#9A3327] bg-[#FDECE9]/60 border border-[#E8C5BE] rounded-lg px-2.5 py-1.5">
                          自然開場：{post.hook}
                        </div>
                      )}

                      <div className="text-xs text-[#2C2A27] leading-[1.85] whitespace-pre-wrap bg-[#FCFBF8] border border-[#E8E2D7] rounded-lg p-3">
                        {post.body}
                      </div>

                      {post.ctaLine && (
                        <div className="flex items-start justify-between gap-2 text-[11px] bg-[#FAF4EA]/85 border border-[#E5D7C1] rounded-lg px-2.5 py-2 text-[#4A463F]">
                          <div>
                            <span className="font-medium text-[#7A5D3A]">
                              {post.platform === 'xiaohongshu'
                                ? '評論區安全互動（無引流詞）：'
                                : '置頂留言推薦句（不硬廣）：'}
                            </span>
                            {post.ctaLine}
                          </div>
                          <button
                            type="button"
                            onClick={() => copyText(ctaCopyId, post.ctaLine)}
                            className="text-[#7A5D3A] hover:text-[#B25749] shrink-0 cursor-pointer"
                            title="複製留言句"
                          >
                            {copiedId === ctaCopyId ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      )}

                      {post.hashtags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 text-[11px] text-[#6A655D]">
                          {post.hashtags.map((tag, ti) => (
                            <span key={ti} className="px-2 py-0.5 rounded bg-[#EDE8DF]/80">
                              #{tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {post.visualCue && (
                      <div className="pt-2 border-t border-[#E5DFD5] text-[11px] text-[#6A655D]">
                        <span className="font-medium text-[#1E1D1B]">日常配圖建議：</span>
                        {post.visualCue}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-[#CFC7BA] bg-[#F6F3EC]/45 py-8 px-4 text-center space-y-1.5">
            <div className="text-xs font-medium text-[#4A463F]">尚未生成推文包</div>
            <p className="text-[11px] text-[#6A655D]">
              選好語氣（推薦「朋友安利」或「幽默吐槽」），點擊「立即生成多平台推文」，即可獲得完全不像廣告的自然貼文。
            </p>
          </div>
        )}
      </section>

      {/* SECTION 3: Built-In Zero-Touch SEO Automation (RSS + IndexNow + Daily Scheduler) */}
      <section className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EDE8DF] pb-4">
          <div className="space-y-1">
            <h2 className="text-base font-serif font-semibold text-[#1E1D1B] inline-flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-[#B25749]" />
              <span>3. 全自動 SEO 引擎（RSS 外鏈分發 · IndexNow 秒推 · 每日定時排程）</span>
            </h2>
            <p className="text-xs text-[#6A655D]">
              免裝 n8n 也能讓網站每天定時自己寫專欄、通知搜尋引擎收錄、生成日常推文並推到手機；外部平台只要綁一次 RSS 即可自動同步。
            </p>
          </div>
        </div>

        {/* RSS Syndication + IndexNow Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* RSS 2.0 Feeds */}
          <div className="rounded-xl border border-[#E5DFD5] bg-[#F6F3EC]/60 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-semibold text-[#1E1D1B] inline-flex items-center gap-1.5">
                <Rss className="w-3.5 h-3.5 text-[#B25749]" />
                <span>標準 RSS 2.0 自動分發源（綁定 Pinterest / Buffer / Postiz / Blogger）</span>
              </div>
            </div>
            <div className="space-y-2">
              {rssFeeds.map((feed) => (
                <div
                  key={feed.id}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#FCFBF8] border border-[#E8E2D7] text-xs"
                >
                  <div className="min-w-0">
                    <span className="font-medium text-[#1E1D1B] mr-2">{feed.label}</span>
                    <span className="font-mono text-[11px] text-[#6A655D] break-all">{feed.url}</span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => copyText(feed.id, feed.url)}
                      className="h-7 px-2.5 rounded border border-[#CFC7BA] bg-[#F6F3EC] text-[11px] text-[#1E1D1B] hover:border-[#B25749] inline-flex items-center gap-1 cursor-pointer"
                    >
                      {copiedId === feed.id ? <Check className="w-3 h-3 text-[#2E7D5B]" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedId === feed.id ? '已複製' : '複製'}</span>
                    </button>
                    <a
                      href={feed.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-7 px-2 rounded border border-[#DFD9CE] text-[11px] text-[#6A655D] hover:text-[#1E1D1B] inline-flex items-center"
                      title="開啟預覽"
                    >
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* IndexNow Instant Search Engine Ping */}
          <div className="rounded-xl border border-[#E5DFD5] bg-[#F6F3EC]/60 p-4 flex flex-col justify-between space-y-3">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-semibold text-[#1E1D1B] inline-flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-[#2E7D5B]" />
                  <span>IndexNow 搜尋引擎秒推（Bing / Yandex / Naver）</span>
                </div>
                <span className="text-[11px] text-[#2E7D5B] bg-[#EAF4EE] px-2 py-0.5 rounded font-medium">
                  發文時自動觸發
                </span>
              </div>
              <p className="text-xs text-[#6A655D] leading-relaxed">
                每當站內發布新文章時，伺服器會自動向 IndexNow 推送最新網址加速收錄，並自動提供驗證檔：
              </p>
              {status?.indexNowKey && (
                <div className="px-3 py-2 rounded-lg bg-[#FCFBF8] border border-[#E8E2D7] text-[11px] font-mono text-[#4A463F] break-all">
                  {baseUrl}/{status.indexNowKey}.txt
                </div>
              )}
              {status?.lastIndexNowStatus && (
                <div className="text-[11px] text-[#6A655D]">
                  最近狀態：{status.lastIndexNowStatus}
                  {status.lastIndexNowAt ? `（${new Date(status.lastIndexNowAt).toLocaleString()}）` : ''}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={handlePushIndexNow}
                disabled={pushingIndexNow}
                className="h-9 px-4 rounded-xl bg-[#1E1D1B] hover:bg-[#B25749] disabled:opacity-60 text-[#FCFBF8] text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                {pushingIndexNow ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Globe className="w-3.5 h-3.5" />}
                <span>{pushingIndexNow ? '推送中…' : '立即推送全站公開頁面至 IndexNow'}</span>
              </button>
              {indexNowFeedback && (
                <div className={`text-[11px] ${indexNowFeedback.ok ? 'text-[#2E7D5B]' : 'text-[#8C6A3A]'}`}>
                  {indexNowFeedback.text}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Built-In Daily Auto-Scheduler Config Card */}
        <div className="rounded-xl border border-[#DFD9CE] bg-[#FAF7F2] p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-sm font-serif font-semibold text-[#1E1D1B]">
                站內每日全自動排程開關（免 n8n · 伺服器自動跑）
              </div>
              <p className="text-xs text-[#6A655D]">
                每天固定時間（台北／上海時間 UTC+8）自動執行，無須人工值守。
              </p>
            </div>
            <label className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl border border-[#DFD9CE] bg-[#FCFBF8] cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={schedulerForm.enabled}
                onChange={(e) => setSchedulerForm((prev) => ({ ...prev, enabled: e.target.checked }))}
                className="w-4 h-4 accent-[#B25749]"
              />
              <span className="text-xs font-medium text-[#1E1D1B]">
                {schedulerForm.enabled ? '排程已開啟' : '啟用每日自動排程'}
              </span>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-xs text-[#6A655D]">每日執行時間（UTC+8）</label>
              <select
                value={schedulerForm.runHourUtc8}
                onChange={(e) =>
                  setSchedulerForm((prev) => ({ ...prev, runHourUtc8: Number(e.target.value) }))
                }
                className="w-full h-10 px-3 rounded-xl border border-[#CFC7BA] bg-white text-xs text-[#1E1D1B]"
              >
                {Array.from({ length: 24 }, (_, h) => (
                  <option key={h} value={h}>
                    每天 {String(h).padStart(2, '0')}:00
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs text-[#6A655D]">每日自動生成語系</label>
              <select
                value={schedulerForm.lang}
                onChange={(e) =>
                  setSchedulerForm((prev) => ({ ...prev, lang: e.target.value as Lang }))
                }
                className="w-full h-10 px-3 rounded-xl border border-[#CFC7BA] bg-white text-xs text-[#1E1D1B]"
              >
                <option value="zh-TW">繁體中文（台灣／港澳）</option>
                <option value="zh-CN">简体中文（中国大陆）</option>
                <option value="ja-JP">日本語（日本市場）</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs text-[#6A655D]">自動推文語氣</label>
              <select
                value={schedulerForm.tone}
                onChange={(e) =>
                  setSchedulerForm((prev) => ({
                    ...prev,
                    tone: e.target.value as SocialPostToneKey,
                  }))
                }
                className="w-full h-10 px-3 rounded-xl border border-[#CFC7BA] bg-white text-xs text-[#1E1D1B]"
              >
                <option value="friend_casual">朋友安利 · 日常碎念（最自然）</option>
                <option value="funny_relatable">幽默吐槽 · 搞笑反差</option>
                <option value="warm_story">溫暖陪伴 · 深夜聊天</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs text-[#3F3C36]">
            <label className="flex items-start gap-2.5 p-3 rounded-xl bg-[#FCFBF8] border border-[#E8E2D7] cursor-pointer">
              <input
                type="checkbox"
                checked={schedulerForm.generateArticle}
                onChange={(e) =>
                  setSchedulerForm((prev) => ({ ...prev, generateArticle: e.target.checked }))
                }
                className="mt-0.5 accent-[#B25749]"
              />
              <div>
                <div className="font-medium text-[#1E1D1B]">自動撰寫今日干支 SEO 專欄</div>
                <div className="text-[11px] text-[#6A655D]">依當日真實干支節氣生成 1000 字長尾 SEO 文章</div>
              </div>
            </label>

            <label className="flex items-start gap-2.5 p-3 rounded-xl bg-[#FCFBF8] border border-[#E8E2D7] cursor-pointer">
              <input
                type="checkbox"
                checked={schedulerForm.autoPublishArticle}
                disabled={!schedulerForm.generateArticle}
                onChange={(e) =>
                  setSchedulerForm((prev) => ({ ...prev, autoPublishArticle: e.target.checked }))
                }
                className="mt-0.5 accent-[#B25749]"
              />
              <div className={!schedulerForm.generateArticle ? 'opacity-50' : ''}>
                <div className="font-medium text-[#1E1D1B]">寫完直接公開發布 ＋ 自動推 IndexNow / RSS</div>
                <div className="text-[11px] text-[#6A655D]">不勾選時會先進草稿箱等您審閱後再發布</div>
              </div>
            </label>

            <label className="flex items-start gap-2.5 p-3 rounded-xl bg-[#FCFBF8] border border-[#E8E2D7] cursor-pointer">
              <input
                type="checkbox"
                checked={schedulerForm.generateSocialPosts}
                onChange={(e) =>
                  setSchedulerForm((prev) => ({ ...prev, generateSocialPosts: e.target.checked }))
                }
                className="mt-0.5 accent-[#B25749]"
              />
              <div>
                <div className="font-medium text-[#1E1D1B]">自動生成 4 平台日常風推文包</div>
                <div className="text-[11px] text-[#6A655D]">同步產出 Threads、X、小紅書、IG 非廣告感分享文</div>
              </div>
            </label>

            <label className="flex items-start gap-2.5 p-3 rounded-xl bg-[#FCFBF8] border border-[#E8E2D7] cursor-pointer">
              <input
                type="checkbox"
                checked={schedulerForm.autoPushSocial}
                disabled={!schedulerForm.generateSocialPosts}
                onChange={(e) =>
                  setSchedulerForm((prev) => ({ ...prev, autoPushSocial: e.target.checked }))
                }
                className="mt-0.5 accent-[#B25749]"
              />
              <div className={!schedulerForm.generateSocialPosts ? 'opacity-50' : ''}>
                <div className="font-medium text-[#1E1D1B]">生成後自動推播到手機（Telegram / Webhook）</div>
                <div className="text-[11px] text-[#6A655D]">每天早上直接滑手機 2 分鐘複製貼上發布</div>
              </div>
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleSaveScheduler}
                disabled={savingScheduler}
                className="h-9 px-4 rounded-xl bg-[#1E1D1B] hover:bg-[#32302C] disabled:opacity-60 text-[#FCFBF8] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                {savingScheduler ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                <span>儲存排程設定</span>
              </button>
              <button
                type="button"
                onClick={handleRunDailySchedulerNow}
                disabled={runningDailyNow}
                className="h-9 px-4 rounded-xl bg-[#B25749] hover:bg-[#9B483B] disabled:opacity-60 text-[#FCFBF8] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                {runningDailyNow ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                <span>{runningDailyNow ? '正在執行完整每日流程…' : '立即試跑一次每日排程'}</span>
              </button>
            </div>
            {schedulerSavedMsg && (
              <span className="text-xs text-[#2E7D5B]">{schedulerSavedMsg}</span>
            )}
          </div>

          {(dailyRunMsg || schedulerForm.lastRunStatus) && (
            <div
              className={`p-3 rounded-xl border text-xs ${
                dailyRunMsg
                  ? dailyRunMsg.ok
                    ? 'bg-[#EAF4EE] border-[#BBDAC6] text-[#235E44]'
                    : 'bg-[#FDF2F0] border-[#E6B8AF] text-[#9A3327]'
                  : 'bg-[#FCFBF8] border-[#E8E2D7] text-[#4A463F]'
              }`}
            >
              {dailyRunMsg
                ? dailyRunMsg.text
                : `上次執行（${schedulerForm.lastRunAt ? new Date(schedulerForm.lastRunAt).toLocaleString() : schedulerForm.lastRunDate}）：${schedulerForm.lastRunStatus}`}
            </div>
          )}
        </div>
      </section>

      {/* SECTION 4: Optional Advanced n8n & API Key */}
      <section className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl overflow-hidden">
        <button
          type="button"
          onClick={() => setShowAdvancedN8n((v) => !v)}
          className="w-full px-5 sm:px-6 py-4 flex items-center justify-between gap-3 text-left hover:bg-[#F6F3EC]/60 transition-colors cursor-pointer"
        >
          <div className="space-y-0.5">
            <div className="text-sm font-serif font-semibold text-[#1E1D1B] inline-flex items-center gap-2">
              <Workflow className="w-4 h-4 text-[#6B8874]" />
              <span>進階選項：外部 n8n API 密鑰與接口（選配）</span>
            </div>
            <p className="text-xs text-[#6A655D]">
              若同時要串接外部 n8n 或自訂腳本呼叫本站，才需展開產生 X-API-Key。
            </p>
          </div>
          {showAdvancedN8n ? (
            <ChevronUp className="w-4 h-4 text-[#6A655D] shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[#6A655D] shrink-0" />
          )}
        </button>

        {showAdvancedN8n && (
          <div className="px-5 sm:px-6 pb-6 pt-2 border-t border-[#EDE8DF] space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="text-xs font-medium text-[#1E1D1B] inline-flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-[#B25749]" />
                  <span>入站自動化 API Key（X-API-Key）</span>
                </div>
                <p className="text-[11px] text-[#6A655D]">
                  伺服器僅保存雜湊值；產生新密鑰時只會顯示一次。
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onGenerateKey}
                  disabled={loading}
                  className="h-8 px-3 rounded-lg bg-[#1E1D1B] text-[#FCFBF8] text-xs font-medium hover:bg-[#32302C] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>{status?.configured ? '輪換新密鑰' : '產生 API Key'}</span>
                </button>
                {status?.source === 'generated' && (
                  <button
                    type="button"
                    onClick={onRevokeKey}
                    disabled={loading}
                    className="h-8 px-3 rounded-lg border border-[#B25749]/40 text-xs text-[#B25749] hover:bg-[#B25749]/8 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>撤銷</span>
                  </button>
                )}
              </div>
            </div>

            {freshApiKey && (
              <div className="p-3.5 rounded-xl bg-[#FAF5EE] border border-[#B25749]/40 space-y-2">
                <div className="text-xs font-medium text-[#B25749]">
                  請立即複製保存（離開後將不再顯示明文）：
                </div>
                <div className="flex items-center gap-2">
                  <code className="flex-1 px-3 py-2 rounded-lg bg-[#FCFBF8] border border-[#DFD9CE] text-xs font-mono text-[#1E1D1B] break-all">
                    {freshApiKey}
                  </code>
                  <button
                    type="button"
                    onClick={() => copyText('fresh-key', freshApiKey)}
                    className="h-9 px-3 rounded-lg bg-[#B25749] text-[#FCFBF8] text-xs font-medium inline-flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    {copiedId === 'fresh-key' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedId === 'fresh-key' ? '已複製' : '複製'}</span>
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
              {[
                {
                  id: 'ep-posts',
                  method: 'POST',
                  label: '定時自動推文＋推播接口',
                  url: `${baseUrl}/api/automation/generate-posts`,
                  hint: '單一請求完成今日自然風推文生成並推到手機',
                },
                {
                  id: 'ep-brief',
                  method: 'GET',
                  label: '今日真實干支簡報接口',
                  url: `${baseUrl}/api/automation/daily-brief`,
                  hint: '回傳公農曆、四柱干支、納音、節氣與宜忌 JSON',
                },
                {
                  id: 'ep-art',
                  method: 'POST',
                  label: 'SEO 專欄自動寫入草稿箱',
                  url: `${baseUrl}/api/automation/articles`,
                  hint: '寫入草稿箱或直接發布（發布時自動觸發 IndexNow）',
                },
              ].map((ep) => (
                <div
                  key={ep.id}
                  className="p-3.5 rounded-xl bg-[#F6F3EC]/70 border border-[#E5DFD5] space-y-2 flex flex-col justify-between"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[#1E1D1B]">{ep.label}</span>
                      <span className="text-[10px] font-mono text-[#B25749] font-semibold">{ep.method}</span>
                    </div>
                    <div className="text-[11px] font-mono text-[#4A463F] break-all">{ep.url}</div>
                    <p className="text-[11px] text-[#6A655D]">{ep.hint}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyText(ep.id, ep.url)}
                    className="self-start text-[11px] text-[#6A655D] hover:text-[#B25749] inline-flex items-center gap-1 cursor-pointer"
                  >
                    {copiedId === ep.id ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedId === ep.id ? '已複製網址' : '複製接口網址'}</span>
                  </button>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Workflow Card A: Multi-Platform Social Auto-Post */}
              <div className="p-4 rounded-xl bg-[#F6F3EC]/75 border border-[#DFD9CE] flex flex-col justify-between space-y-3">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#1E1D1B]">
                      工作流 A：多平台社媒自動發文（X / Threads / Telegram 頻道）
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#FAF4EA] text-[#7A5D3A] border border-[#E5D7C1] shrink-0">
                      每日 08:30
                    </span>
                  </div>
                  <p className="text-[11px] text-[#6A655D] leading-relaxed">
                    匯入 n8n 後，每天自動呼叫 <span className="font-mono">/api/automation/generate-posts</span>，並直接從 <span className="font-mono">publishMap</span> 取出已裁切好字數上限的文案，同步發到 X、Threads 官方 API 與 Telegram 頻道（不用的節點按 D 停用即可）。
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={downloadSocialAutoPostWorkflow}
                    className="h-8 px-3 rounded-lg bg-[#1E1D1B] hover:bg-[#B25749] text-[#FCFBF8] text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>下載多平台發文 JSON</span>
                  </button>
                  <a
                    href="https://n8n.shimaolab.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-8 px-3 rounded-lg border border-[#B25749]/40 text-xs text-[#B25749] hover:bg-[#B25749]/8 inline-flex items-center gap-1"
                  >
                    <span>打開 n8n 匯入</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              {/* Workflow Card B: Booking -> Google Sheets CRM */}
              <div className="p-4 rounded-xl bg-[#F6F3EC]/75 border border-[#DFD9CE] flex flex-col justify-between space-y-3">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#1E1D1B]">
                      工作流 B：客戶預約自動寫入 Google Sheets（14 欄建檔）
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#EAF4EE] text-[#2E7D5B] shrink-0">
                      即時觸發
                    </span>
                  </div>
                  <p className="text-[11px] text-[#6A655D] leading-relaxed">
                    客戶送出帶盤預約單（或點擊上方「模擬預約單推播」）時，自動把預約編號、聯繫方式、八字四柱、紫微命宮與問題寫入 Google 試算表。
                  </p>
                  <div className="px-2.5 py-1.5 rounded-lg bg-[#FCFBF8] border border-[#E5DFD5] text-[10px] font-mono text-[#4A463F] break-all">
                    N8N_BOOKING_WEBHOOK_URL=https://n8n.shimaolab.com/webhook/tokineko-booking
                  </div>
                  <div className="text-[10px] text-[#6A655D] leading-snug">
                    表頭（14 欄）：{BOOKING_SHEET_HEADERS.join(' · ')}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={downloadBookingSheetsWorkflow}
                    className="h-8 px-3 rounded-lg bg-[#B25749] hover:bg-[#9B483B] text-[#FCFBF8] text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>下載預約寫表 JSON</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => copyText('sheet-headers', BOOKING_SHEET_HEADER_TSV)}
                    className="h-8 px-3 rounded-lg border border-[#CFC7BA] bg-[#FCFBF8] hover:border-[#1E1D1B] text-xs text-[#1E1D1B] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedId === 'sheet-headers' ? (
                      <Check className="w-3.5 h-3.5 text-[#2E7D5B]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedId === 'sheet-headers' ? '已複製表頭（貼到 A1）' : '複製試算表表頭'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      copyText(
                        'n8n-webhook-env',
                        'N8N_BOOKING_WEBHOOK_URL=https://n8n.shimaolab.com/webhook/tokineko-booking'
                      )
                    }
                    className="h-8 px-2.5 rounded-lg border border-[#DFD9CE] text-[11px] text-[#6A655D] hover:text-[#1E1D1B] inline-flex items-center gap-1 cursor-pointer"
                  >
                    {copiedId === 'n8n-webhook-env' ? (
                      <Check className="w-3 h-3 text-[#2E7D5B]" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                    <span>{copiedId === 'n8n-webhook-env' ? '已複製 .env' : '複製 .env'}</span>
                  </button>
                </div>
              </div>

              {/* Workflow Card C: Automated Daily Data Backup (Google Drive + Telegram) */}
              <div className="lg:col-span-2 p-4 rounded-xl bg-[#F6F3EC]/75 border border-[#DFD9CE] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-[#1E1D1B]">
                      工作流 C：每日全站資料自動備份（Google Drive ＋ Telegram 通知）
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#EAF4EE] text-[#2E7D5B]">
                      原子寫入 ＋ .bak 防損保護已啟用
                    </span>
                  </div>
                  <p className="text-[11px] text-[#6A655D] leading-relaxed">
                    後端已升級為 fsync 原子寫入與自動 <span className="font-mono">.bak</span> 災難回滾保護；匯入此 n8n 流程後，每天 03:00 自動抓取 <span className="font-mono">GET /api/automation/backup</span>（已去敏、不含密碼雜湊）備份至雲端硬碟。
                  </p>
                  {backupFeedback && (
                    <div className="text-[11px] text-[#2E7D5B] font-medium">{backupFeedback}</div>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleManualBackupDownload}
                    disabled={downloadingBackup}
                    className="h-8 px-3 rounded-lg bg-[#1E1D1B] hover:bg-[#32302C] disabled:opacity-60 text-[#FCFBF8] text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    {downloadingBackup ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Download className="w-3.5 h-3.5" />
                    )}
                    <span>立即下載今日備份 JSON</span>
                  </button>
                  <button
                    type="button"
                    onClick={downloadDailyBackupWorkflow}
                    className="h-8 px-3 rounded-lg border border-[#B25749]/45 bg-[#FCFBF8] hover:bg-[#FAF2EE] text-[#B25749] text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>下載 n8n 每日備份 JSON</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
