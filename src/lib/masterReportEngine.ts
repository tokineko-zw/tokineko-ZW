import { analyzeMangpaiChart, analyzeMangpaiTransit, type MangpaiTransit } from './mangpaiEngine';
import { analyzeGanZhiNotices, getTenGod } from './baziProCalc';
import { monthBoundaries, palaceReflection, timelinePrompt } from './reportTimeline';
import { palaceReading, relationshipReading, workReading } from './chartReadings';
import type {
  DaYunItem,
  ElementKey,
  FullChartResult,
  LiuNianItem,
  YearlyForecast,
  ZiweiPalaceData,
} from './astroEngine';
import type { Lang } from './i18n';
import { evaluateChartRarity } from './rarePatterns';

export interface MasterDecadePlan {
  ageRange: string;
  yearRange: string;
  ganZhi: string;
  tenGod: string;
  zhiTenGod: string;
  lifeStage: string;
  naYin: string;
  isCurrent: boolean;
  rating: number; // 1..5
  stanceLabel: string;
  headline: string;
  analysis: string;
  actionFocus: string;
}

export interface MasterSihuaDetail {
  type: '祿' | '權' | '科' | '忌';
  star: string;
  palaceName: string;
  meaning: string;
}

export interface MasterMonthTactic {
  monthIndex: number; // 1..12
  solarWindow: string;
  ganZhi: string;
  tenGod: string;
  tier: 'peak' | 'good' | 'steady' | 'caution';
  tierLabel: string;
  score: number; // 40..94
  basis: string;
  startsAt: string;
  endsAt: string;
  focus: string;
}

export interface MasterYearDeepReport {
  year: number;
  ganZhi: string;
  ziweiBranch: string;
  overallScore: number;
  scores: {
    overall: number;
    career: number;
    wealth: number;
    love: number;
    health: number;
  };
  yearTitle: string;
  baziTrigger: string;
  scoreBasis: string;
  fortuneDeep: string;
  careerDeep: string;
  loveDeep: string;
  adviceDeep: string;
  sihuaDetails: MasterSihuaDetail[];
  dos: string[];
  donts: string[];
  months: MasterMonthTactic[];
  peakMonths: string[];
  cautionMonths: string[];
}

export interface MasterLuckyKit {
  colors: { name: string; hex: string }[];
  directions: string;
  materials: string;
  nobleZodiacs: string;
  primeHours: string;
  spaceTip: string;
  habitTip: string;
}

export interface MasterCombatAxis {
  key: 'aura' | 'career' | 'wealth' | 'love' | 'noble' | 'resilience';
  label: string;
  shortLabel: string;
  score: number; // 52..98
  grade: 'S+' | 'S' | 'A+' | 'A' | 'B+' | 'B';
  basis: string;
}

export interface MasterCombatRadar {
  totalScore: number; // 0..100
  powerIndex: number; // e.g. 520..980 (6-axis total out of 600, or display index)
  rankLetter: 'SS' | 'S' | 'A+' | 'A' | 'B+';
  rankTitle: string;
  summary: string;
  peakAxis: MasterCombatAxis;
  growthAxis: MasterCombatAxis;
  axes: [
    MasterCombatAxis,
    MasterCombatAxis,
    MasterCombatAxis,
    MasterCombatAxis,
    MasterCombatAxis,
    MasterCombatAxis,
  ];
}

export interface MasterFullDossier {
  ownerLabel: string;
  dossierCode: string;
  estimatedWords: number;
  combatRadar: MasterCombatRadar;
  chapter1: {
    dayMasterArchetype: string;
    strengthVerdict: string;
    favorableSummary: string;
    unfavorableSummary: string;
    ziweiBodySynthesis: string;
    interactionsAndShenSha: string;
    rarePatternNote: string;
  };
  chapter2: {
    tenGodCareerType: string;
    careerDeep: string;
    wealthStructure: string;
    propertyAndAssets: string;
    bestTracks: string[];
    pitfalls: string[];
  };
  chapter3: {
    partnerPortrait: string;
    relationshipDynamics: string;
    marriageAdvice: string;
    nobleAllies: string;
  };
  chapter4: {
    tcmOrganFocus: string;
    innerMindset: string;
    energyRecharge: string;
    watchouts: string[];
  };
  chapter5: {
    macroSummary: string;
    decades: MasterDecadePlan[];
  };
  chapter6And7: {
    years: MasterYearDeepReport[];
  };
  chapter8: {
    luckyKit: MasterLuckyKit;
    closingBlessing: string;
    followUpQuestions: string[];
  };
}

const GAN_EL: Record<string, ElementKey> = {
  甲: 'wood', 乙: 'wood', 丙: 'fire', 丁: 'fire', 戊: 'earth',
  己: 'earth', 庚: 'metal', 辛: 'metal', 壬: 'water', 癸: 'water',
};

const ZHI_EL: Record<string, ElementKey> = {
  子: 'water', 丑: 'earth', 寅: 'wood', 卯: 'wood', 辰: 'earth', 巳: 'fire',
  午: 'fire', 未: 'earth', 申: 'metal', 酉: 'metal', 戌: 'earth', 亥: 'water',
};

const LIU_CHONG: Record<string, string> = {
  子: '午', 午: '子', 丑: '未', 未: '丑', 寅: '申', 申: '寅',
  卯: '酉', 酉: '卯', 辰: '戌', 戌: '辰', 巳: '亥', 亥: '巳',
};

const LIU_HE: Record<string, string> = {
  子: '丑', 丑: '子', 寅: '亥', 亥: '寅', 卯: '戌', 戌: '卯',
  辰: '酉', 酉: '辰', 巳: '申', 申: '巳', 午: '未', 未: '午',
};

const EL_LABELS: Record<Lang, Record<ElementKey, string>> = {
  'zh-TW': { wood: '木', fire: '火', earth: '土', metal: '金', water: '水' },
  'zh-CN': { wood: '木', fire: '火', earth: '土', metal: '金', water: '水' },
  'ja-JP': { wood: '木', fire: '火', earth: '土', metal: '金', water: '水' },
};

const DAY_MASTER_PROFILES: Record<
  string,
  Record<Lang, { title: string; trait: string; leadership: string }>
