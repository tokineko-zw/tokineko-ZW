import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildToolPageSeo } from '../server/seoPages';
import { searchWikiTopics } from '../src/lib/seoWikiTopics';

test('explore and palm remain separately addressable in every locale', () => {
  for (const [lang, prefix] of [
    ['zh-CN', ''],
    ['zh-TW', '/zh-TW'],
    ['ja-JP', '/ja'],
  ] as const) {
    for (const path of ['/explore', '/palm']) {
      const page = buildToolPageSeo(path, lang, 'https://www.shimaolab.com');
      assert.equal(page?.canonicalUrl, 'https://www.shimaolab.com' + prefix + path);
      assert.ok(page?.title.includes('手相'));
    }
    assert.ok(searchWikiTopics('天乙贵人', 'all', lang).some((t) => t.slug === 'tianyi-guiren'));
  }
});
