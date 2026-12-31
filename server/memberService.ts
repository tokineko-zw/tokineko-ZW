import { sharedAiGuard } from './aiGuard';
import { parsePlan, readPlan } from './floorPlan';
import { prepareReading, interpret } from './liuyaoReading';
import { isQwenConfigured } from './qwenClient';
import fs from 'node:fs';
import { googleAuthConfig, lineAuthConfig, lineAuthorizeUrl } from './googleAuth';
import { registrationCodes } from './registrationCodes';
/**
 * TOKINEKO member accounts + palm referral (裂變) + compatibility invites
 * + 7-day chart history + Master Reading affiliate rebate (大師詳批邀請返利).
 */
import { birthSolarTime, isBirthDate } from '../src/lib/birthDate';
import crypto from 'crypto';
import path from 'path';
import type { Express, Request, Response, NextFunction } from 'express';
import { atomicWriteJson, readExistingStore } from './storeUtils';

// ========================
// Config
// ========================
const DATA_DIR = path.resolve(process.cwd(), 'data');
const MEMBER_STORE_PATH = path.resolve(DATA_DIR, 'members-store.json');
const SESSION_COOKIE = 'tk_session';
const OAUTH_COOKIE = 'tk_oauth';
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 30; // 30 days
export const CHART_HISTORY_DAYS = 7;
const INVITE_TTL_MS = 7 * 86_400_000;
const CHART_HISTORY_TTL_MS = CHART_HISTORY_DAYS * 86_400_000;

const intEnv = (key: string, fallback: number, min: number, max: number) => {
  const n = Number(process.env[key]);
  return Number.isFinite(n) ? Math.max(min, Math.min(max, Math.round(n))) : fallback;
};
export const REFERRAL_THRESHOLD = intEnv('REFERRAL_THRESHOLD', 2, 1, 20);
export const REFERRAL_MAX_REWARDS = intEnv('REFERRAL_MAX_REWARDS', 3, 0, 100);
const REWARD_VALID_DAYS = intEnv('REFERRAL_REWARD_VALID_DAYS', 90, 1, 365);
export const MASTER_REBATE_RATE_PCT = intEnv('MASTER_REBATE_RATE_PCT', 20, 1, 80);

// ========================
// Types
// ========================
export type MemberProvider = 'email' | 'google' | 'line';
export type CompatRelation =
  | 'romantic'
  | 'friendship'
  | 'family'
  | 'situationship'
  | 'marriage'
  | 'business';

interface StoredHash {
  salt: string;
  hash: string;
}

export interface MemberUser {
  id: string;
  email: string | null;
  passwordHash: StoredHash | null;
  displayName: string;
  avatarUrl: string | null;
  provider: MemberProvider;
  googleId: string | null;
  lineId: string | null;
  referralCode: string;
  referredBy: string | null; // referrer user id
  referralStatus: 'none' | 'pending' | 'qualified' | 'rejected';
  referralRejectReason: string | null;
  referralQualifiedAt: string | null;
  chartDoneAt: string | null;
  deviceId: string | null;
  signupIpHash: string;
  createdAt: string;
  lastLoginAt: string;
  rewards: { code: string; issuedAt: string }[];
  payoutMethod?: string | null;
  payoutAccount?: string | null;
}

export interface BirthInputLike {
  name: string;
  gender: 'female' | 'male';
  calendar: 'solar' | 'lunar';
  date: string;
  hour: number;
  minute: number;
  regionId: string;
  city: string;
  isLeapMonth?: boolean;
  unknownTime?: boolean;
  lateZiRule?: 'current' | 'forward';
  ziweiSchool?: string;
  leapMonthRule?: string;
  applyChinaDst?: boolean;
  occurrence?: 'earlier' | 'later';
}

export interface CompatInvite {
  token: string;
  ownerId: string;
  displayName: string;
  relationType: CompatRelation;
  input: BirthInputLike;
  createdAt: string;
  expiresAt?: string; // Absent on legacy links that remain manually revocable.
  views: number;
  completions: number;
}

export interface SavedChartRecord {
  id: string;
  ownerId: string;
  kind: 'single' | 'compat';
  title: string;
  subtitle: string;
  relationType?: CompatRelation;
  score?: number;
  inputA: BirthInputLike;
  inputB?: BirthInputLike;
  createdAt: string;
  expiresAt: string;
}

export type ProfileRelationTag =
  | 'self'
  | 'partner'
  | 'family'
  | 'friend'
  | 'business'
  | 'other';

export interface SavedProfileRecord {
  id: string;
  ownerId: string;
  label: string;
  relationTag: ProfileRelationTag;
  isSelf: boolean;
  note: string;
  input: BirthInputLike;
  createdAt: string;
  updatedAt: string;
}

export type RebateStatus = 'pending' | 'withdraw_requested' | 'settled' | 'cancelled';

export interface MasterRebateRecord {
  id: string;
  referrerId: string;
  referrerCode: string;
  source: 'unlock_code' | 'booking';
  sourceRef: string;
  maskedRef: string;
  inviteeLabel: string;
  ratePct: number;
  rewardNote: string;
  status: RebateStatus;
  createdAt: string;
  settledAt: string | null;
}

interface MemberStore {
  version: 2;
  users: MemberUser[];
  invites: CompatInvite[];
  charts: SavedChartRecord[];
  profiles: SavedProfileRecord[];
  rebates: MasterRebateRecord[];
}

export interface MemberServiceDeps {
  sessionSecret: string;
  getBaseUrl: (req: Request) => string;
  requireAdmin: (req: Request, res: Response, next: NextFunction) => void;
  /** Creates a single-use palm unlock code in the CMS store and returns the code string. */
  issuePalmRewardCode: (note: string, validDays: number) => string;
  /** Returns current Master Report price strings so rebate estimates match admin pricing. */
  getMasterPriceSummary?: () => string;
}

export interface MemberRouteHooks {
  recordMasterUnlockRebate: (args: {
    req: Request;
    unlockCodeId: string;
    unlockCode: string;
    refCodeFromBody?: unknown;
  }) => void;
  recordMasterBookingRebate: (args: {
    req: Request;
    bookingRef: string;
    customerName: string;
    serviceType: string;
    refCodeFromBody?: unknown;
  }) => string | null;
}

// ========================
// Store
// ========================
function safeAiErrorCode(err: unknown): string {
  const message = err instanceof Error ? err.message : typeof err === 'string' ? err : '';
  switch (message) {
    case 'QWEN_API_KEY_MISSING':
    case 'AI_JSON_PARSE_FAILED':
    case 'LIUYAO_FACT_CONFLICT':
    case 'CHART_FACT_CONFLICT':
    case 'INVALID_REPORT':
    case 'INVALID_INPUT':
      return message;
  }
  const status = /\bHTTP (400|401|403|404|408|429|500|502|503|504)\b/.exec(message)?.[1];
  if (status) return 'HTTP_' + status;
  const name = err instanceof Error ? err.name : '';
  if (/TimeoutError|AbortError|timeout/i.test(name + ' ' + message)) return 'TIMEOUT';
  if (err instanceof TypeError || name === 'TypeError' || /fetch failed/i.test(message)) return 'NETWORK';
  return 'UNKNOWN';
}

function emptyStore(): MemberStore {
  return { version: 2, users: [], invites: [], charts: [], profiles: [], rebates: [] };
}

function pruneExpiredCharts(charts: SavedChartRecord[]): { list: SavedChartRecord[]; changed: boolean } {
  const now = Date.now();
  const list = charts.filter((c) => {
    const exp = Date.parse(c.expiresAt);
    return Number.isFinite(exp) && exp > now;
  });
  return { list, changed: list.length !== charts.length };
}

