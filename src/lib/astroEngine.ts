import { chartBoundary } from './chartBoundary';
import { compatibilityIndex, pairInsights } from './compatInsights';
import { annualReading, monthReading, palaceReading } from './chartReadings';
import { astro } from 'iztro';
import { Solar } from 'lunar-javascript';
import type { Lang } from './i18n';
import { birthSolarTime } from './birthDate';
import type { TrueSolarResult } from './locations';
import {
  analyzeDayMasterStrength,
  BRANCH_ELEMENT,
  getHiddenStemsWithTenGod,
  getNaYinByGanZhi,
  getTenGod,
  getTwelveStage,
  getXunKongByGanZhi,
  STEM_ELEMENT,
  type DayMasterStrengthResult,
} from './baziProCalc';
import {
  analyzeChartShenShaFull,
  computeColumnShenSha,
  type ChartShenShaSummaryItem,
  type ExtendedShenShaContext,
} from './shenShaEngine';

export type ElementKey = 'wood' | 'fire' | 'earth' | 'metal' | 'water';
export type RelationType = 'romantic' | 'friendship' | 'family' | 'situationship' | 'marriage' | 'business';

export type LateZiRule = 'current' | 'forward';
export type ZiweiSchool = 'default' | 'zhongzhou';
export type LeapMonthRule = 'split15' | 'prev';

export interface BirthInput {
  name: string;
  gender: 'female' | 'male';
  calendar: 'solar' | 'lunar';
  date: string; // YYYY-MM-DD
  isLeapMonth?: boolean;
  hour: number;
  minute: number;
  regionId: string;
  city: string;
  unknownTime?: boolean;
  lateZiRule?: LateZiRule;
  ziweiSchool?: ZiweiSchool;
  leapMonthRule?: LeapMonthRule;
  applyChinaDst?: boolean;
  occurrence?: 'earlier' | 'later';
}

export interface ChartRuleMeta {
  unknownTime: boolean;
  dstDeducted: boolean;
  lateZiRule: LateZiRule;
  lateZiLabel: string;
  ziweiSchool: ZiweiSchool;
  ziweiSchoolLabel: string;
  leapMonthRule: LeapMonthRule;
  leapMonthLabel: string;
  ageSystemLabel: string;
}

export interface PillarItem {
  gan: string;
  zhi: string;
  ganElement: ElementKey;
  zhiElement: ElementKey;
  tenGod: string;
  hiddenStems: { gan: string; tenGod: string }[];
  naYin: string;
  lifeStage: string;
  selfSeat: string;
  xunKong: string;
  pillarShenSha: string[];
}

export interface ExtraPillarItem extends PillarItem {
  key: 'taiYuan' | 'mingGong' | 'shenGong';
  label: string;
}

export interface LiuYueItem {
  monthLabel: string;
  jieQiHint: string;
  ganZhi: string;
  gan: string;
  zhi: string;
  tenGod: string;
  zhiTenGod: string;
  lifeStage: string;
  selfSeat: string;
  naYin: string;
  xunKong: string;
  hiddenStems: { gan: string; tenGod: string }[];
  shenSha: string[];
}

export interface LiuNianItem {
  year: number;
  age: number;
  ganZhi: string;
  gan: string;
  zhi: string;
  tenGod: string;
  zhiTenGod: string;
  lifeStage: string;
  selfSeat: string;
  naYin: string;
  xunKong: string;
  hiddenStems: { gan: string; tenGod: string }[];
  shenSha: string[];
  liuYue: LiuYueItem[];
}

export interface DaYunItem {
  startYear: number;
  endYear: number;
  startAge: number;
  ganZhi: string;
  gan: string;
  zhi: string;
  tenGod: string;
  zhiTenGod: string;
  lifeStage: string;
  selfSeat: string;
  naYin: string;
  xunKong: string;
  hiddenStems: { gan: string; tenGod: string }[];
  shenSha: string[];
  liuNian: LiuNianItem[];
}

export interface SolarTermsInfo {
  boundary?: ReturnType<typeof chartBoundary>;
  prevJie: string;
  nextJie: string;
  startYunText: string;
  genderLabel: string;
}

export interface ZiweiStar {
  name: string;
  type?: string;
  brightness?: string;
  mutagen?: string;
}

export interface ZiweiPalaceData {
  index: number;
  name: string;
  earthlyBranch: string;
  heavenlyStem: string;
  isBodyPalace: boolean;
  isOriginalPalace?: boolean;
  decadalRange: string;
  majorStars: ZiweiStar[];
  minorStars: ZiweiStar[];
  keyAdjStars: string[];
  allAdjStars?: string[];
  changsheng12?: string;
  boshi12?: string;
  ages?: number[];
  decadalName?: string;
  yearlyName?: string;
  decadalStars?: string[];
  yearlyStars?: string[];
}

export interface YearlyForecast {
  year: number;
  ganZhi: string;
  ziweiBranch: string;
  mutagens: { type: '祿' | '權' | '科' | '忌'; star: string }[];
  fortuneText: string;
  careerText: string;
  loveText: string;
  adviceText: string;
}

export interface FullChartResult {
  input: BirthInput;
  trueSolar: TrueSolarResult;
  solarDateText: string;
  lunarDateText: string;
  bazi: {
    pillars: [PillarItem, PillarItem, PillarItem, PillarItem];
    sanHuan: ExtraPillarItem[];
    solarTerms: SolarTermsInfo;
    strength: DayMasterStrengthResult;
    dayMaster: string;
    dayMasterElement: ElementKey;
    elementCounts: Record<ElementKey, number>;
    elementSummary: string;
    elementPercents: Record<ElementKey, number>;
    dominantElement: ElementKey;
    lackingElement: ElementKey;
    xunKong: string;
    shenSha: string[];
    shenShaFull: ChartShenShaSummaryItem[];
    shenShaCatalogTotal: number;
    interactions: string[];
    daYun: DaYunItem[];
  };
  ziwei: {
    fiveElementsClass: string;
    soul: string;
    body: string;
    palaces: ZiweiPalaceData[];
    lifePalaceIndex: number;
    decadalIndex?: number;
    yearlyIndex?: number;
    curYear?: number;
    decadalStemBranch: string;
    decadalMutagens: string[];
    yearlyStemBranch: string;
    yearlyMutagens: string[];
  };
  ruleMeta: ChartRuleMeta;
  juniorReading: {
    overviewLead: string;
    keywords: string[];
    corePortrait: string;
    careerWealth: string;
    loveRelations: string;
    elementAndStars: string;
    timingRhythm: string;
    bottleneck: string;
    yearlyHint: string;
    synergyNote: string;
  };
  forecasts: YearlyForecast[];
}

export interface CompatibilityResult {
  chartA: FullChartResult;
  chartB: FullChartResult;
  relationType: RelationType;
  score: number;
  elementComplement: Record<ElementKey, number>;
  highlights: string[];
  freeSummary: string;
  freeInsights: ReturnType<typeof pairInsights>;
  fullChapters: { title: string; content: string }[];
}

const GAN_EL: Record<string, ElementKey> = {
  甲: 'wood', 乙: 'wood', 丙: 'fire', 丁: 'fire', 戊: 'earth',
  己: 'earth', 庚: 'metal', 辛: 'metal', 壬: 'water', 癸: 'water',
};

const ZHI_EL: Record<string, ElementKey> = {
  子: 'water', 丑: 'earth', 寅: 'wood', 卯: 'wood', 辰: 'earth', 巳: 'fire',
  午: 'fire', 未: 'earth', 申: 'metal', 酉: 'metal', 戌: 'earth', 亥: 'water',
};

const TERM_MAP: Record<Lang, Record<string, string>> = {
  'zh-CN': {},
  'zh-TW': {
    劫财: '劫財', 伤官: '傷官', 偏财: '偏財', 正财: '正財', 七杀: '七殺',
    长生: '長生', 冠带: '冠帶', 临官: '臨官', 绝: '絕', 养: '養',
    天乙贵人: '天乙貴人', 太极贵人: '太極貴人', 文昌贵人: '文昌貴人', 驿马: '驛馬', 华盖: '華蓋', 将星: '將星', 禄神: '祿神',
    红鸾: '紅鸞', 天喜: '天喜', 天德贵人: '天德貴人', 月德贵人: '月德貴人', 国印贵人: '國印貴人',
    天官贵人: '天官貴人', 十干学堂: '十干學堂', 福星贵人: '福星貴人', 三奇贵人: '三奇貴人', 帝座: '帝座',
  },
  'ja-JP': {
    比肩: '比肩', 劫财: '劫財', 食神: '食神', 伤官: '傷官',
    偏财: '偏財', 正财: '正財', 七杀: '偏官', 正官: '正官',
    偏印: '偏印', 正印: '印綬',
    长生: '長生', 沐浴: '沐浴', 冠带: '冠帯', 临官: '建禄',
    帝旺: '帝旺', 衰: '衰', 病: '病', 死: '死',
    墓: '墓', 绝: '絶', 胎: '胎', 养: '養',
    天乙贵人: '天乙貴人', 太极贵人: '太極貴人', 文昌贵人: '文昌貴人', 桃花: '咸池',
    驿马: '駅馬', 华盖: '華蓋', 羊刃: '羊刃', 将星: '将星', 禄神: '禄神',
    红鸾: '紅鸞', 天喜: '天喜', 天德贵人: '天徳貴人', 月德贵人: '月徳貴人', 国印贵人: '国印貴人',
    天官贵人: '天官貴人', 十干学堂: '十干学堂', 福星贵人: '福星貴人', 三奇贵人: '三奇貴人', 帝座: '帝座',
  },
};

const NAYIN_S2T: Record<string, string> = {
  头: '頭', 剑: '劍', 锋: '鋒', 涧: '澗', 长: '長', 杨: '楊',
  炉: '爐', 灯: '燈', 雳: '靂', 驿: '驛', 蜡: '蠟', 钗: '釵', 钏: '釧',
};

function locTerm(term: string, lang: Lang): string {
  return TERM_MAP[lang]?.[term] || term;
}

function locNaYin(naYin: string, lang: Lang): string {
  if (lang !== 'zh-TW') return naYin;
  return naYin
    .split('')
    .map((ch) => NAYIN_S2T[ch] || ch)
    .join('');
}

function hourToTimeIndex(hour: number): number {
  if (hour >= 23) return 12;
  if (hour < 1) return 0;
  return Math.floor((hour + 1) / 2);
}

const KEY_ADJ_REGEX = /(红鸾|紅鸞|天喜|天姚|咸池|孤辰|寡宿|天刑|华盖|華蓋|紅艶|紅艷|红艳|天哭|天虚|天虛|龙池|龍池|凤阁|鳳閣|解神|恩光|天贵|天貴|三台|八座|阴煞|陰煞|天空|旬空|截空|天官|天福|天巫)/;

export function analyzeInteractions(gans: string[], zhis: string[], lang: Lang): string[] {
  const res: string[] = [];
  const zhTw = lang === 'zh-TW';
  const ja = lang === 'ja-JP';
  const ganHe: [string, string, string][] = [
    ['甲', '己', '土'], ['乙', '庚', '金'], ['丙', '辛', '水'], ['丁', '壬', '木'], ['戊', '癸', '火'],
  ];
  for (const [a, b] of ganHe) {
    if (gans.includes(a) && gans.includes(b)) {
      res.push(ja ? `干合 ${a}${b}` : `${a}${b}相合`);
    }
  }
  const zhiChong: [string, string][] = [['子', '午'], ['丑', '未'], ['寅', '申'], ['卯', '酉'], ['辰', '戌'], ['巳', '亥']];
  for (const [a, b] of zhiChong) {
    if (zhis.includes(a) && zhis.includes(b)) {
      res.push(ja ? `${a}${b}冲` : zhTw ? `${a}${b}相沖` : `${a}${b}相冲`);
    }
  }
  const zhiHe: [string, string][] = [['子', '丑'], ['寅', '亥'], ['卯', '戌'], ['辰', '酉'], ['巳', '申'], ['午', '未']];
  for (const [a, b] of zhiHe) {
    if (zhis.includes(a) && zhis.includes(b)) {
      res.push(ja ? `${a}${b}支合` : `${a}${b}六合`);
    }
  }
  const sanHui: [string, string, string, string][] = [
    ['寅', '卯', '辰', '木'], ['巳', '午', '未', '火'], ['申', '酉', '戌', '金'], ['亥', '子', '丑', '水'],
  ];
  const seasonBranches = new Set<string>();
  for (const [a, b, c, el] of sanHui) {
    if (zhis.includes(a) && zhis.includes(b) && zhis.includes(c)) {
      seasonBranches.add(a).add(b).add(c);
      res.push(`${a}${b}${c}${zhTw ? '三會' : '三会'}${el}局`);
    }
  }
  const sanHe: [string, string, string, string][] = [
    ['申', '子', '辰', '水'], ['寅', '午', '戌', '火'], ['亥', '卯', '未', '木'], ['巳', '酉', '丑', '金'],
  ];
  for (const [a, b, c, el] of sanHe) {
    if (zhis.includes(a) && zhis.includes(b) && zhis.includes(c)) {
      if ([a, b, c].some(branch => seasonBranches.has(branch))) continue;
      res.push(`${a}${b}${c}三合${el}局`);
    }
  }
  return res;
}

