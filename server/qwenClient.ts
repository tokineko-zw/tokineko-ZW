export const DEFAULT_DASHSCOPE_BASE_URL = 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1';
export const DEFAULT_DASHSCOPE_CODING_BASE_URL = 'https://coding.dashscope.aliyuncs.com/v1';
export const DEFAULT_QWEN_MODEL = 'qwen4-max';

export type AiEngineId = 'qwen' | 'gemini';
export interface GeminiFallbackConfig {
  apiKey: string;
  model: string;
  baseUrl: string;
}
export interface AiEngineResolver {
  getActiveEngine: () => AiEngineId;
  getGeminiConfig: () => GeminiFallbackConfig | null;
}

let resolver: AiEngineResolver | null = null;
export function registerAiEngineResolver(value: AiEngineResolver | null): void {
  resolver = value;
}

export const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';
export const GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/openai';

function resolveGemini(): GeminiFallbackConfig | null {
  if (resolver) return resolver.getGeminiConfig();
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  return apiKey ? { apiKey, model: DEFAULT_GEMINI_MODEL, baseUrl: GEMINI_BASE_URL } : null;
}

class UpstreamError extends Error {}

function isFallbackEligibleError(err: unknown): boolean {
  const message = err instanceof Error ? err.message : String(err);
  return err instanceof TypeError ||
    (err instanceof Error && /^(TimeoutError|AbortError|TypeError)$/.test(err.name)) ||
    /QWEN_API_KEY_MISSING|HTTP (401|403|404|408|429|500|502|503|504)\b|timeout|fetch failed|ECONNREFUSED|ENOTFOUND|EAI_AGAIN|ETIMEDOUT/i.test(message) ||
    /InvalidApiKey|Arrearage|Throttling|insufficient_quota/i.test(message);
}

export type QwenContentPart =
  | { type: 'text'; text: string }
  | { type: 'image_url'; image_url: { url: string } };

export interface QwenMessage {
  role: 'system' | 'user' | 'assistant';
  content: string | QwenContentPart[];
}

export interface QwenSearchCitation {
  title: string;
  uri: string;
}

export interface QwenJsonSchemaSpec {
  name: string;
  schema: Record<string, unknown>;
  strict?: boolean;
}

export interface QwenChatOptions {
  messages: QwenMessage[];
  model?: string;
  responseFormat?: 'json_object' | QwenJsonSchemaSpec;
  enableSearch?: boolean;
  enableThinking?: boolean;
  thinkingBudget?: number;
  maxTokens?: number;
  temperature?: number;
  timeoutMs?: number;
}

export interface QwenChatResult {
  text: string;
  model: string;
  citations: QwenSearchCitation[];
  finishReason: string | null;
}

const PLACEHOLDER_KEYS = new Set([
  'MY_DASHSCOPE_API_KEY',
  'MY_QWEN_API_KEY',
  'YOUR_DASHSCOPE_API_KEY',
  'MY_GEMINI_API_KEY',
]);

let adminKey = '';
export function setAdminQwenKey(value: string) { adminKey = value; }

export function getQwenApiKey(): string {
  if (adminKey) return adminKey;
  const raw = (process.env.DASHSCOPE_API_KEY || process.env.QWEN_API_KEY || '').trim();
  if (!raw || PLACEHOLDER_KEYS.has(raw)) return '';
  return raw;
}

export function isQwenConfigured(): boolean {
  return Boolean(getQwenApiKey() || resolveGemini()?.apiKey);
}

export function getQwenModel(): string {
  const raw = (process.env.QWEN_MODEL || '').trim();
  return raw || DEFAULT_QWEN_MODEL;
}

export function getQwenBaseUrl(apiKey = getQwenApiKey()): string {
  const raw = (process.env.DASHSCOPE_BASE_URL || '').trim();
  if (raw) {
    try {
      const parsed = new URL(raw);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return raw.replace(/\/+$/, '');
      }
    } catch {
      // fall through to smart default
    }
  }
  // DashScope Coding Plan keys (sk-sp-*) require the dedicated /v1 Coding Plan endpoint
  if (apiKey.startsWith('sk-sp-')) {
    return DEFAULT_DASHSCOPE_CODING_BASE_URL;
  }
  return DEFAULT_DASHSCOPE_BASE_URL;
}

