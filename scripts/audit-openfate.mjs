// node --import tsx scripts/audit-openfate.mjs
// No network or customer data. Fixed seed, fixed city order, 10,000 distinct civil inputs.
import { Solar } from 'lunar-javascript';
import { pillarClocks } from '../src/lib/astroEngine.ts';
import { compareOpenFate } from './openFateCheck.ts';
import { birthSolarTime } from '../src/lib/birthDate.ts';
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import assert from 'node:assert/strict';

const cities = [['tw','台北市'],['cn','上海市'],['jp','東京都'],['use','New York'],['euau','London'],
  ['euau','Adelaide'],['usw','Vancouver'],['sea','新加坡'],['euau','Sydney'],['usw','Phoenix']];
const groups = ['regular','term','hour'];
const pad = n => String(n).padStart(2,'0');

function batch(index) {
  const [regionId,city] = cities[index];
  const rows=[];
  const seen=new Set();
  let seed=48171+index;
  function next(n) {
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    return Math.floor(seed/4294967296*n);
  }
  while(rows.length<1000) {
    const i=rows.length;
    const group=groups[i<800?0:i<900?1:2];
    const year=1971+next(56);
    const d=new Date(Date.UTC(year,0,1+next(365)));
    const input={name:'',date:d.toISOString().slice(0,10),calendar:'solar',hour:next(24),minute:next(60),
      gender:next(2)?'male':'female',regionId,city,lateZiRule:next(2)?'current':'forward'};
    if(group==='term') {
      // Sample within 90 minutes of a seasonal month change. The term table uses UTC+8.
      const jie=Solar.fromYmd(year,6,1).getLunar().getJieQiTable()[
        ['小寒','立春','惊蛰','清明','立夏','芒种','小暑','立秋','白露','寒露','立冬','大雪'][next(12)]];
      input.date=jie.toYmd();
      const zone=birthSolarTime(input).utcOffsetMinutes;
      const date=new Date(Date.parse(jie.toYmdHms().replace(' ','T')+'+08:00')+(zone+next(181)-90)*60000);
      input.date=date.toISOString().slice(0,10);
      input.hour=date.getUTCHours();input.minute=date.getUTCMinutes();
      if(birthSolarTime(input).utcOffsetMinutes!==zone) continue;
    }
    if(group==='hour') {
      const t=(60*(1+next(12)*2)-birthSolarTime(input).offsetMinutes+next(3)-1+1440)%1440;
      input.hour=Math.floor(t/60);input.minute=t%60;
    }
    const key=input.date+' '+pad(input.hour)+':'+pad(input.minute);
    if(seen.has(key)||birthSolarTime(input).status!=='valid') continue;
    seen.add(key);
    const {trueSolar,ec,terms}=pillarClocks(input);
    const pillars=[{gan:terms.getYearGan(),zhi:terms.getYearZhi()},{gan:terms.getMonthGan(),zhi:terms.getMonthZhi()},
      {gan:ec.getDayGan(),zhi:ec.getDayZhi()},{gan:ec.getTimeGan(),zhi:ec.getTimeZhi()}];
    const check=compareOpenFate({input,trueSolar,bazi:{pillars}});
    assert.ok(check,city+' '+key);
    const diff=check.pillars.flatMap((p,j)=>p.same?[]:['YMDH'[j]]).join('');
    const cycle=terms.getYun(input.gender==='male'?1:0).getDaYun(2).find(y=>y.getGanZhi())?.getGanZhi();
    const delta=Date.parse(trueSolar.formatted.replace(' ','T')+':00Z')-Date.parse(check.solarTime.replace(' ','T')+'Z');
    rows.push({group,diff,unresolved:check.unresolved,issue:check.timingIssue,cycle:check.firstCycle?cycle===check.firstCycle:null,
      seconds:delta/1000,city,key,local:trueSolar.formatted,other:check.solarTime});
  }
  return rows;
}
if (!isMainThread) parentPort.postMessage(batch(workerData));
else {
  const rows=[];
  for(let i=0;i<cities.length;i+=5) {
    const chunks=await Promise.all(cities.slice(i,i+5).map((_,j)=>new Promise((resolve,reject)=>{
      const w=new Worker(new URL(import.meta.url),{workerData:i+j});
      w.once('message',resolve);w.once('error',reject);
    })));
    rows.push(...chunks.flat());
  }
  assert.equal(rows.length,10000);
  assert.equal(rows.filter(r=>!r.diff).length,9318,'Four-pillar agreement changed. Review the new boundary cases before updating the baseline.');
  for(const group of [...groups,'all']){
    const set=rows.filter(r=>group==='all'||r.group===group);
    const counts={};
    for(const r of set) counts[r.diff||'same']=(counts[r.diff||'same']||0)+1;
    console.log(group,JSON.stringify({counts,issues:set.filter(r=>r.issue).length,
      unresolved:set.filter(r=>r.unresolved).length,firstCycleDiff:set.filter(r=>r.cycle===false).length,
      yearMonthWithoutFlag:set.filter(r=>/[YM]/.test(r.diff)&&r.issue!=='PILLAR_TERM_BOUNDARY_MISMATCH').length,
      clockDiffOver31s:set.filter(r=>/[DH]/.test(r.diff)&&Math.abs(r.seconds)>31).length}));
  }
  if(process.argv.includes('--details')) for(const row of rows) if(row.diff||row.issue) console.log(JSON.stringify(row));
  // Fail after printing the report so the failing sample can be replayed.
  const failures=rows.filter(r=>{
    const termDiff=/[YM]/.test(r.diff);
    return r.unresolved || !Number.isFinite(r.seconds) ||
      (/[DH]/.test(r.diff) && Math.abs(r.seconds)>31) ||
      (termDiff ? r.issue!=='PILLAR_TERM_BOUNDARY_MISMATCH' || r.cycle!==null
                : r.issue!==null || r.cycle!==true);
  });
  assert.equal(failures.length,0,'Unexpected audit results: '+JSON.stringify(failures.slice(0,3)));
}
