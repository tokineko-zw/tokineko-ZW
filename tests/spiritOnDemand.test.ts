import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { computeDualChart } from '../src/lib/astroEngine';
import { RarePatternMasterCard } from '../src/components/RarePatternMasterCard';

test('ordinary and rare charts keep the persona behind a localized button, independent of payment', () => {
  for (const date of ['1995-08-10', '1995-08-16']) {
    for (const lang of ['zh-CN', 'zh-TW', 'ja-JP'] as const) {
      const chart = computeDualChart({
        date, name: '', gender: 'female', calendar: 'solar', hour: 14, minute: 30, regionId: 'cn', city: '上海市',
      }, lang);
      for (const unlocked of [true, false]) {
        const html = renderToStaticMarkup(createElement(RarePatternMasterCard, {
          chart, lang, unlocked, children: 'persona-content',
        }));
        assert.match(html, /aria-expanded="false"/);
        assert.ok(html.includes({'zh-CN':'解锁星灵','zh-TW':'解鎖星靈','ja-JP':'星霊を開く'}[lang]));
        assert.doesNotMatch(html, /persona-content|<dialog|aria-haspopup="dialog"/);
        assert.match(html, /<details/);
      }
    }
  }
});
