import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { WIKI_TOPICS } from '../src/lib/seoWikiTopics';
import { buildHomeJsonLd, buildToolPageSeo } from '../server/seoPages';

const base = 'https://example.com';
const prefixes = { 'zh-CN': '', 'zh-TW': '/zh-TW', 'ja-JP': '/ja' } as const;
const guides = [
  'wuxing-xiyong', 'dayun-liunian', 'mangpai-zuogong', 'ziwei-sihua',
  'ziwei-sanfang-sizheng', 'liuyao-najia', 'xiaoliuren', 'dingwei-2027',
];

for (const lang of Object.keys(prefixes) as (keyof typeof prefixes)[]) {
  const wiki = prefixes[lang] + '/wiki';
  test(lang + ' method guides have complete copy and working references', () => {
    const topics = new Map(WIKI_TOPICS.map(t => [t.slug, t]));
    assert.equal(topics.size, WIKI_TOPICS.length);
    for (const slug of guides) {
      const topic = topics.get(slug);
      assert.ok(topic, slug);
      assert.equal(topic.matchType, 'always_guide');
      for (const related of topic.relatedSlugs) assert.ok(topics.has(related), related);
      const c = topic.copy[lang];
      for (const field of [c.name, c.seoTitle, c.seoDescription, c.plainSummary, c.career, c.love, c.wealth,
        ...c.strengths, ...c.cautions, ...c.keywords, ...c.faqs.flatMap(f => [f.q, f.a])]) assert.ok(field.trim(), slug);
      assert.match(c.classicSource, /^《[^》]+》$/);
      assert.ok(c.keywords.length >= 5 && c.keywords.length <= 7);
      assert.equal(c.strengths.length, 2);
      assert.equal(c.cautions.length, 2);
      assert.ok(c.faqs.length >= 2);
      assert.doesNotMatch(JSON.stringify(c), /逢凶化吉|百煞退避|翻倍|大师1对1|iztro|OpenFate|lunar-javascript|Horosa|ZhiMing|Zhenyi/i);
    }
  });

  test(lang + ' tools render two sections, FAQ schema and a localized wiki link', () => {
    for (const path of ['/liuyao', '/floor-plan', '/explore']) {
      const page = buildToolPageSeo(path, lang, base);
      assert.ok(page?.rootHtml && page.jsonLd);
      assert.ok((page.rootHtml.match(/<section><h2>[^<]+<\/h2><p>[^<]+/g) ?? []).length >= 2);
      assert.ok(page.rootHtml.includes(wiki + '"'));
      const graph = page.jsonLd['@graph'];
      assert.ok(Array.isArray(graph) && graph.some(n => n['@type'] === 'FAQPage' && n.mainEntity.length >= 2));
      if (lang === 'zh-CN' && path === '/floor-plan') assert.doesNotMatch(JSON.stringify(page), /九宮/);
    }
  });

  test(lang + ' homepage search targets the localized wiki', () => {
    const graph = buildHomeJsonLd(lang, base, 'Home', 'Description')['@graph'];
    assert.ok(Array.isArray(graph));
    assert.deepEqual(graph.find(n => n['@type'] === 'WebSite')?.potentialAction, {
      '@type': 'SearchAction',
      target: base + wiki + '?q={search_term_string}',
      'query-input': 'required name=search_term_string',
    });
  });
}

test('Baidu sitemap only emits simplified Chinese paths and places policies last', () => {
  const source = readFileSync('server.ts', 'utf8');
  const body = source.split("app.get('/sitemap-baidu.xml'")[1].split('.send(')[0];
  assert.match(body, /a.lang === 'zh-CN'/);
  assert.doesNotMatch(body, /zh-TW|\/ja|localizedEntries|localizedPath/);
  assert.match(body, /corePaths\.map[\s\S]+WIKI_TOPICS\.map[\s\S]+publishedCn\.map[\s\S]+policyPaths\.map/);
});
