import React, { useEffect, useState } from 'react';
import {
  BellRing,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  ExternalLink,
  KeyRound,
  Loader2,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
  Workflow,
  AlertCircle,
} from 'lucide-react';
import type { Lang } from '../lib/i18n';
import type {
  AutomationStatus,
  PushTestResult,
  SocialPlatformKey,
  SocialPostBatchRecord,
  SocialPostItem,
  SocialPostThemeKey,
} from '../lib/cmsTypes';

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
  threads: { label: 'Threads (脆)', tag: '對話互動型', accent: 'text-[#1E1D1B]' },
  x: { label: 'X (Twitter)', tag: '精煉金句型', accent: 'text-[#1E1D1B]' },
  xiaohongshu: { label: '小紅書', tag: '圖文筆記型', accent: 'text-[#B25749]' },
  instagram: { label: 'Instagram', tag: '宋式美學型', accent: 'text-[#7A5D3A]' },
};

const THEME_OPTIONS: Array<{ id: SocialPostThemeKey; label: string; sub: string }> = [
  { id: 'daily_ganzhi', label: '今日真實干支日籤', sub: '自動抓取當日干支、納音、節氣宜忌' },
  { id: 'compat_hook', label: '雙人合盤共鳴話題', sub: '切入情侶／曖昧互補與六邊形戰力對比' },
  { id: 'ziwei_story', label: '紫微主星性格反差', sub: '白話拆解十二宮與主星反差魅力' },
  { id: 'shensha_viral', label: '神煞與稀有命格科普', sub: '把華蓋／紅鸞／貴人轉譯成天賦洞察' },
  { id: 'custom', label: '自訂靈感主題', sub: '依下方輸入的自訂切入點客製撰寫' },
];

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
  const [showAdvancedN8n, setShowAdvancedN8n] = useState(false);

  // Live Push Test state
  const [pushMode, setPushMode] = useState<'booking_sample' | 'custom'>('booking_sample');
  const [customPushTitle, setCustomPushTitle] = useState('🐾 時猫觀象 · 手機推播連線測試');
  const [customPushMsg, setCustomPushMsg] = useState(
    '這是一則來自後台的測試推播。收到此訊息即代表新預約與自動推文皆可正常送達您的手機。'
  );
  const [pushingTest, setPushingTest] = useState(false);
  const [pushTestResult, setPushTestResult] = useState<PushTestResult | null>(null);
  const [pushError, setPushError] = useState('');

  // Auto Social Post Studio state
  const [postLang, setPostLang] = useState<Lang>('zh-TW');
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

  const baseUrl = typeof window !== 'undefined' ? window.location.origin : 'https://shimaolab.com';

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
          theme: postTheme,
          customTopic,
          platforms: selectedPlatforms,
          autoPush: autoPushAfterGen,
        }),
      });
      const data = (await res.json()) as {
        batch?: SocialPostBatchRecord;
        batches?: SocialPostBatchRecord[];
        pushResult?: PushTestResult | null;
        error?: string;
      };
      if (!res.ok || !data.batch) {
        setGenError(data.error || '自動推文生成失敗，請確認 GEMINI_API_KEY 設定');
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
    } catch {
      setGenError('連線逾時，請稍後再試');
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

  const formatPostCopyText = (item: SocialPostItem) => {
    const tags = item.hashtags.map((h) => `#${h}`).join(' ');
    return [item.title, '', item.body, item.ctaLine ? `\n${item.ctaLine}` : '', tags ? `\n${tags}` : '']
      .filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''))
      .join('\n')
      .trim();
  };

  // Optional n8n daily cron workflow that calls our own server-side /api/automation/generate-posts
  const n8nDailyPostWorkflowJson = JSON.stringify(
    {
      name: '時猫觀象 · 每日 08:30 自動生產多平台推文並推送手機',
      nodes: [
        {
          parameters: {
            rule: {
              interval: [{ field: 'cronExpression', expression: '30 8 * * *' }],
            },
          },
          id: 'schedule-daily',
          name: '每日 08:30 觸發',
          type: 'n8n-nodes-base.scheduleTrigger',
          typeVersion: 1.2,
          position: [220, 300],
        },
        {
          parameters: {
            method: 'POST',
            url: `${baseUrl}/api/automation/generate-posts`,
            sendHeaders: true,
            headerParameters: {
              parameters: [
                { name: 'X-API-Key', value: freshApiKey || 'YOUR_TOKINEKO_API_KEY' },
                { name: 'Content-Type', value: 'application/json' },
              ],
            },
            sendBody: true,
            specifyBody: 'json',
            jsonBody: JSON.stringify({
              lang: 'zh-TW',
              theme: 'daily_ganzhi',
              platforms: ['threads', 'x', 'xiaohongshu', 'instagram'],
              autoPush: true,
            }),
          },
          id: 'generate-and-push',
          name: '一鍵生成今日干支推文並推送手機',
          type: 'n8n-nodes-base.httpRequest',
          typeVersion: 4.2,
          position: [520, 300],
        },
      ],
      connections: {
        '每日 08:30 觸發': {
          main: [[{ node: '一鍵生成今日干支推文並推送手機', type: 'main', index: 0 }]],
        },
      },
      settings: { timezone: 'Asia/Taipei' },
    },
    null,
    2
  );

  const downloadN8nWorkflow = () => {
    const blob = new Blob([n8nDailyPostWorkflowJson], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'tokineko-daily-social-posts-n8n.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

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
            免架 n8n，伺服器直接把新預約與自動生成的每日推文推到你的 Telegram 手機端。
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
            可填 n8n、Discord、飛書或企業微信 Webhook，新預約與推文一鍵觸發通知。
          </p>
        </div>

        <div className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#6A655D]">站內自動推文引擎（Gemini）</span>
            <span
              className={`text-xs font-medium ${
                status?.geminiConfigured ? 'text-[#2E7D5B]' : 'text-[#B25749]'
              }`}
            >
              {status?.geminiConfigured ? '已就緒' : '缺少 GEMINI_API_KEY'}
            </span>
          </div>
          <div className="text-sm font-serif font-semibold text-[#1E1D1B]">
            真實干支 × 多平台推文工坊
          </div>
          <p className="text-xs text-[#6A655D] leading-relaxed">
            免裝 Dify，直接依今日真實曆法干支一鍵產出 Threads、X、小紅書、IG 貼文。
          </p>
        </div>

        <div className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#6A655D]">外部排程入站密鑰</span>
            <span
              className={`text-xs font-medium ${
                status?.configured ? 'text-[#2E7D5B]' : 'text-[#9A9389]'
              }`}
            >
              {status?.configured ? `已啟用 (${status.keyPrefix})` : '未產生（可選）'}
            </span>
          </div>
          <div className="text-sm font-serif font-semibold text-[#1E1D1B]">
            X-API-Key（可選配定時任務）
          </div>
          <p className="text-xs text-[#6A655D] leading-relaxed">
            若之後想用 n8n 或 Cron 每天早上自動觸發生成推文，才需要此密鑰。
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
              立即發送一則真實推播到已設定的管道，驗證客戶提交預約單或推文生成時能否秒收通知。
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="h-9 px-3 rounded-lg border border-[#CFC7BA] bg-[#F6F3EC] text-xs text-[#1E1D1B] hover:bg-[#EDE8DF] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>重新檢查狀態</span>
            </button>
          </div>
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

      {/* SECTION 2: One-Click Auto Social Post Generator Studio */}
      <section className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EDE8DF] pb-4">
          <div className="space-y-1">
            <h2 className="text-base font-serif font-semibold text-[#1E1D1B] inline-flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#B25749]" />
              <span>2. 一鍵自動推文生產工坊（Threads · X · 小紅書 · Instagram）</span>
            </h2>
            <p className="text-xs text-[#6A655D]">
              自動讀取今日真實公曆／農曆干支與節氣，直接產出符合各平台語感的爆款推文與配圖建議，並支援一鍵推送到手機方便發布。
            </p>
          </div>
          {batches.length > 0 && (
            <div className="text-xs text-[#6A655D] shrink-0">
              已保存 <span className="font-mono text-[#1E1D1B]">{batches.length}</span> 組歷史推文包
            </div>
          )}
        </div>

        {/* Controls Grid */}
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

        {/* Theme Picker */}
        <div className="space-y-2">
          <label className="text-xs font-medium text-[#4A463F]">3. 內容切入方向</label>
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
              補充靈感／想推的賣點（選填）
            </label>
            <input
              type="text"
              value={customTopic}
              onChange={(e) => setCustomTopic(e.target.value)}
              placeholder="例如：今天想多強調「雙人六邊形戰力對比圖」，引導情侶互相 tag 來測合盤…"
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
            <span>生成後自動推送到手機</span>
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
            <span>{generatingPosts ? '正在結合今日干支生成推文…' : '立即生成多平台推文'}</span>
          </button>
        </div>

        {genError && (
          <div className="p-3 rounded-xl bg-[#FDF2F0] border border-[#E6B8AF] text-xs text-[#9A3327] flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{genError}</span>
          </div>
        )}

        {postPushFeedback && (
          <div className="p-3 rounded-xl bg-[#F6F3EC] border border-[#DFD9CE] text-xs flex flex-wrap items-center justify-between gap-2">
            <span className={postPushFeedback.ok ? 'text-[#2E7D5B] font-medium' : 'text-[#8C6A3A]'}>
              {postPushFeedback.ok
                ? '已成功將推文推送至您的手機接收端！'
                : postPushFeedback.anyConfigured
                  ? `推播失敗：${postPushFeedback.channels.map((c) => c.error).filter(Boolean).join(' / ')}`
                  : '尚未設定 Telegram 或 Webhook，無法推播（您仍可直接點擊下方一鍵複製）。'}
            </span>
            <button
              type="button"
              onClick={() => setPostPushFeedback(null)}
              className="text-[#6A655D] hover:text-[#1E1D1B]"
            >
              關閉
            </button>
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
                            <span>{copiedId === copyId ? '已複製' : '複製全文'}</span>
                          </button>
                        </div>
                      </div>

                      <div className="text-sm font-serif font-semibold text-[#1E1D1B]">
                        {post.title}
                      </div>

                      {post.hook && (
                        <div className="text-[11px] text-[#9A3327] bg-[#FDECE9]/60 border border-[#E8C5BE] rounded-lg px-2.5 py-1.5">
                          吸睛開場：{post.hook}
                        </div>
                      )}

                      <div className="text-xs text-[#2C2A27] leading-[1.85] whitespace-pre-wrap bg-[#FCFBF8] border border-[#E8E2D7] rounded-lg p-3">
                        {post.body}
                      </div>

                      {post.ctaLine && (
                        <div className="text-[11px] text-[#4A463F]">
                          <span className="font-medium text-[#7A5D3A]">導流短句：</span>
                          {post.ctaLine}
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
                        <span className="font-medium text-[#1E1D1B]">配圖建議：</span>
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
              點擊上方「立即生成多平台推文」，系統會依今日真實干支與節氣，一次為您產出 Threads、X、小紅書、IG 文案。
            </p>
          </div>
        )}
      </section>

      {/* SECTION 3: Optional Advanced n8n / Cron Scheduling & API Key */}
      <section className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl overflow-hidden">
        <button
          type="button"
          onClick={() => setShowAdvancedN8n((v) => !v)}
          className="w-full px-5 sm:px-6 py-4 flex items-center justify-between gap-3 text-left hover:bg-[#F6F3EC]/60 transition-colors cursor-pointer"
        >
          <div className="space-y-0.5">
            <div className="text-sm font-serif font-semibold text-[#1E1D1B] inline-flex items-center gap-2">
              <Workflow className="w-4 h-4 text-[#6B8874]" />
              <span>進階設定：定時全自動排程（n8n / API 密鑰，可選）</span>
            </div>
            <p className="text-xs text-[#6A655D]">
              若想每天早上 08:30 自動觸發推文生產並推到手機，或串接外部排程時再展開設定。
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
            {/* API Key Management */}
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

            {/* Endpoints */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
              {[
                {
                  id: 'ep-posts',
                  method: 'POST',
                  label: '定時自動推文＋推播接口',
                  url: `${baseUrl}/api/automation/generate-posts`,
                  hint: '單一請求完成今日干支推文生成並推到 Telegram / Webhook',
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
                  hint: '傳入文章 JSON 寫入草稿箱或直接發布並更新 sitemap',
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

            {/* One-Click Download Minimal n8n Daily Auto-Post Workflow */}
            <div className="p-4 rounded-xl bg-[#F6F3EC]/65 border border-[#E5DFD5] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="text-xs font-medium text-[#1E1D1B]">
                  下載極簡版 n8n 每日定時推文工作流（只需 2 個節點）
                </div>
                <p className="text-[11px] text-[#6A655D]">
                  不需要在 n8n 寫複雜 Prompt，直接排程呼叫本站接口即可自動生成今日干支推文並推送手機。
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={downloadN8nWorkflow}
                  className="h-8 px-3 rounded-lg bg-[#1E1D1B] text-[#FCFBF8] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>下載工作流 JSON</span>
                </button>
                <a
                  href="https://n8n.shimaolab.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-8 px-3 rounded-lg border border-[#B25749]/40 text-xs text-[#B25749] hover:bg-[#B25749]/8 inline-flex items-center gap-1"
                >
                  <span>打開 n8n</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
