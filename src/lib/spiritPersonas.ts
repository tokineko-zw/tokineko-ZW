import type { ElementKey, FullChartResult } from './astroEngine';
import type { Lang } from './i18n';

import huagaiImg from '../assets/images/spirit_huagai_1796690621661.jpg';
import taijiImg from '../assets/images/spirit_taiji_1796690622491.jpg';
import tianyiImg from '../assets/images/spirit_tianyi_1796690624301.jpg';
import qishaImg from '../assets/images/spirit_qisha_1796690623620.jpg';
import wenchangImg from '../assets/images/spirit_wenchang_1796690623927.jpg';
import taohuaImg from '../assets/images/spirit_taohua_1796690626404.jpg';

export type SpiritId = 'huagai' | 'taiji' | 'tianyi' | 'qisha' | 'wenchang' | 'taohua';

export interface SpiritLocaleCopy {
  name: string;
  archetype: string;
  tagline: string;
  shortTrait: string;
  plainNote: string;
  traits: [string, string, string];
}

export interface SpiritProfile {
  id: SpiritId;
  image: string;
  code: string;
  sealChar: string;
  accentColor: string;
  haloTint: string;
  copy: Record<Lang, SpiritLocaleCopy>;
}

export interface SpectrumDimension {
  id: string;
  leftLabel: string;
  rightLabel: string;
  leftPct: number;
  rightPct: number;
  leftColor: string;
  rightColor: string;
}

export interface ResolvedChartPersona {
  primarySpirit: SpiritProfile;
  unlockedSpirits: SpiritProfile[];
  matchedFromChart: boolean;
  dayMasterLabel: string;
  archetypeCode: string;
  dimensions: SpectrumDimension[];
}

