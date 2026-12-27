import test from 'node:test';
import assert from 'node:assert/strict';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {PillarOrbit, constellationTitle, type OrbitPillar} from '../src/components/PillarOrbit';

test('orbit keeps repeated branches in pillar order and omits incomplete charts', () => {
  const pillars: OrbitPillar[] = [{zhi:'辰',zhiElement:'earth'}, {zhi:'午',zhiElement:'fire'},
    {zhi:'辰',zhiElement:'earth'}, {zhi:'子',zhiElement:'water'}];
  const draw = (legendary: boolean) => renderToStaticMarkup(createElement(PillarOrbit, {pillars, legendary, lang:'zh-CN'}));
  assert.match(draw(false), /年·辰.*月·午.*日·辰.*时·子/);
  assert.doesNotMatch(draw(false), /stroke-dasharray/);
  assert.match(draw(true), /stroke-dasharray/);
  pillars.pop();
  assert.equal(draw(false), '');
});
test('constellation labels only apply to multiple rare matches', () => {
  assert.equal(constellationTitle(1, 'zh-CN'), '');
  assert.equal(constellationTitle(2, 'zh-TW'), '雙星同輝');
  assert.equal(constellationTitle(3, 'zh-CN'), '群星同辉');
  assert.equal(constellationTitle(2, 'ja-JP'), '双星の輝き');
});
