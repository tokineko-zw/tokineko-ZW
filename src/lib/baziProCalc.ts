import type { ElementKey } from './astroEngine';
import type { Lang } from './i18n';

export const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'] as const;
export const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'] as const;

export const STEM_ELEMENT: Record<string, ElementKey> = {
  甲: 'wood', 乙: 'wood', 丙: 'fire', 丁: 'fire', 戊: 'earth',
  己: 'earth', 庚: 'metal', 辛: 'metal', 壬: 'water', 癸: 'water',
};

export const BRANCH_ELEMENT: Record<string, ElementKey> = {
  子: 'water', 丑: 'earth', 寅: 'wood', 卯: 'wood', 辰: 'earth', 巳: 'fire',
  午: 'fire', 未: 'earth', 申: 'metal', 酉: 'metal', 戌: 'earth', 亥: 'water',
};

export const HIDDEN_STEMS_MAP: Record<string, string[]> = {
  子: ['癸'],
  丑: ['己', '癸', '辛'],
  寅: ['甲', '丙', '戊'],
  卯: ['乙'],
  辰: ['戊', '乙', '癸'],
  巳: ['丙', '庚', '戊'],
  午: ['丁', '己'],
  未: ['己', '丁', '乙'],
  申: ['庚', '壬', '戊'],
  酉: ['辛'],
  戌: ['戊', '辛', '丁'],
  亥: ['壬', '甲'],
};

const EL_IDX: Record<ElementKey, number> = { wood: 0, fire: 1, earth: 2, metal: 3, water: 4 };

const TEN_GOD_CN: Record<string, string> = {
  '0_same': '比肩', '0_diff': '劫财',
  '1_same': '食神', '1_diff': '伤官',
  '2_same': '偏财', '2_diff': '正财',
  '3_same': '七杀', '3_diff': '正官',
  '4_same': '偏印', '4_diff': '正印',
};

const TERM_LOC: Record<Lang, Record<string, string>> = {
  'zh-CN': {},
  'zh-TW': {
    劫财: '劫財', 伤官: '傷官', 偏财: '偏財', 正财: '正財', 七杀: '七殺',
    长生: '長生', 冠带: '冠帶', 临官: '臨官', 绝: '絕', 养: '養',
    天乙贵人: '天乙貴人', 天官贵人: '天官貴人', 太极贵人: '太極貴人', 十干学堂: '十干學堂',
    福星贵人: '福星貴人', 三奇贵人: '三奇貴人', 文昌贵人: '文昌貴人', 驿马: '驛馬',
    华盖: '華蓋', 将星: '將星', 禄神: '祿神', 红鸾: '紅鸞', 天喜: '天喜',
    天德贵人: '天德貴人', 月德贵人: '月德貴人', 国印贵人: '國印貴人', 帝座: '帝座',
    羊刃: '羊刃', 金舆: '金輿', 桃花: '桃花',
  },
  'ja-JP': {
    比肩: '比肩', 劫财: '劫財', 食神: '食神', 伤官: '傷官',
    偏财: '偏財', 正财: '正財', 七杀: '偏官', 正官: '正官',
    偏印: '偏印', 正印: '印綬',
    长生: '長生', 沐浴: '沐浴', 冠带: '冠帯', 临官: '建禄',
    帝旺: '帝旺', 衰: '衰', 病: '病', 死: '死',
    墓: '墓', 绝: '絶', 胎: '胎', 养: '養',
    天乙贵人: '天乙貴人', 天官贵人: '天官貴人', 太极贵人: '太極貴人', 十干学堂: '十干学堂',
    福星贵人: '福星貴人', 三奇贵人: '三奇貴人', 文昌贵人: '文昌貴人', 桃花: '咸池',
    驿马: '駅馬', 华盖: '華蓋', 羊刃: '羊刃', 将星: '将星', 禄神: '禄神',
    红鸾: '紅鸞', 天喜: '天喜', 天德贵人: '天徳貴人', 月德贵人: '月徳貴人', 国印贵人: '国印貴人',
    帝座: '帝座', 金舆: '金輿',
  },
};

export function locProTerm(term: string, lang: Lang): string {
  return TERM_LOC[lang]?.[term] || term;
}