export const SPIRIT_PROFILES: SpiritProfile[] = [
  {
    id: 'huagai',
    image: huagaiImg,
    code: 'HUA-GAI',
    sealChar: '蓋',
    accentColor: '#5F7E6A',
    haloTint: 'rgba(107, 136, 116, 0.16)',
    copy: {
      'zh-TW': {
        name: '華蓋星靈',
        archetype: '審美洞察者 · 靜氣獨行',
        tagline: '自帶清雅結界，在安靜與獨處裡最能開出靈感的花',
        shortTrait: '高敏審美 · 獨立思考',
        plainNote:
          '傳統命學裡的「華蓋」原指古時帝王車蓋，象徵清雅與才情。它並非孤單的標籤，而是代表你對美感、藝術與精神世界有著比常人更細膩的天線，喜歡留一點不被打擾的內心花園。',
        traits: ['品味細膩獨特', '獨處即充電', '精神世界豐沛'],
      },
      'zh-CN': {
        name: '华盖星灵',
        archetype: '审美洞察者 · 静气独行',
        tagline: '自带清雅结界，在安静与独处里最能开出灵感的花',
        shortTrait: '高敏审美 · 独立思考',
        plainNote:
          '传统命学里的「华盖」原指古时帝王车盖，象征清雅与才情。它并非孤单的标签，而是代表你对美感、艺术与精神世界有着比常人更细腻的天线，喜欢留一点不被打扰的内心花园。',
        traits: ['品味细腻独特', '独处即充电', '精神世界丰沛'],
      },
      'ja-JP': {
        name: '華蓋の星霊',
        archetype: '美意識の観察者 · 静かな独創性',
        tagline: '澄んだ余白の中で、繊細な直感と美しさが静かに花開く',
        shortTrait: '高い美意識 · 独立心',
        plainNote:
          '伝統暦の「華蓋」は本来、高貴な天蓋を指し、芸術性や深い思索を象徴します。ひとりの時間で心を整え、自分だけの感性を育む力に恵まれた気質です。',
        traits: ['洗練された審美眼', '静寂がエネルギー源', '豊かな精神世界'],
      },
    },
  },
  {
    id: 'taiji',
    image: taijiImg,
    code: 'TAI-JI',
    sealChar: '極',
    accentColor: '#4E657C',
    haloTint: 'rgba(78, 101, 124, 0.15)',
    copy: {
      'zh-TW': {
        name: '太極貴人',
        archetype: '星象哲思者 · 轉彎見光',
        tagline: '溫和裡藏著深厚定力，善於在複雜起伏中看清底層邏輯',
        shortTrait: '悟性通透 · 逢彎自穩',
        plainNote:
          '「太極貴人」代表陰陽流轉中的平衡智慧。命盤帶這顆星的人，通常對心理、玄學、自然規律有天然的好奇與悟性，做事有始有終，遇到轉折往往能沉住氣、把彎路走成風景。',
        traits: ['直覺與悟性兼備', '遇事沉著有底氣', '喜歡探究事物本質'],
      },
      'zh-CN': {
        name: '太极贵人',
        archetype: '星象哲思者 · 转弯见光',
        tagline: '温和里藏着深厚定力，善于在复杂起伏中看清底层逻辑',
        shortTrait: '悟性通透 · 逢弯自稳',
        plainNote:
          '「太极贵人」代表阴阳流转中的平衡智慧。命盘带这颗星的人，通常对心理、传统文化与自然规律有天然的好奇与悟性，做事有始有终，遇到转折往往能沉住气、把弯路走成风景。',
        traits: ['直觉与悟性兼备', '遇事沉着有底气', '喜欢探究事物本质'],
      },
      'ja-JP': {
        name: '太極貴人',
        archetype: '理の探求者 · しなやかな平衡感',
        tagline: '穏やかな眼差しで流れの本質を見抜き、揺れを力に変える',
        shortTrait: '深い洞察 · 落ち着き',
        plainNote:
          '「太極貴人」は陰陽の調和と本質を見抜く知恵の象徴です。哲学や人の心の機微への理解が深く、環境の変化にも焦らず柔軟に適応する穏やかな芯を持っています。',
        traits: ['本質を見抜く洞察力', '変化に動じない落ち着き', '粘り強い継続力'],
      },
    },
  },
  {
    id: 'tianyi',
    image: tianyiImg,
    code: 'TIAN-YI',
    sealChar: '乙',
    accentColor: '#A87B49',
    haloTint: 'rgba(168, 123, 73, 0.16)',
    copy: {
      'zh-TW': {
        name: '天乙貴人',
        archetype: '提燈暖心者 · 良緣相護',
        tagline: '自帶讓人安心的溫煦氣場，關鍵時刻總能遇見伸手提燈的人',
        shortTrait: '人緣溫潤 · 化險為夷',
        plainNote:
          '「天乙貴人」是古籍中最受喜愛的吉星之一。它其實源於你自身散發的誠懇與分寸感——因為你待人真誠不計較，所以一路上更容易吸引志同道合的朋友與前輩願意提點相助。',
        traits: ['自帶親和與信任感', '關鍵節點常有良師', '待人真誠重情義'],
      },
      'zh-CN': {
        name: '天乙贵人',
        archetype: '提灯暖心者 · 良缘相护',
        tagline: '自带让人安心的温煦气场，关键时刻总能遇见伸手提灯的人',
        shortTrait: '人缘温润 · 化险为夷',
        plainNote:
          '「天乙贵人」是古籍中最受喜爱的吉星之一。它其实源于你自身散发的诚恳与分寸感——因为你待人真诚不计较，所以一路上更容易吸引志同道合的朋友与前辈愿意提点相助。',
        traits: ['自带亲和与信任感', '关键节点常有良师', '待人真诚重情义'],
      },
      'ja-JP': {
        name: '天乙貴人',
        archetype: '灯りの守り手 · 良縁を招く人',
        tagline: '穏やかな誠実さが信頼を呼び、節目ごとに温かな助けが集まる',
        shortTrait: '人徳と調和 · 良縁運',
        plainNote:
          '「天乙貴人」は古来もっとも吉意が高いとされる守護の星。あなた自身の誠実さや丁寧な気配りが周囲の信頼を育み、大切な場面で自然と味方が現れやすい気質です。',
        traits: ['周囲を和ませる安心感', '節目での良き導き手', '誠実で丁寧な人柄'],
      },
    },
  },
  {
    id: 'qisha',
    image: qishaImg,
    code: 'QI-SHA',
    sealChar: '殺',
    accentColor: '#B25749',
    haloTint: 'rgba(178, 87, 73, 0.15)',
    copy: {
      'zh-TW': {
        name: '七殺行者',
        archetype: '破局先鋒 · 颯爽果決',
        tagline: '聽起來鋒利，其實是骨子裡敢闖敢擔當的開拓型行動派',
        shortTrait: '果敢破局 · 抗壓擔當',
        plainNote:
          '很多人看到「七殺」二字容易緊張，其實在現代視角裡，它是極強的執行力、野心與危機處理天賦。你不喜歡拖泥帶水，越是在需要拍板定案的時刻，越能展現出令人佩服的魄力。',
        traits: ['決斷乾脆不拖沓', '越難越能激發潛力', '保護欲與責任感強'],
      },
      'zh-CN': {
        name: '七杀行者',
        archetype: '破局先锋 · 飒爽果决',
        tagline: '听起来锋利，其实是骨子里敢闯敢担当的开拓型行动派',
        shortTrait: '果敢破局 · 抗压担当',
        plainNote:
          '很多人看到「七杀」二字容易紧张，其实在现代视角里，它是极强的执行力、野心与危机处理天赋。你不喜欢拖泥带水，越是在需要拍板定案的时刻，越能展现出令人佩服的魄力。',
        traits: ['决断干脆不拖沓', '越难越能激发潜力', '保护欲与责任感强'],
      },
      'ja-JP': {
        name: '七殺の先駆者',
        archetype: '道を拓く実行家 · 凛とした決断力',
        tagline: '鋭い言葉の裏にあるのは、困難を切り拓く真っ直ぐな行動力',
        shortTrait: '高い推進力 · 決断力',
        plainNote:
          '「七殺（偏官）」は現代では強い推進力と開拓精神の象徴です。迷いを断ち切って前へ進む力があり、頼られる場面ほど本来の凛とした魅力が際立ちます。',
        traits: ['迷いのない決断力', '逆境を跳ね返す底力', '頼もしい責任感'],
      },
    },
  },
  {
    id: 'wenchang',
    image: wenchangImg,
    code: 'WEN-CHANG',
    sealChar: '昌',
    accentColor: '#8F704B',
    haloTint: 'rgba(143, 112, 75, 0.16)',
    copy: {
      'zh-TW': {
        name: '文昌書靈',
        archetype: '清雅策劃者 · 筆墨生花',
        tagline: '思緒如清泉有條理，善於把抽象靈感轉化成溫潤的表達與作品',
        shortTrait: '文思敏銳 · 學習力佳',
        plainNote:
          '「文昌貴人」象徵條理、文字感與終身學習的靈性。無論是寫作、策劃、設計還是深耕一門專業技能，你都比旁人更懂得抓重點，用輕盈俐落的方式把複雜的事講清楚。',
        traits: ['表達精準有溫度', '學習吸收速度快', '擅長整理與創作'],
      },
      'zh-CN': {
        name: '文昌书灵',
        archetype: '清雅策划者 · 笔墨生花',
        tagline: '思绪如清泉有条理，善于把抽象灵感转化成温润的表达与作品',
        shortTrait: '文思敏锐 · 学习力佳',
        plainNote:
          '「文昌贵人」象征条理、文字感与终身学习的灵性。无论是写作、策划、设计还是深耕一门专业技能，你都比旁人更懂得抓重点，用轻盈利落的方式把复杂的事讲清楚。',
        traits: ['表达精准有温度', '学习吸收速度快', '擅长整理与创作'],
      },
      'ja-JP': {
        name: '文昌の書霊',
        archetype: '知性の紡ぎ手 · 澄んだ表現力',
        tagline: '思考を美しく整え、言葉や創作で人の心へそっと届ける',
        shortTrait: '知的好奇心 · 表現力',
        plainNote:
          '「文昌貴人」は学びの才と言葉の美しさを司る星です。複雑なことをわかりやすく噛み砕き、企画や文章、専門分野の積み上げで確かな信頼を得やすい気質です。',
        traits: ['澄んだ言語化センス', '吸収力と知的好奇心', '丁寧な設計力'],
      },
    },
  },
  {
    id: 'taohua',
    image: taohuaImg,
    code: 'TAO-HUA',
    sealChar: '桃',
    accentColor: '#C27A76',
    haloTint: 'rgba(194, 122, 118, 0.16)',
    copy: {
      'zh-TW': {
        name: '桃花驛客',
        archetype: '靈動漫遊者 · 魅力與遠方',
        tagline: '眼裡藏著春風與好奇心，在移動、遇見與表達中綻放獨特魅力',
        shortTrait: '靈動吸睛 · 擁抱遠方',
        plainNote:
          '「桃花」在命理裡不只是戀愛運，更代表審美親和力、觀眾緣與感染力；「驛馬」則象徵行動與跨界視野。帶這份氣質的你，待在枯燥環境容易悶，越走出去看世界越發光。',
        traits: ['自帶氛圍感與好人緣', '跨界與旅行激發靈感', '情緒感知敏銳鮮活'],
      },
      'zh-CN': {
        name: '桃花驿客',
        archetype: '灵动漫游者 · 魅力与远方',
        tagline: '眼里藏着春风与好奇心，在移动、遇见与表达中绽放独特魅力',
        shortTrait: '灵动吸睛 · 拥抱远方',
        plainNote:
          '「桃花」在命理里不只是恋爱运，更代表审美亲和力、观众缘与感染力；「驿马」则象征行动与跨界视野。带这份气质的你，待在枯燥环境容易闷，越走出去看世界越发光。',
        traits: ['自带氛围感与好人缘', '跨界与旅行激发灵感', '情绪感知敏锐鲜活'],
      },
      'ja-JP': {
        name: '桃花・駅馬の旅人',
        archetype: '風の旅人 · 華やかな惹きつけ力',
        tagline: '軽やかな好奇心と愛嬌で、新しい出会いと景色を引き寄せる',
        shortTrait: '華やかな魅力 · 行動範囲の広さ',
        plainNote:
          '「桃花」は恋愛だけでなく人を惹きつける華やぎと表現力を、「駅馬」は移動や新天地での飛躍を象徴します。好奇心のまま世界を広げるほど輝きが増す気質です。',
        traits: ['自然体の華やかさ', '旅や変化が追い風に', '豊かな感受性と社交性'],
      },
    },
  },
];

