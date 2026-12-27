import test from 'node:test';
import assert from 'node:assert/strict';
import { getMainQi, calculateTenGod } from '@openfate/bazi-engine';
import { STEMS, BRANCHES, getTenGod, HIDDEN_STEMS_MAP } from '../src/lib/baziProCalc';
import { monthPattern } from '../src/lib/monthPattern';

test('monthly inputs match SDK main qi and ten gods for all 120 pairs',()=>{
  for(const day of STEMS) for(const month of BRANCHES) {
    const main=getMainQi(month);
    assert.equal(HIDDEN_STEMS_MAP[month][0],main);
    assert.equal(getTenGod(day,main,'zh-CN'),calculateTenGod(day,main));
  }
});

test('month classification respects priority, distinct exposed stems and exclusions',()=>{
  function classify(day:string, month:string, others:string) {
    const [year,m,h]=others;
    return monthPattern([year,m,day,h].map((gan,i)=>({gan,zhi:i===1?month:'子'})),'zh-TW')!;
  }
  assert.equal(classify('甲','寅','丙辛辛').name,'建祿');
  assert.equal(classify('戊','午','己辛辛').name,'月刃');
  assert.equal(classify('丁','巳','辛辛辛').rule,'main');
  assert.equal(classify('辛','寅','丙丙癸').chosen,'丙');
  assert.equal(classify('辛','寅','丙戊癸').chosen,'甲');
  assert.equal(classify('辛','寅','甲戊癸').chosen,'甲');
  assert.deepEqual(classify('丙','寅','辛辛癸').exposed,[]);
  assert.equal(monthPattern([], 'zh-CN'),null);
});
