import { calcTrueSolarTime, resolveCityLocally } from './locations';
import { Lunar, LunarMonth, LunarYear } from 'lunar-javascript';

type Calendar = 'solar' | 'lunar';
export const FIRST_YEAR = 1920;
export const LAST_YEAR = new Date().getFullYear();

export function leapMonthOf(year: number): number {
  return LunarYear.fromYear(year).getLeapMonth();
}

// The library represents leap months as negative numbers. Keep stored dates
// in YYYY-MM-DD format so existing records remain ordinary months.
export function getMaxDays(year: number, month: number, calendar: Calendar, leap = false): number {
  if (!Number.isInteger(year) || year < FIRST_YEAR || year > LAST_YEAR ||
      !Number.isInteger(month) || month < 1 || month > 12) return 0;
  if (calendar === 'solar') return leap ? 0 : new Date(Date.UTC(year, month, 0)).getUTCDate();
  return LunarMonth.fromYm(year, leap ? -month : month)?.getDayCount() ?? 0;
}

export function isBirthDate(date: string, calendar: Calendar, leap = false): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const [y, m, d] = date.split('-').map(Number);
  return d > 0 && d <= getMaxDays(y, m, calendar, leap);
}

export function parseQuickBirth(text: string, calendar: Calendar) {
  const normalized = text.normalize('NFKC').trim().replace(/日(?=\d)/, '日 ');
  const isLeapMonth = /^\d{4}[-/.年][閏闰]/.test(normalized);
  const raw = isLeapMonth ? normalized.replace(/[閏闰]/, '') : normalized;
  const match = /^(\d{4})(\d{2})(\d{2})(?:(\d{2})(\d{2})?)?$/.exec(raw)
    ?? /^(\d{4})[-/.年](\d{1,2})[-/.月](\d{1,2})日?(?:[\sT]+(\d{1,2})(?:[:：时時](\d{1,2})分?)?)?$/.exec(raw);
  if (!match) return null;
  const [, y, m, d, h, min] = match;
  const date = [y, m.padStart(2, '0'), d.padStart(2, '0')].join('-');
  const hour = Number(h ?? 12);
  const minute = Number(min ?? 0);
  if (!isBirthDate(date, calendar, isLeapMonth) || hour > 23 || minute > 59) return null;
  return { date, hour, minute, unknownTime: h === undefined, isLeapMonth };
}

export function birthDateLabel(input: { date: string; calendar: Calendar; isLeapMonth?: boolean }, lang: string) {
  if (input.calendar !== 'lunar') return input.date;
  const prefix = lang === 'ja-JP' ? '旧暦' : lang === 'zh-TW' ? '農曆' : '农历';
  const leap = input.isLeapMonth ? (lang === 'zh-CN' ? '闰' : '閏') : '';
  return prefix + ' ' + input.date.replace('-', '-' + leap);
}

type BirthClock = {
  date: string; calendar: Calendar; isLeapMonth?: boolean; hour: number; minute: number;
  regionId: string; city: string; unknownTime?: boolean; applyChinaDst?: boolean;
  occurrence?: 'earlier' | 'later';
};

// The same conversion drives the preview, chart engine and member validation.
export function birthSolarTime(input: BirthClock) {
  let [year, month, day] = input.date.split('-').map(Number);
  if (year > LAST_YEAR) throw new RangeError('Birth year cannot be in the future');
  const hour = input.unknownTime ? 12 : input.hour;
  const minute = input.unknownTime ? 0 : input.minute;
  if (input.calendar === 'lunar') {
    const solar = Lunar.fromYmdHms(year, input.isLeapMonth ? -month : month, day, hour, minute, 0).getSolar();
    [year, month, day] = [solar.getYear(), solar.getMonth(), solar.getDay()];
  }
  const location = resolveCityLocally(input.regionId, input.city);
  return calcTrueSolarTime(year, month, day, hour, minute, location, input.applyChinaDst, input.occurrence);
}
