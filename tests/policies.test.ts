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
  const settings = {supportEmail: 'help@shop.dev'};
  assert.ok(renderPolicy('/refund','zh-CN',settings).includes('mailto:help@shop.dev'));
  assert.equal(digitalCheckout(url,url,settings.supportEmail),url);
  for (const suffix of ['invalid','localhost','test','example']) assert.equal(supportEmail('help@shop.' + suffix),'');
  for (const bad of ['a@x.dev?bcc=x','"@host.dev','a@resend.dev','foo@example.com','a@x.dev\nb@x.dev']) {
    assert.equal(supportEmail(bad),'');
  }
  process.env[key] = 'mail@shop.invalid-domain.dev';
  for (const link of [url, 'https://creem.io/checkout/palm', 'https://checkout.creem.io/prod_123']) {
    assert.equal(digitalCheckout(link,link),link);
    assert.equal(digitalCheckout(link,link+'x'),'');
  }
  assert.equal(digitalCheckout(url,url+'/other'),'');
  for (const bad of ['http://shop.dev','https://weixin.qq.com/x','https://t.me/bot','https://lin.ee/x','https://wa.me/x','https://sub.wechat.com./x','https://line.me/buy','https://a:b@shop.dev','javascript:alert(1)']) {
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

test('terms and AI disclosures cover each locale and the English edition', () => {
  for (const [lang, liuyao, floor, updated] of [
    ['zh-CN', '六爻起卦与追问', '户型风水', '最后更新'],
    ['zh-TW', '六爻起卦與追問', '戶型風水', '最後更新'],
    ['ja-JP', '六爻の立卦と追加質問', '間取り風水', '最終更新'],
  ] as const) {
    const terms = renderPolicy('/terms', lang);
    const privacy = renderPolicy('/privacy', lang);
    for (const part of [liuyao, floor, 'Liu Yao', 'floor plan feng shui']) assert.ok(terms.includes(part), part);
    for (const part of ['Qwen', 'Google Gemini', floor]) assert.ok(privacy.includes(part), part);
    for (const page of [terms, privacy, renderPolicy('/refund', lang)]) {
      assert.ok(page.includes(updated + '：2027-01-01'));
      assert.ok(page.includes('Effective / Last updated: 2027-01-01'));
    }
  }
});
