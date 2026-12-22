import assert from 'node:assert/strict';
import test from 'node:test';
import { computeCompatibility, computeDualChart, type BirthInput } from '../src/lib/astroEngine';
import { birthSolarTime, parseQuickBirth } from '../src/lib/birthDate';
import { equationOfTime, formatUtcOffset, possibleOffsets } from '../src/lib/civilTime';
import { REGIONS, placeLabel, resolveCityLocally } from '../src/lib/locations';
import { sanitizeBirthInput } from '../server/memberService';

const base: BirthInput = {
  date: '2024-07-15', calendar: 'solar', name: '', gender: 'male', hour: 14, minute: 0,
  city: 'New York', regionId: 'use',
};

test('all city presets and aliases resolve to their own center and a supported IANA zone', () => {
  for (const region of REGIONS) {
    for (const city of region.cities) {
      for (const alias of [city.name, ...city.aliases]) {
        const loc = resolveCityLocally(region.id, alias);
        assert.equal(loc.cityLabel, city.name, alias);
        assert.equal(loc.match, 'city');
        assert.equal(loc.lon, city.lon);
      }
      const zone = city.zone ?? region.zone;
      assert.ok(zone);
      assert.equal(possibleOffsets(zone, Date.UTC(2024, 6, 15, 12)).length, 1, zone);
      if (city.legacyName) assert.equal(resolveCityLocally(region.id, city.legacyName).match, 'legacy');
    }
  }
  assert.equal(placeLabel('纽约 (New York)', 'zh-TW'), '紐約 (New York)');
  assert.equal(placeLabel('纽约 (New York)', 'zh-CN'), '纽约 (New York)');
  assert.equal(resolveCityLocally('jp', '大阪市').cityLabel, '大阪府（大阪市）');
  assert.equal(resolveCityLocally('cn', '吉林').cityLabel, '吉林市');
  assert.equal(resolveCityLocally('usw', 'unlisted place').match, 'fallback');
  assert.notEqual(resolveCityLocally('jp', '旭川').lon, resolveCityLocally('jp', '函館').lon);
  assert.notEqual(resolveCityLocally('euau', 'Madrid').lon, resolveCityLocally('euau', 'Barcelona').lon);
});

test('equation of time stays within five seconds of independent VSOP87 reference samples', () => {
  // astronomia 4.3.1 eqtime.e with vsop87Bearth, noon UTC (minutes).
  const cases = [
    ['1920-02-15', -14.34030], ['1990-10-15', 14.16262], ['2024-02-29', -12.39137],
    ['2025-07-25', -6.56033], ['2035-12-15', 5.01153],
  ] as const;
  for (const [date, expected] of cases) {
    const actual = equationOfTime(Date.parse(date + 'T12:00:00Z'));
    assert.ok(Math.abs(actual - expected) * 60 < 5, date);
  }
});

test('local offsets reflect both hemispheres, historical rules and fractional time zones', () => {
  for (const [regionId, city, january, july] of [
    ['use', 'New York', -300, -240], ['usw', 'Phoenix', -420, -420],
    ['usw', 'Vancouver', -480, -420], ['euau', 'London', 0, 60],
    ['euau', 'Sydney', 660, 600], ['euau', 'Adelaide', 630, 570],
    ['euau', 'Brisbane', 600, 600], ['jp', '東京都', 540, 540],
  ] as const) {
    const input = { ...base, regionId, city };
    assert.equal(birthSolarTime({ ...input, date: '2024-01-15' }).utcOffsetMinutes, january, city);
    assert.equal(birthSolarTime(input).utcOffsetMinutes, july, city);
  }
  assert.equal(formatUtcOffset(570), 'UTC+09:30');
  assert.equal(birthSolarTime({ ...base, date: '1980-01-15', regionId: 'sea', city: '新加坡' }).utcOffsetMinutes, 450);
});

test('skipped and repeated New York times require correction before saving', () => {
  const gap = { ...base, date: '2024-03-10', hour: 2, minute: 30 };
  assert.equal(birthSolarTime(gap).status, 'gap');
  assert.equal(sanitizeBirthInput(gap), null);
  assert.equal(birthSolarTime({ ...gap, unknownTime: true }).status, 'valid');
  const repeated = { ...base, date: '2024-11-03', hour: 1, minute: 30 };
  assert.equal(birthSolarTime(repeated).status, 'ambiguous');
  assert.equal(sanitizeBirthInput(repeated), null);
  const first = birthSolarTime({ ...repeated, occurrence: 'earlier' });
  const second = birthSolarTime({ ...repeated, occurrence: 'later' });
  assert.equal(first.utcOffsetMinutes, -240);
  assert.equal(second.utcOffsetMinutes, -300);
  assert.equal(second.offsetMinutes - first.offsetMinutes, 60);
  assert.equal(sanitizeBirthInput({ ...repeated, occurrence: 'later' })?.occurrence, 'later');
});

test('lunar and solar entries use identical Chinese DST rules, including the manual override', () => {
  const china = { ...base, date: '1990-07-01', city: '上海市', regionId: 'cn' };
  const dst = birthSolarTime(china);
  const off = birthSolarTime({ ...china, applyChinaDst: false });
  assert.equal(dst.utcOffsetMinutes, 540);
  assert.equal(dst.offsetMinutes - off.offsetMinutes, -60);
  assert.equal(birthSolarTime({ ...china, calendar: 'lunar', date: '1990-05-09', isLeapMonth: true }).formatted, dst.formatted);
});

test('a leap date pasted with full-width numerals gives the same preview and chart', () => {
  const parsed = parseQuickBirth('２０２５年閏６月１日１４時３０分', 'lunar');
  assert.ok(parsed?.isLeapMonth);
  assert.equal(parseQuickBirth('2025年闰6月30日', 'lunar'), null);
  assert.equal(parseQuickBirth('2025年闰6月1日', 'solar'), null);
  const input = { ...base, ...parsed, calendar: 'lunar' as const };
  assert.match(birthSolarTime(input).formatted, /^2025-07-25 /);
  assert.deepEqual(computeDualChart(input, 'zh-TW').trueSolar, birthSolarTime(input));
});

test('solar correction can cross New Year in either direction', () => {
  const west = birthSolarTime({ ...base, date: '2024-01-01', regionId: 'cn', city: '敦煌', hour: 0, minute: 5 });
  const east = birthSolarTime({ ...base, date: '2024-12-31', regionId: 'jp', city: '旭川', hour: 23, minute: 55 });
  assert.match(west.formatted, /^2023-12-31 /);
  assert.match(east.formatted, /^2025-01-01 /);
});

test('no score or paid chapters for missing time, unresolved folds or ambiguous legacy cities', () => {
  for (const input of [
    { ...base, unknownTime: true },
    { ...base, date: '2024-11-03', hour: 1 },
    { ...base, city: '天水市 / 敦煌', regionId: 'cn' },
  ]) {
    const pair = computeCompatibility(input, base, 'friendship', 'zh-TW');
    assert.equal(pair.score, null);
    assert.ok(!('fullChapters' in pair));
  }
  const complete = computeCompatibility(base, base, 'friendship', 'zh-TW');
  assert.equal(typeof complete.score, 'number');
});
