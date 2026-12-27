import test from 'node:test';
import assert from 'node:assert/strict';
import { computeDualChart, type BirthInput } from '../src/lib/astroEngine';
import { compareOpenFate } from '../scripts/openFateCheck';

const birth: BirthInput = { calendar:'solar', date:'1995-08-16', gender:'female', name:'A',
  regionId:'tw', city:'台北市', hour:14, minute:32 };
const chart = (override: Partial<BirthInput> = {}) => computeDualChart({...birth,...override},'zh-TW');

test('OpenFate compares all four pillars, preserves the original chart and uses civil instants for timing',()=>{
  const original=chart();
  const before=JSON.stringify(original);
  const check=compareOpenFate(original)!;
  assert.deepEqual(check.pillars.map(p=>p.theirs),['乙亥','甲申','己卯','辛未']);
  assert.ok(check.pillars.every(p=>p.same));
  assert.equal(check.firstCycle,original.bazi.daYun[0].ganZhi);
  assert.equal(check.start?.birthUtc,'1995-08-16T06:32:00Z');
  assert.equal(check.start?.jieUtc,'1995-09-08T02:48:34Z');
  assert.equal(check.start?.intervalSeconds,1973794);
  assert.equal(JSON.stringify(original),before);
});

test('minute rounding at an hour boundary is reported and not silently reconciled',()=>{
  const c=chart({hour:12,minute:58});
  const r=compareOpenFate(c)!;
  assert.equal(c.trueSolar.formatted,'1995-08-16 13:00');
  assert.equal(r.solarTime,'1995-08-16 12:59:51');
  assert.deepEqual(r.pillars.filter(p=>!p.same),[{ours:'辛未',theirs:'庚午',same:false}]);
});

test('both late Zi conventions and a lunar leap month are respected',()=>{
  for (const lateZiRule of ['current','forward'] as const) {
    const r=compareOpenFate(chart({hour:23,lateZiRule}))!;
    assert.equal(r.pillars[2].theirs,lateZiRule==='current'?'己卯':'庚辰');
    assert.ok(r.pillars.every(p=>p.same));
  }
  const leap=compareOpenFate(chart({calendar:'lunar',date:'2025-06-01',isLeapMonth:true}));
  assert.deepEqual(leap,compareOpenFate(chart({date:'2025-07-25'})));
});

test('resolved offset applies only once across folds, half-hour zones and historical DST',()=>{
  const ny={regionId:'use',city:'New York',date:'2024-11-03',hour:1,minute:30};
  const cn={regionId:'cn',city:'上海市',date:'1990-07-01'};
  for(const [overrides,utc] of [
    [{...ny,occurrence:'earlier'},'2024-11-03T05:30:00Z'],
    [{...ny,occurrence:'later'},'2024-11-03T06:30:00Z'],
    [cn,'1990-07-01T05:32:00Z'],
    [{...cn,applyChinaDst:false},'1990-07-01T06:32:00Z'],
    [{regionId:'euau',city:'Adelaide'},'1995-08-16T05:02:00Z']
  ] as const) assert.equal(compareOpenFate(chart(overrides))?.start?.birthUtc,utc);
  for(const invalid of [ny,{...ny,date:'2024-03-10',hour:2},{unknownTime:true},{city:'not a city'}]) {
    assert.equal(compareOpenFate(chart(invalid)),null);
  }
});

test('Li Chun: show raw differences but suppress legacy fallback when year/month use another clock',()=>{
  for(const [regionId,city] of [['use','New York'],['euau','London']]){
    const result=compareOpenFate(chart({date:'2024-02-04',regionId,city}))!;
    assert.deepEqual(result.pillars.map(p=>p.same),[false,false,true,true]);
    assert.equal(result.timingIssue,'PILLAR_TERM_BOUNDARY_MISMATCH');
    assert.equal(result.start,null);
    assert.equal(result.firstCycle,undefined);
    assert.equal(result.termExplained,true);
    assert.equal(result.localExplained,false);
    assert.equal(result.unresolved,false);
  }
});

test('hour and day boundary explanations require a successful replay',()=>{
  const r=compareOpenFate(chart({hour:12,minute:58}))!;
  assert.equal(r.localExplained,true);
  assert.equal(r.termExplained,false);
  assert.equal(r.unresolved,false);
  const inconsistent=chart({hour:12,minute:58});
  inconsistent.bazi.pillars[3].gan='甲';
  const replay=compareOpenFate(inconsistent)!;
  assert.equal(replay.localExplained,false);
  assert.equal(replay.unresolved,true);
});

test('the same Li Chun instant changes year and month together across cities',()=>{
  // 2024 Li Chun is 08:27:07 UTC in lunar-javascript 1.7.9, regardless of local solar time.
  for(const [regionId,city,hour] of [
    ['tw','台北市',16],['use','New York',3],['euau','London',8],['jp','東京都',17]
  ] as const){
    for(const minute of [27,28]){
      const c=chart({date:'2024-02-04',regionId,city,hour,minute});
      assert.deepEqual(c.bazi.pillars.slice(0,2).map(p=>p.gan+p.zhi),
        minute===27?['癸卯','乙丑']:['甲辰','丙寅'],city);
      assert.equal(compareOpenFate(c)?.unresolved,false);
    }
  }
});

test('rounded local time drives the hour and selected day boundary together',()=>{
  for(const lateZiRule of ['current','forward'] as const){
    for(const [hour,minute,time,day,hourPillar] of [
      [12,57,'12:59','己卯','庚午'],[12,58,'13:00','己卯','辛未'],
      [22,57,'22:59','己卯','乙亥'],[22,58,'23:00',lateZiRule==='forward'?'庚辰':'己卯','丙子'],
      [23,57,'23:59',lateZiRule==='forward'?'庚辰':'己卯','丙子'],[23,58,'00:00','庚辰','丙子']
    ] as const){
      const c=chart({hour,minute,lateZiRule});
      assert.equal(c.trueSolar.formatted.slice(-5),time);
      assert.deepEqual(c.bazi.pillars.slice(2).map(p=>p.gan+p.zhi),[day,hourPillar]);
      assert.equal(compareOpenFate(c)?.unresolved,false);
    }
  }
});