function analyzeShenSha(
  dayGan: string,
  yearGan: string,
  yearZhi: string,
  monthZhi: string,
  dayZhi: string,
  allGans: string[],
  allZhis: string[],
  lang: Lang
): string[] {
  const found = new Set<string>();
  const checkZhi = (name: string, targets: string[]) => {
    for (const z of targets) {
      if (allZhis.includes(z)) found.add(`${locTerm(name, lang)}`);
    }
  };
  const checkGan = (name: string, targets: string[]) => {
    for (const g of targets) {
      if (allGans.includes(g)) found.add(`${locTerm(name, lang)}`);
    }
  };

  const tianYi: Record<string, string[]> = {
    甲: ['丑', '未'], 戊: ['丑', '未'], 庚: ['丑', '未'], 乙: ['子', '申'], 己: ['子', '申'],
    丙: ['亥', '酉'], 丁: ['亥', '酉'], 壬: ['卯', '巳'], 癸: ['卯', '巳'], 辛: ['午', '寅'],
  };
  const wenChang: Record<string, string[]> = {
    甲: ['巳'], 乙: ['午'], 丙: ['申'], 丁: ['酉'], 戊: ['申'],
    己: ['酉'], 庚: ['亥'], 辛: ['子'], 壬: ['寅'], 癸: ['卯'],
  };
  const luShen: Record<string, string[]> = {
    甲: ['寅'], 乙: ['卯'], 丙: ['巳'], 丁: ['午'], 戊: ['巳'],
    己: ['午'], 庚: ['申'], 辛: ['酉'], 壬: ['亥'], 癸: ['子'],
  };
  const taiJi: Record<string, string[]> = {
    甲: ['子', '午'], 乙: ['子', '午'], 丙: ['卯', '酉'], 丁: ['卯', '酉'],
    戊: ['辰', '戌', '丑', '未'], 己: ['辰', '戌', '丑', '未'],
    庚: ['寅', '亥'], 辛: ['寅', '亥'], 壬: ['巳', '申'], 癸: ['巳', '申'],
  };
  const guoYin: Record<string, string[]> = {
    甲: ['戌'], 乙: ['亥'], 丙: ['丑'], 丁: ['寅'], 戊: ['丑'],
    己: ['寅'], 庚: ['辰'], 辛: ['巳'], 壬: ['未'], 癸: ['申'],
  };
  const tianGuan: Record<string, string[]> = {
    甲: ['未'], 乙: ['辰'], 丙: ['巳'], 丁: ['酉'], 戊: ['戌'],
    己: ['卯'], 庚: ['亥'], 辛: ['申'], 壬: ['寅'], 癸: ['午'],
  };
  const xueTang: Record<string, string[]> = {
    甲: ['亥'], 乙: ['午'], 丙: ['寅'], 丁: ['酉'], 戊: ['寅'],
    己: ['酉'], 庚: ['巳'], 辛: ['子'], 壬: ['申'], 癸: ['卯'],
  };
  const fuXing: Record<string, string[]> = {
    甲: ['寅', '子'], 丙: ['寅', '子'], 乙: ['丑', '卯'], 癸: ['丑', '卯'],
    丁: ['亥'], 戊: ['申'], 己: ['未'], 庚: ['午'], 辛: ['巳'], 壬: ['辰'],
  };
  const diZuoByDayGan: Record<string, string[]> = {
    甲: ['卯'], 乙: ['寅'], 丙: ['午'], 丁: ['巳'], 戊: ['午'],
    己: ['巳'], 庚: ['酉'], 辛: ['申'], 壬: ['子'], 癸: ['亥'],
  };
  const tianDeByMonth: Record<string, string> = {
    寅: '丁', 卯: '申', 辰: '壬', 巳: '辛', 午: '亥', 未: '甲',
    申: '癸', 酉: '寅', 戌: '丙', 亥: '乙', 子: '巳', 丑: '庚',
  };
  const hongLuanByYear: Record<string, string> = {
    子: '卯', 丑: '寅', 寅: '丑', 卯: '子', 辰: '亥', 巳: '戌',
    午: '酉', 未: '申', 申: '未', 酉: '午', 戌: '巳', 亥: '辰',
  };
  const tianXiByYear: Record<string, string> = {
    子: '酉', 丑: '申', 寅: '未', 卯: '午', 辰: '巳', 巳: '辰',
    午: '卯', 未: '寅', 申: '丑', 酉: '子', 戌: '亥', 亥: '戌',
  };

  checkZhi('天乙贵人', tianYi[dayGan] || []);
  checkZhi('天官贵人', [...(tianGuan[dayGan] || []), ...(tianGuan[yearGan] || [])]);
  checkZhi('太极贵人', taiJi[dayGan] || []);
  checkZhi('十干学堂', [...(xueTang[dayGan] || []), ...(xueTang[yearGan] || [])]);
  checkZhi('福星贵人', [...(fuXing[dayGan] || []), ...(fuXing[yearGan] || [])]);
  checkZhi('文昌贵人', wenChang[dayGan] || []);
  checkZhi('禄神', luShen[dayGan] || []);
  checkZhi('国印贵人', [...(guoYin[dayGan] || []), ...(guoYin[yearGan] || [])]);
  checkZhi('帝座', diZuoByDayGan[dayGan] || []);

  // 三奇贵人: 天上三奇(甲戊庚) / 地下三奇(乙丙丁) / 人中三奇(壬癸辛)
  const ganSeq = allGans.join('');
  const hasSanQi =
    /甲戊庚|乙丙丁|壬癸辛/.test(ganSeq) ||
    (['甲', '戊', '庚'].every((g) => allGans.includes(g))) ||
    (['乙', '丙', '丁'].every((g) => allGans.includes(g))) ||
    (['壬', '癸', '辛'].every((g) => allGans.includes(g)));
  if (hasSanQi) {
    found.add(locTerm('三奇贵人', lang));
  }

  const tdTarget = tianDeByMonth[monthZhi];
  if (tdTarget && (allGans.includes(tdTarget) || allZhis.includes(tdTarget))) {
    found.add(locTerm('天德贵人', lang));
  }
  if ('寅午戌'.includes(monthZhi)) checkGan('月德贵人', ['丙']);
  if ('申子辰'.includes(monthZhi)) checkGan('月德贵人', ['壬']);
  if ('亥卯未'.includes(monthZhi)) checkGan('月德贵人', ['甲']);
  if ('巳酉丑'.includes(monthZhi)) checkGan('月德贵人', ['庚']);

  if (hongLuanByYear[yearZhi]) checkZhi('红鸾', [hongLuanByYear[yearZhi]]);
  if (tianXiByYear[yearZhi]) checkZhi('天喜', [tianXiByYear[yearZhi]]);

  const byGroup = (ref: string) => {
    if ('申子辰'.includes(ref)) {
      checkZhi('桃花', ['酉']); checkZhi('驿马', ['寅']); checkZhi('华盖', ['辰']); checkZhi('将星', ['子']);
    }
    if ('寅午戌'.includes(ref)) {
      checkZhi('桃花', ['卯']); checkZhi('驿马', ['申']); checkZhi('华盖', ['戌']); checkZhi('将星', ['午']);
    }
    if ('巳酉丑'.includes(ref)) {
      checkZhi('桃花', ['午']); checkZhi('驿马', ['亥']); checkZhi('华盖', ['丑']); checkZhi('将星', ['酉']);
    }
    if ('亥卯未'.includes(ref)) {
      checkZhi('桃花', ['子']); checkZhi('驿马', ['巳']); checkZhi('华盖', ['未']); checkZhi('将星', ['卯']);
    }
  };
  byGroup(yearZhi);
  byGroup(dayZhi);
  return Array.from(found);
}

// Shared with the offline cross-check so it uses the same civil/solar time split as the UI.
export function pillarClocks(input: BirthInput) {
  const trueSolar = birthSolarTime(input);
  const solarObj = Solar.fromYmdHms(trueSolar.year, trueSolar.month, trueSolar.day, trueSolar.hour, trueSolar.minute, 0);
  const lunarObj = solarObj.getLunar();
  const ec = lunarObj.getEightChar();
  // sect=2: 23:00-00:00 晚子時算當日日柱 (current); sect=1: 23:00 換次日日柱 (forward)
  ec.setSect(input.lateZiRule === 'forward' ? 1 : 2);

  // lunar-javascript stores solar terms in UTC+8. Undo the rounded local
  // solar correction before comparing instants. Day and hour stay local.
  const termDate = new Date(Date.UTC(trueSolar.year, trueSolar.month - 1, trueSolar.day,
    trueSolar.hour, trueSolar.minute - trueSolar.offsetMinutes - trueSolar.utcOffsetMinutes + 480));
  const termLunar = Solar.fromYmdHms(termDate.getUTCFullYear(), termDate.getUTCMonth() + 1,
    termDate.getUTCDate(), termDate.getUTCHours(), termDate.getUTCMinutes(), 0).getLunar();
  const terms = termLunar.getEightChar();
  return { trueSolar, solarObj, lunarObj, ec, termLunar, terms, birthInstant: termDate.getTime() - 480 * 60000 };
}

// Cache only inside this chart. Keep the public arrays enumerable for JSON reports.
function deferredList<T>(build: () => T[]) {
  let items: T[] | undefined;
  return () => items ??= build();
}