export function getTenGod(dayGan: string, targetGan: string, lang: Lang): string {
  const dmIdx = STEMS.indexOf(dayGan as (typeof STEMS)[number]);
  const tgIdx = STEMS.indexOf(targetGan as (typeof STEMS)[number]);
  if (dmIdx < 0 || tgIdx < 0) return '—';
  const dmEl = EL_IDX[STEM_ELEMENT[dayGan]];
  const tgEl = EL_IDX[STEM_ELEMENT[targetGan]];
  const diff = (tgEl - dmEl + 5) % 5;
  const polarity = dmIdx % 2 === tgIdx % 2 ? 'same' : 'diff';
  const base = TEN_GOD_CN[`${diff}_${polarity}`] || '比肩';
  return locProTerm(base, lang);
}

export function getHiddenStemsWithTenGod(dayGan: string, zhi: string, lang: Lang): { gan: string; tenGod: string }[] {
  const stems = HIDDEN_STEMS_MAP[zhi] || [];
  return stems.map((g) => ({
    gan: g,
    tenGod: getTenGod(dayGan, g, lang),
  }));
}

const TWELVE_STAGES_CN = ['长生', '沐浴', '冠带', '临官', '帝旺', '衰', '病', '死', '墓', '绝', '胎', '养'];

// Authentic classical 12 life stages starting branch index (0=子 ... 11=亥) and direction (+1 forward, -1 reverse)
const CHANGSHENG_START: Record<string, { start: number; dir: 1 | -1 }> = {
  甲: { start: 11, dir: 1 },  // 亥
  乙: { start: 6, dir: -1 },  // 午
  丙: { start: 2, dir: 1 },   // 寅
  丁: { start: 9, dir: -1 },  // 酉
  戊: { start: 2, dir: 1 },   // 寅
  己: { start: 9, dir: -1 },  // 酉
  庚: { start: 5, dir: 1 },   // 巳
  辛: { start: 0, dir: -1 },  // 子
  壬: { start: 8, dir: 1 },   // 申
  癸: { start: 3, dir: -1 },  // 卯
};

export function getTwelveStage(gan: string, zhi: string, lang: Lang): string {
  const cfg = CHANGSHENG_START[gan];
  const zIdx = BRANCHES.indexOf(zhi as (typeof BRANCHES)[number]);
  if (!cfg || zIdx < 0) return '—';
  const offset = cfg.dir === 1 ? (zIdx - cfg.start + 12) % 12 : (cfg.start - zIdx + 12) % 12;
  return locProTerm(TWELVE_STAGES_CN[offset], lang);
}

const NAYIN_30: string[] = [
  '海中金', '炉中火', '大林木', '路旁土', '剑锋金',
  '山头火', '涧下水', '城头土', '白蜡金', '杨柳木',
  '泉中水', '屋上土', '霹雳火', '松柏木', '长流水',
  '砂中金', '山下火', '平地木', '壁上土', '金箔金',
  '覆灯火', '天河水', '大驿土', '钗钏金', '桑柘木',
  '大溪水', '沙中土', '天上火', '石榴木', '大海水',
];

const NAYIN_S2T_MAP: Record<string, string> = {
  头: '頭', 剑: '劍', 锋: '鋒', 涧: '澗', 长: '長', 杨: '楊',
  炉: '爐', 灯: '燈', 雳: '靂', 驿: '驛', 蜡: '蠟', 钗: '釵', 钏: '釧',
};

export function getGanZhiIndex(gan: string, zhi: string): number {
  const g = STEMS.indexOf(gan as (typeof STEMS)[number]);
  const z = BRANCHES.indexOf(zhi as (typeof BRANCHES)[number]);
  if (g < 0 || z < 0) return -1;
  for (let i = 0; i < 60; i++) {
    if (i % 10 === g && i % 12 === z) return i;
  }
  return -1;
}

export function getNaYinByGanZhi(gan: string, zhi: string, lang: Lang): string {
  const idx = getGanZhiIndex(gan, zhi);
  if (idx < 0) return '—';
  const raw = NAYIN_30[Math.floor(idx / 2)] || '—';
  if (lang !== 'zh-TW') return raw;
  return raw
    .split('')
    .map((c) => NAYIN_S2T_MAP[c] || c)
    .join('');
}

const XUNKONG_BY_XUN = ['戌亥', '申酉', '午未', '辰巳', '寅卯', '子丑'];

export function getXunKongByGanZhi(gan: string, zhi: string): string {
  const idx = getGanZhiIndex(gan, zhi);
  if (idx < 0) return '—';
  return XUNKONG_BY_XUN[Math.floor(idx / 10)] || '—';
}

export interface ShenShaContext {
  dayGan: string;
  yearGan: string;
  yearZhi: string;
  monthZhi: string;
  dayZhi: string;
  lang: Lang;
}

