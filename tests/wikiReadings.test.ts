import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { WikiHubView } from '../src/components/WikiHubView';
import { computeDualChart, type BirthInput } from '../src/lib/astroEngine';
import { WIKI_TOPICS, checkTopicMatchInChart, searchWikiTopics } from '../src/lib/seoWikiTopics';

const languages = ['zh-TW', 'zh-CN', 'ja-JP'] as const;
const birth: BirthInput = { calendar: 'solar', name: 'A', date: '1995-08-16', gender: 'female',
  hour: 14, minute: 32, regionId: 'tw', city: '台北市' };

test('wiki contains complete ten gods and major stars with valid links', () => {
  const slugs = new Set(WIKI_TOPICS.map(t => t.slug));
  assert.equal(slugs.size, WIKI_TOPICS.length);
  assert.equal(WIKI_TOPICS.filter(t => t.category === 'tengod').length, 10);
  assert.equal(WIKI_TOPICS.filter(t => t.category === 'ziwei' && t.matchType === 'ziwei_star').length, 14);
  for (const topic of WIKI_TOPICS) {
    for (const slug of topic.relatedSlugs) assert.ok(slugs.has(slug), slug);
    for (const lang of languages) {
      const copy = topic.copy[lang];
      assert.ok(copy.name && copy.plainSummary && copy.faqs.length, topic.slug);
    }
  }
});

test('wiki ranks names across scripts and keeps the two systems distinct', () => {
  for (const term of ['七 殺', '七杀']) {
    assert.deepEqual(searchWikiTopics(term, 'all', 'zh-TW').slice(0, 2).map(t => t.slug), ['qisha', 'qisha-star']);
    assert.equal(searchWikiTopics(term, 'ziwei', 'zh-CN')[0].slug, 'qisha-star');
  }
  assert.equal(searchWikiTopics('枭神', 'all', 'zh-TW')[0].slug, 'pianyin');
  assert.equal(searchWikiTopics('劫財', 'all', 'zh-CN')[0].slug, 'jiecai');
  assert.equal(searchWikiTopics('印綬', 'all', 'ja-JP')[0].slug, 'zhengyin');
});

test('each major star maps to one palace in each locale', () => {
  for (const lang of languages) {
    const chart = computeDualChart(birth, lang);
    for (const topic of WIKI_TOPICS.filter(t => t.category === 'ziwei' && t.matchType === 'ziwei_star')) {
      assert.equal(checkTopicMatchInChart(topic, chart, lang).locations.length, 1, topic.slug);
    }
  }
});

test('hub and detail render with guarded chart interpretation', () => {
  const render = (initialSlug: string | null, unknownTime = false) => renderToStaticMarkup(
    createElement(WikiHubView, { lang: 'zh-TW', initialSlug, primaryInput: { ...birth, unknownTime },
      onSlugChange() {}, onStartChartTool() {}, onOpenArticles() {} }));
  assert.match(render(null), /七殺星/);
  assert.match(render('qisha-star'), /只有落在命宮/);
  assert.match(render('qisha'), /不代表格局成立/);
  assert.match(render('qisha', true), /暫時無法比對/);
});
