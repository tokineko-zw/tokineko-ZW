/**
 * Hardened atomic JSON storage helpers with fsync, rolling .bak recovery,
 * and credential-safe backup snapshot export.
 */
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

export interface ReadJsonResult<T> {
  data: T | null;
  recoveredFromBackup: boolean;
}

/**
 * Writes JSON atomically with fsync and keeps a rolling `.bak` of the last
 * known-good file so a sudden container crash/restart cannot corrupt data.
 */
export function atomicWriteJson(filePath: string, data: unknown): void {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const serialized = JSON.stringify(data, null, 2);

  // Preserve the previous valid file as `.bak` before replacing
  const bakPath = `${filePath}.bak`;
  if (fs.existsSync(filePath)) {
    try {
      const prevRaw = fs.readFileSync(filePath, 'utf8');
      JSON.parse(prevRaw);
      const bakTmp = `${bakPath}.${process.pid}.${crypto.randomBytes(3).toString('hex')}.tmp`;
      fs.writeFileSync(bakTmp, prevRaw, 'utf8');
      fs.renameSync(bakTmp, bakPath);
    } catch {
      // If existing primary was already corrupt, preserve existing `.bak` untouched
    }
  }

  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  const fd = fs.openSync(tmpPath, 'w', 0o600);
  try {
    fs.writeSync(fd, serialized, 0, 'utf8');
    fs.fsyncSync(fd);
  } finally {
    fs.closeSync(fd);
  }
  fs.renameSync(tmpPath, filePath);
}

/**
 * Reads JSON from `filePath`; if missing or corrupt, automatically falls back
 * to `${filePath}.bak` if valid.
 */
export function readJsonWithBackup<T>(filePath: string): ReadJsonResult<T> {
  if (fs.existsSync(filePath)) {
    try {
      const raw = fs.readFileSync(filePath, 'utf8');
      return { data: JSON.parse(raw) as T, recoveredFromBackup: false };
    } catch (err) {
      console.error(
        `[store] Primary JSON unreadable (${path.basename(filePath)}), attempting .bak recovery:`,
        err instanceof Error ? err.message : err
      );
    }
  }

  const bakPath = `${filePath}.bak`;
  if (fs.existsSync(bakPath)) {
    try {
      const raw = fs.readFileSync(bakPath, 'utf8');
      const parsed = JSON.parse(raw) as T;
      console.warn(`[store] Recovered ${path.basename(filePath)} from rolling .bak backup.`);
      return { data: parsed, recoveredFromBackup: true };
    } catch (err) {
      console.error(
        `[store] Backup JSON also unreadable (${path.basename(bakPath)}):`,
        err instanceof Error ? err.message : err
      );
    }
  }

  return { data: null, recoveredFromBackup: false };
}

/**
 * Produces a credential-stripped JSON snapshot of both cms-store.json and
 * members-store.json suitable for automated daily backups (Google Drive / Telegram / local download).
 * Strips password hashes and API key hashes so exported backups never expose auth secrets.
 */
export function buildSanitizedBackupSnapshot(cmsStorePath: string, memberStorePath: string) {
  const cmsRes = readJsonWithBackup<Record<string, unknown>>(cmsStorePath);
  const memberRes = readJsonWithBackup<Record<string, unknown>>(memberStorePath);

  const cmsRaw = cmsRes.data ? { ...cmsRes.data } : null;
  if (cmsRaw) {
    delete cmsRaw.adminHash;
    if (cmsRaw.automation && typeof cmsRaw.automation === 'object') {
      const autoCopy = { ...(cmsRaw.automation as Record<string, unknown>) };
      delete autoCopy.keyHash;
      delete autoCopy.apiKeyHash;
      cmsRaw.automation = autoCopy;
    }
  }

  const memberRaw = memberRes.data ? { ...memberRes.data } : null;
  if (memberRaw && Array.isArray(memberRaw.users)) {
    memberRaw.users = memberRaw.users.map((u) => {
      if (u && typeof u === 'object') {
        const copy = { ...(u as Record<string, unknown>) };
        delete copy.passwordHash;
        return copy;
      }
      return u;
    });
  }

  const countArray = (obj: Record<string, unknown> | null, key: string) =>
    obj && Array.isArray(obj[key]) ? (obj[key] as unknown[]).length : 0;

  const generatedAt = new Date().toISOString();
  const dateStamp = generatedAt.slice(0, 10);

  return {
    backupVersion: 1,
    generatedAt,
    dateStamp,
    filename: `tokineko-backup-${dateStamp}.json`,
    sanitized: true,
    note: 'Sanitized business data snapshot (admin/member password hashes & API key hashes excluded).',
    stats: {
      articles: countArray(cmsRaw, 'articles'),
      bookings: countArray(cmsRaw, 'bookings'),
      unlockCodes: countArray(cmsRaw, 'unlockCodes'),
      trendReports: countArray(cmsRaw, 'trendReports'),
      socialPosts: countArray(cmsRaw, 'socialPosts'),
      members: countArray(memberRaw, 'users'),
      savedProfiles: countArray(memberRaw, 'profiles'),
      recentCharts7d: countArray(memberRaw, 'charts'),
      rebates: countArray(memberRaw, 'rebates'),
    },
    cmsStore: cmsRaw,
    membersStore: memberRaw,
  };
}

// An existing but unreadable store must never become a blank writable store.
export function readExistingStore<T>(file: string, required: string, arrays: string[]) {
  const result = readJsonWithBackup<T>(file);
  const data = result.data;
  if (!data || typeof data !== 'object' || Array.isArray(data) ||
      !Object.hasOwn(data, required) || arrays.some(key => key in data && !Array.isArray(Reflect.get(data, key)))) {
    throw new Error('Invalid data store: ' + path.basename(file));
  }
  return { data, recoveredFromBackup: result.recoveredFromBackup };
}