const TIAN_YI: Record<string, string[]> = {
  甲: ['丑', '未'], 戊: ['丑', '未'], 庚: ['丑', '未'], 乙: ['子', '申'], 己: ['子', '申'],
  丙: ['亥', '酉'], 丁: ['亥', '酉'], 壬: ['卯', '巳'], 癸: ['卯', '巳'], 辛: ['午', '寅'],
};
const TIAN_GUAN: Record<string, string[]> = {
  甲: ['未'], 乙: ['辰'], 丙: ['巳'], 丁: ['酉'], 戊: ['戌'],
  己: ['卯'], 庚: ['亥'], 辛: ['申'], 壬: ['寅'], 癸: ['午'],
};
const TAI_JI: Record<string, string[]> = {
  甲: ['子', '午'], 乙: ['子', '午'], 丙: ['卯', '酉'], 丁: ['卯', '酉'],
  戊: ['辰', '戌', '丑', '未'], 己: ['辰', '戌', '丑', '未'],
  庚: ['寅', '亥'], 辛: ['寅', '亥'], 壬: ['巳', '申'], 癸: ['巳', '申'],
};
const XUE_TANG: Record<string, string[]> = {
  甲: ['亥'], 乙: ['午'], 丙: ['寅'], 丁: ['酉'], 戊: ['寅'],
  己: ['酉'], 庚: ['巳'], 辛: ['子'], 壬: ['申'], 癸: ['卯'],
};
const FU_XING: Record<string, string[]> = {
  甲: ['寅', '子'], 丙: ['寅', '子'], 乙: ['丑', '卯'], 癸: ['丑', '卯'],
  丁: ['亥'], 戊: ['申'], 己: ['未'], 庚: ['午'], 辛: ['巳'], 壬: ['辰'],
};
const WEN_CHANG: Record<string, string[]> = {
  甲: ['巳'], 乙: ['午'], 丙: ['申'], 丁: ['酉'], 戊: ['申'],
  己: ['酉'], 庚: ['亥'], 辛: ['子'], 壬: ['寅'], 癸: ['卯'],
};
const LU_SHEN: Record<string, string[]> = {
  甲: ['寅'], 乙: ['卯'], 丙: ['巳'], 丁: ['午'], 戊: ['巳'],
  己: ['午'], 庚: ['申'], 辛: ['酉'], 壬: ['亥'], 癸: ['子'],
};
const GUO_YIN: Record<string, string[]> = {
  甲: ['戌'], 乙: ['亥'], 丙: ['丑'], 丁: ['寅'], 戊: ['丑'],
  己: ['寅'], 庚: ['辰'], 辛: ['巳'], 壬: ['未'], 癸: ['申'],
};
const DI_ZUO: Record<string, string[]> = {
  甲: ['卯'], 乙: ['寅'], 丙: ['午'], 丁: ['巳'], 戊: ['午'],
  己: ['巳'], 庚: ['酉'], 辛: ['申'], 壬: ['子'], 癸: ['亥'],
};
const YANG_REN: Record<string, string[]> = {
  甲: ['卯'], 丙: ['午'], 戊: ['午'], 庚: ['酉'], 壬: ['子'],
};
const JIN_YU: Record<string, string[]> = {
  甲: ['辰'], 乙: ['巳'], 丙: ['未'], 丁: ['申'], 戊: ['未'],
  己: ['申'], 庚: ['戌'], 辛: ['亥'], 壬: ['丑'], 癸: ['寅'],
};
const TIAN_DE_BY_MONTH: Record<string, string> = {
  寅: '丁', 卯: '申', 辰: '壬', 巳: '辛', 午: '亥', 未: '甲',
  申: '癸', 酉: '寅', 戌: '丙', 亥: '乙', 子: '巳', 丑: '庚',
};
const HONG_LUAN: Record<string, string> = {
  子: '卯', 丑: '寅', 寅: '丑', 卯: '子', 辰: '亥', 巳: '戌',
  午: '酉', 未: '申', 申: '未', 酉: '午', 戌: '巳', 亥: '辰',
};
const TIAN_XI: Record<string, string> = {
  子: '酉', 丑: '申', 寅: '未', 卯: '午', 辰: '巳', 巳: '辰',
  午: '卯', 未: '寅', 申: '丑', 酉: '子', 戌: '亥', 亥: '戌',
};

/**
 * Compute per-pillar ShenSha list (exact column attribution, like Wenzhen BaZi).
 */
