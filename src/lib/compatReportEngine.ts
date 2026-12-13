import type {
  CompatibilityResult,
  ElementKey,
  FullChartResult,
  RelationType,
  ZiweiPalaceData,
} from './astroEngine';
import type { Lang } from './i18n';
import {
  buildMasterDossier,
  type MasterCombatAxis,
  type MasterCombatRadar,
  type MasterFullDossier,
} from './masterReportEngine';

export interface CompatAxisComparison {
  key: MasterCombatAxis['key'];
  label: string;
  shortLabel: string;
  scoreA: number;
  gradeA: MasterCombatAxis['grade'];
  basisA: string;
  scoreB: number;
  gradeB: MasterCombatAxis['grade'];
  basisB: string;
  delta: number; // scoreA - scoreB
  leader: 'A' | 'B' | 'tie';
  synergyLabel: string;
  synergyNote: string;
}

export interface CompatDualRadar {
  radarA: MasterCombatRadar;
  radarB: MasterCombatRadar;
  axes: CompatAxisComparison[];
  combinedPowerIndex: number; // out of 1200
  synergyScore: number; // 0-100
  synergyGrade: 'SS' | 'S' | 'A+' | 'A' | 'B+';
  synergyTitle: string;
  dominanceVerdict: string;
  complementHighlight: string;
  summary: string;
}

export interface CompatNatalCompareRow {
  dimension: string;
  valueA: string;
  valueB: string;
  verdict: string;
  tone: 'good' | 'neutral' | 'tension';
}

export interface CompatElementCompareRow {
  element: ElementKey;
  label: string;
  pctA: number;
  pctB: number;
  combined: number;
  status: string;
  tone: 'good' | 'neutral' | 'tension';
}

export interface CompatPillarDeepItem {
  pillarLabel: string;
  domainLabel: string;
  ganZhiA: string;
  ganZhiB: string;
  tenGodA: string;
  tenGodB: string;
  tags: { label: string; tone: 'good' | 'tension' | 'neutral' }[];
  analysis: string;
}

export interface CompatZiweiCompareItem {
  palaceTitle: string;
  starsA: string;
  starsB: string;
  resonanceLabel: string;
  tone: 'good' | 'neutral' | 'tension';
  analysis: string;
}

export interface CompatYearSyncItem {
  year: number;
  ganZhi: string;
  scoreA: number;
  scoreB: number;
  careerA: number;
  careerB: number;
  wealthA: number;
  wealthB: number;
  loveA: number;
  loveB: number;
  luPalaceA: string;
  jiPalaceA: string;
  luPalaceB: string;
  jiPalaceB: string;
  syncType: 'peak' | 'complement' | 'steady' | 'caution';
  syncLabel: string;
  jointTheme: string;
  deepComparison: string;
  jointDos: string[];
  jointDonts: string[];
}

export interface CompatFullDossier {
  dossierCode: string;
  nameA: string;
  nameB: string;
  relationLabel: string;
  estimatedWords: number;
  dualRadar: CompatDualRadar;
  chapter1: {
    xiyongVerdictTitle: string;
    xiyongDeep: string;
    compareRows: CompatNatalCompareRow[];
    elementRows: CompatElementCompareRow[];
    spiritPairNote: string;
  };
  chapter2: {
    overview: string;
    pillars: CompatPillarDeepItem[];
  };
  chapter3: {
    overview: string;
    palacePairs: CompatZiweiCompareItem[];
  };
  chapter4: {
    rhythmOverview: string;
    styleA: string;
    styleB: string;
    triggers: string[];
    repairRules: string[];
  };
  chapter5: {
    macroSyncSummary: string;
    years: CompatYearSyncItem[];
  };
  chapter6: {
    bridgeElementLabel: string;
    bridgeReason: string;
    sharedColors: string;
    sharedDirection: string;
    sharedSpaces: string;
    ritualAdvice: string;
    followUpQuestions: string[];
    closingBlessing: string;
  };
}

const ELEMENT_NAMES: Record<Lang, Record<ElementKey, string>> = {
  'zh-TW': { wood: '木', fire: '火', earth: '土', metal: '金', water: '水' },
  'zh-CN': { wood: '木', fire: '火', earth: '土', metal: '金', water: '水' },
  'ja-JP': { wood: '木', fire: '火', earth: '土', metal: '金', water: '水' },
};

const RELATION_LABELS: Record<Lang, Record<RelationType, string>> = {
  'zh-TW': {
    romantic: '戀愛交往',
    friendship: '知己友誼',
    family: '家人親情',
    situationship: '曖昧推進',
    marriage: '婚姻長伴',
    business: '事業合夥',
  },
  'zh-CN': {
    romantic: '恋爱交往',
    friendship: '知己友谊',
    family: '家人亲情',
    situationship: '暧昧推进',
    marriage: '婚姻长伴',
    business: '事业合伙',
  },
  'ja-JP': {
    romantic: '恋愛相性',
    friendship: '友人・親友',
    family: '家族・親子',
    situationship: '曖昧・片想い',
    marriage: '結婚・長期伴侶',
    business: '仕事・協業',
  },
};

const GAN_HE = new Set(['甲己', '己甲', '乙庚', '庚乙', '丙辛', '辛丙', '丁壬', '壬丁', '戊癸', '癸戊']);
const GAN_CHONG = new Set(['甲庚', '庚甲', '乙辛', '辛乙', '丙壬', '壬丙', '丁癸', '癸丁']);
const ZHI_LIU_HE = new Set(['子丑', '丑子', '寅亥', '亥寅', '卯戌', '戌卯', '辰酉', '酉辰', '巳申', '申巳', '午未', '未午']);
const ZHI_SAN_HE = new Set([
  '申子', '子申', '子辰', '辰子', '申辰', '辰申',
  '寅午', '午寅', '午戌', '戌午', '寅戌', '戌寅',
  '亥卯', '卯亥', '卯未', '未卯', '亥未', '未亥',
  '巳酉', '酉巳', '酉丑', '丑酉', '巳丑', '丑巳',
]);
const ZHI_CHONG = new Set(['子午', '午子', '丑未', '未丑', '寅申', '申寅', '卯酉', '酉卯', '辰戌', '戌辰', '巳亥', '亥巳']);
const ZHI_HAI = new Set(['子未', '未子', '丑午', '午丑', '寅巳', '巳寅', '卯辰', '辰卯', '申亥', '亥申', '酉戌', '戌酉']);
const ZHI_XING = new Set(['子卯', '卯子', '寅巳', '巳寅', '巳申', '申巳', '丑戌', '戌丑', '戌未', '未戌', '辰辰', '午午', '酉酉', '亥亥']);

const GENERATES: Record<ElementKey, ElementKey> = {
  wood: 'fire',
  fire: 'earth',
  earth: 'metal',
  metal: 'water',
  water: 'wood',
};

const BRIDGE_KIT: Record<
  ElementKey,
  {
    colors: Record<Lang, string>;
    dir: Record<Lang, string>;
    spaces: Record<Lang, string>;
    ritual: Record<Lang, string>;
  }
> = {
  wood: {
    colors: { 'zh-TW': '青碧、松綠、暖米白', 'zh-CN': '青碧、松绿、暖米白', 'ja-JP': '若竹色・深緑・生成り' },
    dir: { 'zh-TW': '正東方、東南方（利成長與啟程）', 'zh-CN': '正东方、东南方（利成长与启程）', 'ja-JP': '東・南東（成長と新しい展開）' },
    spaces: { 'zh-TW': '植物咖啡館、林間步道、原木書屋、茶室對談', 'zh-CN': '植物咖啡馆、林间步道、原木书屋、茶室对谈', 'ja-JP': '緑豊かなカフェ・公園散策・木目調の書斎や茶室' },
    ritual: { 'zh-TW': '每月安排一次「共同學習或戶外散步日」，用舒展流動的新鮮感化解相處慣性。', 'zh-CN': '每月安排一次「共同学习或户外散步日」，用舒展流动的新鲜感化解相处惯性。', 'ja-JP': '月に一度「一緒に新しい場所を歩く・学ぶ日」を作ると、停滞が軽やかに解けます。' },
  },
  fire: {
    colors: { 'zh-TW': '硃砂紅、暖陶橘、琥珀金', 'zh-CN': '朱砂红、暖陶橘、琥珀金', 'ja-JP': '朱色・テラコッタ・琥珀ゴールド' },
    dir: { 'zh-TW': '正南方（利熱情表達與名聲破局）', 'zh-CN': '正南方（利热情表达与名声破局）', 'ja-JP': '南（表現力・情熱・注目運）' },
    spaces: { 'zh-TW': '陽光充足的餐廳、美術館展覽、爐火茶席、共享工作坊', 'zh-CN': '阳光充足的餐厅、美术馆展览、炉火茶席、共享工作坊', 'ja-JP': '日当たりの良い空間・美術館・暖かい照明のダイニング' },
    ritual: { 'zh-TW': '遇事別把話悶在心裡，養成「每週一次 15 分鐘直說感受與肯定對方」的儀式感。', 'zh-CN': '遇事别把话闷在心里，养成「每周一次 15 分钟直说感受与肯定对方」的仪式感。', 'ja-JP': '週に一度、感謝や本音を言葉にして伝え合う「温かい振り返り時間」が絆を強めます。' },
  },
  earth: {
    colors: { 'zh-TW': '燕麥米、赭石棕、溫潤暖黃', 'zh-CN': '燕麦米、赭石棕、温润暖黄', 'ja-JP': '生成り・黄土色・サンドベージュ' },
    dir: { 'zh-TW': '西南方、東北方、原居地核心圈', 'zh-CN': '西南方、东北方、原居地核心圈', 'ja-JP': '南西・北東・落ち着いた生活圏' },
    spaces: { 'zh-TW': '陶藝手作品空間、居家下廚、老街茶館、穩定的固定聚點', 'zh-CN': '陶艺手作空间、居家下厨、老街茶馆、稳定的固定聚点', 'ja-JP': '陶芸や手仕事の場・自宅での食事・お気に入りの定位置' },
    ritual: { 'zh-TW': '建立可預期的「共同日常錨點」（例如固定週日採買、季度覆盤帳務與計畫），安全感自然翻倍。', 'zh-CN': '建立可预期的「共同日常锚点」（例如固定周日采买、季度复盘账务与计划），安全感自然翻倍。', 'ja-JP': '定期的な食事や四半期ごとの計画すり合わせなど「安心のルーティン」が最大の開運鍵です。' },
  },
  metal: {
    colors: { 'zh-TW': '月白、淡銀灰、香檳金', 'zh-CN': '月白、淡银灰、香槟金', 'ja-JP': '白銀・アイボリー・シャンパンゴールド' },
    dir: { 'zh-TW': '正西方、西北方（利決斷與契約落實）', 'zh-CN': '正西方、西北方（利决断与契约落实）', 'ja-JP': '西・北西（決断力・実務・契約運）' },
    spaces: { 'zh-TW': '極簡設計空間、清靜音樂廳、整潔俐落的書房與會議室', 'zh-CN': '极简设计空间、清静音乐厅、整洁利落的书房与会议室', 'ja-JP': 'ミニマルで整った空間・静かな書斎・音楽や建築に触れる場' },
    ritual: { 'zh-TW': '遇到分歧時「先對事、後對人」，把原則、分工與時間表寫清楚，反而最省心也最長久。', 'zh-CN': '遇到分歧时「先对事、后对人」，把原则、分工与时间表写清楚，反而最省心也最长久。', 'ja-JP': '意見が割れたら感情論を避け、役割と期限を明文化するほど信頼が揺るぎなくなります。' },
  },
  water: {
    colors: { 'zh-TW': '玄墨、靛青、霧靄藍', 'zh-CN': '玄墨、靛青、雾霭蓝', 'ja-JP': '墨藍・紺青・ミストブルー' },
    dir: { 'zh-TW': '正北方（利深度對話與靈感共振）', 'zh-CN': '正北方（利深度对话与灵感共振）', 'ja-JP': '北（深い対話・直感・知性）' },
    spaces: { 'zh-TW': '臨水茶座、溫泉旅宿、深夜靜謐酒吧或海邊短途旅行', 'zh-CN': '临水茶座、温泉旅宿、深夜静谧清吧或海边短途旅行', 'ja-JP': '水辺のテラス・温泉旅・静かな夜の対話スペース' },
    ritual: { 'zh-TW': '保留適度的「各自獨處回血空間」，高壓時一起泡茶看水或短途換氣，情緒張力即刻化開。', 'zh-CN': '保留适度的「各自独处回血空间」，高压时一起泡茶看水或短途换气，情绪张力即刻化开。', 'ja-JP': '互いの「ひとりの充電時間」を尊重し、疲れた時は水辺や温泉でリフレッシュするのが吉です。' },
  },
};

