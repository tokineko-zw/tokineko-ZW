import { useCallback, useEffect, useState } from 'react';
import { isBirthDate } from './birthDate';
import type { Lang } from './i18n';
import type { BirthInput, RelationType } from './astroEngine';

// ========================
// Types
// ========================
export interface MemberReferral {
  code: string;
  link: string;
  masterShareLink: string;
  threshold: number;
  maxRewards: number;
  qualified: number;
  pending: number;
  progress: number;
  rewards: { code: string; issuedAt: string }[];
}

export interface SavedChartItem {
  id: string;
  kind: 'single' | 'compat';
  title: string;
  subtitle: string;
  relationType?: RelationType;
  score?: number;
  inputA: BirthInput;
  inputB?: BirthInput;
  createdAt: string;
  expiresAt: string;
}

export interface MasterRebateItem {
  id: string;
  source: 'unlock_code' | 'booking';
  maskedRef: string;
  inviteeLabel: string;
  ratePct: number;
  rewardNote: string;
  status: 'pending' | 'withdraw_requested' | 'settled' | 'cancelled';
  createdAt: string;
  settledAt: string | null;
}

export interface MemberRebateSummary {
  ratePct: number;
  totalCount: number;
  pendingCount: number;
  settledCount: number;
  items: MasterRebateItem[];
}

export type ProfileRelationTag =
  | 'self'
  | 'partner'
  | 'family'
  | 'friend'
  | 'business'
  | 'other';

export interface SavedProfileItem {
  id: string;
  label: string;
  relationTag: ProfileRelationTag;
  isSelf: boolean;
  note: string;
  input: BirthInput;
  createdAt: string;
  updatedAt: string;
}

export interface MemberProfile {
  id: string;
  email: string | null;
  displayName: string;
  avatarUrl: string | null;
  provider: 'email' | 'google' | 'line';
  googleLinked?: boolean;
  lineLinked?: boolean;
  createdAt: string;
  chartDone: boolean;
  payoutMethod: string | null;
  payoutAccount: string | null;
  referral: MemberReferral;
  rebates: MemberRebateSummary;
  recentCharts: SavedChartItem[];
  savedProfiles: SavedProfileItem[];
  invites: {
    total: number;
    completions: number;
    items?: { token: string; displayName: string; createdAt: string; expiresAt?: string; relationType: RelationType }[];
  };
}

export type ChartResultDraft = Omit<SavedChartItem, 'id' | 'createdAt' | 'expiresAt'> & { vault?: boolean };

export interface AuthProviders {
  preview?: boolean;
  palmReady?: boolean;
  testMailbox?: boolean;
  emailRegistration?: boolean;
  email: boolean;
  google: boolean;
  line: boolean;
  threshold: number;
  maxRewards: number;
  rebateRatePct: number;
  chartHistoryDays: number;
}

export interface InvitePayload {
  token: string;
  inviterName: string;
  relationType: RelationType;
  input: BirthInput;
  referralCode: string | null;
  createdAt: string;
}

// ========================
// Small i18n helper
// ========================
export function pick<T>(lang: Lang, v: { cn: T; tw: T; ja: T }): T {
  return lang === 'ja-JP' ? v.ja : lang === 'zh-TW' ? v.tw : v.cn;
}

// ========================
// Local storage helpers (device id, referral code, chart-done flag)
// ========================
const DEVICE_KEY = 'tk_device_id';
const REF_KEY = 'tk_ref';
const CHART_DONE_KEY = 'tk_chart_done';
const REF_TTL_MS = 30 * 86_400_000;

function safeGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // ignore private-mode storage errors
  }
}

export function getDeviceId(): string {
  let id = safeGet(DEVICE_KEY);
  if (!id || !/^[a-zA-Z0-9_-]{8,64}$/.test(id)) {
    const bytes = new Uint8Array(12);
    crypto.getRandomValues(bytes);
    id = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    safeSet(DEVICE_KEY, id);
  }
  return id;
}