export function getPillarShenSha(gan: string, zhi: string, ctx: ShenShaContext): string[] {
  const { dayGan, yearGan, yearZhi, monthZhi, dayZhi, lang } = ctx;
  const res = new Set<string>();
  const add = (cnName: string) => res.add(locProTerm(cnName, lang));

  if ((TIAN_YI[dayGan] || []).includes(zhi)) add('天乙贵人');
  if ((TIAN_GUAN[dayGan] || []).includes(zhi) || (TIAN_GUAN[yearGan] || []).includes(zhi)) add('天官贵人');
  if ((TAI_JI[dayGan] || []).includes(zhi)) add('太极贵人');
  if ((XUE_TANG[dayGan] || []).includes(zhi) || (XUE_TANG[yearGan] || []).includes(zhi)) add('十干学堂');
  if ((FU_XING[dayGan] || []).includes(zhi) || (FU_XING[yearGan] || []).includes(zhi)) add('福星贵人');
  if ((WEN_CHANG[dayGan] || []).includes(zhi)) add('文昌贵人');
  if ((LU_SHEN[dayGan] || []).includes(zhi)) add('禄神');
  if ((GUO_YIN[dayGan] || []).includes(zhi) || (GUO_YIN[yearGan] || []).includes(zhi)) add('国印贵人');
  if ((DI_ZUO[dayGan] || []).includes(zhi)) add('帝座');
  if ((YANG_REN[dayGan] || []).includes(zhi)) add('羊刃');
  if ((JIN_YU[dayGan] || []).includes(zhi)) add('金舆');

  const td = TIAN_DE_BY_MONTH[monthZhi];
  if (td && (gan === td || zhi === td)) add('天德贵人');
  if (
    ('寅午戌'.includes(monthZhi) && gan === '丙') ||
    ('申子辰'.includes(monthZhi) && gan === '壬') ||
    ('亥卯未'.includes(monthZhi) && gan === '甲') ||
    ('巳酉丑'.includes(monthZhi) && gan === '庚')
  ) {
    add('月德贵人');
  }

  if (HONG_LUAN[yearZhi] === zhi) add('红鸾');
  if (TIAN_XI[yearZhi] === zhi) add('天喜');

  const checkGroup = (ref: string) => {
    if ('申子辰'.includes(ref)) {
      if (zhi === '酉') add('桃花');
      if (zhi === '寅') add('驿马');
      if (zhi === '辰') add('华盖');
      if (zhi === '子') add('将星');
    } else if ('寅午戌'.includes(ref)) {
      if (zhi === '卯') add('桃花');
      if (zhi === '申') add('驿马');
      if (zhi === '戌') add('华盖');
      if (zhi === '午') add('将星');
    } else if ('巳酉丑'.includes(ref)) {
      if (zhi === '午') add('桃花');
      if (zhi === '亥') add('驿马');
      if (zhi === '丑') add('华盖');
      if (zhi === '酉') add('将星');
    } else if ('亥卯未'.includes(ref)) {
      if (zhi === '子') add('桃花');
      if (zhi === '巳') add('驿马');
      if (zhi === '未') add('华盖');
      if (zhi === '卯') add('将星');
    }
  };
  checkGroup(yearZhi);
  checkGroup(dayZhi);

  return Array.from(res);
}

export interface GanZhiColRef {
  label: string;
  gan: string;
  zhi: string;
  isTransit?: boolean;
}

export interface GanZhiNoticeResult {
  stemRelations: string[];
  branchHarmonies: string[];
  branchClashes: string[];
  transitAlerts: string[];
}

const GAN_CLASH_PAIRS: [string, string][] = [
  ['甲', '庚'], ['乙', '辛'], ['丙', '壬'], ['丁', '癸'],
];
const GAN_HE_PAIRS: [string, string, string][] = [
  ['甲', '己', '土'], ['乙', '庚', '金'], ['丙', '辛', '水'], ['丁', '壬', '木'], ['戊', '癸', '火'],
];
const ZHI_SIX_HE: [string, string, string][] = [
  ['子', '丑', '土'], ['寅', '亥', '木'], ['卯', '戌', '火'], ['辰', '酉', '金'], ['巳', '申', '水'], ['午', '未', '土'],
];
const ZHI_CHONG: [string, string][] = [
  ['子', '午'], ['丑', '未'], ['寅', '申'], ['卯', '酉'], ['辰', '戌'], ['巳', '亥'],
];
const ZHI_HAI: [string, string][] = [
  ['子', '未'], ['丑', '午'], ['寅', '巳'], ['卯', '辰'], ['申', '亥'], ['酉', '戌'],
];
const ZHI_PO: [string, string][] = [
  ['子', '酉'], ['午', '卯'], ['寅', '亥'], ['巳', '申'], ['辰', '丑'], ['戌', '未'],
];
const ZHI_SAN_HE: [string, string, string, string][] = [
  ['申', '子', '辰', '水'], ['寅', '午', '戌', '火'], ['亥', '卯', '未', '木'], ['巳', '酉', '丑', '金'],
];
const ZHI_SAN_HUI: [string, string, string, string][] = [
  ['寅', '卯', '辰', '木'], ['巳', '午', '未', '火'], ['申', '酉', '戌', '金'], ['亥', '子', '丑', '水'],
];

