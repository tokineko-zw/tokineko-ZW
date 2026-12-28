import assert from 'node:assert/strict';
import test from 'node:test';
import { Solar } from 'lunar-javascript';
import { chartBoundary } from '../src/lib/chartBoundary';
import { computeDualChart } from '../src/lib/astroEngine';
import { journalText } from '../src/components/ChartJournal';
import { chartEvent } from '../src/lib/chartEvents';

test('hour and jie windows are inclusive, independent and disabled without a time', () => {
  for (const sign of [-1,1]) {
    assert.deepEqual(chartBoundary(1380+sign*2,0,[sign*1800000],false),{hour:true,jie:true});
    assert.deepEqual(chartBoundary(60+sign*2.01,0,[sign*1800001],false),{hour:false,jie:false});
  }
  assert.deepEqual(chartBoundary(-60,0,[0],true),{hour:false,jie:false});
  assert.deepEqual(chartBoundary(120,0,[0],false),{hour:false,jie:true});
});

test('the same Lichun instant in Tokyo and Taipei uses the same jie window', () => {
  const jie = Solar.fromYmd(2024,6,1).getLunar().getJieQiTable()['立春'];
  for (const offset of [-31,-29,0,29,31]) {
    for(const jp of [false,true]) {
      const time = jie.getHour()*60 + jie.getMinute() + offset + (jp?60:0);
      const chart=computeDualChart({gender:'female',name:'',calendar:'solar',date:jie.toYmd(),
        hour:Math.floor(time/60),minute:time%60,regionId:jp?'jp':'tw',city:jp?'東京都':'台北市'},'zh-TW');
      assert.equal(chart.bazi.solarTerms.boundary?.jie, Math.abs(offset)<30);
    }
  }
});

test('journal export only contains saved entries in chronological order', () => {
  assert.equal(journalText({general:'  '},'zh-CN'),'');
  assert.equal(journalText({2026:'後',general:'全局',2024:'初\n春',name:'private'},'zh-TW'),
    '【全盤】\r\n全局\r\n\r\n【2024年】\r\n初\r\n春\r\n\r\n【2026年】\r\n後');
});

test('conversion events omit route, query, title and referrer', () => {
  let event:unknown;
  Object.assign(globalThis,{window:{location:new URL('https://example.org/chart?birth=secret'),gtag:(...args:unknown[])=>{event=args}}});
  try {
    chartEvent('chart_form_start');
    assert.deepEqual(event,['event','chart_form_start',{page_location:'https://example.org/',page_title:'Tokineko',page_referrer:''}]);
  } finally {Reflect.deleteProperty(globalThis,'window')}
});
