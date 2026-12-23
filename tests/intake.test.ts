import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { BirthInputFields } from '../src/components/BirthInputForm';
import { I18N, type Lang } from '../src/lib/i18n';
import type { BirthInput } from '../src/lib/astroEngine';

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
