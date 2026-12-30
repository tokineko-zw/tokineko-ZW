export interface FactIssue {
  domain: 'liuyao' | 'bazi' | 'ziwei';
  code: string;
  severity: 'error' | 'warning';
  expected?: string;
  found?: string;
  message: string;
}
export interface FactVerificationResult {
  ok: boolean;
  issues: FactIssue[];
  correctionHint: string;
}
export interface LiuyaoFacts {
  time: { month: string; day: string; empty?: string };
  chart: {
    name: string;
    nextName: string;
    rows: readonly { i?: number; moving: boolean; empty?: boolean; broken?: boolean; branch?: string }[];
  };
}
export interface BaziFacts {
  yearPillar: string;
  monthPillar: string;
  dayPillar: string;
  hourPillar: string;
  dayMaster: string;
  strengthLabel?: 'strong' | 'weak' | 'balanced';
  favorableElements?: string[];
  unfavorableElements?: string[];
  tenGods?: unknown;
  shenSha?: unknown;
}
export interface ZiweiFacts {
  mingPalaceBranch?: string;
  mingMainStars?: string[];
  bodyPalaceName?: string;
  palaces?: { name: string; branch?: string; mainStars: string[];
    mutagens?: { star: string; type: '禄'|'权'|'科'|'忌'|'祿'|'權' }[] }[];
  natalMutagens?: { star: string; type: string }[];
}

type Locale = 'zh-CN' | 'zh-TW' | 'ja-JP';
export function formatCorrectionPrompt(result: Pick<FactVerificationResult, 'issues'>, lang: Locale) {
  if (!result.issues.length) return '';
  const prefix = {
    'zh-CN': '请按原盘纠正以下事实（误写 → 正确），重新生成完整 JSON。',
    'zh-TW': '請按原盤修正以下事實（誤寫 → 正確），重新產生完整 JSON。',
    'ja-JP': '元の盤に従って次の誤りを訂正し（誤 → 正）、JSON 全体を再生成してください。',
  }[lang];
  return [prefix, ...result.issues.slice(0, 10).map(i => i.code + ' ' + i.found + ' → ' + i.expected)].join('\n');
}