function readStore(): MemberStore {
  if (!fs.existsSync(MEMBER_STORE_PATH) && !fs.existsSync(MEMBER_STORE_PATH + '.bak')) return emptyStore();
  const readRes = readExistingStore<Partial<MemberStore>>(MEMBER_STORE_PATH, 'users', ['users','charts','invites','profiles','rebates']);
  const parsed = readRes.data;
  const rawCharts = Array.isArray(parsed.charts) ? parsed.charts : [];
  const pruned = pruneExpiredCharts(rawCharts);
  const invitations = Array.isArray(parsed.invites) ? parsed.invites : [];
  const now = Date.now();
  const invites = invitations.filter((i) => i.expiresAt === undefined || Date.parse(i.expiresAt) > now);
  const store: MemberStore = {
    version: 2,
    users: Array.isArray(parsed.users) ? parsed.users : [],
    invites,
    charts: pruned.list,
    profiles: Array.isArray(parsed.profiles) ? parsed.profiles : [],
    rebates: Array.isArray(parsed.rebates) ? parsed.rebates : [],
  };
  if (pruned.changed || invites.length !== invitations.length || readRes.recoveredFromBackup) writeStore(store);
  return store;
}

function writeStore(data: MemberStore): void {
  atomicWriteJson(MEMBER_STORE_PATH, data);
}

// ========================
// Helpers
// ========================
const READABLE = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function randomReadable(len: number): string {
  const bytes = crypto.randomBytes(len);
  let out = '';
  for (let i = 0; i < len; i += 1) out += READABLE[bytes[i] % READABLE.length];
  return out;
}

function hashPassword(password: string): StoredHash {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

function verifyPassword(password: string, stored: StoredHash): boolean {
  const derived = crypto.scryptSync(password, stored.salt, 64);
  const expected = Buffer.from(stored.hash, 'hex');
  return derived.length === expected.length && crypto.timingSafeEqual(derived, expected);
}

function clientIp(req: Request): string {
  return String(
    req.headers['cf-connecting-ip'] || req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown'
  )
    .split(',')[0]
    .trim();
}

function parseCookies(req: Request): Record<string, string> {
  const out: Record<string, string> = {};
  const raw = req.headers.cookie;
  if (!raw) return out;
  for (const part of raw.split(';')) {
    const idx = part.indexOf('=');
    if (idx < 0) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) {
      try {
        out[k] = decodeURIComponent(v);
      } catch {
        out[k] = v;
      }
    }
  }
  return out;
}

function isHttps(req: Request): boolean {
  const proto = String(req.headers['x-forwarded-proto'] || req.protocol || '')
    .split(',')[0]
    .trim();
  return proto === 'https';
}

