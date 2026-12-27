import {test} from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {SeasonNote} from '../src/components/SeasonNote';
import {computeDualChart} from '../src/lib/astroEngine';
import {annualReading,periodReading} from '../src/lib/chartReadings';
import {I18N} from '../src/lib/i18n';

test('season notes use the selected period and the same ten gods as the chart in each language',()=>{
  for(const lang of ['zh-TW','zh-CN','ja-JP'] as const){
    const {pillars,daYun}=computeDualChart({name:'A',date:'1995-08-16',calendar:'solar',gender:'female',
      regionId:'tw',city:'台北市',hour:14,minute:32},lang).bazi;
    const cycle=daYun.find(d=>d.liuNian.some(y=>y.year===2027))!;
    const year=cycle.liuNian.find(y=>y.year===2027)!;
    const day=pillars[2].gan;
    const props={lang,pillars,names:I18N[lang].bazi.pillars,cycle,year,month:null};
    const annual=renderToStaticMarkup(React.createElement(SeasonNote,props));
    assert.ok(annual.includes(annualReading(day,year.year,year.ganZhi,lang).adviceText));
    assert.ok(annual.includes('2027年'));
    const decade=renderToStaticMarkup(React.createElement(SeasonNote,{...props,year:null}));
    assert.ok(decade.includes(periodReading(day,cycle.gan,lang)!.action));
    assert.ok(!decade.includes('2027年'));
    for(const month of year.liuYue){
      const html=renderToStaticMarkup(React.createElement(SeasonNote,{...props,month}));
      assert.ok(html.includes(month.jieQiHint));
      assert.ok(html.includes(month.ganZhi));
      assert.ok(html.includes(month.tenGod));
      assert.ok(html.includes(month.zhiTenGod));
      assert.ok(html.includes(periodReading(day,month.hiddenStems[0].gan,lang)!.caution));
      assert.ok(!html.includes('undefined'));
    }
    const repeat={...year,...pillars[2],ganZhi:pillars[2].gan+pillars[2].zhi};
    const graph=renderToStaticMarkup(React.createElement(SeasonNote,{...props,year:repeat}));
    assert.match(graph,/伏吟/);
    assert.ok(graph.includes('M200 1 C200 23 250 14 250 41'));
  }
});