/** Reads ?ref=CODE from the current URL and remembers it for 30 days (last click wins). */
export function captureRefFromUrl(): void {
  try {
    const params = new URLSearchParams(window.location.search);
    const ref = (params.get('ref') || '').trim().toUpperCase();
    if (/^[A-Z0-9]{4,16}$/.test(ref)) {
      safeSet(REF_KEY, JSON.stringify({ ref, at: Date.now() }));
    }
  } catch {
    // ignore
  }
}

export function getStoredRef(): string {
  const raw = safeGet(REF_KEY);
  if (!raw) return '';
  try {
    const data = JSON.parse(raw) as { ref?: string; at?: number };
    if (!data.ref || !data.at || Date.now() - data.at > REF_TTL_MS) return '';
    return data.ref;
  } catch {
    return '';
  }
}

export function hasLocalChartDone(): boolean {
  return safeGet(CHART_DONE_KEY) === '1';
}

const LOCAL_SELF_INPUT_KEY = 'tk_local_self_birth_v1';

export function saveLocalSelfInput(input: BirthInput, chartId?: string): void {
  try {
    safeSet(LOCAL_SELF_INPUT_KEY, JSON.stringify({ ...input, chartId }));
  } catch {
    // ignore
  }
}

export function clearLocalSelfInput(): void {
  try {
    window.localStorage.removeItem(LOCAL_SELF_INPUT_KEY);
  } catch {
    // Storage may be unavailable in private browsing.
  }
}

export function loadLocalSelfInput(chartId?: string): BirthInput | null {
  const raw = safeGet(LOCAL_SELF_INPUT_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<BirthInput> & { chartId?: string };
    if (chartId !== undefined && (!/^[a-f0-9]{32}$/.test(chartId) || parsed.chartId !== chartId)) return null;
    if (
      typeof parsed.date === 'string' &&
      isBirthDate(parsed.date, parsed.calendar === 'lunar' ? 'lunar' : 'solar', parsed.isLeapMonth === true) &&
      typeof parsed.hour === 'number' &&
      typeof parsed.minute === 'number'
    ) {
      return {
        name: String(parsed.name || ''),
        gender: parsed.gender === 'male' ? 'male' : 'female',
        calendar: parsed.calendar === 'lunar' ? 'lunar' : 'solar',
        date: parsed.date,
        isLeapMonth: parsed.isLeapMonth === true,
        hour: parsed.hour,
        minute: parsed.minute,
        regionId: String(parsed.regionId || 'tw'),
        city: String(parsed.city || ''),
        unknownTime: Boolean(parsed.unknownTime),
        lateZiRule: parsed.lateZiRule,
        ziweiSchool: parsed.ziweiSchool,
        leapMonthRule: parsed.leapMonthRule,
        applyChinaDst: parsed.applyChinaDst,
        occurrence: parsed.occurrence,
      };
    }
    return null;
  } catch {
    return null;
  }
}

// ========================
// API
// ========================
async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'same-origin',
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) },
  });
  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  if (!res.ok) {
    const code = (data as { error?: string } | null)?.error || `HTTP_${res.status}`;
    throw new Error(code);
  }
  return data as T;
}

export function requestRegistrationCode(email: string, lang: Lang) {
  return api<{testCode?: string}>('/api/auth/register/code', { method: 'POST', body: JSON.stringify({ email, lang }) });
}

export async function startMemberOAuth(provider: 'google' | 'line', result?: ChartResultDraft, link = false) {
  const { url } = await api<{ url: string }>(oauthStartUrl(provider, window.location.pathname), {
    method: 'POST', body: JSON.stringify({ result, link }),
  });
  window.location.assign(url);
}

function oauthStartUrl(provider: 'google' | 'line', returnPath: string): string {
  const params = new URLSearchParams({
    ref: getStoredRef(),
    device: getDeviceId(),
    return: returnPath,
    chart: hasLocalChartDone() ? '1' : '0',
  });
  return `/api/auth/${provider}/start?${params.toString()}`;
}

