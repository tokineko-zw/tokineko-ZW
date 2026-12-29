import { Solar } from 'lunar-javascript';

export type Line = 6 | 7 | 8 | 9;
export const moving = (n: Line) => n === 6 || n === 9;
export function toss() {
  const faces = Array.from(crypto.getRandomValues(new Uint8Array(3)), (b) => b & 1);
  return { faces, line: (6 + faces.reduce((sum, n) => sum + n, 0)) as Line };
}

// Bit zero is the bottom line. Rows are upper trigrams, columns lower.
const names = [
  '坤為地 地雷復 地水師 地澤臨 地山謙 地火明夷 地風升 地天泰',
  '雷地豫 震為雷 雷水解 雷澤歸妹 雷山小過 雷火豐 雷風恆 雷天大壯',
  '水地比 水雷屯 坎為水 水澤節 水山蹇 水火既濟 水風井 水天需',
  '澤地萃 澤雷隨 澤水困 兌為澤 澤山咸 澤火革 澤風大過 澤天夬',
  '山地剝 山雷頤 山水蒙 山澤損 艮為山 山火賁 山風蠱 山天大畜',
  '火地晉 火雷噬嗑 火水未濟 火澤睽 火山旅 離為火 火風鼎 火天大有',
  '風地觀 風雷益 風水渙 風澤中孚 風山漸 風火家人 巽為風 風天小畜',
  '天地否 天雷無妄 天水訟 天澤履 天山遯 天火同人 天風姤 乾為天',
].flatMap((row) => row.split(' '));
const trigrams = '坤震坎兌艮離巽乾';
const elements = '木火土金水';
const branches = '子丑寅卯辰巳午未申酉戌亥';
const stems = ['乙癸', '庚庚', '戊戊', '丁丁', '丙丙', '己己', '辛辛', '甲壬'];
const assigned = [
  '未巳卯丑亥酉',
  '子寅辰午申戌',
  '寅辰午申戌子',
  '巳卯丑亥酉未',
  '辰午申戌子寅',
  '卯丑亥酉未巳',
  '丑亥酉未巳卯',
  '子寅辰午申戌',
];
const gods = ['青龍', '朱雀', '勾陳', '螣蛇', '白虎', '玄武'];
const kin = ['兄弟', '子孫', '妻財', '官鬼', '父母'];

// Five successive changes, then wandering soul and returning soul.
const masks = [0, 1, 3, 7, 15, 31, 23, 16];
export function palace(bits: number) {
  for (const [step, mask] of masks.entries()) {
    const root = bits ^ mask;
    const id = root & 7;
    if (id !== root >> 3) continue;
    const self = [5, 0, 1, 2, 3, 4, 3, 2][step];
    return { root, self, other: (self + 3) % 6, name: trigrams[id], element: '土木水金土火木金'[id] };
  }
  throw new RangeError('Invalid hexagram');
}

export function calendar(at: Date) {
  // lunar-javascript expects a wall clock in UTC+8. Day boundary is midnight.
  const d = new Date(at.getTime() + 8 * 3600000);
  const lunar = Solar.fromYmdHms(
    d.getUTCFullYear(),
    d.getUTCMonth() + 1,
    d.getUTCDate(),
    d.getUTCHours(),
    d.getUTCMinutes(),
    d.getUTCSeconds(),
  ).getLunar();
  return {
    year: lunar.getYearInGanZhiExact(),
    hour: lunar.getEightChar().getTime(),
    month: lunar.getMonthInGanZhiExact(),
    day: lunar.getDayInGanZhi(),
    empty: lunar.getEightChar().getDayXunKong(),
  };
}

// Positive distance follows the generating cycle. A distance of two controls.
export function elementRelation(a: string, b: string) {
  return (elements.indexOf(b) - elements.indexOf(a) + 5) % 5;
}

export function cast(lines: Line[], time: Pick<ReturnType<typeof calendar>, 'month'|'day'|'empty'>) {
  if (lines.length !== 6 || lines.some((n) => ![6, 7, 8, 9].includes(n))) throw new RangeError('Invalid lines');
  const bits = lines.reduce<number>((n, v, i) => n | ((v & 1) << i), 0);
  const changed = lines.reduce<number>((n, v, i) => (moving(v) ? n ^ (1 << i) : n), bits);
  const house = palace(bits);
  const first = [0, 0, 1, 1, 2, 3, 4, 4, 5, 5]['甲乙丙丁戊己庚辛壬癸'.indexOf(time.day[0])];
  function lineAt(hex: number, i: number) {
    const id = i < 3 ? hex & 7 : hex >> 3;
    const branch = assigned[id][i];
    const element = '水土木木土火火土金金土水'[branches.indexOf(branch)];
    const relation = kin[elementRelation(house.element, element)];
    return { yang: !!(hex & (1 << i)), branch, stem: stems[id][i < 3 ? 0 : 1], element, relation };
  }
  const base = lines.map((_, i) => lineAt(bits, i));
  const rows = base.map((line, i) => {
    const hidden = lineAt(house.root, i);
    return {
      ...line,
      i,
      god: gods[(first + i) % 6],
      role: i === house.self ? '世' : i === house.other ? '應' : '',
      empty: time.empty.includes(line.branch),
      broken: Math.abs(branches.indexOf(line.branch) - branches.indexOf(time.month[1])) === 6,
      hidden: base.some((b) => b.relation === hidden.relation) ? null : hidden,
      next: lineAt(changed, i),
      moving: moving(lines[i]),
    };
  });
  return { bits, changed, name: names[bits], nextName: names[changed], house, rows };
}