function setCookie(req: Request, res: Response, name: string, value: string, maxAgeMs: number): void {
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${Math.floor(maxAgeMs / 1000)}`,
  ];
  if (isHttps(req)) parts.push('Secure');
  const prev = res.getHeader('Set-Cookie');
  const list = Array.isArray(prev) ? prev.map(String) : prev ? [String(prev)] : [];
  res.setHeader('Set-Cookie', [...list, parts.join('; ')]);
}

function sanitizeEmail(input: unknown): string | null {
  const email = String(input || '').trim().toLowerCase();
  if (email.length < 5 || email.length > 120) return null;
  if (/[,;<>]/.test(email) || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return null;
  return email;
}

function sanitizeName(input: unknown, fallback: string, maxLen = 24): string {
  const name = String(input || '')
    .replace(/[<>\u0000-\u001f]/g, '')
    .trim()
    .slice(0, maxLen);
  return name || fallback;
}

function sanitizeDeviceId(input: unknown): string | null {
  const v = String(input || '').trim();
  return /^[a-zA-Z0-9_-]{8,64}$/.test(v) ? v : null;
}

function sanitizeReturnPath(input: unknown): string {
  const v = String(input || '/').trim();
  if (!v.startsWith('/') || v.startsWith('//') || /[\\#\x00-\x1f]/.test(v) || v.length > 200) return '/';
  return v;
}

const RELATIONS = new Set<CompatRelation>([
  'romantic',
  'friendship',
  'family',
  'situationship',
  'marriage',
  'business',
]);

const PROFILE_TAGS = new Set<ProfileRelationTag>([
  'self',
  'partner',
  'family',
  'friend',
  'business',
  'other',
]);

function normalizeProfileTag(raw: unknown, fallback: ProfileRelationTag = 'other'): ProfileRelationTag {
  const s = String(raw || '').trim() as ProfileRelationTag;
  return PROFILE_TAGS.has(s) ? s : fallback;
}

function normalizeRelation(raw: unknown, fallback: CompatRelation = 'friendship'): CompatRelation {
  const s = String(raw || '').trim() as CompatRelation;
  return RELATIONS.has(s) ? s : fallback;
}

export function sanitizeBirthInput(raw: unknown): BirthInputLike | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const date = String(r.date || '');
  const calendar = r.calendar === 'lunar' ? 'lunar' : 'solar';
  if (!isBirthDate(date, calendar, r.isLeapMonth === true)) return null;
  const hour = Number(r.hour);
  const minute = Number(r.minute);
  if (!Number.isInteger(hour) || hour < 0 || hour > 23) return null;
  if (!Number.isInteger(minute) || minute < 0 || minute > 59) return null;
  const out: BirthInputLike = {
    name: sanitizeName(r.name, ''),
    gender: r.gender === 'male' ? 'male' : 'female',
    calendar,
    date,
    hour,
    minute,
    regionId: String(r.regionId || 'cn').slice(0, 24),
    city: String(r.city || '').slice(0, 60),
  };
  if (r.isLeapMonth === true) out.isLeapMonth = true;
  if (typeof r.unknownTime === 'boolean') out.unknownTime = r.unknownTime;
  if (r.lateZiRule === 'current' || r.lateZiRule === 'forward') out.lateZiRule = r.lateZiRule;
  if (typeof r.ziweiSchool === 'string') out.ziweiSchool = r.ziweiSchool.slice(0, 24);
  if (typeof r.leapMonthRule === 'string') out.leapMonthRule = r.leapMonthRule.slice(0, 24);
  if (r.occurrence === 'earlier' || r.occurrence === 'later') out.occurrence = r.occurrence;
  if (typeof r.applyChinaDst === 'boolean') out.applyChinaDst = r.applyChinaDst;
  if (birthSolarTime(out).status !== 'valid') return null;
  return out;
}

function maskCode(code: string): string {
  const clean = code.trim().toUpperCase();
  if (clean.length <= 6) return `${clean.slice(0, 2)}****`;
  return `${clean.slice(0, Math.min(7, clean.length - 3))}****`;
}

function makeLimiter(max: number, windowMs: number) {
  const map = new Map<string, { count: number; resetAt: number }>();
  return (key: string): boolean => {
    const now = Date.now();
    if (map.size >= 4096 && !map.has(key)) {
      for (const [id, value] of map) if (value.resetAt <= now) map.delete(id);
      if (map.size >= 4096) return false;
    }
    const cur = map.get(key);
    if (!cur || cur.resetAt < now) {
      map.set(key, { count: 1, resetAt: now + windowMs });
      return true;
    }
    if (cur.count >= max) return false;
    cur.count += 1;
    return true;
  };
}

// ========================
// Service
// ========================
export function registerMemberRoutes(app: Express, deps: MemberServiceDeps): MemberRouteHooks {
  const { sessionSecret } = deps;
  const authLimiter = makeLimiter(15, 60_000);
  const inviteLimiter = makeLimiter(40, 60_000);

  const hashIp = (ip: string) =>
    crypto.createHmac('sha256', sessionSecret).update(`ip:${ip}`).digest('hex').slice(0, 32);

  const sign = (payload: object): string => {
    const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
    const sig = crypto.createHmac('sha256', sessionSecret).update(body).digest('base64url');
    return `${body}.${sig}`;
  };

  const verify = <T>(token: string | undefined): T | null => {
    if (!token) return null;
    const [body, sig] = token.split('.');
    if (!body || !sig) return null;
    const expected = crypto.createHmac('sha256', sessionSecret).update(body).digest('base64url');
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    try {
      const decoded = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as T & { exp?: number };
      if (typeof decoded.exp !== 'number' || decoded.exp < Date.now()) return null;
      return decoded;
    } catch {
      return null;
    }
  };

  const startSession = (req: Request, res: Response, userId: string) => {
    setCookie(req, res, SESSION_COOKIE, sign({ uid: userId, exp: Date.now() + SESSION_TTL_MS }), SESSION_TTL_MS);
  };

  const currentUserId = (req: Request): string | null => {
    const data = verify<{ uid: string }>(parseCookies(req)[SESSION_COOKIE]);
    return data?.uid || null;
  };

  const uniqueReferralCode = (store: MemberStore): string => {
    let code = randomReadable(6);
    while (store.users.some((u) => u.referralCode === code)) code = randomReadable(6);
    return code;
  };

  /** Decide whether a referral code may credit the new user (anti-abuse). */
  const resolveReferral = (
    store: MemberStore,
    refCode: unknown,
    deviceId: string | null,
    ipHash: string
  ): Pick<MemberUser, 'referredBy' | 'referralStatus' | 'referralRejectReason'> => {
    const code = String(refCode || '').trim().toUpperCase();
    if (!code) return { referredBy: null, referralStatus: 'none', referralRejectReason: null };
    const referrer = store.users.find((u) => u.referralCode === code);
    if (!referrer) return { referredBy: null, referralStatus: 'none', referralRejectReason: null };

    let reason: string | null = null;
    if (deviceId && store.users.some((u) => u.deviceId === deviceId)) reason = 'device_reused';
    else if (referrer.signupIpHash === ipHash) reason = 'same_ip_as_referrer';
    else {
      const dayAgo = Date.now() - 86_400_000;
      const sameIpRecent = store.users.some(
        (u) => u.referredBy === referrer.id && u.signupIpHash === ipHash && Date.parse(u.createdAt) > dayAgo
      );
      if (sameIpRecent) reason = 'ip_repeat_24h';
    }
    return {
      referredBy: referrer.id,
      referralStatus: reason ? 'rejected' : 'pending',
      referralRejectReason: reason,
    };
  };

  /** Promote a pending referral to qualified once the invitee has completed a chart; issue rewards. */
  const evaluateReferral = (store: MemberStore, invitee: MemberUser): void => {
    if (invitee.referralStatus !== 'pending' || !invitee.chartDoneAt || !invitee.referredBy) return;
    const referrer = store.users.find((u) => u.id === invitee.referredBy);
    if (!referrer) return;
    invitee.referralStatus = 'qualified';
    invitee.referralQualifiedAt = new Date().toISOString();

    const qualified = store.users.filter((u) => u.referredBy === referrer.id && u.referralStatus === 'qualified').length;
    const due = Math.min(REFERRAL_MAX_REWARDS, Math.floor(qualified / REFERRAL_THRESHOLD));
    while (referrer.rewards.length < due) {
      const label = referrer.email || referrer.displayName;
      const code = deps.issuePalmRewardCode(`邀請獎勵 · ${label} · 第 ${referrer.rewards.length + 1} 次`, REWARD_VALID_DAYS);
      referrer.rewards.push({ code, issuedAt: new Date().toISOString() });
    }
  };

  const publicUser = (store: MemberStore, user: MemberUser, req: Request) => {
    const invitees = store.users.filter((u) => u.referredBy === user.id);
    const qualified = invitees.filter((u) => u.referralStatus === 'qualified').length;
    const pending = invitees.filter((u) => u.referralStatus === 'pending').length;
    const myInvites = store.invites.filter((i) => i.ownerId === user.id);
    const now = Date.now();
    const myCharts = store.charts
      .filter((c) => c.ownerId === user.id && Date.parse(c.expiresAt) > now)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const myProfiles = store.profiles
      .filter((p) => p.ownerId === user.id)
      .sort((a, b) => {
        if (a.isSelf !== b.isSelf) return a.isSelf ? -1 : 1;
        return b.updatedAt.localeCompare(a.updatedAt);
      });
    const myRebates = store.rebates
      .filter((r) => r.referrerId === user.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const baseUrl = deps.getBaseUrl(req);
    return {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      avatarUrl: user.avatarUrl,
      provider: user.provider,
      googleLinked: Boolean(user.googleId),
      lineLinked: Boolean(user.lineId),
      createdAt: user.createdAt,
      chartDone: Boolean(user.chartDoneAt),
      payoutMethod: user.payoutMethod || null,
      payoutAccount: user.payoutAccount || null,
      referral: {
        code: user.referralCode,
        link: `${baseUrl}/palm?ref=${user.referralCode}`,
        masterShareLink: `${baseUrl}/?ref=${user.referralCode}`,
        threshold: REFERRAL_THRESHOLD,
        maxRewards: REFERRAL_MAX_REWARDS,
        qualified,
        pending,
        progress:
          REFERRAL_MAX_REWARDS > 0 && user.rewards.length >= REFERRAL_MAX_REWARDS
            ? REFERRAL_THRESHOLD
            : qualified % REFERRAL_THRESHOLD,
        rewards: user.rewards,
      },
      rebates: {
        ratePct: MASTER_REBATE_RATE_PCT,
        totalCount: myRebates.filter((r) => r.status !== 'cancelled').length,
        pendingCount: myRebates.filter((r) => r.status === 'pending' || r.status === 'withdraw_requested').length,
        settledCount: myRebates.filter((r) => r.status === 'settled').length,
        items: myRebates.slice(0, 30),
      },
      recentCharts: myCharts.slice(0, 30),
      savedProfiles: myProfiles.slice(0, 30),
      invites: {
        total: myInvites.length,
        items: myInvites.map(({ token, displayName, createdAt, expiresAt, relationType }) =>
          ({ token, displayName, createdAt, expiresAt, relationType })).reverse(),
        completions: myInvites.reduce((s, i) => s + i.completions, 0),
      },
    };
  };

  const requireMember = (req: Request, res: Response): { store: MemberStore; user: MemberUser } | null => {
    const uid = currentUserId(req);
    if (!uid) {
      res.status(401).json({ error: 'LOGIN_REQUIRED' });
      return null;
    }
    const store = readStore();
    const user = store.users.find((u) => u.id === uid);
    if (!user) {
      res.status(401).json({ error: 'LOGIN_REQUIRED' });
      return null;
    }
    return { store, user };
  };

  const createUser = (
    store: MemberStore,
    req: Request,
    fields: Partial<MemberUser> & { provider: MemberProvider; displayName: string },
    ref: unknown,
    deviceIdRaw: unknown,
    chartDone: boolean
  ): MemberUser => {
    const deviceId = sanitizeDeviceId(deviceIdRaw);
    const ipHash = hashIp(clientIp(req));
    const referral = resolveReferral(store, ref, deviceId, ipHash);
    const now = new Date().toISOString();
    const user: MemberUser = {
      id: `m-${crypto.randomBytes(8).toString('hex')}`,
      email: null,
      passwordHash: null,
      avatarUrl: null,
      googleId: null,
      lineId: null,
      referralCode: uniqueReferralCode(store),
      referralQualifiedAt: null,
      chartDoneAt: chartDone ? now : null,
      deviceId,
      signupIpHash: ipHash,
      createdAt: now,
      lastLoginAt: now,
      rewards: [],
      payoutMethod: null,
      payoutAccount: null,
      ...referral,
      ...fields,
    };
    store.users.push(user);
    evaluateReferral(store, user);
    return user;
  };

  const codes = registrationCodes(sessionSecret);
  const mailLimit = makeLimiter(8, 15 * 60_000);
  const addressLimit = makeLimiter(5, 60 * 60_000);
  const globalMailLimit = makeLimiter(300, 60 * 60_000);
  app.post('/api/auth/register/code', async (req, res) => {
    const email = sanitizeEmail(req.body?.email);
    if (!email) {
      res.status(400).json({ error: 'INVALID_EMAIL' });
      return;
    }
    if (!mailLimit(clientIp(req)) || !globalMailLimit('all') || !addressLimit(email)) {
      res.status(429).json({ error: 'TOO_MANY_ATTEMPTS' });
      return;
    }
    const error = await codes.send(email, req.body?.lang);
    if (error) res.status(error === 'MAIL_UNAVAILABLE' ? 503 : 429).json({ error });
    else res.json({ ok: true });
  });

  // ---------- Providers ----------
  const google = googleAuthConfig(process.env);
  const googleEnabled = Boolean(google);
  const line = lineAuthConfig(process.env);
  const lineEnabled = Boolean(line);

  app.get('/api/auth/providers', (_req, res) => {
    res.json({
      email: true,
      emailRegistration: codes.enabled,
      google: googleEnabled,
      line: lineEnabled,
      threshold: REFERRAL_THRESHOLD,
      maxRewards: REFERRAL_MAX_REWARDS,
      rebateRatePct: MASTER_REBATE_RATE_PCT,
      chartHistoryDays: CHART_HISTORY_DAYS,
    });
  });

  function recordChart(ctx: { store: MemberStore; user: MemberUser }, body: Record<string, unknown>) {
    const kind: 'single' | 'compat' = body.kind === 'compat' ? 'compat' : 'single';
    const inputA = sanitizeBirthInput(body.inputA);
    const inputB = kind === 'compat' ? sanitizeBirthInput(body.inputB) : undefined;
    if (!inputA || (kind === 'compat' && !inputB)) {
      return false;
    }
    const relationType = kind === 'compat' ? normalizeRelation(body.relationType, 'romantic') : undefined;
    const scoreRaw = Number(body.score);
    const score = kind === 'compat' && !inputA.unknownTime && !inputB?.unknownTime && body.score != null && Number.isFinite(scoreRaw) ? Math.max(0, Math.min(100, Math.round(scoreRaw))) : undefined;
    const title = sanitizeName(body.title, kind === 'compat' ? '雙人合盤紀錄' : '個人命盤紀錄', 64);
    const subtitle = sanitizeName(body.subtitle, inputA.date, 80);

    if (body.vault === true && kind === 'single') {
      const mine = ctx.store.profiles.filter(p => p.ownerId === ctx.user.id);
      if (!mine.some(p => JSON.stringify(p.input) === JSON.stringify(inputA))) {
        if (mine.length >= 30) return false;
        const now = new Date().toISOString();
        ctx.store.profiles.push({
          id: 'pf-' + crypto.randomBytes(6).toString('hex'), ownerId: ctx.user.id,
          label: sanitizeName(inputA.name, inputA.date, 32), note: '', input: inputA,
          relationTag: 'other', isSelf: false, createdAt: now, updatedAt: now,
        });
      }
    }
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    const expIso = new Date(nowMs + CHART_HISTORY_TTL_MS).toISOString();

    // Deduplicate identical chart for the same member by refreshing its 7-day window
    const sigKey = JSON.stringify({ kind, relationType, inputA, inputB });
    const dupIdx = ctx.store.charts.findIndex(
      (c) =>
        c.ownerId === ctx.user.id &&
        JSON.stringify({ kind: c.kind, relationType: c.relationType, inputA: c.inputA, inputB: c.inputB }) === sigKey
    );
    if (dupIdx >= 0) {
      const existing = ctx.store.charts[dupIdx];
      existing.title = title;
      existing.subtitle = subtitle;
      existing.score = score;
      existing.createdAt = nowIso;
      existing.expiresAt = expIso;
    } else {
      ctx.store.charts.push({
        id: `ch-${crypto.randomBytes(6).toString('hex')}`,
        ownerId: ctx.user.id,
        kind,
        title,
        subtitle,
        relationType,
        score,
        inputA,
        inputB: inputB || undefined,
        createdAt: nowIso,
        expiresAt: expIso,
      });
    }

    // Keep at most 30 active charts per member
    const mine = ctx.store.charts
      .filter((c) => c.ownerId === ctx.user.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (mine.length > 30) {
      const dropIds = new Set(mine.slice(30).map((c) => c.id));
      ctx.store.charts = ctx.store.charts.filter((c) => !dropIds.has(c.id));
    }

    if (!ctx.user.chartDoneAt) {
      ctx.user.chartDoneAt = nowIso;
      evaluateReferral(ctx.store, ctx.user);
    }
    return true;
  }

  // ---------- Email / password ----------
  app.post('/api/auth/register', (req, res) => {
    if (!authLimiter(clientIp(req))) {
      res.status(429).json({ error: 'TOO_MANY_ATTEMPTS' });
      return;
    }
    const body = (req.body || {}) as Record<string, unknown>;
    const email = sanitizeEmail(body.email);
    const password = String(body.password || '');
    if (!email) {
      res.status(400).json({ error: 'INVALID_EMAIL' });
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'WEAK_PASSWORD' });
      return;
    }
    const draft = body.result as Record<string, unknown> | undefined;
    if (draft && (!sanitizeBirthInput(draft.inputA) || (draft.kind === 'compat' && !sanitizeBirthInput(draft.inputB)))) {
      res.status(400).json({ error: 'INVALID_INPUT' });
      return;
    }
    if (!codes.enabled || !codes.consume(email, body.code)) {
      res.status(codes.enabled ? 400 : 503).json({ error: codes.enabled ? 'INVALID_CODE' : 'MAIL_UNAVAILABLE' });
      return;
    }
    const store = readStore();
    if (store.users.some((u) => u.email === email)) {
      res.status(409).json({ error: 'EMAIL_EXISTS' });
      return;
    }
    const user = createUser(
      store,
      req,
      {
        provider: 'email',
        email,
        passwordHash: hashPassword(password),
        displayName: sanitizeName(body.displayName, email.split('@')[0]),
      },
      body.ref,
      body.deviceId,
      body.chartDone === true
    );
    if (body.result && !recordChart({ store, user }, body.result as Record<string, unknown>)) {
      res.status(400).json({ error: 'INVALID_INPUT' });
      return;
    }
    writeStore(store);
    startSession(req, res, user.id);
    res.status(201).json({ user: publicUser(store, user, req) });
  });

  app.post('/api/auth/login', (req, res) => {
    if (!authLimiter(clientIp(req))) {
      res.status(429).json({ error: 'TOO_MANY_ATTEMPTS' });
      return;
    }
    const body = (req.body || {}) as Record<string, unknown>;
    const email = sanitizeEmail(body.email);
    const password = String(body.password || '');
    const store = readStore();
    const user = email ? store.users.find((u) => u.email === email) : undefined;
    if (!user || !user.passwordHash || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'INVALID_CREDENTIALS' });
      return;
    }
    user.lastLoginAt = new Date().toISOString();
    if (body.chartDone === true && !user.chartDoneAt) {
      user.chartDoneAt = user.lastLoginAt;
      evaluateReferral(store, user);
    }
    if (body.result && !recordChart({ store, user }, body.result as Record<string, unknown>)) {
      res.status(400).json({ error: 'INVALID_INPUT' });
      return;
    }
    writeStore(store);
    startSession(req, res, user.id);
    res.json({ user: publicUser(store, user, req) });
  });

  app.post('/api/auth/logout', (req, res) => {
    setCookie(req, res, SESSION_COOKIE, '', 0);
    res.json({ ok: true });
  });

  const readingLimit = makeLimiter(6, 60_000);
  const evidenceLimit = makeLimiter(40, 60_000);
  const planLimit = makeLimiter(3, 60_000);
  app.get('/api/floor-plan/status', (_req,res) => {
    res.set('Cache-Control','no-store').json({available:isQwenConfigured()});
  });
  async function runMemberAi(res: Response, memberId: string, call: () => Promise<unknown>, floorPlan = false) {
    const release = sharedAiGuard.acquire(memberId, floorPlan);
    if (typeof release !== 'function') return res.status(429).json({ error: release });
    try {
      return res.json(await call());
    } finally {
      release();
    }
  }

  app.post('/api/member/floor-plan', async (req,res) => {
    res.set('Cache-Control','private, no-store');
    const ctx = requireMember(req,res);
    if (!ctx) return;
    if (!req.is('application/json') || req.get('Sec-Fetch-Site') === 'cross-site' ||
        !req.get('Origin') || (req.get('Origin') !== req.protocol+'://'+req.get('host') &&
         req.get('Origin') !== process.env.APP_URL?.replace(/\/$/,''))) {
      return res.status(403).json({error:'INVALID_REQUEST'});
    }
    const plan = parsePlan(req.body);
    if (!plan) return res.status(400).json({error:'INVALID_INPUT'});
    if (!isQwenConfigured()) return res.status(503).json({error:'AI_UNAVAILABLE'});
    if (!planLimit(ctx.user.id)) return res.status(429).json({error:'RATE_LIMIT'});
    try {
      return await runMemberAi(res, ctx.user.id, () => readPlan(plan,process.env.QWEN_VISION_MODEL?.trim() || 'qwen-vl-max'), true);
    } catch (err) {
      const code = safeAiErrorCode(err);
      console.warn('[ai-route]', 'floor-plan', code);
      return res.status(502).json({ error: 'AI_FAILED', code });
    }
  });

  app.get('/api/chart-followup/status', (_req, res) => {
    res.set('Cache-Control', 'no-store').json({ available: isQwenConfigured() });
  });

  app.post('/api/member/chart-followup', async (req,res) => {
    res.set('Cache-Control','private, no-store');
    const ctx = requireMember(req,res);
    if (!ctx) return;
    if (!req.is('application/json') || req.get('Sec-Fetch-Site') === 'cross-site' ||
      (req.get('Origin') && req.get('Origin') !== req.protocol+'://'+req.get('host') &&
       req.get('Origin') !== process.env.APP_URL?.replace(/\/$/,''))) {
      return res.status(403).json({error:'INVALID_REQUEST'});
    }
    try {
      const { prepareChartFollowup, answerChartFollowup } = await import('./chartFollowup');
      const prepared = prepareChartFollowup(req.body);
      if (!prepared) return res.status(400).json({error:'INVALID_INPUT'});
      if (!isQwenConfigured()) return res.status(503).json({error:'AI_UNAVAILABLE'});
      if (!readingLimit(ctx.user.id)) return res.status(429).json({error:'RATE_LIMIT'});
      return await runMemberAi(res, ctx.user.id, () => answerChartFollowup(prepared));
    } catch (err) {
      const code = safeAiErrorCode(err);
      console.warn('[ai-route]', 'chart-followup', code);
      return res.status(502).json({ error: 'AI_FAILED', code });
    }
  });

  app.post('/api/member/liuyao', async (req,res) => {
    try {
      res.set('Cache-Control','private, no-store');
      const ctx = requireMember(req,res);
      if (!ctx) return;
      if (!req.is('application/json') || req.get('Sec-Fetch-Site') === 'cross-site' ||
        (req.get('Origin') && req.get('Origin') !== req.protocol+'://'+req.get('host') &&
         req.get('Origin') !== process.env.APP_URL?.replace(/\/$/,''))) {
        return res.status(403).json({error:'INVALID_REQUEST'});
      }
      if (!evidenceLimit(ctx.user.id)) return res.status(429).json({error:'RATE_LIMIT'});
      const isFollowup = req.body?.action === 'followup';
      if (isFollowup) {
        const { validFollowup } = await import('../src/lib/liuyaoTopics');
        if (!validFollowup(req.body.question, req.body.history)) return res.status(400).json({error:'INVALID_INPUT'});
      }
      const reading = prepareReading(isFollowup ? {...req.body, question:req.body.originalQuestion ?? ''} : req.body);
      if (!reading) return res.status(400).json({error:'INVALID_INPUT'});
      if (req.body.action === 'evidence') return res.json({...reading.evidence, available:isQwenConfigured()});
      if (!isFollowup && req.body.action !== 'interpret') return res.status(400).json({error:'INVALID_ACTION'});
      if (!isQwenConfigured()) return res.status(503).json({error:'AI_UNAVAILABLE'});
      if (!readingLimit(ctx.user.id)) return res.status(429).json({error:'RATE_LIMIT'});
      return await runMemberAi(res, ctx.user.id, async () => {
        if (isFollowup) {
          const { followup } = await import('./liuyaoReading');
          return followup(reading, req.body.question, req.body.history, req.body.report);
        }
        return { report: await interpret(reading) };
      });
    } catch (err) {
      const code = safeAiErrorCode(err);
      console.warn('[ai-route]', 'liuyao', code);
      return res.status(502).json({ error: 'AI_FAILED', code });
    }
  });

  app.get('/api/auth/me', (req, res) => {
    const uid = currentUserId(req);
    if (!uid) {
      res.json({ user: null });
      return;
    }
    const store = readStore();
    const user = store.users.find((u) => u.id === uid);
    res.json({ user: user ? publicUser(store, user, req) : null });
  });

  app.put('/api/member/profile', (req, res) => {
    const ctx = requireMember(req, res);
    if (!ctx) return;
    ctx.user.displayName = sanitizeName(req.body?.displayName, ctx.user.displayName);
    writeStore(ctx.store);
    res.json({ user: publicUser(ctx.store, ctx.user, req) });
  });

  /** Save payout account & optionally request withdrawal of pending Master rebates. */
  app.put('/api/member/payout', (req, res) => {
    const ctx = requireMember(req, res);
    if (!ctx) return;
    const body = (req.body || {}) as Record<string, unknown>;
    const allowedMethods = new Set(['line', 'wechat', 'alipay', 'paypay', 'bank']);
    const method = String(body.payoutMethod || '').trim().toLowerCase();
    const account = sanitizeName(body.payoutAccount, '', 80);
    if (!account) {
      res.status(400).json({ error: 'INVALID_PAYOUT' });
      return;
    }
    ctx.user.payoutMethod = allowedMethods.has(method) ? method : 'line';
    ctx.user.payoutAccount = account;
    if (body.requestWithdraw === true) {
      for (const r of ctx.store.rebates) {
        if (r.referrerId === ctx.user.id && r.status === 'pending') {
          r.status = 'withdraw_requested';
        }
      }
    }
    writeStore(ctx.store);
    res.json({ user: publicUser(ctx.store, ctx.user, req) });
  });

  /** Called by the client after a single chart or compatibility chart is generated. */
  app.post('/api/member/chart-complete', (req, res) => {
    const ctx = requireMember(req, res);
    if (!ctx) return;
    if (!ctx.user.chartDoneAt) {
      ctx.user.chartDoneAt = new Date().toISOString();
      evaluateReferral(ctx.store, ctx.user);
      writeStore(ctx.store);
    }
    res.json({ user: publicUser(ctx.store, ctx.user, req) });
  });

  // ---------- 7-Day Chart History ----------
  app.post('/api/member/charts', (req, res) => {
    if (!inviteLimiter(clientIp(req))) {
      res.status(429).json({ error: 'TOO_MANY_REQUESTS' });
      return;
    }
    const ctx = requireMember(req, res);
    if (!ctx) return;
    const body = (req.body || {}) as Record<string, unknown>;
    if (!recordChart(ctx, body)) {
      res.status(400).json({ error: 'INVALID_INPUT' });
      return;
    }
    writeStore(ctx.store);
    res.json({ user: publicUser(ctx.store, ctx.user, req) });
  });

  app.delete('/api/member/charts/:id', (req, res) => {
    const ctx = requireMember(req, res);
    if (!ctx) return;
    const idx = ctx.store.charts.findIndex((c) => c.id === req.params.id && c.ownerId === ctx.user.id);
    if (idx >= 0) {
      ctx.store.charts.splice(idx, 1);
      writeStore(ctx.store);
    }
    res.json({ user: publicUser(ctx.store, ctx.user, req) });
  });

  // ---------- Permanent Multi-Person Saved Chart Vault (命盤檔案庫) ----------
  app.post('/api/member/profiles', (req, res) => {
    if (!inviteLimiter(clientIp(req))) {
      res.status(429).json({ error: 'TOO_MANY_REQUESTS' });
      return;
    }
    const ctx = requireMember(req, res);
    if (!ctx) return;
    const body = (req.body || {}) as Record<string, unknown>;
    const input = sanitizeBirthInput(body.input);
    if (!input) {
      res.status(400).json({ error: 'INVALID_INPUT' });
      return;
    }
    const relationTag = normalizeProfileTag(body.relationTag, body.isSelf === true ? 'self' : 'other');
    const mine = ctx.store.profiles.filter((p) => p.ownerId === ctx.user.id);
    const isSelf = body.isSelf === true || (relationTag === 'self' && !mine.some((p) => p.isSelf));
    const label = sanitizeName(body.label || input.name, isSelf ? ctx.user.displayName : '親友命盤', 32);
    const note = sanitizeName(body.note, '', 80);
    const nowIso = new Date().toISOString();

    if (isSelf) {
      for (const p of ctx.store.profiles) {
        if (p.ownerId === ctx.user.id) p.isSelf = false;
      }
    }

    // Deduplicate same birth date + hour + minute + gender + calendar + label
    const existing = ctx.store.profiles.find(
      (p) =>
        p.ownerId === ctx.user.id &&
        p.input.date === input.date &&
        p.input.hour === input.hour &&
        p.input.minute === input.minute &&
        p.input.gender === input.gender &&
        p.input.calendar === input.calendar &&
        p.input.occurrence === input.occurrence &&
        p.input.regionId === input.regionId && p.input.city === input.city &&
        Boolean(p.input.unknownTime) === Boolean(input.unknownTime) &&
        Boolean(p.input.isLeapMonth) === Boolean(input.isLeapMonth) &&
        p.label === label
    );

    if (existing) {
      existing.relationTag = relationTag;
      existing.isSelf = isSelf || existing.isSelf;
      existing.note = note || existing.note;
      existing.input = { ...input, name: input.name || label };
      existing.updatedAt = nowIso;
    } else {
      if (mine.length >= 30) {
        res.status(400).json({ error: 'PROFILE_LIMIT_REACHED' });
        return;
      }
      ctx.store.profiles.push({
        id: `pf-${crypto.randomBytes(6).toString('hex')}`,
        ownerId: ctx.user.id,
        label,
        relationTag,
        isSelf,
        note,
        input: { ...input, name: input.name || label },
        createdAt: nowIso,
        updatedAt: nowIso,
      });
    }

    writeStore(ctx.store);
    res.status(existing ? 200 : 201).json({ user: publicUser(ctx.store, ctx.user, req) });
  });

  app.put('/api/member/profiles/:id', (req, res) => {
    const ctx = requireMember(req, res);
    if (!ctx) return;
    const target = ctx.store.profiles.find((p) => p.id === req.params.id && p.ownerId === ctx.user.id);
    if (!target) {
      res.status(404).json({ error: 'PROFILE_NOT_FOUND' });
      return;
    }
    const body = (req.body || {}) as Record<string, unknown>;
    if (body.label !== undefined) {
      target.label = sanitizeName(body.label, target.label, 32);
    }
    if (body.relationTag !== undefined) {
      target.relationTag = normalizeProfileTag(body.relationTag, target.relationTag);
    }
    if (body.note !== undefined) {
      target.note = sanitizeName(body.note, '', 80);
    }
    if (body.input !== undefined) {
      const nextInput = sanitizeBirthInput(body.input);
      if (!nextInput) {
        res.status(400).json({ error: 'INVALID_INPUT' });
        return;
      }
      target.input = { ...nextInput, name: nextInput.name || target.label };
    }
    if (body.isSelf === true) {
      for (const p of ctx.store.profiles) {
        if (p.ownerId === ctx.user.id) p.isSelf = false;
      }
      target.isSelf = true;
      target.relationTag = 'self';
    } else if (body.isSelf === false) {
      target.isSelf = false;
    }
    target.updatedAt = new Date().toISOString();
    writeStore(ctx.store);
    res.json({ user: publicUser(ctx.store, ctx.user, req) });
  });

  app.delete('/api/member/profiles/:id', (req, res) => {
    const ctx = requireMember(req, res);
    if (!ctx) return;
    const idx = ctx.store.profiles.findIndex((p) => p.id === req.params.id && p.ownerId === ctx.user.id);
    if (idx >= 0) {
      ctx.store.profiles.splice(idx, 1);
      writeStore(ctx.store);
    }
    res.json({ user: publicUser(ctx.store, ctx.user, req) });
  });

  // ---------- OAuth (Google / LINE) ----------
  // Birth data stays off URLs and cookies. Consume the pending result once.
  const pendingResults = new Map<string, { expires: number; result: Record<string, unknown> }>();
  const cleanup = setInterval(() => {
    for (const [id, item] of pendingResults) if (item.expires <= Date.now()) pendingResults.delete(id);
  }, 60_000);
  cleanup.unref();
  type OAuthState = {
    save: boolean;
    linkUser?: string;
    state: string;
    ref: string;
    device: string;
    ret: string;
    provider: MemberProvider;
    chart: boolean;
    exp: number;
  };

  const oauthLimiter = makeLimiter(12, 60_000);
  const beginOAuth = (req: Request, res: Response, provider: 'google' | 'line') => {
    if (!oauthLimiter(clientIp(req))) {
      res.status(429).json({ error: 'TOO_MANY_ATTEMPTS' });
      return;
    }
    const state = crypto.randomBytes(16).toString('hex');
    const result = req.method === 'POST' ? req.body?.result : undefined;
    if (result && (pendingResults.size >= 500 || JSON.stringify(result).length > 8192)) {
      res.status(429).json({ error: 'TOO_MANY_ATTEMPTS' });
      return;
    }
    const link = req.method === 'POST' && req.body?.link === true;
    const linkUser = link ? currentUserId(req) : null;
    if (link && (!linkUser || result)) {
      res.status(400).json({ error: 'LOGIN_REQUIRED' });
      return;
    }
    const payload: OAuthState = {
      linkUser: linkUser || undefined,
      save: Boolean(result),
      state,
      ref: String(req.query.ref || '').slice(0, 16),
      device: sanitizeDeviceId(req.query.device) || '',
      ret: sanitizeReturnPath(req.query.return),
      provider,
      chart: req.query.chart === '1',
      exp: Date.now() + 10 * 60_000,
    };
    setCookie(req, res, OAUTH_COOKIE, sign(payload), 10 * 60_000);
    const redirectUri = provider === 'google' ? google!.redirectUri : line!.redirectUri;
    const url =
      provider === 'google'
        ? `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({
            client_id: google!.clientId,
            redirect_uri: redirectUri,
            response_type: 'code',
            scope: 'openid email profile',
            state,
            prompt: 'select_account',
          })}`
        : lineAuthorizeUrl(line!, state);
    if (result) pendingResults.set(state, { expires: payload.exp, result });
    if (req.method === 'POST') res.json({ url });
    else res.redirect(url);
  };

  app.post('/api/auth/:provider/start', (req, res) => {
    const { provider } = req.params;
    if (!req.is('application/json') || !((provider === 'google' && googleEnabled) || (provider === 'line' && lineEnabled))) {
      res.status(400).json({ error: 'OAUTH_UNAVAILABLE' });
      return;
    }
    beginOAuth(req, res, provider);
  });

  const finishOAuth = async (req: Request, res: Response, provider: 'google' | 'line') => {
    if (provider === 'google' ? !googleEnabled : !lineEnabled) {
      res.status(404).end();
      return;
    }
    const saved = verify<OAuthState>(parseCookies(req)[OAUTH_COOKIE]);
    setCookie(req, res, OAUTH_COOKIE, '', 0);
    const ret = saved?.ret || '/';
    const fail = (reason: string) => res.redirect(`${ret}${ret.includes('?') ? '&' : '?'}auth_error=${reason}`);
    if (!saved || saved.provider !== provider || saved.state !== String(req.query.state || '')) {
      fail('state');
      return;
    }
    const pending = pendingResults.get(saved.state);
    pendingResults.delete(saved.state);
    const code = String(req.query.code || '');
    if (!code) {
      fail('denied');
      return;
    }
    const redirectUri = provider === 'google' ? google!.redirectUri : line!.redirectUri;
    try {
      let externalId = '';
      let email: string | null = null;
      let name = '';
      let avatar: string | null = null;

      if (provider === 'google') {
        const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
          signal: AbortSignal.timeout(8000),
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            code,
            client_id: google!.clientId,
            client_secret: google!.clientSecret,
            redirect_uri: redirectUri,
            grant_type: 'authorization_code',
          }),
        });
        const tok = (await tokenRes.json()) as { access_token?: string };
        if (!tokenRes.ok || !tok.access_token) throw new Error('google_token');
        const infoRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
          signal: AbortSignal.timeout(8000),
          headers: { Authorization: `Bearer ${tok.access_token}` },
        });
        const info = (await infoRes.json()) as {
          sub?: string;
          email?: string;
          email_verified?: boolean;
          name?: string;
          picture?: string;
        };
        if (!infoRes.ok || !info.sub || info.email_verified !== true || !sanitizeEmail(info.email)) throw new Error('google_profile');
        externalId = info.sub;
        email = info.email && info.email_verified ? sanitizeEmail(info.email) : null;
        name = info.name || '';
        avatar = info.picture || null;
      } else {
        const tokenRes = await fetch('https://api.line.me/oauth2/v2.1/token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            grant_type: 'authorization_code',
            code,
            redirect_uri: redirectUri,
            client_id: line!.clientId,
            client_secret: line!.clientSecret,
          }),
        });
        const tok = (await tokenRes.json()) as { access_token?: string };
        if (!tokenRes.ok || !tok.access_token) throw new Error('line_token');
        const profRes = await fetch('https://api.line.me/v2/profile', {
          headers: { Authorization: `Bearer ${tok.access_token}` },
        });
        const prof = (await profRes.json()) as { userId?: string; displayName?: string; pictureUrl?: string };
        if (!profRes.ok || typeof prof.userId !== 'string' || !prof.userId) throw new Error('line_profile');
        externalId = prof.userId;
        name = prof.displayName || '';
        avatar = prof.pictureUrl || null;
      }

      const store = readStore();
      const idKey = provider === 'google' ? 'googleId' : 'lineId';
      let user = store.users.find((u) => u[idKey] === externalId);
      if (saved.linkUser) {
        const account = store.users.find(u => u.id === saved.linkUser);
        if (currentUserId(req) !== saved.linkUser || !account || user || account[idKey] ||
            (provider === 'google' && (!email || account.email !== email))) {
          fail(provider === 'line' ? 'line_link' : 'link');
          return;
        }
        account[idKey] = externalId;
        writeStore(store);
        const status = provider === 'line' ? 'line_linked' : 'linked';
        res.redirect(ret + (ret.includes('?') ? '&' : '?') + 'auth=' + status);
        return;
      }
      // Never link an existing password account by email alone.
      if (!user && email && store.users.some((u) => u.email === email)) {
        fail('existing');
        return;
      }
      if (user) {
        user[idKey] = externalId;
        if (!user.avatarUrl && avatar) user.avatarUrl = avatar;
        user.lastLoginAt = new Date().toISOString();
        if (saved.chart && !user.chartDoneAt) {
          user.chartDoneAt = user.lastLoginAt;
          evaluateReferral(store, user);
        }
      } else {
        user = createUser(
          store,
          req,
          {
            provider,
            email,
            googleId: provider === 'google' ? externalId : null,
            lineId: provider === 'line' ? externalId : null,
            avatarUrl: avatar,
            displayName: sanitizeName(name, provider === 'line' ? 'LINE 用戶' : 'Google 用戶'),
          },
          saved.ref,
          saved.device,
          saved.chart
        );
      }
      const stored = saved.save && pending && pending.expires > Date.now() &&
        recordChart({ store, user }, pending.result);
      writeStore(store);
      startSession(req, res, user.id);
      if (saved.save) {
        const prefix = ret.match(/^\/(zh-TW|zh-CN|ja)(?:\/|$|\?)/)?.[1];
        res.redirect((prefix ? '/' + prefix : '') + '/me?auth=' + (stored ? 'saved' : 'unsaved'));
        return;
      }
      res.redirect(`${ret}${ret.includes('?') ? '&' : '?'}auth=ok`);
    } catch (err) {
      console.error(`[member] ${provider} oauth failed`, err instanceof Error ? err.message : err);
      fail('oauth');
    }
  };

  app.get('/api/auth/google/start', (req, res) => {
    if (!googleEnabled) {
      res.status(404).send('Google login is not configured');
      return;
    }
    beginOAuth(req, res, 'google');
  });
  app.get('/api/auth/google/callback', (req, res) => {
    void finishOAuth(req, res, 'google');
  });
  app.get('/api/auth/line/start', (req, res) => {
    if (!lineEnabled) {
      res.status(404).send('LINE login is not configured');
      return;
    }
    beginOAuth(req, res, 'line');
  });
  app.get('/api/auth/line/callback', (req, res) => {
    void finishOAuth(req, res, 'line');
  });

  // ---------- Compatibility invites (合盤邀請) ----------
  app.post('/api/invites', (req, res) => {
    if (!inviteLimiter(clientIp(req))) {
      res.status(429).json({ error: 'TOO_MANY_REQUESTS' });
      return;
    }
    const ctx = requireMember(req, res);
    if (!ctx) return;
    const body = (req.body || {}) as Record<string, unknown>;
    const input = sanitizeBirthInput(body.input);
    if (!input) {
      res.status(400).json({ error: 'INVALID_INPUT' });
      return;
    }
    const relationType = normalizeRelation(body.relationType, 'friendship');
    const displayName = sanitizeName(body.nickname, ctx.user.displayName);
    input.name = body.keepName === true ? input.name : displayName;

    const existing = ctx.store.invites.find(
      (i) =>
        i.ownerId === ctx.user.id &&
        i.expiresAt !== undefined &&
        i.relationType === relationType &&
        JSON.stringify(i.input) === JSON.stringify(input)
    );
    let invite = existing;
    if (!invite) {
      invite = {
        token: crypto.randomBytes(9).toString('base64url'),
        ownerId: ctx.user.id,
        displayName,
        relationType,
        input,
        createdAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + INVITE_TTL_MS).toISOString(),
        views: 0,
        completions: 0,
      };
      ctx.store.invites.push(invite);
      const mine = ctx.store.invites.filter((i) => i.ownerId === ctx.user.id);
      if (mine.length > 30) {
        const drop = new Set(mine.slice(0, mine.length - 30).map((i) => i.token));
        ctx.store.invites = ctx.store.invites.filter((i) => !drop.has(i.token));
      }
    }
    if (!ctx.user.chartDoneAt) {
      ctx.user.chartDoneAt = new Date().toISOString();
      evaluateReferral(ctx.store, ctx.user);
    }
    writeStore(ctx.store);
    const url = `${deps.getBaseUrl(req)}/c/${invite.token}?ref=${ctx.user.referralCode}`;
    res.status(existing ? 200 : 201).json({ token: invite.token, url, expiresAt: invite.expiresAt, referralCode: ctx.user.referralCode });
  });

  app.delete('/api/member/invites/:token', (req, res) => {
    const ctx = requireMember(req, res);
    if (!ctx) return;
    const index = ctx.store.invites.findIndex(
      (invite) => invite.ownerId === ctx.user.id && invite.token === req.params.token
    );
    if (index >= 0) {
      ctx.store.invites.splice(index, 1);
      writeStore(ctx.store);
    }
    res.json({ user: publicUser(ctx.store, ctx.user, req) });
  });

  app.get('/api/invites/:token', (req, res) => {
    if (!inviteLimiter(clientIp(req))) {
      res.status(429).json({ error: 'TOO_MANY_REQUESTS' });
      return;
    }
    const store = readStore();
    const invite = store.invites.find((i) => i.token === req.params.token);
    if (!invite) {
      res.status(404).json({ error: 'INVITE_NOT_FOUND' });
      return;
    }
    const owner = store.users.find((u) => u.id === invite.ownerId);
    invite.views += 1;
    writeStore(store);
    res.json({
      token: invite.token,
      inviterName: invite.displayName,
      relationType: invite.relationType,
      input: invite.input,
      referralCode: owner?.referralCode || null,
      createdAt: invite.createdAt,
    });
  });

  app.post('/api/invites/:token/complete', (req, res) => {
    if (!inviteLimiter(clientIp(req))) {
      res.status(429).json({ error: 'TOO_MANY_REQUESTS' });
      return;
    }
    const store = readStore();
    const invite = store.invites.find((i) => i.token === req.params.token);
    if (!invite) {
      res.status(404).json({ error: 'INVITE_NOT_FOUND' });
      return;
    }
    invite.completions += 1;
    const uid = currentUserId(req);
    const user = uid ? store.users.find((u) => u.id === uid) : undefined;
    if (user && !user.chartDoneAt) {
      user.chartDoneAt = new Date().toISOString();
      evaluateReferral(store, user);
    }
    writeStore(store);
    res.json({ ok: true });
  });

  // ---------- Master Unlock Rebate Hooks ----------
  const findReferrerForRequest = (
    store: MemberStore,
    req: Request,
    refCodeFromBody: unknown
  ): { referrer: MemberUser; inviteeLabel: string } | null => {
    const uid = currentUserId(req);
    const activeUser = uid ? store.users.find((u) => u.id === uid) : undefined;
    if (activeUser?.referredBy) {
      const referrer = store.users.find((u) => u.id === activeUser.referredBy);
      if (referrer && referrer.id !== activeUser.id) {
        return { referrer, inviteeLabel: activeUser.displayName };
      }
    }
    const code = String(refCodeFromBody || '').trim().toUpperCase();
    if (!code) return null;
    const referrer = store.users.find((u) => u.referralCode === code);
    if (!referrer) return null;
    // Prevent self-referral by user id or same signup IP when anonymous
    if (activeUser && activeUser.id === referrer.id) return null;
    if (!activeUser && referrer.signupIpHash === hashIp(clientIp(req))) return null;
    return { referrer, inviteeLabel: activeUser ? activeUser.displayName : '受邀好友' };
  };

  const recordMasterUnlockRebate: MemberRouteHooks['recordMasterUnlockRebate'] = ({
    req,
    unlockCodeId,
    unlockCode,
    refCodeFromBody,
  }) => {
    if (unlockCode.toUpperCase().startsWith('PALM-')) return;
    const store = readStore();
    const sourceRef = `code:${unlockCodeId}`;
    if (store.rebates.some((r) => r.sourceRef === sourceRef)) return;
    const hit = findReferrerForRequest(store, req, refCodeFromBody);
    if (!hit) return;
    const priceHint = deps.getMasterPriceSummary ? deps.getMasterPriceSummary() : '';
    const status: RebateStatus = hit.referrer.payoutAccount ? 'withdraw_requested' : 'pending';
    store.rebates.push({
      id: `rb-${crypto.randomBytes(6).toString('hex')}`,
      referrerId: hit.referrer.id,
      referrerCode: hit.referrer.referralCode,
      source: 'unlock_code',
      sourceRef,
      maskedRef: `解鎖碼 ${maskCode(unlockCode)}`,
      inviteeLabel: hit.inviteeLabel,
      ratePct: MASTER_REBATE_RATE_PCT,
      rewardNote: `大師詳批 ${MASTER_REBATE_RATE_PCT}% 返利${priceHint ? `（${priceHint}）` : ''}`,
      status,
      createdAt: new Date().toISOString(),
      settledAt: null,
    });
    writeStore(store);
  };

  const recordMasterBookingRebate: MemberRouteHooks['recordMasterBookingRebate'] = ({
    req,
    bookingRef,
    customerName,
    serviceType,
    refCodeFromBody,
  }) => {
    const store = readStore();
    const sourceRef = `booking:${bookingRef}`;
    if (store.rebates.some((r) => r.sourceRef === sourceRef)) return null;
    const hit = findReferrerForRequest(store, req, refCodeFromBody);
    if (!hit) return null;
    store.rebates.push({
      id: `rb-${crypto.randomBytes(6).toString('hex')}`,
      referrerId: hit.referrer.id,
      referrerCode: hit.referrer.referralCode,
      source: 'booking',
      sourceRef,
      maskedRef: `預約單 ${bookingRef}`,
      inviteeLabel: customerName || hit.inviteeLabel,
      ratePct: MASTER_REBATE_RATE_PCT,
      rewardNote: `大師預約（${serviceType}）${MASTER_REBATE_RATE_PCT}% 返利 · 待付款核實`,
      status: 'pending',
      createdAt: new Date().toISOString(),
      settledAt: null,
    });
    writeStore(store);
    return hit.referrer.referralCode;
  };

  // ---------- Admin overview & rebate settlement ----------
  app.get('/api/admin/members', deps.requireAdmin, (_req, res) => {
    const store = readStore();
    const rows = store.users
      .map((u) => {
        const invitees = store.users.filter((x) => x.referredBy === u.id);
        const userRebates = store.rebates.filter((r) => r.referrerId === u.id && r.status !== 'cancelled');
        return {
          id: u.id,
          email: u.email,
          displayName: u.displayName,
          provider: u.provider,
          createdAt: u.createdAt,
          lastLoginAt: u.lastLoginAt,
          referralCode: u.referralCode,
          referralStatus: u.referralStatus,
          referralRejectReason: u.referralRejectReason,
          invited: invitees.length,
          qualified: invitees.filter((x) => x.referralStatus === 'qualified').length,
          rewards: u.rewards,
          payoutMethod: u.payoutMethod || null,
          payoutAccount: u.payoutAccount || null,
          rebateCount: userRebates.length,
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const rebates = store.rebates
      .map((r) => {
        const owner = store.users.find((u) => u.id === r.referrerId);
        return {
          ...r,
          referrerName: owner?.displayName || r.referrerCode,
          referrerEmail: owner?.email || null,
          payoutMethod: owner?.payoutMethod || null,
          payoutAccount: owner?.payoutAccount || null,
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    res.json({
      totals: {
        members: store.users.length,
        qualifiedReferrals: store.users.filter((u) => u.referralStatus === 'qualified').length,
        rejectedReferrals: store.users.filter((u) => u.referralStatus === 'rejected').length,
        rewardsIssued: store.users.reduce((s, u) => s + u.rewards.length, 0),
        invites: store.invites.length,
        inviteCompletions: store.invites.reduce((s, i) => s + i.completions, 0),
        savedCharts7d: store.charts.length,
        rebatesTotal: store.rebates.filter((r) => r.status !== 'cancelled').length,
        rebatesPending: store.rebates.filter((r) => r.status === 'pending' || r.status === 'withdraw_requested').length,
        rebatesSettled: store.rebates.filter((r) => r.status === 'settled').length,
      },
      members: rows,
      rebates,
    });
  });

  app.put('/api/admin/rebates/:id', deps.requireAdmin, (req, res) => {
    const store = readStore();
    const item = store.rebates.find((r) => r.id === req.params.id);
    if (!item) {
      res.status(404).json({ error: 'Rebate not found' });
      return;
    }
    const body = (req.body || {}) as Record<string, unknown>;
    const allowed = new Set<RebateStatus>(['pending', 'withdraw_requested', 'settled', 'cancelled']);
    const nextStatus = String(body.status || '') as RebateStatus;
    if (allowed.has(nextStatus)) {
      item.status = nextStatus;
      item.settledAt = nextStatus === 'settled' ? new Date().toISOString() : null;
    }
    if (typeof body.rewardNote === 'string' && body.rewardNote.trim()) {
      item.rewardNote = sanitizeName(body.rewardNote, item.rewardNote, 80);
    }
    writeStore(store);
    res.json({ ok: true, item });
  });

  return { recordMasterUnlockRebate, recordMasterBookingRebate };
}
