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
  score: number; // 55..96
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
      hours: '寅卯時（03:00–07:00 晨起規劃最清醒）',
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
      hours: '寅卯时（03:00–07:00 晨起规划最清醒）',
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
      hours: '早朝（05:00〜07:00 の計画立案）',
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

const SOLAR_MONTH_WINDOWS: Record<Lang, string[]> = {
  'zh-TW': [
    '2月立春–3月初',
    '3月驚蟄–4月初',
    '4月清明–5月初',
    '5月立夏–6月初',
    '6月芒種–7月初',
    '7月小暑–8月初',
    '8月立秋–9月初',
    '9月白露–10月初',
    '10月寒露–11月初',
    '11月立冬–12月初',
    '12月大雪–1月初',
    '1月小寒–2月初',
  ],
  'zh-CN': [
    '2月立春–3月初',
    '3月惊蛰–4月初',
    '4月清明–5月初',
    '5月立夏–6月初',
    '6月芒种–7月初',
    '7月小暑–8月初',
    '8月立秋–9月初',
    '9月白露–10月初',
    '10月寒露–11月初',
    '11月立冬–12月初',
    '12月大雪–1月初',
    '1月小寒–2月初',
  ],
  'ja-JP': [
    '2月立春〜3月初旬',
    '3月啓蟄〜4月初旬',
    '4月清明〜5月初旬',
    '5月立夏〜6月初旬',
    '6月芒種〜7月初旬',
    '7月小暑〜8月初旬',
    '8月立秋〜9月初旬',
    '9月白露〜10月初旬',
    '10月寒露〜11月初旬',
    '11月立冬〜12月初旬',
    '12月大雪〜1月初旬',
    '1月小寒〜2月初旬',
  ],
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

function findStarPalace(palaces: ZiweiPalaceData[], starName: string, fallback: string): string {
  const clean = starName.replace(/^化/, '').trim();
  if (!clean || clean === '—') return fallback;
  const hit = palaces.find(
    (p) =>
      p.majorStars.some((s) => s.name === clean) ||
      p.minorStars.some((s) => s.name === clean)
  );
  return hit ? `${hit.name}（${hit.earthlyBranch}宮）` : fallback;
}

function evaluateGanZhiSupport(
  gan: string,
  zhi: string,
  dayBranch: string,
  favorable: ElementKey[],
  unfavorable: ElementKey[]
): { score: number; clash: boolean; harmony: boolean; ganGood: boolean; zhiGood: boolean } {
  const gEl = GAN_EL[gan];
  const zEl = ZHI_EL[zhi];
  const ganGood = Boolean(gEl && favorable.includes(gEl));
  const zhiGood = Boolean(zEl && favorable.includes(zEl));
  const ganBad = Boolean(gEl && unfavorable.includes(gEl));
  const zhiBad = Boolean(zEl && unfavorable.includes(zEl));
  const clash = Boolean(dayBranch && LIU_CHONG[dayBranch] === zhi);
  const harmony = Boolean(dayBranch && LIU_HE[dayBranch] === zhi);

  let score = 74;
  if (ganGood) score += 8;
  if (zhiGood) score += 11;
  if (ganBad) score -= 6;
  if (zhiBad) score -= 8;
  if (harmony) score += 6;
  if (clash) score -= 9;

  return {
    score: Math.max(54, Math.min(96, score)),
    clash,
    harmony,
    ganGood,
    zhiGood,
  };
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

interface SimpleMonthItem {
  ganZhi: string;
  gan: string;
  zhi: string;
  tenGod: string;
}

function buildFallbackMonths(year: number): SimpleMonthItem[] {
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
      tenGod: '',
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

  const palaces = chart.ziwei.palaces;
  const emptyStarTxt = isJP ? '空宮（対宮の星を借用）' : isCN ? '借对宫主星' : '借對宮主星';
  const mingPalace = findPalace(palaces, ['命宮', '命宫']) || palaces[chart.ziwei.lifePalaceIndex];
  const bodyPalace = palaces.find((p) => p.isBodyPalace) || mingPalace;
  const careerPalace = findPalace(palaces, ['官祿', '官禄', '事業', '事业']);
  const wealthPalace = findPalace(palaces, ['財帛', '财帛']);
  const propertyPalace = findPalace(palaces, ['田宅']);
  const spousePalace = findPalace(palaces, ['夫妻']);
  const friendsPalace = findPalace(palaces, ['交友', '僕役', '仆役', '奴僕']);
  const fortunePalace = findPalace(palaces, ['福德', '福徳']);
  const healthPalace = findPalace(palaces, ['疾厄']);

  const mingStars = formatPalaceStars(mingPalace, emptyStarTxt);
  const careerStars = formatPalaceStars(careerPalace, emptyStarTxt);
  const wealthStars = formatPalaceStars(wealthPalace, emptyStarTxt);
  const propertyStars = formatPalaceStars(propertyPalace, emptyStarTxt);
  const spouseStars = formatPalaceStars(spousePalace, emptyStarTxt);
  const friendsStars = formatPalaceStars(friendsPalace, emptyStarTxt);
  const fortuneStars = formatPalaceStars(fortunePalace, emptyStarTxt);
  const healthStars = formatPalaceStars(healthPalace, emptyStarTxt);

  const rarity = evaluateChartRarity(chart, chart.bazi.shenShaFull, lang);
  const topPatterns = rarity.patterns.slice(0, 3);

  const primaryRemedy = ELEMENT_REMEDIES[primaryFav][lang];
  const secondaryRemedy = ELEMENT_REMEDIES[secondaryFav][lang];
  const lackingRemedy = ELEMENT_REMEDIES[chart.bazi.lackingElement][lang];
  const dominantRemedy = ELEMENT_REMEDIES[chart.bazi.dominantElement][lang];

  const ownerLabel =
    chart.input.name?.trim() || (isJP ? '命主様' : isCN ? '命主本人' : '命主本人');

  const dossierCode = `TK-${chart.bazi.pillars.map((p) => p.gan).join('')}-${chart.forecasts[0]?.year || 2026}`;

  // Chapter 1: Natal Blueprint
  const interactionList =
    chart.bazi.interactions.length > 0
      ? chart.bazi.interactions.slice(0, 4).join('；')
      : isJP
        ? '四柱の地支は大きな衝刑が少なく、気の流れが穏やかに循環する安定型'
        : isCN
          ? '四柱地支少见剧烈刑冲，五行气脉流转相对平顺稳健'
          : '四柱地支少見劇烈刑沖，五行氣脈流轉相對平順穩健';

  const keyShenShaList = chart.bazi.shenShaFull
    .slice(0, 6)
    .map((s) => `${s.name}（${s.pillars.join('·')}）`)
    .join('、');

  const chapter1 = {
    dayMasterArchetype: `${dmProfile.title} — ${dmProfile.trait} ${dmProfile.leadership}`,
    strengthVerdict: isJP
      ? `日主「${dayMaster}（${elMap[chart.bazi.dayMasterElement]}）」は「${monthPillar.zhi}月」生まれ、同類勢力は ${chart.bazi.strength.samePartyPct}%（判定：${chart.bazi.strength.levelLabel}）。${chart.bazi.strength.tiaoHouHint}`
      : isCN
        ? `您的日主为「${dayMaster}${elMap[chart.bazi.dayMasterElement]}」，生于「${monthPillar.zhi}月」，同类助力占比 ${chart.bazi.strength.samePartyPct}%（综合判定：${chart.bazi.strength.levelLabel}）。${chart.bazi.strength.tiaoHouHint}`
        : `您的日主為「${dayMaster}${elMap[chart.bazi.dayMasterElement]}」，生於「${monthPillar.zhi}月」，同類助力佔比 ${chart.bazi.strength.samePartyPct}%（綜合判定：${chart.bazi.strength.levelLabel}）。${chart.bazi.strength.tiaoHouHint}`,
    favorableSummary: isJP
      ? `喜用神（命盤を整える薬）：【${favText}】。人生の分岐点で「${favText}」の要素を持つ業界・人脈・方角・色彩を選ぶほど、無理なく追い風に乗れます。`
      : isCN
        ? `喜用神（全盘最得力的药方）：【${favText}】。凡是在重要决策中贴近「${favText}」属性的城市方位、赛道行业、合作伙伴与生活节律，往往事半功倍、逢凶化吉。`
        : `喜用神（全盤最得力的藥方）：【${favText}】。凡是在重要決策中貼近「${favText}」屬性的城市方位、賽道行業、合作夥伴與生活節律，往往事半功倍、逢凶化吉。`,
    unfavorableSummary: isJP
      ? `忌神（エネルギーを消耗させやすい要素）：【${unfavText}】。この気が強まる年や環境では、勢い任せの拡大や感情的な対立を避け、守りと検証を優先するのが鉄則です。`
      : isCN
        ? `忌仇神（容易引发内耗与失衡的病灶）：【${unfavText}】。当流年或环境叠加过重的「${unfavText}」气场时，容易出现判断偏执、精力透支或无谓破财，宜以守代攻。`
        : `忌仇神（容易引發內耗與失衡的病灶）：【${unfavText}】。當流年或環境疊加過重的「${unfavText}」氣場時，容易出現判斷偏執、精力透支或無謂破財，宜以守代攻。`,
    ziweiBodySynthesis: isJP
      ? `紫微斗数は「${chart.ziwei.fiveElementsClass}」、命主「${chart.ziwei.soul}」・身主「${chart.ziwei.body}」。命宮に【${mingStars}】が坐し、35歳以降の後天運を司る身宮は「${bodyPalace?.name || '命宮'}（${bodyPalace?.earthlyBranch || ''}宮）」に落宮します。前半生は命宮の直感と推進力で道を拓き、中盤以降は身宮の領域に腰を据えるほど長期的な名声と資産が定着します。`
      : isCN
        ? `紫微命盘为「${chart.ziwei.fiveElementsClass}」，命主「${chart.ziwei.soul}」、身主「${chart.ziwei.body}」。先天命宫坐守【${mingStars}】，而主宰 35 岁后人生重心的「身宫」落入【${bodyPalace?.name || '命宫'}（${bodyPalace?.earthlyBranch || ''}宫）】。这意味着您前半生靠本能天赋与格局视野打开局面，中后期越能把精力聚焦在「${bodyPalace?.name || '命宫'}」对应的现实经营上，越能完成阶层与口碑的稳步跃迁。`
        : `紫微命盤為「${chart.ziwei.fiveElementsClass}」，命主「${chart.ziwei.soul}」、身主「${chart.ziwei.body}」。先天命宮坐守【${mingStars}】，而主宰 35 歲後人生重心的「身宮」落入【${bodyPalace?.name || '命宮'}（${bodyPalace?.earthlyBranch || ''}宮）】。這意味著您前半生靠本能天賦與格局視野打開局面，中後期越能把精力聚焦在「${bodyPalace?.name || '命宮'}」對應的現實經營上，越能完成階層與口碑的穩步躍遷。`,
    interactionsAndShenSha: isJP
      ? `地支の作用：【${interactionList}】。原局の主要神煞は「${keyShenShaList || '穏健バランス型'}」。吉星は貴人・専門性の追い風として活かし、凶煞は「事前にリスクを察知するセンサー」として契約・人間関係の点検に役立ててください。`
      : isCN
        ? `四柱地支作用关系：【${interactionList}】。原局核心神煞汇聚「${keyShenShaList || '清和稳健之象'}」。神煞本身无绝对好坏：吉神提示您天然自带的贵人通道与灵性天赋；煞星则代表「压力测试器」，越早建立清晰边界与制度防护，越能化煞为权。`
        : `四柱地支作用關係：【${interactionList}】。原局核心神煞匯聚「${keyShenShaList || '清和穩健之象'}」。神煞本身無絕對好壞：吉神提示您天然自帶的貴人通道與靈性天賦；煞星則代表「壓力測試器」，越早建立清晰邊界與制度防護，越能化煞為權。`,
    rarePatternNote:
      topPatterns.length > 0
        ? isJP
          ? `本命盤には古典希少格【${topPatterns.map((p) => p.name).join('・')}】が成立しています（全体上位約 ${rarity.overallPercentileTop}% 相当）。通常より大きな振れ幅と才能のピークを持ちやすいため、小さな成功で満足せず長期ブランドを育てる戦略が最も報われます。`
          : isCN
            ? `本命盘触发古籍稀有格局【${topPatterns.map((p) => p.name).join('、')}】（综合稀缺度约前 ${rarity.overallPercentileTop}%）。稀有格局往往对应更高的天花板与更鲜明的个人风格，切忌用平庸标准自我设限，走「高辨识度专业路线」收益最大。`
            : `本命盤觸發古籍稀有格局【${topPatterns.map((p) => p.name).join('、')}】（綜合稀缺度約前 ${rarity.overallPercentileTop}%）。稀有格局往往對應更高的天花板與更鮮明的個人風格，切忌用平庸標準自我設限，走「高辨識度專業路線」收益最大。`
        : isJP
          ? '本命盤は極端な偏りが少ない「中庸調和型」。一発勝負の投機よりも、複利で効く専門スキルと信用資産を積み上げるほど後半生で大きく差がつきます。'
          : isCN
            ? '本命盘属于难得的「中庸平衡型」格局，少大起大落之险。比起高风险赌博，您的财富与成就最吃「复利效应」——选对一条喜用赛道深耕 3–5 年，后劲远超常人。'
            : '本命盤屬於難得的「中庸平衡型」格局，少大起大落之險。比起高風險賭博，您的財富與成就最吃「複利效應」——選對一條喜用賽道深耕 3–5 年，後勁遠超常人。',
  };

  // Chapter 2: Career & Wealth
  const monthGod = monthPillar.tenGod || monthPillar.hiddenStems[0]?.tenGod || '正官';
  const hourGod = hourPillar.tenGod || hourPillar.hiddenStems[0]?.tenGod || '正印';
  const chapter2 = {
    tenGodCareerType: isJP
      ? `月柱「${monthGod}」× 時柱「${hourGod}」の十神構造`
      : isCN
        ? `月令主气「${monthGod}」× 时柱归宿「${hourGod}」双轴驱动`
        : `月令主氣「${monthGod}」× 時柱歸宿「${hourGod}」雙軸驅動`,
    careerDeep: isJP
      ? `紫微官禄宮に【${careerStars}】が入り、八字では月柱「${monthGod}」が社会での立ち位置を、時柱「${hourGod}」が晩年・独立後の成果を形作ります。あなたの強みは「専門性の言語化」と「信頼を軸にした高単価化」。単なる労働時間の切り売りから抜け出し、自分の知見を仕組み・商品・チームへと転換するほど収入上限が大きく開きます。`
      : isCN
        ? `紫微官禄宫落入【${careerStars}】，配合八字月柱「${monthGod}」（事业主舞台）与时柱「${hourGod}」（中晚年成果与副业归宿），说明您天生不适合纯靠体力内卷。您的事业爆发点在于把个人洞察与专业方法「产品化、高客单化、口碑化」——前期借大平台或强资源完成积累，中后期逐步掌握独立定价权与主控权。`
        : `紫微官祿宮落入【${careerStars}】，配合八字月柱「${monthGod}」（事業主舞台）與時柱「${hourGod}」（中晚年成果與副業歸宿），說明您天生不適合純靠體力內捲。您的事業爆發點在於把個人洞察與專業方法「產品化、高客單化、口碑化」——前期借大平台或強資源完成累積，中後期逐步掌握獨立定價權與主控權。`,
    wealthStructure: isJP
      ? `財帛宮は【${wealthStars}】。稼ぐ力（キャッシュフロー）の鍵は、喜用神「${favText}」の分野で「継続課金・リピート紹介・専門報酬」を柱にすること。高レバレッジな短期投機や曖昧な口約束の共同投資は避け、必ず契約書と損切りラインを先に決めてください。`
      : isCN
        ? `紫微财帛宫坐守【${wealthStars}】，指向您的核心生财模式偏向「专业溢价 + 长期复购 + 关键窗口期跃升」。财务策略上宜采取「70% 稳健主业与复利现金流 + 20% 贴近喜用（${favText}）的成长型项目 + 10% 机动储备」，切忌因人情面子盲目担保或重仓自己看不懂的高波动标的。`
        : `紫微財帛宮坐守【${wealthStars}】，指向您的核心生財模式偏向「專業溢價 + 長期復購 + 關鍵窗口期躍升」。財務策略上宜採取「70% 穩健主業與複利現金流 + 20% 貼近喜用（${favText}）的成長型項目 + 10% 機動儲備」，切忌因人情面子盲目擔保或重倉自己看不懂的高波動標的。`,
    propertyAndAssets: isJP
      ? `田宅宮は【${propertyStars}】。資産形成と住環境の相性が直結するタイプです。居住空間が整うほど金運が安定しやすく、中長期では実物資産・現金余力・信用枠のバランスを重視することで揺るがない財庫を築けます。`
      : isCN
        ? `紫微田宅宫为【${propertyStars}】，代表您的「财库守成力」与居住/办公环境高度共振。越是把生活空间整理得明亮有序、减少无谓消费漏水，存款留存率越高；置业与大额固定资产配置宜选在自身喜用大运或流年化禄年份出手。`
        : `紫微田宅宮為【${propertyStars}】，代表您的「財庫守成力」與居住/辦公環境高度共振。越是把生活空間整理得明亮有序、減少無謂消費漏水，存款留存率越高；置業與大額固定資產配置宜選在自身喜用大運或流年化祿年份出手。`,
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
  const dayZhiGod = dayPillar.hiddenStems[0]?.tenGod || '比肩';
  const hasPeachOrSolitary = chart.bazi.shenShaFull.some((s) =>
    ['桃花', '紅鸞', '天喜', '孤辰', '寡宿', '陰差陽錯', '紅艷'].some((k) => s.name.includes(k))
  );
  const chapter3 = {
    partnerPortrait: isJP
      ? `八字の日支（配偶者宮）は「${dayBranch}（${dayZhiGod}）」、紫微夫妻宮は【${spouseStars}】。あなたが本質的に惹かれるのは、表面的な条件だけでなく「会話のテンポ・知的な刺激・精神的な誠実さ」を共有できる相手です。パートナーは自分の軸をしっかり持ち、いざという時に現実面でも支え合えるタイプと縁が深くなります。`
      : isCN
        ? `八字日支（夫妻宫）坐「${dayBranch}（主气：${dayZhiGod}）」，紫微夫妻宫坐守【${spouseStars}】。您真正能长久走下去的伴侣，绝不是只会说甜言蜜语的人，而是「情绪稳定、思维同频、有独立精神世界，又能在现实分工里与你并肩作战」的实力派。外表气质往往偏清爽有辨识度，相处中重质感与分寸感。`
        : `八字日支（夫妻宮）坐「${dayBranch}（主氣：${dayZhiGod}）」，紫微夫妻宮坐守【${spouseStars}】。您真正能長久走下去的伴侶，絕不是只會說甜言蜜語的人，而是「情緒穩定、思維同頻、有獨立精神世界，又能在現實分工裡與你並肩作戰」的實力派。外表氣質往往偏清爽有辨識度，相處中重質感與分寸感。`,
    relationshipDynamics: isJP
      ? `恋愛・結婚では「察してほしい」と心の中で抱え込むほどすれ違いが起きやすい傾向があります。${hasPeachOrSolitary ? '命盤に感情面の星煞が強く働くため、出会い自体は豊富でも「心地よい距離感」を保てる相手を見極めることが大切です。' : '大きな波乱は少なく、共通の目標や生活リズムを一緒に設計するほど深い信頼へ育ちます。'}`
      : isCN
        ? `您在亲密关系里最容易出现的卡点，往往不是「不够爱」，而是「在心里默默打分、期待对方自己读懂」。${hasPeachOrSolitary ? '原局自带显著情感星煞，代表您的异性缘与情绪感受力都高于常人，切忌因一时寂寞或救赎心态开启消耗型关系。' : '原局情感底色偏重长久与踏实，只要建立透明的沟通节奏，婚恋后劲极佳。'}`
        : `您在親密關係裡最容易出現的卡點，往往不是「不夠愛」，而是「在心裡默默打分、期待對方自己讀懂」。${hasPeachOrSolitary ? '原局自帶顯著情感星煞，代表您的異性緣與情緒感受力都高於常人，切忌因一時寂寞或救贖心態開啟消耗型關係。' : '原局情感底色偏重長久與踏實，只要建立透明的溝通節奏，婚戀後勁極佳。'}`,
    marriageAdvice: isJP
      ? '単身の方は、学びの場・専門コミュニティ・旅行先など「自分の世界を広げている時」に良縁が訪れやすい配置です。パートナーがいる方は、月に一度は家事・お金・将来の話を落ち着いたカフェなどで丁寧にすり合わせると愛が長続きします。'
      : isCN
        ? '单身者催旺正缘的关键不在盲目相亲，而在于多出入「高能量专业圈层、跨城交流或兴趣沙龙」，在您专注发光的时候最容易吸引高质量桃花；有伴者宜在财务透明、家庭分工与个人独处空间三件事上达成共识，感情会成为您向外打拼最稳的底气。'
        : '單身者催旺正緣的關鍵不在盲目相親，而在於多出入「高能量專業圈層、跨城交流或興趣沙龍」，在您專注發光的時候最容易吸引高品質桃花；有伴者宜在財務透明、家庭分工與個人獨處空間三件事上達成共識，感情會成為您向外打拚最穩的底氣。',
    nobleAllies: isJP
      ? `交友宮は【${friendsStars}】、天乙貴人の干支は「${NOBLE_ZODIAC_BY_GAN[dayMaster]?.[lang] || '丑・未'}」。年上の実務家や異業種の専門家から決定的な紹介を受けやすい運気です。人脈は数より質を重視し、感謝を素早く形にして返すほど次の良縁が連鎖します。`
      : isCN
        ? `紫微交友宫为【${friendsStars}】，本命天乙贵人生肖落在「${NOBLE_ZODIAC_BY_GAN[dayMaster]?.[lang] || '牛、羊'}」。您的真贵人多半是比您年长半辈、或跨领域的务实操盘手，往往一句话或一次引荐就能帮您少走三年弯路。社交宜做减法，把 80% 精力留给能互相成就的核心圈。`
        : `紫微交友宮為【${friendsStars}】，本命天乙貴人生肖落在「${NOBLE_ZODIAC_BY_GAN[dayMaster]?.[lang] || '牛、羊'}」。您的真貴人多半是比您年長半輩、或跨領域的務實操盤手，往往一句話或一次引薦就能幫您少走三年彎路。社交宜做減法，把 80% 精力留給能互相成就的核心圈。`,
  };

  // Chapter 4: Health & Inner Mind
  const chapter4 = {
    tcmOrganFocus: isJP
      ? `五行バランスでは「${elMap[chart.bazi.dominantElement]}」が最も強く（${chart.bazi.elementPercents[chart.bazi.dominantElement]}%）、「${elMap[chart.bazi.lackingElement]}」が最も控えめ（${chart.bazi.elementPercents[chart.bazi.lackingElement]}%）。東洋の養生観では、不足しやすい「${lackingRemedy.organ}」のケアと、過剰になりやすい「${dominantRemedy.organ}」の緊張緩和を両立させるのが体調維持の要です。`
      : isCN
        ? `从原局五行能量分布来看，「${elMap[chart.bazi.dominantElement]}」偏旺（占比 ${chart.bazi.elementPercents[chart.bazi.dominantElement]}%），「${elMap[chart.bazi.lackingElement]}」最弱（占比 ${chart.bazi.elementPercents[chart.bazi.lackingElement]}%）。按传统五行脏腑对应，日常养护应重点补养偏弱的「${lackingRemedy.organ}」，同时为偏旺的「${dominantRemedy.organ}」适度泄压，做到寒暖平衡。`
        : `從原局五行能量分佈來看，「${elMap[chart.bazi.dominantElement]}」偏旺（佔比 ${chart.bazi.elementPercents[chart.bazi.dominantElement]}%），「${elMap[chart.bazi.lackingElement]}」最弱（佔比 ${chart.bazi.elementPercents[chart.bazi.lackingElement]}%）。按傳統五行臟腑對應，日常養護應重點補養偏弱的「${lackingRemedy.organ}」，同時為偏旺的「${dominantRemedy.organ}」適度洩壓，做到寒暖平衡。`,
    innerMindset: isJP
      ? `紫微福徳宮は【${fortuneStars}】、疾厄宮は【${healthStars}】。外からは落ち着いて見えても、頭の中では常に複数のシナリオを同時計算しやすく、知らず知らずのうちに脳疲労が溜まりやすい気質です。`
      : isCN
        ? `紫微福德宫坐【${fortuneStars}】，疾厄宫坐【${healthStars}】。福德宫决定您的精神底色与抗压恢复方式：您表面从容理性，内心却容易因为「想把每一件事都做到最好」而默默紧绷，最怕长期缺乏高质量独处导致的隐性透支。`
        : `紫微福德宮坐【${fortuneStars}】，疾厄宮坐【${healthStars}】。福德宮決定您的精神底色與抗壓恢復方式：您表面從容理性，內心卻容易因為「想把每一件事都做到最好」而默默緊繃，最怕長期缺乏高品質獨處導致的隱性透支。`,
    energyRecharge: `${primaryRemedy.habitTip} ${primaryRemedy.spaceTip}`,
    watchouts: isJP
      ? [
          `ケア重点：${lackingRemedy.organ}（季節の変わり目は睡眠時間を優先確保）`,
          `気分転換：${primaryRemedy.direction}の方角への小旅行・散歩で気の流れを刷新`,
          '注意：深夜のスマホ・過度なカフェイン摂取は直感と決断力を鈍らせます',
        ]
      : isCN
        ? [
            `重点留心：${lackingRemedy.organ}，换季与高压期务必优先守住睡眠质量`,
            `快速回血：往「${primaryRemedy.direction}」方向短途出行、或接触喜用色彩与自然环境`,
            '避坑提醒：熬夜叠加过量咖啡因会放大焦虑感，睡前 1 小时尽量远离高频信息流',
          ]
        : [
            `重點留心：${lackingRemedy.organ}，換季與高壓期務必優先守住睡眠品質`,
            `快速回血：往「${primaryRemedy.direction}」方向短途出行、或接觸喜用色彩與自然環境`,
            '避坑提醒：熬夜疊加過量咖啡因會放大焦慮感，睡前 1 小時盡量遠離高頻資訊流',
          ],
  };

  // Chapter 5: 30-Year Macro DaYun Roadmap (Current + Next 2 Decades)
  const curYear = chart.forecasts[0]?.year || new Date().getFullYear();
  const curDaYunIdx = Math.max(
    0,
    chart.bazi.daYun.findIndex((d) => curYear >= d.startYear && curYear <= d.endYear)
  );
  const selectedDecades = chart.bazi.daYun.slice(curDaYunIdx, curDaYunIdx + 3);

  const decades: MasterDecadePlan[] = selectedDecades.map((dy, i) => {
    const evalRes = evaluateGanZhiSupport(dy.gan, dy.zhi, dayBranch, fav, unfav);
    const rating = evalRes.score >= 86 ? 5 : evalRes.score >= 78 ? 4 : evalRes.score >= 68 ? 3 : 2;
    const isCurrent = i === 0;

    const stanceLabel =
      rating >= 5
        ? isJP
          ? '黄金上昇期（攻勢）'
          : isCN
            ? '黄金乘势期（主动进攻）'
            : '黃金乘勢期（主動進攻）'
        : rating === 4
          ? isJP
            ? '順風拡大期（拡大）'
            : isCN
              ? '顺风进阶期（稳步放大）'
              : '順風進階期（穩步放大）'
          : rating === 3
            ? isJP
              ? '転換調整期（構築）'
              : isCN
                ? '蓄势转型期（精耕筑底）'
                : '蓄勢轉型期（精耕築底）'
            : isJP
              ? '鍛錬守成期（守備）'
              : isCN
                ? '磨砺守成期（控险修内功）'
                : '磨礪守成期（控險修內功）';

    const headline = isJP
      ? `${dy.ganZhi}大運（${dy.tenGod}／${dy.zhiTenGod}）· ${dy.naYin}`
      : isCN
        ? `${dy.ganZhi}大运（天干${dy.tenGod} · 地支${dy.zhiTenGod}）· ${dy.naYin}`
        : `${dy.ganZhi}大運（天干${dy.tenGod} · 地支${dy.zhiTenGod}）· ${dy.naYin}`;

    const clashNote = evalRes.clash
      ? isJP
        ? '大運地支が日支と相衝するため、拠点変更・転機・人間関係の入れ替わりが起きやすい十年です。変化を恐れず主体的に環境を刷新すると吉。'
        : isCN
          ? '此步大运地支引动日支相冲，代表生活城市、感情结构或事业跑道容易出现主动或被动的大换血，顺势升级比死守旧格局更有利。'
          : '此步大運地支引動日支相沖，代表生活城市、感情結構或事業跑道容易出現主動或被動的大換血，順勢升級比死守舊格局更有利。'
      : evalRes.harmony
        ? isJP
          ? '大運地支が日支と六合し、家庭・パートナー・提携先からの強力なバックアップを得やすい好運期です。'
          : isCN
            ? '此步大运地支与日支形成六合，贵人粘性与合作默契度明显增强，非常利于组建核心团队、成家立业或签下长周期大单。'
            : '此步大運地支與日支形成六合，貴人黏性與合作默契度明顯增強，非常利於組建核心團隊、成家立業或簽下長週期大單。'
        : isJP
          ? `大運「${dy.ganZhi}」は十二運で「${dy.lifeStage}」にあたり、${evalRes.ganGood || evalRes.zhiGood ? `喜用神「${favText}」を力強く後押しするため努力が倍以上の成果へ結びつきます。` : '外へ広げるよりも専門性の深掘り・仕組み化・信頼資産の蓄積に力を注ぐことで次の飛躍を準備できます。'}`
          : isCN
            ? `本步大运十二长生落「${dy.lifeStage}」，${evalRes.ganGood || evalRes.zhiGood ? `运程五行精准补入原局喜用「${favText}」，属于人生难得的顺水行舟期，敢于抬高目标与扩大合作半径，回报率极高。` : `运程节奏偏重历练与结构重塑，适合把重心放在打磨核心壁垒、收拢现金流与筛选真贵人，避免盲目加杠杆。`}`
            : `本步大運十二長生落「${dy.lifeStage}」，${evalRes.ganGood || evalRes.zhiGood ? `運程五行精準補入原局喜用「${favText}」，屬於人生難得的順水行舟期，敢於抬高目標與擴大合作半徑，回報率極高。` : `運程節奏偏重歷練與結構重塑，適合把重心放在打磨核心壁壘、收攏現金流與篩選真貴人，避免盲目加槓桿。`}`;

    const actionFocus =
      rating >= 4
        ? isJP
          ? '戦略指針：専門ブランド化・収入源の複線化・重要ポストや独立への挑戦を前倒しで実行。'
          : isCN
            ? '十年核心动作：放大个人 IP 与议价权，抓紧布局长期资产与核心合作，把好运兑现成看得见的护城河。'
            : '十年核心動作：放大個人 IP 與議價權，抓緊佈局長期資產與核心合作，把好運兌現成看得見的護城河。'
        : isJP
          ? '戦略指針：固定費と人間関係の棚卸し、資格・スキル投資、健康とキャッシュ余力の確保を最優先。'
          : isCN
            ? '十年核心动作：守住现金流与身心节律，深耕一门不可替代的硬核手艺，静待流年喜用窗口精准出击。'
            : '十年核心動作：守住現金流與身心節律，深耕一門不可替代的硬核手藝，靜待流年喜用窗口精準出擊。';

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
      analysis: clashNote,
      actionFocus,
    };
  });

  const macroSummary = isJP
    ? `現在の大運は「${decades[0]?.ganZhi || ''}（${decades[0]?.ageRange || ''}）」、続く30年間の大局は「先見の布石 → 構造の確立 → 信用資産の収穫」というリズムで展開します。大運は季節（天候）、流年は月ごとの風向きです。大運の追い風・向かい風を見極めて攻守を切り替えることが人生戦略の要となります。`
    : isCN
      ? `大运管十年大气候，流年管一年具体事。您当下正行「${decades[0]?.ganZhi || ''}大运（${decades[0]?.ageRange || ''}）」，以下为您拆解当前与未来共 30 年的三步核心大运起伏，帮您看清哪十年适合乘风扩张、哪十年适合深耕蓄力。`
      : `大運管十年大氣候，流年管一年具體事。您當下正行「${decades[0]?.ganZhi || ''}大運（${decades[0]?.ageRange || ''}）」，以下為您拆解當前與未來共 30 年的三步核心大運起伏，幫您看清哪十年適合乘風擴張、哪十年適合深耕蓄力。`;

  // Chapters 6 & 7: 3-Year Deep Breakdown + Real 12-Month Calendar per Year
  const allLiuNian = getAllLiuNian(chart.bazi.daYun);
  const monthWindows = SOLAR_MONTH_WINDOWS[lang];

  const years: MasterYearDeepReport[] = chart.forecasts.map((f: YearlyForecast, idx) => {
    const yGan = f.ganZhi.charAt(0);
    const yZhi = f.ganZhi.charAt(1);
    const yEval = evaluateGanZhiSupport(yGan, yZhi, dayBranch, fav, unfav);

    const overall = yEval.score;
    const career = Math.max(55, Math.min(97, overall + (yEval.ganGood ? 5 : -2) + (idx === 1 ? 3 : 0)));
    const wealth = Math.max(54, Math.min(96, overall + (yEval.zhiGood ? 6 : -3) + (idx === 2 ? 4 : 0)));
    const love = Math.max(55, Math.min(96, overall + (yEval.harmony ? 8 : yEval.clash ? -6 : 2)));
    const health = Math.max(56, Math.min(95, overall + (yEval.clash ? -7 : 3)));

    const yearTitle =
      overall >= 84
        ? isJP
          ? '飛躍・収穫の加速年'
          : isCN
            ? '乘势跃升 · 红利兑现年'
            : '乘勢躍升 · 紅利兌現年'
        : overall >= 74
          ? isJP
            ? '堅実前進・基盤強化年'
            : isCN
              ? '稳中拓局 · 耕耘进阶年'
              : '穩中拓局 · 耕耘進階年'
          : isJP
            ? '慎重調整・内実研磨年'
            : isCN
              ? '逢冲宜静 · 控险筑底年'
              : '逢沖宜靜 · 控險築底年';

    const baziTrigger = isJP
      ? `${f.year}年（${f.ganZhi}）は天干「${yGan}（${elMap[GAN_EL[yGan] || 'wood']}）」・地支「${yZhi}（${elMap[ZHI_EL[yZhi] || 'wood']}）」が巡り、${yEval.clash ? '日支と相衝するため仕事・住居・対人面で変化が起こりやすい年回りです。自ら環境を更新すれば凶を吉へ転じられます。' : yEval.harmony ? '日支と六合するため、協力者・良縁・合意形成がスムーズに進みやすい年回りです。' : yEval.ganGood || yEval.zhiGood ? `喜用神「${favText}」に響き、実務の積み重ねが評価と収入に直結しやすい年です。` : `忌神「${unfavText}」の揺さぶりを受けやすいため、無理な拡大より守りと品質向上を優先してください。`}`
      : isCN
        ? `${f.year}年岁次「${f.ganZhi}」，流年天干透「${yGan}${elMap[GAN_EL[yGan] || 'wood']}」、地支落「${yZhi}${elMap[ZHI_EL[yZhi] || 'wood']}」。${yEval.clash ? `流年地支直冲原局日支「${dayBranch}」，属于典型的「动中求变之年」：主动换跑道、出差远行、升级居住或重构合作模式可主动化解冲气；最忌死守旧局硬扛。` : yEval.harmony ? `流年地支与日支「${dayBranch}」形成六合，人际凝聚力与落地签约成功率双双走高，极利于谈成关键合作与感情升温。` : yEval.ganGood || yEval.zhiGood ? `岁运五行直补您原局喜用「${favText}」，外在机会窗口明显增多，过去默默积累的专业能力更容易被看见与变现。` : `岁运偏触原局忌神「${unfavText}」，节奏上宜「先保本、再求进」，把重点放在减负提效与风控复盘，切忌情绪化决策。`}`
        : `${f.year}年歲次「${f.ganZhi}」，流年天干透「${yGan}${elMap[GAN_EL[yGan] || 'wood']}」、地支落「${yZhi}${elMap[ZHI_EL[yZhi] || 'wood']}」。${yEval.clash ? `流年地支直沖原局日支「${dayBranch}」，屬於典型的「動中求變之年」：主動換跑道、出差遠行、升級居住或重構合作模式可主動化解沖氣；最忌死守舊局硬扛。` : yEval.harmony ? `流年地支與日支「${dayBranch}」形成六合，人際凝聚力與落地簽約成功率雙雙走高，極利於談成關鍵合作與感情升溫。` : yEval.ganGood || yEval.zhiGood ? `歲運五行直補您原局喜用「${favText}」，外在機會窗口明顯增多，過去默默累積的專業能力更容易被看見與變現。` : `歲運偏觸原局忌神「${unfavText}」，節奏上宜「先保本、再求進」，把重點放在減負提效與風控覆盤，切忌情緒化決策。`}`;

    const sihuaDetails: MasterSihuaDetail[] = f.mutagens.map((m) => {
      const palaceName = findStarPalace(
        palaces,
        m.star,
        isJP ? '本命三方宮位' : isCN ? '本命三方四正' : '本命三方四正'
      );
      const meaning =
        m.type === '祿'
          ? isJP
            ? `財源と追い風の入口。「${palaceName}」の領域で新しいご縁や収益機会が開きやすく、積極的な発信・提案が実を結びます。`
            : isCN
              ? `全年「财源与顺遂入口」落在【${palaceName}】：该领域容易迎来主动靠拢的订单、人脉与好消息，越主动分享与布局越生财。`
              : `全年「財源與順遂入口」落在【${palaceName}】：該領域容易迎來主動靠攏的訂單、人脈與好消息，越主動分享與佈局越生財。`
          : m.type === '權'
            ? isJP
              ? `主導権と突破力の焦点。「${palaceName}」で責任や発言力が増す一方、力み過ぎると摩擦も出やすいため柔らかな統率を意識してください。`
              : isCN
                ? `全年「掌控权与突破引擎」落在【${palaceName}】：利于争取话语权、升职加薪或拍板重要项目；注意收放有度，避免因求快给身边人过高压力。`
                : `全年「掌控權與突破引擎」落在【${palaceName}】：利於爭取話語權、升職加薪或拍板重要項目；注意收放有度，避免因求快給身邊人過高壓力。`
            : m.type === '科'
              ? isJP
                ? `信用・名誉・貴人の光。「${palaceName}」において専門性や誠実さが評価され、困った時ほど助け舟が入りやすい守護の配置です。`
                : isCN
                  ? `全年「名声口碑与贵人解厄」落在【${palaceName}】：极利于考证进阶、内容出圈、树立专业公信力，遇波折时多有明师或贵人点拨化险。`
                  : `全年「名聲口碑與貴人解厄」落在【${palaceName}】：極利於考證進階、內容出圈、樹立專業公信力，遇波折時多有明師或貴人點撥化險。`
              : isJP
                ? `執着と点検ポイント。「${palaceName}」のテーマで焦りや行き違いが生じやすいため、契約書・期限・体調の二重確認を徹底すれば大難を小難に変えられます。`
                : isCN
                  ? `全年「核心防雷与修心功课」落在【${palaceName}】：该领域最容易因执念、沟通落差或细节疏漏引发返工或情绪内耗；凡事留三成余地、白纸黑字核对即可平安过关。`
                  : `全年「核心防雷與修心功課」落在【${palaceName}】：該領域最容易因執念、溝通落差或細節疏漏引發返工或情緒內耗；凡事留三成餘地、白紙黑字核對即可平安過關。`;

      return {
        type: m.type,
        star: m.star,
        palaceName,
        meaning,
      };
    });

    const matchedLn = allLiuNian.find((ln) => ln.year === f.year);
    const rawMonths: SimpleMonthItem[] =
      matchedLn && matchedLn.liuYue.length === 12 ? matchedLn.liuYue : buildFallbackMonths(f.year);

    const months: MasterMonthTactic[] = rawMonths.map((m, mIdx) => {
      const mEval = evaluateGanZhiSupport(m.gan, m.zhi, dayBranch, fav, unfav);
      const tier: MasterMonthTactic['tier'] =
        mEval.score >= 86
          ? 'peak'
          : mEval.score >= 76
            ? 'good'
            : mEval.score >= 66
              ? 'steady'
              : 'caution';
      const tierLabel =
        tier === 'peak'
          ? isJP
            ? '大吉・攻め時'
            : isCN
              ? '红榜冲刺'
              : '紅榜衝刺'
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
                  ? '谨慎避坑'
                  : '謹慎避坑';

      const focus =
        tier === 'peak'
          ? isJP
            ? '契約・転職・新企画発表・大切な告白に最良の追い風月。迷わず前へ。'
            : isCN
              ? '月令直补喜用，极利于签约敲定、涨价上新、跳槽面试与情感破冰。'
              : '月令直補喜用，極利於簽約敲定、漲價上新、跳槽面試與情感破冰。'
          : tier === 'good'
            ? isJP
              ? '実務の積み上げと人脈紹介が噛み合う好調月。重要案件を着実に前進。'
              : isCN
                ? '贵人运与执行效率俱佳，适合推进核心业务、拓展高质人脉与温和理财。'
                : '貴人運與執行效率俱佳，適合推進核心業務、拓展高質人脈與溫和理財。'
            : tier === 'steady'
              ? isJP
                ? '基礎固めと整理整頓の月。情報収集と体調ケアで次の好機に備える。'
                : isCN
                  ? '节奏平缓，适合做内部复盘、内容沉淀与体能修复，不宜急功近利。'
                  : '節奏平緩，適合做內部覆盤、內容沉澱與體能修復，不宜急功近利。'
              : mEval.clash
                ? isJP
                  ? '日支と相衝。衝動的な決断・口論・大きな出費を避け、計画に余裕を。'
                  : isCN
                    ? '月支引动日支相冲，易有临时变动或口舌耗神；忌冲动签约与大额冒险。'
                    : '月支引動日支相沖，易有臨時變動或口舌耗神；忌衝動簽約與大額冒險。'
                : isJP
                  ? '消耗が出やすい月。無理な約束を控え、確認作業と休息を優先すると安泰。'
                  : isCN
                    ? '能量偏耗，宜守不宜攻；核对细节条款、控制情绪消费、多留休息空档。'
                    : '能量偏耗，宜守不宜攻；核對細節條款、控制情緒消費、多留休息空檔。';

      return {
        monthIndex: mIdx + 1,
        solarWindow: monthWindows[mIdx] || `${mIdx + 1}月`,
        ganZhi: m.ganZhi,
        tenGod: m.tenGod || '',
        tier,
        tierLabel,
        score: mEval.score,
        focus,
      };
    });

    const sortedByScore = [...months].sort((a, b) => b.score - a.score);
    const peakMonths = sortedByScore
      .slice(0, 3)
      .map((m) => `${m.ganZhi}月（${m.solarWindow.split('–')[0].split('〜')[0]}）`);
    const cautionMonths = sortedByScore
      .slice(-2)
      .reverse()
      .map((m) => `${m.ganZhi}月（${m.solarWindow.split('–')[0].split('〜')[0]}）`);

    const dos = isJP
      ? [
          `${sihuaDetails[0].star}化禄が照らす「${sihuaDetails[0].palaceName}」へ時間と予算を優先配分する`,
          `好調月（${peakMonths.slice(0, 2).join('・')}）に契約・発表・重要交渉を集中させる`,
          `喜用神「${favText}」に合う学び・人脈・発信を年間ルーティンとして定着させる`,
        ]
      : isCN
        ? [
            `把年度核心资源押注在「${sihuaDetails[0].star}化禄」照亮的【${sihuaDetails[0].palaceName}】`,
            `把签约、跳槽、新品发布或重要表白尽量排进黄金月：${peakMonths.slice(0, 2).join('、')}`,
            `顺应喜用神「${favText}」节奏，全年坚持输出高辨识度专业成果与口碑`,
          ]
        : [
            `把年度核心資源押注在「${sihuaDetails[0].star}化祿」照亮的【${sihuaDetails[0].palaceName}】`,
            `把簽約、跳槽、新品發布或重要表白盡量排進黃金月：${peakMonths.slice(0, 2).join('、')}`,
            `順應喜用神「${favText}」節奏，全年堅持輸出高辨識度專業成果與口碑`,
          ];

    const donts = isJP
      ? [
          `${sihuaDetails[3].star}化忌の領域（${sihuaDetails[3].palaceName}）で完璧主義や感情的な押し切りをしない`,
          `慎重月（${cautionMonths.join('・')}）に高リスク投資や勢い任せの離職・決裂をしない`,
        ]
      : isCN
        ? [
            `切忌在「${sihuaDetails[3].star}化忌」所在的【${sihuaDetails[3].palaceName}】意气用事或忽略合同细节`,
            `谨慎月（${cautionMonths.join('、')}）忌盲目加杠杆、裸辞冲动或情绪化翻旧账`,
          ]
        : [
            `切忌在「${sihuaDetails[3].star}化忌」所在的【${sihuaDetails[3].palaceName}】意氣用事或忽略合同細節`,
            `謹慎月（${cautionMonths.join('、')}）忌盲目加槓桿、裸辭衝動或情緒化翻舊帳`,
          ];

    return {
      year: f.year,
      ganZhi: f.ganZhi,
      ziweiBranch: f.ziweiBranch,
      overallScore: overall,
      scores: { overall, career, wealth, love, health },
      yearTitle,
      baziTrigger,
      fortuneDeep: `${f.fortuneText} ${baziTrigger}`,
      careerDeep: `${f.careerText} ${isJP ? `特に「${sihuaDetails[0].star}化禄（${sihuaDetails[0].palaceName}）」と「${sihuaDetails[1].star}化権（${sihuaDetails[1].palaceName}）」を連動させることで、単なる忙しさではなく収益性の高い成果へ着地します。` : isCN ? `实操上建议用「${sihuaDetails[0].star}化禄（${sihuaDetails[0].palaceName}）」开渠引流，用「${sihuaDetails[1].star}化权（${sihuaDetails[1].palaceName}）」定规则提客单，让努力真正留在自己账面上。` : `實操上建議用「${sihuaDetails[0].star}化祿（${sihuaDetails[0].palaceName}）」開渠引流，用「${sihuaDetails[1].star}化權（${sihuaDetails[1].palaceName}）」定規則提客單，讓努力真正留在自己帳面上。`}`,
      loveDeep: `${f.loveText} ${isJP ? `夫妻宮「${spouseStars}」の性質上、好調月（${peakMonths[0]}）に大切な約束や将来設計を話すと温かな合意が生まれやすい一年です。` : isCN ? `结合您原局夫妻宫「${spouseStars}」底色，今年情感升温窗口集中在 ${peakMonths[0]} 前后；若遇 ${cautionMonths[0]} 的情绪低气压，先暂停争辩、给彼此半天冷静缓冲即可化解。` : `結合您原局夫妻宮「${spouseStars}」底色，今年情感升溫視窗集中在 ${peakMonths[0]} 前後；若遇 ${cautionMonths[0]} 的情緒低氣壓，先暫停爭辯、給彼此半天冷靜緩衝即可化解。`}`,
      adviceDeep: f.adviceText,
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
        `現在の大運「${decades[0]?.ganZhi || ''}」で独立・副業を始めるなら最適な時期と業種は？`,
        `夫妻宮「${spouseStars}」から見た、私の正縁の出会い方と結婚に適した年は？`,
        `喜用神「${favText}」を活かした引っ越し・都市選びや資産配分の具体案を知りたい`,
        `出生時刻の微調整（定盤）や、特定のお相手との相性深掘りを相談したい`,
      ]
    : isCN
      ? [
          `${y0?.year || curYear}年「${y0?.sihuaDetails[3]?.star || ''}化忌」落在${y0?.sihuaDetails[3]?.palaceName || ''}，我在工作或感情上具体该如何避坑？`,
          `结合我现在走的「${decades[0]?.ganZhi || ''}大运」，这三年更适合跳槽升职、深耕主业还是开启副业创业？`,
          `看我夫妻宫「${spouseStars}」与日支「${dayBranch}」，我的正缘特征和最旺婚恋的年份月份是何时？`,
          `围绕我的喜用神「${favText}」，在发展城市选择、行业转型和稳健理财上有哪些落地建议？`,
          `想针对我过去的关键年份核对出生时辰（反推定盘），或预约 1 对 1 深度解惑`,
        ]
      : [
          `${y0?.year || curYear}年「${y0?.sihuaDetails[3]?.star || ''}化忌」落在${y0?.sihuaDetails[3]?.palaceName || ''}，我在工作或感情上具體該如何避坑？`,
          `結合我現在走的「${decades[0]?.ganZhi || ''}大運」，這三年更適合跳槽升職、深耕主業還是開啟副業創業？`,
          `看我夫妻宮「${spouseStars}」與日支「${dayBranch}」，我的正緣特徵和最旺婚戀的年份月份是何時？`,
          `圍繞我的喜用神「${favText}」，在發展城市選擇、行業轉型和穩健理財上有哪些落地建議？`,
          `想針對我過去的關鍵年份核對出生時辰（反推定盤），或預約 1 對 1 深度解惑`,
        ];

  const closingBlessing = isJP
    ? `命盤は縛る鎖ではなく、潮の満ち引きを知るための海図です。${ownerLabel}の「${dayMaster}」の資質と喜用神「${favText}」の追い風を味方に、これからの三年を穏やかに、そして力強く歩まれますように。`
    : isCN
      ? `命盘从来不是束缚人生的宿命，而是一张帮您看懂潮汐涨落的星辰海图。愿${ownerLabel}以「${dayMaster}」之本心为舵，借喜用「${favText}」之东风，在未来三年顺势而为、进退从容。`
      : `命盤從來不是束縛人生的宿命，而是一張幫您看懂潮汐漲落的星辰海圖。願${ownerLabel}以「${dayMaster}」之本心為舵，借喜用「${favText}」之東風，在未來三年順勢而為、進退從容。`;

  // 6-Axis Destiny Combat Power Radar (pure chart-derived scores)
  const clampStat = (n: number) => Math.max(54, Math.min(98, Math.round(n)));
  const toGrade = (s: number): MasterCombatAxis['grade'] =>
    s >= 92 ? 'S+' : s >= 85 ? 'S' : s >= 78 ? 'A+' : s >= 70 ? 'A' : s >= 62 ? 'B+' : 'B';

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
    74 +
      (strengthDiff <= 12 ? 9 : strengthDiff <= 22 ? 4 : -3) +
      Math.min(12, topPatterns.length * 5) +
      palaceBrightnessScore(mingPalace) * 0.7
  );

  const curDaYun = decades[0];
  const careerScore = clampStat(
    72 +
      palaceBrightnessScore(careerPalace) +
      (curDaYun ? (curDaYun.rating - 3) * 4 : 0) +
      (chart.bazi.shenShaFull.some((s) => ['將星', '将星', '文昌', '國印', '国印', '天官'].some((k) => s.name.includes(k))) ? 6 : 0)
  );

  const wealthScore = clampStat(
    71 +
      palaceBrightnessScore(wealthPalace) * 0.9 +
      palaceBrightnessScore(propertyPalace) * 0.5 +
      (chart.bazi.shenShaFull.some((s) => ['祿神', '金輿', '暗祿', '天財'].some((k) => s.name.includes(k))) ? 7 : 0) +
      (years[0] ? (years[0].scores.wealth - 74) * 0.35 : 0)
  );

  const loveScore = clampStat(
    72 +
      palaceBrightnessScore(spousePalace) * 0.85 +
      (chart.bazi.shenShaFull.some((s) => ['紅鸞', '天喜', '桃花'].some((k) => s.name.includes(k))) ? 7 : 0) -
      (chart.bazi.shenShaFull.some((s) => ['孤辰', '寡宿', '陰差陽錯'].some((k) => s.name.includes(k))) ? 6 : 0) +
      (years[0] ? (years[0].scores.love - 74) * 0.3 : 0)
  );

  const nobleHits = chart.bazi.shenShaFull.filter((s) =>
    ['天乙', '太極', '天德', '月德', '福星', '三奇', '文昌', '國印'].some((k) => s.name.includes(k))
  ).length;
  const nobleScore = clampStat(
    68 + Math.min(20, nobleHits * 5) + palaceBrightnessScore(friendsPalace) * 0.65
  );

  const zeroElements = (['wood', 'fire', 'earth', 'metal', 'water'] as ElementKey[]).filter(
    (e) => (chart.bazi.elementPercents[e] ?? 0) <= 5
  ).length;
  const strongStages = chart.bazi.pillars.filter((p) =>
    ['長生', '长生', '臨官', '临官', '建禄', '帝旺', '冠帶', '冠带'].includes(p.lifeStage)
  ).length;
  const resilienceScore = clampStat(
    73 +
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
        ? `官禄宮「${careerStars}」× 月令${monthGod}`
        : isCN
          ? `官禄宫「${careerStars}」× 月柱${monthGod}`
          : `官祿宮「${careerStars}」× 月柱${monthGod}`,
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