> = {
  甲: {
    'zh-TW': {
      title: '甲木棟樑 · 參天主軸之象',
      trait: '如林中巨木，性情正直、自尊心強、格局開闊，天生具備開荒拓土與扛起主線的擔當。不喜歡被瑣碎規則捆綁，一旦找到值得扎根的領域，便能憑韌性一路向上生長。',
      leadership: '適合扮演「掌舵者、品牌主理人、項目核心架構師」，忌長期困在高度重複且缺乏話語權的純執行位。',
    },
    'zh-CN': {
      title: '甲木栋梁 · 参天主轴之象',
      trait: '如林中巨木，性情正直、自尊心强、格局开阔，天生具备开荒拓土与扛起主线的担当。不喜欢被琐碎规则捆绑，一旦找到值得扎根的领域，便能凭韧性一路向上生长。',
      leadership: '适合扮演「掌舵者、品牌主理人、项目核心架构师」，忌长期困在高度重复且缺乏话语权的纯执行位。',
    },
    'ja-JP': {
      title: '甲木（こうぼく）・大樹の棟梁気質',
      trait: 'まっすぐ空へ伸びる大樹のように、誠実で独立心が強く、大きな構想を形にする力があります。細かい制約に縛られるより、自らの信念で道を切り拓く環境で本来の才能が開花します。',
      leadership: '主導権を持てるプロジェクトリーダー、ブランド運営、専門分野の第一人者として真価を発揮します。',
    },
  },
  乙: {
    'zh-TW': {
      title: '乙木藤蘿 · 柔韌借勢之象',
      trait: '如蘭草藤蔓，外柔內韌、審美敏銳、極具同理心與協調智慧。你未必靠硬碰硬取勝，卻最擅長順勢借力、在複雜人際與變動環境中悄然扎根並長出驚人生命力。',
      leadership: '適合靠「高情商整合、內容審美、顧問諮詢、社群經營與跨界合作」放大個人槓桿。',
    },
    'zh-CN': {
      title: '乙木藤萝 · 柔韧借势之象',
      trait: '如兰草藤蔓，外柔内韧、审美敏锐、极具同理心与协调智慧。你未必靠硬碰硬取胜，却最擅长顺势借力、在复杂人际与变动环境中悄然扎根并长出惊人生命力。',
      leadership: '适合靠「高情商整合、内容审美、顾问咨询、社群经营与跨界合作」放大个人杠杆。',
    },
    'ja-JP': {
      title: '乙木（おつぼく）・しなやかな草花の知性',
      trait: '柔らかく繊細でありながら、どんな環境にも適応して根を張る芯の強さを持っています。美的感覚と対人調整力に優れ、周囲と調和しながら着実に成果を積み上げます。',
      leadership: '企画・デザイン・カウンセリング・広報・コミュニティ運営など、感性と共感力を活かす領域が最適です。',
    },
  },
  丙: {
    'zh-TW': {
      title: '丙火朝陽 · 光熱感染之象',
      trait: '如正午太陽，光明磊落、熱情爽快、行動力強且自帶舞台氣場。你不喜歡陰沉算計，往往能用自己的信念與感染力點亮身邊的人，是團隊中天然的發動機。',
      leadership: '適合走「公開表達、品牌代言、商業拓展、創意引爆、教育培訓」等高能見度路線。',
    },
    'zh-CN': {
      title: '丙火朝阳 · 光热感染之象',
      trait: '如正午太阳，光明磊落、热情爽快、行动力强且自带舞台气场。你不喜欢阴沉算计，往往能用自己的信念与感染力点亮身边的人，是团队中天然的发动机。',
      leadership: '适合走「公开表达、品牌代言、商业拓展、创意引爆、教育培训」等高能见度路线。',
    },
    'ja-JP': {
      title: '丙火（へいか）・太陽の推進力',
      trait: '太陽のように明るく裏表のない性格で、場を一気に活気づける存在感があります。直感と行動力に優れ、新しい企画やムーブメントを牽引する力に恵まれています。',
      leadership: '発信・マーケティング・登壇・新規事業など、表舞台で人を惹きつける役割で運気が伸びます。',
    },
  },
  丁: {
    'zh-TW': {
      title: '丁火燭照 · 靈秀洞察之象',
      trait: '如暗夜星燭，心思細膩、外靜內熱、直覺與洞察力極強。你能看穿別人忽略的細節與人心幽微處，平日溫潤內斂，一旦鎖定目標便會爆發出極強的專注與穿透力。',
      leadership: '適合深耕「精細專業、心理與命理洞察、策劃研發、精品服務、高客單個人 IP」。',
    },
    'zh-CN': {
      title: '丁火烛照 · 灵秀洞察之象',
      trait: '如暗夜星烛，心思细腻、外静内热、直觉与洞察力极强。你能看穿别人忽略的细节与人心幽微处，平日温润内敛，一旦锁定目标便会爆发出极强的专注与穿透力。',
      leadership: '适合深耕「精细专业、心理与命理洞察、策划研发、精品服务、高客单个人 IP」。',
    },
    'ja-JP': {
      title: '丁火（ていか）・灯火の洞察力',
      trait: '静かな炎のように繊細で、人の本音や時代の微細な変化を読み取る直感力に長けています。普段は穏やかですが、一度決めたテーマへの集中力は群を抜いています。',
      leadership: '専門研究、編集・執筆、個別コンサルティング、高付加価値なブティック型ビジネスと好相性です。',
    },
  },
  戊: {
    'zh-TW': {
      title: '戊土厚岳 · 承載守信之象',
      trait: '如山岳堤岸，沉穩厚重、重諾守信、抗壓能力極強。你天生有一股讓人安心的穩定磁場，不喜輕浮投機，善於把鬆散的資源整合成長久穩固的基業。',
      leadership: '適合掌控「平台運營、資產配置、大項目統籌、供應鏈／實體基業、長期信任型業務」。',
    },
    'zh-CN': {
      title: '戊土厚岳 · 承载守信之象',
      trait: '如山岳堤岸，沉稳厚重、重诺守信、抗压能力极强。你天生有一股让人安心的稳定磁场，不喜轻浮投机，善于把松散的资源整合成长久稳固的基业。',
      leadership: '适合掌控「平台运营、资产配置、大项目统筹、供应链／实体基业、长期信任型业务」。',
    },
    'ja-JP': {
      title: '戊土（ぼど）・山岳の包容と信頼',
      trait: 'どっしりと構えた山のように誠実で、周囲から厚い信頼を集める器を持っています。短期的な流行に流されず、堅実に資産と信用を築く底力が最大の武器です。',
      leadership: '組織統括、不動産・資産運用、プラットフォーム運営、長期契約型のビジネスに強い適性があります。',
    },
  },
  己: {
    'zh-TW': {
      title: '己土田園 · 滋養謀略之象',
      trait: '如沃土良田，謙和務實、包容力強、善於暗中布局與精打細算。你懂得把複雜事務拆解成可落地的步驟，看似低調溫和，實則極具韌性與資源轉化能力。',
      leadership: '適合深耕「精細化運營、幕後操盤、內容孵化、財務風控、高復購會員制服務」。',
    },
    'zh-CN': {
      title: '己土田园 · 滋养谋略之象',
      trait: '如沃土良田，谦和务实、包容力强、善于暗中布局与精打细算。你懂得把复杂事务拆解成可落地的步骤，看似低调温和，实则极具韧性与资源转化能力。',
      leadership: '适合深耕「精细化运营、幕后操盘、内容孵化、财务风控、高复购会员制服务」。',
    },
    'ja-JP': {
      title: '己土（きど）・肥沃な大地の育成力',
      trait: '柔らかく実務的で、人や企画を丁寧に育て上げる才能があります。控えめに見えても現実的な計算力と粘り強さを備え、着実に利益を残します。',
      leadership: '緻密なオペレーション、バックオフィス統括、人材育成、リピート型サービスの設計に最適です。',
    },
  },
  庚: {
    'zh-TW': {
      title: '庚金劍戟 · 果決破局之象',
      trait: '如百煉剛金，重義氣、愛憎分明、邏輯銳利且執行果斷。你討厭拖泥帶水與虛偽客套，面對危機與僵局時最能快刀斬亂麻，越經打磨越顯鋒芒。',
      leadership: '適合切入「系統變革、法律與風控、技術架構、商業談判、高難度破局業務」。',
    },
    'zh-CN': {
      title: '庚金剑戟 · 果决破局之象',
      trait: '如百炼刚金，重义气、爱憎分明、逻辑锐利且执行果断。你讨厌拖泥带水与虚伪客套，面对危机与僵局时最能快刀斩乱麻，越经打磨越显锋芒。',
      leadership: '适合切入「系统变革、法律与风控、技术架构、商业谈判、高难度破局业务」。',
    },
    'ja-JP': {
      title: '庚金（こうきん）・鍛えられた鋼の決断力',
      trait: '義理堅く明快な思考を持ち、困難な課題ほど燃える突破力があります。曖昧さを嫌い、本質を見抜いて素早く実行へ移す行動力が魅力です。',
      leadership: '事業改革、法務・監査、エンジニアリング、交渉・営業統括など成果が明確な世界で輝きます。',
    },
  },
  辛: {
    'zh-TW': {
      title: '辛金珠玉 · 精雕細琢之象',
      trait: '如溫潤珠玉，對質感、美學與專業度有極高要求，自尊細膩且品味出眾。你不願隨波逐流，寧可少而精，天生擁有把普通事物打磨成稀缺精品的眼光。',
      leadership: '適合聚焦「精品美學、精密金融／法律、品牌調性操盤、高淨值私人訂製服務」。',
    },
    'zh-CN': {
      title: '辛金珠玉 · 精雕细琢之象',
      trait: '如温润珠玉，对质感、美学与专业度有极高要求，自尊细腻且品味出众。你不愿随波逐流，宁可少而精，天生拥有把普通事物打磨成稀缺精品的眼光。',
      leadership: '适合聚焦「精品美学、精密金融／法律、品牌调性操盘、高净值私人定制服务」。',
    },
    'ja-JP': {
      title: '辛金（しんきん）・磨き抜かれた宝石の美意識',
      trait: '高い美意識と洗練された感性を持ち、細部の完成度にこだわる職人肌です。量より質を重んじ、独自のブランド価値を築く力に優れています。',
      leadership: 'ラグジュアリー・美容・デザイン・精密専門職・富裕層向けプライベートサービスに抜群の適性があります。',
    },
  },
  壬: {
    'zh-TW': {
      title: '壬水江海 · 奔流遠見之象',
      trait: '如江河大海，思維活絡、大局觀強、適應力驚人且不甘受限於小池塘。你善於看見趨勢流向與跨界機會，點子豐富，只要有清晰的岸堤（目標與紀律）便能匯聚磅礴財勢。',
      leadership: '適合布局「跨境與互聯網、趨勢投資、商貿流通、跨領域資源整合、靈活型創業」。',
    },
    'zh-CN': {
      title: '壬水江海 · 奔流远见之象',
      trait: '如江河大海，思维活络、大局观强、适应力惊人且不甘受限于小池塘。你善于看见趋势流向与跨界机会，点子丰富，只要有清晰的岸堤（目标与纪律）便能汇聚磅礴财势。',
      leadership: '适合布局「跨境与互联网、趋势投资、商贸流通、跨领域资源整合、灵活型创业」。',
    },
    'ja-JP': {
      title: '壬水（じんすい）・大河のスケールと先見性',
      trait: '大きな流れを読む力と柔軟な発想力を備え、変化の激しい時代ほどチャンスを掴みます。明確な軸を持つことで、人や資金を大きく循環させる器となります。',
      leadership: 'グローバル事業、IT・メディア、貿易・流通、新規事業開発など動きの速い領域で飛躍します。',
    },
  },
  癸: {
    'zh-TW': {
      title: '癸水雨露 · 潤物奇思之象',
      trait: '如山間甘露，聰慧靈敏、記憶力與感受力極佳，常有旁人想不到的巧思與直覺。你看似安靜隨和，內心卻自有深邃宇宙，擅長以柔克剛、用創意與洞察悄悄贏得先機。',
      leadership: '適合投入「深度策劃、心理療癒、內容創作、數據與策略分析、小而美高利潤領域」。',
    },
    'zh-CN': {
      title: '癸水雨露 · 润物奇思之象',
      trait: '如山间甘露，聪慧灵敏、记忆力与感受力极佳，常有旁人想不到的巧思与直觉。你看似安静随和，内心却自有深邃宇宙，擅长以柔克刚、用创意与洞察悄悄赢得先机。',
      leadership: '适合投入「深度策划、心理疗愈、内容创作、数据与策略分析、小而美高利润领域」。',
    },
    'ja-JP': {
      title: '癸水（きすい）・慈雨の知恵と直感',
      trait: '繊細な感受性と鋭いひらめきを併せ持ち、静かに本質を見抜く知性派です。柔らかな物腰の奥に粘り強い探求心を秘め、独自の世界観で人を惹きつけます。',
      leadership: '戦略企画、データ分析、創作・執筆、ヒーリングや専門カウンセリング分野で深く評価されます。',
    },
  },
};

const ELEMENT_REMEDIES: Record<
  ElementKey,
  Record<
    Lang,
    {
      colors: { name: string; hex: string }[];
      direction: string;
      material: string;
      hours: string;
      organ: string;
      spaceTip: string;
      habitTip: string;
      tracks: string[];
    }
  >