export async function createCompatInvite(input: BirthInput, relationType: RelationType, nickname: string) {
  return api<{ token: string; url: string; expiresAt: string; referralCode: string }>('/api/invites', {
    method: 'POST',
    body: JSON.stringify({ input, relationType, nickname }),
  });
}

export async function fetchInvite(token: string) {
  return api<InvitePayload>(`/api/invites/${encodeURIComponent(token)}`);
}

export async function completeInvite(token: string) {
  return api<{ ok: boolean }>(`/api/invites/${encodeURIComponent(token)}/complete`, { method: 'POST' });
}

export function authErrorMessage(code: string, lang: Lang): string {
  const map: Record<string, { cn: string; tw: string; ja: string }> = {
    MAIL_UNAVAILABLE: { cn: '暂时无法发送验证码，请稍后重试。', tw: '暫時無法寄送驗證碼，請稍後重試。', ja: '現在確認コードを送信できません。' },
    INVALID_CODE: { cn: '验证码有误或已失效，请检查或重新获取。', tw: '驗證碼有誤或已失效，請檢查或重新取得。', ja: '確認コードが無効です。再度ご確認ください。' },
    INVALID_INPUT: { cn: '保存失败，请检查出生资料和档案数量，或取消勾选。', tw: '儲存失敗，請檢查出生資料和檔案數量，或取消勾選。', ja: '保存できません。出生情報と保存件数を確認するか、チェックを外してください。' },
    INVALID_EMAIL: { cn: '请输入正确的邮箱地址', tw: '請輸入正確的電子郵件', ja: '正しいメールアドレスを入力してください' },
    WEAK_PASSWORD: { cn: '密码至少需要 8 位', tw: '密碼至少需要 8 位', ja: 'パスワードは8文字以上にしてください' },
    EMAIL_EXISTS: { cn: '此邮箱已注册，请直接登录', tw: '此電子郵件已註冊，請直接登入', ja: 'このメールは登録済みです。ログインしてください' },
    INVALID_CREDENTIALS: { cn: '邮箱或密码不正确', tw: '電子郵件或密碼不正確', ja: 'メールまたはパスワードが違います' },
    TOO_MANY_ATTEMPTS: { cn: '尝试次数过多，请稍后再试', tw: '嘗試次數過多，請稍後再試', ja: '試行回数が多すぎます。しばらくしてからお試しください' },
    LOGIN_REQUIRED: { cn: '请先登录会员', tw: '請先登入會員', ja: 'ログインが必要です' },
    INVITE_NOT_FOUND: { cn: '邀请链接不存在或已失效', tw: '邀請連結不存在或已失效', ja: '招待リンクが見つかりません' },
    INVALID_PAYOUT: { cn: '请填写收款账号或联络方式', tw: '請填寫收款帳號或聯絡方式', ja: '受取アカウントを入力してください' },
    PROFILE_LIMIT_REACHED: { cn: '档案库最多可保存 30 份命盘，请先删除旧档案', tw: '檔案庫最多可保存 30 份命盤，請先刪除舊檔案', ja: '保存できる命盤は最大30件です。不要なものを削除してください' },
    PROFILE_NOT_FOUND: { cn: '找不到该命盘档案', tw: '找不到該命盤檔案', ja: '指定された命盤が見つかりません' },
  };
  const hit = map[code];
  if (hit) return pick(lang, hit);
  return pick(lang, { cn: '网络异常，请稍后再试', tw: '網路異常，請稍後再試', ja: '通信エラーが発生しました。もう一度お試しください' });
}

