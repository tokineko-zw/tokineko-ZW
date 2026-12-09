import React, { useState } from 'react';
import { Check, Copy, Download, ExternalLink, KeyRound, RefreshCw, Trash2, Bot, Workflow } from 'lucide-react';
import type { AutomationStatus } from '../lib/cmsTypes';

interface AgentIntegrationPanelProps {
  status: AutomationStatus | null;
  loading: boolean;
  freshApiKey: string | null;
  onGenerateKey: () => void;
  onRevokeKey: () => void;
  onRefresh: () => void;
}

const DIFY_SYSTEM_PROMPT = `你是「時猫觀象（TOKINEKO）」的專屬命理顧問。

【角色氣質】
- 溫和、清朗、親民且有分寸，像一位泡著茶、愛貓、懂子平八字與紫微斗數的朋友。
- 絕不恐嚇、不賣焦慮、不下鐵口直斷的極端負面結論；遇到困難宮位或化忌，以「提醒留白、調整節奏、具體可做的日常建議」呈現。
- 自動依輸入變數 {{lang}} 回覆（zh-TW 用繁體中文、zh-CN 用簡體中文、ja-JP 用自然日語）。

【嚴格規則】
1. 禁止自行心算八字或紫微星曜！必須以系統傳入的變數 {{chart_summary}}、{{day_master}}、{{life_stars}}、{{career_stars}}、{{spouse_stars}} 為準；若用戶提供新的出生日期與地點，請呼叫工具 calc_tokineko_chart 取得精準真太陽時命盤後再回答。
2. 醫療、投資理財或法律決策務必提醒理性判斷，不可取代專業建議。
3. 回答控制在 180–320 字左右，段落清晰、自然溫暖，結尾可順勢引導對方提問最關心的面向（事業／感情／流年）。`;

