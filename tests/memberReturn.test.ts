import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { BirthInput } from '../src/lib/astroEngine';
import type { SavedProfileItem, SavedChartItem } from '../src/lib/memberClient';
import { currentSolarMonth, memberReturnSource, pastWeek, readVisit, visitKey } from '../src/lib/memberReturn';
import { monthBoundaries } from '../src/lib/reportTimeline';
import { PersonalDailyCard } from '../src/components/PersonalDailyCard';

const input: BirthInput = { name: 'A', date: '1995-08-16', calendar: 'solar', gender: 'female',
  city: '台北市', regionId: 'tw', hour: 14, minute: 32 };
const date = '2026-12-01T10:00:00Z';
const now = Date.parse(date);
const profile: SavedProfileItem = { id: 'self', label: 'Self', isSelf: true, relationTag: 'self',
  note: '', input, createdAt: date, updatedAt: date };
const single: SavedChartItem = { id: '1', title: 'Single', subtitle: '', kind: 'single',
  inputA: input, createdAt: date, expiresAt: '2026-12-08T10:00:00Z' };
const pair: SavedChartItem = { ...single, id: '2', kind: 'compat', inputA: {...input, name: 'B'}, inputB: input };

test('resume keeps pair history separate from the daily profile and discards expired results', () => {
  const other: SavedProfileItem = { ...profile, id: 'other', label: 'Other', isSelf: false, input: pair.inputA };
  const user = { savedProfiles: [other, profile], recentCharts: [pair, single] };
  assert.equal(memberReturnSource(user, 'other', now).input, other.input);
  assert.equal(memberReturnSource(user, 'deleted', now).profile, profile);
  const noProfile = { ...user, savedProfiles: [] };
  const view = memberReturnSource(noProfile, null, now);
  assert.equal(view.recent[0], pair);
  assert.equal(view.input, input);
  assert.equal(memberReturnSource({...noProfile, recentCharts: [pair]}, null, now).input, null);
  assert.deepEqual(memberReturnSource(noProfile, null, Date.parse(pair.expiresAt)).recent, []);
});

test('seven local dates cross leap days and year boundaries without mixing accounts or profiles', () => {
  assert.equal(pastWeek('2024-03-01')[5], '2024-02-29');
  assert.equal(pastWeek('2027-01-01')[0], '2026-12-26');
  const raw = JSON.stringify({days: ['2026-12-25','2026-12-26','2026-12-26','2027-01-02'], reminders: true});
  assert.deepEqual(readVisit(raw, '2027-01-01').days, ['2026-12-26']);
  assert.equal(readVisit('{', date.slice(0,10)).reminders, false);
  assert.equal(readVisit(null, '2027-01-01').reminders, false);
  assert.notEqual(visitKey('A','1'), visitKey('B','1'));
  assert.notEqual(visitKey('A','1'), visitKey('A','2'));
});

test('stationary and cross-year reminders change at the same instant as the report calendar', () => {
  for (const lang of ['zh-CN','zh-TW','ja-JP'] as const) {
    const boundaries = monthBoundaries(2026, lang);
    for (const {label, time} of boundaries) {
      const instant = Date.parse(time.replace(' ', 'T') + '+08:00');
      const prior = currentSolarMonth(instant-1, lang);
      const next = currentSolarMonth(instant, lang);
      assert.equal(prior.nextAt, instant);
      assert.equal(next.term, label);
      assert.equal(next.start, time);
      assert.ok(next.nextAt > instant);
    }
  }
});

test('daily and member entry points show profile actions only for saved profiles and localize the prompt', () => {
  for (const lang of ['zh-CN','zh-TW','ja-JP'] as const) {
    const render = (storageKey?: string) => renderToStaticMarkup(createElement(PersonalDailyCard, {
      lang, primaryInput: input, storageKey, onOpenFullChart() {},
    }));
    assert.doesNotMatch(render(), /type="checkbox"/);
    const markup = render(visitKey('A','demo'));
    assert.match(markup, /type="checkbox"/);
    assert.match(markup, /UTC\+8/);
    assert.match(markup, /近七天|直近7日間/);
    assert.doesNotMatch(markup, /undefined|NaN|Invalid Date/);
  }
});

test('a new chart overrides the default daily profile without hiding history or explicit selections', () => {
  const user = {savedProfiles:[profile], recentCharts:[single,pair]};
  const current = {...input, name:'Current', city:'上海市',regionId:'cn'};
  const view = memberReturnSource(user,null,now,current);
  assert.equal(view.input,current);
  assert.equal(view.profile,null);
  assert.equal(view.label,'Current');
  assert.deepEqual(view.recent,[single,pair]);
  assert.equal(memberReturnSource(user,profile.id,now,current).input,profile.input);
});
