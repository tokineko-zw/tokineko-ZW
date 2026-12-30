import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CLASSICAL_SOURCES, buildReadingTrace, findCitationsByDomain, lookupClassicalCitation } from '../src/lib/classicalSources';
import { lookupBaziTerm } from '../src/lib/baziGlossary';
import { lookupZiweiTerm } from '../src/lib/ziweiGlossary';

for (const lang of ['zh-CN', 'zh-TW', 'ja-JP'] as const) {
  test(lang + ' localized citations and domain boundaries', () => {
    assert.ok(CLASSICAL_SOURCES.length >= 30);
    assert.equal(new Set(CLASSICAL_SOURCES.map(r => r.key)).size, CLASSICAL_SOURCES.length);
    assert.doesNotMatch(JSON.stringify(CLASSICAL_SOURCES), /双引擎|雙引擎|iztro|OpenFate|lunar-javascript/i);
    assert.equal(lookupClassicalCitation('正官', lang)?.key, 'officer');
    assert.deepEqual(buildReadingTrace([{ domain: 'bazi', term: '七殺' },
      { domain: 'ziwei', term: '七殺' }], lang).map(r => r.key), ['officer', 'pioneers']);
    for (const domain of ['bazi','ziwei','liuyao','general'] as const) {
      const rows = findCitationsByDomain(domain, lang);
      assert.ok(rows.length);
      for (const row of rows) {
        assert.equal(row.domain, domain);
        assert.ok(row.tags.length && [row.title, row.chapter, row.summary, ...row.tags].every(v => v.trim()));
        assert.deepEqual(lookupClassicalCitation(row.key, lang), row);
      }
    }
    assert.equal(lookupClassicalCitation(' 官祿宮 ', lang)?.key, 'work');
    assert.equal(lookupClassicalCitation('不存在的篇目', lang), null);
    assert.deepEqual(buildReadingTrace([
      { domain: 'bazi', term: '日主', factLabel: '日主 甲' },
      { domain: 'bazi', term: '日干' },
      { domain: 'liuyao', term: '用神' },
      { domain: 'bazi', term: '用神' },
    ], lang).map(i => [i.key, i.factLabel]), [['stem','日主 甲'], ['target',undefined], ['month',undefined]]);
  });

  test(lang + ' glossary fallback preserves source and quote', () => {
    assert.deepEqual(buildReadingTrace([
      { domain: 'bazi', term: '未知詞條' }, { domain: 'ziwei', term: '未知詞條' },
    ], lang), []);
    for (const [domain, term, lookup] of [['bazi','正財',lookupBaziTerm], ['ziwei','紫微',lookupZiweiTerm]] as const) {
      const expected = lookup(term, lang);
      const trace = buildReadingTrace([{ domain, term }, { domain, term }], lang);
      assert.equal(trace.length, 1);
      assert.equal(trace[0].title, expected.classicalSource);
      assert.equal(trace[0].quote, expected.classicalQuote);
    }
  });
}