const variants: Record<string, string> = {};
for (const pair of '動动 發发 発发 變变 変变 應应 與与 為为 爲为 無无 靜静 時时 宮宫 於于 屬属 風风 澤泽 沢泽 復复 師师 臨临 謙谦 歸归 帰归 過过 豐丰 豊丰 恆恒 壯壮 節节 濟济 済济 隨随 兌兑 剝剥 頤颐 損损 賁贲 蠱蛊 晉晋 離离 觀观 観观 渙涣 漸渐 訟讼 機机 陽阳 陰阴 貞贞 貪贪 門门 殺杀 軍军 雙双 強强 祿禄 權权 権权 財财 遷迁'.split(' ')) {
  variants[pair[0]] = pair[1];
}
function normalize(s: string) {
  return s.normalize('NFKC').replace(/[ \t*「」【】《》"'“”]/g, '').replace(/./g, c => variants[c] ?? c);
}
function prose(value: unknown): string {
  if (typeof value === 'string') {
    if (/^\s*[\[{]/.test(value)) {
      try { return prose(JSON.parse(value)); } catch { /* Plain prose with brackets */ }
    }
    return normalize(value);
  }
  if (!value || typeof value !== 'object') return '';
  return Object.entries(value).map(([key, v]) => normalize(key) + ':' + prose(v)).join('\n');
}
function checker(domain: FactIssue['domain']) {
  const issues: FactIssue[] = [];
  function check(code: string, expected: string | undefined, found: string) {
    if (!expected || normalize(expected) === normalize(found)) return;
    issues.push({ domain, code, severity: 'error', expected, found, message: code + ' 与原盘不符' });
  }
  function finish(): FactVerificationResult {
    return { ok: !issues.some(i => i.severity === 'error'), issues,
      correctionHint: formatCorrectionPrompt({ issues }, 'zh-CN') };
  }
  return { check, finish };
}

const stem = '[甲乙丙丁戊己庚辛壬癸]';
const branch = '[子丑寅卯辰巳午未申酉戌亥]';
const pair = stem + branch;
const link = '(?:は|が|为|是|在|位于|落在|乃|=|:|の|属于|坐于)?';
const position = '第?([初一二三四五六上1-6])爻';
const positions = '初二三四五上';
function index(p: string) {
  return positions.indexOf(p) >= 0 ? positions.indexOf(p) : '一二三四五六'.indexOf(p) >= 0
    ? '一二三四五六'.indexOf(p) : Number(p) - 1;
}

export function verifyLiuyaoReadingFacts({ chart, time }: LiuyaoFacts, reportText: unknown) {
  const text = prose(reportText);
  const { check, finish } = checker('liuyao');
  // The first two characters identify the trigrams. Restrict matches to explicit names.
  const name = '(?:乾为天|坤为地|震为雷|坎为水|兑为泽|艮为山|离为火|巽为风|[天地雷水泽山火风]{2}(?:明夷|归妹|小过|大壮|既济|大过|大畜|噬嗑|未济|大有|中孚|家人|小畜|无妄|同人|[复师临谦升泰豫解丰恒比屯节蹇井需萃随困咸革夬剥颐蒙损贲蛊晋睽旅鼎观益涣渐否讼履遯姤]))';
  for (const [, label, found] of text.matchAll(new RegExp('(本卦|原卦|变卦|之卦)' + link + '(' + name + ')', 'g'))) {
    check(label, /本|原/.test(label) ? chart.name : chart.nextName, found);
  }
  for (const [, label, found] of text.matchAll(new RegExp('(本卦|原卦|变卦|之卦)' + link + '([乾坤震坎兑艮离巽])卦', 'g'))) {
    const expected = /本|原/.test(label) ? chart.name : chart.nextName;
    if (normalize(expected) !== found && !normalize(expected).startsWith(found + '为')) check(label, expected, found + '卦');
  }
  // Consume each declaration once so 丙寅月甲辰日 cannot also match 月甲辰.
  const dates = new RegExp(
    '(月建|月柱|月令|日辰|日柱|月|日)' + link + '(' + pair + ')|(' + pair + ')(月|日)', 'g',
  );
  for (const [, prefix, after, before, suffix] of text.matchAll(dates)) {
    const label = prefix || suffix;
    check(label, label[0] === '月' ? time.month : time.day, after || before);
  }
  const rows = chart.rows;
  const moving = rows.flatMap((r, i) => r.moving ? [positions[r.i ?? i] + '爻'] : []);
  function movement(p: string) {
    const line = positions[index(p)] + '爻';
    if (!moving.includes(line)) check('动爻', moving.join('、') || '静卦', line);
  }
  const active = '(?:が|は|为|是|の|正在|为本卦)?(?:发动|动(?!かない|かず|きません)|变爻)';
  for (const [, p] of text.matchAll(new RegExp(position + active, 'g'))) movement(p);
  for (const [, p] of text.matchAll(new RegExp('(?:动爻|变爻)' + link + position, 'g'))) movement(p);
  for (const [, p] of text.matchAll(new RegExp('(?:动爻|变爻)' + link + '第?([初一二三四五六上1-6])(?:位|$|[。,.、])', 'gm'))) movement(p);
  const affirmative = text.replace(/(?:没有|无|未见|不存在|并无|不含)(?:任何)?[动变]爻/g, '');
  if (!moving.length && /(?:有|出现|存在)(?:[一二三四五六1-6][个条]?)?[动变]爻|[动变]爻(?:发动|出现|があります|あり|がある|[为是:][子兄父妻官世应])/.test(affirmative)) {
    check('动爻', '静卦', '有动爻');
  }
  if (moving.length && /(?:本卦为静卦|没有动爻|无动爻|动爻なし)/.test(text)) {
    check('动爻', moving.join('、'), '静卦');
  }
  for (const [, p, neg, label] of text.matchAll(new RegExp(position + '(?:は|が|为|是|逢|临|落入|处于|值|属|遇)?(不逢|不为|非|不|未)?(空亡|旬空|月破)', 'g'))) {
    const row = rows.find((r, i) => (r.i ?? i) === index(p));
    const actual = label === '月破' ? row?.broken : row?.empty;
    if (actual !== undefined) check(p + '爻', actual ? label : '非' + label, neg ? '非' + label : label);
  }
  for (const [, label, p] of text.matchAll(new RegExp('(空亡|旬空|月破)' + link + position, 'g'))) {
    const row = rows.find((r, i) => (r.i ?? i) === index(p));
    if ((label === '月破' ? row?.broken : row?.empty) === false) check(p + '爻', '非' + label, label);
  }
  const branches = '子丑寅卯辰巳午未申酉戌亥';
  const month = branches.indexOf(time.month[1]);
  if (month >= 0) {
    for (const [, found] of text.matchAll(new RegExp('月破(?:为|是|在|:|は)(' + branch + ')', 'g'))) {
      check('月破', branches[(month + 6) % 12], found);
    }
  }
  for (const [, found] of text.matchAll(new RegExp('(?:空亡|旬空)' + link + '(' + branch + '[、,]?' + branch + ')', 'g'))) {
    const claimed = found.replace(/[、,]/, '');
    if (claimed.split('').reverse().join('') !== time.empty) check('空亡', time.empty, claimed);
  }
  return finish();
}

export function verifyBaziFacts(facts: BaziFacts, text: string) {
  const { check, finish } = checker('bazi');
  const fields = { 年柱: facts.yearPillar, 月柱: facts.monthPillar, 日柱: facts.dayPillar,
    时柱: facts.hourPillar, 日主: facts.dayMaster };
  const s = prose(text);
  const expectedStrength = facts.strengthLabel === 'strong' ? '身强' : facts.strengthLabel === 'weak' ? '身弱' : '';
  for (const [, claim] of s.matchAll(/(?<!非|不|不是|并非|若|假如|是否)(身[强旺弱衰])(?!或身|[?？])/g)) {
    if (expectedStrength && /强|旺/.test(claim) !== (expectedStrength === '身强')) check('旺衰', expectedStrength, claim);
  }
  const elements: Record<string,string> = { wood:'木', fire:'火', earth:'土', metal:'金', water:'水' };
  for (const [, label, list] of s.matchAll(/(喜用神|用神|忌神)[为是:は]([木火土金水](?:[、,和与]?[木火土金水])*)/g)) {
    const opposite = label === '忌神' ? facts.favorableElements : facts.unfavorableElements;
    for (const el of list.match(/[木火土金水]/g) ?? []) {
      if (opposite?.some(x => (elements[x] ?? x) === el)) check(label, label === '忌神' ? '喜用' + el : '忌' + el, el);
    }
  }
  for (const [label, expected] of Object.entries(fields)) {
    for (const [, found] of s.matchAll(new RegExp(label + link + '(' + (label === '日主' ? stem : pair) + ')', 'g'))) {
      check(label, expected, found);
    }
  }
  return finish();
}

export function verifyZiweiFacts(facts: ZiweiFacts, text: string) {
  const { check, finish } = checker('ziwei');
  const ming = facts.palaces?.find(p => normalize(p.name) === '命宫');
  const stars = facts.mingMainStars ?? ming?.mainStars;
  const s = prose(text);
  for (const [, found] of s.matchAll(new RegExp('命宫' + link + '(' + branch + ')', 'g'))) {
    check('命宫', facts.mingPalaceBranch ?? ming?.branch, found);
  }
  const star = '(?:紫微|天机|太阳|武曲|天同|廉贞|天府|太阴|贪狼|巨门|天相|天梁|七杀|破军)';
  const clean = (name: string) => normalize(name).replace(/星$/, '');
  const other = new RegExp('(官禄|财帛|夫妻|迁移|福德)宫[的の]?主星' + link + '((?:' + star + '星?[、,和与と・]?)+)', 'g');
  for (const [, name, list] of s.matchAll(other)) {
    const actual = facts.palaces?.find(p => normalize(p.name).replace(/宫$/, '') === name)?.mainStars;
    if (actual) for (const [found] of list.matchAll(new RegExp(star, 'g'))) {
      if (!actual.some(x => clean(x) === found)) check(name + '宫主星', actual.join('、') || '无主星', found);
    }
  }
  for (const [, name, type] of s.matchAll(/本命(?:的|の)?([\u3400-\u9fff]{2})星?化([禄权科忌])/g)) {
    const actual = facts.natalMutagens?.find(m => normalize(m.type).replace(/^化/, '') === type);
    if (actual) check('本命化' + type, clean(actual.star), name);
    else {
      const byStar = facts.natalMutagens?.find(m => clean(m.star) === name);
      if (byStar) check('本命' + name, byStar.type.replace(/^化/, ''), type);
    }
  }
  if (stars) {
    for (const [, list] of s.matchAll(new RegExp('命宫[的の]?主星' + link + '((?:' + star + '星?[、,和与と・]?)+)', 'g'))) {
      for (const [found] of list.matchAll(new RegExp(star, 'g'))) {
        if (!stars.some(starName => normalize(starName).replace(/星$/, '') === found)) check('命宫主星', stars.join('、') || '无主星', found);
      }
    }
  }
  return finish();
}