export function extractJsonObjectFromText(rawText: string): Record<string, unknown> {
  const trimmed = rawText.trim();
  if (!trimmed) {
    throw new Error('AI_JSON_PARSE_FAILED');
  }
  // 1. Direct parse first
  try {
    const direct = JSON.parse(trimmed) as unknown;
    if (direct && typeof direct === 'object' && !Array.isArray(direct)) {
      return direct as Record<string, unknown>;
    }
  } catch {
    // Fall through to fenced / brace extraction
  }
  // 2. Try fenced ```json ... ``` block
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenceMatch ? fenceMatch[1].trim() : trimmed;
  try {
    const fenced = JSON.parse(candidate) as unknown;
    if (fenced && typeof fenced === 'object' && !Array.isArray(fenced)) {
      return fenced as Record<string, unknown>;
    }
  } catch {
    // Fall through to brace slicing
  }
  // 3. Slice outermost JSON object braces
  const firstBrace = candidate.indexOf('{');
  const lastBrace = candidate.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    throw new Error('AI_JSON_PARSE_FAILED');
  }
  const parsed = JSON.parse(candidate.slice(firstBrace, lastBrace + 1)) as unknown;
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('AI_JSON_PARSE_FAILED');
  }
  return parsed as Record<string, unknown>;
}

function isSafeHttpUrl(url: unknown): url is string {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  return /^https?:\/\//i.test(trimmed) && trimmed.length <= 600;
}

function extractMessageText(content: unknown): string {
  if (typeof content === 'string') return content.trim();
  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === 'string') return part;
        if (part && typeof part === 'object' && (part as Record<string, unknown>).type === 'text') {
          return String((part as Record<string, unknown>).text || '');
        }
        return '';
      })
      .join('')
      .trim();
  }
  return '';
}

function ensureJsonKeyword(messages: QwenMessage[]): QwenMessage[] {
  const hasJsonWord = messages.some((m) => {
    if (typeof m.content === 'string') return /json/i.test(m.content);
    return m.content.some((p) => p.type === 'text' && /json/i.test(p.text));
  });
  if (hasJsonWord) return messages;
  return [
    { role: 'system', content: 'Always respond with a valid JSON object.' },
    ...messages,
  ];
}

function extractSearchCitations(payload: Record<string, unknown>): QwenSearchCitation[] {
  const out: QwenSearchCitation[] = [];
  const seen = new Set<string>();
  const candidates = [
    (payload.search_info as Record<string, unknown> | undefined)?.search_results,
    ((payload.choices as Array<Record<string, unknown>> | undefined)?.[0]?.message as Record<string, unknown> | undefined)
      ?.search_results,
  ];
  for (const list of candidates) {
    if (!Array.isArray(list)) continue;
    for (const item of list) {
      if (!item || typeof item !== 'object') continue;
      const rec = item as Record<string, unknown>;
      const uri = rec.url || rec.uri || rec.link;
      if (!isSafeHttpUrl(uri) || seen.has(uri.trim())) continue;
      seen.add(uri.trim());
      out.push({
        title: String(rec.title || rec.site_name || uri).trim().slice(0, 120),
        uri: uri.trim(),
      });
      if (out.length >= 16) return out;
    }
  }
  return out;
}

async function performSingleRequest(
  endpoint: string,
  apiKey: string,
  body: Record<string, unknown>,
  timeoutMs: number
): Promise<Record<string, unknown>> {
  const response = await fetch(endpoint, {
    redirect: 'error',
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  });

  const rawText = (await response.text()).replaceAll(apiKey, '[redacted]');
  let parsed: Record<string, unknown> | null = null;
  try {
    const val = JSON.parse(rawText) as unknown;
    if (val && typeof val === 'object' && !Array.isArray(val)) {
      parsed = val as Record<string, unknown>;
    }
  } catch {
    parsed = null;
  }

  if (!response.ok) {
    // Only propagate recognized diagnostics, never upstream messages or credentials.
    const tags = rawText.match(/fetch failed|ECONNREFUSED|ENOTFOUND|EAI_AGAIN|ETIMEDOUT|InvalidApiKey|Arrearage|Throttling|insufficient_quota|enable_thinking|thinking_budget|json_schema|response_format|schema|timeout/gi);
    throw new UpstreamError('HTTP ' + response.status + (tags ? ' ' + [...new Set(tags)].join(' ') : ''));
  }

  if (!parsed) throw new UpstreamError('AI_JSON_PARSE_FAILED');
  return parsed;
}

export async function chatCompletionQwen(options: QwenChatOptions,
  connection?: { apiKey: string; model: string }
): Promise<QwenChatResult> {
  const apiKey = connection?.apiKey ?? getQwenApiKey();
  const timeoutMs = options.timeoutMs ?? 60_000;
  const startedAt = Date.now();
  const gemini = connection ? null : resolveGemini();
  if (gemini?.apiKey && (!apiKey || resolver?.getActiveEngine() === 'gemini')) {
    return runCompletion(options, gemini, 'gemini', timeoutMs);
  }
  if (!apiKey) throw new Error('QWEN_API_KEY_MISSING');
  try {
    return await runCompletion(options, {
      apiKey,
      baseUrl: connection ? DEFAULT_DASHSCOPE_BASE_URL : getQwenBaseUrl(apiKey),
      model: options.model || connection?.model || getQwenModel(),
    }, 'qwen', timeoutMs);
  } catch (err) {
    if (!gemini?.apiKey || !isFallbackEligibleError(err)) throw err;
    const remainingMs = Math.max(20_000, timeoutMs - (Date.now() - startedAt));
    return runCompletion(options, gemini, 'gemini', remainingMs);
  }
}