> = {
  wood: {
    'zh-TW': {
      colors: [
        { name: '松石青綠', hex: '#4F7765' },
        { name: '天青竹色', hex: '#6B8F7E' },
      ],
      direction: '正東、東南',
      material: '沉香檀木、綠幽靈、翡翠、棉麻原木器物',
      hours: '卯辰時（06:00–09:00 晨起規劃最清醒）',
      organ: '肝膽、筋骨、雙眼與神經舒展',
      spaceTip: '書桌或客廳東方擺放常綠闊葉植栽，辦公多用溫潤原木材質，少堆冰冷雜物。',
      habitTip: '每週安排 2 次公園快走或伸展拉筋，盡量在 23:30 前入睡養肝血，避免長期熬夜悶氣。',
      tracks: ['教育知識付費與內容出版', '設計美學／健康養生與身心療癒', '品牌孵化與長期增長營運', '植物、環保、文創與生活方式'],
    },
    'zh-CN': {
      colors: [
        { name: '松石青绿', hex: '#4F7765' },
        { name: '天青竹色', hex: '#6B8F7E' },
      ],
      direction: '正东、东南',
      material: '沉香檀木、绿幽灵、翡翠、棉麻原木器物',
      hours: '卯辰时（06:00–09:00 晨起规划最清醒）',
      organ: '肝胆、筋骨、双眼与神经舒展',
      spaceTip: '书桌或客厅东方摆放常绿阔叶绿植，办公多用温润原木材质，少堆冰冷杂物。',
      habitTip: '每周安排 2 次公园快走或拉伸运动，尽量在 23:30 前入睡养肝血，避免长期熬夜憋闷。',
      tracks: ['教育知识付费与内容出版', '设计美学／健康养生与身心疗愈', '品牌孵化与长期增长运营', '文创、环保与生活方式品牌'],
    },
    'ja-JP': {
      colors: [
        { name: '松緑（まつみどり）', hex: '#4F7765' },
        { name: '青竹色', hex: '#6B8F7E' },
      ],
      direction: '東・南東',
      material: '白檀・天然木・翡翠・リネン素材',
      hours: '卯辰の刻（06:00–09:00 朝の計画に最適）',
      organ: '肝機能・自律神経・目の疲れとストレッチ',
      spaceTip: '仕事部屋の東側に観葉植物や無垢木の小物を置くと、発想力と伸びやかさが増します。',
      habitTip: '週2回のウォーキングや深いストレッチで巡りを整え、日付が変わる前の就寝を心がけてください。',
      tracks: ['教育・コンテンツ制作・出版', 'デザイン・ウェルネス・ライフスタイル', 'ブランド育成・中長期グロース', '自然素材・サステナブル領域'],
    },
  },
  fire: {
    'zh-TW': {
      colors: [
        { name: '宋式朱砂', hex: '#B25749' },
        { name: '暖琥珀紅', hex: '#C67B5C' },
      ],
      direction: '正南',
      material: '南紅瑪瑙、紅石榴石、紫水晶、暖光香薰燭台',
      hours: '巳午時（09:00–13:00 談判曝光與發表最佳）',
      organ: '心脈、微循環、視力與情緒熱度',
      spaceTip: '居家與工位保持明亮暖色照明（2700K–3500K），減少昏暗陰冷角落，可點溫和木質香薰。',
      habitTip: '多曬上午溫和陽光、適度有氧出汗提升陽氣，並避免在過度疲勞時做衝動決策。',
      tracks: ['自媒體短影音與個人 IP 變現', '品牌行銷、公關策劃與視覺傳播', '科技／AI 應用與創新互聯網', '餐飲美學、能源與文化演藝'],
    },
    'zh-CN': {
      colors: [
        { name: '宋式朱砂', hex: '#B25749' },
        { name: '暖琥珀红', hex: '#C67B5C' },
      ],
      direction: '正南',
      material: '南红玛瑙、红石榴石、紫水晶、暖光香薰烛台',
      hours: '巳午时（09:00–13:00 谈判曝光与发表最佳）',
      organ: '心脉、微循环、视力与情绪热度',
      spaceTip: '居家与工位保持明亮暖色照明（2700K–3500K），减少昏暗阴冷角落，可点温和木质香薰。',
      habitTip: '多晒上午温和阳光、适度有氧出汗提升阳气，并避免在过度疲劳时做冲动决策。',
      tracks: ['自媒体短视频与个人 IP 变现', '品牌营销、公关策划与视觉传播', '科技／AI 应用与创新互联网', '餐饮美学、新能源与文化演艺'],
    },
    'ja-JP': {
      colors: [
        { name: '朱砂（しゅさ）', hex: '#B25749' },
        { name: '暖琥珀', hex: '#C67B5C' },
      ],
      direction: '南',
      material: 'カーネリアン・ガーネット・アメジスト・暖色キャンドル',
      hours: '午前〜昼（09:00〜13:00 の発信・商談）',
      organ: '心臓・血流・眼精疲労と気持ちの切り替え',
      spaceTip: 'デスク周りに温かみのある間接照明を取り入れ、日当たりの良い明るい空間を保ちましょう。',
      habitTip: '朝の太陽光を浴び、軽い有酸素運動で巡りを高めると判断力と魅力が一段と上がります。',
      tracks: ['SNS発信・映像メディア・個人ブランド', 'PR・マーケティング・イベント企画', 'AI・テック応用とクリエイティブ', '食文化・美容・エンターテインメント'],
    },
  },
  earth: {
    'zh-TW': {
      colors: [
        { name: '沉香赭金', hex: '#B6955E' },
        { name: '宣紙米杏', hex: '#D4C2A3' },
      ],
      direction: '東北、西南、本地深耕',
      material: '黃水晶、蜜蠟琥珀、和田玉、手作陶土茶器',
      hours: '辰戌丑未交接時段（07:00–09:00、13:00–15:00 最適合覆盤定案）',
      organ: '脾胃消化、肌肉代謝與作息節律',
      spaceTip: '空間動線宜整齊厚實，桌面擺放陶瓷杯具或天然玉石鎮紙，能顯著穩住心神與聚財氣。',
      habitTip: '三餐定時溫熱飲食、少冰飲生冷，把重要計畫寫成書面清單分步落地。',
      tracks: ['資產管理、空間／房產與實體平台', '顧問諮詢、供應鏈統籌與專案管理', '高信任度會員制／私域長線經營', '建築室內設計、茶器工藝與精品零售'],
    },
    'zh-CN': {
      colors: [
        { name: '沉香赭金', hex: '#B6955E' },
        { name: '宣纸米杏', hex: '#D4C2A3' },
      ],
      direction: '东北、西南、本地深耕',
      material: '黄水晶、蜜蜡琥珀、和田玉、手作陶土茶器',
      hours: '辰戌丑未交接时段（07:00–09:00、13:00–15:00 最适合复盘定案）',
      organ: '脾胃消化、肌肉代谢与作息节律',
      spaceTip: '空间动线宜整齐厚实，桌面摆放陶瓷杯具或天然玉石镇纸，能显著稳住心神与聚财气。',
      habitTip: '三餐定时温热饮食、少冰饮生冷，把重要计划写成书面清单分步落地。',
      tracks: ['资产管理、空间／房产与实体平台', '顾问咨询、供应链统筹与项目管理', '高信任度会员制／私域长线经营', '建筑室内设计、茶器工艺与精品零售'],
    },
    'ja-JP': {
      colors: [
        { name: '黄土金（おうどきん）', hex: '#B6955E' },
        { name: '生成りベージュ', hex: '#D4C2A3' },
      ],
      direction: '南西・北東・地元密着',
      material: 'シトリン・琥珀・天然玉・陶器の器',
      hours: '朝（07:00〜09:00）・午後（13:00〜15:00）',
      organ: '胃腸の調子・冷え対策・生活リズムの安定',
      spaceTip: 'お気に入りの陶器や石のペーパーウェイトをデスクに置くと、集中力と蓄財運が安定します。',
      habitTip: '温かい食事と規則正しい生活リズムを保ち、タスクを紙に書き出して着実に進めるのが吉。',
      tracks: ['資産運用・不動産・空間プロデュース', 'コンサルティング・プロジェクト統括', '信頼重視の会員制・サブスク事業', '建築・インテリア・クラフト小売'],
    },
  },
  metal: {
    'zh-TW': {
      colors: [
        { name: '月白銀灰', hex: '#8E949B' },
        { name: '冷冽霜金', hex: '#C4B79C' },
      ],
      direction: '正西、西北',
      material: '白金／純銀腕錶、白水晶、鈦金屬與俐落線條配飾',
      hours: '申酉時（15:00–19:00 適合決斷簽約、清算整理）',
      organ: '肺與呼吸道、皮膚屏障、鼻咽與自律節奏',
      spaceTip: '保持桌面極簡清爽、定期斷捨離，選用金屬質感檯燈或腕錶能提升決斷力與邊界感。',
      habitTip: '多做深呼吸吐納或力量訓練，學會對無效請求果斷說「不」，減少情緒內耗。',
      tracks: ['金融風控、會計審計與法律合規', '軟體工程、系統架構與精密硬體', '高客單 B2B 談判與商業變革顧問', '珠寶腕錶、美學精品與標準化連鎖'],
    },
    'zh-CN': {
      colors: [
        { name: '月白银灰', hex: '#8E949B' },
        { name: '冷冽霜金', hex: '#C4B79C' },
      ],
      direction: '正西、西北',
      material: '白金／纯银腕表、白水晶、钛金属与利落线条配饰',
      hours: '申酉时（15:00–19:00 适合决断签约、清算整理）',
      organ: '肺与呼吸道、皮肤屏障、鼻咽与自律节奏',
      spaceTip: '保持桌面极简清爽、定期断舍离，选用金属质感台灯或腕表能提升决断力与边界感。',
      habitTip: '多做深呼吸吐纳或力量训练，学会对无效请求果断说「不」，减少情绪内耗。',
      tracks: ['金融风控、会计审计与法律合规', '软件工程、系统架构与精密硬件', '高客单 B2B 谈判与商业变革顾问', '珠宝腕表、美学精品与标准化连锁'],
    },
    'ja-JP': {
      colors: [
        { name: '月白シルバー', hex: '#8E949B' },
        { name: 'シャンパンゴールド', hex: '#C4B79C' },
      ],
      direction: '西・北西',
      material: 'シルバー・プラチナ・腕時計・白水晶',
      hours: '夕方（15:00〜19:00 の決断・契約・整理）',
      organ: '呼吸器・肌ケア・姿勢と規則的な呼吸',
      spaceTip: 'デスク上の不要な物を徹底的に減らし、上質な金属製の文具や時計を身に着けると運気が締まります。',
      habitTip: '筋トレや深い呼吸法を取り入れ、優先順位の低い依頼を明確に断る習慣が開運の鍵です。',
      tracks: ['金融・財務・法務・リスク管理', 'システム設計・エンジニアリング・精密機器', 'B2B交渉・経営改善コンサル', 'ジュエリー・時計・高単価ラグジュアリー'],
    },
  },
  water: {
    'zh-TW': {
      colors: [
        { name: '黛藍墨青', hex: '#3E566B' },
        { name: '玄墨深黑', hex: '#262A30' },
      ],
      direction: '正北、沿海或跨海城市',
      material: '黑曜石、海藍寶、藍寶石、琉璃水景器物',
      hours: '亥子時（21:00–23:00 靈感沉澱與深度閱讀最佳）',
      organ: '腎氣、泌尿內分泌、耳目與睡眠修復',
      spaceTip: '居家北方保持整潔通透，可放玻璃花瓶或加濕器，多接觸海邊、湖畔或溫泉能快速充電。',
      habitTip: '每日補充足夠溫開水、睡前泡腳或冥想 10 分鐘，讓高速運轉的思緒平穩落定。',
      tracks: ['跨境商貿、出海業務與旅遊流通', '互聯網產品、數據策略與 AI 資訊流', '心理諮詢、深度寫作與智庫研究', '飲品美學、物流與資源撮合仲介'],
    },
    'zh-CN': {
      colors: [
        { name: '黛蓝墨青', hex: '#3E566B' },
        { name: '玄墨深黑', hex: '#262A30' },
      ],
      direction: '正北、沿海或跨海城市',
      material: '黑曜石、海蓝宝、蓝宝石、琉璃水景器物',
      hours: '亥子时（21:00–23:00 灵感沉淀与深度阅读最佳）',
      organ: '肾气、泌尿内分泌、耳目与睡眠修复',
      spaceTip: '居家北方保持整洁通透，可放玻璃花瓶或加湿器，多接触海边、湖畔或温泉能快速充电。',
      habitTip: '每日补充足够温开水、睡前泡脚或冥想 10 分钟，让高速运转的思绪平稳落定。',
      tracks: ['跨境商贸、出海业务与旅游流通', '互联网产品、数据策略与 AI 信息流', '心理咨询、深度写作与智库研究', '饮品美学、物流与资源撮合中介'],
    },
    'ja-JP': {
      colors: [
        { name: '藍墨（あいずみ）', hex: '#3E566B' },
        { name: '深黒（ふかくろ）', hex: '#262A30' },
      ],
      direction: '北・海辺や国際都市',
      material: 'アクアマリン・オブシディアン・ガラス器',
      hours: '夜（21:00〜23:00 の着想・リサーチ）',
      organ: '腎・ホルモンバランス・睡眠の質と水分補給',
      spaceTip: '部屋の北側をすっきりと保ち、ガラスの花器や水辺の風景を取り入れると直感が冴えます。',
      habitTip: 'こまめな水分補給と入浴・足湯で身体を温め、思考過多をリセットする時間を作りましょう。',
      tracks: ['越境EC・グローバル商流・トラベル', 'ITプロダクト・データ分析・リサーチ', 'カウンセリング・執筆・企画戦略', '飲料・物流・ビジネスマッチング'],
    },
  },
};