export function computeDualChart(input: BirthInput, lang: Lang): FullChartResult {
  const unknownTime = Boolean(input.unknownTime);
  const lateZiRule: LateZiRule = input.lateZiRule === 'forward' ? 'forward' : 'current';
  const ziweiSchool: ZiweiSchool = input.ziweiSchool === 'zhongzhou' ? 'zhongzhou' : 'default';
  const leapMonthRule: LeapMonthRule = input.leapMonthRule === 'prev' ? 'prev' : 'split15';
  const { trueSolar, solarObj, lunarObj, ec, termLunar, terms, birthInstant } = pillarClocks(input);
  // Palace calculations use the seasonal month and the local hour branch.
  const palaceClock = { ...terms, getTimeZhi: () => ec.getTimeZhi() };

  const buildHidden = (hGans: string[], hSS: string[]) =>
    hGans.map((g, i) => ({ gan: g, tenGod: locTerm(hSS[i] || '', lang) }));

  const extShenShaCtx: ExtendedShenShaContext = {
    yearGan: terms.getYearGan(),
    yearZhi: terms.getYearZhi(),
    monthGan: terms.getMonthGan(),
    monthZhi: terms.getMonthZhi(),
    dayGan: ec.getDayGan(),
    dayZhi: ec.getDayZhi(),
    timeGan: ec.getTimeGan(),
    timeZhi: ec.getTimeZhi(),
    gender: input.gender,
    yearNaYin: terms.getYearNaYin(),
    yearXunKong: terms.getYearXunKong(),
    dayXunKong: ec.getDayXunKong(),
    lang,
    unknownTime,
  };

  const dayMasterLabelText =
    lang === 'ja-JP'
      ? input.gender === 'male'
        ? '元男(日干)'
        : '元女(日干)'
      : input.gender === 'male'
        ? '元男'
        : '元女';

  const pillars: [PillarItem, PillarItem, PillarItem, PillarItem] = [
    {
      gan: terms.getYearGan(),
      zhi: terms.getYearZhi(),
      ganElement: GAN_EL[terms.getYearGan()] || 'wood',
      zhiElement: ZHI_EL[terms.getYearZhi()] || 'wood',
      tenGod: getTenGod(ec.getDayGan(), terms.getYearGan(), lang),
      hiddenStems: getHiddenStemsWithTenGod(ec.getDayGan(), terms.getYearZhi(), lang),
      naYin: locNaYin(terms.getYearNaYin(), lang),
      lifeStage: getTwelveStage(ec.getDayGan(), terms.getYearZhi(), lang),
      selfSeat: getTwelveStage(terms.getYearGan(), terms.getYearZhi(), lang),
      xunKong: terms.getYearXunKong(),
      pillarShenSha: computeColumnShenSha(terms.getYearGan(), terms.getYearZhi(), extShenShaCtx, 'year').map((s) => s.name),
    },
    {
      gan: terms.getMonthGan(),
      zhi: terms.getMonthZhi(),
      ganElement: GAN_EL[terms.getMonthGan()] || 'fire',
      zhiElement: ZHI_EL[terms.getMonthZhi()] || 'fire',
      tenGod: getTenGod(ec.getDayGan(), terms.getMonthGan(), lang),
      hiddenStems: getHiddenStemsWithTenGod(ec.getDayGan(), terms.getMonthZhi(), lang),
      naYin: locNaYin(terms.getMonthNaYin(), lang),
      lifeStage: getTwelveStage(ec.getDayGan(), terms.getMonthZhi(), lang),
      selfSeat: getTwelveStage(terms.getMonthGan(), terms.getMonthZhi(), lang),
      xunKong: terms.getMonthXunKong(),
      pillarShenSha: computeColumnShenSha(terms.getMonthGan(), terms.getMonthZhi(), extShenShaCtx, 'month').map((s) => s.name),
    },
    {
      gan: ec.getDayGan(),
      zhi: ec.getDayZhi(),
      ganElement: GAN_EL[ec.getDayGan()] || 'earth',
      zhiElement: ZHI_EL[ec.getDayZhi()] || 'earth',
      tenGod: dayMasterLabelText,
      hiddenStems: buildHidden(ec.getDayHideGan(), ec.getDayShiShenZhi()),
      naYin: locNaYin(ec.getDayNaYin(), lang),
      lifeStage: locTerm(ec.getDayDiShi(), lang),
      selfSeat: getTwelveStage(ec.getDayGan(), ec.getDayZhi(), lang),
      xunKong: ec.getDayXunKong(),
      pillarShenSha: computeColumnShenSha(ec.getDayGan(), ec.getDayZhi(), extShenShaCtx, 'day').map((s) => s.name),
    },
    {
      gan: ec.getTimeGan(),
      zhi: ec.getTimeZhi(),
      ganElement: GAN_EL[ec.getTimeGan()] || 'water',
      zhiElement: ZHI_EL[ec.getTimeZhi()] || 'water',
      tenGod: locTerm(ec.getTimeShiShenGan(), lang),
      hiddenStems: buildHidden(ec.getTimeHideGan(), ec.getTimeShiShenZhi()),
      naYin: locNaYin(ec.getTimeNaYin(), lang),
      lifeStage: locTerm(ec.getTimeDiShi(), lang),
      selfSeat: getTwelveStage(ec.getTimeGan(), ec.getTimeZhi(), lang),
      xunKong: ec.getTimeXunKong(),
      pillarShenSha: unknownTime
        ? []
        : computeColumnShenSha(ec.getTimeGan(), ec.getTimeZhi(), extShenShaCtx, 'time').map((s) => s.name),
    },
  ];

  const makeExtraPillar = (
    key: 'taiYuan' | 'mingGong' | 'shenGong',
    label: string,
    gz: string,
    rawNaYin: string
  ): ExtraPillarItem => {
    const g = gz.charAt(0);
    const z = gz.charAt(1);
    return {
      key,
      label,
      gan: g,
      zhi: z,
      ganElement: STEM_ELEMENT[g] || 'earth',
      zhiElement: BRANCH_ELEMENT[z] || 'earth',
      tenGod: getTenGod(ec.getDayGan(), g, lang),
      hiddenStems: getHiddenStemsWithTenGod(ec.getDayGan(), z, lang),
      naYin: locNaYin(rawNaYin, lang) || getNaYinByGanZhi(g, z, lang),
      lifeStage: getTwelveStage(ec.getDayGan(), z, lang),
      selfSeat: getTwelveStage(g, z, lang),
      xunKong: getXunKongByGanZhi(g, z),
      pillarShenSha: computeColumnShenSha(g, z, extShenShaCtx, 'extra').map((s) => s.name),
    };
  };

  const sanHuan: ExtraPillarItem[] = [
    makeExtraPillar('taiYuan', '胎元', terms.getTaiYuan(), terms.getTaiYuanNaYin()),
    makeExtraPillar('mingGong', lang === 'zh-CN' ? '命宫' : '命宮', palaceClock.getMingGong(), palaceClock.getMingGongNaYin()),
    makeExtraPillar('shenGong', lang === 'zh-CN' ? '身宫' : '身宮', palaceClock.getShenGong(), palaceClock.getShenGongNaYin()),
  ];

  const strength = analyzeDayMasterStrength(pillars, lang, unknownTime);

  const activePillars = unknownTime ? pillars.slice(0, 3) : pillars;
  const elementCounts: Record<ElementKey, number> = { wood: 0, fire: 0, earth: 0, metal: 0, water: 0 };
  activePillars.forEach((p) => {
    elementCounts[p.ganElement] += 1;
    elementCounts[p.zhiElement] += 1;
  });

  const elementPercents = strength.weightedScores;
  const sortedEls = (Object.keys(elementPercents) as ElementKey[]).sort((a, b) => elementPercents[b] - elementPercents[a]);
  const dominantElement = sortedEls[0];
  const lackingElement = sortedEls[sortedEls.length - 1];

  const gans = activePillars.map((p) => p.gan);
  const zhis = activePillars.map((p) => p.zhi);
  const interactions = analyzeInteractions(gans, zhis, lang);
  const legacyShenSha = analyzeShenSha(
    ec.getDayGan(),
    terms.getYearGan(),
    terms.getYearZhi(),
    terms.getMonthZhi(),
    ec.getDayZhi(),
    gans,
    zhis,
    lang
  );
  const fullShenShaReport = analyzeChartShenShaFull(pillars, extShenShaCtx);
  const shenSha = Array.from(new Set([...legacyShenSha, ...fullShenShaReport.coreNames]));

  const yun = terms.getYun(input.gender === 'male' ? 1 : 0);
  const prevJieObj = termLunar.getPrevJie();
  const nextJieObj = termLunar.getNextJie();
  const startYunText =
    lang === 'ja-JP'
      ? `出生後 ${yun.getStartYear()}年${yun.getStartMonth()}ヶ月${yun.getStartDay()}日で立運`
      : lang === 'zh-CN'
        ? `出生后 ${yun.getStartYear()}年${yun.getStartMonth()}个月${yun.getStartDay()}天 起运`
        : `出生後 ${yun.getStartYear()}年${yun.getStartMonth()}個月${yun.getStartDay()}天 起運`;

  const solarTerms: SolarTermsInfo = {
    boundary: chartBoundary(trueSolar.unroundedMinutes ?? trueSolar.hour * 60 + trueSolar.minute,
      birthInstant, [prevJieObj, nextJieObj].filter(Boolean).map(jie =>
        Date.parse(jie.getSolar().toYmdHms().replace(' ', 'T') + '+08:00')), unknownTime),
    prevJie: prevJieObj ? `${prevJieObj.getName()} ${prevJieObj.getSolar().toYmdHms().slice(0, 16)} UTC+8` : '—',
    nextJie: nextJieObj ? `${nextJieObj.getName()} ${nextJieObj.getSolar().toYmdHms().slice(0, 16)} UTC+8` : '—',
    startYunText,
    genderLabel: input.gender === 'male' ? '乾造' : '坤造',
  };

  const LIU_YUE_JIEQI = ['立春', '驚蟄', '清明', '立夏', '芒種', '小暑', '立秋', '白露', '寒露', '立冬', '大雪', '小寒'];
  const LIU_YUE_JIEQI_CN = ['立春', '惊蛰', '清明', '立夏', '芒种', '小暑', '立秋', '白露', '寒露', '立冬', '大雪', '小寒'];

  const daYun: DaYunItem[] = yun
    .getDaYun(9)
    .filter((dy) => dy.getGanZhi())
    .slice(0, 8)
    .map((dy) => {
      const gz = dy.getGanZhi();
      const g = gz.charAt(0);
      const z = gz.charAt(1);
      const hidden = getHiddenStemsWithTenGod(ec.getDayGan(), z, lang);
      const yearsForCycle = deferredList<LiuNianItem>(() => (dy.getLiuNian() || []).map((ln) => {
        const lnGz = ln.getGanZhi();
        const lg = lnGz.charAt(0);
        const lz = lnGz.charAt(1);
        const lnHidden = getHiddenStemsWithTenGod(ec.getDayGan(), lz, lang);
        const monthsForYear = deferredList<LiuYueItem>(() => (ln.getLiuYue() || []).map((lm, mIdx) => {
          const lmGz = lm.getGanZhi();
          const mg = lmGz.charAt(0);
          const mz = lmGz.charAt(1);
          const lmHidden = getHiddenStemsWithTenGod(ec.getDayGan(), mz, lang);
          return {
            monthLabel: `${lm.getMonthInChinese()}月`,
            jieQiHint: (lang === 'zh-CN' ? LIU_YUE_JIEQI_CN : LIU_YUE_JIEQI)[mIdx] || '',
            ganZhi: lmGz,
            gan: mg,
            zhi: mz,
            tenGod: getTenGod(ec.getDayGan(), mg, lang),
            zhiTenGod: lmHidden[0]?.tenGod || '—',
            lifeStage: getTwelveStage(ec.getDayGan(), mz, lang),
            selfSeat: getTwelveStage(mg, mz, lang),
            naYin: getNaYinByGanZhi(mg, mz, lang),
            xunKong: getXunKongByGanZhi(mg, mz),
            hiddenStems: lmHidden,
            shenSha: computeColumnShenSha(mg, mz, extShenShaCtx, 'transit').map((s) => s.name),
          };
        }));
        return {
          year: ln.getYear(),
          age: ln.getAge(),
          ganZhi: lnGz,
          gan: lg,
          zhi: lz,
          tenGod: getTenGod(ec.getDayGan(), lg, lang),
          zhiTenGod: lnHidden[0]?.tenGod || '—',
          lifeStage: getTwelveStage(ec.getDayGan(), lz, lang),
          selfSeat: getTwelveStage(lg, lz, lang),
          naYin: getNaYinByGanZhi(lg, lz, lang),
          xunKong: getXunKongByGanZhi(lg, lz),
          hiddenStems: lnHidden,
          shenSha: computeColumnShenSha(lg, lz, extShenShaCtx, 'transit').map((s) => s.name),
          get liuYue() { return monthsForYear(); },
        };
      }));
      return {
        startYear: dy.getStartYear(),
        endYear: dy.getEndYear(),
        startAge: dy.getStartAge(),
        ganZhi: gz,
        gan: g,
        zhi: z,
        tenGod: getTenGod(ec.getDayGan(), g, lang),
        zhiTenGod: hidden[0]?.tenGod || '—',
        lifeStage: getTwelveStage(ec.getDayGan(), z, lang),
        selfSeat: getTwelveStage(g, z, lang),
        naYin: getNaYinByGanZhi(g, z, lang),
        xunKong: getXunKongByGanZhi(g, z),
        hiddenStems: hidden,
        shenSha: computeColumnShenSha(g, z, extShenShaCtx, 'transit').map((s) => s.name),
        get liuNian() { return yearsForCycle(); },
      };
    });

  // Ziwei Dou Shu via iztro with explicit isolated school / leap-month / late-Zi configuration
  const timeIndex = hourToTimeIndex(trueSolar.hour);
  const astrolabe = astro.withOptions({
    type: 'solar',
    dateStr: `${trueSolar.year}-${trueSolar.month}-${trueSolar.day}`,
    timeIndex,
    gender: input.gender,
    fixLeap: leapMonthRule !== 'prev',
    language: lang,
    config: {
      algorithm: ziweiSchool,
      dayDivide: lateZiRule,
    },
  });
  const curYear = new Date().getFullYear();
  const curHoroscope = astrolabe.horoscope(`${curYear}-06-15`, timeIndex);

  const ruleMeta: ChartRuleMeta = {
    unknownTime,
    dstDeducted: trueSolar.dstDeducted,
    lateZiRule,
    lateZiLabel:
      lang === 'ja-JP'
        ? lateZiRule === 'forward'
          ? '晩子時（23時）で日柱切替'
          : '晩子時（23時）は当日扱い'
        : lang === 'zh-CN'
          ? lateZiRule === 'forward'
            ? '晚子时（23:00）换次日柱'
            : '晚子时（23:00）不换日柱'
          : lateZiRule === 'forward'
            ? '晚子時（23:00）換次日柱'
            : '晚子時（23:00）不換日柱',
    ziweiSchool,
    ziweiSchoolLabel:
      lang === 'ja-JP'
        ? ziweiSchool === 'zhongzhou'
          ? '中州派・四化体系'
          : '通行全書・三合四化体系'
        : lang === 'zh-CN'
          ? ziweiSchool === 'zhongzhou'
            ? '中州派安星与四化'
            : '通行全书三合四化'
          : ziweiSchool === 'zhongzhou'
            ? '中州派安星與四化'
            : '通行全書三合四化',
    leapMonthRule,
    leapMonthLabel:
      lang === 'ja-JP'
        ? leapMonthRule === 'prev'
          ? '閏月は一律前月扱い'
          : '閏月15日境界（前半前月・後半翌月）'
        : lang === 'zh-CN'
          ? leapMonthRule === 'prev'
            ? '闰月一律算上月'
            : '闰月十五日为界（前算上月、后算下月）'
          : leapMonthRule === 'prev'
            ? '閏月一律算上月'
            : '閏月十五日為界（前算上月、後算下月）',
    ageSystemLabel:
      lang === 'ja-JP'
        ? '全盤年齢は伝統の数え年（虚歳）表記'
        : lang === 'zh-CN'
          ? '全盘年龄采用传统虚岁'
          : '全盤年齡採用傳統虛歲',
  };

  const palaces: ZiweiPalaceData[] = astrolabe.palaces.map((p, idx) => ({
    index: idx,
    name: p.name,
    earthlyBranch: p.earthlyBranch,
    heavenlyStem: p.heavenlyStem,
    isBodyPalace: Boolean(p.isBodyPalace),
    isOriginalPalace: Boolean(p.isOriginalPalace),
    decadalRange: p.decadal?.range ? `${p.decadal.range[0]}–${p.decadal.range[1]}` : '',
    majorStars: (p.majorStars || []).map((s) => ({
      name: s.name,
      type: s.type || 'major',
      brightness: s.brightness || undefined,
      mutagen: s.mutagen || undefined,
    })),
    minorStars: (p.minorStars || []).map((s) => ({
      name: s.name,
      type: s.type || undefined,
      brightness: s.brightness || undefined,
      mutagen: s.mutagen || undefined,
    })),
    keyAdjStars: (p.adjectiveStars || []).filter((s) => KEY_ADJ_REGEX.test(s.name)).map((s) => s.name),
    allAdjStars: (p.adjectiveStars || []).map((s) => s.name),
    changsheng12: p.changsheng12 || undefined,
    boshi12: p.boshi12 || undefined,
    ages: Array.isArray(p.ages) ? p.ages.slice(0, 6) : undefined,
    decadalName: curHoroscope.decadal?.palaceNames?.[idx],
    yearlyName: curHoroscope.yearly?.palaceNames?.[idx],
    decadalStars: (curHoroscope.decadal?.stars?.[idx] || []).map((s) => s.name),
    yearlyStars: (curHoroscope.yearly?.stars?.[idx] || []).map((s) => s.name),
  }));

  const lifePalaceIndex = Math.max(
    0,
    palaces.findIndex((p) => /^(命[宫宮])/.test(p.name))
  );
  const lifePalace = palaces[lifePalaceIndex];
  const spousePalace = palaces.find((p) => /夫妻/.test(p.name)) || palaces[(lifePalaceIndex + 10) % 12];
  const careerPalace = palaces.find((p) => /官[禄祿]/.test(p.name)) || palaces[(lifePalaceIndex + 4) % 12];
  const wealthPalace = palaces.find((p) => /[财財]帛/.test(p.name)) || palaces[(lifePalaceIndex + 8) % 12];
  const bodyPalace = palaces.find((p) => p.isBodyPalace) || lifePalace;

  const emptyLifeFallback = lang === 'ja-JP' ? '空宮（対宮借星）' : lang === 'zh-CN' ? '空宫借星' : '空宮借星';

  const lifeStarsText = lifePalace.majorStars.map((s) => s.name).join('、') || emptyLifeFallback;

  const dayEl = pillars[2].ganElement;
  const elNameMap: Record<Lang, Record<ElementKey, string>> = {
    'zh-TW': { wood: '木', fire: '火', earth: '土', metal: '金', water: '水' },
    'zh-CN': { wood: '木', fire: '火', earth: '土', metal: '金', water: '水' },
    'ja-JP': { wood: '木', fire: '火', earth: '土', metal: '金', water: '水' },
  };
  const tiedNames = (key: ElementKey) => sortedEls
    .filter(el => elementPercents[el] === elementPercents[key])
    .map(el => elNameMap[lang][el]).join('、');
  const domName = tiedNames(dominantElement);
  const high = domName + '（' + elementPercents[dominantElement] + '%）';
  const low = tiedNames(lackingElement) + '（' + elementPercents[lackingElement] + '%）';
  const elementSummary = lang === 'ja-JP'
    ? `五行の加重割合は${high}が最も高く、${low}が最も低くなっています。割合が低くても、補う必要があるとは限りません。`
    : lang === 'zh-CN'
      ? `五行加权后，${high}占比最高，${low}占比最低。占比低不代表一定要补。`
      : `五行加權後，${high}占比最高，${low}占比最低。占比低不代表一定要補。`;
  const dayNaYin = pillars[2].naYin;
  const currentDaYun = daYun.find((d) => curYear >= d.startYear && curYear <= d.endYear);
  const daYunText = currentDaYun
    ? `${currentDaYun.ganZhi}（${currentDaYun.startYear}–${currentDaYun.endYear}）`
    : '—';
  const hasQiSha = activePillars.some((p) => p.tenGod.includes('殺') || p.tenGod.includes('杀') || p.tenGod.includes('偏官'));

  // Build plain-language ShenSha & Ten-God cultural gloss tailored to this specific chart
  const starGlosses: string[] = [];
  if (shenSha.some((s) => s.includes('華蓋') || s.includes('华盖'))) {
    starGlosses.push(
      lang === 'ja-JP'
        ? '「華蓋」は美意識と独りの静かな時間で整う気質'
        : lang === 'zh-CN'
          ? '盘带「华盖」并非孤僻，而是审美敏锐、需要独处充电的静气'
          : '盤帶「華蓋」並非孤僻，而是審美敏銳、需要獨處充電的靜氣'
    );
  }
  if (shenSha.some((s) => s.includes('太極') || s.includes('太极'))) {
    starGlosses.push(
      lang === 'ja-JP'
        ? '「太極貴人」は物事の本質を深く探究する洞察力'
        : lang === 'zh-CN'
          ? '「太极贵人」代表遇事爱追问本质的悟性与人文好奇心'
          : '「太極貴人」代表遇事愛追問本質的悟性與人文好奇心'
    );
  }
  if (shenSha.some((s) => s.includes('天乙'))) {
    starGlosses.push(
      lang === 'ja-JP'
        ? '「天乙貴人」は節目で助け手が現れやすい穏やかな縁'
        : lang === 'zh-CN'
          ? '「天乙贵人」象征关键转折处容易遇上提点或雪中送炭的良缘'
          : '「天乙貴人」象徵關鍵轉折處容易遇上提點或雪中送炭的良緣'
    );
  }
  if (hasQiSha) {
    starGlosses.push(
      lang === 'ja-JP'
        ? '四柱に「偏官（七殺）」があり、決断力と境界線をはっきり引く推進力が備わります'
        : lang === 'zh-CN'
          ? '四柱见「七杀」不必紧张，它代表果断扛事的推进力与清晰边界，宜用创作或学习来化压力为动能'
          : '四柱見「七殺」不必緊張，它代表果斷扛事的推進力與清晰邊界，宜用創作或學習來化壓力為動能'
    );
  }
  if (shenSha.some((s) => s.includes('驛馬') || s.includes('驿马') || s.includes('駅馬'))) {
    starGlosses.push(
      lang === 'ja-JP'
        ? '「駅馬」は環境を変えたり外へ動くほど視野が開くサイン'
        : lang === 'zh-CN'
          ? '「驿马」寓意越走出去交流、跨城或拓宽眼界越容易激活机遇'
          : '「驛馬」寓意越走出去交流、跨城或拓寬眼界越容易激活機遇'
    );
  }
  if (shenSha.some((s) => s.includes('文昌'))) {
    starGlosses.push(
      lang === 'ja-JP'
        ? '「文昌貴人」は言葉・企画・学びを形にする知性の追い風'
        : lang === 'zh-CN'
          ? '「文昌贵人」助益表达、文字整理与专业深耕'
          : '「文昌貴人」助益表達、文字整理與專業深耕'
    );
  }

  const glossSentence =
    starGlosses.length > 0
      ? starGlosses.slice(0, 2).join(lang === 'ja-JP' ? '。また' : '；') + '。'
      : lang === 'ja-JP'
        ? '目立った偏りが少ない素直な配置で、日々の積み重ねがそのまま実力になります。'
        : lang === 'zh-CN'
          ? '原局神煞布局清简平和，重在靠日常积累与稳定节奏走出自己的路。'
          : '原局神煞布局清簡平和，重在靠日常積累與穩定節奏走出自己的路。';

  const yearlyHint = unknownTime
    ? lang === 'ja-JP' ? '出生時刻が不明のため、年・月・日の三柱で計算しています。'
      : lang === 'zh-CN' ? '出生时间不详，只按年、月、日三柱估算。' : '出生時間不詳，只按年、月、日三柱估算。'
    : lang === 'ja-JP' ? '大運は約10年の区切り、流年はその中の1年です。下の表で期間を選べます。'
      : lang === 'zh-CN' ? '大运通常看十年，流年看其中一年。可以在下方切换年份。' : '大運通常看十年，流年看其中一年。可以在下方切換年份。';
  const annual = currentDaYun?.liuNian.find(item => item.year === curYear);
  const timingRhythm = unknownTime ? yearlyHint : !annual
    ? lang === 'ja-JP' ? `${curYear}年は表示範囲外です。` : lang === 'zh-CN' ? `${curYear} 年不在本表列出的大运范围内。` : `${curYear} 年不在本表列出的大運範圍內。`
    : lang === 'ja-JP' ? `${curYear}年は大運「${daYunText}」の中の「${annual.ganZhi}」の年です。`
      : lang === 'zh-CN' ? `${curYear} 年在${daYunText}大运内，这一年的干支是${annual.ganZhi}。大运看较长的阶段，流年只看这一年。`
      : `${curYear} 年在${daYunText}大運內，這一年的干支是${annual.ganZhi}。大運看較長的階段，流年只看這一年。`;

  const dayLabel = ec.getDayGan() + elNameMap[lang][dayEl];
  const overviewLead = lang === 'ja-JP'
    ? `生まれた日の天干が日主です。あなたの日主は「${dayLabel}」。日柱の干支を組み合わせた納音は「${dayNaYin}」です。`
    : lang === 'zh-CN'
      ? `你的日主是「${dayLabel}」，看的是出生日的天干。日柱的纳音是「${dayNaYin}」，要把当天的天干和地支合起来看。两者的五行可以不同。`
      : `你的日主是「${dayLabel}」，看的是出生日的天干。日柱的納音是「${dayNaYin}」，要把當天的天干和地支合起來看。兩者的五行可以不同。`;
  const keywordLabels = lang === 'ja-JP' ? ['日干', '命宮', '身宮']
    : lang === 'zh-CN' ? ['日主', '命宫', '身宫落'] : ['日主', '命宮', '身宮落'];
  const juniorReading = {
    overviewLead: unknownTime ? yearlyHint + overviewLead : overviewLead,
    keywords: unknownTime ? [dayLabel] : [
      `${keywordLabels[0]} ${dayLabel}`,
      `${keywordLabels[1]} ${lifeStarsText}`,
      `${keywordLabels[2]} ${bodyPalace.name}`,
      astrolabe.fiveElementsClass,
      ...shenSha.slice(0, 1),
    ],
    ...monthReading(pillars[2].gan, pillars[1].gan, lang),
    careerWealth: unknownTime ? yearlyHint : palaceReading(careerPalace, 'work', lang) + '\n' + palaceReading(wealthPalace, 'money', lang),
    loveRelations: unknownTime ? yearlyHint : palaceReading(spousePalace, 'relationship', lang),
    elementAndStars: elementSummary + glossSentence,
    timingRhythm,
    yearlyHint,
    synergyNote: unknownTime ? yearlyHint : lang === 'ja-JP'
      ? `八字の「${strength.levelLabel}」は日主を支える五行の割合（${strength.samePartyPct}%）から見た分類です。紫微の星は仕事や人間関係を振り返るヒントとしてお読みください。`
      : lang === 'zh-CN'
        ? `八字里的「${strength.levelLabel}」指的是盘中生助日主的五行占比（${strength.samePartyPct}%），不能用来衡量个人能力。紫微的星曜解读可以对照自己的工作和相处经历来读。`
        : `八字裡的「${strength.levelLabel}」指的是盤中生助日主的五行占比（${strength.samePartyPct}%），不能用來衡量個人能力。紫微的星曜解讀可以對照自己的工作和相處經驗來讀。`,
  };

  // 3-year horoscope starting from current year
  const years = [curYear, curYear + 1, curYear + 2];
  const siHuaOrder: ('祿' | '權' | '科' | '忌')[] = ['祿', '權', '科', '忌'];

  const forecastsForChart = deferredList<YearlyForecast>(() => years.map((yr) => {
    const gz = Solar.fromYmd(yr, 6, 15).getLunar().getYearInGanZhiExact();
    const hObj = yr === curYear ? curHoroscope : astrolabe.horoscope(`${yr}-06-15`, timeIndex);
    const rawMutagens = hObj.yearly?.mutagen || [];
    const mutagens = siHuaOrder.map((type, i) => ({ type, star: rawMutagens[i] || '—' }));
    const yBranch = `${hObj.yearly?.heavenlyStem || ''}${hObj.yearly?.earthlyBranch || ''}`;

    return {
      year: yr, ganZhi: gz, ziweiBranch: yBranch, mutagens,
      ...annualReading(pillars[2].gan, yr, gz, lang),
    };
  }));

  return {
    input,
    trueSolar,
    solarDateText: unknownTime
      ? `${solarObj.toYmd()} (${lang === 'ja-JP' ? '時刻未定' : lang === 'zh-CN' ? '时辰未知' : '時辰未知'})`
      : `${solarObj.toYmd()} ${String(trueSolar.hour).padStart(2, '0')}:${String(trueSolar.minute).padStart(2, '0')}`,
    lunarDateText: lunarObj.toString(),
    ruleMeta,
    bazi: {
      pillars,
      sanHuan,
      solarTerms,
      strength,
      dayMaster: ec.getDayGan(),
      dayMasterElement: dayEl,
      elementCounts,
      elementSummary,
      elementPercents,
      dominantElement,
      lackingElement,
      xunKong: ec.getDayXunKong(),
      shenSha,
      shenShaFull: fullShenShaReport.summary,
      shenShaCatalogTotal: fullShenShaReport.totalCatalogCount,
      interactions,
      daYun,
    },
    ziwei: {
      fiveElementsClass: astrolabe.fiveElementsClass,
      soul: astrolabe.soul,
      body: astrolabe.body,
      palaces,
      lifePalaceIndex,
      decadalIndex: typeof curHoroscope.decadal?.index === 'number' ? curHoroscope.decadal.index : undefined,
      yearlyIndex: typeof curHoroscope.yearly?.index === 'number' ? curHoroscope.yearly.index : undefined,
      curYear,
      decadalStemBranch: `${curHoroscope.decadal?.heavenlyStem || ''}${curHoroscope.decadal?.earthlyBranch || ''}`,
      decadalMutagens: curHoroscope.decadal?.mutagen || [],
      yearlyStemBranch: `${curHoroscope.yearly?.heavenlyStem || ''}${curHoroscope.yearly?.earthlyBranch || ''}`,
      yearlyMutagens: curHoroscope.yearly?.mutagen || [],
    },
    juniorReading,
    get forecasts() { return forecastsForChart(); },
  };
}

