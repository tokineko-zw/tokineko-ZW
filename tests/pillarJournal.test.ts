import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeGanZhiNotices, type PillarRelation } from '../src/lib/baziProCalc';
import { explainLink } from '../src/lib/pillarLearning';
import { journalKey } from '../src/components/ChartJournal';
import type { BirthInput } from '../src/lib/astroEngine';

function read(values:string[],lang:'zh-CN'|'zh-TW'|'ja-JP'='zh-CN'){
  const cols=values.map(([gan,zhi],i)=>({gan,zhi,title:'柱'+i,label:'柱'+i,isTransit:i>=4}));
  const links:PillarRelation[]=[];
  const result=analyzeGanZhiNotices(cols,lang,l=>links.push(l));
  assert.deepEqual(result,analyzeGanZhiNotices(cols,lang));
  for(const l of links) {
    const text=explainLink(l,cols,lang);
    assert.ok(text.summary && text.classicalSource);
    for(const i of l.indices) assert.ok(text.contextNote?.includes(cols[i].title+' '+cols[i][l.part]));
  }
  return links;
}
test('links use positions independent of translation and preserve repeated pillars',()=>{
  for(const lang of ['zh-CN','zh-TW','ja-JP'] as const){
    const links=read(['甲辰','己巳','甲辰','庚午'],lang);
    assert.deepEqual(links.find(l=>l.kind==='stemJoin')?.indices,[0,1,2]);
    assert.deepEqual(links.find(l=>l.kind==='self')?.indices,[0,2]);
    assert.deepEqual(links.find(l=>l.kind==='stemClash')?.indices,[0,2,3]);
  }
});
test('a selected year completes a trine or changes it back into a half combination',()=>{
  const base=['甲申','丙子','丁卯','壬午','庚寅'];
  const contested=read([...base,'甲辰']);
  assert.deepEqual(contested.find(l=>l.kind==='season')?.indices,[2,4,5]);
  assert.ok(!contested.some(l=>l.kind==='trine'));
  // Replace 卯 with 酉 so 辰 is free to complete 申子辰.
  const full=read(['甲申','丙子','丁酉','壬午','庚寅','甲辰']);
  assert.deepEqual(full.find(l=>l.kind==='trine')?.indices,[0,1,5]);
  const next=read([...base,'乙巳']);
  assert.ok(!next.some(l=>l.kind==='trine'));
  assert.deepEqual(next.find(l=>l.kind==='half')?.indices,[0,1]);
  assert.ok(next.some(l=>l.kind==='punish' && l.indices.length===3));
  assert.ok(next.some(l=>l.kind==='harm' && l.indices.includes(5)));
  assert.ok(next.some(l=>l.kind==='clash'));
});
test('journal storage separates owners, chart inputs and rule changes',async()=>{
  const birth:BirthInput={name:'小林',date:'1995-08-16',calendar:'solar',hour:14,minute:32,city:'台北市',regionId:'tw',gender:'female'};
  const key=await journalKey('guest',birth);
  assert.equal(key,await journalKey('guest',{...birth,applyChinaDst:true,lateZiRule:'current'}));
  assert.ok(!key.includes(birth.name)&&!key.includes(birth.date));
  assert.notEqual(key,await journalKey('member-5',birth));
  for(const change of [{name:'林'},{minute:31},{unknownTime:true},{applyChinaDst:false}])
    assert.notEqual(key,await journalKey('guest',{...birth,...change}));
});