const NOBLE_ZODIAC_BY_GAN: Record<string, Record<Lang, string>> = {
  甲: { 'zh-TW': '牛、羊（天乙貴人）', 'zh-CN': '牛、羊（天乙贵人）', 'ja-JP': '丑（うし）・未（ひつじ）' },
  戊: { 'zh-TW': '牛、羊（天乙貴人）', 'zh-CN': '牛、羊（天乙贵人）', 'ja-JP': '丑（うし）・未（ひつじ）' },
  庚: { 'zh-TW': '牛、羊（天乙貴人）', 'zh-CN': '牛、羊（天乙贵人）', 'ja-JP': '丑（うし）・未（ひつじ）' },
  乙: { 'zh-TW': '鼠、猴（天乙貴人）', 'zh-CN': '鼠、猴（天乙贵人）', 'ja-JP': '子（ねずみ）・申（さる）' },
  己: { 'zh-TW': '鼠、猴（天乙貴人）', 'zh-CN': '鼠、猴（天乙贵人）', 'ja-JP': '子（ねずみ）・申（さる）' },
  丙: { 'zh-TW': '豬、雞（天乙貴人）', 'zh-CN': '猪、鸡（天乙贵人）', 'ja-JP': '亥（いのしし）・酉（とり）' },
  丁: { 'zh-TW': '豬、雞（天乙貴人）', 'zh-CN': '猪、鸡（天乙贵人）', 'ja-JP': '亥（いのしし）・酉（とり）' },
  壬: { 'zh-TW': '兔、蛇（天乙貴人）', 'zh-CN': '兔、蛇（天乙贵人）', 'ja-JP': '卯（うさぎ）・巳（へび）' },
  癸: { 'zh-TW': '兔、蛇（天乙貴人）', 'zh-CN': '兔、蛇（天乙贵人）', 'ja-JP': '卯（うさぎ）・巳（へび）' },
  辛: { 'zh-TW': '馬、虎（天乙貴人）', 'zh-CN': '马、虎（天乙贵人）', 'ja-JP': '午（うま）・寅（とら）' },
};

function findPalace(palaces: ZiweiPalaceData[], keywords: string[]): ZiweiPalaceData | undefined {
  return palaces.find((p) => keywords.some((k) => p.name.includes(k)));
}

function formatPalaceStars(palace: ZiweiPalaceData | undefined, emptyLabel: string): string {
  if (!palace) return emptyLabel;
  if (palace.majorStars.length === 0) return emptyLabel;
  return palace.majorStars
    .map((s) => `${s.name}${s.brightness ? `(${s.brightness})` : ''}${s.mutagen ? `[化${s.mutagen}]` : ''}`)
    .join('、');
}

function findStarPalace(palaces: ZiweiPalaceData[], starName: string, fallback: string, isCN: boolean): string {
  const clean = starName.replace(/^化/, '').trim();
  if (!clean || clean === '—') return fallback;
  const hit = palaces.find(
    (p) =>
      p.majorStars.some((s) => s.name === clean) ||
      p.minorStars.some((s) => s.name === clean)
  );
  return hit ? `${hit.name}（${hit.earthlyBranch}${isCN ? '宫' : '宮'}）` : fallback;
}

export const MONTHLY_SCORE_SPEC = Object.freeze({
  base: 64, min: 40, max: 94,
  ganGood: 8, ganBad: -6, zhiGood: 11, zhiBad: -8,
  dayHe: 6, dayChong: -9, monthHe: 4, monthChong: -6,
  xing: -6, hai: -5,
});

const supportRating = (score: number) => score >= 80 ? 5 : score >= 68 ? 4 : score >= 55 ? 3 : 2;

function evaluateGanZhiSupport(
  gan: string,
  zhi: string,
  dayBranch: string,
  favorable: ElementKey[],
  unfavorable: ElementKey[],
  monthBranch: string
) {
  const gEl = GAN_EL[gan];
  const zEl = ZHI_EL[zhi];
  const ganGood = Boolean(gEl && favorable.includes(gEl));
  const zhiGood = Boolean(zEl && favorable.includes(zEl));
  const ganBad = Boolean(gEl && unfavorable.includes(gEl));
  const zhiBad = Boolean(zEl && unfavorable.includes(zEl));
  const clash = Boolean(dayBranch && LIU_CHONG[dayBranch] === zhi);
  const harmony = Boolean(dayBranch && LIU_HE[dayBranch] === zhi);

  const spec = MONTHLY_SCORE_SPEC;
  const stemPoints = ganGood ? spec.ganGood : ganBad ? spec.ganBad : 0;
  const branchPoints = zhiGood ? spec.zhiGood : zhiBad ? spec.zhiBad : 0;
  const relations: { target: '日支' | '月令'; branch: string; label: string; points: number }[] = [];
  for (const target of ['日支', '月令'] as const) {
    const day = target === '日支';
    const branch = day ? dayBranch : monthBranch;
    if (!branch || !zhi) continue;
    const add = (label: string, points: number) => relations.push({ target, branch, label, points });
    if (LIU_CHONG[branch] === zhi) add('六沖', day ? spec.dayChong : spec.monthChong);
    if (LIU_HE[branch] === zhi) add('六合', day ? spec.dayHe : spec.monthHe);
    const matches = (group: string) => group.includes(branch) && group.includes(zhi);
    if (branch === zhi) {
      if ('辰午酉亥'.includes(branch)) add('自刑', spec.xing);
    } else {
      if (['子卯', '寅巳申', '丑戌未'].some(matches)) add('相刑', spec.xing);
      if (['子未', '丑午', '寅巳', '卯辰', '申亥', '酉戌'].some(matches)) add('六害', spec.hai);
    }
  }
  const raw = MONTHLY_SCORE_SPEC.base + stemPoints + branchPoints + relations.reduce((sum, r) => sum + r.points, 0);
  return {
    score: Math.max(spec.min, Math.min(spec.max, raw)),
    raw, stemPoints, branchPoints, relations,
    clash,
    harmony,
    ganGood,
    zhiGood,
  };
}

function scoreBasis(gan: string, zhi: string, result: ReturnType<typeof evaluateGanZhiSupport>, lang: Lang) {
  const signed = (n: number) => n > 0 ? `+${n}` : String(n);
  const names = EL_LABELS[lang];
  return [
    (lang === 'ja-JP' ? '基準 ' : lang === 'zh-CN' ? '基础分 ' : '基礎分 ') + MONTHLY_SCORE_SPEC.base,
    `${gan}${names[GAN_EL[gan]]} ${signed(result.stemPoints)}`,
    `${zhi}${names[ZHI_EL[zhi]]} ${signed(result.branchPoints)}`,
    ...result.relations.map(({ target, branch, label, points }) =>
      `${target}${branch}·${zhi}${lang === 'zh-CN' ? label.replace('沖', '冲') : label} ${signed(points)}`),
    result.raw !== result.score && `${result.raw} → ${result.score}`,
  ].filter(Boolean).join(' · ');
}

function getAllLiuNian(daYun: DaYunItem[]): LiuNianItem[] {
  const list: LiuNianItem[] = [];
  for (const dy of daYun) {
    for (const ln of dy.liuNian || []) {
      list.push(ln);
    }
  }
  return list;
}

type SimpleMonthItem = LiuNianItem['liuYue'][number];

function buildFallbackMonths(year: number, day: string, lang: Lang): SimpleMonthItem[] {
  const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  const BRANCHES = ['寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥', '子', '丑'];
  const yearStemIdx = (year - 4) % 10;
  // 五虎遁: 甲己丙作首, 乙庚戊为头, 丙辛庚上起, 丁壬壬位流, 戊癸甲好求
  const startStemMap = [2, 4, 6, 8, 0, 2, 4, 6, 8, 0];
  const startStem = startStemMap[(yearStemIdx + 10) % 10] ?? 2;
  return BRANCHES.map((zhi, idx) => {
    const gan = STEMS[(startStem + idx) % 10];
    return {
      ganZhi: `${gan}${zhi}`,
      gan,
      zhi,
      tenGod: getTenGod(day, gan, lang),
      monthLabel: '', jieQiHint: '', zhiTenGod: '', lifeStage: '', selfSeat: '',
      naYin: '', xunKong: '', hiddenStems: [], shenSha: [],
    };
  });
}