function findPalace(chart: FullChartResult, regex: RegExp, fallbackIdx = 0): ZiweiPalaceData {
  return chart.ziwei.palaces.find((p) => regex.test(p.name)) || chart.ziwei.palaces[fallbackIdx] || chart.ziwei.palaces[0];
}

function formatPalaceStars(p: ZiweiPalaceData, lang: Lang): string {
  if (!p.majorStars.length) {
    return lang === 'ja-JP' ? '空宮（対宮借星）' : lang === 'zh-CN' ? '空宫借星' : '空宮借星';
  }
  return p.majorStars
    .map((s) => `${s.name}${s.brightness ? `(${s.brightness})` : ''}${s.mutagen ? `[化${s.mutagen}]` : ''}`)
    .join('、');
}

function getStarNames(p: ZiweiPalaceData): string[] {
  return p.majorStars.map((s) => s.name);
}

function hashPairCode(a: FullChartResult, b: FullChartResult): string {
  const seed = `${a.solarDateText}|${b.solarDateText}|${a.bazi.dayMaster}${b.bazi.dayMaster}`;
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `CP-${Math.abs(h).toString(36).toUpperCase().slice(0, 6)}`;
}

export function buildCompatDossier(
  result: CompatibilityResult,
  relationType: RelationType,
  lang: Lang
): CompatFullDossier {
  const isJP = lang === 'ja-JP';
  const isCN = lang === 'zh-CN';
  const elNames = ELEMENT_NAMES[lang];
  const relLabel = RELATION_LABELS[lang][relationType];

  const chartA = result.chartA;
  const chartB = result.chartB;
  const nameA = chartA.input.name?.trim() || (isJP ? '甲方(A)' : '甲方 (A)');
  const nameB = chartB.input.name?.trim() || (isJP ? '乙方(B)' : '乙方 (B)');

  const dossierA: MasterFullDossier = buildMasterDossier(chartA, lang);
  const dossierB: MasterFullDossier = buildMasterDossier(chartB, lang);
  const radarA = dossierA.combatRadar;
  const radarB = dossierB.combatRadar;

  // =========================================================================
  // 0. DUAL-OVERLAY 6-AXIS COMBAT POWER COMPARISON
  // =========================================================================
  const comparedAxes: CompatAxisComparison[] = radarA.axes.map((axA, i) => {
    const axB = radarB.axes[i];
    const delta = axA.score - axB.score;
    const absDelta = Math.abs(delta);
    const leader: 'A' | 'B' | 'tie' = absDelta <= 3 ? 'tie' : delta > 0 ? 'A' : 'B';
    const bothHigh = axA.score >= 80 && axB.score >= 80;
    const isComplement = absDelta >= 10 && Math.max(axA.score, axB.score) >= 80;

    let synergyLabel: string;
    let synergyNote: string;
    if (bothHigh) {
      synergyLabel = isJP ? '双強共鳴' : isCN ? '双强共振' : '雙強共振';
      synergyNote = isJP
        ? `お二人とも「${axA.shortLabel}」が80点以上の強み。同じ目線で加速できる反面、主導権の譲り合いが鍵です。`
        : isCN
          ? `双方在「${axA.shortLabel}」均达 80+ 高能区间，同频推进极快，记得在重大拍板时明确分工以免互相较劲。`
          : `雙方在「${axA.shortLabel}」均達 80+ 高能區間，同頻推進極快，記得在重大拍板時明確分工以免互相較勁。`;
    } else if (isComplement) {
      const leadName = leader === 'A' ? nameA : nameB;
      const followName = leader === 'A' ? nameB : nameA;
      synergyLabel = isJP ? '強み補完' : isCN ? '强弱互补' : '強弱互補';
      synergyNote = isJP
        ? `${leadName}が「${axA.shortLabel}」を牽引し、${followName}の盲点を自然にカバーできる理想的な分業軸です。`
        : isCN
          ? `由${leadName}主导「${axA.shortLabel}」板块最省力，刚好补齐${followName}的短板，是天然的杠杆分工点。`
          : `由${leadName}主導「${axA.shortLabel}」板塊最省力，剛好補齊${followName}的短板，是天然的槓桿分工點。`;
    } else if (leader === 'tie') {
      synergyLabel = isJP ? '歩幅一致' : isCN ? '步调一致' : '步調一致';
      synergyNote = isJP
        ? `スコア差が小さく（差${absDelta}点）、価値観やペース配分で違和感が起きにくい安定した領域です。`
        : isCN
          ? `两人仅差 ${absDelta} 分，在此维度节奏高度接近，日常沟通几乎不需要反复磨合。`
          : `兩人僅差 ${absDelta} 分，在此維度節奏高度接近，日常溝通幾乎不需要反覆磨合。`;
    } else {
      const leadName = leader === 'A' ? nameA : nameB;
      synergyLabel = isJP ? `${leadName}優位` : isCN ? `${leadName}占优` : `${leadName}佔優`;
      synergyNote = isJP
        ? `この軸は${leadName}が一歩リード（+${absDelta}点）。大事な判断ほど${leadName}の視点を優先すると噛み合います。`
        : isCN
          ? `此维由${leadName}小幅领先（+${absDelta} 分），遇关键抉择时多采纳${leadName}的直觉与方法更稳妥。`
          : `此維由${leadName}小幅領先（+${absDelta} 分），遇關鍵抉擇時多採納${leadName}的直覺與方法更穩妥。`;
    }

    return {
      key: axA.key,
      label: axA.label,
      shortLabel: axA.shortLabel,
      scoreA: axA.score,
      gradeA: axA.grade,
      basisA: axA.basis,
      scoreB: axB.score,
      gradeB: axB.grade,
      basisB: axB.basis,
      delta,
      leader,
      synergyLabel,
      synergyNote,
    };
  });

  const combinedPowerIndex = radarA.powerIndex + radarB.powerIndex;
  const maxAxisCoverage =
    comparedAxes.reduce((acc, a) => acc + Math.max(a.scoreA, a.scoreB), 0) / 6;
  const synergyScore = Math.min(99, Math.max(55, Math.round(result.score * 0.55 + maxAxisCoverage * 0.45)));
  const synergyGrade: CompatDualRadar['synergyGrade'] =
    synergyScore >= 88
      ? 'SS'
      : synergyScore >= 82
        ? 'S'
        : synergyScore >= 75
          ? 'A+'
          : synergyScore >= 68
            ? 'A'
            : 'B+';

  const synergyTitle =
    synergyGrade === 'SS'
      ? isJP
        ? '天作の双星・最強シナジー格'
        : isCN
          ? '天作双星 · 顶阶合运格'
          : '天作雙星 · 頂階合運格'
      : synergyGrade === 'S'
        ? isJP
          ? '強み噛み合い・飛躍パートナー格'
          : isCN
            ? '强强互补 · 乘风破局格'
            : '強強互補 · 乘風破局格'
        : synergyGrade === 'A+'
          ? isJP
            ? '安定調和・長期信頼格'
            : isCN
              ? '稳健同频 · 复利升温格'
              : '穩健同頻 · 複利升溫格'
          : synergyGrade === 'A'
            ? isJP
              ? '役割分担・磨合成長格'
              : isCN
                ? '错位磨合 · 越处越顺格'
                : '錯位磨合 · 越處越順格'
            : isJP
              ? '個性衝突・境界設計が鍵'
              : isCN
                ? '张力明显 · 需立边界格'
                : '張力明顯 · 需立邊界格';

  const powerDiff = radarA.powerIndex - radarB.powerIndex;
  const dominanceVerdict =
    Math.abs(powerDiff) <= 18
      ? isJP
        ? `勢均力敵（総戦力差 ${Math.abs(powerDiff)} 点）— 対等なパートナーシップ`
        : isCN
          ? `势均力敌（总战力仅差 ${Math.abs(powerDiff)} 分）· 彼此平等对话`
          : `勢均力敵（總戰力僅差 ${Math.abs(powerDiff)} 分）· 彼此平等對話`
      : powerDiff > 0
        ? isJP
          ? `${nameA}が主導（+${powerDiff}点）— ${nameA}が舵を取り${nameB}が柔軟に支える布陣`
          : isCN
            ? `${nameA}气场略强（+${powerDiff} 分）· 宜由${nameA}定大方向，${nameB}做细腻托底`
            : `${nameA}氣場略強（+${powerDiff} 分）· 宜由${nameA}定大方向，${nameB}做細膩托底`
        : isJP
          ? `${nameB}が主導（+${Math.abs(powerDiff)}点）— ${nameB}が推進し${nameA}が視野を広げる布陣`
          : isCN
            ? `${nameB}气场略强（+${Math.abs(powerDiff)} 分）· 宜由${nameB}定大方向，${nameA}做精细补位`
            : `${nameB}氣場略強（+${Math.abs(powerDiff)} 分）· 宜由${nameB}定大方向，${nameA}做精細補位`;

  const mostCompAxis = [...comparedAxes].sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))[0];
  const strongestSharedAxis = [...comparedAxes].sort(
    (a, b) => Math.min(b.scoreA, b.scoreB) - Math.min(a.scoreA, a.scoreB)
  )[0];

  const complementHighlight = isJP
    ? `最大補完軸：${mostCompAxis.label}（${nameA} ${mostCompAxis.scoreA} vs ${nameB} ${mostCompAxis.scoreB}）｜最強共鳴軸：${strongestSharedAxis.label}`
    : isCN
      ? `最大互补轴：${mostCompAxis.label}（${nameA} ${mostCompAxis.scoreA} vs ${nameB} ${mostCompAxis.scoreB}）｜最强共振轴：${strongestSharedAxis.label}`
      : `最大互補軸：${mostCompAxis.label}（${nameA} ${mostCompAxis.scoreA} vs ${nameB} ${mostCompAxis.scoreB}）｜最強共振軸：${strongestSharedAxis.label}`;

  const dualRadarSummary = isJP
    ? `六角形を重ね合わせると、お二人の「合算ポテンシャル（最大値カバー平均）」は ${maxAxisCoverage.toFixed(1)} 点に達します。${nameA}の王牌は「${radarA.peakAxis.label}（${radarA.peakAxis.score}）」、${nameB}の王牌は「${radarB.peakAxis.label}（${radarB.peakAxis.score}）」。${
        radarA.peakAxis.key !== radarB.peakAxis.key
          ? `得意領域が綺麗にズレているため、【${relLabel}】では互いの強みを持ち寄るほど「1＋1＞2」の相乗効果が生まれます。`
          : `同じ強みを持つ双星タイプのため、【${relLabel}】では価値観の共鳴が速い一方、役割分担を言語化しておくと衝突を防げます。`
      }`
    : isCN
      ? `将甲乙两人的六边形战力图重叠后，双人联合覆盖均值高达 ${maxAxisCoverage.toFixed(1)} 分。${nameA}的王牌在「${radarA.peakAxis.label}（${radarA.peakAxis.score} 分）」，${nameB}的王牌在「${radarB.peakAxis.label}（${radarB.peakAxis.score} 分）」——${
          radarA.peakAxis.key !== radarB.peakAxis.key
            ? `两人长板精准错位，在「${relLabel}」场景下极易形成「1 + 1 > 2」的互补阵型。`
            : `两人同属核心长板重叠的「双星共鸣型」，在「${relLabel}」中理解成本极低，只要提前划清主导权就能高效推进。`
        }`
      : `將甲乙兩人的六邊形戰力圖重疊後，雙人聯合覆蓋均值高達 ${maxAxisCoverage.toFixed(1)} 分。${nameA}的王牌在「${radarA.peakAxis.label}（${radarA.peakAxis.score} 分）」，${nameB}的王牌在「${radarB.peakAxis.label}（${radarB.peakAxis.score} 分）」——${
          radarA.peakAxis.key !== radarB.peakAxis.key
            ? `兩人長板精準錯位，在「${relLabel}」場景下極易形成「1 + 1 > 2」的互補陣型。`
            : `兩人同屬核心長板重疊的「雙星共鳴型」，在「${relLabel}」中理解成本極低，只要提前劃清主導權就能高效推進。`
        }`;

  const dualRadar: CompatDualRadar = {
    radarA,
    radarB,
    axes: comparedAxes,
    combinedPowerIndex,
    synergyScore,
    synergyGrade,
    synergyTitle,
    dominanceVerdict,
    complementHighlight,
    summary: dualRadarSummary,
  };

  // =========================================================================
  // CHAPTER 1: SIDE-BY-SIDE NATAL & XIYONG ELEMENT COMPARISON
  // =========================================================================
  const favA = chartA.bazi.strength.favorableElements;
  const favB = chartB.bazi.strength.favorableElements;
  const domA = chartA.bazi.dominantElement;
  const domB = chartB.bazi.dominantElement;
  const bFeedsA = favA.includes(domB) || favA.includes(chartB.bazi.dayMasterElement);
  const aFeedsB = favB.includes(domA) || favB.includes(chartA.bazi.dayMasterElement);

  const favTextA = favA.map((e) => elNames[e]).join('、');
  const favTextB = favB.map((e) => elNames[e]).join('、');

  const xiyongVerdictTitle =
    bFeedsA && aFeedsB
      ? isJP
        ? '【最高評価】双方の喜用神が噛み合う「相互滋養」構造'
        : isCN
          ? '【上等合局】双向喜用互补 · 彼此天然旺运'
          : '【上等合局】雙向喜用互補 · 彼此天然旺運'
      : bFeedsA || aFeedsB
        ? isJP
          ? '【良縁補完】片方の気場がもう一方を力強く支える構造'
          : isCN
            ? '【单向滋养】一方气场精准托底另一方喜用神'
            : '【單向滋養】一方氣場精準托底另一方喜用神'
        : isJP
          ? '【同頻共振】同じ五行テーマを共有し、第三の五行で整える構造'
          : isCN
            ? '【同频共鸣】五行底色接近 · 宜引入通关喜用调节'
            : '【同頻共鳴】五行底色接近 · 宜引入通關喜用調節';

  const xiyongDeep =
    bFeedsA && aFeedsB
      ? isJP
        ? `${nameA}の喜用神は「${favTextA}」で、${nameB}の優勢五行「${elNames[domB]}」・日干「${elNames[chartB.bazi.dayMasterElement]}」と響き合います。同時に${nameB}の喜用神「${favTextB}」も${nameA}の気場から補給されるため、一緒に過ごすだけで運気の土台が底上げされる極めて希少な相互補完です。`
        : isCN
          ? `${nameA}原局喜用「${favTextA}」，恰好被${nameB}最旺的「${elNames[domB]}」气与日主「${elNames[chartB.bazi.dayMasterElement]}」精准补足；而${nameB}喜用的「${favTextB}」，又同样能从${nameA}原局的「${elNames[domA]}」气场中获得源源不断的滋养。这在子平合婚／合伙体系中属于极难得的「双向旺运盘」，相处越久越能感受到彼此带旺状态与机会。`
          : `${nameA}原局喜用「${favTextA}」，恰好被${nameB}最旺的「${elNames[domB]}」氣與日主「${elNames[chartB.bazi.dayMasterElement]}」精準補足；而${nameB}喜用的「${favTextB}」，又同樣能從${nameA}原局的「${elNames[domA]}」氣場中獲得源源不斷的滋養。這在子平合婚／合夥體系中屬於極難得的「雙向旺運盤」，相處越久越能感受到彼此帶旺狀態與機會。`
      : bFeedsA
        ? isJP
          ? `${nameB}の優勢五行「${elNames[domB]}」は${nameA}の喜用神「${favTextA}」に直結しており、${nameA}にとって${nameB}は心身の安心と運気の追い風を運んでくれる存在です。その分、${nameA}は${nameB}の喜用神「${favTextB}」を意識して環境や言葉で返すことで、与える・受け取るのバランスが盤石になります。`
          : isCN
            ? `${nameB}原局最旺的「${elNames[domB]}」气刚好切中${nameA}的喜用神「${favTextA}」，因此${nameA}靠近${nameB}时往往会觉得踏实、顺手、思绪更清晰。为了防止关系长期偏向单边付出，建议${nameA}在互动中有意识地多为${nameB}补充其喜用「${favTextB}」元素（见卷六共同开运方案），让能量形成闭环。`
            : `${nameB}原局最旺的「${elNames[domB]}」氣剛好切中${nameA}的喜用神「${favTextA}」，因此${nameA}靠近${nameB}時往往會覺得踏實、順手、思緒更清晰。為了防止關係長期偏向單邊付出，建議${nameA}在互動中有意識地多為${nameB}補充其喜用「${favTextB}」元素（見卷六共同開運方案），讓能量形成閉環。`
        : aFeedsB
          ? isJP
            ? `${nameA}の優勢五行「${elNames[domA]}」は${nameB}の喜用神「${favTextB}」を的確に補い、${nameB}の迷いを晴らす頼もしい追い風になります。一方${nameB}も${nameA}の喜用神「${favTextA}」を意識した気配りを添えることで、長期的に疲れにくい黄金バランスが完成します。`
            : isCN
              ? `${nameA}原局最旺的「${elNames[domA]}」气恰好命中${nameB}的喜用神「${favTextB}」，${nameA}的存在往往能帮${nameB}稳住局面或打开新思路。同时提醒${nameB}不要把这份托底视为理所当然，日常多从「${favTextA}」的角度给予${nameA}情绪或实务回馈，感情与合作才会越走越稳。`
              : `${nameA}原局最旺的「${elNames[domA]}」氣恰好命中${nameB}的喜用神「${favTextB}」，${nameA}的存在往往能幫${nameB}穩住局面或打開新思路。同時提醒${nameB}不要把這份托底視為理所當然，日常多從「${favTextA}」的角度給予${nameA}情緒或實務回饋，感情與合作才會越走越穩。`
          : isJP
            ? `${nameA}（喜用：${favTextA}）と${nameB}（喜用：${favTextB}）は先天の五行偏りが似通いやすく、感覚が共鳴する一方で同じ場面で同時に疲れやすい傾向があります。巻六で提示する「共通の調整五行」を空間や習慣に取り入れることで、一気に風通しが良くなります。`
            : isCN
              ? `${nameA}（喜用 ${favTextA}）与${nameB}（喜用 ${favTextB}）的五行结构并非天然错位，而是更偏向「同频共振型」——你们容易在审美、判断或情绪反应上瞬间懂彼此，但在遇到共同短板时也容易同时焦虑。建议善用卷六给出的「通关调和五行」，用外部环境与节奏为两人补气。`
              : `${nameA}（喜用 ${favTextA}）與${nameB}（喜用 ${favTextB}）的五行結構並非天然錯位，而是更偏向「同頻共振型」——你們容易在審美、判斷或情緒反應上瞬間懂彼此，但在遇到共同短板時也容易同時焦慮。建議善用卷六給出的「通關調和五行」，用外部環境與節奏為兩人補氣。`;

  const mingA = findPalace(chartA, /^(命[宫宮])/, chartA.ziwei.lifePalaceIndex);
  const mingB = findPalace(chartB, /^(命[宫宮])/, chartB.ziwei.lifePalaceIndex);
  const bodyA = chartA.ziwei.palaces.find((p) => p.isBodyPalace) || mingA;
  const bodyB = chartB.ziwei.palaces.find((p) => p.isBodyPalace) || mingB;
  const spouseA = findPalace(chartA, /夫妻/);
  const spouseB = findPalace(chartB, /夫妻/);
  const careerA = findPalace(chartA, /官[禄祿]/);
  const careerB = findPalace(chartB, /官[禄祿]/);
  const wealthA = findPalace(chartA, /[财財]帛/);
  const wealthB = findPalace(chartB, /[财財]帛/);
  const fortuneA = findPalace(chartA, /福[德徳]/);
  const fortuneB = findPalace(chartB, /福[德徳]/);

  const dmPair = `${chartA.bazi.dayMaster}${chartB.bazi.dayMaster}`;
  const dmTone: 'good' | 'neutral' | 'tension' =
    GAN_HE.has(dmPair) ||
    GENERATES[chartA.bazi.dayMasterElement] === chartB.bazi.dayMasterElement ||
    GENERATES[chartB.bazi.dayMasterElement] === chartA.bazi.dayMasterElement
      ? 'good'
      : GAN_CHONG.has(dmPair)
        ? 'tension'
        : 'neutral';

  const compareRows: CompatNatalCompareRow[] = [
    {
      dimension: isJP ? '日干・五行' : isCN ? '日主与五行' : '日主與五行',
      valueA: `${chartA.bazi.dayMaster}（${elNames[chartA.bazi.dayMasterElement]}）`,
      valueB: `${chartB.bazi.dayMaster}（${elNames[chartB.bazi.dayMasterElement]}）`,
      verdict: GAN_HE.has(dmPair)
        ? isJP ? '天干干合・強い引力' : '天干五合 · 天然吸力'
        : dmTone === 'good'
          ? isJP ? '五行相生・気流滑らか' : '五行相生 · 氣場流通'
          : dmTone === 'tension'
            ? isJP ? '天干相冲・刺激と対話' : isCN ? '天干相冲 · 直率碰撞' : '天干相沖 · 直率碰撞'
            : isJP ? '同気／平穏調和' : '平和並進 · 節奏自持',
      tone: dmTone,
    },
    {
      dimension: isJP ? '身強弱バランス' : isCN ? '身强弱格局' : '身強弱格局',
      valueA: `${chartA.bazi.strength.levelLabel} (${chartA.bazi.strength.samePartyPct}%)`,
      valueB: `${chartB.bazi.strength.levelLabel} (${chartB.bazi.strength.samePartyPct}%)`,
      verdict:
        Math.abs(chartA.bazi.strength.samePartyPct - chartB.bazi.strength.samePartyPct) >= 15
          ? isJP ? '剛柔補完・支え合い' : isCN ? '刚柔互补 · 一攻一守' : '剛柔互補 · 一攻一守'
          : isJP ? 'エネルギー出力が近い' : isCN ? '能量量级相近 · 步调同步' : '能量量級相近 · 步調同步',
      tone: 'good',
    },
    {
      dimension: isJP ? '喜用神（開運五行）' : isCN ? '喜用神药方' : '喜用神藥方',
      valueA: favTextA,
      valueB: favTextB,
      verdict: bFeedsA && aFeedsB
        ? isJP ? '双方向で補完' : isCN ? '双向精准滋养' : '雙向精準滋養'
        : bFeedsA || aFeedsB
          ? isJP ? '片側補完あり' : isCN ? '单向旺运托底' : '單向旺運托底'
          : isJP ? '共通の調整軸で開運' : isCN ? '宜用通关五行同调' : '宜用通關五行同調',
      tone: bFeedsA || aFeedsB ? 'good' : 'neutral',
    },
    {
      dimension: isJP ? '紫微・命宮主星' : isCN ? '紫微命宫主星' : '紫微命宮主星',
      valueA: formatPalaceStars(mingA, lang),
      valueB: formatPalaceStars(mingB, lang),
      verdict:
        getStarNames(mingA).some((s) => getStarNames(mingB).includes(s))
          ? isJP ? '同主星共鳴・思考が似る' : isCN ? '同星共鸣 · 骨子相似' : '同星共鳴 · 骨子相似'
          : isJP ? '異星補完・視野が広がる' : isCN ? '星性互补 · 视野倍增' : '星性互補 · 視野倍增',
      tone: 'good',
    },
    {
      dimension: isJP ? '後天重心（身宮）' : isCN ? '后天重心（身宫）' : '後天重心（身宮）',
      valueA: bodyA.name,
      valueB: bodyB.name,
      verdict:
        bodyA.name === bodyB.name
          ? isJP ? '人生後半の目標が一致' : isCN ? '中晚年人生重心一致' : '中晚年人生重心一致'
          : isJP ? '異なる視点で生活を支える' : isCN ? '内外重心分工互补' : '內外重心分工互補',
      tone: bodyA.name === bodyB.name ? 'good' : 'neutral',
    },
    {
      dimension: isJP ? '六維戦闘力評級' : isCN ? '六维战力总评' : '六維戰力總評',
      valueA: `${radarA.rankLetter} · ${radarA.powerIndex}/600`,
      valueB: `${radarB.rankLetter} · ${radarB.powerIndex}/600`,
      verdict:
        Math.abs(powerDiff) <= 18
          ? isJP ? '勢均力敵の好敵手' : isCN ? '势均力敌 · 强强联手' : '勢均力敵 · 強強聯手'
          : isJP ? '強み分業で最大化' : isCN ? '错位领航 · 杠杆放大' : '錯位領航 · 槓桿放大',
      tone: 'good',
    },
  ];

  const allElements: ElementKey[] = ['wood', 'fire', 'earth', 'metal', 'water'];
  const elementRows: CompatElementCompareRow[] = allElements.map((el) => {
    const pctA = chartA.bazi.elementPercents[el] ?? 0;
    const pctB = chartB.bazi.elementPercents[el] ?? 0;
    const combined = result.elementComplement[el] ?? Math.round((pctA + pctB) / 2);
    const isComplement = (pctA === 0 && pctB >= 20) || (pctB === 0 && pctA >= 20);
    const bothZero = pctA === 0 && pctB === 0;
    const bothHeavy = pctA >= 35 && pctB >= 35;

    const status = isComplement
      ? isJP ? '完璧補完' : isCN ? '精准互补' : '精準互補'
      : bothZero
        ? isJP ? '双方不足・要補強' : isCN ? '共同缺口 · 需共补' : '共同缺口 · 需共補'
        : bothHeavy
          ? isJP ? '双方過多・要疏通' : isCN ? '双旺叠加 · 宜疏导' : '雙旺疊加 · 宜疏導'
          : isJP ? '均衡調和' : isCN ? '分布均衡' : '分布均衡';

    return {
      element: el,
      label: elNames[el],
      pctA,
      pctB,
      combined,
      status,
      tone: isComplement ? 'good' : bothZero || bothHeavy ? 'tension' : 'neutral',
    };
  });

  const spiritPairNote = isJP
    ? `${nameA}（${chartA.ziwei.fiveElementsClass}・${chartA.bazi.pillars[2].naYin}）と${nameB}（${chartB.ziwei.fiveElementsClass}・${chartB.bazi.pillars[2].naYin}）の出会いは、異なる器のリズムが交差する合局です。`
    : isCN
      ? `${nameA}（${chartA.ziwei.fiveElementsClass} · 日柱纳音${chartA.bazi.pillars[2].naYin}）与${nameB}（${chartB.ziwei.fiveElementsClass} · 日柱纳音${chartB.bazi.pillars[2].naYin}）相遇，一静一动之间自然拉出鲜明的关系层次。`
      : `${nameA}（${chartA.ziwei.fiveElementsClass} · 日柱納音${chartA.bazi.pillars[2].naYin}）與${nameB}（${chartB.ziwei.fiveElementsClass} · 日柱納音${chartB.bazi.pillars[2].naYin}）相遇，一靜一動之間自然拉出鮮明的關係層次。`;

  // =========================================================================
  // CHAPTER 2: 4-PILLAR STEM & BRANCH INTERACTION DEEP COMPARISON
  // =========================================================================
  const pillarMeta = isJP
    ? [
        { p: '年柱対照', d: '育ち・価値観の原点・家族観' },
        { p: '月柱対照', d: '仕事のリズム・社会性・協業力' },
        { p: '日柱対照（核心）', d: '本音・愛情表現・最も深い親密圏' },
        { p: '時柱対照', d: '将来の暮らし・長期ビジョン・晩年運' },
      ]
    : isCN
      ? [
          { p: '年柱对照', d: '原生家庭 · 时代背景 · 第一印象' },
          { p: '月柱对照', d: '职场节奏 · 社交圈层 · 现实协助力' },
          { p: '日柱对照（核心）', d: '灵魂契合 · 夫妻宫互动 · 亲密安全感' },
          { p: '时柱对照', d: '未来愿景 · 居家细节 · 中晚年同行度' },
        ]
      : [
          { p: '年柱對照', d: '原生家庭 · 時代背景 · 第一印象' },
          { p: '月柱對照', d: '職場節奏 · 社交圈層 · 現實協助力' },
          { p: '日柱對照（核心）', d: '靈魂契合 · 夫妻宮互動 · 親密安全感' },
          { p: '時柱對照', d: '未來願景 · 居家細節 · 中晚年同行度' },
        ];

  const pillarsDeep: CompatPillarDeepItem[] = chartA.bazi.pillars.map((pA, idx) => {
    const pB = chartB.bazi.pillars[idx];
    const gPair = `${pA.gan}${pB.gan}`;
    const zPair = `${pA.zhi}${pB.zhi}`;
    const tags: { label: string; tone: 'good' | 'tension' | 'neutral' }[] = [];

    if (GAN_HE.has(gPair)) {
      tags.push({ label: isJP ? '天干干合' : '天干五合', tone: 'good' });
    } else if (GAN_CHONG.has(gPair)) {
      tags.push({ label: isJP ? '天干相冲' : isCN ? '天干相冲' : '天干相沖', tone: 'tension' });
    } else if (GENERATES[pA.ganElement] === pB.ganElement || GENERATES[pB.ganElement] === pA.ganElement) {
      tags.push({ label: isJP ? '天干相生' : '天干相生', tone: 'good' });
    }

    if (ZHI_LIU_HE.has(zPair)) {
      tags.push({ label: isJP ? '地支六合' : '地支六合', tone: 'good' });
    } else if (ZHI_SAN_HE.has(zPair)) {
      tags.push({ label: isJP ? '地支三合' : '地支三合', tone: 'good' });
    } else if (ZHI_CHONG.has(zPair)) {
      tags.push({ label: isJP ? '地支六冲' : isCN ? '地支六冲' : '地支六沖', tone: 'tension' });
    } else if (ZHI_HAI.has(zPair)) {
      tags.push({ label: isJP ? '地支六害' : '地支相害', tone: 'tension' });
    } else if (ZHI_XING.has(zPair)) {
      tags.push({ label: isJP ? '地支相刑' : '地支相刑', tone: 'tension' });
    }

    if (tags.length === 0) {
      tags.push({ label: isJP ? '平穏並走' : isCN ? '平和并行' : '平和並行', tone: 'neutral' });
    }

    const hasGood = tags.some((tg) => tg.tone === 'good');
    const hasTension = tags.some((tg) => tg.tone === 'tension');

    const analysis =
      hasGood && !hasTension
        ? isJP
          ? `${nameA}「${pA.gan}${pA.zhi}」× ${nameB}「${pB.gan}${pB.zhi}」は【${pillarMeta[idx].d}】において強い吉縁が働く配置。言葉にしなくても意図が伝わりやすく、関係を支える確かな土台になります。`
          : isCN
            ? `${nameA}「${pA.gan}${pA.zhi}」遇${nameB}「${pB.gan}${pB.zhi}」，在「${pillarMeta[idx].d}」层面形成极佳吉合。双方在这块几乎无需刻意迁就就能自然同频，是维系长期信任的核心支柱。`
            : `${nameA}「${pA.gan}${pA.zhi}」遇${nameB}「${pB.gan}${pB.zhi}」，在「${pillarMeta[idx].d}」層面形成極佳吉合。雙方在這塊幾乎無需刻意遷就就能自然同頻，是維繫長期信任的核心支柱。`
        : hasTension && !hasGood
          ? isJP
            ? `${nameA}「${pA.gan}${pA.zhi}」× ${nameB}「${pB.gan}${pB.zhi}」は【${pillarMeta[idx].d}】で刺激や意見の食い違いが出やすい箇所。衝突を悪とせず「違う視点がある」と前提を共有し、ルールを先に決めると逆に成長の推進力へ変わります。`
            : isCN
              ? `${nameA}「${pA.gan}${pA.zhi}」对${nameB}「${pB.gan}${pB.zhi}」在「${pillarMeta[idx].d}」呈现冲克张力，说明两人在这一领域的习惯或底线差异鲜明。切忌硬碰硬，把期望提前摊开说透、各自保留三分弹性，反而能激发破局动力。`
              : `${nameA}「${pA.gan}${pA.zhi}」對${nameB}「${pB.gan}${pB.zhi}」在「${pillarMeta[idx].d}」呈現沖剋張力，說明兩人在這一領域的習慣或底線差異鮮明。切忌硬碰硬，把期望提前攤開說透、各自保留三分彈性，反而能激發破局動力。`
          : hasGood && hasTension
            ? isJP
              ? `惹かれ合う引力と摩擦が同居するドラマチックな柱です。【${pillarMeta[idx].d}】では熱量が高い分、疲れた時ほど感情的な言い方を避け、一晩置いてから話すと吉。`
              : isCN
                ? `此柱呈现「合中带冲」的张力美学：在「${pillarMeta[idx].d}」既强烈互相吸引、又容易因太在意而较真。记住情绪上头时先暂停 20 分钟，冷却后沟通往往能化冲为喜。`
                : `此柱呈現「合中帶沖」的張力美學：在「${pillarMeta[idx].d}」既強烈互相吸引、又容易因太在意而較真。記住情緒上頭時先暫停 20 分鐘，冷卻後溝通往往能化沖為喜。`
            : isJP
              ? `${nameA}「${pA.gan}${pA.zhi}」と${nameB}「${pB.gan}${pB.zhi}」は過度な干渉や衝突が少ない穏やかな関係。【${pillarMeta[idx].d}】では互いのペースを尊重しやすく、長期戦ほど心地よさが増します。`
              : isCN
                ? `${nameA}「${pA.gan}${pA.zhi}」与${nameB}「${pB.gan}${pB.zhi}」气场清简平和，在「${pillarMeta[idx].d}」少有剧烈内耗，属于细水长流、靠日常默契慢慢加分的稳健配置。`
                : `${nameA}「${pA.gan}${pA.zhi}」與${nameB}「${pB.gan}${pB.zhi}」氣場清簡平和，在「${pillarMeta[idx].d}」少有劇烈內耗，屬於細水長流、靠日常默契慢慢加分的穩健配置。`;

    return {
      pillarLabel: pillarMeta[idx].p,
      domainLabel: pillarMeta[idx].d,
      ganZhiA: `${pA.gan}${pA.zhi}`,
      ganZhiB: `${pB.gan}${pB.zhi}`,
      tenGodA: pA.tenGod,
      tenGodB: pB.tenGod,
      tags,
      analysis,
    };
  });

  // =========================================================================
  // CHAPTER 3: ZIWEI PALACE-TO-PALACE CROSS COMPARISON
  // =========================================================================
  const checkCrossStar = (p1: ZiweiPalaceData, p2: ZiweiPalaceData) => {
    const s1 = getStarNames(p1);
    const s2 = getStarNames(p2);
    return s1.filter((s) => s2.includes(s));
  };

  const crossMingSpouseAB = checkCrossStar(mingA, spouseB);
  const crossMingSpouseBA = checkCrossStar(mingB, spouseA);
  const hasFateEcho = crossMingSpouseAB.length > 0 || crossMingSpouseBA.length > 0;

  const palacePairs: CompatZiweiCompareItem[] = [
    {
      palaceTitle: isJP ? '命宮 × 命宮（本質と価値観の対照）' : isCN ? '命宫 × 命宫（性格底色与气场对撞）' : '命宮 × 命宮（性格底色與氣場對撞）',
      starsA: formatPalaceStars(mingA, lang),
      starsB: formatPalaceStars(mingB, lang),
      resonanceLabel:
        checkCrossStar(mingA, mingB).length > 0
          ? isJP ? '同主星共鳴' : isCN ? '主星同频' : '主星同頻'
          : isJP ? '異星補完' : isCN ? '星性互补' : '星性互補',
      tone: 'good',
      analysis: isJP
        ? `${nameA}の命宮「${formatPalaceStars(mingA, lang)}」と${nameB}の命宮「${formatPalaceStars(mingB, lang)}」の対比。二人の「物事の決め方」の差を理解すると、相手の反応に振り回されなくなります。`
        : isCN
          ? `${nameA}命宫坐「${formatPalaceStars(mingA, lang)}」，${nameB}命宫坐「${formatPalaceStars(mingB, lang)}」。前者重在自身星曜的处事逻辑，后者则自带截然不同的观察切角——看懂彼此的命宫底色，就能瞬间明白为什么对方总在某个节点特别坚持。`
          : `${nameA}命宮坐「${formatPalaceStars(mingA, lang)}」，${nameB}命宮坐「${formatPalaceStars(mingB, lang)}」。前者重在自身星曜的處事邏輯，後者則自帶截然不同的觀察切角——看懂彼此的命宮底色，就能瞬間明白為什麼對方總在某個節點特別堅持。`,
    },
    {
      palaceTitle:
        relationType === 'business'
          ? isJP ? '官禄宮 × 官禄宮（仕事スタイルと権限分担）' : isCN ? '官禄宫 × 官禄宫（事业打法与分工对照）' : '官祿宮 × 官祿宮（事業打法與分工對照）'
          : isJP ? '夫妻宮 × 相手命宮（理想像の合致度）' : isCN ? '夫妻宫 × 对方命宫（正缘投射对照）' : '夫妻宮 × 對方命宮（正緣投射對照）',
      starsA: relationType === 'business' ? formatPalaceStars(careerA, lang) : `${formatPalaceStars(spouseA, lang)}`,
      starsB: relationType === 'business' ? formatPalaceStars(careerB, lang) : `${formatPalaceStars(spouseB, lang)}`,
      resonanceLabel: hasFateEcho
        ? isJP ? '強縁ヒット（理想像合致）' : isCN ? '正缘星曜互映' : '正緣星曜互映'
        : isJP ? '漸進成長型' : isCN ? '渐进磨合型' : '漸進磨合型',
      tone: hasFateEcho ? 'good' : 'neutral',
      analysis:
        relationType === 'business'
          ? isJP
            ? `${nameA}の官禄宮「${formatPalaceStars(careerA, lang)}」と${nameB}の官禄宮「${formatPalaceStars(careerB, lang)}」。意思決定と実務推進を明確に分けるほどプロジェクトの勝率が上がります。`
            : isCN
              ? `${nameA}官禄宫见「${formatPalaceStars(careerA, lang)}」，${nameB}官禄宫见「${formatPalaceStars(careerB, lang)}」。合伙共事最忌两人抢做同一块业务，一人抓对外开拓或架构、一人守交付与风控，才能把双盘官禄能量兑现为实绩。`
              : `${nameA}官祿宮見「${formatPalaceStars(careerA, lang)}」，${nameB}官祿宮見「${formatPalaceStars(careerB, lang)}」。合夥共事最忌兩人搶做同一塊業務，一人抓對外開拓或架構、一人守交付與風控，才能把雙盤官祿能量兌現為實績。`
          : isJP
            ? `${nameA}の夫妻宮「${formatPalaceStars(spouseA, lang)}」、${nameB}の夫妻宮「${formatPalaceStars(spouseB, lang)}」。${
                hasFateEcho
                  ? '相手の命宮主星がそのまま夫妻宮の理想像と重なっており、初見から「ずっと探していた安心感」を覚えやすい強縁です。'
                  : 'お互いの理想像を少しずつ日常で育て合う関係。期待を察してもらうのではなく、優しく言葉で共有するほど愛情が定着します。'
              }`
            : isCN
              ? `${nameA}夫妻宫见「${formatPalaceStars(spouseA, lang)}」，${nameB}夫妻宫见「${formatPalaceStars(spouseB, lang)}」。${
                  hasFateEcho
                    ? '双方出现了经典的「命宫主星落入对方夫妻宫」互映象意，代表对方身上天生带着你潜意识最欣赏的气质，极易产生宿命般的吸引力。'
                    : '双方并非一眼定终身的投射型，而是越深入相处越见真心的慢热耕耘型；相处时别用脑补代替沟通，把需求温柔说出口反而最加分。'
                }`
              : `${nameA}夫妻宮見「${formatPalaceStars(spouseA, lang)}」，${nameB}夫妻宮見「${formatPalaceStars(spouseB, lang)}」。${
                  hasFateEcho
                    ? '雙方出現了經典的「命宮主星落入對方夫妻宮」互映象意，代表對方身上天生帶著您潛意識最欣賞的氣質，極易產生宿命般的吸引力。'
                    : '雙方並非一眼定終身的投射型，而是越深入相處越見真心的慢熱耕耘型；相處時別用腦補代替溝通，把需求溫柔說出口反而最加分。'
                }`,
    },
    {
      palaceTitle: isJP ? '財帛宮 × 財帛宮（金銭感覚と資源の扱い）' : isCN ? '财帛宫 × 财帛宫（金钱观与花钱节奏对照）' : '財帛宮 × 財帛宮（金錢觀與花錢節奏對照）',
      starsA: formatPalaceStars(wealthA, lang),
      starsB: formatPalaceStars(wealthB, lang),
      resonanceLabel:
        Math.abs(radarA.axes[2].score - radarB.axes[2].score) >= 8
          ? isJP ? '攻守分担が吉' : isCN ? '开源守财互补' : '開源守財互補'
          : isJP ? '金銭リズム安定' : isCN ? '理财步调接近' : '理財步調接近',
      tone: 'good',
      analysis: isJP
        ? `${nameA}の財帛宮「${formatPalaceStars(wealthA, lang)}」対${nameB}の財帛宮「${formatPalaceStars(wealthB, lang)}」。大きな出費や共同投資の前には、財運スコアの高い側（${radarA.axes[2].score >= radarB.axes[2].score ? nameA : nameB}）が最終チェックを担うと守りが盤石になります。`
        : isCN
          ? `${nameA}财帛宫为「${formatPalaceStars(wealthA, lang)}」，${nameB}财帛宫为「${formatPalaceStars(wealthB, lang)}」。涉及共同消费、储蓄或合伙分润时，建议由聚财轴占优的「${radarA.axes[2].score >= radarB.axes[2].score ? nameA : nameB}」负责把关现金流与风险底线，避免因为花钱习惯不同埋下心结。`
          : `${nameA}財帛宮為「${formatPalaceStars(wealthA, lang)}」，${nameB}財帛宮為「${formatPalaceStars(wealthB, lang)}」。涉及共同消費、儲蓄或合夥分潤時，建議由聚財軸佔優的「${radarA.axes[2].score >= radarB.axes[2].score ? nameA : nameB}」負責把關現金流與風險底線，避免因為花錢習慣不同埋下心結。`,
    },
    {
      palaceTitle: isJP ? '福徳宮 × 福徳宮（精神的充足とストレス耐性）' : isCN ? '福德宫 × 福德宫（精神同频与情绪回血对照）' : '福德宮 × 福德宮（精神同頻與情緒回血對照）',
      starsA: formatPalaceStars(fortuneA, lang),
      starsB: formatPalaceStars(fortuneB, lang),
      resonanceLabel:
        Math.abs(radarA.axes[5].score - radarB.axes[5].score) <= 6
          ? isJP ? '心のリズム同調' : isCN ? '精神频率同步' : '精神頻率同步'
          : isJP ? 'メンタル相互保護' : isCN ? '情绪错位托底' : '情緒錯位托底',
      tone: 'good',
      analysis: isJP
        ? `${nameA}の福徳宮「${formatPalaceStars(fortuneA, lang)}」と${nameB}の福徳宮「${formatPalaceStars(fortuneB, lang)}」。関係の長続きを左右するのは実は福徳宮です。疲れた時の回復法が違うことを認め合えば、一緒にいて最も安らげる居場所になります。`
        : isCN
          ? `${nameA}福德宫坐「${formatPalaceStars(fortuneA, lang)}」，${nameB}福德宫坐「${formatPalaceStars(fortuneB, lang)}」。古法合盘最看重「福德宫是否相容」，因为这决定两人私下相处舒不舒服、聊不聊得来——只要尊重彼此独处或倾诉的解压习惯，精神默契会随时间愈发深厚。`
          : `${nameA}福德宮坐「${formatPalaceStars(fortuneA, lang)}」，${nameB}福德宮坐「${formatPalaceStars(fortuneB, lang)}」。古法合盤最看重「福德宮是否相容」，因為這決定兩人私下相處舒不舒服、聊不聊得來——只要尊重彼此獨處或傾訴的解壓習慣，精神默契會隨時間愈發深厚。`,
    },
  ];

  // =========================================================================
  // CHAPTER 4: COMMUNICATION, TRIGGERS & REPAIR PLAYBOOK
  // =========================================================================
  const styleA = isJP
    ? `${nameA}（日干${chartA.bazi.dayMaster}・${chartA.bazi.strength.levelLabel}）：得意軸は「${radarA.peakAxis.label}」。圧力を感じると内面で考え込みやすいため、結論を急がせず安心できる選択肢を2つ提示されると心が開きます。`
    : isCN
      ? `${nameA}（日主${chartA.bazi.dayMaster} · ${chartA.bazi.strength.levelLabel}）：核心优势在「${radarA.peakAxis.label}」，弱项在「${radarA.growthAxis.label}」。沟通中最看重被理解与尊重节奏，切忌在情绪紧绷时被强行催逼表态。`
      : `${nameA}（日主${chartA.bazi.dayMaster} · ${chartA.bazi.strength.levelLabel}）：核心優勢在「${radarA.peakAxis.label}」，弱項在「${radarA.growthAxis.label}」。溝通中最看重被理解與尊重節奏，切忌在情緒緊繃時被強行催逼表態。`;

  const styleB = isJP
    ? `${nameB}（日干${chartB.bazi.dayMaster}・${chartB.bazi.strength.levelLabel}）：得意軸は「${radarB.peakAxis.label}」。誠実なフィードバックと具体的な行動を重んじるため、曖昧な保留より小さな約束を確実に守ることで信頼が急上昇します。`
    : isCN
      ? `${nameB}（日主${chartB.bazi.dayMaster} · ${chartB.bazi.strength.levelLabel}）：核心优势在「${radarB.peakAxis.label}」，弱项在「${radarB.growthAxis.label}」。互动中极度看重真诚回应与落地兑现，相比空泛安慰，更吃「具体行动＋清晰态度」这一套。`
      : `${nameB}（日主${chartB.bazi.dayMaster} · ${chartB.bazi.strength.levelLabel}）：核心優勢在「${radarB.peakAxis.label}」，弱項在「${radarB.growthAxis.label}」。互動中極度看重真誠回應與落地兌現，相比空泛安慰，更吃「具體行動＋清晰態度」這一套。`;

  const triggers = isJP
    ? [
        `【ペース差の誤解】${nameA}と${nameB}は最も差が出た「${mostCompAxis.label}」で基準が異なるため、片方の普通がもう片方の不満になりやすい点に注意。`,
        `【言葉の省略】親しくなるほど「言わなくてもわかるはず」と端折りやすく、小さなすれ違いが溜まる前に確認を。`,
        relationType === 'business'
          ? '【権限と利益の曖昧さ】口約束だけで進めると後半で温度差が出やすいため、KPIと配分は初期に書面化が必須。'
          : '【疲労時の感情衝突】お互いが仕事や家庭で消耗している夜に重い議題を持ち出すと、本音以上に棘が出やすくなります。',
      ]
    : isCN
      ? [
          `【维度落差误解】双方在「${mostCompAxis.label}」存在 ${Math.abs(mostCompAxis.delta)} 分落差，容易用自己的天然长板去要求对方，产生「你为什么做不到」的委屈。`,
          `【默认对方懂自己】熟悉后容易省去解释过程，尤其遇到地支相冲或压力期时，沉默很容易被另一方解读为冷漠或不满。`,
          relationType === 'business'
            ? '【权责边界模糊】最怕前期靠情分干活、后期因收益与决策权归属产生裂痕，务必先立书面分工与退出机制。'
            : '【深夜翻旧账与情绪叠加】当两人同时处于疲惫期时讨论敏感议题，极易从「解决问题」滑向「互相指责」。',
        ]
      : [
          `【維度落差誤解】雙方在「${mostCompAxis.label}」存在 ${Math.abs(mostCompAxis.delta)} 分落差，容易用自己的天然長板去要求對方，產生「你為什麼做不到」的委屈。`,
          `【默認對方懂自己】熟悉後容易省去解釋過程，尤其遇到地支相沖或壓力期時，沉默很容易被另一方解讀為冷漠或不滿。`,
          relationType === 'business'
            ? '【權責邊界模糊】最怕前期靠情分幹活、後期因收益與決策權歸屬產生裂痕，務必先立書面分工與退出機制。'
            : '【深夜翻舊帳與情緒疊加】當兩人同時處於疲憊期時討論敏感議題，極易從「解決問題」滑向「互相指責」。',
        ];

  const repairRules = isJP
    ? [
        `【強み分業ルール】「${mostCompAxis.label}」はスコア優位の${mostCompAxis.leader === 'B' ? nameB : nameA}が舵を取り、相手は信頼して任せる。`,
        '【20分冷却プロトコル】議論が熱くなったら一度深呼吸して20分席を離れ、「責める」ではなく「こうしてほしい」で言い直す。',
        `【定期メンテナンス】月に一度、お互いの喜用神に合った空間で「今月ありがとう」を3つ伝え合うだけで関係運が劇的に安定します。`,
      ]
    : isCN
      ? [
          `【长板领航法则】在「${mostCompAxis.label}」等落差明显的事务上，明确授权给占优的${mostCompAxis.leader === 'B' ? nameB : nameA}拍板，另一方负责查漏补缺，立刻减少 70% 内耗。`,
          '【20 分钟降温协议】一旦察觉语气变冲，约定先暂停 20 分钟喝水换气，复盘时只讲「我的感受＋具体诉求」，绝不翻三个月前的旧账。',
          `【高频正向反馈】每月安排一次无手机干扰的深度对谈或共同体验，把彼此的付出说出口，比昂贵礼物更能稳固【${relLabel}】的长期磁能。`,
        ]
      : [
          `【長板領航法則】在「${mostCompAxis.label}」等落差明顯的事務上，明確授權給佔優的${mostCompAxis.leader === 'B' ? nameB : nameA}拍板，另一方負責查漏補缺，立刻減少 70% 內耗。`,
          '【20 分鐘降溫協議】一旦察覺語氣變沖，約定先暫停 20 分鐘喝水換氣，覆盤時只講「我的感受＋具體訴求」，絕不翻三個月前的舊帳。',
          `【高頻正向回饋】每月安排一次無手機干擾的深度對談或共同體驗，把彼此的付出說出口，比昂貴禮物更能穩固【${relLabel}】的長期磁能。`,
        ];

  // =========================================================================
  // CHAPTER 5: 3-YEAR SYNCHRONIZED FORECAST COMPARISON (A vs B)
  // =========================================================================
  const yearsSync: CompatYearSyncItem[] = dossierA.chapter6And7.years.map((yA, idx) => {
    const yB = dossierB.chapter6And7.years[idx] || dossierB.chapter6And7.years[0];
    const sA = yA.overallScore;
    const sB = yB.overallScore;
    const avg = (sA + sB) / 2;
    const gap = Math.abs(sA - sB);

    let syncType: CompatYearSyncItem['syncType'];
    let syncLabel: string;
    let jointTheme: string;

    if (sA >= 78 && sB >= 78) {
      syncType = 'peak';
      syncLabel = isJP ? '双峰共振年（攻めの黄金期）' : isCN ? '双峰共振年 · 齐头并进' : '雙峰共振年 · 齊頭並進';
      jointTheme = isJP
        ? 'お二人の運気が揃って上昇する黄金ウィンドウ。大きな決断・共同投資・関係の一歩前進に最適。'
        : isCN
          ? '甲乙流年双双走高，是三年中推进重大承诺、共同置业、扩增事业版图的黄金窗口。'
          : '甲乙流年雙雙走高，是三年中推進重大承諾、共同置業、擴增事業版圖的黃金視窗。';
    } else if (gap >= 10) {
      const strongOne = sA >= sB ? nameA : nameB;
      const supportOne = sA >= sB ? nameB : nameA;
      syncType = 'complement';
      syncLabel = isJP ? '一攻一守・相互サポート年' : isCN ? '一攻一守 · 错峰托底年' : '一攻一守 · 錯峰托底年';
      jointTheme = isJP
        ? `${strongOne}が運気好調で外へ攻め、${supportOne}が守りと調整を固めることで世帯・チーム全体の勝率が最大化します。`
        : isCN
          ? `本年${strongOne}势头更旺适合向外冲刺，${supportOne}宜稳守基本盘与做减法——一攻一守互相托底，反而极稳。`
          : `本年${strongOne}勢頭更旺適合向外衝刺，${supportOne}宜穩守基本盤與做減法——一攻一守互相托底，反而極穩。`;
    } else if (avg < 70) {
      syncType = 'caution';
      syncLabel = isJP ? '慎重蓄力・守り重視年' : isCN ? '共同蓄力 · 防雷磨合年' : '共同蓄力 · 防雷磨合年';
      jointTheme = isJP
        ? '双方ともに試練や変化が出やすい年。無理な拡大より、生活基盤と信頼関係を守ることに徹すると大吉。'
        : isCN
          ? '双方流年均遇调整与考验，最忌情绪化下重注或互相抱怨；把目标调为「守现金流、多沟通、稳节奏」即能平安破关。'
          : '雙方流年均遇調整與考驗，最忌情緒化下重注或互相抱怨；把目標調為「守現金流、多溝通、穩節奏」即能平安破關。';
    } else {
      syncType = 'steady';
      syncLabel = isJP ? '穏健複利・積み上げ年' : isCN ? '稳健复利 · 顺水推舟年' : '穩健複利 · 順水推舟年';
      jointTheme = isJP
        ? '波乱が少なく日常の積み重ねがそのまま成果になる堅実年。計画のアップデートと信頼貯金に好適。'
        : isCN
          ? '双人运势平稳均衡、少有剧烈落差，非常适合按部就班落实中长期计划，让默契自然升温。'
          : '雙人運勢平穩均衡、少有劇烈落差，非常適合按部就班落實中長期計畫，讓默契自然升溫。';
    }

    const luA = `${yA.sihuaDetails[0]?.star || ''}化祿（${yA.sihuaDetails[0]?.palaceName || ''}）`;
    const jiA = `${yA.sihuaDetails[3]?.star || ''}化忌（${yA.sihuaDetails[3]?.palaceName || ''}）`;
    const luB = `${yB.sihuaDetails[0]?.star || ''}化祿（${yB.sihuaDetails[0]?.palaceName || ''}）`;
    const jiB = `${yB.sihuaDetails[3]?.star || ''}化忌（${yB.sihuaDetails[3]?.palaceName || ''}）`;

    const deepComparison = isJP
      ? `${yA.year}年（${yA.ganZhi}）の比較：${nameA}は総合 ${sA} 点（追い風：${luA}／注意：${jiA}）、${nameB}は総合 ${sB} 点（追い風：${luB}／注意：${jiB}）。${
          sA >= sB
            ? `この年は${nameA}の推進力を活かしつつ、${nameB}の化忌領域で負担が偏らないようサポートし合うのが最善策です。`
            : `この年は${nameB}の追い風に乗りつつ、${nameA}が抱え込みやすい化忌領域を言葉でほぐしてあげると運気が安定します。`
        }`
      : isCN
        ? `${yA.year}年（${yA.ganZhi}）双盘流年对照：${nameA}年度总势 ${sA} 分（红利落在${luA}，防雷在${jiA}）；${nameB}年度总势 ${sB} 分（红利落在${luB}，防雷在${jiB}）。${
            sA >= sB
              ? `全年节奏由${nameA}顺势领跑，同时主动替${nameB}分担其化忌宫位带来的现实压力，双人合运将明显高于单打独斗。`
              : `全年节奏由${nameB}顺势领跑，同时多体谅并协助${nameA}化解其化忌宫位的焦虑点，彼此借力最易稳赢。`
          }`
        : `${yA.year}年（${yA.ganZhi}）雙盤流年對照：${nameA}年度總勢 ${sA} 分（紅利落在${luA}，防雷在${jiA}）；${nameB}年度總勢 ${sB} 分（紅利落在${luB}，防雷在${jiB}）。${
            sA >= sB
              ? `全年節奏由${nameA}順勢領跑，同時主動替${nameB}分擔其化忌宮位帶來的現實壓力，雙人合運將明顯高於單打獨鬥。`
              : `全年節奏由${nameB}順勢領跑，同時多體諒並協助${nameA}化解其化忌宮位的焦慮點，彼此借力最易穩贏。`
          }`;

    const jointDos = isJP
      ? [
          `${sA >= sB ? nameA : nameB}の追い風領域を中心に、年間の最優先プロジェクトを1〜2件に絞って実行する。`,
          `お互いの化祿宮位（${yA.sihuaDetails[0]?.palaceName || ''}・${yB.sihuaDetails[0]?.palaceName || ''}）に関わる学び・人脈・契約を積極的に動かす。`,
        ]
      : isCN
        ? [
            `顺着本年势能更旺的${sA >= sB ? nameA : nameB}主攻核心目标，另一方在后方统筹节奏与细节把关。`,
            `重点激活双方化禄宫位（${yA.sihuaDetails[0]?.palaceName || ''} × ${yB.sihuaDetails[0]?.palaceName || ''}），将年度红利落袋为安。`,
          ]
        : [
            `順著本年勢能更旺的${sA >= sB ? nameA : nameB}主攻核心目標，另一方在後方統籌節奏與細節把關。`,
            `重點激活雙方化祿宮位（${yA.sihuaDetails[0]?.palaceName || ''} × ${yB.sihuaDetails[0]?.palaceName || ''}），將年度紅利落袋為安。`,
          ];

    const jointDonts = isJP
      ? [
          `双方の化忌（${yA.sihuaDetails[3]?.palaceName || ''}・${yB.sihuaDetails[3]?.palaceName || ''}）が絡む話題で感情的な即断をしない。`,
          '景気の波や周囲の比較で無理な借入・過剰投資に踏み切らない。',
        ]
      : isCN
        ? [
            `切忌在涉及双方化忌宫位（${yA.sihuaDetails[3]?.palaceName || ''} / ${yB.sihuaDetails[3]?.palaceName || ''}）的敏感议题上冲动摊牌或口头承诺。`,
            '忌在一方运势低谷期盲目加杠杆或同时开启过多高风险变动。',
          ]
        : [
            `切忌在涉及雙方化忌宮位（${yA.sihuaDetails[3]?.palaceName || ''}／${yB.sihuaDetails[3]?.palaceName || ''}）的敏感議題上衝動攤牌或口頭承諾。`,
            '忌在一方運勢低谷期盲目加槓桿或同時開啟過多高風險變動。',
          ];

    return {
      year: yA.year,
      ganZhi: yA.ganZhi,
      scoreA: sA,
      scoreB: sB,
      careerA: yA.scores.career,
      careerB: yB.scores.career,
      wealthA: yA.scores.wealth,
      wealthB: yB.scores.wealth,
      loveA: yA.scores.love,
      loveB: yB.scores.love,
      luPalaceA: luA,
      jiPalaceA: jiA,
      luPalaceB: luB,
      jiPalaceB: jiB,
      syncType,
      syncLabel,
      jointTheme,
      deepComparison,
      jointDos,
      jointDonts,
    };
  });

  const macroSyncSummary = isJP
    ? `${yearsSync[0]?.year}–${yearsSync[2]?.year}年の3年間を通観すると、お二人は「同時に攻める年」と「支え合う年」が交互に訪れるリズムです。相手の流年スコアと化忌の所在を知っておくだけで、すれ違いの大半は未然に防げます。`
    : isCN
      ? `纵观 ${yearsSync[0]?.year}–${yearsSync[2]?.year} 三年流年对照，真正长久的关系从不是「永远都顺」，而是看懂彼此的高低错峰——谁运旺谁领跑、谁遇忌谁被稳稳接住，这就是双人合运最大的底气。`
      : `縱觀 ${yearsSync[0]?.year}–${yearsSync[2]?.year} 三年流年對照，真正長久的關係從不是「永遠都順」，而是看懂彼此的高低錯峰——誰運旺誰領跑、誰遇忌誰被穩穩接住，這就是雙人合運最大的底氣。`;

  // =========================================================================
  // CHAPTER 6: SHARED BRIDGE ELEMENT LUCKY KIT & MASTER QUESTIONS
  // =========================================================================
  const sharedFav = favA.find((e) => favB.includes(e));
  const lowestCombinedEl = [...elementRows].sort((a, b) => a.combined - b.combined)[0]?.element || 'earth';
  const bridgeEl: ElementKey = sharedFav || lowestCombinedEl;
  const kit = BRIDGE_KIT[bridgeEl];

  const bridgeReason = sharedFav
    ? isJP
      ? `「${elNames[bridgeEl]}」は${nameA}と${nameB}の双方に共通する喜用神です。この五行を共有の空間や習慣に取り入れるほど、二人の運気が同時に整います。`
      : isCN
        ? `「${elNames[bridgeEl]}」恰好是${nameA}与${nameB}共同的喜用神！只要在共同居住环境、约会或合作场景中优先引入「${elNames[bridgeEl]}」元素，就能一举双旺。`
        : `「${elNames[bridgeEl]}」恰好是${nameA}與${nameB}共同的喜用神！只要在共同居住環境、約會或合作場景中優先引入「${elNames[bridgeEl]}」元素，就能一舉雙旺。`
    : isJP
      ? `双方の原局を合算して最も手薄な「${elNames[bridgeEl]}」を通関（つなぎ）の調和五行に据えることで、衝突を和らげ安定感を底上げできます。`
      : isCN
        ? `合参甲乙两盘后，「${elNames[bridgeEl]}」是两人能量拼图中最需要共同补齐的通关五行，善用此元素能有效缓冲分歧、拉升合运上限。`
        : `合參甲乙兩盤後，「${elNames[bridgeEl]}」是兩人能量拼圖中最需要共同補齊的通關五行，善用此元素能有效緩衝分歧、拉升合運上限。`;

  const y0 = yearsSync[0];
  const followUpQuestions = isJP
    ? [
        `${nameA}と${nameB}の【${relLabel}】で、${y0?.year}年〜${yearsSync[2]?.year}年に最も大切な転機と結婚／契約の好機はいつ？`,
        `六軸レーダーで最も差が出た「${mostCompAxis.label}」を日常でうまく活かす具体的な役割分担を知りたい`,
        `${y0?.year}年にお互いの化忌（${y0?.jiPalaceA}／${y0?.jiPalaceB}）がぶつからないための回避策は？`,
        `二人にとって相性の良い居住エリア・引っ越し方角や、共同資産の守り方を深掘りしたい`,
        '出生時刻の微調整（定盤）を含め、1対1で二人の今後を詳しく相談したい',
      ]
    : isCN
      ? [
          `针对${nameA}与${nameB}的「${relLabel}」，${y0?.year}–${yearsSync[2]?.year} 这三年最适合确定关系／领证／签约的具体月份是何时？`,
          `六维战力图中落差最大的「${mostCompAxis.label}」，在现实相处或分工里该怎么配合才最省心？`,
          `${y0?.year} 年双方化忌分别落在${y0?.jiPalaceA}与${y0?.jiPalaceB}，日常沟通和财务上具体要避开什么坑？`,
          `结合我们的通关喜用五行「${elNames[bridgeEl]}」，在共同居住城市、家居布局或合作赛道上有哪些定制建议？`,
          `想进一步核对双方时辰精度，并针对目前卡住的一个具体现实问题预约 1 对 1 深度解盘`,
        ]
      : [
          `針對${nameA}與${nameB}的「${relLabel}」，${y0?.year}–${yearsSync[2]?.year} 這三年最適合確定關係／結婚／簽約的具體月份是何時？`,
          `六維戰力圖中落差最大的「${mostCompAxis.label}」，在現實相處或分工裡該怎麼配合才最省心？`,
          `${y0?.year} 年雙方化忌分別落在${y0?.jiPalaceA}與${y0?.jiPalaceB}，日常溝通和財務上具體要避開什麼坑？`,
          `結合我們的通關喜用五行「${elNames[bridgeEl]}」，在共同居住城市、家居布局或合作賽道上有哪些客製建議？`,
          `想進一步核對雙方時辰精度，並針對目前卡住的一個具體現實問題預約 1 對 1 深度解盤`,
        ];

  const closingBlessing = isJP
    ? `良い相性とは「衝突ゼロ」ではなく「互いの取扱説明書を知っていること」。${nameA}と${nameB}の強みが響き合い、これからの三年が温かく実り豊かな時間になりますように。`
    : isCN
      ? `真正上乘的合盘从不是毫无分歧，而是看懂彼此的星图与软肋之后，依然愿意把对方的长板护在身前、把短板托在身后。愿${nameA}与${nameB}借「${elNames[bridgeEl]}」通关节律，同舟共济、越走越宽。`
      : `真正上乘的合盤從不是毫無分歧，而是看懂彼此的星圖與軟肋之後，依然願意把對方的長板護在身前、把短板托在身後。願${nameA}與${nameB}借「${elNames[bridgeEl]}」通關節律，同舟共濟、越走越寬。`;

  return {
    dossierCode: hashPairCode(chartA, chartB),
    nameA,
    nameB,
    relationLabel: relLabel,
    estimatedWords: isJP ? 4000 : 4600,
    dualRadar,
    chapter1: {
      xiyongVerdictTitle,
      xiyongDeep,
      compareRows,
      elementRows,
      spiritPairNote,
    },
    chapter2: {
      overview: isJP
        ? '年・月・日・時の四柱を並べて照合することで、「初対面の空気感」から「長く一緒に暮らした後の相性」まで立体的に見通せます。'
        : isCN
          ? '子平合盘讲究「四柱逐层拆解」：年柱看缘起背景、月柱看现实协作、日柱看灵魂与亲密核心、时柱看长远归宿，四柱合参才能避免以偏概全。'
          : '子平合盤講究「四柱逐層拆解」：年柱看緣起背景、月柱看現實協作、日柱看靈魂與親密核心、時柱看長遠歸宿，四柱合參才能避免以偏概全。',
      pillars: pillarsDeep,
    },
    chapter3: {
      overview: isJP
        ? '紫微斗数で双方の核心四宮を並べて対比すると、言葉にされない本音や無意識の期待値が浮かび上がります。'
        : isCN
          ? '将甲乙两人的紫微核心宫位并排对照，可以直观看清两人各自的行事底色、理想投射、财务习惯与情绪回血方式。'
          : '將甲乙兩人的紫微核心宮位並排對照，可以直觀看清兩人各自的行事底色、理想投射、財務習慣與情緒回血方式。',
      palacePairs,
    },
    chapter4: {
      rhythmOverview: isJP
        ? `【${relLabel}】において摩擦を最小化し信頼を複利で増やすための、お二人専用コミュニケーション設計図です。`
        : isCN
          ? `围绕你们的【${relLabel}】场景，结合双方日主强弱与六维落差，提炼出专属的相处说明书、避雷清单与降温协议。`
          : `圍繞你們的【${relLabel}】場景，結合雙方日主強弱與六維落差，提煉出專屬的相處說明書、避雷清單與降溫協議。`,
      styleA,
      styleB,
      triggers,
      repairRules,
    },
    chapter5: {
      macroSyncSummary,
      years: yearsSync,
    },
    chapter6: {
      bridgeElementLabel: elNames[bridgeEl],
      bridgeReason,
      sharedColors: kit.colors[lang],
      sharedDirection: kit.dir[lang],
      sharedSpaces: kit.spaces[lang],
      ritualAdvice: kit.ritual[lang],
      followUpQuestions,
      closingBlessing,
    },
  };
}