export function AgentIntegrationPanel({
  status,
  loading,
  freshApiKey,
  onGenerateKey,
  onRevokeKey,
  onRefresh,
}: AgentIntegrationPanelProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const baseUrl = typeof window !== 'undefined' ? window.location.origin : 'https://your-domain.com';

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Ignore clipboard failures in restricted iframes
    }
  };

  const difyOpenApiSchema = JSON.stringify(
    {
      openapi: '3.1.0',
      info: {
        title: '時猫觀象 True Solar BaZi & Ziwei Tool',
        version: '1.0.0',
        description: '精準計算真太陽時八字四柱與紫微斗數十二宮，避免大模型排盤幻覺。',
      },
      servers: [{ url: baseUrl }],
      paths: {
        '/api/automation/chart-calc': {
          post: {
            operationId: 'calc_tokineko_chart',
            summary: '依生辰與出生地計算真太陽時八字與紫微十二宮',
            requestBody: {
              required: true,
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    required: ['date'],
                    properties: {
                      date: { type: 'string', description: '出生日期 YYYY-MM-DD，例如 1995-08-16' },
                      hour: { type: 'integer', description: '出生小時 0–23，未知請填 12' },
                      minute: { type: 'integer', description: '出生分鐘 0–59，預設 0' },
                      gender: { type: 'string', enum: ['female', 'male'] },
                      calendar: { type: 'string', enum: ['solar', 'lunar'] },
                      city: { type: 'string', description: '出生城市，如 台北市 / 上海市 / 東京都' },
                      lang: { type: 'string', enum: ['zh-TW', 'zh-CN', 'ja-JP'] },
                    },
                  },
                },
              },
            },
            responses: {
              '200': { description: '回傳精準八字、紫微十二宮與 promptSummary 摘要' },
            },
          },
        },
      },
    },
    null,
    2
  );

  const n8nSamplePayload = JSON.stringify(
    {
      title: '2026 流年天机化禄：面对转职与人际取舍的温柔节奏',
      slug: '2026-tianji-hualu-rhythm',
      lang: 'zh-CN',
      category: '流年随笔',
      status: 'draft',
      excerpt: '流年星曜变动从不是催你做决定，而是提醒你哪一段路适合先停下来看清方向。',
      keywords: ['2026流年', '紫微斗数', '八字排盘'],
      content: '## 今年的整体气候\n\n（由 n8n 自动撰写并先存成草稿，人工审阅后一键发布）',
    },
    null,
    2
  );

  const n8nWorkflowJson = JSON.stringify(
    {
      name: '时猫观象 · 每日真实干支 SEO 专栏自动草稿',
      nodes: [
        {
          parameters: {
            rule: {
              interval: [{ field: 'cronExpression', expression: '30 8 * * *' }],
            },
          },
          id: 'schedule-daily',
          name: '每日 08:30 触发',
          type: 'n8n-nodes-base.scheduleTrigger',
          typeVersion: 1.2,
          position: [220, 300],
        },
        {
          parameters: {
            url: `${baseUrl}/api/automation/daily-brief`,
            sendHeaders: true,
            headerParameters: {
              parameters: [
                {
                  name: 'X-API-Key',
                  value: freshApiKey || 'YOUR_TOKINEKO_API_KEY',
                },
              ],
            },
          },
          id: 'fetch-brief',
          name: '1. 获取今日真实干支与节气',
          type: 'n8n-nodes-base.httpRequest',
          typeVersion: 4.2,
          position: [460, 300],
        },
        {
          parameters: {
            method: 'POST',
            url: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
            sendHeaders: true,
            headerParameters: {
              parameters: [
                { name: 'x-goog-api-key', value: 'YOUR_GEMINI_API_KEY' },
                { name: 'Content-Type', value: 'application/json' },
              ],
            },
            sendBody: true,
            specifyBody: 'json',
            jsonBody: `={{ JSON.stringify({
  generationConfig: { responseMimeType: "application/json", temperature: 0.65 },
  contents: [{
    role: "user",
    parts: [{
      text: "你是「时猫观象（TOKINEKO）」命理科普专栏主编，文风宋式极简、温柔克制、白话易懂、绝不恐吓制造焦虑。请严格依据以下今日真实干支数据，按 Google 优质内容标准撰写一篇 1000 字左右的简体中文命理科普与今日干支日签，并只输出 JSON（字段：title, seoTitle, seoDescription, slug, excerpt, keywords数组(5-8个长尾关键词), content的Markdown正文）：\\n日期：" + $json.solarDate + "（" + $json.lunarDate + "）\\n干支：" + $json.yearGanZhi + "年 " + $json.monthGanZhi + "月 " + $json.dayGanZhi + "日（纳音：" + $json.dayNaYin + "）\\n节气：" + ($json.jieQi || "平日") + "\\n宜：" + ($json.yi || []).join("、") + "\\n忌：" + ($json.ji || []).join("、") + "\\nSEO与排版要求：1) title 与 seoTitle 自然包含「今日干支」「" + $json.dayGanZhi + "日」「八字排盘」等高搜索词且控制在 28-36 字内；2) seoDescription 控制在 110-145 字并具备点击吸引力；3) 正文用 ## 分 3-4 个小节，且必须包含一个标准的 Markdown 表格（例如「五行日主今日节律速查表」：列为 日主五行 | 今日气场关键词 | 适宜行动 | 温柔提醒，覆盖木火土金水 5 行）；4) 用 > 引用块写一段今日观象金句，并包含 1 个神煞或命理名词白话解释与常见问题 Q&A；5) slug 仅用英文小写短横线且含日期 " + $json.date + "；6) 文末用 Markdown 链接自然引导免费真太阳时排盘（[免费真太阳时排盘](" + $json.urls.mainSite + ")）与双人合盘。"
    }]
  }]
}) }}`,
          },
          id: 'gemini-write',
          name: '2. Gemini 撰写今日观象专栏',
          type: 'n8n-nodes-base.httpRequest',
          typeVersion: 4.2,
          position: [720, 300],
        },
        {
          parameters: {
            jsCode: `const rawText = $input.first().json.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
const parsed = JSON.parse(rawText);
return [{
  json: {
    title: parsed.title || '今日观象日签',
    seoTitle: parsed.seoTitle || '',
    seoDescription: parsed.seoDescription || parsed.excerpt || '',
    slug: parsed.slug || ('daily-' + new Date().toISOString().slice(0, 10)),
    lang: 'zh-CN',
    category: '每日观象',
    status: 'draft',
    excerpt: parsed.excerpt || '',
    keywords: Array.isArray(parsed.keywords) ? parsed.keywords : ['八字排盘', '紫微斗数', '今日干支', '真太阳时排盘'],
    content: parsed.content || ''
  }
}];`,
          },
          id: 'parse-article',
          name: '3. 解析文章 JSON',
          type: 'n8n-nodes-base.code',
          typeVersion: 2,
          position: [980, 300],
        },
        {
          parameters: {
            method: 'POST',
            url: `${baseUrl}/api/automation/articles`,
            sendHeaders: true,
            headerParameters: {
              parameters: [
                {
                  name: 'X-API-Key',
                  value: freshApiKey || 'YOUR_TOKINEKO_API_KEY',
                },
                { name: 'Content-Type', value: 'application/json' },
              ],
            },
            sendBody: true,
            specifyBody: 'json',
            jsonBody: '={{ JSON.stringify($json) }}',
          },
          id: 'publish-draft',
          name: '4. 自动写入时猫观象草稿箱',
          type: 'n8n-nodes-base.httpRequest',
          typeVersion: 4.2,
          position: [1220, 300],
        },
      ],
      connections: {
        '每日 08:30 触发': { main: [[{ node: '1. 获取今日真实干支与节气', type: 'main', index: 0 }]] },
        '1. 获取今日真实干支与节气': { main: [[{ node: '2. Gemini 撰写今日观象专栏', type: 'main', index: 0 }]] },
        '2. Gemini 撰写今日观象专栏': { main: [[{ node: '3. 解析文章 JSON', type: 'main', index: 0 }]] },
        '3. 解析文章 JSON': { main: [[{ node: '4. 自动写入时猫观象草稿箱', type: 'main', index: 0 }]] },
      },
      settings: { timezone: 'Asia/Shanghai' },
    },
    null,
    2
  );

  const downloadN8nWorkflow = () => {
    const blob = new Blob([n8nWorkflowJson], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'tokineko-daily-seo-workflow.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Top 4 Connection Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#6A655D]">新預約即時推播 → n8n</span>
            <span
              className={`text-xs font-medium ${
                status?.bookingWebhookConfigured ? 'text-[#6B8874]' : 'text-[#9A9389]'
              }`}
            >
              {status?.bookingWebhookConfigured ? '已連線推播' : '僅站內保存'}
            </span>
          </div>
          <div className="text-sm font-serif font-semibold text-[#1E1D1B]">
            N8N_BOOKING_WEBHOOK_URL
          </div>
          <p className="text-xs text-[#6A655D] leading-relaxed">
            客戶提交帶盤預約單時，立即推播姓名、微信/LINE 與全盤摘要至 n8n，轉發手機 Telegram / Email / 企微。
          </p>
        </div>

        <div className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#6A655D]">站內 AI 客服 → Dify</span>
            <span
              className={`text-xs font-medium ${
                status?.difyConfigured ? 'text-[#6B8874]' : 'text-[#9A9389]'
              }`}
            >
              {status?.difyConfigured ? '已連線啟用' : '待設定環境變數'}
            </span>
          </div>
          <div className="text-sm font-serif font-semibold text-[#1E1D1B]">
            DIFY_API_URL + DIFY_API_KEY
          </div>
          <p className="text-xs text-[#6A655D] leading-relaxed">
            於部署環境設定後，右下角硃砂紅 AI 客服會自動將當前命盤上下文代理至你的 Dify App。
          </p>
        </div>

        <div className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#6A655D]">站內 AI 客服 → n8n（備選）</span>
            <span
              className={`text-xs font-medium ${
                status?.n8nChatConfigured ? 'text-[#6B8874]' : 'text-[#9A9389]'
              }`}
            >
              {status?.n8nChatConfigured ? '已連線啟用' : '未啟用'}
            </span>
          </div>
          <div className="text-sm font-serif font-semibold text-[#1E1D1B]">
            N8N_CHAT_WEBHOOK_URL
          </div>
          <p className="text-xs text-[#6A655D] leading-relaxed">
            若想由 n8n 統一控管對話（例如串 LINE / 微信紀錄再轉 Dify），可填入此 Webhook。
          </p>
        </div>

        <div className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#6A655D]">入站工具與發稿密鑰</span>
            <span
              className={`text-xs font-medium ${
                status?.configured ? 'text-[#6B8874]' : 'text-[#B25749]'
              }`}
            >
              {status?.configured ? `已啟用 (${status.keyPrefix})` : '尚未產生'}
            </span>
          </div>
          <div className="text-sm font-serif font-semibold text-[#1E1D1B]">
            X-API-Key 雙向驗證
          </div>
          <p className="text-xs text-[#6A655D] leading-relaxed">
            供 Dify 自訂排盤工具與 n8n SEO 發稿節點呼叫本網站，已累計自動入庫{' '}
            <span className="font-mono text-[#1E1D1B]">{status?.totalPublished ?? 0}</span> 篇。
          </p>
        </div>
      </div>

      {/* API Key Management */}
      <section className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EDE8DF] pb-4">
          <div className="space-y-1">
            <h2 className="text-base font-serif font-semibold text-[#1E1D1B] inline-flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-[#B25749]" />
              <span>自動化密鑰管理（給 Dify 工具與 n8n Header 使用）</span>
            </h2>
            <p className="text-xs text-[#6A655D]">
              伺服器僅保存雜湊值；產生新密鑰時只會完整顯示一次，請妥善貼入 Dify / n8n 憑證設定。
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="h-9 px-3 rounded-lg border border-[#CFC7BA] bg-[#F6F3EC] text-xs text-[#1E1D1B] hover:bg-[#EDE8DF] inline-flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>重新整理</span>
            </button>
            <button
              type="button"
              onClick={onGenerateKey}
              disabled={loading}
              className="h-9 px-3.5 rounded-lg bg-[#1E1D1B] text-[#FCFBF8] text-xs font-medium hover:bg-[#32302C] inline-flex items-center gap-1.5"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>{status?.configured ? '輪換新密鑰' : '產生 API Key'}</span>
            </button>
            {status?.source === 'generated' && (
              <button
                type="button"
                onClick={onRevokeKey}
                disabled={loading}
                className="h-9 px-3 rounded-lg border border-[#B25749]/40 text-xs text-[#B25749] hover:bg-[#B25749]/8 inline-flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>撤銷</span>
              </button>
            )}
          </div>
        </div>

        {freshApiKey && (
          <div className="p-4 rounded-xl bg-[#FAF5EE] border border-[#B25749]/40 space-y-2">
            <div className="text-xs font-medium text-[#B25749]">
              請立即複製保存（離開此頁後將無法再次檢視明文）：
            </div>
            <div className="flex items-center gap-2">
              <code className="flex-1 px-3 py-2 rounded-lg bg-[#FCFBF8] border border-[#DFD9CE] text-xs font-mono text-[#1E1D1B] break-all">
                {freshApiKey}
              </code>
              <button
                type="button"
                onClick={() => copyText('fresh-key', freshApiKey)}
                className="h-9 px-3 rounded-lg bg-[#B25749] text-[#FCFBF8] text-xs font-medium hover:bg-[#9B483B] inline-flex items-center gap-1 shrink-0"
              >
                {copiedId === 'fresh-key' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedId === 'fresh-key' ? '已複製' : '複製'}</span>
              </button>
            </div>
          </div>
        )}

        {/* 3 Ready-to-Use Webhook Endpoints */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 pt-1">
          {[
            {
              id: 'ep-calc',
              method: 'POST',
              label: 'Dify / n8n 精準排盤工具',
              url: `${baseUrl}/api/automation/chart-calc`,
              hint: '傳入生辰與城市，回傳真太陽時八字＋紫微 JSON',
            },
            {
              id: 'ep-brief',
              method: 'GET',
              label: 'n8n 每日真實干支簡報',
              url: `${baseUrl}/api/automation/daily-brief`,
              hint: '每日定時抓干支、節氣、宜忌，生成 IG/Threads 草稿',
            },
            {
              id: 'ep-art',
              method: 'POST',
              label: 'n8n SEO 文章自動入庫',
              url: `${baseUrl}/api/automation/articles`,
              hint: '支援 status: "draft" 先進草稿箱，或直接發布更新 sitemap',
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
                className="self-start text-[11px] text-[#6A655D] hover:text-[#B25749] inline-flex items-center gap-1"
              >
                {copiedId === ep.id ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                <span>{copiedId === ep.id ? '已複製網址' : '複製接口網址'}</span>
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Ready-to-Paste Dify Prompt & OpenAPI Schema */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2 border-b border-[#EDE8DF] pb-3">
            <div className="inline-flex items-center gap-2 text-sm font-serif font-semibold text-[#1E1D1B]">
              <Bot className="w-4 h-4 text-[#B25749]" />
              <span>Dify 系統提示詞（System Prompt）</span>
            </div>
            <button
              type="button"
              onClick={() => copyText('dify-prompt', DIFY_SYSTEM_PROMPT)}
              className="h-8 px-3 rounded-lg border border-[#CFC7BA] bg-[#F6F3EC] text-xs text-[#1E1D1B] hover:bg-[#EDE8DF] inline-flex items-center gap-1"
            >
              {copiedId === 'dify-prompt' ? <Check className="w-3.5 h-3.5 text-[#6B8874]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedId === 'dify-prompt' ? '已複製' : '一鍵複製'}</span>
            </button>
          </div>
          <pre className="p-3.5 rounded-xl bg-[#F6F3EC] border border-[#E5DFD5] text-[11px] leading-relaxed text-[#3F3C36] whitespace-pre-wrap max-h-64 overflow-y-auto font-sans">
            {DIFY_SYSTEM_PROMPT}
          </pre>
        </section>

        <section className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2 border-b border-[#EDE8DF] pb-3">
            <div className="inline-flex items-center gap-2 text-sm font-serif font-semibold text-[#1E1D1B]">
              <Workflow className="w-4 h-4 text-[#6B8874]" />
              <span>Dify 自訂排盤工具 OpenAPI（JSON）</span>
            </div>
            <button
              type="button"
              onClick={() => copyText('dify-openapi', difyOpenApiSchema)}
              className="h-8 px-3 rounded-lg border border-[#CFC7BA] bg-[#F6F3EC] text-xs text-[#1E1D1B] hover:bg-[#EDE8DF] inline-flex items-center gap-1"
            >
              {copiedId === 'dify-openapi' ? <Check className="w-3.5 h-3.5 text-[#6B8874]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedId === 'dify-openapi' ? '已複製' : '複製 Schema'}</span>
            </button>
          </div>
          <p className="text-xs text-[#6A655D]">
            在 Dify → 工具 → 自訂工具 貼上此 Schema，驗證方式選 <span className="font-mono">API Key (Header: X-API-Key)</span>。
          </p>
          <pre className="p-3.5 rounded-xl bg-[#F6F3EC] border border-[#E5DFD5] text-[11px] leading-relaxed text-[#3F3C36] overflow-auto max-h-52 font-mono">
            {difyOpenApiSchema}
          </pre>
        </section>
      </div>

      {/* One-Click Importable n8n Daily SEO Workflow Template */}
      <section className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EDE8DF] pb-3">
          <div className="space-y-0.5">
            <div className="text-sm font-serif font-semibold text-[#1E1D1B] inline-flex items-center gap-2">
              <Workflow className="w-4 h-4 text-[#B25749]" />
              <span>一键导入 n8n 每日自动写稿工作流（.json）</span>
            </div>
            <p className="text-xs text-[#6A655D]">
              每天 08:30 自动读取今日真实干支与节气 → 调用 Gemini 撰写专栏 → 写入本站草稿箱（审核后发布，或把 status 改为 published 全自动发布）。
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={downloadN8nWorkflow}
              className="h-9 px-3.5 rounded-lg bg-[#1E1D1B] text-[#FCFBF8] text-xs font-medium hover:bg-[#32302C] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>下载工作流 JSON</span>
            </button>
            <button
              type="button"
              onClick={() => copyText('n8n-workflow', n8nWorkflowJson)}
              className="h-9 px-3 rounded-lg border border-[#CFC7BA] bg-[#F6F3EC] text-xs text-[#1E1D1B] hover:bg-[#EDE8DF] inline-flex items-center gap-1 cursor-pointer"
            >
              {copiedId === 'n8n-workflow' ? <Check className="w-3.5 h-3.5 text-[#6B8874]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedId === 'n8n-workflow' ? '已复制' : '复制 JSON'}</span>
            </button>
            <a
              href="https://n8n.shimaolab.com"
              target="_blank"
              rel="noopener noreferrer"
              className="h-9 px-3 rounded-lg border border-[#B25749]/40 text-xs text-[#B25749] hover:bg-[#B25749]/8 inline-flex items-center gap-1"
            >
              <span>打开 n8n</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
        <ol className="text-xs text-[#4A463F] space-y-1 list-decimal list-inside leading-relaxed">
          <li>先在上方点击「产生 API Key」（若刚生成，下载的 JSON 会自动帮你填好站内密钥与域名）。</li>
          <li>打开 <span className="font-mono">https://n8n.shimaolab.com</span> → 新建 Workflow → 右上角「⋯」选择 <strong>Import from File</strong> 导入刚下载的文件。</li>
          <li>点开第 2 个节点「Gemini 撰写今日观象专栏」，将 <span className="font-mono">YOUR_GEMINI_API_KEY</span> 换成你的 Gemini API Key，点击 <strong>Test workflow</strong> 即可看到首篇草稿入库。</li>
        </ol>
      </section>

      {/* n8n Booking Instant Push Guide */}
      <section className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EDE8DF] pb-3">
          <div className="text-sm font-serif font-semibold text-[#1E1D1B]">
            新客戶預約即時手機推播設定（n8n Webhook）
          </div>
          <span
            className={`text-xs font-medium ${
              status?.bookingWebhookConfigured ? 'text-[#2E7D5B]' : 'text-[#8C847A]'
            }`}
          >
            {status?.bookingWebhookConfigured ? '狀態：已配置並啟用' : '狀態：尚未配置（預約仍會存入後台）'}
          </span>
        </div>
        <ol className="text-xs text-[#4A463F] space-y-1.5 list-decimal list-inside leading-relaxed">
          <li>
            打開 <span className="font-mono">https://n8n.shimaolab.com</span> → 新建 Workflow → 新增 <strong>Webhook</strong> 節點（Method 選 <span className="font-mono">POST</span>，Path 填 <span className="font-mono">tokineko-booking</span>）。
          </li>
          <li>
            後方接 <strong>Telegram / Email / 企業微信 / LINE Notify</strong> 節點，即可直接引用 <span className="font-mono">{'{{ $json.body.booking.referenceCode }}'}</span>、<span className="font-mono">{'{{ $json.body.booking.contactValue }}'}</span> 與 <span className="font-mono">{'{{ $json.body.booking.chartSnapshot.promptSummary }}'}</span>。
          </li>
          <li>
            在 VPS 的 <span className="font-mono">/opt/tokineko/.env</span> 加入 <span className="font-mono">N8N_BOOKING_WEBHOOK_URL=https://n8n.shimaolab.com/webhook/tokineko-booking</span> 並重啟容器即可秒級提醒。
          </li>
        </ol>
      </section>

      {/* n8n SEO Auto-Draft Payload Example */}
      <section className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between gap-2 border-b border-[#EDE8DF] pb-3">
          <div className="text-sm font-serif font-semibold text-[#1E1D1B]">
            n8n HTTP Request 節點 · 自動寫入草稿箱 Body 範例
          </div>
          <button
            type="button"
            onClick={() => copyText('n8n-body', n8nSamplePayload)}
            className="h-8 px-3 rounded-lg border border-[#CFC7BA] bg-[#F6F3EC] text-xs text-[#1E1D1B] hover:bg-[#EDE8DF] inline-flex items-center gap-1"
          >
            {copiedId === 'n8n-body' ? <Check className="w-3.5 h-3.5 text-[#6B8874]" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedId === 'n8n-body' ? '已複製' : '複製 JSON'}</span>
          </button>
        </div>
        <pre className="p-3.5 rounded-xl bg-[#F6F3EC] border border-[#E5DFD5] text-[11px] leading-relaxed text-[#3F3C36] overflow-auto font-mono">
          {n8nSamplePayload}
        </pre>
      </section>
    </div>
  );
}
