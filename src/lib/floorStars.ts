import type { Lang } from './i18n';
import { Solar } from 'lunar-javascript';
export const compassOrder = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
export const trigrams = ['坎', '艮', '震', '巽', '離', '坤', '兌', '乾'];
// Three lines, lower line first in the least significant bit. Sitting trigram is 伏位.
const bits = [2, 4, 1, 6, 5, 0, 3, 7];
export function mansion(sitting: string, direction: string) {
  const a = compassOrder.indexOf(sitting),
    b = compassOrder.indexOf(direction);
  return a < 0 || b < 0 ? -1 : bits[a] ^ bits[b];
}
export function liChun(year: number) {
  return Solar.fromYmd(year, 6, 15).getLunar().getJieQiTable()['立春'].toYmdHms();
}
export function annualYear(now = new Date()) {
  const clock = new Date(now.getTime() + 8 * 3600000).toISOString().slice(0, 19).replace('T', ' ');
  const y = Number(clock.slice(0, 4));
  return clock < liChun(y) ? y - 1 : y;
}
const flight = ['C', 'NW', 'W', 'NE', 'S', 'N', 'SW', 'E', 'SE'];
export function star(year: number, direction: string) {
  const step = flight.indexOf(direction);
  return step < 0 ? null : ((((2026 - year + step) % 9) + 9) % 9) + 1;
}

const kuaDirections = ['', 'N', 'SW', 'E', 'SE', '', 'NW', 'W', 'NE', 'S'] as const;
export function houseGroup(sittingDir: string) {
  if (!compassOrder.includes(sittingDir)) return null;
  return ['N', 'E', 'SE', 'S'].includes(sittingDir) ? 'east' : 'west';
}

export function personalKua(birthYear: number, gender: 'male' | 'female') {
  if (!Number.isInteger(birthYear) || birthYear < 1900 || birthYear > 2100) return null;
  const dr = ((birthYear - 1) % 9) + 1;
  const raw = (gender === 'male' ? 11 - dr : 4 + dr) % 9 || 9;
  const kua = raw === 5 ? (gender === 'male' ? 2 : 8) : raw;
  const direction = kuaDirections[kua]!;
  return { kua, direction, trigramIndex: compassOrder.indexOf(direction), group: houseGroup(direction)! };
}

export function isAuspiciousMansion(code: number) {
  return [0, 3, 4, 7].includes(code);
}

const starText = {
  'zh-CN': [
    ['一白贪狼','近旺生气','生气','清出通道，方便日常走动。'],
    ['二黑巨门','远旺进气／传统病符','宜静','把常用物品移到伸手可及的层架。'],
    ['三碧禄存','是非口舌','口舌','把音箱移离共用墙。'],
    ['四绿文曲','文昌学业','文昌','调整书桌角度，避开屏幕反光。'],
    ['五黄廉贞','宜静避动','宜静','保持整洁，减少大幅敲打。'],
    ['六白武曲','武曲偏财','武曲','用现有抽屉集中收纳文件。'],
    ['七赤破军','退气损耗','退气','把易碎物移离桌边。'],
    ['八白左辅','退气余财','余财','整理闲置物品，留出收纳空间。'],
    ['九紫右弼','当令旺星','当旺','拉开窗帘，让客厅多些自然光。'],
  ],
  'zh-TW': [
    ['一白貪狼','近旺生氣','生氣','清出走道，方便日常通行。'],
    ['二黑巨門','遠旺進氣／傳統病符','宜靜','把常用物品移到伸手可及的層架。'],
    ['三碧祿存','是非口舌','口舌','把喇叭移離共用牆。'],
    ['四綠文曲','文昌學業','文昌','調整書桌角度，避開螢幕反光。'],
    ['五黃廉貞','宜靜避動','宜靜','保持整潔，減少大幅敲打。'],
    ['六白武曲','武曲偏財','武曲','用現有抽屜集中收納文件。'],
    ['七赤破軍','退氣損耗','退氣','把易碎物移離桌邊。'],
    ['八白左輔','退氣餘財','餘財','整理閒置物品，留出收納空間。'],
    ['九紫右弼','當令旺星','當旺','拉開窗簾，讓客廳多些自然光。'],
  ],
  'ja-JP': [
    ['一白貪狼','次に勢いを増す星','生気','通路の荷物をよけましょう。'],
    ['二黒巨門','将来の生気・伝統名は病符','静穏','よく使う物は手の届く棚へ移しましょう。'],
    ['三碧禄存','口論に注意','口論','スピーカーを隣室との壁から離しましょう。'],
    ['四緑文曲','文昌・学業','文昌','机の向きを変えて画面の映り込みを抑えましょう。'],
    ['五黄廉貞','静けさを保つ','静穏','整理整頓し、大きな作業音を控えましょう。'],
    ['六白武曲','武曲・偏財','武曲','書類を手持ちの引き出しにまとめましょう。'],
    ['七赤破軍','衰退と消耗','退気','割れ物を机の端から離しましょう。'],
    ['八白左輔','退気・余財','余財','使わない物を整理しましょう。'],
    ['九紫右弼','今が盛りの星','旺気','カーテンを開けて居間に自然光を取り入れましょう。'],
  ],
};

