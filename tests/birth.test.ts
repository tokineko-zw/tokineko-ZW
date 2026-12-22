import assert from 'node:assert/strict';
import test from 'node:test';
import { computeDualChart, type BirthInput } from '../src/lib/astroEngine';
import { birthDateLabel, getMaxDays, isBirthDate, leapMonthOf, parseQuickBirth } from '../src/lib/birthDate';
import { calcTrueSolarTime, resolveCityLocally } from '../src/lib/locations';
import { sanitizeBirthInput } from '../server/memberService';

const birth: BirthInput = {
  date: '2025-06-01', calendar: 'lunar', hour: 12, minute: 0,
  name: '', gender: 'female', city: '台北', regionId: 'tw',
};

test('quick input rejects impossible dates and incomplete or trailing text', () => {
  for (const raw of ['202302311430', '20250229', '202501011', '20250101123',
    '202501012400', '202501010060', '2000-1-1 14:30abc', '19190101', '20360101']) {
    assert.equal(parseQuickBirth(raw, 'solar'), null, raw);
  }
  assert.equal(parseQuickBirth('2024-2-29 14:30', 'solar')?.minute, 30);
  assert.equal(parseQuickBirth('2024/02/29 14', 'solar')?.minute, 0);
  assert.equal(parseQuickBirth('20240229', 'solar')?.unknownTime, true);
  assert.equal(parseQuickBirth('202402290000', 'solar')?.unknownTime, false);
});

test('2025 lunar June and leap June use separate dates and month lengths', () => {
  assert.equal(leapMonthOf(2025), 6);
  assert.equal(getMaxDays(2025, 6, 'lunar'), 30);
  assert.equal(getMaxDays(2025, 6, 'lunar', true), 29);
  assert.equal(isBirthDate('2025-06-30', 'lunar', true), false);
  assert.equal(isBirthDate('2025-07-01', 'lunar', true), false);
  const leapBirth = { ...birth, isLeapMonth: true };
  assert.match(computeDualChart(birth, 'zh-CN').solarDateText, /^2025-06-25 /);
  assert.match(computeDualChart(leapBirth, 'zh-CN').solarDateText, /^2025-07-25 /);
  assert.match(birthDateLabel(leapBirth, 'zh-TW'), /閏06/);
});

test('member records reject invalid calendar dates and retain the leap flag', () => {
  assert.equal(sanitizeBirthInput({ ...birth, calendar: 'solar', date: '2025-02-29' }), null);
  assert.equal(sanitizeBirthInput({ ...birth, isLeapMonth: true, date: '2025-06-30' }), null);
  assert.equal(sanitizeBirthInput({ ...birth, calendar: 'solar', isLeapMonth: true }), null);
  assert.equal(sanitizeBirthInput({ ...birth, isLeapMonth: true })?.isLeapMonth, true);
  assert.equal(sanitizeBirthInput(birth)?.isLeapMonth, undefined);
});

test('different longitudes can move Dunhuang across the 13:00 boundary', () => {
  const solar = (city: string) => calcTrueSolarTime(2000, 6, 15, 14, 20, resolveCityLocally('cn', city));
  assert.equal(solar('敦煌市').hour, 12);
  assert.equal(solar('天水').hour, 13);
  assert.equal(solar('敦煌').formatted, '2000-06-15 12:38');
  // At 06:20 UTC the VSOP87 reference EoT is -0.46923 min.
  // 4 * 105.7249 - 480 - 0.46923 = -57.57 minutes, rounded once to -58.
  assert.equal(solar('天水').formatted, '2000-06-15 13:22');
  assert.equal(solar('酒泉').lon, 98.4943);
  assert.equal(solar('天水市 / 敦煌').lon, 105.7249);
});

test('historical DST applies once only within mainland China', () => {
  const city = resolveCityLocally('cn', '北京市');
  const dst = calcTrueSolarTime(1990, 7, 1, 14, 0, city);
  const normal = calcTrueSolarTime(1990, 7, 1, 14, 0, city, false);
  assert.equal(dst.hour, normal.hour - 1);
  assert.equal(calcTrueSolarTime(1990, 7, 1, 14, 0, resolveCityLocally('tw', '台北')).dstDeducted, false);
});
