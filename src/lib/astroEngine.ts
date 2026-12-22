import { astro } from 'iztro';
import { Solar, Lunar } from 'lunar-javascript';
import type { Lang } from './i18n';
import { calcTrueSolarTime, resolveCityLocally, type TrueSolarResult } from './locations';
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

function analyzeInteractions(gans: string[], zhis: string[], lang: Lang): string[] {
  const res: string[] = [];
  const zhTw = lang === 'zh-TW';
  const ja = lang === 'ja-JP';
  const ganHe: [string, string, string][] = [
    ['甲', '己', '土'], ['乙', '庚', '金'], ['丙', '辛', '水'], ['丁', '壬', '木'], ['戊', '癸', '火'],
  ];
  for (const [a, b, el] of ganHe) {
    if (gans.includes(a) && gans.includes(b)) {
      res.push(ja ? `干合 ${a}${b}（${el}）` : `${a}${b}相合（合${el}）`);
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
  const sanHe: [string, string, string, string][] = [
    ['申', '子', '辰', '水'], ['寅', '午', '戌', '火'], ['亥', '卯', '未', '木'], ['巳', '酉', '丑', '金'],
  ];
  for (const [a, b, c, el] of sanHe) {
    if (zhis.includes(a) && zhis.includes(b) && zhis.includes(c)) {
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

const ELEMENT_TRAITS: Record<Lang, Record<ElementKey, { trait: string; balance: string }>> = {
  'zh-TW': {
    wood: { trait: '具仁厚與成長韌性，善於規劃長期格局', balance: '宜補水木舒展或借火洩秀，忌過度內耗' },
    fire: { trait: '外在溫潤有感染力，內在直覺敏銳果決', balance: '宜借土金沉澱成果，穩定情緒節律' },
    earth: { trait: '行事沉穩重信諾，有極強的承載與統籌力', balance: '宜見木疏通或以金生發，避免固守現狀' },
    metal: { trait: '思維清晰有分寸感，重視原則與專業質感', balance: '宜借水潤澤、木財相生，柔中帶剛更顯貴氣' },
    water: { trait: '靈動通透、善於洞察人心與趨勢變化', balance: '宜以土築堤定局、以木化智為藝，聚沙成塔' },
  },
  'zh-CN': {
    wood: { trait: '具仁厚与成长韧性，善于规划长期格局', balance: '宜补水木舒展或借火泄秀，忌过度内耗' },
    fire: { trait: '外在温润有感染力，内在直觉敏锐果决', balance: '宜借土金沉淀成果，稳定情绪节律' },
    earth: { trait: '行事沉稳重信诺，有极强的承载与统筹力', balance: '宜见木疏通或以金生发，避免固守现状' },
    metal: { trait: '思维清晰有分寸感，重视原则与专业质感', balance: '宜借水润泽、木财相生，柔中带刚更显贵气' },
    water: { trait: '灵动通透、善于洞察人心与趋势变化', balance: '宜以土筑堤定局、以木化智为艺，聚沙成塔' },
  },
  'ja-JP': {
    wood: { trait: 'しなやかな成長力と誠実さを備え、長期的な構想力に優れています', balance: '水や木の流れを活かし、抱え込みすぎない余白が運気を整えます' },
    fire: { trait: '華やかな直感と人を惹きつける温かさを持ち、決断力があります', balance: '土や金の要素で成果を定着させ、穏やかなペース配分を意識すると吉' },
    earth: { trait: '揺るぎない包容力と信頼感があり、物事を着実に形にする力があります', balance: '木や金の刺激を取り入れることで、本来の才能がさらに広がります' },
    metal: { trait: '凛とした美意識と明晰な判断力を持ち、専門性で評価されやすい気質です', balance: '水の柔軟さを取り入れることで対人運と財運が滑らかに巡ります' },
    water: { trait: '繊細な洞察力と柔軟な知性を備え、時代の変化を敏感に読み取ります', balance: '土の安定感と木の表現力を意識すると、直感が確かな成果に結びつきます' },
  },
};

export function computeDualChart(input: BirthInput, lang: Lang): FullChartResult {
  const parts = input.date.split('-').map(Number);
  const rawY = parts[0] || 1995;
  const rawM = parts[1] || 8;
  const rawD = parts[2] || 16;
  const unknownTime = Boolean(input.unknownTime);
  const rawH = unknownTime ? 12 : Number.isFinite(input.hour) ? input.hour : 14;
  const rawMin = unknownTime ? 0 : Number.isFinite(input.minute) ? input.minute : 30;
  const lateZiRule: LateZiRule = input.lateZiRule === 'forward' ? 'forward' : 'current';
  const ziweiSchool: ZiweiSchool = input.ziweiSchool === 'zhongzhou' ? 'zhongzhou' : 'default';
  const leapMonthRule: LeapMonthRule = input.leapMonthRule === 'prev' ? 'prev' : 'split15';
  const applyChinaDst = input.applyChinaDst !== false;

  const loc = resolveCityLocally(input.regionId, input.city);
  const baseSolar =
    input.calendar === 'lunar'
      ? Lunar.fromYmdHms(rawY, input.isLeapMonth ? -rawM : rawM, rawD, rawH, rawMin, 0).getSolar()
      : Solar.fromYmdHms(rawY, rawM, rawD, rawH, rawMin, 0);

  const trueSolar = calcTrueSolarTime(
    baseSolar.getYear(),
    baseSolar.getMonth(),
    baseSolar.getDay(),
    baseSolar.getHour(),
    baseSolar.getMinute(),
    loc,
    applyChinaDst
  );

  const solarObj = Solar.fromYmdHms(trueSolar.year, trueSolar.month, trueSolar.day, trueSolar.hour, trueSolar.minute, 0);
  const lunarObj = solarObj.getLunar();
  const ec = lunarObj.getEightChar();
  // sect=2: 23:00-00:00 晚子時算當日日柱 (current); sect=1: 23:00 換次日日柱 (forward)
  ec.setSect(lateZiRule === 'forward' ? 1 : 2);

  const buildHidden = (hGans: string[], hSS: string[]) =>
    hGans.map((g, i) => ({ gan: g, tenGod: locTerm(hSS[i] || '', lang) }));

  const extShenShaCtx: ExtendedShenShaContext = {
    yearGan: ec.getYearGan(),
    yearZhi: ec.getYearZhi(),
    monthGan: ec.getMonthGan(),
    monthZhi: ec.getMonthZhi(),
    dayGan: ec.getDayGan(),
    dayZhi: ec.getDayZhi(),
    timeGan: ec.getTimeGan(),
    timeZhi: ec.getTimeZhi(),
    gender: input.gender,
    yearNaYin: ec.getYearNaYin(),
    yearXunKong: ec.getYearXunKong(),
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
      gan: ec.getYearGan(),
      zhi: ec.getYearZhi(),
      ganElement: GAN_EL[ec.getYearGan()] || 'wood',
      zhiElement: ZHI_EL[ec.getYearZhi()] || 'wood',
      tenGod: locTerm(ec.getYearShiShenGan(), lang),
      hiddenStems: buildHidden(ec.getYearHideGan(), ec.getYearShiShenZhi()),
      naYin: locNaYin(ec.getYearNaYin(), lang),
      lifeStage: locTerm(ec.getYearDiShi(), lang),
      selfSeat: getTwelveStage(ec.getYearGan(), ec.getYearZhi(), lang),
      xunKong: ec.getYearXunKong(),
      pillarShenSha: computeColumnShenSha(ec.getYearGan(), ec.getYearZhi(), extShenShaCtx, 'year').map((s) => s.name),
    },
    {
      gan: ec.getMonthGan(),
      zhi: ec.getMonthZhi(),
      ganElement: GAN_EL[ec.getMonthGan()] || 'fire',
      zhiElement: ZHI_EL[ec.getMonthZhi()] || 'fire',
      tenGod: locTerm(ec.getMonthShiShenGan(), lang),
      hiddenStems: buildHidden(ec.getMonthHideGan(), ec.getMonthShiShenZhi()),
      naYin: locNaYin(ec.getMonthNaYin(), lang),
      lifeStage: locTerm(ec.getMonthDiShi(), lang),
      selfSeat: getTwelveStage(ec.getMonthGan(), ec.getMonthZhi(), lang),
      xunKong: ec.getMonthXunKong(),
      pillarShenSha: computeColumnShenSha(ec.getMonthGan(), ec.getMonthZhi(), extShenShaCtx, 'month').map((s) => s.name),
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
    makeExtraPillar('taiYuan', '胎元', ec.getTaiYuan(), ec.getTaiYuanNaYin()),
    makeExtraPillar('mingGong', lang === 'zh-CN' ? '命宫' : '命宮', ec.getMingGong(), ec.getMingGongNaYin()),
    makeExtraPillar('shenGong', lang === 'zh-CN' ? '身宫' : '身宮', ec.getShenGong(), ec.getShenGongNaYin()),
  ];

  const strength = analyzeDayMasterStrength(pillars, lang, unknownTime);

  const activePillars = unknownTime ? pillars.slice(0, 3) : pillars;
  const elementCounts: Record<ElementKey, number> = { wood: 0, fire: 0, earth: 0, metal: 0, water: 0 };
  activePillars.forEach((p) => {
    elementCounts[p.ganElement] += 1;
    elementCounts[p.zhiElement] += 1;
  });

  const totalEl = unknownTime ? 6 : 8;
  const elementPercents: Record<ElementKey, number> = {
    wood: Math.round((elementCounts.wood / totalEl) * 100),
    fire: Math.round((elementCounts.fire / totalEl) * 100),
    earth: Math.round((elementCounts.earth / totalEl) * 100),
    metal: Math.round((elementCounts.metal / totalEl) * 100),
    water: Math.round((elementCounts.water / totalEl) * 100),
  };

  const sortedEls = (Object.keys(elementCounts) as ElementKey[]).sort((a, b) => elementCounts[b] - elementCounts[a]);
  const dominantElement = sortedEls[0];
  const lackingElement = sortedEls[sortedEls.length - 1];

  const gans = activePillars.map((p) => p.gan);
  const zhis = activePillars.map((p) => p.zhi);
  const interactions = analyzeInteractions(gans, zhis, lang);
  const legacyShenSha = analyzeShenSha(
    ec.getDayGan(),
    ec.getYearGan(),
    ec.getYearZhi(),
    ec.getMonthZhi(),
    ec.getDayZhi(),
    gans,
    zhis,
    lang
  );
  const fullShenShaReport = analyzeChartShenShaFull(pillars, extShenShaCtx);
  const shenSha = Array.from(new Set([...legacyShenSha, ...fullShenShaReport.coreNames]));

  const yun = ec.getYun(input.gender === 'male' ? 1 : 0);
  const prevJieObj = lunarObj.getPrevJie();
  const nextJieObj = lunarObj.getNextJie();
  const startYunText =
    lang === 'ja-JP'
      ? `出生後 ${yun.getStartYear()}年${yun.getStartMonth()}ヶ月${yun.getStartDay()}日で立運`
      : lang === 'zh-CN'
        ? `出生后 ${yun.getStartYear()}年${yun.getStartMonth()}个月${yun.getStartDay()}天 起运`
        : `出生後 ${yun.getStartYear()}年${yun.getStartMonth()}個月${yun.getStartDay()}天 起運`;

  const solarTerms: SolarTermsInfo = {
    prevJie: prevJieObj ? `${prevJieObj.getName()} ${prevJieObj.getSolar().toYmdHms().slice(0, 16)}` : '—',
    nextJie: nextJieObj ? `${nextJieObj.getName()} ${nextJieObj.getSolar().toYmdHms().slice(0, 16)}` : '—',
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
      const liuNianList: LiuNianItem[] = (dy.getLiuNian() || []).map((ln) => {
        const lnGz = ln.getGanZhi();
        const lg = lnGz.charAt(0);
        const lz = lnGz.charAt(1);
        const lnHidden = getHiddenStemsWithTenGod(ec.getDayGan(), lz, lang);
        const liuYueList: LiuYueItem[] = (ln.getLiuYue() || []).map((lm, mIdx) => {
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
        });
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
          liuYue: liuYueList,
        };
      });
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
        liuNian: liuNianList,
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
  const emptyOtherFallback = lang === 'ja-JP' ? '対宮借星' : lang === 'zh-CN' ? '借对宫星' : '借對宮星';

  const lifeStarsText = lifePalace.majorStars.map((s) => s.name).join('、') || emptyLifeFallback;
  const spouseStarsText = spousePalace.majorStars.map((s) => s.name).join('、') || emptyOtherFallback;
  const careerStarsText = careerPalace.majorStars.map((s) => s.name).join('、') || emptyOtherFallback;
  const wealthStarsText = wealthPalace.majorStars.map((s) => s.name).join('、') || emptyOtherFallback;

  const dayEl = pillars[2].ganElement;
  const traitInfo = ELEMENT_TRAITS[lang][dayEl];
  const elNameMap: Record<Lang, Record<ElementKey, string>> = {
    'zh-TW': { wood: '木', fire: '火', earth: '土', metal: '金', water: '水' },
    'zh-CN': { wood: '木', fire: '火', earth: '土', metal: '金', water: '水' },
    'ja-JP': { wood: '木', fire: '火', earth: '土', metal: '金', water: '水' },
  };
  const domName = elNameMap[lang][dominantElement];
  const lackName = elNameMap[lang][lackingElement];
  const dayNaYin = pillars[2].naYin;
  const monthTenGod = pillars[1].tenGod;
  const dayZhi = pillars[2].zhi;
  const currentDaYun = daYun.find((d) => curYear >= d.startYear && curYear <= d.endYear) || daYun[2] || daYun[0];
  const daYunText = currentDaYun
    ? `${currentDaYun.ganZhi}（${currentDaYun.startYear}–${currentDaYun.endYear}）`
    : '—';
  const hasQiSha = pillars.some((p) => p.tenGod.includes('殺') || p.tenGod.includes('杀') || p.tenGod.includes('偏官'));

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

  const curMutagensText = (curHoroscope.yearly?.mutagen || []).slice(0, 2).join('、') || lifeStarsText;

  // Explicit BaZi × Ziwei role division & tension reconciliation so the two systems never contradict each other
  const ziweiAssertiveRegex = /(紫微|七殺|七杀|破軍|破军|貪狼|贪狼|武曲|太陽|太阳|廉貞|廉贞)/;
  const ziweiGentleRegex = /(天同|太陰|太阴|天機|天机|天梁|天相)/;
  const hasAssertiveZiwei =
    ziweiAssertiveRegex.test(lifeStarsText) ||
    ziweiAssertiveRegex.test(careerStarsText) ||
    wealthPalace.majorStars.some((s) => s.mutagen && (s.mutagen.includes('祿') || s.mutagen.includes('禄') || s.mutagen.includes('權') || s.mutagen.includes('权')));
  const hasGentleZiwei = ziweiGentleRegex.test(lifeStarsText) || lifePalace.majorStars.length === 0;
  const isBaziWeak = strength.level === 'weak' || strength.level === 'very_weak';
  const isBaziStrong = strength.level === 'strong' || strength.level === 'very_strong';

  const synergyNote = unknownTime
    ? lang === 'ja-JP'
      ? '【合参の役割分担】出生時刻が未定のため、今回は八字「年・月・日」三柱で気質と五行の土台を読み解いています。紫微斗数の十二宮は出生時刻に大きく依存するため、正確な合参は時刻確認後（反推定盤）に行うのが確実です。'
      : lang === 'zh-CN'
        ? '【合参分工提示】因尚未确定出生时辰，当前以八字「年、月、日」三柱为你锚定先天五行底色与大运主轴；紫微十二宫高度依赖准确时辰，待日后核对生时后再行深度合参最为精准。'
        : '【合參分工提示】因尚未確定出生時辰，目前以八字「年、月、日」三柱為您錨定先天五行底色與大運主軸；紫微十二宮高度依賴準確時辰，待日後核對生時後再行深度合參最為精準。'
    : isBaziWeak && hasAssertiveZiwei
      ? lang === 'ja-JP'
        ? `【八字 × 紫微の合参解釈】八字では「${strength.levelLabel}」（エネルギー配分は繊細・持久型）である一方、紫微では命宮・官禄・財帛に推進力の強い星象が出ています。これは矛盾ではなく「内心の志やチャンスは大きいが、体力・集中力を一点に絞らないと消耗しやすい」という構造。八字でペース配分と土台を守り、紫微の星象で勝負どころを選ぶのが最善です。`
        : lang === 'zh-CN'
          ? `【八字 × 紫微合参分工】八字层面定调为「${strength.levelLabel}」（先天能量底色偏柔和、重蓄力），而紫微命宫／官禄／财帛带有进取星象或化禄权动力。两者并非结论打架，而是呈现「内心志向与外部机遇很强、但精力容易透支」的真实张力——以八字定节奏与补能，以紫微看切入点，借团队与系统托底而非单打独斗，最能把机缘化为实绩。`
          : `【八字 × 紫微合參分工】八字層面定調為「${strength.levelLabel}」（先天能量底色偏柔和、重蓄力），而紫微命宮／官祿／財帛帶有進取星象或化祿權動力。兩者並非結論打架，而是呈現「內心志向與外部機遇很強、但精力容易透支」的真實張力——以八字定節奏與補能，以紫微看切入點，借團隊與系統托底而非單打獨鬥，最能把機緣化為實績。`
      : isBaziStrong && hasGentleZiwei
        ? lang === 'ja-JP'
          ? `【八字 × 紫微の合参解釈】八字では「${strength.levelLabel}」（芯の強さと実行力の底力）を備えつつ、紫微命宮は「${lifeStarsText}」と穏やかな佇まい。外見は柔らかく見えても内側に強い軸があるため、自分の美学を貫く表現や発信で力を逃がすほど運気が澄み渡ります。`
          : lang === 'zh-CN'
            ? `【八字 × 紫微合参分工】八字层面为「${strength.levelLabel}」（内里主见与承载力很足），而紫微命宫呈现「${lifeStarsText}」的温润细腻气质。这正是外柔内刚的格局——八字给出充足的能量底座，紫微决定你用温和沟通与精细审美去释放才华，切忌把强劲动力压抑成内耗。`
            : `【八字 × 紫微合參分工】八字層面為「${strength.levelLabel}」（內裡主見與承載力很足），而紫微命宮呈現「${lifeStarsText}」的溫潤細膩氣質。這正是外柔內剛的格局——八字給出充足的能量底座，紫微決定您用溫和溝通與精細審美去釋放才華，切忌把強勁動力壓抑成內耗。`
        : lang === 'ja-JP'
          ? `【八字 × 紫微の合参分工】八字で「${strength.levelLabel}・五行の寒暖と大運の大きな流れ」を捉え、紫微斗数（${ruleMeta.ziweiSchoolLabel}）で「命宮 ${lifeStarsText}・官禄 ${careerStarsText} の具体的な行動傾向と対人象意」を重ねて読むことで、大局と細部の双方が噛み合います。`
          : lang === 'zh-CN'
            ? `【八字 × 紫微合参分工】本盘以子平八字锚定「${strength.levelLabel}、五行喜忌与十年大运起伏」，以紫微斗数（${ruleMeta.ziweiSchoolLabel}）细察「命宫 ${lifeStarsText}、官禄 ${careerStarsText} 的性格动机与事件象意」，一观大势节律、一察人间眉目，互相印证。`
            : `【八字 × 紫微合參分工】本盤以子平八字錨定「${strength.levelLabel}、五行喜忌與十年大運起伏」，以紫微斗數（${ruleMeta.ziweiSchoolLabel}）細察「命宮 ${lifeStarsText}、官祿 ${careerStarsText} 的性格動機與事件象意」，一觀大勢節律、一察人間眉目，互相印證。`;

  const juniorReading =
    lang === 'ja-JP'
      ? {
          overviewLead: `日干「${ec.getDayGan()}（${dayNaYin}）」× 紫微命宮「${lifeStarsText}」・${astrolabe.fiveElementsClass}。まずはこの命盤の全体像を6つの視点から俯瞰します。`,
          keywords: [
            `日干 ${ec.getDayGan()}（${elNameMap[lang][dayEl]}）`,
            `命宮 ${lifeStarsText}`,
            `身宮 ${bodyPalace.name}`,
            `${astrolabe.fiveElementsClass}`,
            ...(shenSha.slice(0, 1)),
          ],
          corePortrait: `日干「${ec.getDayGan()}」に月柱「${monthTenGod}」の気風が重なり、${traitInfo.trait}。紫微命宮は「${lifeStarsText}」、後天的な重心を示す身宮は「${bodyPalace.name}」にあるため、年齢を重ねるほど「${bodyPalace.name}」にまつわる領域が心の充実を左右します。`,
          careerWealth: `仕事観を映す官禄宮は「${careerStarsText}」、財の流れを映す財帛宮は「${wealthStarsText}」。原局で最も力強い「${domName}」の性質を活かし、単発の勝負より専門性や信頼の積み上げで収入の柱を太くする進め方が合っています。`,
          loveRelations: `夫妻宮「${spouseStarsText}」と日支「${dayZhi}」から見ると、表面的な盛り上がりよりも「安心して本音を置ける空気感」を重んじるタイプです。親しい相手ほど言葉数を省きすぎず、小さな感謝や境界線を穏やかに伝えることで良縁が育ちます。`,
          elementAndStars: `五行は「${domName}」が際立ち「${lackName}」が控えめな配分です（${traitInfo.balance}）。${glossSentence}`,
          timingRhythm: `現在の十年大運は「${daYunText}」、${curYear}年の流年は官禄・夫妻の軸と四化（${curMutagensText}）に光が当たります。春から夏にかけて優先順位を絞り、秋以降に手応えのある一手を打つと運気と歩幅が合いやすくなります。`,
          bottleneck: `この命盤の最大の落とし穴は「頭の中で考えすぎて動き出しが遅れること」または「自分で抱え込みすぎること」。完璧を待たず7割で試す余白を持つと、本来の強みが一気に伸びます。`,
          yearlyHint: `今歳は官禄宮「${careerStarsText}」と夫妻宮「${spouseStarsText}」に静かな転機の気配。焦らず土台を整えるほど秋以降が軽やかになります。`,
          synergyNote,
        }
      : lang === 'zh-CN'
        ? {
            overviewLead: `日主「${ec.getDayGan()}（${dayNaYin}）」合参紫微命宫「${lifeStarsText}」· ${astrolabe.fiveElementsClass}。以下从性格、事业财脉、感情、五行神煞与当下大运六个维度，替你先看清整张盘的轮廓。`,
            keywords: [
              `日主 ${ec.getDayGan()}`,
              `命宫 ${lifeStarsText}`,
              `身宫落${bodyPalace.name}`,
              `${astrolabe.fiveElementsClass}`,
              ...(shenSha.slice(0, 1)),
            ],
            corePortrait: `日主「${ec.getDayGan()}」坐落于「${dayNaYin}」，月令见「${monthTenGod}」，${traitInfo.trait}。紫微命宫坐「${lifeStarsText}」，后天重心「身宫」落在「${bodyPalace.name}」——外在给人温和有分寸的印象，随着阅历增加，你会越来越把心力投向与「${bodyPalace.name}」相关的真实满足感。`,
            careerWealth: `紫微官禄宫见「${careerStarsText}」，财帛宫见「${wealthStarsText}」，配合八字原局最旺的「${domName}」气场来看：你不适合一味拼消耗的粗放路线，更适合把专业感、个人风格或稳定口碑做深，靠长期复利与精准合作放大财脉。`,
            loveRelations: `紫微夫妻宫见「${spouseStarsText}」，对照八字日支「${dayZhi}」，你在感情与亲密关系里非常看重「精神同频」与相处的松弛感。容易在心里替对方设想很多，却未必全部说出口；挑伴侣时优先看对方是否情绪稳定、懂得接住你的节奏。`,
            elementAndStars: `原局五行以「${domName}」气偏旺、「${lackName}」气较弱，${traitInfo.balance}。${glossSentence}`,
            timingRhythm: `当前所行十年大运为「${daYunText}」，${curYear} 流年四化牵动「${curMutagensText}」并映照官禄与夫妻两宫。今年主基调是「做减法、守主线」：上半年适合梳理方向与蓄力，下半年再顺势推进重要决定，比盲目铺摊子更稳妥。`,
            bottleneck: `这张盘最需要留意的盲点，是遇到重要抉择时容易思虑过深、或在心里默默给自己上发条。与其等百分百确定才出发，不如先迈出可控的小步子，并在生活里留足独处与放空的余白。`,
            yearlyHint: `今年流年牵动官禄「${careerStarsText}」与夫妻「${spouseStarsText}」两宫，重在收束多余消耗、守住心里最在意的主线。`,
            synergyNote,
          }
        : {
            overviewLead: `日主「${ec.getDayGan()}（${dayNaYin}）」合參紫微命宮「${lifeStarsText}」· ${astrolabe.fiveElementsClass}。以下從性格、事業財脈、感情、五行神煞與當下大運六個維度，替你先看清整張盤的輪廓。`,
            keywords: [
              `日主 ${ec.getDayGan()}`,
              `命宮 ${lifeStarsText}`,
              `身宮落${bodyPalace.name}`,
              `${astrolabe.fiveElementsClass}`,
              ...(shenSha.slice(0, 1)),
            ],
            corePortrait: `日主「${ec.getDayGan()}」坐落於「${dayNaYin}」，月令見「${monthTenGod}」，${traitInfo.trait}。紫微命宮坐「${lifeStarsText}」，後天重心「身宮」落在「${bodyPalace.name}」——外在給人溫和有分寸的印象，隨著閱歷增加，你會越來越把心力投向與「${bodyPalace.name}」相關的真實滿足感。`,
            careerWealth: `紫微官祿宮見「${careerStarsText}」，財帛宮見「${wealthStarsText}」，配合八字原局最旺的「${domName}」氣場來看：你不適合一味拚消耗的粗放路線，更適合把專業感、個人風格或穩定口碑做深，靠長期複利與精準合作放大財脈。`,
            loveRelations: `紫微夫妻宮見「${spouseStarsText}」，對照八字日支「${dayZhi}」，你在感情與親密關係裡非常看重「精神同頻」與相處的鬆弛感。容易在心裡替對方設想很多，卻未必全部說出口；挑伴侶時優先看對方是否情緒穩定、懂得接住你的節奏。`,
            elementAndStars: `原局五行以「${domName}」氣偏旺、「${lackName}」氣較弱，${traitInfo.balance}。${glossSentence}`,
            timingRhythm: `當前所行十年大運為「${daYunText}」，${curYear} 流年四化牽動「${curMutagensText}」並映照官祿與夫妻兩宮。今年主基調是「做減法、守主線」：上半年適合梳理方向與蓄力，下半年再順勢推進重要決定，比盲目鋪攤子更穩妥。`,
            bottleneck: `這張盤最需要留意的盲點，是遇到重要抉擇時容易思慮過深、或在心裡默默給自己上發條。與其等百分百確定才出發，不如先邁出可控的小步子，並在生活裡留足獨處與放空的餘白。`,
            yearlyHint: `今年流年牽動官祿「${careerStarsText}」與夫妻「${spouseStarsText}」兩宮，重在收束多餘消耗、守住心裡最在意的主線。`,
            synergyNote,
          };

  // 3-year horoscope starting from current year
  const years = [curYear, curYear + 1, curYear + 2];
  const siHuaOrder: ('祿' | '權' | '科' | '忌')[] = ['祿', '權', '科', '忌'];

  const forecasts: YearlyForecast[] = years.map((yr, idx) => {
    const gz = Solar.fromYmd(yr, 6, 15).getLunar().getYearInGanZhiExact();
    const hObj = astrolabe.horoscope(`${yr}-06-15`, timeIndex);
    const rawMutagens = hObj.yearly?.mutagen || [];
    const mutagens = siHuaOrder.map((type, i) => ({ type, star: rawMutagens[i] || '—' }));
    const yBranch = `${hObj.yearly?.heavenlyStem || ''}${hObj.yearly?.earthlyBranch || ''}`;

    if (lang === 'ja-JP') {
      const themes = [
        {
          f: `${yr}年（${gz}）は流年が「${yBranch}」に入り、停滞していた流れに新しい風が吹く転換期。日干「${ec.getDayGan()}」にとって自己表現とネットワーク拡張が追い風となります。`,
          c: `官禄宮「${careerStarsText}」と流年四化（${mutagens[0].star}化禄・${mutagens[1].star}化権）が共鳴し、専門性を形にする好機。単独行動より信頼できる協力者との連携が財運を押し上げます。`,
          l: `夫妻宮「${spouseStarsText}」に穏やかな調和の兆し。相手との距離感を言葉で丁寧にすり合わせるほど、秋以降に深い安心感が生まれます。`,
          a: `春先は準備と整理に充て、夏以降の決断にエネルギーを集中させてください。直感を信じつつ、契約や金銭面は数字で二重確認すると万全です。`,
        },
        {
          f: `${yr}年（${gz}）は実務と収穫の年。前年に蒔いた種が目に見える評価へと変わり、生活リズムや拠点にも前向きな刷新が訪れます。`,
          c: `財帛と官禄のラインが活性化し、副収入や新プロジェクトの打診が増えやすい時期。量より質を選び、単価と信頼を高める戦略が奏功します。`,
          l: `過去のこだわりを手放すことで、自然体で寄り添えるご縁が近づきます。既婚・パートナーがいる方は共通の長期目標を立てると絆が深まります。`,
          a: `「${mutagens[3].star}化忌」の領域では完璧主義を緩めることが鍵。週に一度は思考を休める静かな時間を確保しましょう。`,
        },
        {
          f: `${yr}年（${gz}）は視野が一段広がる飛躍と安定のサイクル。長期的なポジションを確立し、次の10年大運に向けた土台が完成します。`,
          c: `マネジメントや発信・ブランド構築に適した運気。あなたの知見を体系化して外へ届けるほど、長期的な信用資産が積み上がります。`,
          l: `価値観の合う人との再会や深まりが期待できる一年。表面的な条件より、会話のテンポと心の余白を基準に選ぶと後悔がありません。`,
          a: `移動や学びへの投資が最大の開運アクション。年末に向けて余剰資金と体力の配分を整えておくと理想的な着地になります。`,
        },
      ][idx];
      return { year: yr, ganZhi: gz, ziweiBranch: yBranch, mutagens, fortuneText: themes.f, careerText: themes.c, loveText: themes.l, adviceText: themes.a };
    }

    const isCN = lang === 'zh-CN';
    const themes = [
      {
        f: isCN
          ? `${yr}年（${gz}）流年落入「${yBranch}」，如风吹平原，是打破旧惯性、重整人生节奏的关键起手年。对日主「${ec.getDayGan()}」而言，上半年宜梳理主线，下半年顺势放大影响力。`
          : `${yr}年（${gz}）流年落入「${yBranch}」，如風吹平原，是打破舊慣性、重整人生節奏的關鍵起手年。對日主「${ec.getDayGan()}」而言，上半年宜梳理主線，下半年順勢放大影響力。`,
        c: isCN
          ? `官禄宫「${careerStarsText}」得流年四化「${mutagens[0].star}化禄、${mutagens[1].star}化权、${mutagens[2].star}化科」引动，利于把既有专业产品化或建立个人口碑。财务宜稳中求进，忌盲目跟风高波动标的。`
          : `官祿宮「${careerStarsText}」得流年四化「${mutagens[0].star}化祿、${mutagens[1].star}化權、${mutagens[2].star}化科」引動，利於把既有專業產品化或建立個人口碑。財務宜穩中求進，忌盲目跟風高波動標的。`,
        l: isCN
          ? `夫妻宫「${spouseStarsText}」与流年气场相映，感情重在「节奏同频」而非单向迎合。单身者易在专业圈层或跨城交流中遇良缘；有伴者宜在秋季前把现实规划聊透，关系将更笃定。`
          : `夫妻宮「${spouseStarsText}」與流年氣場相映，感情重在「節奏同頻」而非單向迎合。單身者易在專業圈層或跨城交流中遇良緣；有伴者宜在秋季前把現實規劃聊透，關係將更篤定。`,
        a: isCN
          ? `留意「${mutagens[3].star}化忌」带来的情绪紧绷或琐事牵绊：凡事留三成余地，重要签约与转职优先落在农历四月、八月与十月。`
          : `留意「${mutagens[3].star}化忌」帶來的情緒緊繃或瑣事牽絆：凡事留三成餘地，重要簽約與轉職優先落在農曆四月、八月與十月。`,
      },
      {
        f: isCN
          ? `${yr}年（${gz}）流年入「${yBranch}」，进入「耕耘兑现」之年。前一年埋下的伏笔开始显露回报，事业与居住环境均可能迎来良性升级。`
          : `${yr}年（${gz}）流年入「${yBranch}」，進入「耕耘兌現」之年。前一年埋下的伏筆開始顯露回報，事業與居住環境均可能迎來良性升級。`,
        c: isCN
          ? `财帛与官禄三方交会，适合拓展高客单价合作或深耕长期资产。流年「${mutagens[0].star}化禄」指向资源主动靠拢，切忌因过度谦让错失主导权。`
          : `財帛與官祿三方交會，適合拓展高客單價合作或深耕長期資產。流年「${mutagens[0].star}化祿」指向資源主動靠攏，切忌因過度謙讓錯失主導權。`,
        l: isCN
          ? `人际圈层趋于精简而高质量，不再为无效社交消耗心力。感情上适合从试探走向明确承诺，彼此分担现实压力反而让亲密度倍增。`
          : `人際圈層趨於精簡而高品質，不再為無效社交消耗心力。感情上適合從試探走向明確承諾，彼此分擔現實壓力反而讓親密度倍增。`,
        a: isCN
          ? `今年最怕「既要又要」导致精力分散。守住核心两条主线，其余枝节大胆做减法，便是最大趋吉之道。`
          : `今年最怕「既要又要」導致精力分散。守住核心兩條主線，其餘枝節大膽做減法，便是最大趨吉之道。`,
      },
      {
        f: isCN
          ? `${yr}年（${gz}）流年转入「${yBranch}」，气象渐趋开阔舒展，是从个人单打独斗迈向格局跃升的收获窗口。`
          : `${yr}年（${gz}）流年轉入「${yBranch}」，氣象漸趨開闊舒展，是從個人單打獨鬥邁向格局躍升的收穫視窗。`,
        c: isCN
          ? `流年「${mutagens[1].star}化权、${mutagens[2].star}化科」加持声望与话语权，极利于带团队、立品牌或跨地域业务拓展，中长期财运曲线明显抬升。`
          : `流年「${mutagens[1].star}化權、${mutagens[2].star}化科」加持聲望與話語權，極利於帶團隊、立品牌或跨地域業務拓展，中長期財運曲線明顯抬升。`,
        l: isCN
          ? `阴阳交泰、情感趋于平稳深厚。懂得在亲密中保留彼此独立空间，感情与家庭将成为你向外冲刺最稳固的后盾。`
          : `陰陽交泰、感情趨於平穩深厚。懂得在親密中保留彼此獨立空間，感情與家庭將成為你向外衝刺最穩固的後盾。`,
        a: isCN
          ? `多做跨界学习与长途出行以引动驿马吉气，年末预留现金流与休养期，为下一步十年大运蓄力。`
          : `多做跨界學習與長途出行以引動驛馬吉氣，年末預留現金流與休養期，為下一步十年大運蓄力。`,
      },
    ][idx];
    return { year: yr, ganZhi: gz, ziweiBranch: yBranch, mutagens, fortuneText: themes.f, careerText: themes.c, loveText: themes.l, adviceText: themes.a };
  });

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
    forecasts,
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

export function computeCompatibility(
  inputA: BirthInput,
  inputB: BirthInput,
  relationType: RelationType,
  lang: Lang
): CompatibilityResult {
  const chartA = computeDualChart(inputA, lang);
  const chartB = computeDualChart(inputB, lang);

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
    const combined = cA + cB;
    elementComplement[el] = Math.min(100, Math.round((combined / 16) * 260));
    if ((cA === 0 && cB >= 2) || (cB === 0 && cA >= 2)) {
      compBonus += 6;
    } else if (cA === 0 && cB === 0) {
      sharedLackingCount += 1;
    }
  });
  // Extra classical XiYong (喜用神) mutual nourishment bonus
  const favA = new Set(chartA.bazi.strength.favorableElements || []);
  const favB = new Set(chartB.bazi.strength.favorableElements || []);
  if (favA.has(chartB.bazi.dominantElement)) compBonus += 5;
  if (favB.has(chartA.bazi.dominantElement)) compBonus += 5;
  if (favA.has(elB)) compBonus += 3;
  if (favB.has(elA)) compBonus += 3;
  const imbalancePenalty =
    (sharedLackingCount >= 1 && chartA.bazi.dominantElement === chartB.bazi.dominantElement ? 5 : 0) +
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
      highlights.push(lang === 'ja-JP' ? `日支三合（${dayZhiA}×${dayZhiB}）` : lang === 'zh-CN' ? `夫妻宫日支三合（${dayZhiA}${dayZhiB}）` : `夫妻宮日支三合（${dayZhiA}${dayZhiB}）`);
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
      highlights.push(lang === 'ja-JP' ? `日支三合（${dayZhiA}×${dayZhiB}）・暮らしの呼吸が合う` : lang === 'zh-CN' ? `夫妻宫日支三合（${dayZhiA}${dayZhiB}）・居家同心` : `夫妻宮日支三合（${dayZhiA}${dayZhiB}）・居家同心`);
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
      highlights.push(lang === 'ja-JP' ? `月支三合（${monthZhiA}×${monthZhiB}）・推進力が噛み合う` : lang === 'zh-CN' ? `月支三合（${monthZhiA}${monthZhiB}）・项目推进合拍` : `月支三合（${monthZhiA}${monthZhiB}）・項目推進合拍`);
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

  score = Math.max(50, Math.min(100, Math.round(score)));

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

  let freeSummary = '';
  let fullChapters: { title: string; content: string }[] = [];

  if (relationType === 'romantic') {
    freeSummary = isJP
      ? `【恋人相性】${nameA}様（日干${dmA}・命宮${lifeA}）と${nameB}様（日干${dmB}・命宮${lifeB}）の恋愛相性は ${score}%。夫妻宮（${spouseA} × ${spouseB}）の響き合いから、一緒にいるほど安心感と会話の心地よさが増す組み合わせです。愛情表現のテンポ差だけ意識して言葉にすると、より穏やかに愛を育めます。`
      : isCN
        ? `【恋人伴侣视角】${nameA}（日主${dmA}・命宫${lifeA}）与${nameB}（日主${dmB}・命宫${lifeB}）恋爱契合度为 ${score}%。从夫妻宫「${spouseA}」与「${spouseB}」的呼应来看，两人自带天然的情感吸引力与日常默契；唯独面对压力时表达情绪的速度不同，读懂彼此的「安抚方式」便能越处越甜。`
        : `【戀人伴侶視角】${nameA}（日主${dmA}・命宮${lifeA}）與${nameB}（日主${dmB}・命宮${lifeB}）戀愛契合度為 ${score}%。從夫妻宮「${spouseA}」與「${spouseB}」的呼應來看，兩人自帶天然的情感吸引力與日常默契；唯獨面對壓力時表達情緒的速度不同，讀懂彼此的「安撫方式」便能越處越甜。`;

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
    freeSummary = isJP
      ? `【曖昧・進展視点】${nameA}様（${dmA}・${lifeA}）と${nameB}様（${dmB}・${lifeB}）の進展ポテンシャルは ${score}%。月支（${monthZhiA} × ${monthZhiB}）の空気感から、お互いに気になりつつも「相手の本音待ち」になりやすい配置です。駆け引きより、軽い誘いを一つ具体化すると一気に距離が縮まります。`
      : isCN
        ? `【暧昧推进视角】${nameA}（日主${dmA}・命宫${lifeA}）与${nameB}（日主${dmB}・命宫${lifeB}）的破冰升温指数为 ${score}%。结合月柱「${monthZhiA} × ${monthZhiB}」的交际磁场来看，两人之间并不缺好感，真正卡住关系的往往是双方都在悄悄观察、怕先表态会失衡；用轻松具体的邀约替代反复试探，最容易自然推进。`
        : `【曖昧推進視角】${nameA}（日主${dmA}・命宮${lifeA}）與${nameB}（日主${dmB}・命宮${lifeB}）的破冰升溫指數為 ${score}%。結合月柱「${monthZhiA} × ${monthZhiB}」的交際磁場來看，兩人之間並不缺好感，真正卡住關係的往往是雙方都在悄悄觀察、怕先表態會失衡；用輕鬆具體的邀約替代反覆試探，最容易自然推進。`;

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
    freeSummary = isJP
      ? `【結婚・長期視点】${nameA}様と${nameB}様の長期安定度は ${score}%。日支（${dayZhiA} × ${dayZhiB}）と時支（${hourZhiA} × ${hourZhiB}）の噛み合わせ、さらに五行の補完構造から見ると、派手さよりも「日常を共に整える力」が光る組み合わせです。家計・休養・家事のルールを早めに共有するほど揺るがない土台が築けます。`
      : isCN
        ? `【婚姻长久视角】${nameA}与${nameB}的长期居家稳固度为 ${score}%。合参日支夫妻宫（${dayZhiA} × ${dayZhiB}）与时支生活步调（${hourZhiA} × ${hourZhiB}），两人的底色重在「过日子的互相托底」而非一时浪漫；把财务观念、休假节奏与双方原生家庭边界先聊透，越往中后段越显安稳。`
        : `【婚姻長久視角】${nameA}與${nameB}的長期居家穩固度為 ${score}%。合參日支夫妻宮（${dayZhiA} × ${dayZhiB}）與時支生活步調（${hourZhiA} × ${hourZhiB}），兩人的底色重在「過日子的互相托底」而非一時浪漫；把財務觀念、休假節奏與雙方原生家庭邊界先聊透，越往中後段越顯安穩。`;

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
    freeSummary = isJP
      ? `【友情・親友相性】${nameA}様（日干${dmA}・交友宮${friendsA}）と${nameB}様（日干${dmB}・交友宮${friendsB}）の友情シナジーは ${score}%。福徳宮（${fudeA} × ${fudeB}）の精神的な波長が近く、無理に気を使わなくても自然体で笑い合える知己の配置です。連絡頻度に縛られず、必要な時にすぐ駆けつけ合える心地よい絆が長く続きます。`
      : isCN
        ? `【友情挚友视角】${nameA}（日主${dmA}・交友宫${friendsA}）与${nameB}（日主${dmB}・交友宫${friendsB}）的友情契合度为 ${score}%。合参双方福德宫「${fudeA} × ${fudeB}」的精神趣味，你们是少有的「不必时刻寒暄、一见面就能瞬间接上话」的同频知己；既有聊废话的松弛感，也在低谷时能给彼此不评判的情绪托底。`
        : `【友情摯友視角】${nameA}（日主${dmA}・交友宮${friendsA}）與${nameB}（日主${dmB}・交友宮${friendsB}）的友情契合度為 ${score}%。合參雙方福德宮「${fudeA} × ${fudeB}」的精神趣味，你們是少有的「不必時刻寒暄、一見面就能瞬間接上話」的同頻知己；既有聊日常的鬆弛感，也在低谷時能給彼此不評判的情緒托底。`;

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
    freeSummary = isJP
      ? `【家族・親子親族視点】${nameA}様（日干${dmA}・田宅宮${homeA}）と${nameB}様（日干${dmB}・父母宮${parentsB}）の家族調和度は ${score}%。五行の生扶関係から、根底にある愛情と守り合う気持ちはとても深い二人です。心配ゆえの言葉を「信頼と応援」に言い換えるだけで、家庭の空気がぐっと温かく軽やかになります。`
      : isCN
        ? `【父母亲属・家人视角】${nameA}（日主${dmA}・田宅宫${homeA}）与${nameB}（日主${dmB}・父母宫${parentsB}）的亲缘和谐度为 ${score}%。从八字五行生扶与紫微家庭宫位来看，两人骨子里非常在乎彼此，只是表达爱的方式一个偏「叮嘱操心」、一个偏「报喜不报忧」；少三分控制与说教、多三分尊重边界，亲情最是滋养。`
        : `【父母親屬・家人視角】${nameA}（日主${dmA}・田宅宮${homeA}）與${nameB}（日主${dmB}・父母宮${parentsB}）的親緣和諧度為 ${score}%。從八字五行生扶與紫微家庭宮位來看，兩人骨子裡非常在乎彼此，只是表達愛的方式一個偏「叮囑操心」、一個偏「報喜不報憂」；少三分控制與說教、多三分尊重邊界，親情最是滋養。`;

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
    freeSummary = isJP
      ? `【ビジネス共創視点】${nameA}様（官禄宮${careerA}）と${nameB}様（官禄宮${careerB}）のパートナー適性は ${score}%。月支（${monthZhiA} × ${monthZhiB}）と五行の補完から、発想・推進と実務・守りの役割が綺麗に分かれやすい配置です。意思決定の最終責任と利益配分を最初に文書化しておくと、高い成果を長く維持できます。`
      : isCN
        ? `【事业合伙视角】${nameA}（官禄宫${careerA}）与${nameB}（官禄宫${careerB}）的合作契合度为 ${score}%。结合月柱「${monthZhiA} × ${monthZhiB}」与五行互补结构，两人在「对外开拓／创意策划」与「对内风控／落地执行」上容易形成互补；只要先明确决策拍板权与分润机制，合作效率远胜单打独斗。`
        : `【事業合夥視角】${nameA}（官祿宮${careerA}）與${nameB}（官祿宮${careerB}）的合作契合度為 ${score}%。結合月柱「${monthZhiA} × ${monthZhiB}」與五行互補結構，兩人在「對外開拓／創意策劃」與「對內風控／落地執行」上容易形成互補；只要先明確決策拍板權與分潤機制，合作效率遠勝單打獨鬥。`;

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
    fullChapters,
  };
}
