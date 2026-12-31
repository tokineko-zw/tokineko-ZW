import test from 'node:test';
import assert from 'node:assert/strict';
import type { PillarItem, DaYunItem, LiuNianItem } from '../src/lib/astroEngine';
import { analyzeMangpaiChart as chart, analyzeMangpaiTransit as replay, splitDaYunFiveYear } from '../src/lib/mangpaiEngine';

const pillar = ([gan,zhi]: string): PillarItem => ({
  gan,zhi, ganElement:'wood', zhiElement:'wood', tenGod:'', hiddenStems:[],
  lifeStage:'', selfSeat:'', naYin:'', xunKong:'', pillarShenSha:[],
});
const natal = { dayMaster:'己', pillars:['甲辰','丙寅','己酉','甲子'].map(pillar) };
const period = { ...pillar('甲戌'), ganZhi:'甲戌', zhiTenGod:'', shenSha:[] };
const luck: DaYunItem = { ...period, startYear:2020, endYear:2029, startAge:6, liuNian:[] };
const year: LiuNianItem = { ...period, year:2026, age:12, liuYue:[] };
const cn = 'zh-CN';

test('four pillars and language-independent roles, vaults and ranking', () => {
  const labels = new Set<string>();
  for (const lang of [cn,'zh-TW','ja-JP'] as const) {
    const pillars = natal.pillars.map(p => ({...p, tenGod:lang === cn ? '伤官' : lang === 'zh-TW' ? '傷官' : '比肩'}));
    const result = chart({...natal,pillars,daYun:[luck]},lang);
    const {binZhu,tiYong,primaryWork,secondaryWorks,vaults} = result;
    assert.deepEqual(binZhu.host.map(p => p.position),['day','hour']);
    assert.deepEqual(binZhu.guest.map(p => p.position),['year','month']);
    assert.deepEqual([tiYong.ti,tiYong.yong],[4,4]);
    assert.deepEqual(vaults.map(v => v.status),['closed']);
    assert.ok(primaryWork);
    assert.equal(primaryWork.kind,'he');
    assert.equal(primaryWork.direction,'host_to_guest');
    assert.ok(secondaryWorks.length > 0 && secondaryWorks.length <= 4);
    const r = replay(natal,{liuNian:year},lang);
    labels.add(result.disclaimer);
    for (const s of [result.disclaimer,tiYong.summary,vaults[0].summary,r.rootDelta.summary,
      r.primaryWorkStatus.summary,...result.fiveYearDaYun.map(d => d.label),
      ...result.workLinks.flatMap(w => [w.title,w.summary])]) {
      assert.ok(s.trim());
      assert.doesNotMatch(s,/zhenyi|双引擎|雙引擎|デュアルエンジン/i);
    }
  }
  assert.equal(labels.size,3);
});

test('unknown hour is ignored even when supplied', () => {
  const three = chart({...natal,unknownTime:true},cn);
  assert.deepEqual(three,chart({...natal,pillars:natal.pillars.slice(0,3)},cn));
  assert.deepEqual(three.binZhu.host.map(p => p.position),['day']);
  assert.equal(three.tiYong.ti + three.tiYong.yong,6);
  assert.ok(three.workLinks.every(w => !w.positions.includes('hour')));
});

test('year or decade opens natal vault and introduces its own', () => {
  assert.deepEqual(replay(natal,{},cn).vaultChanges,[]);
  for (const transit of [{liuNian:year},{daYun:luck}]) {
    const r = replay(natal,transit,cn);
    assert.deepEqual(r.vaultChanges.map(v => [v.zhi,v.status]),[['辰','opened_by_clash'],['戌','opened_by_clash']]);
    assert.equal(r.primaryWorkStatus.status,'shifted');
  }
});

test('three punishments open 戌, clashes take precedence for 丑未', () => {
  const n = {dayMaster:'己',pillars:['甲戌','乙丑','己酉'].map(pillar)};
  const r = replay(n,{liuYue:{...period,zhi:'未',monthLabel:'',jieQiHint:''}},cn);
  assert.deepEqual(r.vaultChanges.map(v => v.status),['opened_by_punish','opened_by_clash','opened_by_clash']);
});

test('root gain, loss and quiet replay', () => {
  const n = {dayMaster:'甲',pillars:['庚子','丁酉','甲寅'].map(pillar)};
  assert.equal(replay(n,{},cn).rootDelta.status,'steady');
  assert.equal(replay(n,{liuNian:{...year,zhi:'申'}},cn).rootDelta.status,'weakened');
  assert.equal(replay(n,{liuNian:{...year,zhi:'卯'}},cn).rootDelta.status,'gained');
  assert.equal(replay(natal,{daYun:{...luck,zhi:'子'}},cn).primaryWorkStatus.status,'activated');
});

test('five-year boundaries are inclusive', () => {
  const halves = (y?:number) => splitDaYunFiveYear([luck],cn,y);
  assert.deepEqual(halves(2024).map(s => [s.half,s.focus,s.symbol,s.startYear,s.endYear,s.startAge,s.endAge,s.isCurrent]),[
    ['first','gan','甲',2020,2024,6,10,true],['second','zhi','戌',2025,2029,11,15,false],
  ]);
  assert.deepEqual(halves(2025).map(s => s.isCurrent),[false,true]);
  assert.ok(halves().every(s => !s.isCurrent));
});