export function buildMasterDossier(chart: FullChartResult, lang: Lang): MasterFullDossier {
  const isCN = lang === 'zh-CN';
  const isJP = lang === 'ja-JP';
  const elMap = EL_LABELS[lang];

  const dayMaster = chart.bazi.dayMaster;
  const dmProfile = DAY_MASTER_PROFILES[dayMaster]?.[lang] || DAY_MASTER_PROFILES['甲'][lang];
  const fav: ElementKey[] = chart.bazi.strength.favorableElements;
  const allEls: ElementKey[] = ['wood', 'fire', 'earth', 'metal', 'water'];
  const unfav: ElementKey[] = allEls
    .filter((e) => !fav.includes(e))
    .sort((a, b) => (chart.bazi.strength.weightedScores[b] ?? 0) - (chart.bazi.strength.weightedScores[a] ?? 0))
    .slice(0, 2);
  const primaryFav = fav[0] || chart.bazi.lackingElement;
  const secondaryFav = fav[1] || primaryFav;
  const favText = fav.map((e) => elMap[e]).join('、');
  const unfavText = unfav.map((e) => elMap[e]).join('、');

  const dayPillar = chart.bazi.pillars[2];
  const monthPillar = chart.bazi.pillars[1];
  const hourPillar = chart.bazi.pillars[3];
  const dayBranch = dayPillar.zhi;

  const palaces = isCN ? chart.ziwei.palaces.map(p => ({
    ...p,
    name: p.name.replace(/宮/g, '宫').replace('祿', '禄').replace('財', '财').replace('遷', '迁')
      .replace('僕', '仆').replace('業', '业').replace('徳', '德'),
  })) : chart.ziwei.palaces;
  const emptyStarTxt = isJP ? '空宮（対宮の星を借用）' : isCN ? '借对宫主星' : '借對宮主星';
  const mingPalace = findPalace(palaces, ['命宮', '命宫']) || palaces[chart.ziwei.lifePalaceIndex];
  const bodyPalace = palaces.find((p) => p.isBodyPalace) || mingPalace;
  const careerPalace = findPalace(palaces, ['官祿', '官禄', '事業', '事业']);
  const wealthPalace = findPalace(palaces, ['財帛', '财帛']);
  const propertyPalace = findPalace(palaces, ['田宅']);
  const spousePalace = findPalace(palaces, ['夫妻']);
  const friendsPalace = findPalace(palaces, ['交友', '僕役', '仆役', '奴僕', '奴仆']);
  const fortunePalace = findPalace(palaces, ['福德', '福徳']);
  const healthPalace = findPalace(palaces, ['疾厄']);

  const mingStars = formatPalaceStars(mingPalace, emptyStarTxt);
  const careerStars = formatPalaceStars(careerPalace, emptyStarTxt);
  const wealthStars = formatPalaceStars(wealthPalace, emptyStarTxt);
  const propertyStars = formatPalaceStars(propertyPalace, emptyStarTxt);
  const spouseStars = formatPalaceStars(spousePalace, emptyStarTxt);
  const friendsStars = formatPalaceStars(friendsPalace, emptyStarTxt);
  const fortuneStars = formatPalaceStars(fortunePalace, emptyStarTxt);

  const rarity = evaluateChartRarity(chart, chart.bazi.shenShaFull, lang);
  const topPatterns = rarity.patterns.slice(0, 3);

  const primaryRemedy = ELEMENT_REMEDIES[primaryFav][lang];
  const secondaryRemedy = ELEMENT_REMEDIES[secondaryFav][lang];

  const ownerLabel =
    chart.input.name?.trim() || (isJP ? '命主様' : isCN ? '命主本人' : '命主本人');

  const dossierCode = `TK-${chart.bazi.pillars.map((p) => p.gan).join('')}-${chart.forecasts[0]?.year || 2026}`;

  // Chapter 1: Natal Blueprint
  let interactions = chart.bazi.interactions.slice(0, 4);
  if (!interactions.length) {
    const columns = chart.bazi.pillars.map(({ gan, zhi }, i) => ({
      label: ['年', '月', '日', isCN ? '时' : '時'][i], gan, zhi,
    }));
    const { branchClashes, branchHarmonies } = analyzeGanZhiNotices(columns, lang);
    interactions = [...branchClashes, ...branchHarmonies];
  }
  const interactionList =
    interactions.length > 0
      ? interactions.join('；')
      : isJP
        ? '四柱の地支は大きな衝刑が少なく、気の流れが穏やかに循環する安定型'
        : isCN
          ? '四柱地支少见剧烈刑冲，五行气脉流转相对平顺稳健'
          : '四柱地支少見劇烈刑沖，五行氣脈流轉相對平順穩健';

  const keyShenShaList = chart.bazi.shenShaFull
    .slice(0, 6)
    .map((s) => `${s.name}（${s.pillars.join('·')}）`)
    .join('、');


  const t = (cn: string, tw: string, ja: string) => isJP ? ja : isCN ? cn : tw;
  const natal = { dayMaster, pillars: chart.bazi.pillars, unknownTime: chart.input.unknownTime };
  const mangpai = analyzeMangpaiChart(natal, lang);
  const { primaryWork, binZhu, vaults, tiYong } = mangpai;
  const vaultText = (items: typeof vaults) => items.length
    ? [...new Set(items.map(v => v.summary))].join('、') + '。' : '';
  function signals(transit: MangpaiTransit) {
    const replay = analyzeMangpaiTransit(natal, transit, lang);
    return replay.rootDelta.summary + vaultText(replay.vaultChanges)
      + (primaryWork ? replay.primaryWorkStatus.summary : '');
  }
  const roles = binZhu.guest.map(p => p.gan + p.zhi).join('、') + ' / '
    + binZhu.host.map(p => p.gan + p.zhi).join('、');
  const work = primaryWork ? t('第一主功','第一主功','主な作用') + '「' + primaryWork.title + '」。' + primaryWork.summary : '';
  const body = bodyPalace.name.replace(/[宮宫]?$/, isCN ? '宫' : '宮') + '（' + bodyPalace.earthlyBranch + '）';
  const changes = palaces.flatMap(p => [...p.majorStars, ...p.minorStars]
    .filter(star => star.mutagen).map(star => p.name + '·' + star.name + '化' + star.mutagen)).join('、');
  const initiative = /七[杀殺]|破[军軍]|武曲|太[阳陽]/.test(mingStars)
    ? t('先动手试验，再校正方向','先動手試驗，再校正方向','まず試し、方向を修正する')
    : /天[机機]|巨[门門]|太[阴陰]/.test(mingStars)
      ? t('先核对信息，再选路径','先核對資訊，再選路徑','情報を照合してから道を選ぶ')
      : t('先看各方如何分工','先看各方如何分工','周囲の役割を先に見極める');
  const pillars = natal.pillars.slice(0, natal.unknownTime ? 3 : 4);
  const money = pillars.flatMap(p => [p, ...p.hiddenStems].filter(h => /^[正偏][財财]$/.test(h.tenGod))
    .map(h => p.gan + p.zhi + (h === p ? '透' : isJP ? '蔵' : '藏') + h.gan + h.tenGod));
  const assetPlan = /破[军軍]|七[杀殺]|天[机機]/.test(propertyStars)
    ? t('把搬迁、改造的单次费用与每月固定开支分开估算。','把搬遷、改造的單次費用與每月固定開支分開估算。','移転や改装の一時費用を月々の固定費と分けて見積もりましょう。')
    : t('按年列出住房维护和续约费用，逐月预留。','按年列出住房維護和續約費用，逐月預留。','住居の維持費と更新料を年単位で洗い出し、毎月取り分けましょう。');
  const { strength, dominantElement, lackingElement } = chart.bazi;
  const strain = /天[机機]|巨[门門]|太[阴陰]/.test(fortuneStars)
    ? t('反复比较方案','反覆比較方案','選択肢を何度も比較すること')
    : /天梁|天相|紫微|太[阳陽]/.test(fortuneStars)
      ? t('替别人收尾','替別人收尾','人の仕事まで引き受けること')
      : t('休息时仍在切换任务','休息時仍在切換任務','休憩中も作業を切り替え続けること');
  const reset = {
    wood: t('散步后再列下一步','散步後再列下一步','散歩の後に次の一歩を書く'),
    fire: t('找人当面说清一个卡点','找人當面說清一個卡點','困った点を一つ人に話す'),
    earth: t('固定午休时段','固定午休時段','昼休みの時間を固定する'),
    metal: t('给任务设一个截止点','給任務設一個截止點','作業の終了時刻を決める'),
    water: t('留十分钟关掉消息提醒','留十分鐘關掉訊息提醒','十分間通知を切る'),
  }[lackingElement];
  const pace = strength.level.endsWith('weak') ? t('先减一项负担','先減一項負擔','負担を一つ減らす')
    : strength.level.endsWith('strong') ? t('暂停追加目标','暫停追加目標','目標の追加を控える') : t('交替安排动静','交替安排動靜','活動と休息を交互に取る');

  const chapter1 = {
    dayMasterArchetype: `${dmProfile.title} — ${dmProfile.trait} ${dmProfile.leadership}`,
    strengthVerdict: isJP
      ? `日主「${dayMaster}（${elMap[chart.bazi.dayMasterElement]}）」は「${monthPillar.zhi}月」生まれ、同類勢力は ${chart.bazi.strength.samePartyPct}%（判定：${chart.bazi.strength.levelLabel}）。${chart.bazi.strength.tiaoHouHint}`
      : isCN
        ? `您的日主为「${dayMaster}${elMap[chart.bazi.dayMasterElement]}」，生于「${monthPillar.zhi}月」，同类助力占比 ${chart.bazi.strength.samePartyPct}%（综合判定：${chart.bazi.strength.levelLabel}）。${chart.bazi.strength.tiaoHouHint}`
        : `您的日主為「${dayMaster}${elMap[chart.bazi.dayMasterElement]}」，生於「${monthPillar.zhi}月」，同類助力佔比 ${chart.bazi.strength.samePartyPct}%（綜合判定：${chart.bazi.strength.levelLabel}）。${chart.bazi.strength.tiaoHouHint}`,
    favorableSummary: isJP
      ? `喜用神：【${favText}】。仕事や生活リズムを見直す際に、${favText}の特徴を一つの視点として、ご自身の経験や現実の条件と照らし合わせてみてください。`
      : isCN
        ? `喜用神：【${favText}】。考虑工作方向、合作方式或生活节律时，可把「${favText}」的特点作为参考，结合实际条件和过往经验权衡。`
        : `喜用神：【${favText}】。考慮工作方向、合作方式或生活節律時，可把「${favText}」的特點作為參考，結合實際條件和過往經驗權衡。`,
    unfavorableSummary: t(
      `【${unfavText}】偏重时，可先核对手头的时间与资源，再决定是否增加承诺。`,
      `【${unfavText}】偏重時，可先核對手頭的時間與資源，再決定是否增加承諾。`,
      `【${unfavText}】に偏る時期は、予定を増やす前に時間と手持ちの資源を確かめましょう。`),
    ziweiBodySynthesis: t(
      `命宫【${mingStars}】提示的处事惯性是${initiative}。身宫落在${body}，中后期可观察这一领域如何影响取舍。四柱宾主`,
      `命宮【${mingStars}】提示的處事慣性是${initiative}。身宮落在${body}，中後期可觀察這一領域如何影響取捨。四柱賓主`,
      `命宮【${mingStars}】からは「${initiative}」傾向を読みます。身宮は${body}にあり、中年期以降はこの領域での選択に注目します。四柱の客位と主位`)
      + `（${roles}）。${tiYong.summary}${work}${vaultText(vaults)}` + (changes ? changes + '。' : ''),
    interactionsAndShenSha: isJP
      ? `地支の作用：【${interactionList}】。原局の主要神煞は「${keyShenShaList || '穏健バランス型'}」。吉星は貴人・専門性の追い風として活かし、凶煞は「事前にリスクを察知するセンサー」として契約・人間関係の点検に役立ててください。`
      : isCN
        ? `四柱地支作用关系：【${interactionList}】。原局核心神煞汇聚「${keyShenShaList || '清和稳健之象'}」。神煞本身无绝对好坏：吉神提示您天然自带的贵人通道与灵性天赋；煞星则代表「压力测试器」，越早建立清晰边界与制度防护，越能化煞为权。`
        : `四柱地支作用關係：【${interactionList}】。原局核心神煞匯聚「${keyShenShaList || '清和穩健之象'}」。神煞本身無絕對好壞：吉神提示您天然自帶的貴人通道與靈性天賦；煞星則代表「壓力測試器」，越早建立清晰邊界與制度防護，越能化煞為權。`,
    rarePatternNote: topPatterns[0]?.id !== 'balanced_signature' && topPatterns.length
      ? topPatterns.map(p => p.name + '（' + p.triggerTag + '）').join(isJP ? '、' : '；')
      : isJP ? '特定の格局に当てはまらないため、日主と月令の関係を中心に読みます。'
        : isCN ? '未匹配到特定格局，可先看日主与出生月份的关系。' : '未匹配到特定格局，可先看日主與出生月份的關係。',
  };

  // Chapter 2: Career & Wealth
  const monthGod = monthPillar.tenGod || monthPillar.hiddenStems[0]?.tenGod || '正官';
  const hourGod = hourPillar.tenGod || hourPillar.hiddenStems[0]?.tenGod || '正印';
  const chapter2 = {
    tenGodCareerType: isJP ? `月干「${monthGod}」と時干「${hourGod}」`
      : isCN ? `月干十神「${monthGod}」与时干十神「${hourGod}」` : `月干十神「${monthGod}」與時干十神「${hourGod}」`,
    careerDeep: workReading(dayPillar.gan, monthPillar.gan, hourPillar.gan, lang),
    wealthStructure: wealthPalace ? palaceReading(wealthPalace, 'money', lang) : wealthStars,
    propertyAndAssets: t(`田宅宫【${propertyStars}】，财星分布`, `田宅宮【${propertyStars}】，財星分布`, `田宅宮【${propertyStars}】と財星の配置`)
      + '（' + (money.join('、') || t('所见柱未见财星','所見柱未見財星','確認できる柱にはなし')) + '）。' + assetPlan
      + (money.some(m => m.includes('透')) ? t('以已到账收入核对预算。','以已到帳收入核對預算。','入金済みの額で予算を確認しましょう。')
        : t('未确定的补贴先不计入可用余额。','未確定的補貼先不計入可用餘額。','未確定の補助金は残高から外して考えましょう。')),
    bestTracks: [
      ...primaryRemedy.tracks.slice(0, 3),
      secondaryRemedy.tracks[0] || primaryRemedy.tracks[3],
    ].filter((v, i, a) => Boolean(v) && a.indexOf(v) === i),
    pitfalls: isJP
      ? [
          `忌神「${unfavText}」が過密な業界や、規則ばかり厳しく裁量のない環境での長期消耗`,
          '口約束だけの共同出資・保証人引き受け・感情が揺れている時の衝動的な契約',
        ]
      : isCN
        ? [
            `长期困在忌神「${unfavText}」过重、只拼低价内卷且缺乏自主权的岗位`,
            '抹不开情面的口头合伙、无书面权责划分的分润约定，以及情绪低谷时的盲目加仓',
          ]
        : [
            `長期困在忌神「${unfavText}」過重、只拚低價內捲且缺乏自主權的崗位`,
            '抹不開情面的口頭合夥、無書面權責劃分的分潤約定，以及情緒低谷時的盲目加倉',
          ],
  };

  // Chapter 3: Love & Relationships
  const chapter3 = {
    partnerPortrait: chart.juniorReading.loveRelations,
    ...relationshipReading(dayPillar.gan, dayBranch, dayPillar.hiddenStems[0].gan, lang),
    nobleAllies: isJP
      ? `交友宮は【${friendsStars}】、天乙貴人の干支は「${NOBLE_ZODIAC_BY_GAN[dayMaster]?.[lang] || '丑・未'}」。年上の実務家や異業種の専門家から決定的な紹介を受けやすい運気です。人脈は数より質を重視し、感謝を素早く形にして返すほど次の良縁が連鎖します。`
      : isCN
        ? `紫微交友宫为【${friendsStars}】，本命天乙贵人生肖落在「${NOBLE_ZODIAC_BY_GAN[dayMaster]?.[lang] || '牛、羊'}」。您的真贵人多半是比您年长半辈、或跨领域的务实操盘手，往往一句话或一次引荐就能帮您少走三年弯路。社交宜做减法，把 80% 精力留给能互相成就的核心圈。`
        : `紫微交友宮為【${friendsStars}】，本命天乙貴人生肖落在「${NOBLE_ZODIAC_BY_GAN[dayMaster]?.[lang] || '牛、羊'}」。您的真貴人多半是比您年長半輩、或跨領域的務實操盤手，往往一句話或一次引薦就能幫您少走三年彎路。社交宜做減法，把 80% 精力留給能互相成就的核心圈。`,
  };

  // Chapter 4: Health & Inner Mind
  const chapter4 = {
    tcmOrganFocus: chart.bazi.elementSummary + (isJP
      ? 'この割合から健康状態は判断できません。'
      : isCN ? '这些比例不能用来判断身体状况。' : '這些比例不能用來判斷身體狀況。'),
    innerMindset: t(
      `福德宫【${fortuneStars}】可留意${strain}是否耗神。日主${strength.levelLabel}，${elMap[dominantElement]}相对多、${elMap[lackingElement]}相对少。试着${pace}，再${reset}。`,
      `福德宮【${fortuneStars}】可留意${strain}是否耗神。日主${strength.levelLabel}，${elMap[dominantElement]}相對多、${elMap[lackingElement]}相對少。試著${pace}，再${reset}。`,
      `福徳宮【${fortuneStars}】では、${strain}で疲れが残るかを観察しましょう。日主は${strength.levelLabel}で、${elMap[dominantElement]}が多め、${elMap[lackingElement]}が少なめです。「${pace}」「${reset}」を試しましょう。`),
    energyRecharge: `${primaryRemedy.habitTip} ${primaryRemedy.spaceTip}`,
    watchouts: isJP
      ? [
          `季節の変わり目も睡眠時間を確保しましょう。`,
          `気分転換：${primaryRemedy.direction}の方角への小旅行・散歩で気の流れを刷新`,
          '注意：深夜のスマホ・過度なカフェイン摂取は直感と決断力を鈍らせます',
        ]
      : isCN
        ? [
            `换季与高压期务必优先守住睡眠质量`,
            `快速回血：往「${primaryRemedy.direction}」方向短途出行、或接触喜用色彩与自然环境`,
            '避坑提醒：熬夜叠加过量咖啡因会放大焦虑感，睡前 1 小时尽量远离高频信息流',
          ]
        : [
            `換季與高壓期務必優先守住睡眠品質`,
            `快速回血：往「${primaryRemedy.direction}」方向短途出行、或接觸喜用色彩與自然環境`,
            '避坑提醒：熬夜疊加過量咖啡因會放大焦慮感，睡前 1 小時盡量遠離高頻資訊流',
          ],
  };

  // Chapter 5: 30-Year Macro DaYun Roadmap (Current + Next 2 Decades)
  const curYear = chart.forecasts[0]?.year || new Date().getFullYear();
  const selectedDecades = chart.bazi.daYun.filter(d => d.endYear >= curYear).slice(0, 3);
  const decades: MasterDecadePlan[] = selectedDecades.map(dy => {
    const evalRes = evaluateGanZhiSupport(dy.gan, dy.zhi, dayBranch, fav, unfav, monthPillar.zhi);
    const rating = supportRating(evalRes.score);
    const isCurrent = dy.startYear <= curYear && curYear <= dy.endYear;

    const stanceLabel =
      rating >= 5
        ? isJP
          ? '新しい試み'
          : isCN
            ? '尝试新计划'
            : '嘗試新計畫'
        : rating === 4
          ? isJP
            ? '順風拡大期（拡大）'
            : isCN
              ? '延续已有进展'
              : '延續已有進展'
          : rating === 3
            ? isJP
              ? '転換調整期（構築）'
              : isCN
                ? '练习与调整'
                : '練習與調整'
            : isJP
              ? '鍛錬守成期（守備）'
              : isCN
                ? '为变化留出余地'
                : '為變化留出餘地';

    const headline = isJP
      ? `${dy.ganZhi}大運（${dy.tenGod}／${dy.zhiTenGod}）· ${dy.naYin}`
      : isCN
        ? `${dy.ganZhi}大运（天干${dy.tenGod} · 地支${dy.zhiTenGod}）· ${dy.naYin}`
        : `${dy.ganZhi}大運（天干${dy.tenGod} · 地支${dy.zhiTenGod}）· ${dy.naYin}`;

    const basis = scoreBasis(dy.gan, dy.zhi, evalRes, lang);
    const actionFocus = timelinePrompt(dayMaster, dy.gan, evalRes.clash || rating < 3, lang);

    return {
      ageRange: isJP ? `${dy.startAge}〜${dy.startAge + 9}歳` : isCN ? `${dy.startAge}–${dy.startAge + 9} 岁` : `${dy.startAge}–${dy.startAge + 9} 歲`,
      yearRange: `${dy.startYear}–${dy.endYear}`,
      ganZhi: dy.ganZhi,
      tenGod: dy.tenGod,
      zhiTenGod: dy.zhiTenGod,
      lifeStage: dy.lifeStage,
      naYin: dy.naYin,
      isCurrent,
      rating,
      stanceLabel,
      headline,
      analysis: `${basis} · ${evalRes.score}${isJP ? '点' : '分'}。`
        + `${t('前5年看天干','前5年看天干','前半5年の天干')}${dy.gan}（${dy.tenGod}）。`
        + timelinePrompt(dayMaster, dy.gan, evalRes.stemPoints < 0, lang)
        + `${t('后5年看地支','後5年看地支','後半5年の地支')}${dy.zhi}（${dy.zhiTenGod}）。`
        + (dy.hiddenStems[0] ? timelinePrompt(dayMaster, dy.hiddenStems[0].gan, evalRes.branchPoints < 0, lang) : '')
        + signals({ daYun: dy }),
      actionFocus,
    };
  });

  const current = decades.find(d => d.isCurrent);
  const macroSummary = current
    ? isJP ? `${curYear}年は${current.ganZhi}大運（${current.yearRange}）です。星の数は各大運の干支と日支、喜用五行の関係を表します。`
      : isCN ? `${curYear} 年在${current.ganZhi}大运（${current.yearRange}）内。星级参考每步大运的干支、喜用五行和日支的关系。`
        : `${curYear} 年在${current.ganZhi}大運（${current.yearRange}）內。星級參考每步大運的干支、喜用五行和日支的關係。`
    : decades.length
      ? isJP ? `${curYear}年は立運前です。最初の大運は${decades[0].yearRange}です。`
        : isCN ? `${curYear} 年尚未起运。第一步大运为 ${decades[0].yearRange} 年。` : `${curYear} 年尚未起運。第一步大運為 ${decades[0].yearRange} 年。`
      : isJP ? `${curYear}年は命式の大運表の範囲外です。` : isCN ? `${curYear} 年已超出本盘大运表的范围。` : `${curYear} 年已超出本盤大運表的範圍。`;

  // Chapters 6 & 7: 3-Year Deep Breakdown + Real 12-Month Calendar per Year
  const allLiuNian = getAllLiuNian(chart.bazi.daYun);
  const years: MasterYearDeepReport[] = chart.forecasts.map((f: YearlyForecast) => {
    const yGan = f.ganZhi.charAt(0);
    const yZhi = f.ganZhi.charAt(1);
    const yEval = evaluateGanZhiSupport(yGan, yZhi, dayBranch, fav, unfav, monthPillar.zhi);

    const decade = chart.bazi.daYun.find(d => d.startYear <= f.year && d.endYear >= f.year);
    const timeline = !decade ? '' : isJP ? `${f.year}年は${decade.ganZhi}大運（${decade.startYear}–${decade.endYear}）に当たります。`
      : isCN ? `这一年在${decade.ganZhi}大运（${decade.startYear}–${decade.endYear}）内。`
        : `這一年在${decade.ganZhi}大運（${decade.startYear}–${decade.endYear}）內。`;
    const overall = yEval.score;
    const yearTitle =
      overall >= 84
        ? isJP
          ? '飛躍・収穫の加速年'
          : isCN
            ? '挑一件准备充分的事推进'
            : '挑一件準備充分的事推進'
        : overall >= 74
          ? isJP
            ? '堅実前進・基盤強化年'
            : isCN
              ? '稳步推进，定期回顾'
              : '穩步推進，定期回顧'
          : isJP
            ? '慎重調整・内実研磨年'
            : isCN
              ? '放慢节奏，留出调整时间'
              : '放慢節奏，留出調整時間';

    function contacts(zhi: string, result: typeof yEval, dayOnly = false) {
      const targets = dayOnly ? ['日支'] : ['日支', '月令'];
      return zhi + ' · ' + targets.map(target => {
        const labels = result.relations.filter(r => r.target === target)
          .map(r => isCN ? r.label.replace('沖','冲') : r.label);
        return target + (target === '日支' ? dayBranch : monthPillar.zhi)
          + '（' + (labels.join('、') || t('平顺','平順','特記なし')) + '）';
      }).join('、') + '。';
    }
    const baziTrigger = contacts(yZhi, yEval);

    const sihuaDetails: MasterSihuaDetail[] = f.mutagens.map((m) => {
      const palaceName = findStarPalace(
        palaces,
        m.star,
        isJP ? '未確認' : isCN ? '未确认' : '未確認',
        isCN
      );
      const meaning = palaceReflection(palaceName, m.type, lang);
      return {
        type: m.type,
        star: m.star,
        palaceName,
        meaning,
      };
    });

    const domainScore = (pattern: RegExp, offset: number) => {
      const adjustment = sihuaDetails.reduce((sum, d) => sum + (pattern.test(d.palaceName)
        ? { 祿: 5, 權: 4, 科: 3, 忌: -7 }[d.type] : 0), 0);
      return Math.max(40, Math.min(94, overall + offset + adjustment));
    };
    const job = /官[祿禄]|事[業业]|財帛|财帛|[遷迁]移|命[宮宫]/;
    const career = domainScore(job, yEval.ganGood ? 5 : -2);
    const wealth = domainScore(/[財财]帛|田宅|官[祿禄]/, yEval.zhiGood ? 6 : -3);
    const love = domainScore(/夫妻|交友/, yEval.harmony ? 8 : yEval.clash ? -6 : 2);
    const health = domainScore(/疾厄|福[德徳]/, yEval.clash ? -7 : 3);
    const placement = (d: MasterSihuaDetail) => d.star + '化'
      + (isCN ? d.type.replace('祿','禄').replace('權','权') : isJP ? d.type.replace('祿','禄').replace('權','権') : d.type) + '·' + d.palaceName;
    const poles = sihuaDetails.filter(d => d.type === '祿' || d.type === '忌');
    const axis = poles.map(placement).join('、') + '。';
    const workEffects = sihuaDetails.filter(d => job.test(d.palaceName)).map(d =>
      placement(d) + (isJP ? '。' : '，') + {
        祿: t('向合作方确认可用资源。','向合作方確認可用資源。','協力先に使える資源を確認しましょう。'),
        權: t('接手前写明决策权限。','接手前寫明決策權限。','引き受ける前に決裁権を明記しましょう。'),
        科: t('用一份样稿争取反馈。','用一份樣稿爭取回饋。','試作を見せて意見を求めましょう。'),
        忌: t('逐条核对交付条件，预留返工时间。','逐條核對交付條件，預留返工時間。','納品条件を照合し、修正時間を確保しましょう。'),
      }[d.type]).join('') || t('四化未直接落在官禄、财帛、迁移或命宫，先做小范围试行。','四化未直接落在官祿、財帛、遷移或命宮，先做小範圍試行。','官禄・財帛・遷移・命宮に四化がないため、小規模に試しましょう。');
    const dayRisk = yEval.relations.some(r => r.target === '日支' && r.points < 0);
    const intimacy = poles.find(d => /夫妻/.test(d.palaceName) && d.type === '忌') || poles.find(d => /夫妻/.test(d.palaceName));
    const conversation = dayRisk || intimacy?.type === '忌'
      ? t('遇到改期，先复述对方的顾虑，再商量备选日期。','遇到改期，先複述對方的顧慮，再商量備選日期。','予定変更の際は相手の懸念を言葉にしてから代案を相談しましょう。')
      : yEval.harmony || intimacy
        ? t('试着共同安排一次出行，提前谈好分工。','試著共同安排一次出行，提前談好分工。','二人で外出を計画し、準備の分担を相談しましょう。')
        : t('每周留一次时间，轮流说出一件希望得到的支持。','每週留一次時間，輪流說出一件希望得到的支持。','週に一度、助けてほしいことを一つずつ話しましょう。');
    const matchedLn = allLiuNian.find((ln) => ln.year === f.year);
    const annualTransit = { daYun: decade, liuNian: matchedLn ?? {
      year: f.year, ganZhi: f.ganZhi, gan: yGan, zhi: yZhi, age: f.year - Number(chart.input.date.slice(0, 4)) + 1,
      tenGod: getTenGod(dayMaster, yGan, lang), zhiTenGod: '', lifeStage: '', selfSeat: '',
      naYin: '', xunKong: '', hiddenStems: [], shenSha: [], liuYue: [],
    } };
    const rawMonths: SimpleMonthItem[] =
      matchedLn && matchedLn.liuYue.length === 12 ? matchedLn.liuYue : buildFallbackMonths(f.year, dayMaster, lang);
    const boundaries = monthBoundaries(f.year, lang);

    const seasonalActions: Record<string, string> = {
      寅: t('选一个新想法做首版。','選一個新想法做首版。','新しい案を一つ試作しましょう。'),
      卯: t('请一位同行挑出疑点。','請一位同行挑出疑點。','同業者に疑問点を聞きましょう。'),
      辰: t('清点上季遗留事项。','清點上季遺留事項。','前の四半期の残件を確認しましょう。'),
      巳: t('用实例演示新流程。','用實例演示新流程。','実例で新しい手順を示しましょう。'),
      午: t('核对高峰时段的工作量。','核對高峰時段的工作量。','繁忙時の作業量を確認しましょう。'),
      未: t('对照年初计划删减支线。','對照年初計畫刪減支線。','年初の計画に戻り、余分な作業を減らしましょう。'),
      申: t('把交接步骤写成清单。','把交接步驟寫成清單。','引き継ぎの手順を一覧にしましょう。'),
      酉: t('选一份成果核对验收标准。','選一份成果核對驗收標準。','成果物を一つ選び、検収基準と照合しましょう。'),
      戌: t('为延期事项重排次序。','為延期事項重排次序。','延期した案件の順序を見直しましょう。'),
      亥: t('整理可复用的资料。','整理可重用的資料。','再利用できる資料をまとめましょう。'),
      子: t('留半天回顾年度得失。','留半天回顧年度得失。','半日を取り、一年を振り返りましょう。'),
      丑: t('列出开春前要结清的事项。','列出開春前要結清的事項。','立春までに終えることを書き出しましょう。'),
    };
    const months: MasterMonthTactic[] = rawMonths.map((m, mIdx) => {
      const mEval = evaluateGanZhiSupport(m.gan, m.zhi, dayBranch, fav, unfav, monthPillar.zhi);
      const tier = ({ 5: 'peak', 4: 'good', 3: 'steady', 2: 'caution' } as const)[supportRating(mEval.score)];
      const tierLabel =
        tier === 'peak'
          ? isJP
            ? '追い風'
            : isCN
              ? '重点推进'
              : '重點推進'
          : tier === 'good'
            ? isJP
              ? '順調・前進'
              : isCN
                ? '顺遂推进'
                : '順遂推進'
            : tier === 'steady'
              ? isJP
                ? '平穏・蓄力'
                : isCN
                  ? '平稳蓄力'
                  : '平穩蓄力'
              : isJP
                ? '慎重・守備'
                : isCN
                  ? '预留余地'
                  : '預留餘地';

      const start = boundaries[mIdx];
      const end = boundaries[mIdx + 1];
      const review = mEval.relations.some(r => r.points < 0) || tier === 'caution';
      const focus = `${start.label} · ${m.ganZhi}（${m.tenGod}）。` + contacts(m.zhi, mEval)
        + signals({ liuYue: m })
        + timelinePrompt(dayMaster, m.gan, review, lang) + seasonalActions[m.zhi];
      return {
        monthIndex: mIdx + 1,
        startsAt: start.time,
        endsAt: end.time,
        solarWindow: `${start.label} · ${start.time.slice(0, 10)}`,
        basis: scoreBasis(m.gan, m.zhi, mEval, lang),
        ganZhi: m.ganZhi,
        tenGod: m.tenGod || '',
        tier,
        tierLabel,
        score: mEval.score,
        focus,
      };
    });

    const labelMonth = (m: MasterMonthTactic) => `${m.ganZhi}（${m.solarWindow.split(' · ')[0]}）`;
    const peakMonths = months.filter(m => m.tier === 'peak').map(labelMonth);
    const cautionMonths = months.filter(m => m.tier === 'caution').map(labelMonth);
    const strongest = months.reduce((a, b) => a.score >= b.score ? a : b);
    const lowest = months.reduce((a, b) => a.score <= b.score ? a : b);
    const dos = [
      `${labelMonth(strongest)} · ${strongest.focus}`,
      timelinePrompt(dayMaster, yGan, false, lang),
    ];
    const donts = [
      `${labelMonth(lowest)} · ${timelinePrompt(dayMaster, rawMonths[lowest.monthIndex - 1].gan, true, lang)}`,
      timelinePrompt(dayMaster, yGan, true, lang),
    ];

    return {
      year: f.year,
      ganZhi: f.ganZhi,
      ziweiBranch: f.ziweiBranch,
      overallScore: overall,
      scores: { overall, career, wealth, love, health },
      yearTitle,
      baziTrigger,
      scoreBasis: scoreBasis(yGan, yZhi, yEval, lang),
      fortuneDeep: f.ganZhi + '。' + timeline + baziTrigger + signals(annualTransit) + axis,
      careerDeep: (careerPalace ? palaceReading(careerPalace, 'work', lang) : careerStars)
        + ` ${f.ganZhi} · ${yGan}（${getTenGod(dayMaster, yGan, lang)}）。`
        + timelinePrompt(dayMaster, yGan, career < 60, lang) + workEffects,
      loveDeep: (spousePalace ? palaceReading(spousePalace, 'relationship', lang) : spouseStars)
        + ` ${f.ganZhi} · ` + contacts(yZhi, yEval, true) + axis + conversation,
      adviceDeep: t(
        `以喜用${favText}为参考，${labelMonth(strongest)}前备好样稿，月内约一次评审。${labelMonth(lowest)}少排一项交付，留一周处理变更。`,
        `以喜用${favText}為參考，${labelMonth(strongest)}前備好樣稿，月內約一次評審。${labelMonth(lowest)}少排一項交付，留一週處理變更。`,
        `喜用の${favText}を参考に、${labelMonth(strongest)}までに試作を整え、月内に意見を聞きましょう。${labelMonth(lowest)}は納品を一件減らし、変更に一週間を確保しましょう。`),
      sihuaDetails,
      dos,
      donts,
      months,
      peakMonths,
      cautionMonths,
    };
  });

  // Chapter 8: Actionable Lucky Playbook & Curated 1-on-1 Follow-up Questions
  const luckyKit: MasterLuckyKit = {
    colors: [
      ...primaryRemedy.colors,
      ...(secondaryFav !== primaryFav ? [secondaryRemedy.colors[0]] : []),
    ],
    directions:
      secondaryFav !== primaryFav
        ? `${primaryRemedy.direction}（主）／ ${secondaryRemedy.direction}（輔）`
        : primaryRemedy.direction,
    materials: primaryRemedy.material,
    nobleZodiacs: NOBLE_ZODIAC_BY_GAN[dayMaster]?.[lang] || (isJP ? '丑・未' : '牛、羊'),
    primeHours: primaryRemedy.hours,
    spaceTip: primaryRemedy.spaceTip,
    habitTip: primaryRemedy.habitTip,
  };

  const y0 = years[0];
  const followUpQuestions = isJP
    ? [
        `${y0?.year || curYear}年の「${y0?.sihuaDetails[3]?.star || ''}化忌（${y0?.sihuaDetails[3]?.palaceName || ''}）」を仕事・転職でどう回避すべき？`,
        '大運と流年を合わせて見ると、今の働き方をどう見直せますか？',
        `夫妻宮「${spouseStars}」から見た、私の正縁の出会い方と結婚に適した年は？`,
        `喜用神「${favText}」を活かした引っ越し・都市選びや資産配分の具体案を知りたい`,
        '出生時刻を確かめるために、どの記録を見直せますか？',
      ]
    : isCN
      ? [
          `${y0?.year || curYear}年「${y0?.sihuaDetails[3]?.star || ''}化忌」落在${y0?.sihuaDetails[3]?.palaceName || ''}，我在工作或感情上具体该如何避坑？`,
          '结合大运和流年，我可以怎样调整工作节奏？',
          `看我夫妻宫「${spouseStars}」与日支「${dayBranch}」，我的正缘特征和最旺婚恋的年份月份是何时？`,
          `围绕我的喜用神「${favText}」，在发展城市选择、行业转型和稳健理财上有哪些落地建议？`,
        '我可以用哪些出生记录核对自己的出生时辰？',
        ]
      : [
          `${y0?.year || curYear}年「${y0?.sihuaDetails[3]?.star || ''}化忌」落在${y0?.sihuaDetails[3]?.palaceName || ''}，我在工作或感情上具體該如何避坑？`,
          '結合大運和流年，我可以怎樣調整工作節奏？',
          `看我夫妻宮「${spouseStars}」與日支「${dayBranch}」，我的正緣特徵和最旺婚戀的年份月份是何時？`,
          `圍繞我的喜用神「${favText}」，在發展城市選擇、行業轉型和穩健理財上有哪些落地建議？`,
        '我可以用哪些出生紀錄核對自己的出生時辰？',
        ];

  const closingBlessing = isJP
    ? `命盤は縛る鎖ではなく、潮の満ち引きを知るための海図です。${ownerLabel}の「${dayMaster}」の資質と喜用神「${favText}」の追い風を味方に、これからの三年を穏やかに、そして力強く歩まれますように。`
    : isCN
      ? `命盘从来不是束缚人生的宿命，而是一张帮您看懂潮汐涨落的星辰海图。愿${ownerLabel}以「${dayMaster}」之本心为舵，借喜用「${favText}」之东风，在未来三年顺势而为、进退从容。`
      : `命盤從來不是束縛人生的宿命，而是一張幫您看懂潮汐漲落的星辰海圖。願${ownerLabel}以「${dayMaster}」之本心為舵，借喜用「${favText}」之東風，在未來三年順勢而為、進退從容。`;

  // 6-Axis Destiny Combat Power Radar (pure chart-derived scores)
  const clampStat = (n: number) => Math.max(38, Math.min(96, Math.round(n)));
  const toGrade = (s: number): MasterCombatAxis['grade'] =>
    s >= 91 ? 'S+' : s >= 84 ? 'S' : s >= 77 ? 'A+' : s >= 70 ? 'A' : s >= 62 ? 'B+' : 'B';

  const palaceBrightnessScore = (p: ZiweiPalaceData | undefined): number => {
    if (!p) return 0;
    let pts = 0;
    for (const s of p.majorStars) {
      if (s.brightness === '廟' || s.brightness === '庙') pts += 7;
      else if (s.brightness === '旺') pts += 5;
      else if (s.brightness === '得' || s.brightness === '利') pts += 3;
      else if (s.brightness === '陷') pts -= 4;
      if (s.mutagen === '祿' || s.mutagen === '禄') pts += 6;
      if (s.mutagen === '權' || s.mutagen === '权') pts += 5;
      if (s.mutagen === '科') pts += 4;
      if (s.mutagen === '忌') pts -= 5;
    }
    return pts;
  };

  const strengthDiff = Math.abs(chart.bazi.strength.samePartyPct - 50);
  const auraScore = clampStat(
    62 +
      (strengthDiff <= 12 ? 9 : strengthDiff <= 22 ? 4 : -3) +
      Math.min(12, topPatterns.length * 5) +
      palaceBrightnessScore(mingPalace) * 0.7
  );

  const careerScore = clampStat(
    60 +
      palaceBrightnessScore(careerPalace) +
      (current ? (current.rating - 3) * 4 : 0) +
      (chart.bazi.shenShaFull.some((s) => ['將星', '将星', '文昌', '國印', '国印', '天官'].some((k) => s.name.includes(k))) ? 6 : 0)
  );

  const wealthScore = clampStat(
    59 +
      palaceBrightnessScore(wealthPalace) * 0.9 +
      palaceBrightnessScore(propertyPalace) * 0.5 +
      (chart.bazi.shenShaFull.some((s) => ['祿神', '金輿', '暗祿', '天財'].some((k) => s.name.includes(k))) ? 7 : 0) +
      (years[0] ? (years[0].scores.wealth - MONTHLY_SCORE_SPEC.base) * 0.35 : 0)
  );

  const loveScore = clampStat(
    60 +
      palaceBrightnessScore(spousePalace) * 0.85 +
      (chart.bazi.shenShaFull.some((s) => ['紅鸞', '天喜', '桃花'].some((k) => s.name.includes(k))) ? 7 : 0) -
      (chart.bazi.shenShaFull.some((s) => ['孤辰', '寡宿', '陰差陽錯'].some((k) => s.name.includes(k))) ? 6 : 0) +
      (years[0] ? (years[0].scores.love - MONTHLY_SCORE_SPEC.base) * 0.3 : 0)
  );

  const nobleHits = chart.bazi.shenShaFull.filter((s) =>
    ['天乙', '太極', '天德', '月德', '福星', '三奇', '文昌', '國印'].some((k) => s.name.includes(k))
  ).length;
  const nobleScore = clampStat(
    58 + Math.min(20, nobleHits * 5) + palaceBrightnessScore(friendsPalace) * 0.65
  );

  const zeroElements = (['wood', 'fire', 'earth', 'metal', 'water'] as ElementKey[]).filter(
    (e) => chart.bazi.elementCounts[e] === 0
  ).length;
  const strongStages = chart.bazi.pillars.filter((p) =>
    ['長生', '长生', '臨官', '临官', '建禄', '帝旺', '冠帶', '冠带'].includes(p.lifeStage)
  ).length;
  const resilienceScore = clampStat(
    61 +
      strongStages * 4 -
      zeroElements * 5 +
      palaceBrightnessScore(fortunePalace) * 0.55 +
      palaceBrightnessScore(healthPalace) * 0.35
  );

  const radarAxes: MasterCombatRadar['axes'] = [
    {
      key: 'aura',
      label: isJP ? '格局・器量' : isCN ? '格局气势' : '格局氣勢',
      shortLabel: isJP ? '格局' : '格局',
      score: auraScore,
      grade: toGrade(auraScore),
      basis: isJP
        ? `命宮「${mingStars}」× ${chart.bazi.strength.levelLabel}`
        : isCN
          ? `命宫「${mingStars}」× ${chart.bazi.strength.levelLabel}`
          : `命宮「${mingStars}」× ${chart.bazi.strength.levelLabel}`,
    },
    {
      key: 'career',
      label: isJP ? '事業・突破' : isCN ? '事业爆发' : '事業爆發',
      shortLabel: isJP ? '事業' : isCN ? '事业' : '事業',
      score: careerScore,
      grade: toGrade(careerScore),
      basis: isJP
        ? `官禄宮「${careerStars}」× 月干${monthGod}`
        : isCN
          ? `官禄宫「${careerStars}」× 月干${monthGod}`
          : `官祿宮「${careerStars}」× 月干${monthGod}`,
    },
    {
      key: 'wealth',
      label: isJP ? '財運・蓄財' : isCN ? '聚财守库' : '聚財守庫',
      shortLabel: isJP ? '財運' : isCN ? '财运' : '財運',
      score: wealthScore,
      grade: toGrade(wealthScore),
      basis: isJP
        ? `財帛「${wealthStars}」× 田宅守成`
        : isCN
          ? `财帛「${wealthStars}」× 田宅财库`
          : `財帛「${wealthStars}」× 田宅財庫`,
    },
    {
      key: 'love',
      label: isJP ? '魅力・ご縁' : isCN ? '情感魅力' : '情感魅力',
      shortLabel: isJP ? '魅力' : isCN ? '情感' : '情感',
      score: loveScore,
      grade: toGrade(loveScore),
      basis: isJP
        ? `夫妻宮「${spouseStars}」× 日支${dayBranch}`
        : isCN
          ? `夫妻宫「${spouseStars}」× 日支${dayBranch}`
          : `夫妻宮「${spouseStars}」× 日支${dayBranch}`,
    },
    {
      key: 'noble',
      label: isJP ? '貴人・人脈' : isCN ? '贵人助力' : '貴人助力',
      shortLabel: isJP ? '貴人' : isCN ? '贵人' : '貴人',
      score: nobleScore,
      grade: toGrade(nobleScore),
      basis: isJP
        ? `吉星神煞 ${nobleHits} 座 × 交友宮`
        : isCN
          ? `原局吉贵神煞 ${nobleHits} 座 × 交友宫`
          : `原局吉貴神煞 ${nobleHits} 座 × 交友宮`,
    },
    {
      key: 'resilience',
      label: isJP ? '耐久・回復' : isCN ? '抗压韧性' : '抗壓韌性',
      shortLabel: isJP ? '抗圧' : isCN ? '抗压' : '抗壓',
      score: resilienceScore,
      grade: toGrade(resilienceScore),
      basis: isJP
        ? `福徳宮「${fortuneStars}」× 十二運気`
        : isCN
          ? `福德宫「${fortuneStars}」× 十二长生`
          : `福德宮「${fortuneStars}」× 十二長生`,
    },
  ];

  const sumSix = radarAxes.reduce((acc, a) => acc + a.score, 0);
  const totalScore = Math.round((sumSix / 6) * 10) / 10;
  const sortedAxes = [...radarAxes].sort((a, b) => b.score - a.score);
  const peakAxis = sortedAxes[0];
  const growthAxis = sortedAxes[sortedAxes.length - 1];

  const rankLetter: MasterCombatRadar['rankLetter'] =
    totalScore >= 86
      ? 'SS'
      : totalScore >= 80
        ? 'S'
        : totalScore >= 74
          ? 'A+'
          : totalScore >= 67
            ? 'A'
            : 'B+';

  const rankTitle =
    rankLetter === 'SS'
      ? isJP
        ? '稀世大器・破格の総合力'
        : isCN
          ? '稀世大器 · 满阶统筹格'
          : '稀世大器 · 滿階統籌格'
      : rankLetter === 'S'
        ? isJP
          ? '乗風俊傑・高い突破力'
          : isCN
            ? '乘风俊杰 · 高能破局格'
            : '乘風俊傑 · 高能破局格'
        : rankLetter === 'A+'
          ? isJP
            ? '実力均衡・堅実飛躍格'
            : isCN
              ? '实力均衡 · 稳步跃升格'
              : '實力均衡 · 穩步躍升格'
          : rankLetter === 'A'
            ? isJP
              ? '厚積薄発・複利成長格'
              : isCN
                ? '厚积薄发 · 复利成长格'
                : '厚積薄發 · 複利成長格'
            : isJP
              ? '一点突破・専門特化格'
              : isCN
                ? '单点破局 · 专精深耕格'
                : '單點破局 · 專精深耕格';

  const radarSummary = isJP
    ? `六軸の総合バランスから見ると、最大の武器は「${peakAxis.label}（${peakAxis.score}点・${peakAxis.grade}）」。一方で「${growthAxis.label}（${growthAxis.score}点）」を喜用神「${favText}」の習慣で底上げすると、命盤全体のポテンシャルが一気に噛み合います。`
    : isCN
      ? `六维命格战力中，您的王牌强项落在「${peakAxis.label}（${peakAxis.score} 分 · ${peakAxis.grade} 级）」，这是您最容易拉开差距的杠杆点；若能用喜用神「${favText}」顺势补强「${growthAxis.label}（${growthAxis.score} 分）」，全盘运势上限将显著抬升。`
      : `六維命格戰力中，您的王牌強項落在「${peakAxis.label}（${peakAxis.score} 分 · ${peakAxis.grade} 級）」，這是您最容易拉開差距的槓桿點；若能用喜用神「${favText}」順勢補強「${growthAxis.label}（${growthAxis.score} 分）」，全盤運勢上限將顯著抬升。`;

  const combatRadar: MasterCombatRadar = {
    totalScore,
    powerIndex: sumSix,
    rankLetter,
    rankTitle,
    summary: radarSummary,
    peakAxis,
    growthAxis,
    axes: radarAxes,
  };

  return {
    ownerLabel,
    dossierCode,
    estimatedWords: isJP ? 4200 : 4800,
    combatRadar,
    chapter1,
    chapter2,
    chapter3,
    chapter4,
    chapter5: {
      macroSummary,
      decades,
    },
    chapter6And7: {
      years,
    },
    chapter8: {
      luckyKit,
      closingBlessing,
      followUpQuestions,
    },
  };
}