// ========================
// Hook
// ========================
export function useMember() {
  const [user, setUser] = useState<MemberProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [providers, setProviders] = useState<AuthProviders>({
    email: true,
    google: false,
    line: false,
    threshold: 2,
    maxRewards: 3,
    rebateRatePct: 20,
    chartHistoryDays: 7,
  });

  const refresh = useCallback(async () => {
    try {
      const data = await api<{ user: MemberProfile | null }>('/api/auth/me');
      setUser(data.user);
      return data.user;
    } catch {
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    captureRefFromUrl();
    void refresh();
    api<AuthProviders>('/api/auth/providers')
      .then((p) => setProviders((prev) => ({ ...prev, ...p })))
      .catch(() => undefined);
  }, [refresh]);

  const register = useCallback(async (email: string, password: string, displayName: string, code: string, result?: ChartResultDraft) => {
    const data = await api<{ user: MemberProfile }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        email,
        password,
        displayName, code, result,
        ref: getStoredRef(),
        deviceId: getDeviceId(),
        chartDone: hasLocalChartDone(),
      }),
    });
    setUser(data.user);
    return data.user;
  }, []);

  const login = useCallback(async (email: string, password: string, result?: ChartResultDraft) => {
    const data = await api<{ user: MemberProfile }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password, result, chartDone: hasLocalChartDone() }),
    });
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api('/api/auth/logout', { method: 'POST' });
    } finally {
      setUser(null);
    }
  }, []);

  /** Marks that this visitor generated a real chart; credits a pending referral once logged in. */
  const reportChartDone = useCallback(async () => {
    safeSet(CHART_DONE_KEY, '1');
    if (!user || user.chartDone) return;
    try {
      const data = await api<{ user: MemberProfile }>('/api/member/chart-complete', { method: 'POST' });
      setUser(data.user);
    } catch {
      // non-blocking
    }
  }, [user]);

  /** Saves a single or compatibility chart into the member's 7-day history. */
  const saveChartHistory = useCallback(
    async (payload: {
      kind: 'single' | 'compat';
      title: string;
      subtitle: string;
      relationType?: RelationType;
      score?: number;
      inputA: BirthInput;
      inputB?: BirthInput;
    }) => {
      safeSet(CHART_DONE_KEY, '1');
      if (!user) return false;
      try {
        const data = await api<{ user: MemberProfile }>('/api/member/charts', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setUser(prev => prev?.id === user.id ? data.user : prev);
        return true;
      } catch {
        return false;
      }
    },
    [user]
  );

  const revokeInvite = useCallback(async (token: string) => {
    const data = await api<{ user: MemberProfile }>(`/api/member/invites/${encodeURIComponent(token)}`, {
      method: 'DELETE',
    });
    setUser(data.user);
  }, []);

  const deleteChartHistory = useCallback(async (id: string) => {
    const data = await api<{ user: MemberProfile }>(`/api/member/charts/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    setUser(data.user);
  }, []);

  const savePayout = useCallback(
    async (payoutMethod: string, payoutAccount: string, requestWithdraw = false) => {
      const data = await api<{ user: MemberProfile }>('/api/member/payout', {
        method: 'PUT',
        body: JSON.stringify({ payoutMethod, payoutAccount, requestWithdraw }),
      });
      setUser(data.user);
      return data.user;
    },
    []
  );

  const saveProfile = useCallback(
    async (payload: {
      label: string;
      relationTag: ProfileRelationTag;
      isSelf?: boolean;
      note?: string;
      input: BirthInput;
    }) => {
      const data = await api<{ user: MemberProfile }>('/api/member/profiles', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setUser(data.user);
      return data.user;
    },
    []
  );

  const updateProfile = useCallback(
    async (
      id: string,
      payload: {
        label?: string;
        relationTag?: ProfileRelationTag;
        isSelf?: boolean;
        note?: string;
        input?: BirthInput;
      }
    ) => {
      const data = await api<{ user: MemberProfile }>(`/api/member/profiles/${encodeURIComponent(id)}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      setUser(data.user);
      return data.user;
    },
    []
  );

  const deleteProfile = useCallback(async (id: string) => {
    const data = await api<{ user: MemberProfile }>(`/api/member/profiles/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    setUser(data.user);
    return data.user;
  }, []);

  return {
    user,
    loading,
    providers,
    refresh,
    register,
    login,
    logout,
    reportChartDone,
    saveChartHistory,
    deleteChartHistory,
    revokeInvite,
    savePayout,
    saveProfile,
    updateProfile,
    deleteProfile,
  };
}

export type MemberApi = ReturnType<typeof useMember>;
