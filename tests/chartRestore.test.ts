import test from 'node:test';
import assert from 'node:assert/strict';
import { saveLocalSelfInput, loadLocalSelfInput, clearLocalSelfInput } from '../src/lib/memberClient';
import { localizeBioLink } from '../src/lib/bioCopy';
import { buildToolPageSeo } from '../server/seoPages';
import { renderPolicy } from '../server/policies';

test('remembered chart keys only resolve the matching current, opt-in local record', () => {
  const storage = new Map<string, string>();
  const localStorage = {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
    removeItem: (key: string) => storage.delete(key),
  };
  const before = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', { configurable: true, value: { localStorage } });
  try {
    const input = { date: '1992-06-08', hour: 11, minute: 20, city: '上海市', regionId: 'cn',
      gender: 'female', calendar: 'solar', name: 'Test', isLeapMonth: false } as const;
    const id = 'a'.repeat(32);
    saveLocalSelfInput(input);
    assert.equal(loadLocalSelfInput()?.city, input.city);
    assert.equal(loadLocalSelfInput(id), null);
    saveLocalSelfInput(input, id);
    assert.equal(loadLocalSelfInput(id)?.date, input.date);
    assert.equal(loadLocalSelfInput(''), null);
    saveLocalSelfInput(input, 'b'.repeat(32));
    assert.equal(loadLocalSelfInput(id), null);
    clearLocalSelfInput();
    assert.equal(loadLocalSelfInput('b'.repeat(32)), null);
  } finally {
    if (before) Object.defineProperty(globalThis, 'window', before);
    else Reflect.deleteProperty(globalThis, 'window');
  }
});

test('compatibility snippets, legacy bio links and custom titles stay consistent', () => {
  const seo = buildToolPageSeo('/compatibility', 'zh-TW', 'https://example.com')!;
  assert.match(seo.description, /六種關係.*速覽免費.*付費/);
  assert.doesNotMatch(seo.rootHtml!, /四種關係|不儲存生辰/);
  const item = {id:'bio-compat', title:'免費測雙人合盤 · 觀二人相處溫度', subtitle:'', target:'compatibility', enabled:true, featured:true} as const;
  assert.match(localizeBioLink(item, 'zh-TW').subtitle, /朋友 · 家人/);
  assert.equal(localizeBioLink({...item, title:'Custom'}, 'zh-TW').title, 'Custom');
});

test('legal pages omit hardcoded handles and escape CMS contact text', () => {
  for (const route of ['/terms','/privacy','/refund'] as const) {
    const html = renderPolicy(route, 'zh-CN', {wechatHandle:'example<test>'});
    assert.doesNotMatch(html, /tokineko_bazi|example<test>/);
    if (!html.includes('mailto:')) assert.match(html, /example&lt;test&gt;/);
  }
});

test('palm schema requires enabled checkout and a single unambiguous CMS price', () => {
  function service(price: string, url: string) {
    const seo = buildToolPageSeo('/palm','zh-CN','https://example.com',{
      pricePalmCn:price, palmCheckoutUrl:url, supportEmail:'help@example.com',
    });
    return JSON.stringify(seo?.jsonLd);
  }
  assert.match(service('¥ 28.50','https://example.com/pay'), /"price":"28.50","priceCurrency":"CNY"/);
  assert.doesNotMatch(service('¥ 28.50',''), /"offers"/);
  assert.doesNotMatch(service('¥ 19–39','https://example.com/pay'), /"offers"/);
});
