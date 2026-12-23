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
