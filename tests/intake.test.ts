import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { BirthInputFields } from '../src/components/BirthInputForm';
import { I18N, type Lang } from '../src/lib/i18n';
import { birthSolarTime, parseQuickBirth } from '../src/lib/birthDate';
import type { BirthInput } from '../src/lib/astroEngine';

test('birth entry accepts the current year and rejects future years', () => {
  const year = new Date().getFullYear();
  const date = (year + 1) + '-01-01';
  for (const calendar of ['solar', 'lunar'] as const) {
    assert.ok(parseQuickBirth(year + '-01-01', calendar));
    assert.equal(parseQuickBirth(date, calendar), null);
    assert.throws(() => birthSolarTime({
      date, calendar, hour: 12, minute: 0, regionId: 'cn', city: '上海市',
    }), RangeError);
  }
});

function render(lang: Lang, partial: Partial<BirthInput> = {}) {
  const value: BirthInput = {
    name: '', gender: 'female', regionId: 'cn', city: '上海市', date: '',
    calendar: 'solar', hour: -1, minute: -1, ...partial,
  };
  return renderToStaticMarkup(createElement(BirthInputFields, {
    idPrefix: 'birth', value, lang, t: I18N[lang], onChange: () => {},
  }));
}

test('an empty form requires each field and never displays a sample birth date', () => {
  for (const lang of ['zh-CN','zh-TW','ja-JP'] as const) {
    const html = render(lang);
    for (const part of ['year','month','day','hour','minute']) {
      const field = html.match(new RegExp('<select id="birth-' + part + '"[^>]*>[\\s\\S]*?</select>'))?.[0] ?? '';
      assert.match(field, /required=""/);
      assert.match(field, /<option disabled="" value="" selected="">/);
    }
    assert.doesNotMatch(html, /1995年08月16日|NaN|undefined/);
  }
});

test('partial dates keep selected parts, including leap months, without choosing a day', () => {
  const html = render('zh-TW', { date: '2025-06-', calendar: 'lunar', isLeapMonth: true });
  assert.match(html, /value="-6" selected="">閏/);
  assert.match(html, /id="birth-day"[^>]*><option disabled="" value="" selected="">日/);
  const unknown = render('zh-CN', { date: '2025-07-25', unknownTime: true, hour: 12, minute: 0 });
  assert.match(unknown, /id="birth-hour"[^>]*disabled/);
  assert.match(unknown, /时辰未知（三柱）/);
});

test('birthplace selects the restored province and limits cities to that province', () => {
  const location = { regionId: 'cn', city: '汕头市' } as const;
  const html = render('zh-CN', location);
  const province = html.match(/<select id="birth-subregion"[^>]*>.*?<\/select>/s)?.[0] ?? '';
  assert.match(province, /value="广东省" selected="">广东省<\/option>/);
  const city = html.match(/<select id="birth-city"[^>]*>.*?<\/select>/s)?.[0] ?? '';
  assert.match(city, /required=""/);
  assert.match(city, /value="汕头市" selected="">汕头市/);
  assert.match(city, /广州市/);
  assert.doesNotMatch(city, /北京市|杭州市|<optgroup/);

  const tw = render('zh-TW', location);
  assert.match(tw, /省份／直轄市/);
  assert.match(tw, /selected="">廣東省<\/option>/);
  assert.match(tw, />陝西省<\/option>/);
  assert.match(tw, />遼寧省<\/option>/);
});