export type RelationKind = 'stemJoin' | 'stemClash' | 'season' | 'trine' | 'half' | 'pair' | 'clash' | 'punish' | 'self' | 'harm' | 'break';
export interface PillarRelation {
  kind: RelationKind;
  label: string;
  part: 'gan' | 'zhi';
  indices: number[];
}

export function analyzeGanZhiNotices(cols: GanZhiColRef[], lang: Lang, onRelation?: (link: PillarRelation) => void): GanZhiNoticeResult {
  const isTW = lang === 'zh-TW';
  const isJA = lang === 'ja-JP';
  const stemRelations = new Set<string>();
  const branchHarmonies = new Set<string>();
  const branchClashes = new Set<string>();
  const transitAlerts = new Set<string>();

  const gans = cols.map((c) => c.gan);
  const zhis = cols.map((c) => c.zhi);

  function record(group: Set<string>, kind: RelationKind, symbols: string | string[], label: string) {
    group.add(label);
    if (!onRelation) return;
    const part = group === stemRelations ? 'gan' : 'zhi';
    const indices = cols.flatMap((col, i) => symbols.includes(col[part]) ? [i] : []);
    onRelation({kind, label, part, indices});
  }

  // Stem He & Clash (use 相合 rather than asserting full 化氣成格)
  for (const [a, b] of GAN_HE_PAIRS) {
    if (gans.includes(a) && gans.includes(b)) {
      record(stemRelations, 'stemJoin', [a, b], isJA ? `干合 ${a}${b}` : `${a}${b}相合`);
    }
  }
  for (const [a, b] of GAN_CLASH_PAIRS) {
    if (gans.includes(a) && gans.includes(b)) {
      record(stemRelations, 'stemClash', [a, b], isJA ? `${a}${b}相剋` : isTW ? `${a}${b}相沖` : `${a}${b}相冲`);
    }
  }

  // Branch SanHui & SanHe & Six He
  const seasonBranches = new Set<string>();
  for (const [a, b, c, el] of ZHI_SAN_HUI) {
    if (zhis.includes(a) && zhis.includes(b) && zhis.includes(c)) {
      seasonBranches.add(a).add(b).add(c);
      record(branchHarmonies, 'season', [a, b, c], isTW ? `${a}${b}${c}三會${el}局` : `${a}${b}${c}三会${el}局`);
    }
  }
  for (const [a, b, c, el] of ZHI_SAN_HE) {
    if (zhis.includes(a) && zhis.includes(b) && zhis.includes(c)) {
      if ([a, b, c].some(branch => seasonBranches.has(branch))) continue;
      record(branchHarmonies, 'trine', [a, b, c], `${a}${b}${c}三合${el}局`);
    } else if (zhis.includes(a) && zhis.includes(b)) {
      record(branchHarmonies, 'half', [a, b], `${a}${b}半合${el}`);
    } else if (zhis.includes(b) && zhis.includes(c)) {
      record(branchHarmonies, 'half', [b, c], `${b}${c}半合${el}`);
    }
  }
  for (const [a, b, el] of ZHI_SIX_HE) {
    if (zhis.includes(a) && zhis.includes(b)) {
      record(branchHarmonies, 'pair', [a, b], isJA ? `${a}${b}支合(${el})` : `${a}${b}六合${el}`);
    }
  }

  // Branch Clash, Punishment, Harm, Destruction
  for (const [a, b] of ZHI_CHONG) {
    if (zhis.includes(a) && zhis.includes(b)) {
      record(branchClashes, 'clash', [a, b], isTW ? `${a}${b}六沖` : `${a}${b}六冲`);
    }
  }
  if (zhis.includes('寅') && zhis.includes('巳') && zhis.includes('申')) {
    record(branchClashes, 'punish', '寅巳申', '寅巳申三刑');
  } else {
    if (zhis.includes('寅') && zhis.includes('巳')) record(branchClashes, 'punish', '寅巳', '寅巳相刑');
    if (zhis.includes('巳') && zhis.includes('申')) record(branchClashes, 'punish', '巳申', '巳申相刑');
  }
  if (zhis.includes('丑') && zhis.includes('戌') && zhis.includes('未')) {
    record(branchClashes, 'punish', '丑戌未', '丑戌未三刑');
  } else {
    if (zhis.includes('丑') && zhis.includes('戌')) record(branchClashes, 'punish', '丑戌', '丑戌相刑');
    if (zhis.includes('戌') && zhis.includes('未')) record(branchClashes, 'punish', '戌未', '戌未相刑');
  }
  if (zhis.includes('子') && zhis.includes('卯')) record(branchClashes, 'punish', '子卯', '子卯相刑');
  for (const selfZ of ['辰', '午', '酉', '亥']) {
    if (zhis.filter((z) => z === selfZ).length >= 2) {
      record(branchClashes, 'self', [selfZ], `${selfZ}${selfZ}自刑`);
    }
  }
  for (const [a, b] of ZHI_HAI) {
    if (zhis.includes(a) && zhis.includes(b)) {
      record(branchClashes, 'harm', [a, b], `${a}${b}相害`);
    }
  }
  for (const [a, b] of ZHI_PO) {
    if (zhis.includes(a) && zhis.includes(b)) {
      record(branchClashes, 'break', [a, b], `${a}${b}相破`);
    }
  }

  // Transit-specific alerts (歲運並臨, 天克地沖, 伏吟)
  const natalCols = cols.filter((c) => !c.isTransit);
  const transitCols = cols.filter((c) => c.isTransit);

  if (transitCols.length >= 2) {
    const dy = transitCols[0];
    const ln = transitCols[1];
    if (dy.gan === ln.gan && dy.zhi === ln.zhi) {
      transitAlerts.add(
        isJA
          ? `歳運並臨（${dy.label}・${ln.label}ともに${dy.gan}${dy.zhi}）`
          : isTW
            ? `歲運並臨（${dy.label}與${ln.label}同見 ${dy.gan}${dy.zhi}）`
            : `岁运并临（${dy.label}与${ln.label}同见 ${dy.gan}${dy.zhi}）`
      );
    }
  }

  const isStemKe = (g1: string, g2: string) => {
    const e1 = EL_IDX[STEM_ELEMENT[g1]];
    const e2 = EL_IDX[STEM_ELEMENT[g2]];
    return (e1 + 2) % 5 === e2 || (e2 + 2) % 5 === e1;
  };
  const isZhiChong = (z1: string, z2: string) =>
    ZHI_CHONG.some(([a, b]) => (a === z1 && b === z2) || (a === z2 && b === z1));

  for (const tCol of transitCols) {
    for (const nCol of natalCols) {
      if (tCol.gan === nCol.gan && tCol.zhi === nCol.zhi) {
        transitAlerts.add(
          isJA
            ? `伏吟（${tCol.label}が${nCol.label}${nCol.gan}${nCol.zhi}と重なる）`
            : isTW
              ? `伏吟（${tCol.label}與${nCol.label}同見 ${nCol.gan}${nCol.zhi}）`
              : `伏吟（${tCol.label}与${nCol.label}同见 ${nCol.gan}${nCol.zhi}）`
        );
      } else if (isStemKe(tCol.gan, nCol.gan) && isZhiChong(tCol.zhi, nCol.zhi)) {
        transitAlerts.add(
          isJA
            ? `天剋地冲（${tCol.label}${tCol.gan}${tCol.zhi} × ${nCol.label}${nCol.gan}${nCol.zhi}）`
            : isTW
              ? `天克地沖（${tCol.label} ${tCol.gan}${tCol.zhi} × ${nCol.label} ${nCol.gan}${nCol.zhi}）`
              : `天克地冲（${tCol.label} ${tCol.gan}${tCol.zhi} × ${nCol.label} ${nCol.gan}${nCol.zhi}）`
        );
      }
    }
  }

  return {
    stemRelations: Array.from(stemRelations),
    branchHarmonies: Array.from(branchHarmonies),
    branchClashes: Array.from(branchClashes),
    transitAlerts: Array.from(transitAlerts),
  };
}

