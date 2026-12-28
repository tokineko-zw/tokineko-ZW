import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { SampleReportModal } from '../src/components/SampleReportModal';
import { chartSession, loadEngine } from '../src/lib/chartSession';
import { I18N } from '../src/lib/i18n';
import type { BirthInput } from '../src/lib/astroEngine';

test('a submission and its saved summary reuse the calculation until birth data or relation changes', async () => {
  const promise = loadEngine();
  assert.equal(loadEngine(), promise);
  const engine = await promise;
  const charts = chartSession('zh-TW');
  const a: BirthInput = { date: '1998-10-08', name: '', hour: 12, minute: 30,
    calendar: 'solar', city: '台北市', regionId: 'tw', gender: 'female' };
  const b: BirthInput = { ...a, date: '1997-09-01', gender: 'male' };
  const single = charts.single(engine, a);
  assert.equal(charts.single(engine, a), single);
  assert.notEqual(charts.single(engine, { ...a, hour: 13 }), single);
  const pair = charts.compatibility(engine, a, b, 'romantic');
  assert.equal(charts.compatibility(engine, a, b, 'romantic'), pair);
  assert.notEqual(charts.compatibility(engine, a, b, 'friendship'), pair);
});

test('a sample renders only its selected report with chapter targets isolated from the personal report', () => {
  for (const lang of ['zh-TW', 'zh-CN', 'ja-JP'] as const) {
    for (const initialTab of ['master', 'compat'] as const) {
      const html = renderToStaticMarkup(createElement(SampleReportModal, {
        open: true, initialTab, lang, t: I18N[lang], settings: null,
        onClose() {}, onStartOwnChart() {}, onOpenConcierge() {},
      }));
      const chapters = [...html.matchAll(/id="([^"]+-ch-\d+)"/g)].map(m => m[1]);
      assert.deepEqual(chapters, Array.from({length: initialTab === 'master' ? 9 : 7},
        (_, i) => 'sample-' + initialTab + '-ch-' + i));
      const toggles = [...html.split('<article')[0].matchAll(/aria-pressed="(true|false)"/g)].map(m => m[1]);
      assert.deepEqual(toggles, initialTab === 'master' ? ['true', 'false'] : ['false', 'true']);
    }
  }
});

test('deferred periods stay stable and complete across charts, languages and JSON export', async () => {
  const engine = await loadEngine();
  const input: BirthInput = { name: '', date: '1995-08-16', hour: 14, minute: 30,
    calendar: 'solar', city: '上海市', regionId: 'cn', gender: 'female' };
  const chart = engine.computeDualChart(input, 'zh-TW');
  const expected = JSON.stringify(engine.computeDualChart(input, 'zh-TW'));
  engine.computeDualChart({...input, hour: 23, ziweiSchool: 'zhongzhou'}, 'ja-JP');
  const last = chart.bazi.daYun[7];
  assert.equal(last.liuNian, last.liuNian);
  assert.equal(last.liuNian[9].liuYue, last.liuNian[9].liuYue);
  assert.equal(last.liuNian[9].liuYue.length, 12);
  assert.equal(chart.forecasts, chart.forecasts);
  assert.equal(chart.forecasts.length, 3);
  assert.equal(JSON.stringify(chart), expected);
});
