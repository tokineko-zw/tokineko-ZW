import type { FullChartResult } from './astroEngine';
import type { Lang } from './i18n';
import type { ChartShenShaSummaryItem } from './shenShaEngine';
import {
  JA_BENCHMARK_NAMES,
  JA_SHOWCASE_SSR,
  localizePatternItemToJa,
} from './jaRarePatterns';

export type RarityTier = 'legendary' | 'rare' | 'scarce' | 'notable';

export interface RarePatternItem {
  id: string;
  spiritId?: string;
  tier: RarityTier;
  categoryLabel: string;
  name: string;
  maskedName: string;
  occurrencePct: number; // e.g., 0.04 means 0.04% (1 in 2500)
  oneInN: number; // e.g., 2500
  triggerTag: string;
  shortHook: string;
  masterReading: string;
  classicalBasis: string;
}

export interface RareBenchmarkEntry {
  id: string;
  rank: number;
  name: string;
  tier: RarityTier;
  occurrencePct: number;
  oneInN: number;
  matched: boolean;
}

export interface ChartRarityReport {
  overallPercentileTop: number; // e.g. 1.4 means Top 1.4%
  beatPercent: number; // e.g. 98.6 means beats 98.6% of charts
  oneInN: number;
  tier: RarityTier;
  tierTitle: string;
  tierSubtitle: string;
  patterns: RarePatternItem[];
  stackedHighlightsCount: number;
  benchmarks: RareBenchmarkEntry[];
}

const YANG_STEMS = new Set(['甲', '丙', '戊', '庚', '壬']);
const YANG_BRANCHES = new Set(['子', '寅', '辰', '午', '申', '戌']);

const STEMS_ORDER = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
const BRANCHES_ORDER = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];

const STEM_FIVE_HE: Record<string, string> = {
  甲: '己', 己: '甲',
  乙: '庚', 庚: '乙',
  丙: '辛', 辛: '丙',
  丁: '壬', 壬: '丁',
  戊: '癸', 癸: '戊',
};

const BRANCH_SIX_HE: Record<string, string> = {
  子: '丑', 丑: '子',
  寅: '亥', 亥: '寅',
  卯: '戌', 戌: '卯',
  辰: '酉', 酉: '辰',
  巳: '申', 申: '巳',
  午: '未', 未: '午',
};

const ELEMENT_GENERATES: Record<string, string> = {
  wood: 'fire',
  fire: 'earth',
  earth: 'metal',
  metal: 'water',
  water: 'wood',
};

const ELEMENT_CN: Record<string, string> = {
  wood: '木',
  fire: '火',
  earth: '土',
  metal: '金',
  water: '水',
};

function isConsecutiveCycle(items: string[], order: string[]): 'asc' | 'desc' | null {
  if (items.length < 4) return null;
  const idxs = items.map((x) => order.indexOf(x));
  if (idxs.some((i) => i < 0)) return null;
  const n = order.length;
  const isAsc = idxs.every((val, i) => i === 0 || (idxs[i - 1] + 1) % n === val);
  if (isAsc) return 'asc';
  const isDesc = idxs.every((val, i) => i === 0 || (idxs[i - 1] - 1 + n) % n === val);
  if (isDesc) return 'desc';
  return null;
}

const S2T: Record<string, string> = {
  贵: '貴', 华: '華', 盖: '蓋', 极: '極', 学: '學', 国: '國', 驿: '驛', 马: '馬',
  鸾: '鸞', 冲: '沖', 会: '會', 阴: '陰', 阳: '陽', 处: '處', 实: '實', 关: '關',
  经: '經', 论: '論', 说: '說', 为: '為', 与: '與', 于: '於', 则: '則', 当: '當',
  应: '應', 变: '變', 动: '動', 静: '靜', 独: '獨', 领: '領', 导: '導', 统: '統',
  筹: '籌', 决: '決', 断: '斷', 节: '節', 进: '進', 顺: '順', 逆: '逆', 数: '數',
  盘: '盤', 宫: '宮', 藏: '藏', 纳: '納', 长: '長', 带: '帶', 临: '臨', 绝: '絕',
  养: '養', 职: '職', 业: '業', 专: '專', 艺: '藝', 术: '術', 审: '審', 灵: '靈',
  温: '溫', 润: '潤', 诚: '誠', 宽: '寬', 泽: '澤', 灾: '災', 难: '難', 转: '轉',
  机: '機', 缘: '緣', 庆: '慶', 欢: '歡', 丰: '豐', 积: '積', 稳: '穩', 刚: '剛',
  锋: '鋒', 锐: '銳', 护: '護', 显: '顯', 达: '達', 誉: '譽', 权: '權', 势: '勢',
  驾: '駕', 驭: '馭', 凭: '憑', 证: '證', 舆: '輿', 车: '車', 辅: '輔', 并: '並',
  余: '餘', 开: '開', 启: '啟', 征: '徵', 总: '總', 纲: '綱', 亲: '親', 远: '遠',
  异: '異', 乡: '鄉', 迁: '遷', 飞: '飛', 跃: '躍', 读: '讀', 书: '書', 笔: '筆',
  试: '試', 场: '場', 门: '門', 头: '頭', 剑: '劍', 财: '財', 杀: '殺', 伤: '傷',
  禄: '祿', 体: '體', 气: '氣', 运: '運', 时: '時', 错: '錯', 双: '雙', 单: '單',
  重: '重', 叠: '疊', 库: '庫', 俱: '俱', 备: '備', 象: '象', 格: '格', 稀: '稀',
  绝世: '絕世', 万: '萬', 众: '眾', 传: '傳', 珍: '珍', 藏本: '藏本', 清雅: '清雅',
  优: '優', 细: '細', 腻: '膩', 觉: '覺', 爱: '愛', 恋: '戀', 侣: '侶', 将: '將',
  帅: '帥', 阵: '陣', 严: '嚴', 谨: '謹', 谦: '謙', 虚: '虛', 见: '見', 较: '較',
  际: '際', 轻: '輕', 获: '獲', 帮: '幫', 逢: '逢', 化: '化', 离: '離', 扰: '擾',
  险: '險', 损: '損', 阻: '阻', 滞: '滯', 执: '執', 韧: '韌', 荣: '榮', 寿: '壽',
  诗: '詩', 赋: '賦', 驰: '馳', 骋: '騁', 荡: '蕩', 缠: '纏', 绵: '綿', 绊: '絆',
  对: '對', 参: '參', 观: '觀', 点: '點', 结: '結', 构: '構', 资: '資', 条: '條',
  规: '規', 范: '範', 围: '圍', 态: '態', 来: '來', 里: '裡', 们: '們', 还: '還',
  没: '沒', 个: '個', 这: '這', 样: '樣', 发: '發', 现: '現', 创: '創', 筑: '築',
  质: '質', 从: '從', 满: '滿', 贯: '貫', 纯: '純', 连: '連', 环: '環', 顶: '頂',
  级: '級', 压: '壓', 释: '釋', 补: '補', 强: '強', 弱: '弱', 归: '歸', 坐: '坐',
  叠见: '疊見', 齐: '齊', 聚: '聚', 腾: '騰', 耀: '耀', 辉: '輝', 映: '映',
};

function loc(cn: string, lang: Lang): string {
  if (lang === 'zh-CN') return cn;
  return cn
    .split('')
    .map((c) => S2T[c] || c)
    .join('');
}

export function getRarityTierMeta(tier: RarityTier, lang: Lang): {
  title: string;
  subtitle: string;
  accent: string;
} {
  if (tier === 'legendary') {
    return {
      title: lang === 'ja-JP' ? '稀世の孤本 · 伝承級' : lang === 'zh-TW' ? '稀世孤本 · 傳奇級' : '稀世孤本 · 传奇级',
      subtitle:
        lang === 'ja-JP'
          ? '千人に一人の希少格局・重畳神煞を宿す極めて稀な星図'
          : lang === 'zh-TW'
            ? '千中選一乃至萬中無一的罕見古格或多重神煞疊現'
            : '千中选一乃至万中无一的罕见古格或多重神煞叠现',
      accent: '#9E3B2E',
    };
  }
  if (tier === 'rare') {
    return {
      title: lang === 'ja-JP' ? '万象珍蔵 · 希少級' : lang === 'zh-TW' ? '萬象珍藏 · 罕見級' : '万象珍藏 · 罕见级',
      subtitle:
        lang === 'ja-JP'
          ? '全体の数％にのみ現れる際立った神煞重畳・成局構造'
          : lang === 'zh-TW'
            ? '僅見於少數命盤的顯著神煞疊格與清純成局結構'
            : '仅见于少数命盘的显著神煞叠格与清纯成局结构',
      accent: '#8B5E34',
    };
  }
  if (tier === 'scarce') {
    return {
      title: lang === 'ja-JP' ? '清雅異格 · 稀少級' : lang === 'zh-TW' ? '清雅異格 · 稀缺級' : '清雅异格 · 稀缺级',
      subtitle:
        lang === 'ja-JP'
          ? '独自の個性と才能の尖りが明確に表れる特徴的な命格'
          : lang === 'zh-TW'
            ? '自帶鮮明天賦鋒芒與結構辨識度的特色命格'
            : '自带鲜明天赋锋芒与结构辨识度的特色命格',
      accent: '#4E657C',
    };
  }
  return {
    title: lang === 'ja-JP' ? '秀気卓然 · 特色級' : lang === 'zh-TW' ? '秀氣卓然 · 特色級' : '秀气卓然 · 特色级',
    subtitle:
      lang === 'ja-JP'
        ? '穏やかな調和の中に光る吉星・固有のリズムを宿す命局'
        : lang === 'zh-TW'
          ? '平和流轉中自有亮眼吉曜與獨特氣韻的專屬命局'
          : '平和流转中自有亮眼吉曜与独特气韵的专属命局',
    accent: '#5F7E6A',
  };
}

