import test from 'node:test';
import assert from 'node:assert/strict';
import { Solar } from 'lunar-javascript';
import {
  annualSectors, compassOrder, findHomeAuspiciousDates, flyingStarInfo,
  houseGroup, isAuspiciousMansion, mansion, personalKua, star,
} from '../src/lib/floorStars';

test('personal Kua across centuries and both substitutions for five', () => {
  for (const [year, gender, kua, direction, group] of [
    [1990, 'male', 1, 'N', 'east'], [1990, 'female', 8, 'NE', 'west'],
    [1995, 'male', 2, 'SW', 'west'], [1995, 'female', 1, 'N', 'east'],
    [2000, 'male', 9, 'S', 'east'], [2000, 'female', 6, 'NW', 'west'],
  ] as const) {
    assert.deepEqual(personalKua(year, gender), {
      kua, direction, group, trigramIndex: compassOrder.indexOf(direction),
    });
  }
  for (const year of [1899, 2101, 1990.5]) assert.equal(personalKua(year, 'male'), null);
  for (let year = 1900; year <= 2100; year++) {
    for (const gender of ['male', 'female'] as const) {
      const person = personalKua(year, gender)!;
      assert.ok(person.trigramIndex >= 0);
      assert.equal(person.group, houseGroup(person.direction));
    }
  }
  assert.equal(houseGroup('C'), null);
  assert.deepEqual([0,1,2,3,4,5,6,7,-1].filter(isAuspiciousMansion), [0,3,4,7]);
  for (const d of compassOrder) {
    for (const other of compassOrder) {
      assert.equal(isAuspiciousMansion(mansion(d, other)), houseGroup(d) === houseGroup(other));
    }
  }
});

test('annual sectors include center, opposition and SanHe directions', () => {
  for (const [year, name, tai, po, sha, center] of [
    [2026, '丙午', 'S', 'N', 'N', 1],
    [2027, '丁未', 'SW', 'NE', 'W', 9],
    [2028, '戊申', 'SW', 'NE', 'S', 8],
    [2029, '己酉', 'W', 'E', 'E', 7],
  ] as const) {
    const a = annualSectors(year);
    assert.deepEqual([a.yearGanZhi, a.taiSui, a.suiPo, a.sanSha], [name, tai, po, sha]);
    assert.equal(star(year, 'C'), center);
    assert.deepEqual(a.wealthJoy.map(d => star(year, d)), [9,1,6]);
    assert.deepEqual(a.caution.map(d => star(year, d)), [5,2]);
    assert.equal(star(year, a.wenchang), 4);
  }
  assert.equal(annualSectors(2027).wenchang, 'S');
  assert.equal(annualSectors(2027).caution[0], 'N');
});

const start = new Date('2027-01-02T04:00:00Z');
const keys = { bed: ['安床'], renovate: ['修造','动土','修饰垣墙'], move: ['入宅','移徙'] };
for (const lang of ['zh-CN','zh-TW','ja-JP'] as const) {
  test(lang + ' nine stars have practical, noncommercial metadata', () => {
    for (let i = 1; i <= 9; i++) {
      const entry = flyingStarInfo(i, lang);
      assert.equal(entry.element, '水土木木土金金土火'[i-1]);
      assert.ok(['auspicious','neutral','caution'].includes(entry.polarity));
      for (const field of [entry.name, entry.phase, entry.role, entry.tip]) {
        assert.ok(field.trim());
        assert.doesNotMatch(field, /开光|開光|摆件|擺件|招财|招財|必赚|必賺|保证|保證|治病|金運アップ|お守り|必ず儲/);
        if (lang !== 'zh-CN') assert.doesNotMatch(field, /贪|绿|黄廉贞|当令|气|财|书|门|损/);
      }
    }
  });
  for (const purpose of ['bed','renovate','move'] as const) {
    test(lang + ' ' + purpose + ' returns the first eligible days in Shanghai', () => {
      const rows = findHomeAuspiciousDates(purpose, lang, start);
      const expected: string[] = [];
      for (let day = 2; day <= 31; day++) {
        const solar = Solar.fromYmd(2027, 1, day);
        const lunar = solar.getLunar();
        if (lunar.getZhiXing() === '破' || lunar.getDayJi().includes('诸事不宜')) continue;
        const yi = keys[purpose].filter(k => lunar.getDayYi().includes(k));
        if (!yi.length) continue;
        expected.push(solar.toYmd());
        const row: (typeof rows)[number] = rows[expected.length - 1];
        assert.equal(row.ganZhi, lunar.getDayInGanZhi());
        assert.ok(row.lunarText && row.chongSha && row.zhiXing && row.zhiXing !== '破');
        assert.equal(row.yi.length, yi.length);
        if (lang === 'zh-CN') assert.deepEqual(row.yi, yi);
        else assert.doesNotMatch(JSON.stringify(row), /动|饰|墙|闰|腊|东|龙|马|鸡|猪|满|执|开|闭/);
        if (expected.length === 5) break;
      }
      assert.ok(expected.length);
      assert.deepEqual(rows.map(r => r.date), expected);
    });
  }
}
test('Shanghai midnight starts a new calendar day', () => {
  const scan = (time: string) => findHomeAuspiciousDates('bed','zh-CN',new Date(time),1);
  assert.deepEqual(scan('2027-01-03T15:59:59Z'), []);
  assert.equal(scan('2027-01-03T16:00:00Z')[0].date, '2027-01-04');
});