export function flyingStarInfo(starNum: number, lang: Lang) {
  if (!Number.isInteger(starNum) || starNum < 1 || starNum > 9) throw new RangeError('Star 1?9');
  const [name, phase, role, tip] = starText[lang][starNum - 1];
  const polarity = (['auspicious','caution','caution','auspicious','caution','auspicious','caution','neutral','auspicious'] as const)[starNum - 1];
  return { name, element: '水土木木土金金土火'[starNum - 1], phase, role, polarity, tip };
}

export function annualSectors(year: number) {
  const yearGanZhi = Solar.fromYmd(year, 6, 15).getLunar().getYearInGanZhi();
  const branch = '子丑寅卯辰巳午未申酉戌亥'.indexOf(yearGanZhi[1]);
  const taiSui = ['N','NE','NE','E','SE','SE','S','SW','SW','W','NW','NW'][branch];
  const suiPo = compassOrder[(compassOrder.indexOf(taiSui) + 4) % 8];
  // Every fourth branch belongs to the same trio.
  const sanSha = ['S','E','N','W'][branch % 4];
  const locate = (n: number) => flight.find(d => star(year, d) === n)!;
  return { yearGanZhi, taiSui, suiPo, sanSha, wealthJoy: [9,1,6].map(locate),
    wenchang: locate(4), caution: [5,2].map(locate) };
}

const activities = {
  bed: [['安床','安床','寝台の設置']],
  renovate: [['修造','修造','改修'],['动土','動土','着工'],['修饰垣墙','修飾垣牆','塀の手入れ']],
  move: [['入宅','入宅','入居'],['移徙','移徙','引っ越し']],
};
export type HomePurpose = keyof typeof activities;

export function findHomeAuspiciousDates(purpose: HomePurpose, lang: Lang, startDate = new Date(), days = 30) {
  const dates = [];
  const locale = lang === 'zh-CN' ? 0 : lang === 'zh-TW' ? 1 : 2;
  const localDay = new Date(startDate.getTime() + 8 * 3600000);
  for (let i = 0; i < Math.floor(days) && dates.length < 5; i++, localDay.setUTCDate(localDay.getUTCDate() + 1)) {
    const solar = Solar.fromYmd(localDay.getUTCFullYear(), localDay.getUTCMonth() + 1, localDay.getUTCDate());
    const lunar = solar.getLunar();
    const officer = lunar.getZhiXing();
    if (officer === '破' || lunar.getDayJi().includes('诸事不宜')) continue;
    const allYi = lunar.getDayYi();
    const yi = activities[purpose].filter(([key]) => allYi.includes(key)).map(row => row[locale]);
    if (!yi.length) continue;
    const officers = ['建除满平定执破危成收开闭','建除滿平定執破危成收開閉','建除満平定執破危成納開閉'];
    const zhiXing = officers[locale][officers[0].indexOf(officer)];
    const month = lunar.getMonth();
    const lunarText = locale === 2
      ? '旧暦' + (month < 0 ? '閏' : '') + Math.abs(month) + '月' + lunar.getDay() + '日'
      : (lunar.getMonthInChinese() + '月' + lunar.getDayInChinese()).replace(/闰|腊/g, c => locale ? (c === '闰' ? '閏' : '臘') : c);
    const clash = lunar.getDayChongDesc();
    const sha = lunar.getDaySha().replace('东', locale ? '東' : '东');
    const chongSha = locale === 2 ? '冲 ' + clash.slice(1, 3) + '・煞 ' + sha
      : (locale ? '沖' + clash.replace('龙','龍').replace('马','馬').replace('鸡','雞').replace('猪','豬') : '冲' + clash) + ' 煞' + sha;
    dates.push({ date: solar.toYmd(), ganZhi: lunar.getDayInGanZhi(), lunarText, zhiXing, chongSha, yi });
  }
  return dates;
}
