import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveLineContact } from '../src/lib/lineOfficial';
import { isSafeQrTargetUrl, isDirectImageUrl } from '../src/lib/qrGenerator';

test('LINE default and legacy settings all lead to the verified friend URL', () => {
  const official = { lineHandle: '@712dpojf', lineQrUrl: 'https://line.me/R/ti/p/%40712dpojf' };
  for (const settings of [undefined, {}, {lineHandle:'@tokineko', lineQrUrl:'https://line.me/ti/p/ufJW9wygCq'},
    {lineHandle:'@tokineko_ai', lineQrUrl:'/assets/qr-line-song.png'}, {lineHandle:official.lineHandle}, official]) {
    assert.deepEqual(resolveLineContact(settings), official);
  }
  assert.ok(isSafeQrTargetUrl(official.lineQrUrl));
  assert.ok(!isDirectImageUrl(official.lineQrUrl));
});

test('custom CMS links, images and IDs do not inherit an unrelated default', () => {
  const link = 'https://lin.ee/example';
  assert.deepEqual(resolveLineContact({ lineQrUrl:link }), { lineHandle:'', lineQrUrl:link });
  const image = { lineHandle:'@other', lineQrUrl:'/uploads/custom.png' };
  assert.deepEqual(resolveLineContact(image), image);
  assert.equal(resolveLineContact({ lineHandle:' @other ' }).lineQrUrl, 'https://line.me/R/ti/p/%40other');
  assert.equal(resolveLineContact({ lineHandle:'not an ID' }).lineQrUrl, '');
});