async function runCompletion(
  options: QwenChatOptions,
  { baseUrl, apiKey, model }: GeminiFallbackConfig,
  engine: AiEngineId,
  timeoutMs: number,
): Promise<QwenChatResult> {
  const endpoint = baseUrl + '/chat/completions';

  const baseBody: Record<string, unknown> = {
    model,
    messages:
      options.responseFormat === 'json_object'
        ? ensureJsonKeyword(options.messages)
        : options.messages,
    stream: false,
  };

  if (typeof options.temperature === 'number') {
    baseBody.temperature = options.temperature;
  }
  if (typeof options.maxTokens === 'number') {
    // Gemini counts thinking tokens against the structured output budget.
    baseBody.max_tokens = engine === 'gemini'
      ? Math.min(8192, Math.max(options.maxTokens, options.maxTokens + 1536))
      : options.maxTokens;
    if (engine === 'gemini' && options.enableThinking === false) {
      baseBody.reasoning_effort = 'low';
    }
  }
  if (engine === 'qwen' && options.enableSearch) {
    baseBody.enable_search = true;
  }
  if (engine === 'qwen' && typeof options.enableThinking === 'boolean') {
    baseBody.enable_thinking = options.enableThinking;
  }
  if (engine === 'qwen' && typeof options.thinkingBudget === 'number' && options.enableThinking === true) {
    baseBody.thinking_budget = options.thinkingBudget;
  }

  if (options.responseFormat === 'json_object') {
    baseBody.response_format = { type: 'json_object' };
  } else if (options.responseFormat && typeof options.responseFormat === 'object') {
    baseBody.response_format = {
      type: 'json_schema',
      json_schema: {
        name: options.responseFormat.name,
        strict: options.responseFormat.strict ?? true,
        schema: options.responseFormat.schema,
      },
    };
  }

  const callWithReadableError = async (body: Record<string, unknown>, budgetMs: number) => {
    try {
      return await performSingleRequest(endpoint, apiKey, body, budgetMs);
    } catch (err) {
      if (err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError' || /timeout|aborted/i.test(err.message))) {
        throw new Error('HTTP 504 [Timeout]');
      }
      if (err instanceof UpstreamError) throw err;
      if (isFallbackEligibleError(err)) throw new TypeError('fetch failed');
      throw new Error('AI_REQUEST_FAILED');
    }
  };

  const startedAt = Date.now();
  let data: Record<string, unknown>;
  try {
    data = await callWithReadableError(baseBody, timeoutMs);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err || '');
    const remainingMs = Math.max(engine === 'gemini' ? 1 : 20_000, timeoutMs - (Date.now() - startedAt));
    const isHttp400 = /HTTP 400/i.test(msg);
    const isSchemaErr =
      options.responseFormat &&
      typeof options.responseFormat === 'object' &&
      (isHttp400 || (engine === 'qwen' && /json_schema|response_format|schema/i.test(msg)));
    const isThinkingErr = engine === 'qwen' && isHttp400 && /enable_thinking|thinking_budget/i.test(msg);

    const retryWithoutEffort = engine === 'gemini' && isHttp400 && baseBody.reasoning_effort !== undefined;
    if (isSchemaErr || isThinkingErr || retryWithoutEffort) {
      const retryBody: Record<string, unknown> = { ...baseBody };
      if (retryWithoutEffort) delete retryBody.reasoning_effort;
      if (isSchemaErr) {
        retryBody.messages = ensureJsonKeyword(options.messages);
        retryBody.response_format = { type: 'json_object' };
      }
      if (isThinkingErr || isHttp400) {
        delete retryBody.enable_thinking;
        delete retryBody.thinking_budget;
      }
      data = await callWithReadableError(retryBody, remainingMs);
    } else {
      throw err;
    }
  }

  const choice = ((data.choices as Array<Record<string, unknown>> | undefined)?.[0] || {}) as Record<string, unknown>;
  const message = (choice.message || {}) as Record<string, unknown>;
  const text = extractMessageText(message.content);
  const finishReason = typeof choice.finish_reason === 'string' ? choice.finish_reason : null;
  const citations = extractSearchCitations(data);

  return {
    text,
    model: typeof data.model === 'string' ? data.model : model,
    citations,
    finishReason,
  };
}