const GENERATES: Record<ElementKey, ElementKey> = {
  wood: 'fire', fire: 'earth', earth: 'metal', metal: 'water', water: 'wood',
};

const CONTROLS: Record<ElementKey, ElementKey> = {
  wood: 'earth', earth: 'water', water: 'fire', fire: 'metal', metal: 'wood',
};

function getNaYinElement(naYin: string): ElementKey | null {
  if (/木/.test(naYin)) return 'wood';
  if (/火/.test(naYin)) return 'fire';
  if (/土/.test(naYin)) return 'earth';
  if (/金/.test(naYin)) return 'metal';
  if (/水/.test(naYin)) return 'water';
  return null;
}

export type PartialCompatibility = Pick<CompatibilityResult, 'chartA' | 'chartB' | 'relationType'> & { score: null };

export function needsBirthReview(chart: FullChartResult): boolean {
  return chart.trueSolar.status !== 'valid' || chart.trueSolar.locationMatch !== 'city';
}

export function computeCompatibility(
  inputA: BirthInput,
  inputB: BirthInput,
  relationType: RelationType,
  lang: Lang
): CompatibilityResult | PartialCompatibility {
  return compareCharts(computeDualChart(inputA, lang), computeDualChart(inputB, lang), relationType, lang);
}

export function compareCharts(chartA: FullChartResult, chartB: FullChartResult, relationType: RelationType, lang: Lang): CompatibilityResult | PartialCompatibility {
  const inputA = chartA.input;
  const inputB = chartB.input;
  // The scoring model uses hour branches and Ziwei palaces. Never score a noon placeholder.
  if (inputA.unknownTime || inputB.unknownTime || needsBirthReview(chartA) || needsBirthReview(chartB)) {
    return { chartA, chartB, relationType, score: null };
  }

  const dmA = chartA.bazi.dayMaster;
  const dmB = chartB.bazi.dayMaster;
  const elA = chartA.bazi.dayMasterElement;
  const elB = chartB.bazi.dayMasterElement;

  const yearZhiA = chartA.bazi.pillars[0].zhi;
  const yearZhiB = chartB.bazi.pillars[0].zhi;
  const monthZhiA = chartA.bazi.pillars[1].zhi;
  const monthZhiB = chartB.bazi.pillars[1].zhi;
  const dayZhiA = chartA.bazi.pillars[2].zhi;
  const dayZhiB = chartB.bazi.pillars[2].zhi;
  const hourZhiA = chartA.bazi.pillars[3].zhi;
  const hourZhiB = chartB.bazi.pillars[3].zhi;

  const ganHePairs = ['甲己', '己甲', '乙庚', '庚乙', '丙辛', '辛丙', '丁壬', '壬丁', '戊癸', '癸戊'];
  const ganChongPairs = ['甲庚', '庚甲', '乙辛', '辛乙', '丙壬', '壬丙', '丁癸', '癸丁'];
  const liuHe = ['子丑', '丑子', '寅亥', '亥寅', '卯戌', '戌卯', '辰酉', '酉辰', '巳申', '申巳', '午未', '未午'];
  const sanHe = [
    '申子', '子申', '子辰', '辰子', '申辰', '辰申',
    '寅午', '午寅', '午戌', '戌午', '寅戌', '戌寅',
    '亥卯', '卯亥', '卯未', '未卯', '亥未', '未亥',
    '巳酉', '酉巳', '酉丑', '丑酉', '巳丑', '丑巳',
  ];
  const liuChong = ['子午', '午子', '丑未', '未丑', '寅申', '申寅', '卯酉', '酉卯', '辰戌', '戌辰', '巳亥', '亥巳'];
  const liuHai = ['子未', '未子', '丑午', '午丑', '寅巳', '巳寅', '卯辰', '辰卯', '申亥', '亥申', '酉戌', '戌酉'];
  const xingPairs = ['子卯', '卯子', '寅巳', '巳寅', '巳申', '申巳', '丑戌', '戌丑', '戌未', '未戌', '辰辰', '午午', '酉酉', '亥亥'];

  const isGanHe = ganHePairs.includes(`${dmA}${dmB}`);
  const isGanChong = ganChongPairs.includes(`${dmA}${dmB}`);
  const isGenerates = GENERATES[elA] === elB || GENERATES[elB] === elA;
  const isSameEl = elA === elB;
  const isControls = !isGanHe && (CONTROLS[elA] === elB || CONTROLS[elB] === elA);

  const isYearHe = liuHe.includes(`${yearZhiA}${yearZhiB}`);
  const isYearSanHe = sanHe.includes(`${yearZhiA}${yearZhiB}`);
  const isYearChong = liuChong.includes(`${yearZhiA}${yearZhiB}`);
  const isYearHai = liuHai.includes(`${yearZhiA}${yearZhiB}`);

  const isMonthHe = liuHe.includes(`${monthZhiA}${monthZhiB}`);
  const isMonthSanHe = sanHe.includes(`${monthZhiA}${monthZhiB}`);
  const isMonthChong = liuChong.includes(`${monthZhiA}${monthZhiB}`);
  const isMonthHai = liuHai.includes(`${monthZhiA}${monthZhiB}`);

  const isDayHe = liuHe.includes(`${dayZhiA}${dayZhiB}`);
  const isDaySanHe = sanHe.includes(`${dayZhiA}${dayZhiB}`);
  const isDayChong = liuChong.includes(`${dayZhiA}${dayZhiB}`);
  const isDayHai = liuHai.includes(`${dayZhiA}${dayZhiB}`);
  const isDayXing = xingPairs.includes(`${dayZhiA}${dayZhiB}`);

  const isHourHe = liuHe.includes(`${hourZhiA}${hourZhiB}`);
  const isHourSanHe = sanHe.includes(`${hourZhiA}${hourZhiB}`);
  const isHourChong = liuChong.includes(`${hourZhiA}${hourZhiB}`);
  const isHourHai = liuHai.includes(`${hourZhiA}${hourZhiB}`);

  // Element complementarity + favorable-element mutual nourishment (喜用互補 vs 偏枯疊加)
  const elementComplement: Record<ElementKey, number> = { wood: 0, fire: 0, earth: 0, metal: 0, water: 0 };
  let compBonus = 0;
  let sharedLackingCount = 0;
  (Object.keys(elementComplement) as ElementKey[]).forEach((el) => {
    const cA = chartA.bazi.elementCounts[el];
    const cB = chartB.bazi.elementCounts[el];
    elementComplement[el] = (chartA.bazi.elementPercents[el] + chartB.bazi.elementPercents[el]) / 2;
    if ((cA === 0 && cB >= 2) || (cB === 0 && cA >= 2)) {
      compBonus += 6;
    } else if (cA === 0 && cB === 0) {
      sharedLackingCount += 1;
    }
  });
  // Extra classical XiYong (喜用神) mutual nourishment bonus
  const favA = new Set(chartA.bazi.strength.favorableElements || []);
  const favB = new Set(chartB.bazi.strength.favorableElements || []);
  // Compatibility points historically use visible counts. Keep them independent of display rounding.
  const mostVisible = ({ bazi }: FullChartResult) =>
    (Object.keys(bazi.elementCounts) as ElementKey[]).sort((a, b) => bazi.elementCounts[b] - bazi.elementCounts[a])[0];
  const visibleA = mostVisible(chartA);
  const visibleB = mostVisible(chartB);
  if (favA.has(visibleB)) compBonus += 5;
  if (favB.has(visibleA)) compBonus += 5;
  if (favA.has(elB)) compBonus += 3;
  if (favB.has(elA)) compBonus += 3;
  const imbalancePenalty =
    (sharedLackingCount >= 1 && visibleA === visibleB ? 5 : 0) +
    (sharedLackingCount >= 2 ? 4 : 0);

  // Day-Pillar NaYin element resonance (納音五行微調，讓分數分布細膩且具古典依據)
  const nyElA = getNaYinElement(chartA.bazi.pillars[2].naYin);
  const nyElB = getNaYinElement(chartB.bazi.pillars[2].naYin);
  let naYinDelta = 0;
  if (nyElA && nyElB) {
    if (GENERATES[nyElA] === nyElB || GENERATES[nyElB] === nyElA) naYinDelta = 4;
    else if (nyElA === nyElB) naYinDelta = 2;
    else if (CONTROLS[nyElA] === nyElB || CONTROLS[nyElB] === nyElA) naYinDelta = -4;
  }

  // Ziwei Palace star resonance (主星同氣或機月同梁/紫府相呼應)
  const ziweiLifeStarsA = new Set(chartA.ziwei.palaces[chartA.ziwei.lifePalaceIndex].majorStars.map((s) => s.name));
  const ziweiLifeStarsB = new Set(chartB.ziwei.palaces[chartB.ziwei.lifePalaceIndex].majorStars.map((s) => s.name));
  const ziweiSpouseStarsA = new Set(
    (chartA.ziwei.palaces.find((p) => /夫妻/.test(p.name))?.majorStars || []).map((s) => s.name)
  );
  const ziweiSpouseStarsB = new Set(
    (chartB.ziwei.palaces.find((p) => /夫妻/.test(p.name))?.majorStars || []).map((s) => s.name)
  );
  let ziweiBonus = 0;
  for (const s of ziweiLifeStarsA) {
    if (ziweiSpouseStarsB.has(s)) ziweiBonus += 4;
    if (ziweiLifeStarsB.has(s)) ziweiBonus += 2;
  }
  for (const s of ziweiLifeStarsB) {
    if (ziweiSpouseStarsA.has(s)) ziweiBonus += 4;
  }
  ziweiBonus = Math.min(8, ziweiBonus);

  // Scenario-specific classical scoring weights (calibrated for full, expressive 50-100% range)
  const highlights: string[] = [];
  let score = 68;

  if (relationType === 'romantic') {
    score = 67 + naYinDelta + ziweiBonus - imbalancePenalty;
    if (isGanHe) {
      score += 17;
      highlights.push(lang === 'ja-JP' ? `日干干合（${dmA}×${dmB}）` : `日主天干五合（${dmA}${dmB}相合）`);
    } else if (isGenerates) {
      score += 11;
      highlights.push(lang === 'ja-JP' ? '日干五行相生' : lang === 'zh-CN' ? '日主相生・情意流通' : '日主相生・情意流通');
    } else if (isSameEl) {
      score += 6;
      highlights.push(lang === 'ja-JP' ? '同気共鳴' : lang === 'zh-CN' ? '同气比和・默契自然' : '同氣比和・默契自然');
    } else if (isGanChong) {
      score -= 9;
      highlights.push(lang === 'ja-JP' ? `日干相冲（${dmA}×${dmB}）・刺激と衝突が交錯` : lang === 'zh-CN' ? `日主天干相冲（${dmA}${dmB}）・脾性锋芒碰撞` : `日主天干相沖（${dmA}${dmB}）・脾性鋒芒碰撞`);
    } else if (isControls) {
      score -= 6;
    }

    if (isDayHe) {
      score += 14;
      highlights.push(lang === 'ja-JP' ? `日支六合（${dayZhiA}×${dayZhiB}）` : lang === 'zh-CN' ? `夫妻宫日支六合（${dayZhiA}${dayZhiB}）` : `夫妻宮日支六合（${dayZhiA}${dayZhiB}）`);
    } else if (isDaySanHe) {
      score += 9;
      highlights.push(lang === 'ja-JP' ? `日支の三合のうち二支（${dayZhiA}×${dayZhiB}）` : lang === 'zh-CN' ? `夫妻宫日支三合组内两支（${dayZhiA}${dayZhiB}）` : `夫妻宮日支三合組內兩支（${dayZhiA}${dayZhiB}）`);
    } else if (isDayChong) {
      score -= 12;
      highlights.push(lang === 'ja-JP' ? `日支相冲（${dayZhiA}×${dayZhiB}）` : lang === 'zh-CN' ? `日支${dayZhiA}${dayZhiB}相冲・情感张力强` : `日支${dayZhiA}${dayZhiB}相沖・情感張力強`);
    } else if (isDayHai || isDayXing) {
      score -= 7;
    }

    if (isMonthHe || isMonthSanHe) score += 6;
    else if (isMonthChong) score -= 6;
    else if (isMonthHai) score -= 3;

    if (isYearHe || isYearSanHe) score += 4;
    else if (isYearChong) score -= 4;

    if (compBonus > 0) {
      score += Math.min(13, compBonus);
      highlights.push(lang === 'ja-JP' ? '五行の自然な補完' : lang === 'zh-CN' ? '双方五行喜用互补' : '雙方五行喜用互補');
    }
  } else if (relationType === 'situationship') {
    // Situationship weighs spark/attraction (GanHe, Month branch social resonance, push-pull tension)
    score = 65 + naYinDelta + ziweiBonus - imbalancePenalty;
    if (isGanHe) {
      score += 18;
      highlights.push(lang === 'ja-JP' ? `強い初見引力（${dmA}×${dmB}干合）` : lang === 'zh-CN' ? `日主五合（${dmA}${dmB}）・自带暧昧引力` : `日主五合（${dmA}${dmB}）・自帶曖昧引力`);
    } else if (isGenerates) {
      score += 12;
      highlights.push(lang === 'ja-JP' ? '会話が弾む相生気流' : lang === 'zh-CN' ? '五行相生・聊天易升温' : '五行相生・聊天易升溫');
    } else if (isSameEl) {
      score += 7;
      highlights.push(lang === 'ja-JP' ? '友人から恋へ進みやすい同気' : lang === 'zh-CN' ? '同频共振・易从知己升温' : '同頻共振・易從知己升溫');
    } else if (isGanChong) {
      score -= 8;
      highlights.push(lang === 'ja-JP' ? '強い反発と好奇心が交錯' : lang === 'zh-CN' ? '性格锋芒反差・试探易起防备' : '性格鋒芒反差・試探易起防備');
    } else if (isControls) {
      score -= 4;
      highlights.push(lang === 'ja-JP' ? '異質ゆえの好奇心と距離感' : lang === 'zh-CN' ? '性格反差・好奇心与顾虑并存' : '性格反差・好奇心與顧慮並存');
    }

    if (isMonthHe) {
      score += 12;
      highlights.push(lang === 'ja-JP' ? `月支六合（${monthZhiA}×${monthZhiB}）・距離が縮まりやすい` : lang === 'zh-CN' ? `月支六合（${monthZhiA}${monthZhiB}）・破冰快` : `月支六合（${monthZhiA}${monthZhiB}）・破冰快`);
    } else if (isMonthSanHe) {
      score += 8;
    } else if (isMonthChong) {
      score -= 10;
      highlights.push(lang === 'ja-JP' ? `月支相冲・歩調のズレに注意` : lang === 'zh-CN' ? `月支相冲・试探期易忽冷忽热` : `月支相沖・試探期易忽冷忽熱`);
    } else if (isMonthHai) {
      score -= 5;
    }

    if (isDayHe) {
      score += 9;
    } else if (isDaySanHe) {
      score += 6;
    } else if (isDayChong) {
      score -= 2; // Push-pull spark with friction
      highlights.push(lang === 'ja-JP' ? '引き合う張力あり' : lang === 'zh-CN' ? '日支带张力・推拉感明显' : '日支帶張力・推拉感明顯');
    } else if (isDayHai) {
      score -= 6;
    }

    if (compBonus > 0) score += Math.min(11, compBonus);
  } else if (relationType === 'marriage') {
    // Marriage weighs long-term domestic stability: Day branch + Hour branch + Element balance
    score = 66 + naYinDelta + Math.round(ziweiBonus * 0.8) - imbalancePenalty;
    if (isDayHe) {
      score += 16;
      highlights.push(lang === 'ja-JP' ? `日支六合（${dayZhiA}×${dayZhiB}）・家庭基盤が安定` : lang === 'zh-CN' ? `夫妻宫日支六合（${dayZhiA}${dayZhiB}）・久处安稳` : `夫妻宮日支六合（${dayZhiA}${dayZhiB}）・久處安穩`);
    } else if (isDaySanHe) {
      score += 10;
      highlights.push(lang === 'ja-JP' ? `日支の三合のうち二支（${dayZhiA}×${dayZhiB}）・暮らしの呼吸が合う` : lang === 'zh-CN' ? `夫妻宫日支三合组内两支（${dayZhiA}${dayZhiB}）・居家同心` : `夫妻宮日支三合組內兩支（${dayZhiA}${dayZhiB}）・居家同心`);
    } else if (isDayChong) {
      score -= 14;
      highlights.push(lang === 'ja-JP' ? `日支相冲・生活ルールの擦り合わせ必須` : lang === 'zh-CN' ? `夫妻宫${dayZhiA}${dayZhiB}相冲・婚后重分工` : `夫妻宮${dayZhiA}${dayZhiB}相沖・婚後重分工`);
    } else if (isDayHai || isDayXing) {
      score -= 8;
    }

    if (isHourHe) {
      score += 10;
      highlights.push(lang === 'ja-JP' ? `時支六合・晩年まで歩幅が合う` : lang === 'zh-CN' ? `时支六合（${hourZhiA}${hourZhiB}）・居家步调一致` : `時支六合（${hourZhiA}${hourZhiB}）・居家步調一致`);
    } else if (isHourSanHe) {
      score += 6;
    } else if (isHourChong) {
      score -= 8;
      highlights.push(lang === 'ja-JP' ? '時支相冲・家事と休養ペースの調整が鍵' : lang === 'zh-CN' ? '时支相冲・作息与家务需留白' : '時支相沖・作息與家務需留白');
    } else if (isHourHai) {
      score -= 4;
    }

    if (isGanHe) {
      score += 11;
      highlights.push(lang === 'ja-JP' ? '日干調和・穏やかな信頼関係' : lang === 'zh-CN' ? '日主五合・长远信任度高' : '日主五合・長遠信任度高');
    } else if (isGenerates) {
      score += 8;
    } else if (isGanChong) {
      score -= 7;
    } else if (isControls) {
      score -= 4;
    }

    if (isYearHe || isMonthHe) score += 5;
    else if (isYearChong || isMonthChong) score -= 5;

    if (compBonus > 0) {
      score += Math.min(14, compBonus);
      highlights.push(lang === 'ja-JP' ? '五行相互補完・長く支え合う配置' : lang === 'zh-CN' ? '五行深度互补・过日子互托底' : '五行深度互補・過日子互托底');
    }
  } else if (relationType === 'friendship') {
    // Friendship weighs peer resonance, emotional value, Month/Year social harmony & Spirit complementarity
    score = 69 + naYinDelta + Math.round(ziweiBonus * 0.7) - imbalancePenalty;
    if (isGanHe) {
      score += 15;
      highlights.push(lang === 'ja-JP' ? `日干干合（${dmA}×${dmB}）・初対面から意気投合` : lang === 'zh-CN' ? `日主五合（${dmA}${dmB}）・一见如故投缘` : `日主五合（${dmA}${dmB}）・一見如故投緣`);
    } else if (isGenerates) {
      score += 13;
      highlights.push(lang === 'ja-JP' ? '五行相生・情緒価値とインスピレーションの循環' : lang === 'zh-CN' ? '日主相生・互给情绪价值与灵感' : '日主相生・互給情緒價值與靈感');
    } else if (isSameEl) {
      score += 11;
      highlights.push(lang === 'ja-JP' ? '同気比和・価値観と趣味の波長が一致' : lang === 'zh-CN' ? '比劫同气・三观与审美天然同频' : '比劫同氣・三觀與審美天然同頻');
    } else if (isGanChong) {
      score -= 8;
      highlights.push(lang === 'ja-JP' ? '異なる視点・刺激し合うライバル縁' : lang === 'zh-CN' ? '性格锋芒不同・亦敌亦友互开视野' : '性格鋒芒不同・亦敵亦友互開視野');
    } else if (isControls) {
      score -= 4;
      highlights.push(lang === 'ja-JP' ? '異なる視点で世界を広げ合う友人縁' : lang === 'zh-CN' ? '性格反差萌・互开新视野的损友良伴' : '性格反差萌・互開新視野的損友良伴');
    }

    if (isMonthHe || isYearHe) {
      score += 11;
      highlights.push(lang === 'ja-JP' ? '年月支の調和・遊ぶテンポと空気感が心地よい' : lang === 'zh-CN' ? '年月支相合・社交步调与笑点合拍' : '年月支相合・社交步調與笑點合拍');
    } else if (isMonthSanHe || isYearSanHe) {
      score += 7;
    } else if (isMonthChong || isYearChong) {
      score -= 9;
      highlights.push(lang === 'ja-JP' ? '社交と充電ペースに差・程よい距離感が吉' : lang === 'zh-CN' ? '充电节奏不同・君子之交更长久' : '充電節奏不同・君子之交更長久');
    } else if (isMonthHai || isYearHai) {
      score -= 4;
    }

    if (isDayHe || isDaySanHe) score += 6;
    else if (isDayChong) score -= 6;

    if (compBonus > 0) {
      score += Math.min(11, compBonus);
      highlights.push(lang === 'ja-JP' ? '五行補完・困った時に頼れる相棒配置' : lang === 'zh-CN' ? '五行互补・关键时刻互相兜底' : '五行互補・關鍵時刻互相兜底');
    }
  } else if (relationType === 'family') {
    // Family / Parents / Relatives weighs nurturing generation, Year/Month ancestral & Hour/Day domestic harmony
    score = 68 + naYinDelta + Math.round(ziweiBonus * 0.7) - imbalancePenalty;
    if (isGenerates) {
      score += 15;
      highlights.push(lang === 'ja-JP' ? `日干相生（${dmA}×${dmB}）・自然と支え合う家族縁` : lang === 'zh-CN' ? `日主五行相生（${dmA}${dmB}）・血脉生扶心疼彼此` : `日主五行相生（${dmA}${dmB}）・血脈生扶心疼彼此`);
    } else if (isGanHe) {
      score += 13;
      highlights.push(lang === 'ja-JP' ? `日干干合（${dmA}×${dmB}）・親縁が深く心が通じやすい` : lang === 'zh-CN' ? `日主五合（${dmA}${dmB}）・亲缘深厚易共情` : `日主五合（${dmA}${dmB}）・親緣深厚易共情`);
    } else if (isSameEl) {
      score += 9;
      highlights.push(lang === 'ja-JP' ? '同気連枝・気質が似て気持ちが分かる配置' : lang === 'zh-CN' ? '同气连枝・脾性与底线颇为相似' : '同氣連枝・脾性與底線頗為相似');
    } else if (isGanChong) {
      score -= 8;
      highlights.push(lang === 'ja-JP' ? '世代・個性の違いから学び合う家族配置' : lang === 'zh-CN' ? '个性视角不同・需多换位倾听' : '個性視角不同・需多換位傾聽');
    } else if (isControls) {
      score -= 5;
    }

    if (isYearHe || isMonthHe) {
      score += 10;
      highlights.push(lang === 'ja-JP' ? '年月柱の六合・家庭の気風が穏やかに調和' : lang === 'zh-CN' ? '年月宫六合・家风气场温润和睦' : '年月宮六合・家風氣場溫潤和睦');
    } else if (isYearSanHe || isMonthSanHe) {
      score += 6;
    } else if (isYearChong || isMonthChong) {
      score -= 10;
      highlights.push(lang === 'ja-JP' ? '世代観のギャップ・干渉しすぎない距離が鍵' : lang === 'zh-CN' ? '年月相冲・观念代沟宜少说教多尊重' : '年月相沖・觀念代溝宜少說教多尊重');
    } else if (isYearHai || isMonthHai) {
      score -= 5;
    }

    if (isDayHe || isHourHe) {
      score += 8;
      highlights.push(lang === 'ja-JP' ? '日時支の和合・日々の暮らしで安心感を与える' : lang === 'zh-CN' ? '日时支相合・日常起居相处安心' : '日時支相合・日常起居相處安心');
    } else if (isDayChong || isHourChong) {
      score -= 7;
      highlights.push(lang === 'ja-JP' ? '生活習慣の差・それぞれの空間と時間を尊重' : lang === 'zh-CN' ? '生活作息有差・留出各自空间更融洽' : '生活作息有差・留出各自空間更融洽');
    }

    if (compBonus > 0) {
      score += Math.min(12, compBonus);
      highlights.push(lang === 'ja-JP' ? '五行補完・家族運を互いに底上げ' : lang === 'zh-CN' ? '五行通关互补・兴家护佑之象' : '五行通關互補・興家護佑之象');
    }
  } else {
    // Business partnership weighs Month branch (career climate), Element complementarity, and strategic synergy
    score = 66 + naYinDelta + Math.round(ziweiBonus * 0.7) - imbalancePenalty;
    if (isMonthHe) {
      score += 15;
      highlights.push(lang === 'ja-JP' ? `月支六合（${monthZhiA}×${monthZhiB}）・事業環境が同調` : lang === 'zh-CN' ? `月支六合（${monthZhiA}${monthZhiB}）・事业方向同频` : `月支六合（${monthZhiA}${monthZhiB}）・事業方向同頻`);
    } else if (isMonthSanHe) {
      score += 10;
      highlights.push(lang === 'ja-JP' ? `月支の三合のうち二支（${monthZhiA}×${monthZhiB}）・推進力が噛み合う` : lang === 'zh-CN' ? `月支三合组内两支（${monthZhiA}${monthZhiB}）・项目推进合拍` : `月支三合組內兩支（${monthZhiA}${monthZhiB}）・項目推進合拍`);
    } else if (isMonthChong) {
      score -= 12;
      highlights.push(lang === 'ja-JP' ? '月支相冲・役割分担の明文化が必須' : lang === 'zh-CN' ? '月支相冲・权责与分工须先写清' : '月支相沖・權責與分工須先寫清');
    } else if (isMonthHai) {
      score -= 6;
    }

    if (compBonus > 0) {
      score += Math.min(16, compBonus + 2);
      highlights.push(lang === 'ja-JP' ? '五行補完・強みの役割分担が明確' : lang === 'zh-CN' ? '五行能力互补・一攻一守格局' : '五行能力互補・一攻一守格局');
    }
    if (isGenerates) {
      score += 11;
      highlights.push(lang === 'ja-JP' ? `日干相生（${dmA}×${dmB}）・資源が循環` : lang === 'zh-CN' ? `日主相生（${dmA}${dmB}）・创意与落地互促` : `日主相生（${dmA}${dmB}）・創意與落地互促`);
    } else if (isGanHe) {
      score += 10;
      highlights.push(lang === 'ja-JP' ? '日干干合・交渉と対外信用に強い' : lang === 'zh-CN' ? '日主五合・对外合作凝聚力强' : '日主五合・對外合作凝聚力強');
    } else if (isGanChong) {
      score -= 8;
      highlights.push(lang === 'ja-JP' ? '決断スタイルの衝突・権限分離が鍵' : lang === 'zh-CN' ? '决策锋芒对冲・宜划清拍板权责' : '決策鋒芒對沖・宜劃清拍板權責');
    } else if (!isSameEl) {
      score += 4;
      highlights.push(lang === 'ja-JP' ? '異能クロス・盲点を補い合う相性' : lang === 'zh-CN' ? '思维差异互补・少走决策盲区' : '思維差異互補・少走決策盲區');
    }

    if (isDayHe || isHourHe) score += 6;
    else if (isDayChong || isHourChong) score -= 7;
  }

  // Keep existing whole-chart signals as context. Give each relationship
  // its own pillar comparisons before rounding. Cross-pillar links must
  // include both directions, regardless of who entered their data first.
  const a = chartA.bazi.pillars;
  const b = chartB.bazi.pillars;
  function affinity(x: PillarItem, y: PillarItem, stem: boolean) {
    const pair = stem ? x.gan + y.gan : x.zhi + y.zhi;
    if (stem) {
      if (ganHePairs.includes(pair)) return 1;
      if (ganChongPairs.includes(pair)) return -1;
    } else {
      if (liuHe.includes(pair)) return 1;
      if (liuChong.includes(pair)) return -1;
      if (liuHai.includes(pair)) return -.65;
      if (sanHe.includes(pair)) return .65;
      if (xingPairs.includes(pair)) return -.4;
    }
    const u = stem ? x.ganElement : x.zhiElement;
    const v = stem ? y.ganElement : y.zhiElement;
    if (u === v) return .3;
    return GENERATES[u] === v || GENERATES[v] === u ? .45 : -.55;
  }
  const stem = (i: number) => affinity(a[i], b[i], true);
  const branch = (i: number) => affinity(a[i], b[i], false);
  const socialSpark = (affinity(a[2], b[1], true) + affinity(b[2], a[1], true)) / 2;
  const focus: Record<RelationType, number> = {
    romantic: 11 * stem(2) + 10 * branch(2),
    marriage: 12 * branch(3) + 6 * branch(2) + 4 * stem(3),
    business: 12 * stem(1) + 9 * branch(1),
    friendship: 12 * stem(0) + 7 * branch(1) + 3 * branch(0),
    family: 13 * branch(0) + 8 * stem(3),
    situationship: 17 * socialSpark + 6 * branch(1),
  };
  score = compatibilityIndex(score, relationType, focus[relationType]);

  const nameA = inputA.name || 'A';
  const nameB = inputB.name || 'B';
  const emptySimple = lang === 'zh-CN' ? '空宫' : '空宮';
  const lifeA = chartA.ziwei.palaces[chartA.ziwei.lifePalaceIndex].majorStars.map((s) => s.name).join('、') || emptySimple;
  const lifeB = chartB.ziwei.palaces[chartB.ziwei.lifePalaceIndex].majorStars.map((s) => s.name).join('、') || emptySimple;
  const spouseA =
    chartA.ziwei.palaces.find((p) => /夫妻/.test(p.name))?.majorStars.map((s) => s.name).join('、') || emptySimple;
  const spouseB =
    chartB.ziwei.palaces.find((p) => /夫妻/.test(p.name))?.majorStars.map((s) => s.name).join('、') || emptySimple;
  const careerA =
    chartA.ziwei.palaces.find((p) => /官[禄祿]/.test(p.name))?.majorStars.map((s) => s.name).join('、') || emptySimple;
  const careerB =
    chartB.ziwei.palaces.find((p) => /官[禄祿]/.test(p.name))?.majorStars.map((s) => s.name).join('、') || emptySimple;
  const friendsA =
    chartA.ziwei.palaces.find((p) => /交友|僕役|仆役|奴[僕仆]/.test(p.name))?.majorStars.map((s) => s.name).join('、') || emptySimple;
  const friendsB =
    chartB.ziwei.palaces.find((p) => /交友|僕役|仆役|奴[僕仆]/.test(p.name))?.majorStars.map((s) => s.name).join('、') || emptySimple;
  const fudeA =
    chartA.ziwei.palaces.find((p) => /福德/.test(p.name))?.majorStars.map((s) => s.name).join('、') || emptySimple;
  const fudeB =
    chartB.ziwei.palaces.find((p) => /福德/.test(p.name))?.majorStars.map((s) => s.name).join('、') || emptySimple;
  const parentsA =
    chartA.ziwei.palaces.find((p) => /父母/.test(p.name))?.majorStars.map((s) => s.name).join('、') || emptySimple;
  const parentsB =
    chartB.ziwei.palaces.find((p) => /父母/.test(p.name))?.majorStars.map((s) => s.name).join('、') || emptySimple;
  const homeA =
    chartA.ziwei.palaces.find((p) => /田宅/.test(p.name))?.majorStars.map((s) => s.name).join('、') || emptySimple;
  const homeB =
    chartB.ziwei.palaces.find((p) => /田宅/.test(p.name))?.majorStars.map((s) => s.name).join('、') || emptySimple;

  const isCN = lang === 'zh-CN';
  const isJP = lang === 'ja-JP';

  const cy0 = new Date().getFullYear();
  const cy1 = cy0 + 1;
  const cy2 = cy0 + 2;
  const cyRange = `${cy0}–${cy2}`;

  const focusPillar = relationType === 'family' ? 0
    : ['business','friendship','situationship'].includes(relationType) ? 1 : 2;
  const focusPair = chartA.bazi.pillars[focusPillar].zhi + chartB.bazi.pillars[focusPillar].zhi;
  const freeInsights = pairInsights(chartA, chartB, relationType, lang,
    liuHe.includes(focusPair) || sanHe.includes(focusPair),
    liuChong.includes(focusPair) || liuHai.includes(focusPair) || (focusPillar === 2 && isDayXing),
    focusPair[0] === focusPair[1], focusPillar, score);
  const freeSummary = freeInsights.map(section => section.body).join(' ');
  let fullChapters: { title: string; content: string }[] = [];

  if (relationType === 'romantic') {
    fullChapters = isJP
      ? [
          { title: '一、恋愛の引力と夫妻宮の共鳴', content: `${nameA}様の夫妻宮「${spouseA}」と${nameB}様の夫妻宮「${spouseB}」は、日常のさりげない気遣いから信頼が深まる配置です。` },
          { title: '二、すれ違いやすい感情スイッチ', content: `一方はすぐ言葉で確かめたく、もう一方は少し間を置いて気持ちを整理する傾向があります。夜遅くの議論を避け、落ち着いた時間に本音を共有すると摩擦が大きく減ります。` },
          { title: `三、${cyRange} 恋愛関係の深まり時期`, content: `${cy0}年後半は二人の距離がさらに近づく好機。${cy1}年は共通の楽しみや旅行が絆を深め、${cy2}年に次のステージへ自然に進みやすくなります。` },
        ]
      : isCN
        ? [
            { title: '一、恋爱磁场与夫妻宫互动', content: `${nameA}夫妻宫见「${spouseA}」，${nameB}夫妻宫见「${spouseB}」，彼此在相处中既有陪伴的温度，也能补足对方内在最需要被看见的安全感。` },
            { title: '二、吵架触发点与温和解药', content: `分歧往往不是原则问题，而是「一个想马上聊清、一个想先静一静」。约定好 15 分钟冷静缓冲，再用具体需求替代猜测，能化解八成内耗。` },
            { title: `三、${cyRange} 感情升温节点`, content: `${cy0} 年秋后适合增加共同生活体验；${cy1} 年在磨合中建立更深的信任边界；${cy2} 年流年气场和合，利于谈及更长远的未来。` },
          ]
        : [
            { title: '一、戀愛磁場與夫妻宮互動', content: `${nameA}夫妻宮見「${spouseA}」，${nameB}夫妻宮見「${spouseB}」，彼此在相處中既有陪伴的溫度，也能補足對方內在最需要被看見的安全感。` },
            { title: '二、吵架觸發點與溫和解藥', content: `分歧往往不是原則問題，而是「一個想馬上聊清、一個想先靜一靜」。約定好 15 分鐘冷靜緩衝，再用具體需求替代猜測，能化解八成內耗。` },
            { title: `三、${cyRange} 感情升溫節點`, content: `${cy0} 年秋後適合增加共同生活體驗；${cy1} 年在磨合中建立更深的信任邊界；${cy2} 年流年氣場和合，利於談及更長遠的未來。` },
          ];
  } else if (relationType === 'situationship') {
    fullChapters = isJP
      ? [
          { title: '一、相手の心の開き方と好意サイン', content: `${nameB}様の命宮「${lifeB}」は、急な距離詰めよりも「安心して話せるリズム」に心を開きやすい星です。返信速度だけで脈を測りすぎないことが鍵です。` },
          { title: '二、曖昧を抜け出すベストな一歩', content: `重い告白で白黒を急ぐより、食事や展示など具体的な予定を2回続けて共有することで、自然と関係が定義されやすくなります。` },
          { title: '三、見極めのタイミングと心の余白', content: `今後 2〜3 ヶ月のあいだに相手の行動に一貫性が増すかが分水嶺。自分の生活リズムを保ちつつ軽やかに接するほど好転しやすい配置です。` },
        ]
      : isCN
        ? [
            { title: '一、对方的心动节奏与防备点', content: `${nameB}紫微命宫见「${lifeB}」，在关系未明朗前偏重观察相处舒适度，不喜欢被逼问表态。与其反复猜测讯息背后的意思，不如看线下见面的松弛感。` },
            { title: '二、打破拉扯的破冰动作', content: `最适合由共享兴趣、探店或短途散步切入，把「线上文字试探」转成「线下真实互动」，往往两三次自然相处后氛围就会明朗许多。` },
            { title: '三、推进窗口与及时止损边界', content: `接下来 1–2 个季度是关键确认期：若对方在细节与时间投入上越来越主动，可顺势明确关系；若始终忽冷忽热，也记得把精力收回到自己身上。` },
          ]
        : [
            { title: '一、對方的心動節奏與防備點', content: `${nameB}紫微命宮見「${lifeB}」，在關係未明朗前偏重觀察相處舒適度，不喜歡被逼問表態。與其反覆猜測訊息背後的意思，不如看線下見面的鬆弛感。` },
            { title: '二、打破拉扯的破冰動作', content: `最適合由共享興趣、探店或短途散步切入，把「線上文字試探」轉成「線下真實互動」，往往兩三次自然相處後氛圍就會明朗許多。` },
            { title: '三、推進視窗與及時止損邊界', content: `接下來 1–2 個季度是關鍵確認期：若對方在細節與時間投入上越來越主動，可順勢明確關係；若始終忽冷忽熱，也記得把精力收回到自己身上。` },
          ];
  } else if (relationType === 'marriage') {
    fullChapters = isJP
      ? [
          { title: '一、家庭生活の相性（日支 × 時支）', content: `日支「${dayZhiA}×${dayZhiB}」と時支「${hourZhiA}×${hourZhiB}」は、暮らしの役割分担が整うほど安心感が増す構造。お互いの「ひとりの時間」を尊重することが長続きの秘訣です。` },
          { title: '二、家計・価値観・親族との距離感', content: `大きな出費や住まいの方針は、感情的でない休日の午前に相談するのが吉。双方が納得できる「共通口座＋自由枠」の形が合います。` },
          { title: `三、${cyRange} 家庭運と暮らしの節目`, content: `${cy0}年は生活設計の見直し期、${cy1}年は住まいや資産基盤を整える好機、${cy2}年にかけて家族の呼吸がいっそう穏やかに調和します。` },
        ]
      : isCN
        ? [
            { title: '一、居家磨合与长期稳固度（日支 × 时支）', content: `日支「${dayZhiA}×${dayZhiB}」看日常相处，时支「${hourZhiA}×${hourZhiB}」看长远居家与晚景步调。两人适合「各有独立空间、大事共同拍板」的松弛婚姻模式。` },
            { title: '二、财务观、家务分工与边界提醒', content: `建议把固定开支、储蓄比例与休息日安排提前摊开讲清，避免把委屈积在心里；懂得感谢彼此习以为常的付出，家庭气场会格外温润。` },
            { title: `三、${cyRange} 婚姻与家庭建设节奏`, content: `${cy0} 年适合重新校准家庭分工与生活仪式感；${cy1} 年利于居住环境升级或中长期理财规划；${cy2} 年整体家运趋稳，默契度再上一阶。` },
          ]
        : [
            { title: '一、居家磨合與長期穩固度（日支 × 時支）', content: `日支「${dayZhiA}×${dayZhiB}」看日常相處，時支「${hourZhiA}×${hourZhiB}」看長遠居家與晚景步調。兩人適合「各有獨立空間、大事共同拍板」的鬆弛婚姻模式。` },
            { title: '二、財務觀、家務分工與邊界提醒', content: `建議把固定開支、儲蓄比例與休息日安排提前攤開講清，避免把委屈積在心裡；懂得感謝彼此習以為常的付出，家庭氣場會格外溫潤。` },
            { title: `三、${cyRange} 婚姻與家庭建設節奏`, content: `${cy0} 年適合重新校準家庭分工與生活儀式感；${cy1} 年利於居住環境升級或中長期理財規劃；${cy2} 年整體家運趨穩，默契度再上一階。` },
          ];
  } else if (relationType === 'friendship') {
    fullChapters = isJP
      ? [
          { title: '一、気が合う理由（交友宮 × 福徳宮の共鳴）', content: `${nameA}様の交友宮「${friendsA}」と${nameB}様の交友宮「${friendsB}」、さらに福徳宮「${fudeA}×${fudeB}」が呼応し、笑いのツボや美意識、誠実さの基準が自然と重なりやすい組み合わせです。` },
          { title: '二、友情を長続きさせる距離感と境界線', content: `一方が悩みを聞いてほしいだけの時に、もう一方が急いで解決策を出そうとすると少し温度差が出ることがあります。「今日は共感モード？作戦会議モード？」と一言添えるだけで抜群の相棒になります。` },
          { title: `三、${cyRange} 一緒に楽しむと運が開くテーマ`, content: `${cy0}〜${cy1}年は小旅行・展示巡り・新しい趣味の開拓に最高の相性。${cy2}年にかけて、お互いの人脈や仕事のヒントを繋ぎ合う幸運のキーパーソンにもなりやすい流れです。` },
        ]
      : isCN
        ? [
            { title: '一、知己默契与三观同频（交友宫 × 福德宫）', content: `${nameA}交友宫见「${friendsA}」、福德宫见「${fudeA}」；${nameB}交友宫见「${friendsB}」、福德宫见「${fudeB}」。两人在审美喜好、人品底线与幽默感上很容易一拍即合，相处起来没有包袱与算计。` },
            { title: '二、日常相处边界与友谊避坑指南', content: `唯一要留意的是倾诉节奏：有时一方只是想吐槽发泄情绪，另一方却习惯立刻理性帮分析。先给情绪共鸣、再问需不需要建议，且避免把金钱借贷混入纯粹交情，这段友谊能走得极远。` },
            { title: `三、${cyRange} 结伴同行与互旺契机`, content: `${cy0}–${cy1} 年非常适合结伴旅行、看演出或一起尝试新副业灵感；${cy2} 年双方贵人运互带，往往能在换跑道或人生重要选择时给彼此最清醒的提醒。` },
          ]
        : [
            { title: '一、知己默契與三觀同頻（交友宮 × 福德宮）', content: `${nameA}交友宮見「${friendsA}」、福德宮見「${fudeA}」；${nameB}交友宮見「${friendsB}」、福德宮見「${fudeB}」。兩人在審美喜好、人品底線與幽默感上很容易一拍即合，相處起來沒有包袱與算計。` },
            { title: '二、日常相處邊界與友誼避坑指南', content: `唯一要留意的是傾訴節奏：有時一方只是想吐苦水發洩情緒，另一方卻習慣立刻理性幫分析。先給情緒共鳴、再問需不需要建議，且避免把金錢借貸混入純粹交情，這段友誼能走得極遠。` },
            { title: `三、${cyRange} 結伴同行與互旺契機`, content: `${cy0}–${cy1} 年非常適合結伴旅行、看演出或一起嘗試新副業靈感；${cy2} 年雙方貴人運互帶，往往能在換跑道或人生重要選擇時給彼此最清醒的提醒。` },
          ];
  } else if (relationType === 'family') {
    fullChapters = isJP
      ? [
          { title: '一、親縁の絆と家庭宮（父母宮 × 田宅宮）の支え合い', content: `${nameA}様の父母宮「${parentsA}」・田宅宮「${homeA}」と、${nameB}様の父母宮「${parentsB}」・田宅宮「${homeB}」は、いざという時に無条件で味方になれる強い家族縁を示しています。` },
          { title: '二、世代・親族間のすれ違いを解く対話法', content: `摩擦が起きる時は愛情不足ではなく「良かれと思っての過干渉」が原因になりがちです。結論を押しつけず、まず相手の選択を認めてから心配を伝えると素直に届きます。` },
          { title: `三、${cyRange} 家運の安定と心地よい距離感`, content: `${cy0}年は食卓や季節の行事など穏やかな共有時間を大切に。${cy1}〜${cy2}年は互いの自立と健康を尊重しながら見守ることで、家全体の気運がいっそう安定します。` },
        ]
      : isCN
        ? [
            { title: '一、血脉生扶与家庭宫位呼应（父母宫 × 田宅宫）', content: `${nameA}父母宫见「${parentsA}」、田宅宫见「${homeA}」；${nameB}父母宫见「${parentsB}」、田宅宫见「${homeB}」。彼此在命理结构上互为后盾，遇到大风浪时总能给对方最踏实的底气。` },
            { title: '二、代际/亲属沟通盲点：「操心」与「边界」的翻译', content: `家人之间最容易因为「为你好」而把关心说成责备。建议把「你怎么还不…」换成「需要帮忙时我都在」，留出独立做决定的空间，紧绷感便会迎刃而解。` },
            { title: `三、${cyRange} 家运温养与相处建议`, content: `${cy0} 年宜多借节日聚餐或轻松闲聊增进理解，不翻旧账；${cy1}–${cy2} 年家宅气场渐趋平和，多关注彼此作息健康、保持「亲密有间」的距离最旺家运。` },
          ]
        : [
            { title: '一、血脈生扶與家庭宮位呼應（父母宮 × 田宅宮）', content: `${nameA}父母宮見「${parentsA}」、田宅宮見「${homeA}」；${nameB}父母宮見「${parentsB}」、田宅宮見「${homeB}」。彼此在命理結構上互為後盾，遇到大風浪時總能給對方最踏實的底氣。` },
            { title: '二、代際／親屬溝通盲點：「操心」與「邊界」的翻譯', content: `家人之間最容易因為「為你好」而把關心說成責備。建議把「你怎麼還不…」換成「需要幫忙時我都在」，留出獨立做決定的空間，緊繃感便會迎刃而解。` },
            { title: `三、${cyRange} 家運溫養與相處建議`, content: `${cy0} 年宜多藉節日聚餐或輕鬆閒聊增進理解，不翻舊帳；${cy1}–${cy2} 年家宅氣場漸趨平和，多關注彼此作息健康、保持「親密有間」的距離最旺家運。` },
          ];
  } else {
    fullChapters = isJP
      ? [
          { title: '一、役割分担と官禄宮シナジー', content: `${nameA}様の官禄宮「${careerA}」と${nameB}様の官禄宮「${careerB}」は、企画・対外発信と運用・品質管理を分担することで強みが倍増する組み合わせです。` },
          { title: '二、パートナーシップで避けたい落とし穴', content: `口約束や「お互い様」に頼ると、繁忙期に負担感のズレが生じやすくなります。担当領域・決裁ライン・収益配分はスタート前にシンプルに明文化するのが吉。` },
          { title: `三、${cyRange} 共同プロジェクトの追い風期`, content: `${cy0}年は小さく試して反応を測る立ち上げ期、${cy1}年は主力サービスを磨き収益化する成長期、${cy2}年はブランド信頼と紹介が広がる収穫期に入りやすい流れです。` },
        ]
      : isCN
        ? [
            { title: '一、官禄宫协同与最佳分工', content: `${nameA}官禄宫见「${careerA}」，${nameB}官禄宫见「${careerB}」。建议将「前端内容／客户拓展」与「后端交付／账务风控」明确切分，各自在擅长领域握有主导权。` },
            { title: '二、合伙避坑与权责界线', content: `最怕因为关系好而不好意思谈钱或谈底线。合作初期务必白纸黑字写清出资比例、分红周期与退出机制，先小人后君子，反而最护交情。` },
            { title: `三、${cyRange} 事业共创节奏`, content: `${cy0} 年适合轻资产试跑、验证口碑；${cy1} 年进入产品化与放大客单价的关键爬坡期；${cy2} 年资源沉淀到位，适合稳步扩展长期复购。` },
          ]
        : [
            { title: '一、官祿宮協同與最佳分工', content: `${nameA}官祿宮見「${careerA}」，${nameB}官祿宮見「${careerB}」。建議將「前端內容／客戶拓展」與「後端交付／帳務風控」明確切分，各自在擅長領域握有主導權。` },
            { title: '二、合夥避坑與權責界線', content: `最怕因為關係好而不好意思談錢或談底線。合作初期務必白紙黑字寫清出資比例、分紅週期與退出機制，先小人後君子，反而最護交情。` },
            { title: `三、${cyRange} 事業共創節奏`, content: `${cy0} 年適合輕資產試跑、驗證口碑；${cy1} 年進入產品化與放大客單價的關鍵爬坡期；${cy2} 年資源沉澱到位，適合穩步擴展長期復購。` },
          ];
  }

  return {
    chartA,
    chartB,
    relationType,
    score,
    elementComplement,
    highlights,
    freeSummary,
    freeInsights,
    fullChapters,
  };
}