export interface DayMasterStrengthResult {
  level: 'very_strong' | 'strong' | 'balanced' | 'weak' | 'very_weak';
  levelLabel: string;
  samePartyPct: number;
  otherPartyPct: number;
  weightedScores: Record<ElementKey, number>;
  contributions: { stemWeight: number; hidden: { gan: string; weight: number }[] }[];
  favorableElements: ElementKey[];
  tiaoHouHint: string;
  scopeNote: string;
  extremeHint?: string;
}

const GENERATES: Record<ElementKey, ElementKey> = {
  wood: 'fire', fire: 'earth', earth: 'metal', metal: 'water', water: 'wood',
};
const GENERATED_BY: Record<ElementKey, ElementKey> = {
  wood: 'water', fire: 'wood', earth: 'fire', metal: 'earth', water: 'metal',
};
const CONTROLS: Record<ElementKey, ElementKey> = {
  wood: 'earth', earth: 'water', water: 'fire', fire: 'metal', metal: 'wood',
};
const CONTROLLED_BY: Record<ElementKey, ElementKey> = {
  wood: 'metal', metal: 'fire', fire: 'water', water: 'earth', earth: 'wood',
};

export function analyzeDayMasterStrength(
  pillars: { gan: string; zhi: string; ganElement: ElementKey; zhiElement: ElementKey }[],
  lang: Lang,
  unknownTime = false
): DayMasterStrengthResult {
  const scores: Record<ElementKey, number> = { wood: 0, fire: 0, earth: 0, metal: 0, water: 0 };
  const stemWeights = unknownTime ? [10, 12, 0, 0] : [10, 12, 0, 10]; // exclude Day Master itself (and hour if unknown)
  const branchWeights = unknownTime ? [12, 34, 18, 0] : [12, 34, 18, 12]; // Month branch carries dominant 得令 weight

  // Keep the displayed breakdown and the scores on one calculation path.
  const contributions: DayMasterStrengthResult['contributions'] = [];
  pillars.forEach((p, idx) => {
    if (unknownTime && idx === 3) return;
    const stemWeight = stemWeights[idx];
    scores[p.ganElement] += stemWeight;
    const stems = HIDDEN_STEMS_MAP[p.zhi] || [];
    const fractions = stems.length === 1 ? [1] : stems.length === 2 ? [0.7, 0.3] : [0.6, 0.25, 0.15];
    const hidden = stems.map((gan, i) => {
      const weight = branchWeights[idx] * fractions[i];
      scores[STEM_ELEMENT[gan]] += weight;
      return { gan, weight };
    });
    contributions.push({ stemWeight, hidden });
  });

  const dmEl = pillars[2].ganElement;
  const resourceEl = GENERATED_BY[dmEl];
  const total = Object.values(scores).reduce((a, b) => a + b, 0) || 1;
  const sameParty = scores[dmEl] + scores[resourceEl];
  const samePartyPct = Math.round((sameParty / total) * 100);
  const otherPartyPct = 100 - samePartyPct;

  // Round within each group so both the five bars and the strength breakdown agree.
  const weightedScores = { ...scores };
  const keys = Object.keys(scores) as ElementKey[];
  const allies = [dmEl, resourceEl];
  function allocate(group: ElementKey[], target: number) {
    const fractions = group.map(el => {
      const exact = scores[el] * 100 / total;
      weightedScores[el] = Math.floor(exact);
      target -= weightedScores[el];
      return { el, remainder: exact - weightedScores[el] };
    });
    fractions.sort((a, b) => b.remainder - a.remainder);
    for (const { el } of fractions.slice(0, target)) weightedScores[el]++;
  }
  allocate(allies, samePartyPct);
  allocate(keys.filter(el => !allies.includes(el)), otherPartyPct);

  let level: DayMasterStrengthResult['level'] = 'balanced';
  if (samePartyPct >= 75) level = 'very_strong';
  else if (samePartyPct >= 55) level = 'strong';
  else if (samePartyPct <= 18) level = 'very_weak';
  else if (samePartyPct <= 44) level = 'weak';

  const levelLabel =
    lang === 'ja-JP'
      ? level === 'very_strong'
        ? '極旺（専旺寄り）'
        : level === 'strong'
          ? '身強（旺）'
          : level === 'very_weak'
            ? '極弱（従格寄り）'
            : level === 'weak'
              ? '身弱（柔）'
              : '中和（平衡）'
      : lang === 'zh-CN'
        ? level === 'very_strong'
          ? '日主极旺（近专旺）'
          : level === 'strong'
            ? '日主偏旺'
            : level === 'very_weak'
              ? '日主极弱（近假从）'
              : level === 'weak'
                ? '日主偏弱'
                : '日主中和'
        : level === 'very_strong'
          ? '日主極旺（近專旺）'
          : level === 'strong'
            ? '日主偏旺'
            : level === 'very_weak'
              ? '日主極弱（近假從）'
              : level === 'weak'
                ? '日主偏弱'
                : '日主中和';

  const extremeHint =
    level === 'very_weak'
      ? lang === 'ja-JP'
        ? '同党が18%以下の極弱帯です。地支に強根や印星が残る場合は扶抑（印・比を喜ぶ）、無根無印なら従格の可能性もあるため歳運と併せて慎重に判断します。'
        : lang === 'zh-CN'
          ? '同党低于 18% 已处极弱边缘：若原局地支仍有余气通根或印星护身，仍按扶抑喜印比；若全盘无根无印，则需辨别是否入假从/从势格。'
          : '同黨低於 18% 已處極弱邊緣：若原局地支仍有餘氣通根或印星護身，仍按扶抑喜印比；若全盤無根無印，則需辨別是否入假從／從勢格。'
      : level === 'very_strong'
        ? lang === 'ja-JP'
          ? '同党が75%以上の極旺帯です。通常は食傷・財・官で洩らすのが定石ですが、専旺格に近づく場合は順勢の視点も併考します。'
          : lang === 'zh-CN'
            ? '同党高于 75% 已处极旺边缘：常规以食伤财官泄耗为用，若满盘一气专旺亦需参看顺势格局。'
            : '同黨高於 75% 已處極旺邊緣：常規以食傷財官洩耗為用，若滿盤一氣專旺亦需參看順勢格局。'
        : undefined;

  const scopeNote =
    lang === 'ja-JP'
      ? unknownTime
        ? '※ 出生時刻未定のため「年・月・日」三柱の天干・蔵干と月令ウェイトのみで算出（大運・流年は含みません）。'
        : '※ 原局四柱の天干・地支蔵干および月令ウェイトのみで算出（選択中の大運・流年は含みません）。'
      : lang === 'zh-CN'
        ? unknownTime
          ? '注：当前为「时辰不确定」三柱模式，仅按原局年、月、日三柱天干、地支藏干与月令权重计算（不含大运与流年）。'
          : '注：此比例仅计原局四柱天干、地支藏干及月令得令权重（不含当前选中的大运与流年），用于判定先天旺衰基准。'
        : unknownTime
          ? '註：目前為「時辰不確定」三柱模式，僅按原局年、月、日三柱天干、地支藏干與月令權重計算（不含大運與流年）。'
          : '註：此比例僅計原局四柱天干、地支藏干及月令得令權重（不含當前選中的大運與流年），用於判定先天旺衰基準。';

  const favorableElements: ElementKey[] =
    level === 'strong' || level === 'very_strong'
      ? [GENERATES[dmEl], CONTROLS[dmEl], CONTROLLED_BY[dmEl]]
      : level === 'weak' || level === 'very_weak'
        ? [resourceEl, dmEl]
        : [GENERATES[dmEl], resourceEl];

  const monthZhi = pillars[1].zhi;
  const isWinter = '亥子丑'.includes(monthZhi);
  const isSummer = '巳午未'.includes(monthZhi);
  const tiaoHouHint =
    lang === 'ja-JP'
      ? isWinter
        ? '冬月生まれ（寒気）：火の温もりで調候すると巡りが軽やか'
        : isSummer
          ? '夏月生まれ（燥熱）：水の潤いで調候すると落ち着きが増す'
          : '春秋生まれ（温和）：極端な寒燥が少なく扶抑バランス重視'
      : lang === 'zh-CN'
        ? isWinter
          ? '生于冬月（寒湿）：调候喜见暖火照拂，利行动力与贵人'
          : isSummer
            ? '生于夏月（燥热）：调候喜见清润之水，利定力与财库'
            : '生于春秋（寒暖得中）：重在五行流通与扶抑取平衡'
        : isWinter
          ? '生於冬月（寒濕）：調候喜見暖火照拂，利行動力與貴人'
          : isSummer
            ? '生於夏月（燥熱）：調候喜見清潤之水，利定力與財庫'
            : '生於春秋（寒暖得中）：重在五行流通與扶抑取平衡';

  return {
    level,
    levelLabel,
    samePartyPct,
    otherPartyPct,
    weightedScores,
    contributions,
    favorableElements,
    tiaoHouHint,
    scopeNote,
    extremeHint,
  };
}
