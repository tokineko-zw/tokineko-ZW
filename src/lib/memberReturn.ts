import { Solar } from 'lunar-javascript';
import type { MemberProfile } from './memberClient';
import type { BirthInput } from './astroEngine';
import type { Lang } from './i18n';

export function memberReturnSource(user: Pick<MemberProfile, 'savedProfiles' | 'recentCharts'>, selectedId: string | null, now: number,
  current?: BirthInput) {
  const profiles = user.savedProfiles || [];
  const profile = profiles.find(p => p.id === selectedId) || profiles.find(p => p.isSelf) || profiles[0] || null;
  const recent = user.recentCharts.filter(item => Date.parse(item.expiresAt) > now);
  if (current && !profiles.some(p => p.id === selectedId)) {
    return { profile: null, recent, input: current, label: current.name?.trim() || undefined };
  }
  const single = recent.find(item => item.kind === 'single');
  const input = profile?.input ?? single?.inputA ?? null;
  return { profile, recent, input, label: profile?.label || input?.name?.trim() || undefined };
}

export function localDay(date: Date) {
  return [date.getFullYear(), String(date.getMonth()+1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}

export function pastWeek(today: string) {
  const end = Date.parse(today + 'T00:00:00Z');
  return Array.from({ length: 7 }, (_, i) => new Date(end - (6-i)*86400000).toISOString().slice(0, 10));
}

export interface VisitState {
  days: string[];
  reminders: boolean;
  seen: string;
}

export function visitKey(userId: string, profileId: string) {
  return 'tokineko.return.v1.' + encodeURIComponent(userId) + ':' + encodeURIComponent(profileId);
}

export function readVisit(raw: string | null, today: string): VisitState {
  try {
    const parsed = JSON.parse(raw || '{}');
    return {
      days: pastWeek(today).filter(day => Array.isArray(parsed.days) && parsed.days.includes(day)),
      reminders: parsed.reminders === true,
      seen: typeof parsed.seen === 'string' ? parsed.seen : '',
    };
  } catch {
    return { days: [], reminders: false, seen: '' };
  }
}

// The library's solar-term times are on UTC+8. Daily check-ins use the device's civil date.
export function currentSolarMonth(now: number, lang: Lang) {
  const date = new Date(now + 8*3600000);
  const lunar = Solar.fromYmdHms(date.getUTCFullYear(), date.getUTCMonth()+1, date.getUTCDate(),
    date.getUTCHours(), date.getUTCMinutes(), date.getUTCSeconds()).getLunar();
  const previous = lunar.getPrevJie();
  const next = lunar.getNextJie();
  const name = (value: string) => lang === 'zh-CN' ? value
    : value.replace('惊蛰',lang === 'ja-JP' ? '啓蟄' : '驚蟄').replace('芒种','芒種');
  const start = previous.getSolar().toYmdHms();
  const end = next.getSolar().toYmdHms();
  return {
    start, end, term: name(previous.getName()), nextTerm: name(next.getName()),
    ganZhi: lunar.getMonthInGanZhiExact(),
    nextAt: Date.parse(end.replace(' ', 'T') + '+08:00'),
  };
}
