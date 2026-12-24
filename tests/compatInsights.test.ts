import test from 'node:test';
import assert from 'node:assert/strict';
import { computeDualChart, compareCharts, type BirthInput } from '../src/lib/astroEngine';
import { compatibilityIndex } from '../src/lib/compatInsights';

const base:BirthInput={calendar:'solar',name:'A',date:'1995-08-16',gender:'female',hour:14,minute:32,regionId:'tw',city:'台北市'};
const kinds=['business','family','friendship','marriage','romantic','situationship'] as const;

test('six scenarios stay symmetric, stable across languages and specific to both charts',()=>{
  const scores=new Map<string,number>();
  for(const lang of ['zh-TW','zh-CN','ja-JP'] as const){
    const a=computeDualChart(base,lang);
    const b=computeDualChart({...base,name:'B',date:'1991-10-05',gender:'male',hour:9,minute:10},lang);
    const scenes=new Set<string>();
    for(const rel of kinds){
      const pair=compareCharts(a,b,rel,lang);
      assert.ok('freeInsights' in pair);
      assert.equal(pair.score, compareCharts(b,a,rel,lang).score);
      assert.equal(pair.score,scores.get(rel)??pair.score);
      scores.set(rel,pair.score);
      assert.equal(pair.freeInsights.length,4);
      assert.doesNotMatch(pair.freeSummary,/undefined|NaN/);
      assert.match(pair.freeSummary,/A.*B/);
      scenes.add(pair.freeInsights[3].body);
      assert.ok(pair.freeSummary.length>100);
    }
    assert.equal(scenes.size,6);
  }
});

test('index retains ordering, reaches both endpoints and uses the middle range',()=>{
  for (const rel of kinds){
    const values=Array.from({length:101},(_,i)=>compatibilityIndex(85,rel,(i-50)*.8));
    assert.equal(Math.min(...values),50);
    assert.equal(Math.max(...values),100);
    assert.deepEqual(values,[...values].sort((a,b)=>a-b));
    assert.ok(new Set(values).size>45);
  }
});

test('previously clipped six-way ties retain distinctions for the same two charts',()=>{
  for(const [dateA,hourA,dateB,hourB] of [
    ['1978-12-10',18,'1977-06-12',21],
    ['2000-01-09',23,'1986-07-27',20],
  ] as const){
    const a=computeDualChart({...base,date:dateA,hour:hourA},'zh-TW');
    const b=computeDualChart({...base,date:dateB,hour:hourB,gender:'male'},'zh-TW');
    const scores=kinds.map(rel=>compareCharts(a,b,rel,'zh-TW').score);
    assert.ok(scores.every(score=>score!==null && score>=50 && score<=100));
    assert.ok(new Set(scores).size>=4);
    assert.ok(Math.max(...scores.map(Number))-Math.min(...scores.map(Number))>=10);
  }
});