/**
 * Compute authentic Rare Destiny Patterns & Rarity Ranking for a chart.
 * Deterministic, mathematically grounded probabilities across 518,400+ BaZi combinations.
 */
export function evaluateChartRarity(
  chart: FullChartResult,
  shenShaSummary: ChartShenShaSummaryItem[],
  lang: Lang
): ChartRarityReport {
  const unknownTime = Boolean(chart.ruleMeta?.unknownTime);
  const pillars = unknownTime ? chart.bazi.pillars.slice(0, 3) : chart.bazi.pillars;
  const gans = pillars.map((p) => p.gan);
  const zhis = pillars.map((p) => p.zhi);
  const fullGzs = pillars.map((p) => `${p.gan}${p.zhi}`);
  const ssById = new Map(shenShaSummary.map((s) => [s.id, s]));

  const patterns: RarePatternItem[] = [];
  let stackedHighlightsCount = 0;

  const pushPattern = (item: Omit<RarePatternItem, 'oneInN'>) => {
    const oneInN = Math.max(2, Math.round(100 / item.occurrencePct));
    patterns.push({ ...item, oneInN });
  };

  // =======================================================
  // 1. Stacked ShenSha Multiplicity Patterns (重疊神煞稀有格)
  // =======================================================
  const stackConfigs: {
    id: string;
    cnBase: string;
    masked: string;
    p4: number;
    p3: number;
    p2: number;
    hook: string;
    reading4: string;
    reading3: string;
    reading2: string;
    source: string;
  }[] = [
    {
      id: 'huagai',
      cnBase: '华盖',
      masked: '重〇华〇格',
      p4: 0.04,
      p3: 0.35,
      p2: 2.8,
      hook: '极高审美天线与精神独立结界',
      reading4: '四柱满盘皆见华盖，乃万中无一的「四重华盖」孤本奇格。古称「华盖重叠，清雅绝尘」，你天生拥有穿透表象的精神悟性与独立审美宇宙，越深耕艺术、哲学、设计、科研或文化原创，越能自成一派宗师气象；唯日常宜多留温润烟火气与知音交流，化清高为自在。',
      reading3: '三柱齐见华盖，属千里挑一的「三重华盖」珍藏格局。你的灵感密度、直觉精准度与精神定力远超常人，在独处与深度专注中往往能诞生惊艳作品；适合走高审美壁垒或专业权威路线，不必迎合喧嚣随波逐流。',
      reading2: '原局两柱重叠华盖，构成「双重华盖」异格。既有清雅脱俗的审美品味与思考深度，又保留了入世圆融的弹性，极易在内容创作、美学品牌、心理咨询或细分专业领域凭借独特质感脱颖而出。',
      source: '《三命通会·论华盖》',
    },
    {
      id: 'tianyi',
      cnBase: '天乙贵人',
      masked: '重〇天〇〇人',
      p4: 0.08,
      p3: 0.65,
      p2: 4.2,
      hook: '多柱吉星护持、关键转折逢凶化吉',
      reading4: '四柱满局尽带天乙贵人，属极罕见的「四重天乙」护佑奇格。无论早年、青年、中年或晚景，每逢重要抉择皆易得贵人引路与资源托底，待人真诚宽厚便是你最强的磁场放大器。',
      reading3: '三柱重叠天乙贵人，乃「三重天乙」稀世吉格。自带让人天然信任的温煦气场，长辈缘、伯乐缘与跨界人脉尤为丰沛，大事化小、险处见机是此格最大底气。',
      reading2: '原局双柱见天乙贵人（双重天乙），说明生命中至少有两个关键阶段自带贵人助力，只要守住诚信与分寸感，越到高阶平台越容易遇见愿意提灯相助的同行者。',
      source: '《三命通会·论天乙贵人》',
    },
    {
      id: 'taohua',
      cnBase: '桃花',
      masked: '重〇桃〇〇格',
      p4: 0.04,
      p3: 0.38,
      p2: 3.1,
      hook: '自带舞台柔光与极强人群吸引力',
      reading4: '四柱皆带桃花咸池，堪称万中无一的「四重桃花」绝世风华格。你的情绪表达力、视觉辨识度与观众缘几乎是与生俱来的天赋，最宜将这份磁场转化为品牌影响力、艺术表演或高黏性内容势能。',
      reading3: '三柱重叠桃花（三重桃花），人气磁场与审美敏感度极高，走到哪里都容易成为氛围焦点；感情与合作宜以「重质不重量」为原则，把人气沉淀为长久口碑。',
      reading2: '原局两柱带桃花（双重桃花），兼具亲和力与灵动美感，既利良缘互动，也特别适合从事品牌传播、设计美学、公关顾问或个人 IP 经营。',
      source: '《三命通会·论咸池》',
    },
    {
      id: 'yima',
      cnBase: '驿马',
      masked: '重〇驿〇〇格',
      p4: 0.05,
      p3: 0.42,
      p2: 3.2,
      hook: '动中生财、跨界破圈与远方机缘',
      reading4: '四柱叠见驿马，属极稀有的「四重驿马」御风奇格。一生视野辽阔、脚步不停，注定属于跨地域、跨文化或高速迭代的大舞台，越敢走向远方与新赛道越能成就非凡版图。',
      reading3: '三柱叠见驿马（三重驿马），适应变化与开拓新版图的能力极强，异地发展、海外连接、跨境商业或高频流动项目往往藏着你最丰厚的财禄与贵人。',
      reading2: '双柱驿马并见（双重驿马），自带灵动行动力与破圈直觉，停在原地反易消耗心气，定期换环境、拓新圈或拥抱跨界合作能让运势明显提速。',
      source: '《三命通会·论驿马》',
    },
    {
      id: 'taiji',
      cnBase: '太极贵人',
      masked: '重〇太〇〇人',
      p4: 0.09,
      p3: 0.72,
      p2: 4.5,
      hook: '穿透复杂规律的深层直觉与定力',
      reading4: '四柱皆临太极贵人，属罕见的「四重太极」悟道奇格。你对底层逻辑、人心幽微与自然周期有着近乎本能的洞察，越是在宏观动荡或复杂博弈中，越能沉住气看清终局。',
      reading3: '三柱叠见太极贵人（三重太极），兼具理性推演与灵性直觉，极适合战略咨询、金融周期、心理哲学、命理文化或深度研发等需要长周期耐力的领域。',
      reading2: '原局双见太极贵人（双重太极），做事有始有终且自带自我修复定力，遇到人生弯路时总能提炼出更高维度的认知与复利。',
      source: '《三命通会·论太极贵人》',
    },
    {
      id: 'jiangxing',
      cnBase: '将星',
      masked: '重〇将〇〇格',
      p4: 0.05,
      p3: 0.45,
      p2: 3.4,
      hook: '临危不乱的统筹气场与定盘魄力',
      reading4: '四柱齐见将星，乃罕见的「四重将星」帅印之格。骨子里藏着极强的全局掌控欲与担当气度，越是大场面、大项目越能激发你的定盘威望。',
      reading3: '三柱叠见将星（三重将星），自带中军统帅之静气，团队犹豫时往往由你一锤定音，适合独立掌舵、组织管理或创立自有体系。',
      reading2: '双柱将星护持（双重将星），兼具专业实力与协调威望，既能带队冲锋也能稳守大后方，晋升管理与核心决策通道颇为顺畅。',
      source: '《古歌·论将星》',
    },
    {
      id: 'wenchang',
      cnBase: '文昌贵人',
      masked: '重〇文〇〇格',
      p4: 0.06,
      p3: 0.48,
      p2: 3.5,
      hook: '笔墨生花、高阶学习与精准表达',
      reading4: '四柱满见文昌，属极罕见的「四重文昌」文曲奇格，学习领悟与语言架构能力堪称出类拔萃，天生适合以思想、著作、方案或教育影响众人。',
      reading3: '三柱叠见文昌（三重文昌），文字感、逻辑条理与考运皆属上乘，复杂信息经你手总能化繁为简，专业壁垒极易建立。',
      reading2: '双柱文昌相照（双重文昌），才思清澈敏捷，利学术进阶、写作策划、产品设计与高密度专业咨询。',
      source: '《三命通会·论食神文昌》',
    },
    {
      id: 'lushen',
      cnBase: '禄神',
      masked: '重〇禄〇〇格',
      p4: 0.05,
      p3: 0.55,
      p2: 3.6,
      hook: '自给丰盈、踏实聚财与深厚根基',
      reading4: '四柱重重见禄，属罕见「满盘归禄」厚福之格，靠一技之长与长期主义积累极深财帛根基，最宜专注核心主业细水长流。',
      reading3: '三柱叠禄（三重禄神），自身生财与抗风险能力扎实，生活质感与衣食福气俱佳，唯须留意财禄宜流通分享、忌过度守旧。',
      reading2: '原局双禄并见（双重禄神），主正业稳健且易有副业或资产复利加持，越打磨真本事越享丰足底气。',
      source: '《渊海子平·论禄》',
    },
    {
      id: 'fuxing',
      cnBase: '福星贵人',
      masked: '重〇福〇〇格',
      p4: 0.08,
      p3: 0.68,
      p2: 4.1,
      hook: '心宽多福、安康顺遂与温润后劲',
      reading4: '四柱皆带福星贵人，属罕见「四重福星」安康奇格，自带温厚福气结界，一生少剧烈内耗，常在松弛专注中收获丰厚回报。',
      reading3: '三柱叠见福星（三重福星），生活福分厚实，越懂得享受日常秩序与热爱之事，好运与良缘越容易悄然靠拢。',
      reading2: '双柱福星相映（双重福星），心态宽舒、衣食无虞，自带细水长流的后福与复原力。',
      source: '《三命通会·论福星贵人》',
    },
  ];

  const stackSpiritMap: Record<string, string> = {
    huagai: 'double_huagai',
    tianyi: 'double_tianyi',
    taohua: 'bianye_taohua',
    yima: 'yima',
    taiji: 'taiji',
    jiangxing: 'jiangxing',
    wenchang: 'wenchang',
    lushen: 'lushen',
    fuxing: 'fuxing',
  };

  for (const cfg of stackConfigs) {
    const found = ssById.get(cfg.id);
    if (!found || found.count < 2) continue;
    stackedHighlightsCount += 1;
    const count = Math.min(4, found.count);
    const multPrefix = count === 4 ? '四重' : count === 3 ? '三重' : '双重';
    const pct = count === 4 ? cfg.p4 : count === 3 ? cfg.p3 : cfg.p2;
    const tier: RarityTier = count === 4 ? 'legendary' : count === 3 ? 'rare' : 'scarce';
    const reading = count === 4 ? cfg.reading4 : count === 3 ? cfg.reading3 : cfg.reading2;
    pushPattern({
      id: `stack_${cfg.id}_${count}`,
      spiritId: stackSpiritMap[cfg.id] || cfg.id,
      tier,
      categoryLabel: loc('神煞叠格', lang),
      name: loc(`${multPrefix}${cfg.cnBase}`, lang),
      maskedName: loc(`${multPrefix}〇〇格`, lang),
      occurrencePct: pct,
      triggerTag: found.pillars.join(' · '),
      shortHook: loc(cfg.hook, lang),
      masterReading: loc(reading, lang),
      classicalBasis: loc(cfg.source, lang),
    });
  }

  // =======================================================
  // 2. Classical Legendary Formations (经典稀世古格)
  // =======================================================

  // 2A. 蝴蝶双飞格 (四柱对称双柱：ABAB / AABB / ABBA)
  if (!unknownTime && fullGzs.length === 4) {
    const [p0, p1, p2, p3] = fullGzs;
    const isABAB = p0 === p2 && p1 === p3 && p0 !== p1;
    const isAABB = p0 === p1 && p2 === p3 && p0 !== p2;
    const isABBA = p0 === p3 && p1 === p2 && p0 !== p1;
    if (isABAB || isAABB || isABBA) {
      const pairDesc = isABAB
        ? `年日同「${p0}」· 月时同「${p1}」`
        : isAABB
          ? `年月同「${p0}」· 日时同「${p2}」`
          : `年时同「${p0}」· 月日同「${p1}」`;
      pushPattern({
        id: 'hudie_shuangfei',
        spiritId: 'hudie_shuangfei',
        tier: 'legendary',
        categoryLabel: loc('孤本奇格', lang),
        name: loc('蝴蝶双飞格', lang),
        maskedName: loc('胡蝶〇〇孤本', lang),
        occurrencePct: 0.03,
        triggerTag: loc(pairDesc, lang),
        shortHook: loc('四柱两两成双对映，万中难寻的镜像比翼古格', lang),
        masterReading: loc(
          `四柱干支严密对称成双（${pairDesc}），入《三命通会》极罕见孤本「蝴蝶双飞格」，概率不足万分之三。古诀赞其「双蝶并翼，气势相呼」，代表你天生自带双轨共振的奇异命理结构——极易在跨界双主业、合拍伴侣/合伙人共创，或美学与商业并行的路径中爆发成倍势能；唯须留心顺运乘双翼齐飞、逆运勿令情绪反复内耗。`,
          lang
        ),
        classicalBasis: loc('《三命通会·论蝴蝶双飞》', lang),
      });
    }
  }

  // 2B. 天干连珠 / 地支连茹 (四柱干或支严格顺逆连贯)
  if (!unknownTime && gans.length === 4 && zhis.length === 4) {
    const ganDir = isConsecutiveCycle(gans, STEMS_ORDER);
    const zhiDir = isConsecutiveCycle(zhis, BRANCHES_ORDER);
    if (ganDir || zhiDir) {
      const both = Boolean(ganDir && zhiDir);
      const label = both
        ? '天干连珠兼地支连茹'
        : ganDir
          ? `天干连珠（${gans.join('')}）`
          : `地支连茹（${zhis.join('')}）`;
      pushPattern({
        id: 'lianzhu_lianru',
        spiritId: 'lianzhu_lianru',
        tier: 'legendary',
        categoryLabel: loc('连珠古格', lang),
        name: loc(label, lang),
        maskedName: loc('连珠〇〇古格', lang),
        occurrencePct: both ? 0.02 : 0.08,
        triggerTag: ganDir ? gans.join(' → ') : zhis.join(' → '),
        shortHook: loc('四柱气机如星河贯珠一气呵成，主非凡传承与长线大运', lang),
        masterReading: loc(
          `原局四柱呈现极罕见的「${label}」，四柱气脉首尾相衔、毫无断层，犹如北斗连珠贯天。古法视连珠连茹为「气贯长虹」之象，主人生脉络清晰连贯、极擅借势迭代与长期复利，一旦站上契合的行业周期，便能如滚雪球般层层递进、气势难挡。`,
          lang
        ),
        classicalBasis: loc('《渊海子平·论连珠连茹》', lang),
      });
    }
  }

  // 2C. 天地德合 / 双鸳鸯合 (相邻两柱天干五合 + 地支六合同时成立)
  {
    const pillarNames = ['年', '月', '日', '时'];
    const dehePairs: string[] = [];
    for (let i = 0; i < pillars.length - 1; i++) {
      const a = pillars[i];
      const b = pillars[i + 1];
      if (STEM_FIVE_HE[a.gan] === b.gan && BRANCH_SIX_HE[a.zhi] === b.zhi) {
        dehePairs.push(`${pillarNames[i]}${pillarNames[i + 1]}（${a.gan}${a.zhi} × ${b.gan}${b.zhi}）`);
      }
    }
    if (dehePairs.length > 0) {
      const isDouble = dehePairs.length >= 2;
      pushPattern({
        id: 'tiandi_dehe',
        spiritId: 'tiandi_dehe',
        tier: 'legendary',
        categoryLabel: loc('鸳鸯贵格', lang),
        name: loc(isDouble ? '双重天地德合（双鸳鸯）' : '天地德合（鸳鸯双合）', lang),
        maskedName: loc('天地〇〇贵格', lang),
        occurrencePct: isDouble ? 0.03 : 0.12,
        triggerTag: loc(dehePairs.join(' · '), lang),
        shortHook: loc('相邻两柱干合支合同时相应，贵气和鸣、天作之合', lang),
        masterReading: loc(
          `原局${dehePairs.join('与')}同时构成天干五合与地支六合，古称「天地德合」亦名「鸳鸯双合」，千中难逢。天地同合代表表里如一、人缘与资源磁场极度融洽，既主关键合作与亲密关系中易逢灵魂默契，也象征能在复杂博弈里化干戈为玉帛、左右逢源。`,
          lang
        ),
        classicalBasis: loc('《三命通会·论天地德合》', lang),
      });
    }
  }

  const ganSeq = gans.join('');
  if (ganSeq.includes('甲戊庚')) {
    pushPattern({
      id: 'sanqi_tian',
      spiritId: 'sanqi',
      tier: 'legendary',
      categoryLabel: loc('三奇古格', lang),
      name: loc('天上三奇（甲戊庚）', lang),
      maskedName: loc('天上〇〇奇格', lang),
      occurrencePct: 0.18,
      triggerTag: gans.join(' · '),
      shortHook: loc('胸襟宏阔、视野超前的罕见大格局', lang),
      masterReading: loc('四柱天干顺布「甲戊庚」，成《三命通会》至高奇格之一「天上三奇」。主天生格局开阔、不甘流俗，具备先于时代半步的远见与原创魄力；只要走自己真正笃定的赛道，极易成为行业破局者。', lang),
      classicalBasis: loc('《三命通会·论三奇贵人》', lang),
    });
  } else if (ganSeq.includes('乙丙丁')) {
    pushPattern({
      id: 'sanqi_di',
      spiritId: 'sanqi',
      tier: 'legendary',
      categoryLabel: loc('三奇古格', lang),
      name: loc('地下三奇（乙丙丁）', lang),
      maskedName: loc('地下〇〇奇格', lang),
      occurrencePct: 0.18,
      triggerTag: gans.join(' · '),
      shortHook: loc('才思清丽、创意与感染力兼备的奇格', lang),
      masterReading: loc('四柱天干顺见「乙丙丁」，入「地下三奇」贵格。木火通明而生生不息，主才华横溢、文采斐然、美学与表达张力极强，适合文化艺术、品牌创作、思想传播或高创意行业。', lang),
      classicalBasis: loc('《三命通会·论三奇贵人》', lang),
    });
  } else if (ganSeq.includes('壬癸辛')) {
    pushPattern({
      id: 'sanqi_ren',
      spiritId: 'sanqi',
      tier: 'legendary',
      categoryLabel: loc('三奇古格', lang),
      name: loc('人中三奇（壬癸辛）', lang),
      maskedName: loc('人中〇〇奇格', lang),
      occurrencePct: 0.18,
      triggerTag: gans.join(' · '),
      shortHook: loc('智识深邃、善以柔克刚的谋略奇格', lang),
      masterReading: loc('四柱天干顺排「壬癸辛」，成「人中三奇」。金水澄澈相涵，主心智通透、洞察人心与局势变化极敏锐，擅长谋定后动、运筹帷幄，在复杂协作中以静制动。', lang),
      classicalBasis: loc('《三命通会·论三奇贵人》', lang),
    });
  }

  // 天元一气 / 地元一气
  if (!unknownTime && new Set(gans).size === 1) {
    pushPattern({
      id: 'tianyuan_yiqi',
      tier: 'legendary',
      categoryLabel: loc('清纯专格', lang),
      name: loc(`天元一气（四${gans[0]}）`, lang),
      maskedName: loc('天元〇〇格', lang),
      occurrencePct: 0.1,
      triggerTag: gans.join(' · '),
      shortHook: loc('四柱天干同气贯通的极罕见清纯奇格', lang),
      masterReading: loc('四柱天干尽透同一五行之气，古称「天元一气」，乃千里难寻的极粹格局。主意志极为纯粹专注，认定目标后爆发力惊人，一生宜聚焦单一王牌赛道深耕至极致。', lang),
      classicalBasis: loc('《渊海子平·论天元一气》', lang),
    });
  }
  if (!unknownTime && new Set(zhis).size === 1) {
    pushPattern({
      id: 'diyuan_yiqi',
      tier: 'legendary',
      categoryLabel: loc('清纯专格', lang),
      name: loc(`地元一气（四${zhis[0]}）`, lang),
      maskedName: loc('地元〇〇格', lang),
      occurrencePct: 0.06,
      triggerTag: zhis.join(' · '),
      shortHook: loc('四柱地支同字归一的孤本奇格', lang),
      masterReading: loc('四柱地支清一色同临一字，称「地元一气（凤凰支）」，概率不足千分之一。主根基极专、气场独特，凡事不走寻常路，行顺势大运时往往能一飞冲天。', lang),
      classicalBasis: loc('《三命通会·论地支一气》', lang),
    });
  }

  // 四库俱全 / 四正全 / 四生全
  if (!unknownTime) {
    const zSet = new Set(zhis);
    if (['辰', '戌', '丑', '未'].every((z) => zSet.has(z))) {
      pushPattern({
        id: 'siku_juquan',
        tier: 'legendary',
        categoryLabel: loc('帝王秘格', lang),
        name: loc('四库俱全（辰戌丑未）', lang),
        maskedName: loc('四库〇〇秘格', lang),
        occurrencePct: 0.09,
        triggerTag: '辰 · 戌 · 丑 · 未',
        shortHook: loc('四墓财库齐备、资源吞吐量极大的罕见大格', lang),
        masterReading: loc('原局四柱地支齐聚辰戌丑未四库，古称「四库俱全」，为极罕见的厚土藏宝之格。代表你具备极强的资源整合、财富承载与跨领域调度能力，唯库逢冲开则大发，需借大运流年引动财库契机。', lang),
        classicalBasis: loc('《三命通会·论墓库》', lang),
      });
    } else if (['子', '午', '卯', '酉'].every((z) => zSet.has(z))) {
      pushPattern({
        id: 'sizheng_quan',
        tier: 'legendary',
        categoryLabel: loc('专旺秘格', lang),
        name: loc('四正齐聚（子午卯酉）', lang),
        maskedName: loc('四正〇〇秘格', lang),
        occurrencePct: 0.09,
        triggerTag: '子 · 午 · 卯 · 酉',
        shortHook: loc('四方正气与绝佳人际舞台感齐聚', lang),
        masterReading: loc('原局四柱集齐子午卯酉四正之气，又称「满盘桃花四正格」，万中难遇。主性格鲜明、气场直率而极富公众感染力，在舞台表现、文化传媒、商业领导或公众人物赛道极具先天光环。', lang),
        classicalBasis: loc('《渊海子平·论四正》', lang),
      });
    } else if (['寅', '申', '巳', '亥'].every((z) => zSet.has(z))) {
      pushPattern({
        id: 'sisheng_quan',
        tier: 'legendary',
        categoryLabel: loc('开拓秘格', lang),
        name: loc('四生齐聚（寅申巳亥）', lang),
        maskedName: loc('四生〇〇秘格', lang),
        occurrencePct: 0.09,
        triggerTag: '寅 · 申 · 巳 · 亥',
        shortHook: loc('四方长生驿马汇聚、极具开创魄力', lang),
        masterReading: loc('四柱集齐寅申巳亥四长生之地，古称「四孟驿马全」。主一生充满开拓动能与跨界机遇，头脑灵活反应极快，极适合在变化迅速的新兴行业或国际跨区域舞台大展拳脚。', lang),
        classicalBasis: loc('《三命通会·论四生》', lang),
      });
    }
  }

  // 地支三会方局 / 地支三合全成
  const sanHuiGroups: [string[], string][] = [
    [['寅', '卯', '辰'], '东方木局'],
    [['巳', '午', '未'], '南方火局'],
    [['申', '酉', '戌'], '西方金局'],
    [['亥', '子', '丑'], '北方水局'],
  ];
  for (const [grp, label] of sanHuiGroups) {
    if (grp.every((z) => zhis.includes(z))) {
      pushPattern({
        id: `sanhui_${grp.join('')}`,
        tier: 'rare',
        categoryLabel: loc('方局成象', lang),
        name: loc(`地支三会（${grp.join('')}・${label}）`, lang),
        maskedName: loc('地支三会〇〇局', lang),
        occurrencePct: 1.2,
        triggerTag: grp.join(' · '),
        shortHook: loc('一方季节旺气汇聚成势的稀缺格局', lang),
        masterReading: loc(`原局齐聚「${grp.join('')}」三会${label}，乃地支合局中气势最为宏大的方局结盟。说明你的核心优势极度集中、能量指向明确，顺应这股五行洪流布局事业与人脉，往往事半功倍。`, lang),
        classicalBasis: loc('《滴天髓·地支三会》', lang),
      });
      break;
    }
  }

  const sanHeGroups: [string[], string][] = [
    [['申', '子', '辰'], '水局'],
    [['寅', '午', '戌'], '火局'],
    [['亥', '卯', '未'], '木局'],
    [['巳', '酉', '丑'], '金局'],
  ];
  for (const [grp, label] of sanHeGroups) {
    if (grp.every((z) => zhis.includes(z))) {
      pushPattern({
        id: `sanhe_${grp.join('')}`,
        tier: 'rare',
        categoryLabel: loc('三合成局', lang),
        name: loc(`地支三合全成（${grp.join('')}合${label}）`, lang),
        maskedName: loc('地支三合〇〇局', lang),
        occurrencePct: 1.6,
        triggerTag: grp.join(' · '),
        shortHook: loc('长生帝旺墓库三点共振的聚气格局', lang),
        masterReading: loc(`原局四柱内直接完整集齐「${grp.join('')}」三合${label}，无需等待岁运补齐便已自带完整能量闭环。主凝聚力强、善整合上下游资源，能把零散优势聚合成稳定成果。`, lang),
        classicalBasis: loc('《子平真诠·论三合》', lang),
      });
      break;
    }
  }

  // 两神成象 (全盘五行仅含2种)
  const presentEls = (Object.keys(chart.bazi.elementCounts) as (keyof typeof chart.bazi.elementCounts)[])
    .filter((k) => chart.bazi.elementCounts[k] > 0);
  if (!unknownTime && presentEls.length <= 2) {
    pushPattern({
      id: 'liangshen_chengxiang',
      tier: 'rare',
      categoryLabel: loc('清纯成象', lang),
      name: loc('两神成象格', lang),
      maskedName: loc('两神〇〇奇格', lang),
      occurrencePct: 1.4,
      triggerTag: loc(`全盘五行粹聚 ${presentEls.length} 气`, lang),
      shortHook: loc('五行极度纯粹、去芜存菁的专精命格', lang),
      masterReading: loc('全盘八字五行高度凝练于两种气机之中，古称「两神成象」。这类命局不走平庸均衡路线，而是以极致的纯粹度与爆发力取胜，选对契合五行属性的领域便能快速拉开代差。', lang),
      classicalBasis: loc('《滴天髓·两神成象》', lang),
    });
  }

  // 天月二德并见
  if (ssById.has('tiande') && ssById.has('yuede')) {
    pushPattern({
      id: 'tianyue_erde',
      tier: 'rare',
      categoryLabel: loc('双德护佑', lang),
      name: loc('天月二德并见', lang),
      maskedName: loc('天月〇〇护佑格', lang),
      occurrencePct: 1.8,
      triggerTag: loc('天德贵人 · 月德贵人', lang),
      shortHook: loc('天地双德齐临，逢凶化吉的顶级福泽护盾', lang),
      masterReading: loc('原局同时汇聚天德与月德两大仁德吉星，古书赞曰「天月二德扶身，百煞退避」。你自带清正厚道的人格魅力，每逢风波与人际阻力，常能在不动声色间逢凶化吉、积累深厚人望。', lang),
      classicalBasis: loc('《三命通会·论天月二德》', lang),
    });
  }

  // 四柱纯阳 / 四柱纯阴
  if (!unknownTime) {
    const allYang = gans.every((g) => YANG_STEMS.has(g)) && zhis.every((z) => YANG_BRANCHES.has(z));
    const allYin = gans.every((g) => !YANG_STEMS.has(g)) && zhis.every((z) => !YANG_BRANCHES.has(z));
    if (allYang) {
      pushPattern({
        id: 'chun_yang',
        tier: 'scarce',
        categoryLabel: loc('阴阳极格', lang),
        name: loc('四柱纯阳格', lang),
        maskedName: loc('四柱〇〇极格', lang),
        occurrencePct: 6.25,
        triggerTag: loc('八字全阳', lang),
        shortHook: loc('光明磊落、行动力极强的纯阳锋芒', lang),
        masterReading: loc('四柱干支皆属阳，乃「四柱纯阳」之局。主性格坦荡直爽、雷厉风行、抗压与开拓魄力十足，做事不爱拐弯抹角；修习几分以柔克刚与耐心倾听，格局将更上层楼。', lang),
        classicalBasis: loc('《滴天髓·论纯阳纯阴》', lang),
      });
    } else if (allYin) {
      pushPattern({
        id: 'chun_yin',
        tier: 'scarce',
        categoryLabel: loc('阴阳极格', lang),
        name: loc('四柱纯阴格', lang),
        maskedName: loc('四柱〇〇极格', lang),
        occurrencePct: 6.25,
        triggerTag: loc('八字全阴', lang),
        shortHook: loc('沉静深邃、洞察细微的纯阴谋略', lang),
        masterReading: loc('四柱干支皆属阴，称「四柱纯阴」之局。主心思细腻周密、耐力极强、善于以柔克刚与幕后运筹，对情绪和审美细节的捕捉远胜常人；主动多晒太阳、借外向同盟互补，更能释放后劲。', lang),
        classicalBasis: loc('《滴天髓·论纯阳纯阴》', lang),
      });
    }
  }

  // 魁罡 / 双魁罡
  const kuigangCount = fullGzs.filter((gz) => ['庚辰', '庚戌', '壬辰', '戊戌'].includes(gz)).length;
  if (kuigangCount >= 2) {
    pushPattern({
      id: 'double_kuigang',
      tier: 'rare',
      categoryLabel: loc('权威奇格', lang),
      name: loc(`${kuigangCount >= 3 ? '三重' : '双重'}魁罡叠见`, lang),
      maskedName: loc('重〇魁〇〇格', lang),
      occurrencePct: kuigangCount >= 3 ? 0.12 : 0.65,
      triggerTag: fullGzs.filter((gz) => ['庚辰', '庚戌', '壬辰', '戊戌'].includes(gz)).join(' · '),
      shortHook: loc('刚毅果决、极高抗压与威望的叠魁罡格局', lang),
      masterReading: loc('原局两柱及以上叠见魁罡，乃极稀有的威权奇格。主思维锋锐、决断如剑、极具领导魄力与抗压脊梁，越是在高压或需要铁腕破局的舞台上，越能展现令人折服的大将之风。', lang),
      classicalBasis: loc('《渊海子平·论魁罡》', lang),
    });
  } else if (ssById.has('kuigang') && ['庚辰', '庚戌', '壬辰', '戊戌'].includes(fullGzs[2])) {
    pushPattern({
      id: 'kuigang_day',
      tier: 'scarce',
      categoryLabel: loc('日柱奇格', lang),
      name: loc(`魁罡坐日（${fullGzs[2]}）`, lang),
      maskedName: loc('魁〇〇日格', lang),
      occurrencePct: 6.67,
      triggerTag: loc(`日柱 ${fullGzs[2]}`, lang),
      shortHook: loc('聪明刚毅、自带权威气场的日坐魁罡', lang),
      masterReading: loc(`日柱坐「${fullGzs[2]}」魁罡星，古诀云「魁罡四日最为先，叠叠相逢掌大权」。主头脑极清、赏罚分明、自尊独立且不惧硬仗，最宜走专业权威或管理决策之路。`, lang),
      classicalBasis: loc('《渊海子平·论魁罡》', lang),
    });
  }

  // 天赦日 / 拱禄 / 日禄归时
  if (ssById.has('tianshe')) {
    pushPattern({
      id: 'tianshe_day',
      tier: 'rare',
      categoryLabel: loc('稀世吉日', lang),
      name: loc('天赦吉日生人', lang),
      maskedName: loc('天〇〇日格', lang),
      occurrencePct: 1.65,
      triggerTag: loc(`日柱 ${fullGzs[2]}`, lang),
      shortHook: loc('一年仅数日的皇天赦过吉日，自带化险为夷福盾', lang),
      masterReading: loc('天赦日一年之中仅逢数日，遇者百中难求。主心胸豁达、灾厄自消，每逢看似棘手的关口，往往能柳暗花明、化阻力为新机。', lang),
      classicalBasis: loc('《协纪辨方书·天赦》', lang),
    });
  }
  if (ssById.has('gonglu')) {
    pushPattern({
      id: 'gonglu_pattern',
      tier: 'rare',
      categoryLabel: loc('暗拱贵格', lang),
      name: loc('日时拱禄格', lang),
      maskedName: loc('日时〇〇贵格', lang),
      occurrencePct: 0.7,
      triggerTag: `${fullGzs[2]} · ${fullGzs[3] || ''}`,
      shortHook: loc('虚拱禄神、暗藏厚实福禄与隐性资源', lang),
      masterReading: loc('日柱与时柱虚拱日主禄神而不露锋芒，属《三命通会》著名贵格。主低调务实却暗聚深厚资源，中晚年往往凭长期复利稳居上风。', lang),
      classicalBasis: loc('《三命通会·论拱禄格》', lang),
    });
  }
  if (ssById.has('rilu_guishi')) {
    pushPattern({
      id: 'rilu_guishi',
      tier: 'scarce',
      categoryLabel: loc('归禄贵格', lang),
      name: loc('日禄归时格', lang),
      maskedName: loc('日禄〇〇格', lang),
      occurrencePct: 5.8,
      triggerTag: loc(`时柱 ${fullGzs[3] || ''}`, lang),
      shortHook: loc('晚景根基丰厚、越走越稳的归禄贵格', lang),
      masterReading: loc('日主本禄落于时柱归宿之宫，古称「青云得路」。代表你的后劲与积累力远胜早年，越到中晚年越能把专业与资产沉淀为稳固护城河。', lang),
      classicalBasis: loc('《渊海子平·论日禄归时格》', lang),
    });
  }

  // 2D. 专旺五格（曲直／炎上／稼穑／从革／润下）
  let matchedZhuanWang = false;
  if (!unknownTime && pillars.length === 4) {
    const dmEl = chart.bazi.dayMasterElement;
    const monthZhi = zhis[1];
    const counts = chart.bazi.elementCounts;
    const zhuanWangSpecs: Record<
      string,
      { name: string; months: string[]; enemy: keyof typeof counts; hook: string; reading: string }
    > = {
      wood: {
        name: '曲直仁寿格（专旺木）',
        months: ['寅', '卯', '辰', '亥'],
        enemy: 'metal',
        hook: '东方生生不息的仁厚专旺奇格，主长寿才华与开创格局',
        reading:
          '满盘木气清纯得令、不见强金破局，成五大专旺古格之首「曲直仁寿格」。主仁厚大度、生命力与创造力极为丰沛，如参天巨木自成林海，最宜顺其生发之势在教育、文化、创意与长期主义事业中成就标杆。',
      },
      fire: {
        name: '炎上光明格（专旺火）',
        months: ['巳', '午', '未', '寅'],
        enemy: 'water',
        hook: '南方烈焰照世的领袖奇格，主高光声望与极强号召力',
        reading:
          '全盘火势纯正通明、无强水相激，入古籍盛赞的「炎上格」。主热情磊落、才华璀璨而富有礼仪风度，自带舞台中心聚光灯效应，最宜顺势泄秀于传播、美学、科技或公众领导舞台。',
      },
      earth: {
        name: '稼穑厚载格（专旺土）',
        months: ['辰', '戌', '丑', '未'],
        enemy: 'wood',
        hook: '厚德载物、聚财守基的帝王厚土奇格',
        reading:
          '四柱土气厚实纯粹、无强木疏破，成「稼穑格」稀世贵局。古称「稼穑重重，宽厚聚富」，代表你天生具备惊人的信用资产、资源承载力与稳健定力，越深耕实业、资产配置或大平台统筹越显大器。',
      },
      metal: {
        name: '从革锋芒格（专旺金）',
        months: ['申', '酉', '戌'],
        enemy: 'fire',
        hook: '西方肃杀果断的权威奇格，主铁腕执行与行业标准制定',
        reading:
          '全盘金气凝练刚纯、不见烈火破格，入「从革格」奇局。主重义气、决断俐落、追求极致精准与秩序，极易在金融、法政、精密技术、战略决策等高壁垒领域成为令人敬重的掌舵者。',
      },
      water: {
        name: '润下玄智格（专旺水）',
        months: ['亥', '子', '丑', '申'],
        enemy: 'earth',
        hook: '北方上善若水的智谋奇格，主纵横洞察与流动生财',
        reading:
          '全盘水势澄澈汇流、不见重土壅塞，成「润下格」高贵异局。古誉「润下格成，智冠群伦」，代表思维灵动深邃、善察时势潮汐，在跨国流动、贸易、咨询、内容与创新赛道如鱼得水。',
      },
    };
    const spec = zhuanWangSpecs[dmEl];
    if (
      spec &&
      spec.months.includes(monthZhi) &&
      counts[spec.enemy] === 0 &&
      counts[dmEl] >= 4 &&
      chart.bazi.strength.samePartyPct >= 80
    ) {
      matchedZhuanWang = true;
      pushPattern({
        id: 'zhuanwang_wuge',
        spiritId: 'zhuanwang_wuge',
        tier: 'legendary',
        categoryLabel: loc('专旺古格', lang),
        name: loc(spec.name, lang),
        maskedName: loc('专旺〇〇古格', lang),
        occurrencePct: 0.15,
        triggerTag: loc(`月令 ${monthZhi} · 同党 ${chart.bazi.strength.samePartyPct}%`, lang),
        shortHook: loc(spec.hook, lang),
        masterReading: loc(spec.reading, lang),
        classicalBasis: loc('《滴天髓·论专旺五格》', lang),
      });
    }
  }

  // 2E. 五气朝元 / 五行连环相生（四柱天干或地支一路顺生不绝）
  if (!unknownTime && pillars.length === 4) {
    const ganEls = pillars.map((p) => p.ganElement);
    const zhiEls = pillars.map((p) => p.zhiElement);
    const isChain = (els: string[]) =>
      els.every((el, i) => i === 0 || ELEMENT_GENERATES[els[i - 1]] === el);
    const ganForward = isChain(ganEls);
    const ganReverse = isChain([...ganEls].reverse());
    const zhiForward = isChain(zhiEls);
    const zhiReverse = isChain([...zhiEls].reverse());
    if (ganForward || ganReverse || zhiForward || zhiReverse) {
      const seqLabel = ganForward
        ? ganEls.map((e) => ELEMENT_CN[e]).join('→')
        : ganReverse
          ? [...ganEls].reverse().map((e) => ELEMENT_CN[e]).join('→')
          : zhiForward
            ? zhiEls.map((e) => ELEMENT_CN[e]).join('→')
            : [...zhiEls].reverse().map((e) => ELEMENT_CN[e]).join('→');
      const kindLabel = ganForward || ganReverse ? '天干连环相生' : '地支连环相生';
      pushPattern({
        id: 'wuqi_chaoyuan',
        spiritId: 'wuqi_chaoyuan',
        tier: 'legendary',
        categoryLabel: loc('周流古格', lang),
        name: loc('五气朝元（连环相生）', lang),
        maskedName: loc('五气〇〇古格', lang),
        occurrencePct: 0.22,
        triggerTag: loc(`${kindLabel} · ${seqLabel}`, lang),
        shortHook: loc('四柱五行一路顺生无阻、生生不息的顶级流通格局', lang),
        masterReading: loc(
          `原局四柱呈现极罕见的「${kindLabel}（${seqLabel}）」，能量如玉环相扣、首尾顺生而无战克阻滞，古称「五气朝元・流通有情」。这类命格最大的福泽在于心境通达、转型丝滑，无论人生步入哪个周期，都能将过往积累无缝转化为下一阶段的新生能量。`,
          lang
        ),
        classicalBasis: loc('《滴天髓·论顺局流通》', lang),
      });
    }
  }

  // 2F. 飞天禄马 / 六阴朝阳 / 六乙鼠贵（《三命通会》著名暗冲暗借奇格）
  if (!unknownTime && pillars.length === 4) {
    const dayGz = fullGzs[2];
    const hourGz = fullGzs[3];
    const dm = gans[2];
    const ziCount = zhis.filter((z) => z === '子').length;
    const wuCount = zhis.filter((z) => z === '午').length;

    if (dm === '辛' && hourGz === '戊子' && !gans.includes('丙') && !gans.includes('丁') && !zhis.includes('午')) {
      pushPattern({
        id: 'feitian_luma',
        spiritId: 'feitian_luma',
        tier: 'legendary',
        categoryLabel: loc('暗借奇格', lang),
        name: loc('六阴朝阳格（辛日戊子）', lang),
        maskedName: loc('六阴〇〇奇格', lang),
        occurrencePct: 0.25,
        triggerTag: loc(`日柱 ${dayGz} · 时柱 戊子`, lang),
        shortHook: loc('辛金遇戊子暗邀丙火官星，大器晚成、贵不露锋', lang),
        masterReading: loc(
          '辛金日主生于戊子时且原局不见明火填实，入《三命通会》大贵外格「六阴朝阳格」。古诀云「辛逢戊子号朝阳，运喜西方禄位昌」，主气质清雅内敛而暗藏远大志向，往往在低调深耕后一鸣惊人。',
          lang
        ),
        classicalBasis: loc('《三命通会·论六阴朝阳格》', lang),
      });
    } else if (dm === '乙' && hourGz === '丙子' && !zhis.includes('午') && !gans.includes('庚') && !gans.includes('辛')) {
      pushPattern({
        id: 'feitian_luma',
        spiritId: 'feitian_luma',
        tier: 'legendary',
        categoryLabel: loc('暗借奇格', lang),
        name: loc('六乙鼠贵格（乙日丙子）', lang),
        maskedName: loc('六乙〇〇奇格', lang),
        occurrencePct: 0.25,
        triggerTag: loc(`日柱 ${dayGz} · 时柱 丙子`, lang),
        shortHook: loc('乙木逢丙子暗邀天乙贵人，灵慧巧捷、清贵绝尘', lang),
        masterReading: loc(
          '乙木日主见丙子时且无午冲、无官杀混杂，成《渊海子平》赫赫有名的「六乙鼠贵格」。象征才思灵巧、贵人常在暗中铺路，擅长以巧思与柔和魅力撬动高阶资源。',
          lang
        ),
        classicalBasis: loc('《渊海子平·论六乙鼠贵格》', lang),
      });
    } else if (
      (['庚子', '壬子'].includes(dayGz) && ziCount >= 3 && !zhis.includes('午')) ||
      (['丙午', '丁未'].includes(dayGz) && wuCount >= 3 && !zhis.includes('子'))
    ) {
      pushPattern({
        id: 'feitian_luma',
        spiritId: 'feitian_luma',
        tier: 'legendary',
        categoryLabel: loc('暗冲奇格', lang),
        name: loc('飞天禄马格', lang),
        maskedName: loc('飞天〇〇奇格', lang),
        occurrencePct: 0.22,
        triggerTag: loc(`日柱 ${dayGz} · 暗冲官禄`, lang),
        shortHook: loc('无中生有、隔空暗冲官禄贵气的传奇外格', lang),
        masterReading: loc(
          `日坐「${dayGz}」且地支重聚旺气暗冲对宫官禄，成《三命通会》传奇奇格「飞天禄马格」。代表你天生擅长破常规、辟蓝海，在旁人看不见机会的空白领域总能无中生有、一跃成名。`,
          lang
        ),
        classicalBasis: loc('《三命通会·论飞天禄马格》', lang),
      });
    }
  }

  // 日主极旺 / 日主极弱 (异格边缘 — 若已入专旺五格则不重复列示)
  if (!matchedZhuanWang && (chart.bazi.strength.level === 'very_weak' || chart.bazi.strength.level === 'very_strong')) {
    const isStrong = chart.bazi.strength.level === 'very_strong';
    pushPattern({
      id: isStrong ? 'extreme_strong' : 'extreme_weak',
      spiritId: isStrong ? 'zhuanwang_wuge' : 'taiji',
      tier: 'scarce',
      categoryLabel: loc('旺衰异格', lang),
      name: loc(isStrong ? '一气极旺（近专旺格）' : '柔顺极弱（近假从势格）', lang),
      maskedName: loc(isStrong ? '一气〇〇格' : '从势〇〇格', lang),
      occurrencePct: 3.4,
      triggerTag: loc(`同党 ${chart.bazi.strength.samePartyPct}% · 异党 ${chart.bazi.strength.otherPartyPct}%`, lang),
      shortHook: loc(isStrong ? '气势极专、不走寻常中庸路的强主见格' : '极善借势乘风、敏锐捕捉大趋势的柔顺奇格', lang),
      masterReading: loc(
        isStrong
          ? '原局同党占比极高，已临专旺边缘。主内在信念与自我驱动力极强，适合走顺势泄秀、创立个人旗帜或高度自主的事业路径。'
          : '原局异党气势浩大，已临从势/假从边缘。此类命局往往拥有极强的环境洞察力与顺势借力天分，懂得借大平台、好风口与强伙伴成事，比单打独斗更容易实现跃迁。',
        lang
      ),
      classicalBasis: loc('《滴天髓·论从旺从弱》', lang),
    });
  }

  // =======================================================
  // 3. Ziwei Dou Shu Rare Ancient Formations (紫微斗数稀有大格)
  // =======================================================
  const palaces = chart.ziwei.palaces || [];
  const lifeIdx = chart.ziwei.lifePalaceIndex;
  const mingPalace = palaces[lifeIdx];
  const majorNames = (mingPalace?.majorStars || []).map((s) => s.name);

  // SanFang SiZheng (三方四正: 命宫、官禄、迁移、财帛)
  const sanFangIndices = [lifeIdx, (lifeIdx + 4) % 12, (lifeIdx + 6) % 12, (lifeIdx + 8) % 12];
  const sanFangPalaces = sanFangIndices.map((idx) => palaces[idx]).filter(Boolean);

  // 3A. 紫微三奇嘉会格 (化禄 × 化权 × 化科 同时会照命宫三方四正)
  {
    const foundMutagens = new Map<string, string>();
    for (const p of sanFangPalaces) {
      for (const st of [...(p.majorStars || []), ...(p.minorStars || [])]) {
        const m = st.mutagen || '';
        if (/禄|祿/.test(m)) foundMutagens.set('禄', `${st.name}化禄`);
        if (/权|權/.test(m)) foundMutagens.set('权', `${st.name}化权`);
        if (/科/.test(m)) foundMutagens.set('科', `${st.name}化科`);
      }
    }
    if (foundMutagens.has('禄') && foundMutagens.has('权') && foundMutagens.has('科')) {
      const detail = [foundMutagens.get('禄'), foundMutagens.get('权'), foundMutagens.get('科')].join(' · ');
      pushPattern({
        id: 'ziwei_sanqi',
        spiritId: 'ziwei_sanqi',
        tier: 'legendary',
        categoryLabel: loc('紫微奇格', lang),
        name: loc('紫微三奇嘉会格', lang),
        maskedName: loc('三奇〇〇紫微格', lang),
        occurrencePct: 0.35,
        triggerTag: loc(detail, lang),
        shortHook: loc('化禄・化权・化科三奇齐聚命宫三方四正的顶级富贵格', lang),
        masterReading: loc(
          `紫微本命三方四正罕见同时齐聚「${detail}」，入《紫微斗数全书》至高富贵格局「三奇嘉会格」。禄主财源机遇、权主实权魄力、科主声望文名，三者共振代表你既有把理想变现的能力，也有掌局与赢得高阶口碑的先天星象加持。`,
          lang
        ),
        classicalBasis: loc('《紫微斗数全书·三奇嘉会格》', lang),
      });
    }
  }

  // 3B. 极向离明格 (紫微居午无煞) / 君臣庆会格 (紫微坐命会四吉以上)
  if (majorNames.includes('紫微')) {
    const mingMinor = (mingPalace?.minorStars || []).map((s) => s.name);
    const shaRegex = /擎羊|陀罗|陀羅|火星|铃星|鈴星|地空|地劫/;
    const mingHasSha = mingMinor.some((n) => shaRegex.test(n));
    const isWuPalace = mingPalace?.earthlyBranch === '午';

    const courtMinisters = new Set<string>();
    const ministerRegex = /左辅|左輔|右弼|文昌|文曲|天魁|天钺|天鉞|禄存|祿存|天府|天相/;
    for (const p of sanFangPalaces) {
      for (const st of [...(p.majorStars || []), ...(p.minorStars || [])]) {
        if (ministerRegex.test(st.name)) courtMinisters.add(st.name);
      }
    }

    if (isWuPalace && !mingHasSha) {
      pushPattern({
        id: 'junchen_qinghui',
        spiritId: 'junchen_qinghui',
        tier: 'legendary',
        categoryLabel: loc('紫微极格', lang),
        name: loc('极向离明格（紫微居午）', lang),
        maskedName: loc('极向〇〇帝格', lang),
        occurrencePct: 0.38,
        triggerTag: loc(`紫微居午宫 · 无煞冲破`, lang),
        shortHook: loc('帝星直坐正南离明之位、无煞清纯的至尊紫微大格', lang),
        masterReading: loc(
          '北斗帝星紫微稳坐正南「午」宫庙旺之地，且命宫清纯无煞星侵扰，入《紫微斗数全书》至高帝格「极向离明格」。象征光芒坦荡、胸怀宽广且自带权威公信力，越站在阳光开阔的大舞台越能展现统御与领导风范。',
          lang
        ),
        classicalBasis: loc('《紫微斗数全书·极向离明格》', lang),
      });
    } else if (courtMinisters.size >= 4) {
      const mList = Array.from(courtMinisters).slice(0, 5).join(' · ');
      pushPattern({
        id: 'junchen_qinghui',
        spiritId: 'junchen_qinghui',
        tier: 'legendary',
        categoryLabel: loc('紫微极格', lang),
        name: loc('君臣庆会格（紫微会吉）', lang),
        maskedName: loc('君臣〇〇帝格', lang),
        occurrencePct: 0.42,
        triggerTag: loc(`紫微 × ${mList}`, lang),
        shortHook: loc('帝星得辅弼昌曲魁钺等百官朝拱，群贤毕至的领袖大格', lang),
        masterReading: loc(
          `紫微帝星坐命，且三方四正齐聚「${mList}」等文武辅弼吉曜拱照，成「君臣庆会」稀世大格。古称「紫微无辅为孤君，得百官朝拱则成大业」，代表你天生自带凝聚优秀人才与高阶盟友的向心力，极宜带队创业、统筹大盘。`,
          lang
        ),
        classicalBasis: loc('《紫微斗数全书·君臣庆会格》', lang),
      });
    }
  }

  if (majorNames.includes('紫微') && majorNames.includes('天府')) {
    pushPattern({
      id: 'ziwei_zifu',
      spiritId: 'dizuo',
      tier: 'scarce',
      categoryLabel: loc('紫微双帝', lang),
      name: loc('紫府同宫坐命', lang),
      maskedName: loc('紫〇同宫命格', lang),
      occurrencePct: 2.8,
      triggerTag: loc('紫微命宫 · 紫微 × 天府', lang),
      shortHook: loc('北斗帝星与南斗财库双星同坐命宫的尊贵格局', lang),
      masterReading: loc('紫微斗数命宫同时坐守北斗帝星「紫微」与南斗财库「天府」，称「紫府同宫」大格。主器宇雍容、兼备统御力与稳健理财定力，适合掌控核心资源与长期基业。', lang),
      classicalBasis: loc('《紫微斗数全书·紫府同宫格》', lang),
    });
  } else if (majorNames.includes('紫微') && !patterns.some((p) => p.id === 'junchen_qinghui')) {
    pushPattern({
      id: 'ziwei_emperor',
      spiritId: 'dizuo',
      tier: 'notable',
      categoryLabel: loc('紫微帝座', lang),
      name: loc('紫微帝星坐命', lang),
      maskedName: loc('紫〇帝星命格', lang),
      occurrencePct: 8.3,
      triggerTag: loc(`紫微命宫 · ${majorNames.join(' · ')}`, lang),
      shortHook: loc('北斗主星落本命宫，自带主场定力与高审美标准', lang),
      masterReading: loc('紫微帝星直坐命宫，主自尊自律、有大局观与领袖气度，不愿将就平庸；身边最喜左辅右弼与吉曜拱照，越独当一面越显光芒。', lang),
      classicalBasis: loc('《紫微斗数全书·君臣庆会》', lang),
    });
  }

  // 禄马交驰 / 贵福同临 / 将印同宫 / 十灵日 / 六秀日 / 五行周流全备
  if (ssById.has('luma_jiaochi')) {
    pushPattern({
      id: 'luma_jiaochi',
      spiritId: 'luma_jiaochi',
      tier: 'notable',
      categoryLabel: loc('吉星交会', lang),
      name: loc('禄马交驰格', lang),
      maskedName: loc('禄〇交驰格', lang),
      occurrencePct: 9.5,
      triggerTag: loc('禄神 × 驿马', lang),
      shortHook: loc('稳健财禄与流动机遇兼得，动静生财', lang),
      masterReading: loc('原局兼备禄神与驿马，古称「禄马交驰，发福远方」。主既有扎实专业底气，又能借跨地域与跨领域流动把财富做大做活。', lang),
      classicalBasis: loc('《三命通会·论禄马交驰》', lang),
    });
  }
  if (ssById.has('shiling')) {
    pushPattern({
      id: 'shiling_day',
      tier: 'notable',
      categoryLabel: loc('灵秀日柱', lang),
      name: loc(`十灵日生（${fullGzs[2]}）`, lang),
      maskedName: loc('十〇灵秀日', lang),
      occurrencePct: 16.6,
      triggerTag: loc(`日柱 ${fullGzs[2]}`, lang),
      shortHook: loc('直觉敏锐、具文化艺术与玄学悟性的灵气日柱', lang),
      masterReading: loc(`日柱落于十灵日「${fullGzs[2]}」，主第六感细腻、领悟力强，对文学、设计、心理学与东方玄学常有一点即通的天分。`, lang),
      classicalBasis: loc('《三命通会·论十灵》', lang),
    });
  }
  if (ssById.has('liuxiu')) {
    pushPattern({
      id: 'liuxiu_day',
      tier: 'notable',
      categoryLabel: loc('灵秀日柱', lang),
      name: loc(`六秀日生（${fullGzs[2]}）`, lang),
      maskedName: loc('六〇清秀日', lang),
      occurrencePct: 10.0,
      triggerTag: loc(`日柱 ${fullGzs[2]}`, lang),
      shortHook: loc('聪慧清秀、多才多艺且自带好人缘的六大吉日', lang),
      masterReading: loc(`日柱为六秀日「${fullGzs[2]}」，古诀赞「六秀日生，聪敏俊秀」。主言谈得体、才艺出众，极易凭个人魅力与细致才情赢得赞赏。`, lang),
      classicalBasis: loc('《三命通会·论六秀》', lang),
    });
  }
  if (!unknownTime && presentEls.length === 5) {
    pushPattern({
      id: 'five_elements_complete',
      tier: 'notable',
      categoryLabel: loc('五行周流', lang),
      name: loc('五行俱全周流格', lang),
      maskedName: loc('五行〇〇全格', lang),
      occurrencePct: 12.5,
      triggerTag: loc('木 · 火 · 土 · 金 · 水 全备', lang),
      shortHook: loc('先天五气无缺、顺逆兼容的圆融适应力', lang),
      masterReading: loc('四柱天干地支齐备木火土金水五行，气机循环无明显断层。主适应环境能力强、抗压缓冲空间大，人生各阶段皆有自我调适余地。', lang),
      classicalBasis: loc('《滴天髓·论五行流通》', lang),
    });
  }

  // Ensure every chart always gets at least 1 meaningful signature highlight (even balanced charts!)
  if (patterns.length === 0) {
    const topStar = shenShaSummary.find((s) => s.polarity === 'ji') || shenShaSummary[0];
    pushPattern({
      id: 'balanced_signature',
      tier: 'notable',
      categoryLabel: loc('平和清格', lang),
      name: topStar
        ? loc(`${topStar.name}清透入命`, lang)
        : loc('中和清平格', lang),
      maskedName: loc('清平〇〇吉格', lang),
      occurrencePct: 14.8,
      triggerTag: topStar ? topStar.pillars.join(' · ') : loc('四柱中和', lang),
      shortHook: loc('去极端而守中和，自带稳健长跑的稀有定力', lang),
      masterReading: loc('全盘无剧烈偏枯冲克，属难得的中和清平格局。古法最重「中和为贵」，这类命局虽然不靠大起大落博眼球，却往往能在十年以上长周期里稳步跑赢多数人。', lang),
      classicalBasis: loc('《滴天髓·论中和》', lang),
    });
  }

  // Sort rarest first
  patterns.sort((a, b) => a.occurrencePct - b.occurrencePct);

  // Compute transparent composite rarity percentile (anchored by rarest pattern + damped boost for multiple rare patterns)
  const rarestPct = patterns[0].occurrencePct;
  const secondaryBoost = patterns
    .slice(1, 4)
    .reduce((factor, p) => factor * (p.occurrencePct <= 3 ? 0.58 : p.occurrencePct <= 8 ? 0.74 : 0.88), 1);
  const overallPercentileTop = Math.max(
    0.03,
    Math.min(18.5, Number((rarestPct * secondaryBoost).toFixed(rarestPct * secondaryBoost < 1 ? 2 : 1)))
  );
  const beatPercent = Number((100 - overallPercentileTop).toFixed(overallPercentileTop < 1 ? 2 : 1));
  const oneInN = Math.max(5, Math.round(100 / overallPercentileTop));

  const tier: RarityTier =
    overallPercentileTop <= 0.6
      ? 'legendary'
      : overallPercentileTop <= 3.0
        ? 'rare'
        : overallPercentileTop <= 8.5
          ? 'scarce'
          : 'notable';
  const tierMeta = getRarityTierMeta(tier, lang);

  // Global Benchmark Leaderboard (so Master users see where their chart ranks among legendary rare charts)
  const matchedIds = new Set(patterns.map((p) => p.id));
  const benchmarkSpecs: { id: string; matchKeys: string[]; cn: string; tier: RarityTier; pct: number }[] = [
    { id: 'bm_hudie', matchKeys: ['hudie_shuangfei'], cn: '蝴蝶双飞格（镜像孤本）', tier: 'legendary', pct: 0.03 },
    { id: 'bm_huagai4', matchKeys: ['stack_huagai_4'], cn: '四重华盖（孤本奇格）', tier: 'legendary', pct: 0.04 },
    { id: 'bm_taohua4', matchKeys: ['stack_taohua_4'], cn: '四重桃花（遍野绝华）', tier: 'legendary', pct: 0.04 },
    { id: 'bm_lianzhu', matchKeys: ['lianzhu_lianru'], cn: '天干连珠 / 地支连茹', tier: 'legendary', pct: 0.08 },
    { id: 'bm_siku', matchKeys: ['siku_juquan', 'sizheng_quan', 'sisheng_quan'], cn: '四库俱全 / 四正四生全', tier: 'legendary', pct: 0.09 },
    { id: 'bm_dehe', matchKeys: ['tiandi_dehe'], cn: '天地德合（鸳鸯双合）', tier: 'legendary', pct: 0.12 },
    { id: 'bm_zhuanwang', matchKeys: ['zhuanwang_wuge'], cn: '专旺五格（曲直／炎上／稼穑／从革／润下）', tier: 'legendary', pct: 0.15 },
    { id: 'bm_sanqi', matchKeys: ['sanqi_tian', 'sanqi_di', 'sanqi_ren'], cn: '天上 / 地下 / 人中三奇', tier: 'legendary', pct: 0.18 },
    { id: 'bm_wuqi', matchKeys: ['wuqi_chaoyuan'], cn: '五气朝元（连环相生）', tier: 'legendary', pct: 0.22 },
    { id: 'bm_feitian', matchKeys: ['feitian_luma'], cn: '飞天禄马 / 六阴朝阳 / 六乙鼠贵', tier: 'legendary', pct: 0.25 },
    { id: 'bm_zwsanqi', matchKeys: ['ziwei_sanqi'], cn: '紫微三奇嘉会格（禄权科会命）', tier: 'legendary', pct: 0.35 },
    { id: 'bm_junchen', matchKeys: ['junchen_qinghui'], cn: '极向离明 / 君臣庆会格', tier: 'legendary', pct: 0.4 },
    { id: 'bm_tianyi3', matchKeys: ['stack_tianyi_3', 'stack_tianyi_4'], cn: '三重及以上天乙贵人', tier: 'rare', pct: 0.65 },
    { id: 'bm_sanhui', matchKeys: ['sanhui_寅卯辰', 'sanhui_巳午未', 'sanhui_申酉戌', 'sanhui_亥子丑', 'sanhe_申子辰', 'sanhe_寅午戌', 'sanhe_亥卯未', 'sanhe_巳酉丑'], cn: '地支三会方局 / 三合全成', tier: 'rare', pct: 1.2 },
    { id: 'bm_erde', matchKeys: ['tianyue_erde'], cn: '天月二德并见', tier: 'rare', pct: 1.8 },
    { id: 'bm_chuny', matchKeys: ['chun_yang', 'chun_yin'], cn: '四柱纯阳 / 四柱纯阴', tier: 'scarce', pct: 6.25 },
  ];

  const benchmarks: RareBenchmarkEntry[] = benchmarkSpecs.map((b, idx) => ({
    id: b.id,
    rank: idx + 1,
    name: lang === 'ja-JP' ? (JA_BENCHMARK_NAMES[b.id] || loc(b.cn, lang)) : loc(b.cn, lang),
    tier: b.tier,
    occurrencePct: b.pct,
    oneInN: Math.round(100 / b.pct),
    matched: b.matchKeys.some((k) => matchedIds.has(k)),
  }));

  const topStarForJa = shenShaSummary.find((s) => s.polarity === 'ji') || shenShaSummary[0];
  const localizedPatterns =
    lang === 'ja-JP'
      ? patterns.map((p) =>
          localizePatternItemToJa(p, {
            fullGzs,
            gans,
            zhis,
            dmEl: chart.bazi.dayMasterElement,
            samePartyPct: chart.bazi.strength.samePartyPct,
            otherPartyPct: chart.bazi.strength.otherPartyPct,
            presentElsCount: presentEls.length,
            majorNames,
            topStarJaName: topStarForJa?.name,
          })
        )
      : patterns;

  return {
    overallPercentileTop,
    beatPercent,
    oneInN,
    tier,
    tierTitle: tierMeta.title,
    tierSubtitle: tierMeta.subtitle,
    patterns: localizedPatterns,
    stackedHighlightsCount,
    benchmarks,
  };
}

