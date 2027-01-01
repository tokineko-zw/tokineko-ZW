import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { parse, type Rule } from 'postcss';

const component = (name: string) => readFileSync(`src/components/${name}.tsx`, 'utf8');
const css = parse(readFileSync('src/index.css', 'utf8'));
const touch = '(max-width: 767px), (hover: none) and (pointer: coarse)';
const desktop = '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)';

function has(rule: Rule, prop: string, value: string) {
  return rule.nodes.some(node => node.type === 'decl' && node.prop === prop && node.value === value);
}

test('starfield avoids full-screen filtering and smooth scrolling requires a fine pointer', () => {
  let smooth = false;
  css.walkRules(rule => {
    if (rule.selectors.includes('.cosmic-starfield')) {
      rule.walkDecls(/^(?:-webkit-)?filter$/, () => assert.fail('Filtered starfield'));
    }
    if (has(rule, 'scroll-behavior', 'smooth')) {
      assert.equal(rule.selector, 'html');
      assert.ok(rule.parent?.type === 'atrule' && rule.parent.name === 'media');
      assert.equal(rule.parent.params, desktop);
      smooth = true;
    }
  });
  assert.ok(smooth);
  assert.doesNotMatch(component('CelestialBioBackdrop'), /drop-shadow/);
});

test('touch screens skip velvet blur and continuous background animations', () => {
  const rules: Rule[] = [];
  css.walkAtRules('media', media => {
    if (media.params === touch) media.walkRules(rule => { rules.push(rule); });
  });
  for (const card of ['.velvet-card', '.velvet-card-elevated']) {
    for (const prop of ['backdrop-filter', '-webkit-backdrop-filter']) {
      assert.ok(rules.some(rule => rule.selectors.includes(card) && has(rule, prop, 'none')), card + ' ' + prop);
    }
  }
  for (const effect of ['celestial-spin-slow', 'celestial-spin-reverse', 'celestial-spin-inner',
    'cosmic-star-soft', 'cosmic-star-bright', 'cosmic-compass-star', 'cosmic-nebula-drift',
    'cosmic-nebula-drift-alt', 'cosmic-meteor']) {
    assert.ok(rules.some(rule => rule.selector.startsWith('.cosmic-starfield ') &&
      rule.selector.split(/[\s(),]+/).includes('.' + effect) && has(rule, 'animation', 'none')), effect);
  }
});

test('artwork decodes asynchronously and phone cards skip blending', () => {
  const artwork = component('SpiritCardArtwork');
  assert.match(artwork, /sm:mix-blend-multiply/);
  assert.doesNotMatch(artwork, /(?:\s|["'])mix-blend-multiply/);
  for (const name of ['SpiritCardArtwork', 'ArticlesView', 'PalmReadingPageView']) {
    const images = component(name).match(/<img\b[^>]*>/g);
    assert.ok(images?.length, name);
    for (const image of images) assert.match(image, /decoding="async"/, name);
  }
});

test('mid-page lists only scroll independently from sm upwards', () => {
  for (const [name, height] of [
    ['PersonalDailyCard', '40'], ['ChartPersonaCard', '[310px]'], ['MemberCenterView', '56'],
  ]) {
    const source = component(name);
    assert.ok(source.includes(`sm:max-h-${height} sm:overflow-y-auto`), name);
    assert.doesNotMatch(source, /(?:\s|["'])overflow-y-auto\b/, name);
  }
});
