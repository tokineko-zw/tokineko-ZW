export function positiveInt(raw: string | undefined, fallback: number) {
  const value = raw?.trim();
  if (!value || !/^\d+$/.test(value)) return fallback;
  const n = Number(value);
  return Number.isSafeInteger(n) && n > 0 ? n : fallback;
}

type Bucket = { count: number; resetAt: number };

export function checkRateBucket(
  map: Map<string, Bucket>, key: string, max: number, windowMs: number,
  maxKeys = 4096, expireAtBoundary = true,
): boolean {
  const now = Date.now();
  const expired = (b: Bucket) => expireAtBoundary ? b.resetAt <= now : b.resetAt < now;
  const current = map.get(key);
  if (!current && map.size >= maxKeys) {
    for (const [id, bucket] of map) if (expired(bucket)) map.delete(id);
    if (map.size >= maxKeys) return false;
  }
  if (!current || expired(current)) {
    map.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (current.count >= max) return false;
  current.count++;
  return true;
}

export function createDailyQuota(max: number, maxKeys = 8192) {
  const counts = new Map<string, number>();
  let day = '';
  function peek(key: string, now = Date.now()) {
    const today = new Date(now).toISOString().slice(0, 10);
    if (today !== day) {
      counts.clear();
      day = today;
    }
    return counts.get(key) ?? 0;
  }
  function canConsume(key: string, now = Date.now()) {
    const used = peek(key, now);
    return used < max && (used > 0 || counts.size < maxKeys);
  }
  function consume(key: string, now = Date.now()) {
    if (!canConsume(key, now)) return false;
    counts.set(key, (counts.get(key) ?? 0) + 1);
    return true;
  }
  return { max, peek, canConsume, consume };
}

export function createAiGuard(env: Record<string, string | undefined> = process.env) {
  const memberDaily = createDailyQuota(positiveInt(env.AI_MEMBER_DAILY_LIMIT, 30));
  const floorPlanDaily = createDailyQuota(positiveInt(env.AI_FLOOR_PLAN_DAILY_LIMIT, 10));
  const globalDaily = createDailyQuota(positiveInt(env.AI_GLOBAL_DAILY_LIMIT, 400));
  const palmInvalidDaily = createDailyQuota(positiveInt(env.PALM_INVALID_DAILY_LIMIT, 6));
  const maxConcurrent = positiveInt(env.AI_MAX_CONCURRENT, 8);
  let active = 0;

  function tryAcquireSlot() {
    if (active >= maxConcurrent) return null;
    active++;
    let released = false;
    return () => {
      if (released) return;
      released = true;
      active--;
    };
  }

  // One synchronous admission decision, using the same UTC instant for all quotas.
  function acquire(member?: string, floorPlan = false) {
    const now = Date.now();
    const quotas: [ReturnType<typeof createDailyQuota>, string][] = [];
    if (member !== undefined) {
      if (floorPlan) quotas.push([floorPlanDaily, member]);
      quotas.push([memberDaily, member]);
    }
    quotas.push([globalDaily, 'global']);
    if (quotas.some(([quota, key]) => !quota.canConsume(key, now))) return 'DAILY_LIMIT' as const;
    const release = tryAcquireSlot();
    if (!release) return 'BUSY' as const;
    for (const [quota, key] of quotas) quota.consume(key, now);
    return release;
  }

  // Reserve possible invalid attempts until the model returns a verdict.
  const pending = new Map<string, number>();
  function acquirePalm(code: string) {
    const used = palmInvalidDaily.peek(code);
    if (used >= palmInvalidDaily.max) return 'INVALID_LIMIT' as const;
    const running = pending.get(code) ?? 0;
    if (!palmInvalidDaily.canConsume(code) || used + running >= palmInvalidDaily.max) return 'BUSY' as const;
    const release = acquire();
    if (typeof release !== 'function') return release;
    pending.set(code, running + 1);
    let done = false;
    return () => {
      if (done) return;
      done = true;
      const remaining = pending.get(code)! - 1;
      if (remaining) pending.set(code, remaining);
      else pending.delete(code);
      release();
    };
  }

  return { memberDaily, floorPlanDaily, globalDaily, palmInvalidDaily, tryAcquireSlot, acquire, acquirePalm };
}

export const sharedAiGuard = createAiGuard();
