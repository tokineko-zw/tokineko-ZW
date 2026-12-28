import test from 'node:test';
import assert from 'node:assert/strict';
import { digitalCheckout, supportEmail, renderPolicy } from '../server/policies';

test('payment link requires a public inbox, approved URL and dedicated HTTPS checkout', t => {
  const key = 'PUBLIC_SUPPORT_EMAIL';
  const original = process.env[key];
  t.after(() => { if (original === undefined) delete process.env[key]; else process.env[key] = original; });
  const url = 'https://sales.example.org/palm';
  process.env[key] = '';
  assert.equal(digitalCheckout(url,url),'');
  assert.doesNotMatch(renderPolicy('/refund'),/mailto:/);
  for (const bad of ['a@x.dev?bcc=x','"@host.dev','a@resend.dev','foo@example.com','a@x.dev\nb@x.dev']) {
    assert.equal(supportEmail(bad),'');
  }
  process.env[key] = 'mail@shop.invalid-domain.dev';
  assert.equal(digitalCheckout(url,url),url);
  assert.equal(digitalCheckout(url,url+'/other'),'');
  for (const bad of ['http://shop.dev','https://creem.io','https://test.creem.io./pay','https://line.me/buy','https://a:b@shop.dev','javascript:alert(1)']) {
    assert.equal(digitalCheckout(bad,bad),'');
  }
  assert.match(renderPolicy('/privacy'), /Qwen/);
  assert.match(renderPolicy('/refund'), /重複扣款/);
});

test('policy editions keep terms, prices, contact and cross-links in the selected language', () => {
  for (const [lang, prefix, title, pair, master] of [
    ['zh-CN','','服务条款','¥ 89','¥ 199'],
    ['zh-TW','/zh-TW','服務條款','NT$ 390','NT$ 890'],
    ['ja-JP','/ja','利用規約','¥ 1,980','¥ 4,280']
  ] as const) {
    const page = renderPolicy('/terms',lang);
    for (const part of [title,pair,master,'href="'+prefix+'/refund"','href="'+prefix+'/privacy"']) assert.ok(page.includes(part),part);
    assert.doesNotMatch(page,/\{pair\}|\{master\}/);
  }
  const custom = renderPolicy('/terms','zh-CN',{priceCompatCn:'99 <script>',priceMasterCn:'198 元'});
  assert.match(custom,/99 &lt;script&gt;/);
  assert.match(custom,/198 元/);
  assert.doesNotMatch(custom,/<script>|¥ 89/);
});