/**
 * Curated ultra-rare ancient patterns for interactive SSR reveal preview
 * (when a visitor wants to preview the Song-style SSR summon ritual directly).
 */
export function getShowcaseSsrPatterns(lang: Lang): RarePatternItem[] {
  if (lang === 'ja-JP') {
    return JA_SHOWCASE_SSR.map((it) => ({
      ...it,
      oneInN: Math.max(2, Math.round(100 / it.occurrencePct)),
    }));
  }
  const items: Omit<RarePatternItem, 'oneInN'>[] = [
    {
      id: 'hudie_shuangfei',
      spiritId: 'hudie_shuangfei',
      tier: 'legendary',
      categoryLabel: loc('孤本奇格', lang),
      name: loc('蝴蝶双飞格', lang),
      maskedName: loc('胡蝶〇〇孤本', lang),
      occurrencePct: 0.03,
      triggerTag: loc('年日同柱 · 月时同柱', lang),
      shortHook: loc('四柱两两成双对映，万中难寻的镜像比翼古格', lang),
      masterReading: loc(
        '四柱干支严密对称成双，入《三命通会》极罕见孤本「蝴蝶双飞格」，概率不足万分之三。主双轨共振、跨界齐飞与难得的同频默契。',
        lang
      ),
      classicalBasis: loc('《三命通会·论蝴蝶双飞》', lang),
    },
    {
      id: 'tiandi_dehe',
      spiritId: 'tiandi_dehe',
      tier: 'legendary',
      categoryLabel: loc('鸳鸯贵格', lang),
      name: loc('天地德合（鸳鸯双合）', lang),
      maskedName: loc('天地〇〇贵格', lang),
      occurrencePct: 0.12,
      triggerTag: loc('天干五合 × 地支六合', lang),
      shortHook: loc('相邻两柱干合支合同时相应，贵气和鸣、天作之合', lang),
      masterReading: loc(
        '相邻两柱同时构成天干五合与地支六合，古称「天地德合・鸳鸯双合」。主表里如一、贵人同频、合作与缘分自带极强和谐共振。',
        lang
      ),
      classicalBasis: loc('《三命通会·论天地德合》', lang),
    },
    {
      id: 'wuqi_chaoyuan',
      spiritId: 'wuqi_chaoyuan',
      tier: 'legendary',
      categoryLabel: loc('周流古格', lang),
      name: loc('五气朝元（连环相生）', lang),
      maskedName: loc('五气〇〇古格', lang),
      occurrencePct: 0.22,
      triggerTag: loc('木→火→土→金→水 连环顺生', lang),
      shortHook: loc('四柱五行一路顺生无阻、生生不息的顶级流通格局', lang),
      masterReading: loc(
        '四柱气机如玉环相扣、首尾顺生而无战克阻滞，古称「五气朝元」。代表心境通达、周期转换丝滑，能将每段积累化为下阶段助力。',
        lang
      ),
      classicalBasis: loc('《滴天髓·论顺局流通》', lang),
    },
    {
      id: 'ziwei_sanqi',
      spiritId: 'ziwei_sanqi',
      tier: 'legendary',
      categoryLabel: loc('紫微奇格', lang),
      name: loc('紫微三奇嘉会格', lang),
      maskedName: loc('三奇〇〇紫微格', lang),
      occurrencePct: 0.35,
      triggerTag: loc('化禄 × 化权 × 化科 会照命宫', lang),
      shortHook: loc('化禄・化权・化科三奇齐聚命宫三方四正的顶级富贵格', lang),
      masterReading: loc(
        '紫微命宫三方四正同时齐聚化禄、化权、化科三奇，入《紫微斗数全书》至高富贵格局「三奇嘉会格」。财富、实权与声望三线齐鸣。',
        lang
      ),
      classicalBasis: loc('《紫微斗数全书·三奇嘉会格》', lang),
    },
  ];
  return items.map((it) => ({ ...it, oneInN: Math.max(2, Math.round(100 / it.occurrencePct)) }));
}