export const SPIRIT_MAP: Record<SpiritId, SpiritProfile> = SPIRIT_PROFILES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<SpiritId, SpiritProfile>
);

const ELEMENT_FALLBACK_SPIRIT: Record<ElementKey, SpiritId> = {
  wood: 'wenchang',
  fire: 'taohua',
  earth: 'huagai',
  metal: 'qisha',
  water: 'taiji',
};

const DAY_MASTER_ELEMENT_LABEL: Record<Lang, Record<ElementKey, string>> = {
  'zh-TW': { wood: '木', fire: '火', earth: '土', metal: '金', water: '水' },
  'zh-CN': { wood: '木', fire: '火', earth: '土', metal: '金', water: '水' },
  'ja-JP': { wood: '木', fire: '火', earth: '土', metal: '金', water: '水' },
};

const YANG_STEMS = new Set(['甲', '丙', '戊', '庚', '壬']);

function clampPct(val: number): number {
  return Math.max(22, Math.min(78, Math.round(val)));
}

export function resolveChartPersona(chart: FullChartResult, lang: Lang): ResolvedChartPersona {
  const shenShaJoined = chart.bazi.shenSha.join(' ');
  const tenGodsJoined = chart.bazi.pillars
    .map((p) => `${p.tenGod} ${p.hiddenStems.map((h) => h.tenGod).join(' ')}`)
    .join(' ');

  const detected: SpiritId[] = [];
  const pushUnique = (id: SpiritId) => {
    if (!detected.includes(id)) detected.push(id);
  };

  if (/華蓋|华盖/.test(shenShaJoined)) pushUnique('huagai');
  if (/太極|太极/.test(shenShaJoined)) pushUnique('taiji');
  if (/天乙/.test(shenShaJoined)) pushUnique('tianyi');
  if (/七殺|七杀|偏官/.test(tenGodsJoined)) pushUnique('qisha');
  if (/文昌/.test(shenShaJoined)) pushUnique('wenchang');
  if (/桃花|驛馬|驿马/.test(shenShaJoined)) pushUnique('taohua');

  const matchedFromChart = detected.length > 0;
  if (!matchedFromChart) {
    pushUnique(ELEMENT_FALLBACK_SPIRIT[chart.bazi.dayMasterElement]);
    pushUnique('tianyi');
  }

  const unlockedSpirits = detected.map((id) => SPIRIT_MAP[id]);
  const primarySpirit = unlockedSpirits[0];

  // Deterministic 5 Dual-Pole Energy Spectrum Dimensions derived from real BaZi & Ziwei chart
  const counts = chart.bazi.elementCounts;
  const yangCount = chart.bazi.pillars.reduce((sum, p) => sum + (YANG_STEMS.has(p.gan) ? 1 : 0), 0);
  const dm = chart.bazi.dayMaster;
  const dmSeed = dm.charCodeAt(0) % 7;

  const hasHuagai = detected.includes('huagai');
  const hasTaiji = detected.includes('taiji');
  const hasTianyi = detected.includes('tianyi');
  const hasQisha = detected.includes('qisha');
  const hasWenchang = detected.includes('wenchang');
  const hasTaohua = detected.includes('taohua');

  // 1. Outward Action vs Inward Depth
  const outwardRaw =
    42 + yangCount * 6 + (counts.fire + counts.wood - counts.water - counts.earth) * 4 + (hasTaohua ? 6 : 0) - (hasHuagai ? 7 : 0);
  const outwardPct = clampPct(outwardRaw);

  // 2. Intuitive Spark vs Grounded Execution
  const intuitiveRaw =
    46 + (counts.water + counts.fire - counts.earth - counts.metal) * 4.5 + (hasHuagai ? 7 : 0) + (hasTaiji ? 6 : 0) + dmSeed - 3;
  const intuitivePct = clampPct(intuitiveRaw);

  // 3. Clear Boundary (Rational) vs Warm Empathy
  const rationalRaw =
    48 + (counts.metal + counts.water - counts.wood - counts.fire) * 4.5 + (hasQisha ? 8 : 0) - (hasTianyi ? 5 : 0) - (hasTaohua ? 4 : 0);
  const rationalPct = clampPct(rationalRaw);

  // 4. Breakthrough Agility vs Steady Rhythm
  const agileRaw =
    45 + (counts.fire + counts.water - counts.earth) * 4 + (hasQisha ? 6 : 0) + (hasTaohua ? 6 : 0) - (counts.earth >= 2 ? 7 : 0);
  const agilePct = clampPct(agileRaw);

  // 5. Social Resonance vs Solo Recharge
  const socialRaw =
    48 + (hasTianyi ? 8 : 0) + (hasTaohua ? 9 : 0) + (counts.fire - counts.metal) * 3 - (hasHuagai ? 11 : 0) - (hasWenchang ? 4 : 0);
  const socialPct = clampPct(socialRaw);

  const dimLabels =
    lang === 'ja-JP'
      ? [
          ['外向・行動', '内省・熟成'],
          ['直感・霊感', '実務・着実'],
          ['理性・境界', '共感・温情'],
          ['突破・柔軟', '安定・継続'],
          ['交流・共鳴', '独処・充電'],
        ]
      : lang === 'zh-CN'
        ? [
            ['外放推进', '内省沉淀'],
            ['直觉灵感', '务实落地'],
            ['理性边界', '温柔共情'],
            ['破局变通', '稳定长跑'],
            ['群体共振', '独处充电'],
          ]
        : [
            ['外放推進', '內省沉澱'],
            ['直覺靈感', '務實落地'],
            ['理性邊界', '溫柔共情'],
            ['破局變通', '穩定長跑'],
            ['群體共振', '獨處充電'],
          ];

  const dimensions: SpectrumDimension[] = [
    {
      id: 'energy',
      leftLabel: dimLabels[0][0],
      rightLabel: dimLabels[0][1],
      leftPct: outwardPct,
      rightPct: 100 - outwardPct,
      leftColor: '#B25749',
      rightColor: '#4E657C',
    },
    {
      id: 'perception',
      leftLabel: dimLabels[1][0],
      rightLabel: dimLabels[1][1],
      leftPct: intuitivePct,
      rightPct: 100 - intuitivePct,
      leftColor: '#6B8874',
      rightColor: '#A17D57',
    },
    {
      id: 'decision',
      leftLabel: dimLabels[2][0],
      rightLabel: dimLabels[2][1],
      leftPct: rationalPct,
      rightPct: 100 - rationalPct,
      leftColor: '#5B6F82',
      rightColor: '#C27A76',
    },
    {
      id: 'pace',
      leftLabel: dimLabels[3][0],
      rightLabel: dimLabels[3][1],
      leftPct: agilePct,
      rightPct: 100 - agilePct,
      leftColor: '#B8744B',
      rightColor: '#7A8C72',
    },
    {
      id: 'recharge',
      leftLabel: dimLabels[4][0],
      rightLabel: dimLabels[4][1],
      leftPct: socialPct,
      rightPct: 100 - socialPct,
      leftColor: '#B68A4C',
      rightColor: '#6E7F8D',
    },
  ];

  const dayMasterLabel = `${chart.bazi.dayMaster}${DAY_MASTER_ELEMENT_LABEL[lang][chart.bazi.dayMasterElement]}`;
  const archetypeCode = `${primarySpirit.code} · ${dayMasterLabel}`;

  return {
    primarySpirit,
    unlockedSpirits,
    matchedFromChart,
    dayMasterLabel,
    archetypeCode,
    dimensions,
  };
}
