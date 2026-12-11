import type { ElementKey, FullChartResult } from './astroEngine';
import type { Lang } from './i18n';
import { evaluateChartRarity } from './rarePatterns';

// Batch 1 & Batch 2 — 12 Unified Song-Dynasty Gongbi Ancient Celestial Deity Paintings
import huagaiImg from '../assets/images/celestial_huagai_1796808191289.jpg';
import taijiImg from '../assets/images/celestial_taiji_1796808189048.jpg';
import tianyiImg from '../assets/images/celestial_tianyi_1796808187220.jpg';
import qishaImg from '../assets/images/celestial_qisha_1796808195140.jpg';
import wenchangImg from '../assets/images/celestial_wenchang_1796808191803.jpg';
import taohuaImg from '../assets/images/celestial_taohua_1796808195427.jpg';
import fuxingImg from '../assets/images/celestial_fuxing_1796810210051.jpg';
import sanqiImg from '../assets/images/celestial_sanqi_1796810212258.jpg';
import dizuoImg from '../assets/images/celestial_dizuo_1796810213569.jpg';
import yimaImg from '../assets/images/celestial_yima_1796810214167.jpg';
import hongluanImg from '../assets/images/celestial_hongluan_1796810215645.jpg';
import lushenImg from '../assets/images/celestial_lushen_1796810218120.jpg';
import { EXPANDED_ENGINE_ID_MAP, EXPANDED_SPIRIT_PROFILES } from './spiritPersonasExpanded';

// Batch 3+ — Optional-safe Vite glob auto-resolving any celestial_<id>[_<ts>].{jpg,jpeg,png,webp}
const EXTRA_CELESTIAL_GLOB = import.meta.glob('../assets/images/celestial_*.{jpg,jpeg,png,webp}', {
  eager: true,
  import: 'default',
}) as Record<string, string>;

const CELESTIAL_IMAGE_BY_ID: Record<string, string> = {};
for (const [assetPath, url] of Object.entries(EXTRA_CELESTIAL_GLOB)) {
  const match = assetPath.match(/\/celestial_([a-z0-9_]+?)(?:_\d{10,})?\.(?:jpg|jpeg|png|webp)$/i);
  if (match && !CELESTIAL_IMAGE_BY_ID[match[1]]) {
    CELESTIAL_IMAGE_BY_ID[match[1]] = url;
  }
}

const extraImg = (filename: string): string | undefined =>
  EXTRA_CELESTIAL_GLOB[`../assets/images/${filename}`];

const tiandeImg = extraImg('celestial_tiande_1796966490638.jpg');
const yuedeImg = extraImg('celestial_yuede_1796966573824.jpg');
const tiansheImg = extraImg('celestial_tianshe_1796966510266.jpg');
const doubleTianyiImg = extraImg('celestial_double_tianyi_1796972633943.jpg');
const hongyanImg = extraImg('celestial_hongyan_1796972647123.jpg');
const fenggeImg = extraImg('celestial_fengge_1796972651325.jpg');
const wenquImg = extraImg('celestial_wenqu_1796972660155.jpg');
const guoyinImg = extraImg('celestial_guoyin_1796972663769.jpg');
const yutangImg = extraImg('celestial_yutang_1796972670745.jpg');
const doubleHuagaiImg = extraImg('celestial_double_huagai_1796972677584.jpg');
const yuedeTiandeImg = extraImg('celestial_yuede_tiande_1796972681197.jpg');
const lumaTongxiangImg = extraImg('celestial_luma_tongxiang_1796972686043.jpg');
const lumaJiaochiImg = extraImg('celestial_luma_jiaochi_1796972689083.jpg');
const dexiuImg = extraImg('celestial_dexiu_1796972692821.jpg');
const kuigangImg = extraImg('celestial_kuigang_1796972696544.jpg');
const jinshenImg = extraImg('celestial_jinshen_1796983888873.webp');
const gongluImg = extraImg('celestial_gonglu_1796983888875.webp');
const riluGuishiImg = extraImg('celestial_rilu_guishi_1796983888883.webp');
const bianyeTaohuaImg = extraImg('celestial_bianye_taohua_1796983888886.webp');
const jiangYinImg = extraImg('celestial_jiang_yin_1796983888888.webp');
const jialuImg = extraImg('celestial_jialu_1796983888890.webp');
const tianyiDocImg = extraImg('celestial_tianyi_doc_1796984964416.webp');
const tianxiImg = extraImg('celestial_tianxi_1796984964423.webp');
const shilingImg = extraImg('celestial_shiling_1796984964425.webp');
const tianchuImg = extraImg('celestial_tianchu_1796984964431.webp');
const xuetangImg = extraImg('celestial_xuetang_1796984964432.webp');
const tiandeheImg = extraImg('celestial_tiandehe_1796984964435.webp');
const yuedeheImg = extraImg('celestial_yuedehe_1796984964437.webp');

export type CelestialMotif =
  | 'canopy'
  | 'lantern'
  | 'dipper'
  | 'sword'
  | 'scroll'
  | 'lotus'
  | 'cloudsteed'
  | 'ruyi'
  | 'seal'
  | 'phoenix'
  | 'gourd'
  | 'crown'
  | 'vault'
  | 'jade'
  | 'tiger'
  | 'net'
  | 'mirror'
  | 'bell';

export type SpiritRarityTier = 'core' | 'mainstream' | 'rare' | 'legendary';

export type SpiritCategory = 'noble' | 'talent' | 'career' | 'charm' | 'trial' | 'rare';

export type SpiritId = string;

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
  category: SpiritCategory;
  image?: string;
  motif: CelestialMotif;
  rarityTier: SpiritRarityTier;
  rarityHint?: string;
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

export const SPIRIT_CATEGORY_LABELS: Record<Lang, Record<'all' | SpiritCategory, string>> = {
  'zh-TW': {
    all: '全部星靈',
    noble: '貴人護佑',
    talent: '才華學堂',
    career: '官祿帝座',
    charm: '桃花機緣',
    trial: '歷練化煞',
    rare: '稀世罕格',
  },
  'zh-CN': {
    all: '全部星灵',
    noble: '贵人护佑',
    talent: '才华学堂',
    career: '官禄帝座',
    charm: '桃花机缘',
    trial: '历练化煞',
    rare: '稀世罕格',
  },
  'ja-JP': {
    all: '全星霊',
    noble: '貴人・守護',
    talent: '学堂・美意識',
    career: '官禄・帝座',
    charm: '縁・転機',
    trial: '試練・転機',
    rare: '稀世レア格',
  },
};

export function getSpiritRarityLabel(tier: SpiritRarityTier, lang: Lang): string {
  if (lang === 'ja-JP') {
    if (tier === 'legendary') return '極稀世';
    if (tier === 'rare') return '稀有格';
    if (tier === 'core') return '典籍主星';
    return '主流神煞';
  }
  if (lang === 'zh-CN') {
    if (tier === 'legendary') return '极稀世';
    if (tier === 'rare') return '稀有格';
    if (tier === 'core') return '典籍主星';
    return '主流神煞';
  }
  if (tier === 'legendary') return '極稀世';
  if (tier === 'rare') return '稀有格';
  if (tier === 'core') return '典籍主星';
  return '主流神煞';
}

// Concise Simplified -> Traditional character map for generated zh-TW prose on expanded cards
const S2T_MAP: Record<string, string> = {
  贵: '貴', 华: '華', 盖: '蓋', 极: '極', 学: '學', 国: '國', 驿: '驛', 马: '馬',
  鸾: '鸞', 冲: '沖', 会: '會', 阴: '陰', 阳: '陽', 处: '處', 实: '實', 关: '關',
  系: '係', 经: '經', 论: '論', 说: '說', 为: '為', 与: '與', 于: '於', 则: '則',
  当: '當', 应: '應', 变: '變', 动: '動', 静: '靜', 独: '獨', 领: '領', 导: '導',
  统: '統', 筹: '籌', 决: '決', 断: '斷', 节: '節', 进: '進', 顺: '順', 逆: '逆',
  数: '數', 岁: '歲', 历: '曆', 盘: '盤', 宫: '宮', 纳: '納', 长: '長', 带: '帶',
  临: '臨', 绝: '絕', 养: '養', 职: '職', 业: '業', 专: '專', 艺: '藝', 术: '術',
  审: '審', 灵: '靈', 温: '溫', 润: '潤', 诚: '誠', 宽: '寬', 泽: '澤', 灾: '災',
  难: '難', 转: '轉', 机: '機', 缘: '緣', 庆: '慶', 欢: '歡', 丰: '豐', 积: '積',
  稳: '穩', 刚: '剛', 锋: '鋒', 锐: '銳', 护: '護', 显: '顯', 达: '達', 誉: '譽',
  权: '權', 势: '勢', 驾: '駕', 驭: '馭', 凭: '憑', 证: '證', 舆: '輿', 车: '車',
  辅: '輔', 并: '並', 击: '擊', 杂: '雜', 余: '餘', 开: '開', 启: '啟', 征: '徵',
  汇: '彙', 总: '總', 纲: '綱', 枢: '樞', 纽: '紐', 亲: '親', 属: '屬', 远: '遠',
  异: '異', 乡: '鄉', 迁: '遷', 飞: '飛', 跃: '躍', 读: '讀', 书: '書', 笔: '筆',
  试: '試', 场: '場', 门: '門', 户: '戶', 头: '頭', 剑: '劍', 财: '財', 杀: '殺',
  伤: '傷', 禄: '祿', 体: '體', 气: '氣', 运: '運', 时: '時', 罗: '羅', 网: '網',
  词: '詞', 馆: '館', 厨: '廚', 医: '醫', 凤: '鳳', 阁: '閣', 龙: '龍', 艳: '艷',
  墙: '牆', 滚: '滾', 错: '錯', 恶: '惡', 败: '敗', 废: '廢', 铁: '鐵', 扫: '掃',
  隐: '隱', 补: '補', 强: '強', 压: '壓', 释: '釋', 对: '對', 参: '參', 观: '觀',
  点: '點', 评: '評', 结: '結', 构: '構', 资: '資', 条: '條', 规: '規', 范: '範',
  围: '圍', 态: '態', 来: '來', 里: '裡', 们: '們', 还: '還', 没: '沒', 个: '個',
  这: '這', 样: '樣', 发: '發', 现: '現', 创: '創', 筑: '築', 质: '質', 从: '從',
  优: '優', 细: '細', 腻: '膩', 觉: '覺', 爱: '愛', 恋: '戀', 侣: '侶', 双: '雙',
  单: '單', 义: '義', 礼: '禮', 将: '將', 帅: '帥', 军: '軍', 阵: '陣', 严: '嚴',
  谨: '謹', 谦: '謙', 虚: '虛', 见: '見', 较: '較', 际: '際', 轻: '輕', 获: '獲',
  帮: '幫', 离: '離', 扰: '擾', 险: '險', 损: '損', 滞: '滯', 执: '執', 韧: '韌',
  仓: '倉', 储: '儲', 荣: '榮', 寿: '壽', 药: '藥', 疗: '療', 愈: '癒', 诗: '詩',
  赋: '賦', 辞: '辭', 辩: '辯', 驰: '馳', 骋: '騁', 荡: '蕩', 缠: '纏', 绵: '綿',
  绊: '絆', 腾: '騰', 夹: '夾', 匮: '匱', 叠: '疊', 众: '眾', 宝: '寶', 藏: '藏',
  库: '庫', 锋芒: '鋒芒', 归: '歸', 晚: '晚', 韵: '韻', 雅: '雅', 慧: '慧', 满: '滿',
  赏: '賞', 识: '識', 倾: '傾', 听: '聽', 疗愈: '療癒', 护佑: '護佑', 惊: '驚', 艳丽: '艷麗',
  层: '層', 叠翠: '疊翠', 镇: '鎮', 守: '守', 稳重: '穩重', 气场: '氣場', 专精: '專精',
};

function toTraditional(str: string): string {
  return str
    .split('')
    .map((c) => S2T_MAP[c] || c)
    .join('');
}

interface CompactCardSeed {
  id: SpiritId;
  category: SpiritCategory;
  image?: string;
  motif: CelestialMotif;
  rarityTier: SpiritRarityTier;
  rarityHint?: string;
  code: string;
  sealChar: string;
  accentColor: string;
  haloTint: string;
  cnName: string;
  twName?: string;
  jaName: string;
  archetype: string;
  jaArchetype: string;
  tagline: string;
  jaTagline: string;
  shortTrait: string;
  jaShortTrait: string;
  plainNote: string;
  jaPlainNote: string;
  traits: [string, string, string];
  jaTraits: [string, string, string];
}

function makeSpiritCard(s: CompactCardSeed): SpiritProfile {
  const twName = s.twName || toTraditional(s.cnName);
  return {
    id: s.id,
    category: s.category,
    ...(s.image ? { image: s.image } : {}),
    motif: s.motif,
    rarityTier: s.rarityTier,
    rarityHint: s.rarityHint,
    code: s.code,
    sealChar: s.sealChar,
    accentColor: s.accentColor,
    haloTint: s.haloTint,
    copy: {
      'zh-CN': {
        name: s.cnName,
        archetype: s.archetype,
        tagline: s.tagline,
        shortTrait: s.shortTrait,
        plainNote: s.plainNote,
        traits: s.traits,
      },
      'zh-TW': {
        name: twName,
        archetype: toTraditional(s.archetype),
        tagline: toTraditional(s.tagline),
        shortTrait: toTraditional(s.shortTrait),
        plainNote: toTraditional(s.plainNote),
        traits: [
          toTraditional(s.traits[0]),
          toTraditional(s.traits[1]),
          toTraditional(s.traits[2]),
        ],
      },
      'ja-JP': {
        name: s.jaName,
        archetype: s.jaArchetype,
        tagline: s.jaTagline,
        shortTrait: s.jaShortTrait,
        plainNote: s.jaPlainNote,
        traits: s.jaTraits,
      },
    },
  };
}

const RAW_SPIRIT_PROFILES: SpiritProfile[] = [
  // =========================================================================
  // 一、貴人護佑 (13 張)
  // =========================================================================
  {
    id: 'tianyi',
    category: 'noble',
    image: tianyiImg,
    motif: 'lantern',
    rarityTier: 'core',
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
    id: 'fuxing',
    category: 'noble',
    image: fuxingImg,
    motif: 'ruyi',
    rarityTier: 'core',
    code: 'FU-XING',
    sealChar: '福',
    accentColor: '#C58550',
    haloTint: 'rgba(197, 133, 80, 0.16)',
    copy: {
      'zh-TW': {
        name: '福星貴人',
        archetype: '安康聚福者 · 舒心順遂',
        tagline: '天生懂得在日常裡種出小確幸，一路常伴平安與溫潤福氣',
        shortTrait: '心寬多福 · 衣食無憂',
        plainNote:
          '「福星貴人」主平安、福澤與知足之樂。命盤見福星的人，不一定要靠硬拚硬闖才能收穫成果，反而是在心境放鬆、專注熱愛事物時，好資源與好日子便會悄悄靠攏過來。',
        traits: ['心態寬舒不內耗', '日常常有小幸運', '福氣厚實後勁長'],
      },
      'zh-CN': {
        name: '福星贵人',
        archetype: '安康聚福者 · 舒心顺遂',
        tagline: '天生懂得在日常里种出小确幸，一路常伴平安与温润福气',
        shortTrait: '心宽多福 · 衣食无忧',
        plainNote:
          '「福星贵人」主平安、福泽与知足之乐。命盘见福星的人，不一定要靠硬拼硬闯才能收获成果，反而是在心境放松、专注热爱事物时，好资源与好日子便会悄悄靠拢过来。',
        traits: ['心态宽舒不内耗', '日常常有小幸运', '福气厚实后劲长'],
      },
      'ja-JP': {
        name: '福星貴人',
        archetype: '穏やかな招福者 · 満ち足りた日常',
        tagline: '肩の力を抜いた自然体の歩みに、温かな幸運と安心が集まる',
        shortTrait: '穏やかな福運 · 心のゆとり',
        plainNote:
          '「福星貴人」は平安と健やかな恵みを司る吉星です。無理に競わず自分のペースを大切にするほど、暮らしの豊かさや良きご縁が自然と巡りやすい気質です。',
        traits: ['おおらかな安心感', '日常に宿るささやかな幸運', '長く続く穏やかな実り'],
      },
    },
  },
  {
    id: 'taiji',
    category: 'noble',
    image: taijiImg,
    motif: 'jade',
    rarityTier: 'core',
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
    id: 'tiande',
    category: 'noble',
    image: tiandeImg,
    motif: 'lotus',
    rarityTier: 'core',
    code: 'TIAN-DE',
    sealChar: '德',
    accentColor: '#528272',
    haloTint: 'rgba(82, 130, 114, 0.16)',
    copy: {
      'zh-TW': {
        name: '天德瑞靈',
        archetype: '清和護佑者 · 逢凶化吉',
        tagline: '心懷善意如溫茶潤物，總能在風浪裡替自己與身邊人留出退路',
        shortTrait: '清和善念 · 靜氣解厄',
        plainNote:
          '「天德貴人」被古人稱為「福澤之星」，象徵天地正氣與內在福德。命盤帶此星的人，往往心性純良不喜爭鬥，越是在複雜局面裡保持善意與從容，越容易自然化解摩擦。',
        traits: ['溫厚寬容少計較', '直覺能避開消耗局', '自帶療癒安定氣場'],
      },
      'zh-CN': {
        name: '天德瑞灵',
        archetype: '清和护佑者 · 逢凶化吉',
        tagline: '心怀善意如温茶润物，总能在风浪里替自己与身边人留出退路',
        shortTrait: '清和善念 · 静气解厄',
        plainNote:
          '「天德贵人」被古人称为「福泽之星」，象征天地正气与内在福德。命盘带此星的人，往往心性纯良不喜争斗，越是在复杂局面里保持善意与从容，越容易自然化解摩擦。',
        traits: ['温厚宽容少计较', '直觉能避开消耗局', '自带疗愈安定气场'],
      },
      'ja-JP': {
        name: '天徳の瑞霊',
        archetype: '穏やかな守り手 · 福徳の調和',
        tagline: '柔らかな思いやりが場の角を丸め、自然と安らぎを引き寄せる',
        shortTrait: '温厚な福徳 · 調和力',
        plainNote:
          '「天徳貴人」は災いを和らげ穏やかな福をもたらす吉星です。争いを好まず誠実に歩む姿勢が、長い目で見て大きな安心と信頼を育ててくれます。',
        traits: ['柔らかな包容力', '波風を鎮める落ち着き', '自然と集まる好意'],
      },
    },
  },
  makeSpiritCard({
    id: 'yuede',
    category: 'noble',
    image: yuedeImg,
    motif: 'jade',
    rarityTier: 'mainstream',
    code: 'YUE-DE',
    sealChar: '月',
    accentColor: '#5B7B8C',
    haloTint: 'rgba(91, 123, 140, 0.16)',
    cnName: '月德贵人',
    jaName: '月徳貴人',
    archetype: '月华守心者 · 润物无声',
    jaArchetype: '月光の守護者 · 穏やかな徳望',
    tagline: '如静夜月华柔和照拂，不事张扬却自带化解风波的从容底气',
    jaTagline: '静かな月光のように周囲を和らげ、困難を穏やかに解く',
    shortTrait: '仁厚清雅 · 暗中化煞',
    jaShortTrait: '慈愛と調和 · 災い除け',
    plainNote: '「月德贵人」主阴德福泽与长辈庇佑。命见月德者性格温润守礼，常在不知不觉间避开无谓消耗，尤其适合以长线信誉积累人脉与口碑。',
    jaPlainNote: '「月徳貴人」は穏やかな人徳と内面の守りをもたらす吉星。誠実な姿勢が自然と信頼と安心を運びます。',
    traits: ['温润有度不争锋', '常得暗中善意扶助', '情绪底色清朗安定'],
    jaTraits: ['柔らかな品格', '見えない良縁の助け', '安定した心の軸'],
  }),
  makeSpiritCard({
    id: 'tiandehe',
    category: 'noble',
    image: tiandeheImg,
    motif: 'lotus',
    rarityTier: 'mainstream',
    code: 'TIAN-DE-HE',
    sealChar: '合',
    accentColor: '#5C8574',
    haloTint: 'rgba(92, 133, 116, 0.15)',
    cnName: '天德合',
    jaName: '天徳合',
    archetype: '和合迎祥者 · 默契相逢',
    jaArchetype: '調和の結び手 · 良縁共鳴',
    tagline: '自带天时人和的默契感，合作与交游常遇合拍的同路贵人',
    jaTagline: '人との呼吸が自然と合い、協力関係に温かな追い風が吹く',
    shortTrait: '和合解厄 · 合作顺遂',
    jaShortTrait: '協調性 · 良き協力縁',
    plainNote: '「天德合」为天德贵人之干支相合，力量温厚绵长。命带此星者特别擅长在合作、谈判与人际协调中化分歧为共识。',
    jaPlainNote: '「天徳合」は天徳と響き合う調和の星。チームやパートナーシップで信頼を深める力に優れます。',
    traits: ['擅长促成双赢共识', '遇事多得顺水推舟', '自带温和信任光环'],
    jaTraits: ['調和を生む交渉力', '自然な後押し運', '安心感のある人柄'],
  }),
  makeSpiritCard({
    id: 'yuedehe',
    category: 'noble',
    image: yuedeheImg,
    motif: 'jade',
    rarityTier: 'mainstream',
    code: 'YUE-DE-HE',
    sealChar: '和',
    accentColor: '#667E8E',
    haloTint: 'rgba(102, 126, 142, 0.15)',
    cnName: '月德合',
    jaName: '月徳合',
    archetype: '清风解结者 · 柔韧护持',
    jaArchetype: '静風の調停者 · しなやかな縁',
    tagline: '以柔克刚的处世智慧，总能用恰到好处的善意解开僵局',
    jaTagline: '柔らかな気配りで硬直を解き、心地よい流れを呼び戻す',
    shortTrait: '柔韧和顺 · 暗解纠葛',
    jaShortTrait: '柔らかな知恵 · 縁の調和',
    plainNote: '「月德合」与月德贵人相映，主亲和、通融与家庭人际的安宁。命带此星者懂得换位思考，往往不费力气便能赢得周围人的善意回馈。',
    jaPlainNote: '「月徳合」は人間関係の角を丸め、温かな協力と平穏をもたらす吉星です。',
    traits: ['共情细腻擅解心结', '人际摩擦自然化淡', '生活氛围清润舒心'],
    jaTraits: ['繊細な共感力', '争いを和らげる力', '穏やかな日常運'],
  }),
  makeSpiritCard({
    id: 'tianyi_doc',
    category: 'noble',
    image: tianyiDocImg,
    motif: 'gourd',
    rarityTier: 'mainstream',
    code: 'TIAN-YI-DOC',
    sealChar: '醫',
    accentColor: '#4E7D6F',
    haloTint: 'rgba(78, 125, 111, 0.16)',
    cnName: '天医星君',
    jaName: '天医星君',
    archetype: '悬壶疗愈者 · 洞察身心',
    jaArchetype: '癒やしの賢者 · 心身の調律',
    tagline: '天生对身心节律与情绪冷暖格外敏锐，自愈力与治愈力兼备',
    jaTagline: '心と体の微細な変化に気づき、穏やかに整える癒やしの才',
    shortTrait: '疗愈天赋 · 洞察身心',
    jaShortTrait: '癒やしの才能 · 洞察力',
    plainNote: '「天医」古主医药、养生与心理疗愈。现代命带天医者，不仅容易在健康、心理咨询、营养美学或哲学领域崭露头角，也常自带安抚人心的温柔气场。',
    jaPlainNote: '「天医」は医療・セラピー・養生・心理学など人を癒やす領域と深い縁を持つ星です。',
    traits: ['对身心状态感知极细', '适合健康咨询与疗愈', '言语自带安抚能量'],
    jaTraits: ['心身への繊細な感性', '医療・癒やし分野に適性', '周囲を落ち着かせる力'],
  }),
  makeSpiritCard({
    id: 'tianchu',
    category: 'noble',
    image: tianchuImg,
    motif: 'gourd',
    rarityTier: 'mainstream',
    code: 'TIAN-CHU',
    sealChar: '廚',
    accentColor: '#B37A48',
    haloTint: 'rgba(179, 122, 72, 0.16)',
    cnName: '天厨贵人',
    jaName: '天厨貴人',
    archetype: '食禄赏味家 · 烟火丰盈',
    jaArchetype: '豊穣の美食家 · 満たされる暮らし',
    tagline: '自带好口福与生活美学天线，走到哪里都懂得把日子过得有滋有味',
    jaTagline: '日々の食と暮らしの美意識が、確かな豊かさとご縁を運ぶ',
    shortTrait: '食禄丰沛 · 生活品味',
    jaShortTrait: '食禄と美意識 · 豊かな日常',
    plainNote: '「天厨贵人」取食神之禄，象征衣食丰饶与高阶生活品味。命带天厨者不仅有口福，也极适合从事餐饮、茶酒、生活美学、款待艺术或消费品牌领域。',
    jaPlainNote: '「天厨貴人」は食禄と暮らしの愉しみを司る吉星。食・デザイン・おもてなしの感性に恵まれます。',
    traits: ['审美与味觉敏锐出众', '日常衣食丰足少匮乏', '擅长营造温暖生活感'],
    jaTraits: ['豊かな味覚と美意識', '衣食に恵まれる福運', '心地よい空間づくり'],
  }),
  makeSpiritCard({
    id: 'dexiu',
    category: 'noble',
    image: dexiuImg,
    motif: 'lotus',
    rarityTier: 'mainstream',
    code: 'DE-XIU',
    sealChar: '秀',
    accentColor: '#697F62',
    haloTint: 'rgba(105, 127, 98, 0.15)',
    cnName: '德秀贵人',
    jaName: '徳秀貴人',
    archetype: '清秀雅士 · 仪态温润',
    jaArchetype: '清秀の雅士 · 気品と教養',
    tagline: '眉宇间自带书卷清秀气韵，言谈有度，越相处越觉耐看动人',
    jaTagline: '端正な教養と清らかな佇まいが、静かに周囲を惹きつける',
    shortTrait: '才德兼修 · 清雅耐看',
    jaShortTrait: '才徳兼備 · 清らかな品格',
    plainNote: '「德秀贵人」为天地秀气所钟，主气质清雅、举止有礼、才华与涵养兼具。命带德秀者往往谈吐不俗，在文化、教育、公关与专业圈层极易赢得尊重。',
    jaPlainNote: '「徳秀貴人」は気品・教養・誠実さを兼ね備えた吉星。洗練された言葉遣いと誠実さで信頼を得ます。',
    traits: ['举止清雅自带书卷气', '才华与修养同步在线', '口碑长红易得赏识'],
    jaTraits: ['上品な知性と佇まい', '誠実な人望', '文化・専門分野での評価'],
  }),
  makeSpiritCard({
    id: 'tianfu',
    category: 'noble',
    motif: 'ruyi',
    rarityTier: 'mainstream',
    code: 'TIAN-FU',
    sealChar: '祐',
    accentColor: '#AD7B4D',
    haloTint: 'rgba(173, 123, 77, 0.16)',
    cnName: '天福贵人',
    jaName: '天福貴人',
    archetype: '厚福承泽者 · 顺势生福',
    jaArchetype: '厚徳の恵み手 · 豊かな後押し',
    tagline: '福缘深厚不疾不徐，人生关键拐点总能接住意料之外的好机会',
    jaTagline: '焦らずとも大切な節目で温かな恵みと好機を受け取る',
    shortTrait: '厚福顺遂 · 贵缘护持',
    jaShortTrait: '厚い福運 · 良縁の巡り',
    plainNote: '「天福贵人」主一生福禄绵长、晚景安稳。命带此星者大多心地宽厚，懂得分享与感恩，因此资源与机会也乐于向你聚拢。',
    jaPlainNote: '「天福貴人」は穏やかで息の長い福運をもたらす星。おおらかな器量が好循環を生み出します。',
    traits: ['心态大气少钻牛角尖', '关键转折常遇好机遇', '越往后走福泽越稳'],
    jaTraits: ['おおらかな器量', '節目での好機運', '年齢とともに深まる安定'],
  }),
  makeSpiritCard({
    id: 'longde',
    category: 'noble',
    motif: 'crown',
    rarityTier: 'mainstream',
    code: 'LONG-DE',
    sealChar: '龍',
    accentColor: '#8B6841',
    haloTint: 'rgba(139, 104, 65, 0.16)',
    cnName: '龙德贵人',
    jaName: '龍徳貴人',
    archetype: '潜龙护法者 · 逢难转晴',
    jaArchetype: '龍徳の守り手 · 逆境を晴らす力',
    tagline: '纵有乌云压境也能守住正气，凭格局与胆识把险局翻成佳话',
    jaTagline: '逆風の中でも品格を保ち、流れを好転へ導く強い守護星',
    shortTrait: '正气镇场 · 逢难转吉',
    jaShortTrait: '品格と突破力 · 難局打開',
    plainNote: '「龙德」主高贵护佑与化险为夷之力，特别擅长压制流年浮躁与小人是非。命见龙德者做事堂堂正正，越是重要舞台越显大将之风。',
    jaPlainNote: '「龍徳」は困難を撥ねのけ、正道で評価を勝ち取る力強い守護星です。',
    traits: ['遇事有定力不慌乱', '以正气化解是非摩擦', '大局观清晰易得敬重'],
    jaTraits: ['揺るがない落ち着き', '誠実さで逆風を払う', '大局を見る風格'],
  }),
  makeSpiritCard({
    id: 'tianluo_jie',
    category: 'noble',
    motif: 'lantern',
    rarityTier: 'mainstream',
    code: 'JIE-SHEN',
    sealChar: '解',
    accentColor: '#5B7C73',
    haloTint: 'rgba(91, 124, 115, 0.15)',
    cnName: '解神瑞灵',
    jaName: '解神の瑞霊',
    archetype: '解结明灯者 · 柳暗花明',
    jaArchetype: '結びを解く灯 · 転機の解消星',
    tagline: '看似缠绕的难题到了你手里，总能找到四两拨千斤的松动口',
    jaTagline: '絡まった糸を静かにほどき、軽やかな出口を見つけ出す',
    shortTrait: '化解阻力 · 柳暗花明',
    jaShortTrait: '問題解決力 · 穏やかな転換',
    plainNote: '「解神」专司解厄、释疑与化解人际误会。命带解神者心理韧性佳，不爱长期沉浸在负面情绪里，总能迅速找到现实解法。',
    jaPlainNote: '「解神」は行き詰まりや誤解を和らげ、新しい解決口をもたらす守護の星です。',
    traits: ['心理复原力格外强', '擅长梳理复杂僵局', '遇波折常能平稳落袋'],
    jaTraits: ['高い回復力', '課題をほぐす柔軟性', '波乱を静める落ち着き'],
  }),

  // =========================================================================
  // 二、才華學堂 (11 張)
  // =========================================================================
  {
    id: 'huagai',
    category: 'talent',
    image: huagaiImg,
    motif: 'canopy',
    rarityTier: 'core',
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
    id: 'wenchang',
    category: 'talent',
    image: wenchangImg,
    motif: 'scroll',
    rarityTier: 'core',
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
    id: 'xuetang',
    category: 'talent',
    image: xuetangImg,
    motif: 'scroll',
    rarityTier: 'core',
    code: 'XUE-TANG',
    sealChar: '學',
    accentColor: '#5B8064',
    haloTint: 'rgba(91, 128, 100, 0.16)',
    copy: {
      'zh-TW': {
        name: '十干學堂',
        archetype: '博學雅士 · 終身進階',
        tagline: '眼裡永遠住著求知的光，越鑽研專業越顯溫潤從容的儒雅底色',
        shortTrait: '學思敏悟 · 儒雅進修',
        plainNote:
          '「十干學堂」取天干五行長生之地，象徵如登學堂般源源不絕的求知力與考運。命帶學堂的人往往領悟力強、不懼陌生領域，無論走學術、研發、教學或高壁壘專業都特別吃香。',
        traits: ['舉一反三領悟快', '適合深耕高階專業', '越學習越有自信氣場'],
      },
      'zh-CN': {
        name: '十干学堂',
        archetype: '博学雅士 · 终身进阶',
        tagline: '眼里永远住着求知的光，越钻研专业越显温润从容的儒雅底色',
        shortTrait: '学思敏悟 · 儒雅进修',
        plainNote:
          '「十干学堂」取天干五行长生之地，象征如登学堂般源源不绝的求知力与考运。命带学堂的人往往领悟力强、不惧陌生领域，无论走学术、研发、教学或高壁垒专业都特别吃香。',
        traits: ['举一反三领悟快', '适合深耕高阶专业', '越学习越有自信气场'],
      },
      'ja-JP': {
        name: '十干学堂',
        archetype: '知の探訪者 · 澄んだ学識',
        tagline: '学びへの瑞々しい好奇心が、一生ものの専門性と品格を育てる',
        shortTrait: '優れた学習力 · 専門性',
        plainNote:
          '「十干学堂」は天干の長生に宿る学問と知性の星です。知識を体系的に吸収して自分の血肉にする力が高く、資格取得・研究・教育や専門職で確かな評価を得やすい気質です。',
        traits: ['応用力のある理解力', '知的好奇心が尽きない', '教養と品のある佇まい'],
      },
    },
  },
  {
    id: 'guoyin',
    category: 'talent',
    image: guoyinImg,
    motif: 'seal',
    rarityTier: 'core',
    code: 'GUO-YIN',
    sealChar: '印',
    accentColor: '#8C5E3C',
    haloTint: 'rgba(140, 94, 60, 0.16)',
    copy: {
      'zh-TW': {
        name: '國印掌璽',
        archetype: '信諾匠心者 · 穩掌大局',
        tagline: '說出口的話自帶分量，擅長用專業與分寸感贏得長久信任',
        shortTrait: '守信有度 · 專業背書',
        plainNote:
          '「國印貴人」原象徵古時印信與憑證，在現代對應著「個人信譽、證照專業與穩定掌權的能力」。你做事不浮誇，喜歡把細節打磨扎實，是團隊與合作夥伴最放心託付的人。',
        traits: ['言出必行重信譽', '擅長制度與精細規劃', '越沉澱越顯專業分量'],
      },
      'zh-CN': {
        name: '国印掌玺',
        archetype: '信诺匠心者 · 稳掌大局',
        tagline: '说出口的话自带分量，擅长用专业与分寸感赢得长久信任',
        shortTrait: '守信有度 · 专业背书',
        plainNote:
          '「国印贵人」原象征古时印信与凭证，在现代对应着「个人信誉、专业资质与稳定掌局的能力」。你做事不浮夸，喜欢把细节打磨扎实，是团队与合作伙伴最放心托付的人。',
        traits: ['言出必行重信誉', '擅长制度与精细规划', '越沉淀越显专业分量'],
      },
      'ja-JP': {
        name: '国印の掌璽',
        archetype: '信頼の職人 · 確かな責任感',
        tagline: '丁寧な仕事ぶりと誠実な約束が、揺るがない信用を築く',
        shortTrait: '高い信頼性 · 実直な匠',
        plainNote:
          '「国印貴人」は公的な印や信頼の証を象徴します。派手さよりも確かな実力と約束を守る姿勢で評価され、専門職や責任ある立場で力を発揮しやすい気質です。',
        traits: ['約束を守る誠実さ', '緻密な構成力と秩序', '長く続く信頼資産'],
      },
    },
  },
  makeSpiritCard({
    id: 'ciguan',
    category: 'talent',
    motif: 'scroll',
    rarityTier: 'mainstream',
    code: 'CI-GUAN',
    sealChar: '詞',
    accentColor: '#7A6752',
    haloTint: 'rgba(122, 103, 82, 0.16)',
    cnName: '词馆文灵',
    jaName: '詞館の文霊',
    archetype: '辞章妙手 · 出口成韵',
    jaArchetype: '言葉の紡ぎ手 · 華麗な表現',
    tagline: '字句间自带韵律与说服力，擅长用故事与表达打动人心',
    jaTagline: '洗練された言葉とリズムで、想いを鮮やかに伝える才能',
    shortTrait: '辞章出众 · 表达吸睛',
    jaShortTrait: '優れた文章力 · 弁才',
    plainNote: '「词馆」为古时翰林修辞之署，专主文采、口才与内容输出力。命带词馆者非常适合写作、演讲、品牌策划、教育与自媒体创作。',
    jaPlainNote: '「詞館」は文章・語学・プレゼンの才を象徴する星。伝える仕事で確かな存在感を放ちます。',
    traits: ['语言节奏感与感染力佳', '擅长提炼观点讲好故事', '适合写作演讲与内容业'],
    jaTraits: ['人を惹く言葉の力', '構成力と表現センス', '発信・企画での強み'],
  }),
  makeSpiritCard({
    id: 'wenqu',
    category: 'talent',
    image: wenquImg,
    motif: 'dipper',
    rarityTier: 'mainstream',
    code: 'WEN-QU',
    sealChar: '曲',
    accentColor: '#66638A',
    haloTint: 'rgba(102, 99, 138, 0.16)',
    cnName: '文曲星灵',
    jaName: '文曲星霊',
    archetype: '灵动雅才 · 艺文双栖',
    jaArchetype: '感性の才人 · 芸術と機転',
    tagline: '不只懂理性逻辑，更拥有对音乐、影像与美学的灵动感知力',
    jaTagline: '論理だけでなく、音楽や美術・機転に宿る柔らかな才能',
    shortTrait: '艺文灵性 · 才思敏捷',
    jaShortTrait: '芸術的感性 · 機知',
    plainNote: '「文曲」偏重感性才华、艺术美学与临场急智。命带文曲者思维鲜活不死板，懂得把专业内容做出美感与辨识度。',
    jaPlainNote: '「文曲」は感性・芸術性・しなやかな機転を司る星。独自の世界観づくりに強みを発揮します。',
    traits: ['审美品味自带灵气', '临场应变与表达流畅', '艺术与跨界创作力强'],
    jaTraits: ['瑞々しい美的感覚', 'しなやかな発想力', 'クリエイティブ適性'],
  }),
  makeSpiritCard({
    id: 'jinyu',
    category: 'talent',
    motif: 'cloudsteed',
    rarityTier: 'mainstream',
    code: 'JIN-YU',
    sealChar: '輿',
    accentColor: '#AD8346',
    haloTint: 'rgba(173, 131, 70, 0.16)',
    cnName: '金舆华车',
    jaName: '金輿の華車',
    archetype: '雍容雅客 · 质感人生',
    jaArchetype: '雅な乗輿 · 洗練された豊かさ',
    tagline: '如古时贵人所乘华车，天生偏爱体面质感，容易结识高阶同频圈层',
    jaTagline: '品格ある佇まいと美意識が、上質な暮らしと良縁を招く',
    shortTrait: '体面质感 · 良缘助益',
    jaShortTrait: '上品な暮らし · 良き伴侶縁',
    plainNote: '「金舆」为古之黄金车驾，主温和贤淑、生活体面与婚姻伴侣之助。命带金舆者审美在线、重视生活品质，往往越懂得善待自己，贵气越显。',
    jaPlainNote: '「金輿」は高貴な乗り物を象徴し、品格ある暮らしや良縁・快適な環境運を育みます。',
    traits: ['举止体面注重质感', '易获伴侣或贵圈助益', '审美讲究不流于粗糙'],
    jaTraits: ['洗練されたライフスタイル', '良縁と周囲からの恩恵', '温厚で品のある佇まい'],
  }),
  makeSpiritCard({
    id: 'fengge',
    category: 'talent',
    image: fenggeImg,
    motif: 'phoenix',
    rarityTier: 'mainstream',
    code: 'FENG-GE',
    sealChar: '鳳',
    accentColor: '#A65D56',
    haloTint: 'rgba(166, 93, 86, 0.16)',
    cnName: '凤阁星灵',
    jaName: '鳳閣星霊',
    archetype: '高阁雅韵者 · 美学筑梦',
    jaArchetype: '鳳閣の美意識 · 華やぐ感性',
    tagline: '如居凌云凤阁，对空间、服饰、建筑与器物美学有着天生的挑剔眼光',
    jaTagline: '空間や造形・装いへの気高い美意識で、洗練を形にする',
    shortTrait: '空间美学 · 气度清贵',
    jaShortTrait: '造形美・気品 · 芸術観',
    plainNote: '「凤阁」主风雅、审美与精巧技艺。命带凤阁者极具审美自觉，无论是家居陈设、视觉设计还是文化策展，都能做出令人眼前一亮的格调。',
    jaPlainNote: '「鳳閣」は優雅な美意識と空間・造形センスを司る星。洗練された世界観を築きます。',
    traits: ['对色彩与空间极敏感', '自带清贵不俗的气韵', '擅长精雕细琢出精品'],
    jaTraits: ['空間と彩りの鋭い感覚', '気品ある佇まい', '美を仕上げるこだわり'],
  }),
  makeSpiritCard({
    id: 'mochi',
    category: 'talent',
    motif: 'scroll',
    rarityTier: 'mainstream',
    code: 'MO-CHI',
    sealChar: '墨',
    accentColor: '#485A68',
    haloTint: 'rgba(72, 90, 104, 0.16)',
    cnName: '墨池书灵',
    jaName: '墨池の書霊',
    archetype: '翰墨静修者 · 笔耕不辍',
    jaArchetype: '墨池の修学者 · 静かな研鑽',
    tagline: '沉得住气打磨一门手艺，越是静水深流的作品越经得起时间检验',
    jaTagline: '静かな集中力で技を磨き、時を超える確かな作品を生み出す',
    shortTrait: '翰墨定力 · 深耕出彩',
    jaShortTrait: '深い集中力 · 確かな技芸',
    plainNote: '「墨池」象征书法、学术与深度研究之功。命见墨池者不浮躁、肯下笨功夫，往往凭一份深耕多年的真本事站稳行业口碑。',
    jaPlainNote: '「墨池」は書画・研究・専門技術の粘り強い研鑽を象徴する星です。',
    traits: ['专注力深厚能坐冷板凳', '擅长沉淀可传承的作品', '气质沉静自带书卷味'],
    jaTraits: ['揺るがない集中力', '時間とともに磨かれる技', '知的な静けさ'],
  }),
  makeSpiritCard({
    id: 'longchi',
    category: 'talent',
    motif: 'jade',
    rarityTier: 'mainstream',
    code: 'LONG-CHI',
    sealChar: '池',
    accentColor: '#4B747E',
    haloTint: 'rgba(75, 116, 126, 0.16)',
    cnName: '龙池清灵',
    jaName: '龍池の清霊',
    archetype: '清池雅匠 · 巧思精工',
    jaArchetype: '清池の匠 · 繊細な技芸',
    tagline: '心细如发又不失清雅灵气，最擅长把精微技艺做到炉火纯青',
    jaTagline: '細やかな手仕事と澄んだ感性で、精巧な美を仕上げる',
    shortTrait: '巧思技艺 · 清雅灵秀',
    jaShortTrait: '精緻な技術 · 澄んだ感性',
    plainNote: '「龙池」常与凤阁相映，主聪慧巧思、音乐审美与精密技能。命带龙池者动手能力与审美鉴赏力俱佳，容易凭独门手艺赢得赞誉。',
    jaPlainNote: '「龍池」は繊細な技術・音楽や工芸の感性を後押しする優雅な星です。',
    traits: ['精工细作巧思非凡', '对音律器物有高鉴赏力', '清秀灵动不易流俗'],
    jaTraits: ['精密で丁寧な技量', '音や美への高い感受性', '清らかな品性'],
  }),
  makeSpiritCard({
    id: 'shiling',
    category: 'talent',
    image: shilingImg,
    motif: 'dipper',
    rarityTier: 'mainstream',
    rarityHint: '12%',
    code: 'SHI-LING',
    sealChar: '靈',
    accentColor: '#675D86',
    haloTint: 'rgba(103, 93, 134, 0.16)',
    cnName: '十灵慧星',
    jaName: '十霊の慧星',
    archetype: '通灵妙悟者 · 一点即通',
    jaArchetype: '直感の慧星 · 冴えわたる悟り',
    tagline: '第六感与悟性天生比常人快半拍，总能在细微处听见弦外之音',
    jaTagline: '言葉にならない気配を瞬時に読み取る、澄んだ直感と霊性',
    shortTrait: '悟性超然 · 灵觉敏锐',
    jaShortTrait: '鋭い直感 · 高い理解力',
    plainNote: '「十灵日」为古传十个最具灵性的日柱（甲辰、乙亥、丙辰、丁酉、戊午、庚戌、庚寅、辛亥、壬寅、癸未），主聪颖敏悟、艺术直觉与玄学哲学慧根。',
    jaPlainNote: '「十霊日」は古来より高い直感力・芸術的霊感・洞察力を宿すとされる特別な日柱です。',
    traits: ['第六感准且领悟极快', '对人文艺术与玄学有缘', '总能一眼看透隐含逻辑'],
    jaTraits: ['冴えわたる直感力', '芸術・哲学への深い感性', '本質を瞬時に掴む慧眼'],
  }),

  // =========================================================================
  // 三、官祿帝座 (12 張)
  // =========================================================================
  {
    id: 'dizuo',
    category: 'career',
    image: dizuoImg,
    motif: 'crown',
    rarityTier: 'core',
    code: 'DI-ZUO',
    sealChar: '帝',
    accentColor: '#8B5A3C',
    haloTint: 'rgba(176, 134, 68, 0.18)',
    copy: {
      'zh-TW': {
        name: '帝座星靈',
        archetype: '紫微定鼎者 · 雍容主場',
        tagline: '不必高聲喧嘩，只要站在核心位置，自然就擁有穩住全場的氣度',
        shortTrait: '氣度雍容 · 自帶主場',
        plainNote:
          '「帝座」合參八字日主帝旺與紫微北斗帝星格局，象徵獨立自主的王者定力與尊貴氣場。你骨子裡有高標準與榮譽感，不願委屈將就，越是獨當一面或創立自有品牌越能展現光芒。',
        traits: ['自帶核心定力與氣度', '有高標準與長期格局', '適合掌舵或創立品牌'],
      },
      'zh-CN': {
        name: '帝座星灵',
        archetype: '紫微定鼎者 · 雍容主场',
        tagline: '不必高声喧哗，只要站在核心位置，自然就拥有稳住全场的气度',
        shortTrait: '气度雍容 · 自带主场',
        plainNote:
          '「帝座」合参八字日主帝旺与紫微北斗帝星格局，象征独立自主的王者定力与尊贵气场。你骨子里有高标准与荣誉感，不愿委屈将就，越是独当一面或创立自有品牌越能展现光芒。',
        traits: ['自带核心定力与气度', '有高标准与长期格局', '适合掌舵或创立品牌'],
      },
      'ja-JP': {
        name: '帝座の星霊',
        archetype: '揺るがぬ中心 · 気品ある主導力',
        tagline: '静かな佇まいの奥に確かな誇りを秘め、自然と場の中心を定める',
        shortTrait: '堂々たる風格 · 自立心',
        plainNote:
          '「帝座」は八字の帝旺と紫微星（北斗の帝星）の気韻を重ねた格調高い星です。高い美意識と誇りを持ち、誰かの影に隠れるより自分の旗を掲げるほど本領が花開きます。',
        traits: ['自然と人を惹きつける風格', '高い基準と誇り', '独立・リーダー向き'],
      },
    },
  },
  {
    id: 'lushen',
    category: 'career',
    image: lushenImg,
    motif: 'ruyi',
    rarityTier: 'core',
    code: 'LU-SHEN',
    sealChar: '祿',
    accentColor: '#B5843B',
    haloTint: 'rgba(181, 132, 59, 0.16)',
    copy: {
      'zh-TW': {
        name: '祿神財靈',
        archetype: '豐盈掌櫃 · 踏實生財',
        tagline: '懂得把日子過出溫潤煙火氣，靠自己的一技之長穩穩積累底氣',
        shortTrait: '自給豐足 · 務實聚財',
        plainNote:
          '「祿神」代表衣食無憂與自身的生財根基。命帶祿神的人不一定追求一夜暴富，卻很懂得經營現金流、打磨安身立命的本事，生活裡自帶一份踏實豐盛的福氣與品味。',
        traits: ['理財務實有安全感', '重視生活質感與享受', '靠專業本事細水長流'],
      },
      'zh-CN': {
        name: '禄神财灵',
        archetype: '丰盈掌柜 · 踏实生财',
        tagline: '懂得把日子过出温润烟火气，靠自己的一技之长稳稳积累底气',
        shortTrait: '自给丰足 · 务实聚财',
        plainNote:
          '「禄神」代表衣食无忧与自身的生财根基。命带禄神的人不一定追求一夜暴富，却很懂得经营现金流、打磨安身立命的本事，生活里自带一份踏实丰盛的福气与品味。',
        traits: ['理财务实有安全感', '重视生活质感与享受', '靠专业本事细水长流'],
      },
      'ja-JP': {
        name: '禄神の財霊',
        archetype: '実りの守り手 · 着実な豊かさ',
        tagline: '確かな腕と暮らしの美意識で、安心できる豊かさを育てる',
        shortTrait: '堅実な財運 · 自立心',
        plainNote:
          '「禄神（建禄）」は自分の力で衣食と豊かさを築く星です。一攫千金よりも確かなスキルや堅実な積み上げに強く、日々の暮らしを丁寧に楽しむ才覚に恵まれています。',
        traits: ['堅実で安心感のある金運', '暮らしの質を大切にする', '手に職・専門性で安定'],
      },
    },
  },
  {
    id: 'qisha',
    category: 'career',
    image: qishaImg,
    motif: 'sword',
    rarityTier: 'core',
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
    id: 'tianguan',
    category: 'career',
    motif: 'seal',
    rarityTier: 'core',
    code: 'TIAN-GUAN',
    sealChar: '官',
    accentColor: '#486880',
    haloTint: 'rgba(72, 104, 128, 0.16)',
    copy: {
      'zh-TW': {
        name: '天官貴人',
        archetype: '清正掌職者 · 晉階有道',
        tagline: '行事得體有章法，容易在大平台、管理職或公信領域步步高升',
        shortTrait: '名望晉階 · 得體有度',
        plainNote:
          '「天官貴人」主仕途、職級晉升與公信力。命帶天官的人懂得拿捏規則與人情的平衡，既能把事辦得漂漂亮亮，又不失溫潤分寸，特別容易受到上位者賞識與重要職位託付。',
        traits: ['善於拿捏組織與規則', '晉升與名望運勢佳', '處事得體令人信服'],
      },
      'zh-CN': {
        name: '天官贵人',
        archetype: '清正掌职者 · 进阶有道',
        tagline: '行事得体有章法，容易在大平台、管理职或公信领域步步高升',
        shortTrait: '名望进阶 · 得体有度',
        plainNote:
          '「天官贵人」主仕途、职级晋升与公信力。命带天官的人懂得拿捏规则与人情的平衡，既能把事办得漂漂亮亮，又不失温润分寸，特别容易受到上位者赏识与重要职位托付。',
        traits: ['善于拿捏组织与规则', '晋升与名望运势佳', '处事得体令人信服'],
      },
      'ja-JP': {
        name: '天官貴人',
        archetype: '品格ある昇進者 · 秩序と信望',
        tagline: '節度ある振る舞いと実務力で、組織や社会から確かな評価を得る',
        shortTrait: '昇進・栄達 · 高い信望',
        plainNote:
          '「天官貴人」は地位・名誉・着実な昇進を後押しする吉星です。ルールと人の心の双方を尊重できるため、管理職や公的領域、大きな舞台で信頼を集めやすい気質です。',
        traits: ['礼節とバランスの良さ', '目上からの引き立て運', '組織を動かす実務力'],
      },
    },
  },
  {
    id: 'jiangxing',
    category: 'career',
    motif: 'sword',
    rarityTier: 'core',
    code: 'JIANG-XING',
    sealChar: '將',
    accentColor: '#3D546E',
    haloTint: 'rgba(61, 84, 110, 0.15)',
    copy: {
      'zh-TW': {
        name: '將星統帥',
        archetype: '定盤領袖 · 氣場擔當',
        tagline: '場面越亂心裡越靜，天生懂得排兵布陣、把團隊帶回正軌',
        shortTrait: '統籌氣場 · 臨危不亂',
        plainNote:
          '「將星」如古代軍中中軍帥旗，代表組織力、威望與扛事的格局。命帶將星並不意味強勢霸道，而是當別人猶豫觀望時，你自然有主見與擔當，能穩住局面並凝聚眾人。',
        traits: ['天生具統籌與定力', '關鍵時刻敢扛責任', '格局開闊不拘小節'],
      },
      'zh-CN': {
        name: '将星统帅',
        archetype: '定盘领袖 · 气场担当',
        tagline: '场面越乱心里越静，天生懂得排兵布阵、把团队带回正轨',
        shortTrait: '统筹气场 · 临危不乱',
        plainNote:
          '「将星」如古代军中帅旗，代表组织力、威望与扛事的格局。命带将星并不意味强势霸道，而是当别人犹豫观望时，你自然有主见与担当，能稳住局面并凝聚众人。',
        traits: ['天生具统筹与定力', '关键时刻敢扛责任', '格局开阔不拘小节'],
      },
      'ja-JP': {
        name: '将星の統率者',
        archetype: '静かな指揮官 · ぶれない芯',
        tagline: '迷いのある場でも全体を見渡し、凛とした判断で道筋を示す',
        shortTrait: '統率力 · 高い視座',
        plainNote:
          '「将星」は集団の中心に立つ統率力と品格の象徴です。声高に主張せずとも周囲が自然と頼りたくなる落ち着きと、物事を大局からまとめる力量を備えています。',
        traits: ['全体を見渡す大局観', '頼られるリーダーシップ', 'プレッシャーに強い静けさ'],
      },
    },
  },
  makeSpiritCard({
    id: 'yangren',
    category: 'career',
    motif: 'sword',
    rarityTier: 'mainstream',
    code: 'YANG-REN',
    sealChar: '刃',
    accentColor: '#9E4B42',
    haloTint: 'rgba(158, 75, 66, 0.16)',
    cnName: '羊刃剑灵',
    jaName: '羊刃の剣霊',
    archetype: '锋芒侠客 · 孤勇定胜',
    jaArchetype: '鋭剣の開拓者 · 圧倒的突破力',
    tagline: '骨子里藏着不服输的刚烈底气，越是硬仗越能亮出定海神针般的锋芒',
    jaTagline: '退かぬ胆力と鋭い行動力で、困難な局面を一気に切り拓く',
    shortTrait: '胆魄极强 · 刚毅担当',
    jaShortTrait: '強い胆力 · 勝負強さ',
    plainNote: '「羊刃」是帝旺之极刚气场，古称「驾杀为权」。现代命带羊刃者抗压能力、执行力与护短担当极强，只要善加收束节奏，便能成一方猛将。',
    jaPlainNote: '「羊刃」は帝旺の極みに宿る強い推進力と勝負強さ。節度をもって活かせば大きな成果を掴みます。',
    traits: ['极强抗压与破局胆魄', '认准目标一往无前', '适合高强度竞争或创业'],
    jaTraits: ['揺るがぬ勝負度胸', '目標への真っ直ぐな推進力', '逆境で輝く底力'],
  }),
  makeSpiritCard({
    id: 'kuigang',
    category: 'career',
    image: kuigangImg,
    motif: 'crown',
    rarityTier: 'rare',
    rarityHint: '6.6%',
    code: 'KUI-GANG',
    sealChar: '罡',
    accentColor: '#7A4C3E',
    haloTint: 'rgba(122, 76, 62, 0.17)',
    cnName: '魁罡星君',
    jaName: '魁罡星君',
    archetype: '绝顶统帅 · 聪明果决',
    jaArchetype: '孤高の統率者 · 鋭敏な決断',
    tagline: '庚辰、庚戌、壬辰、戊戌四柱绝伦，天生自带不容小觑的威严与慧根',
    jaTagline: '際立つ明晰さと誇り高い志で、自ら道を切り拓く強い格局',
    shortTrait: '聪明刚毅 · 掌权格局',
    jaShortTrait: '明晰な頭脳 · 強い統率力',
    plainNote: '「魁罡」是传统命学极负盛名的强格日柱，主才智出众、临事果断、极重原则与体面。命带魁罡者不甘平庸，越是独立掌权或专精高壁垒赛道越显锋芒。',
    jaPlainNote: '「魁罡」は強い意志・高い知性・リーダーの風格を備える名格です。独立心と責任感で頭角を現します。',
    traits: ['思维锋利决策极快', '自带不怒自威的秩序感', '重原则讲义气不随大流'],
    jaTraits: ['明晰で速い判断力', '凛とした存在感', '高い理想と信念'],
  }),
  makeSpiritCard({
    id: 'jinshen_ji',
    category: 'career',
    motif: 'cloudsteed',
    rarityTier: 'mainstream',
    code: 'JIN-SHEN',
    sealChar: '進',
    accentColor: '#5B7C6A',
    haloTint: 'rgba(91, 124, 106, 0.15)',
    cnName: '进神星灵',
    jaName: '進神星霊',
    archetype: '步步登高者 · 持续进化',
    jaArchetype: '躍進の星霊 · 着実な飛躍',
    tagline: '自带向上生长的惯性，哪怕起点寻常也能凭韧劲一阶一阶走上高处',
    jaTagline: '一歩ずつ着実に高みへ登り続ける、たゆまぬ成長エネルギー',
    shortTrait: '进取不息 · 后劲绵长',
    jaShortTrait: '向上心 · 息の長い成長',
    plainNote: '「进神」（甲子、甲午、己卯、己酉）主事业持续晋升、心态积极向上。命带进神者懂得复盘迭代，人生曲线往往呈稳健爬坡态势。',
    jaPlainNote: '「進神」は前進と着実な昇華を象徴する星。日々の積み上げが大きな飛躍へとつながります。',
    traits: ['成长型思维越走越稳', '执行扎实不轻言放弃', '中后期事业后劲显著'],
    jaTraits: ['絶え間ない自己更新', '粘り強い実行力', '中長期で伸びる運勢'],
  }),
  makeSpiritCard({
    id: 'anlu',
    category: 'career',
    motif: 'vault',
    rarityTier: 'mainstream',
    code: 'AN-LU',
    sealChar: '暗',
    accentColor: '#8B7048',
    haloTint: 'rgba(139, 112, 72, 0.16)',
    cnName: '暗禄星君',
    jaName: '暗禄星君',
    archetype: '隐锋聚财者 · 意外得助',
    jaArchetype: '陰の財福星 · 隠れた後押し',
    tagline: '不显山不露水却常有暗财暗助，看似山穷水尽时总藏一笔稳妥退路',
    jaTagline: '表には出なくとも、いざという時に確かな財と助けが巡る',
    shortTrait: '暗中生财 · 隐秘护持',
    jaShortTrait: '隠れた財運 · 思いがけぬ支援',
    plainNote: '「暗禄」取禄神六合之位，代表不易被旁人察觉的隐性资源、副业管道与雪中送炭之贵人。命带暗禄者特别适合低调积累长期资产。',
    jaPlainNote: '「暗禄」は目立たない形で豊かな資源や副収入・陰の援助をもたらす吉星です。',
    traits: ['常有隐性渠道与偏财缘', '危急时刻总有暗助托底', '低调务实更易留住财富'],
    jaTraits: ['隠れた収益や人脈の縁', '窮地を支える見えない助け', '堅実に資産を育てる力'],
  }),
  makeSpiritCard({
    id: 'jiedu',
    category: 'career',
    motif: 'seal',
    rarityTier: 'mainstream',
    code: 'JIE-DU',
    sealChar: '節',
    accentColor: '#4D687A',
    haloTint: 'rgba(77, 104, 122, 0.16)',
    cnName: '节度贵人',
    jaName: '節度貴人',
    archetype: '持节掌衡者 · 节奏大师',
    jaArchetype: '節度の守り手 · 秩序と品格',
    tagline: '进退有据、松紧得法，最擅长在长期项目与团队治理中稳稳掌舵',
    jaTagline: '引き際と攻め時を見極め、長期の計画を美しくまとめ上げる',
    shortTrait: '进退有节 · 掌局稳健',
    jaShortTrait: '優れたバランス感 · 統制力',
    plainNote: '「节度贵人」古主一方节度使之权，象征克制、章法与长周期调度能力。命带此星者处事沉着有节律，最易在大机构或跨部门项目中担任关键角色。',
    jaPlainNote: '「節度貴人」は計画性と節度あるリーダーシップを象徴し、信頼される要職に適しています。',
    traits: ['极佳的节奏感与分寸感', '擅长统筹长周期大项目', '稳健克制赢得高层信赖'],
    jaTraits: ['的確なペース配分', '大規模計画の推進力', '落ち着いた信頼感'],
  }),
  makeSpiritCard({
    id: 'santai',
    category: 'career',
    motif: 'crown',
    rarityTier: 'mainstream',
    code: 'SAN-TAI',
    sealChar: '台',
    accentColor: '#7B6448',
    haloTint: 'rgba(123, 100, 72, 0.16)',
    cnName: '三台星君',
    jaName: '三台星君',
    archetype: '登台显名者 · 气宇轩昂',
    jaArchetype: '栄達の星君 · 確かな信望',
    tagline: '如古之三公高台，待人光明磊落，越走上公开舞台越显声望分量',
    jaTagline: '公明正大な姿勢が人望を集め、大きな舞台で名を高める',
    shortTrait: '名望加身 · 正大光明',
    jaShortTrait: '高い社会的評価 · 堂々たる風格',
    plainNote: '「三台」主社会地位、公众声望与稳健升迁。命带三台者做事敞亮不耍小聪明，越是透明公开的赛道越能赢得长期认可。',
    jaPlainNote: '「三台」は社会的な名望・信頼・順調なステップアップを後押しする吉星です。',
    traits: ['光明磊落自带公信力', '适合公开舞台与管理职', '名声与实力同步累积'],
    jaTraits: ['公明正大な人望', '公の場で輝く存在感', '実力と評価の好循環'],
  }),
  makeSpiritCard({
    id: 'jin_feng',
    category: 'career',
    motif: 'vault',
    rarityTier: 'mainstream',
    code: 'JIN-GUI',
    sealChar: '匱',
    accentColor: '#A97E3B',
    haloTint: 'rgba(169, 126, 59, 0.16)',
    cnName: '金匮藏宝',
    jaName: '金匱の宝蔵',
    archetype: '聚宝守库者 · 财源厚实',
    jaArchetype: '宝蔵の守り手 · 豊かな蓄財運',
    tagline: '如古时秘藏典籍与珍宝的金匮，既懂得开源生财，更擅长稳稳守库',
    jaTagline: '稼ぐ力だけでなく、価値ある資産を大切に守り育てる才覚',
    shortTrait: '聚财守库 · 积厚流光',
    jaShortTrait: '確かな蓄財力 · 資産形成',
    plainNote: '「金匮」为十二值神中的聚财吉星，主财帛丰盈、资产沉淀与文书契约之利。命带金匮者对价值有敏锐直觉，善于把劳动成果沉淀为长久资产。',
    jaPlainNote: '「金匱」は財産・知識・信用を着実に蓄え、守る力に恵まれた吉星です。',
    traits: ['天生懂得留存与复利', '对优质资产眼光精准', '财务安全感日益厚实'],
    jaTraits: ['複利で育てる堅実さ', '本質的な価値を見抜く目', '揺るがない経済基盤'],
  }),

  // =========================================================================
  // 四、桃花機緣 (8 張)
  // =========================================================================
  {
    id: 'taohua',
    category: 'charm',
    image: taohuaImg,
    motif: 'lotus',
    rarityTier: 'core',
    code: 'TAO-HUA',
    sealChar: '桃',
    accentColor: '#C27A76',
    haloTint: 'rgba(194, 122, 118, 0.16)',
    copy: {
      'zh-TW': {
        name: '桃花星靈',
        archetype: '春風魅力者 · 氛圍靈動',
        tagline: '舉手投足自帶柔光與感染力，總能在人群裡留下難忘的餘韻',
        shortTrait: '審美吸睛 · 觀眾緣佳',
        plainNote:
          '「桃花（咸池）」在命理裡絕不只是感情運，更代表極佳的審美天賦、表現力與人際磁場。帶這份氣質的你，適合做內容、美學、品牌或與人深度交流的工作，越做自己越發光。',
        traits: ['自帶氛圍感與好人緣', '審美與表達感染力強', '情緒感知敏銳鮮活'],
      },
      'zh-CN': {
        name: '桃花星灵',
        archetype: '春风魅力者 · 氛围灵动',
        tagline: '举手投足自带柔光与感染力，总能在人群里留下难忘的余韵',
        shortTrait: '审美吸睛 · 观众缘佳',
        plainNote:
          '「桃花（咸池）」在命理里绝不只是感情运，更代表极佳的审美天赋、表现力与人际磁场。带这份气质的你，适合做内容、美学、品牌或与人深度交流的工作，越做自己越发光。',
        traits: ['自带氛围感与好人缘', '审美与表达感染力强', '情绪感知敏锐鲜活'],
      },
      'ja-JP': {
        name: '桃花の星霊',
        archetype: '華やぎの表現者 · 惹きつける余韻',
        tagline: '自然な愛嬌と美意識が、人との距離をふわりと近づける',
        shortTrait: '華やかな魅力 · 表現力',
        plainNote:
          '「桃花（咸池）」は恋愛縁にとどまらず、人を惹きつける華やぎと美的センスを司ります。発信やクリエイティブ、人と向き合う場で本来の魅力が生き生きと咲きます。',
        traits: ['自然体の華やかさ', '繊細な美的感覚', '心を開く親しみやすさ'],
      },
    },
  },
  {
    id: 'hongluan',
    category: 'charm',
    image: hongluanImg,
    motif: 'phoenix',
    rarityTier: 'core',
    code: 'HONG-LUAN',
    sealChar: '鸞',
    accentColor: '#C4615A',
    haloTint: 'rgba(196, 97, 90, 0.16)',
    copy: {
      'zh-TW': {
        name: '紅鸞喜靈',
        archetype: '良緣吉慶者 · 溫熱綻放',
        tagline: '心底住著明亮喜氣，善於把遇見釀成真誠長久的雙向奔赴',
        shortTrait: '正緣喜氣 · 溫熱真摯',
        plainNote:
          '「紅鸞、天喜」是傳統命盤裡最具幸福感的吉曜，主佳偶良緣、家宅歡欣與人生喜事。不同於短暫熱鬧，紅鸞重的是真誠與歸屬感，常讓你在人際與情感裡收穫暖心回應。',
        traits: ['感情真摯重長久陪伴', '容易迎來人生好消息', '笑容與情緒極具感染力'],
      },
      'zh-CN': {
        name: '红鸾喜灵',
        archetype: '良缘吉庆者 · 温热绽放',
        tagline: '心底住着明亮喜气，善于把遇见酿成真诚长久的双向奔赴',
        shortTrait: '正缘喜气 · 温热真挚',
        plainNote:
          '「红鸾、天喜」是传统命盘里最具幸福感的吉曜，主佳偶良缘、家宅欢欣与人生喜事。不同于短暂热闹，红鸾重的是真诚与归属感，常让你在人际与情感里收获暖心回应。',
        traits: ['感情真挚重长久陪伴', '容易迎来人生好消息', '笑容与情绪极具感染力'],
      },
      'ja-JP': {
        name: '紅鸞の喜霊',
        archetype: '良縁の慶び手 · 温かな結びつき',
        tagline: '真っ直ぐな温もりが、大切なご縁と嬉しい節目を運んでくる',
        shortTrait: '良縁・慶事 · 素直な温もり',
        plainNote:
          '「紅鸞・天喜」は良縁や慶事、心が弾む出会いを象徴する明るい吉星です。表面的な華やかさ以上に、誠実で長く寄り添える関係性を育む力に恵まれています。',
        traits: ['実直で温かな愛情運', '嬉しい転機を呼び込む', '周囲を明るくする笑顔'],
      },
    },
  },
  {
    id: 'yima',
    category: 'charm',
    image: yimaImg,
    motif: 'cloudsteed',
    rarityTier: 'core',
    code: 'YI-MA',
    sealChar: '驛',
    accentColor: '#4A7C7E',
    haloTint: 'rgba(74, 124, 126, 0.16)',
    copy: {
      'zh-TW': {
        name: '驛馬行者',
        archetype: '乘風遠遊者 · 跨界破圈',
        tagline: '停在原地會悶，一換風景、一踏上旅途，好運與靈感就全來了',
        shortTrait: '跨界視野 · 動中生財',
        plainNote:
          '「驛馬」原指古時傳遞訊息的快馬，在現代代表旅行、異地發展、跨境合作與快速適應力。命帶驛馬的人不適合一成不變的格子間，越是走出去看世界、跨領域連結，越能打開大局面。',
        traits: ['適應新環境速度極快', '異地與跨界常藏貴人', '行動力強不懼變化'],
      },
      'zh-CN': {
        name: '驿马行者',
        archetype: '乘风远游者 · 跨界破圈',
        tagline: '停在原地会闷，一换风景、一踏上旅途，好运与灵感就全来了',
        shortTrait: '跨界视野 · 动中生财',
        plainNote:
          '「驿马」原指古时传递讯息的快马，在现代代表旅行、异地发展、跨境合作与快速适应力。命带驿马的人不适合一成不变的格子间，越是走出去看世界、跨领域连接，越能打开大局面。',
        traits: ['适应新环境速度极快', '异地与跨界常藏贵人', '行动力强不惧变化'],
      },
      'ja-JP': {
        name: '駅馬の旅人',
        archetype: '風を駆ける越境者 · 広がる地平',
        tagline: '軽やかに一歩外へ踏み出すほど、新しい景色と好機が開ける',
        shortTrait: '高い行動範囲 · 越境力',
        plainNote:
          '「駅馬」は移動・旅・新天地での飛躍を象徴する星です。同じ場所に留まるより、旅や異分野との交流、海外・遠方とのご縁の中に大きな成長の鍵が隠れています。',
        traits: ['新環境への高い適応力', '旅や移動が運気の起爆剤', '軽やかで広い視野'],
      },
    },
  },
  makeSpiritCard({
    id: 'tianxi',
    category: 'charm',
    image: tianxiImg,
    motif: 'lantern',
    rarityTier: 'mainstream',
    code: 'TIAN-XI',
    sealChar: '喜',
    accentColor: '#C7725E',
    haloTint: 'rgba(199, 114, 94, 0.16)',
    cnName: '天喜星灵',
    jaName: '天喜星霊',
    archetype: '迎春报喜者 · 明朗舒心',
    jaArchetype: '慶びの使者 · 明るい笑顔',
    tagline: '像春日檐下亮起的暖灯，笑意真挚，总能把好心情与喜事带给身边人',
    jaTagline: '春の陽だまりのような明るさで、嬉しい出来事と笑顔を招く',
    shortTrait: '吉庆明朗 · 亲和喜气',
    jaShortTrait: '慶事の巡り · 親しみやすさ',
    plainNote: '「天喜」与红鸾对宫相望，主欢欣庆贺、人缘和美与家庭添喜。命带天喜者乐观开朗、善于发现生活中的闪光瞬间，很容易成为朋友圈里的开心果。',
    jaPlainNote: '「天喜」は喜び事・良縁・場を和ませる明朗さをもたらす吉星です。',
    traits: ['自带明朗感染力与笑意', '常遇升迁迁居等喜庆事', '待人热忱容易收获偏爱'],
    jaTraits: ['周囲を照らす明るさ', '嬉しい節目や慶事の縁', '愛される素直さ'],
  }),
  makeSpiritCard({
    id: 'hongyan',
    category: 'charm',
    image: hongyanImg,
    motif: 'lotus',
    rarityTier: 'mainstream',
    code: 'HONG-YAN',
    sealChar: '艷',
    accentColor: '#B85C67',
    haloTint: 'rgba(184, 92, 103, 0.16)',
    cnName: '红艳星灵',
    jaName: '紅艶星霊',
    archetype: '炽韵缪斯 · 浪漫磁场',
    jaArchetype: '華やぎのミューズ · 濃密な感性',
    tagline: '情绪鲜活浪漫，举手投足自带电影般的氛围张力与独特辨识度',
    jaTagline: '豊かな感受性と華やかな存在感で、人の記憶に深く残る魅力',
    shortTrait: '魅力鲜明 · 浪漫多情',
    jaShortTrait: '印象的な華やかさ · 豊かな情熱',
    plainNote: '「红艳」主浓烈的情感体验、艺术张力与极高的第一眼辨识度。在现代，只要守住边界与节奏，这份独特魅力在时尚、演艺、品牌与创作中极具号召力。',
    jaPlainNote: '「紅艶」は印象的な華やぎと豊かな感受性を表す星。表現やクリエイティブで強い吸引力を放ちます。',
    traits: ['极具辨识度与镜头感', '情感细腻丰富富有浪漫', '擅长用魅力带动人群关注'],
    jaTraits: ['強い存在感と華', '豊かで真っ直ぐな情熱', '表現・発信での吸引力'],
  }),
  makeSpiritCard({
    id: 'qiangwai_taohua',
    category: 'charm',
    motif: 'phoenix',
    rarityTier: 'mainstream',
    code: 'OUT-TAOHUA',
    sealChar: '芳',
    accentColor: '#C06E78',
    haloTint: 'rgba(192, 110, 120, 0.16)',
    cnName: '墙外桃花',
    jaName: '牆外桃花',
    archetype: '破圈芳华者 · 公众磁吸',
    jaArchetype: '開かれた華 · 高い大衆人気',
    tagline: '一枝芳华探出院墙，越走向大众视野、内容舞台与跨界社交越容易出圈',
    jaTagline: '広い世界へ出るほど注目が集まる、オープンな魅力と人気運',
    shortTrait: '公众缘佳 · 破圈吸睛',
    jaShortTrait: '高い人気運 · 社交の広がり',
    plainNote: '桃花落于日支或时支称为「墙外桃花」，现代最适合转化为观众缘、客户缘与个人IP影响力，感情上则贵在明晰边界、精选同频伴侣。',
    jaPlainNote: '日支・時支に咲く桃花は、大衆人気・顧客縁・ブランド発信力として非常に強く働きます。',
    traits: ['极佳的观众缘与传播力', '越公开表达越容易吸粉', '社交场域轻松破冰'],
    jaTraits: ['広い層からの好感度', '発信や接客で光る華', '自然な社交センス'],
  }),
  makeSpiritCard({
    id: 'liuxia',
    category: 'charm',
    motif: 'cloudsteed',
    rarityTier: 'mainstream',
    code: 'LIU-XIA',
    sealChar: '霞',
    accentColor: '#B86A54',
    haloTint: 'rgba(184, 106, 84, 0.16)',
    cnName: '流霞赤灵',
    jaName: '流霞の赤霊',
    archetype: '晚霞逐光者 · 炽诚鲜明',
    jaArchetype: '夕映えの旅人 · 鮮やかな情熱',
    tagline: '如天际流霞热烈坦荡，性情真挚不虚伪，关键时刻总能迸发惊人爆发力',
    jaTagline: '夕焼けのように真っ直ぐで鮮やか。情熱が人生に彩りを添える',
    shortTrait: '性情炽诚 · 爆发力强',
    jaShortTrait: '真っ直ぐな情熱 · 鮮やかな個性',
    plainNote: '「流霞」古传提醒留意出行与作息平安，现代亦代表极强的情感张力与真性情。懂得劳逸结合、稳住情绪节拍时，最能把热烈转化为惊艳的创作与执行力。',
    jaPlainNote: '「流霞」は豊かな情熱と鮮やかな個性を映す星。心身の休息を整えるほど輝きが増します。',
    traits: ['真性情重承诺不拐弯', '冲刺阶段爆发力出众', '注重作息平衡更添顺遂'],
    jaTraits: ['裏表のない誠実さ', 'ここぞという時の集中力', '穏やかな休息が鍵'],
  }),
  makeSpiritCard({
    id: 'liuxiu',
    category: 'charm',
    motif: 'lotus',
    rarityTier: 'mainstream',
    code: 'LIU-XIU',
    sealChar: '韻',
    accentColor: '#9E6E74',
    haloTint: 'rgba(158, 110, 116, 0.16)',
    cnName: '六秀雅星',
    jaName: '六秀の雅星',
    archetype: '清秀慧质者 · 灵润自华',
    jaArchetype: '清秀の才人 · 凛とした華やぎ',
    tagline: '丙午、丁未、戊子、戊午、己丑、己未六柱灵秀，兼得清雅外貌与聪慧头脑',
    jaTagline: '端正な気品と聡明さをあわせ持ち、自然と人の目を惹く星',
    shortTrait: '聪慧清秀 · 才貌兼佳',
    jaShortTrait: '聡明さと品格 · 豊かな表現',
    plainNote: '「六秀日」主聪颖清秀、仪表得体、审美与表达皆有灵气。命逢六秀者无论职场沟通还是生活穿搭，都自带一份舒服大方的好人缘。',
    jaPlainNote: '「六秀日」は聡明さ・端正な美意識・人当たりの良さを兼ね備えた吉日柱です。',
    traits: ['谈吐清雅仪表得体', '聪慧悟性高学习快', '在人群中自带好感气场'],
    jaTraits: ['洗練された立ち居振る舞い', '優れた理解力と機転', '自然と集まる好印象'],
  }),

  // =========================================================================
  // 五、稀世罕格 · 極稀有神煞與多重疊加 (14 張)
  // =========================================================================
  {
    id: 'sanqi',
    category: 'rare',
    image: sanqiImg,
    motif: 'dipper',
    rarityTier: 'legendary',
    rarityHint: '0.54%',
    code: 'SAN-QI',
    sealChar: '奇',
    accentColor: '#665C84',
    haloTint: 'rgba(102, 92, 132, 0.17)',
    copy: {
      'zh-TW': {
        name: '三奇貴人',
        archetype: '天馬奇才 · 獨闢蹊徑',
        tagline: '天上甲戊庚、地下乙丙丁、人中壬癸辛——百中難逢的破界奇才格局',
        shortTrait: '奇才異稟 · 胸襟超凡',
        plainNote:
          '命理三大「三奇貴人」須三柱天干依序順連，全網出現率不足千分之六。帶三奇的人思維跳躍而深遠，不適合被傳統框架綁住，越敢走原創路線越容易一鳴驚人。',
        traits: ['視野超前有遠見', '原創靈感與眾不同', '胸襟開闊不流俗'],
      },
      'zh-CN': {
        name: '三奇贵人',
        archetype: '天马奇才 · 独辟蹊径',
        tagline: '天上甲戊庚、地下乙丙丁、人中壬癸辛——百中难逢的破界奇才格局',
        shortTrait: '奇才异禀 · 胸襟超凡',
        plainNote:
          '命理三大「三奇贵人」须三柱天干依序顺连，全网出现率不足千分之六。带三奇的人思维跳跃而深远，不适合被传统框架绑住，越敢走原创路线越容易一鸣惊人。',
        traits: ['视野超前有远见', '原创灵感与众不同', '胸襟开阔不流俗'],
      },
      'ja-JP': {
        name: '三奇貴人',
        archetype: '星を詠む異才 · 独自の航路',
        tagline: '天上・地下・人中の三奇が連なる、千に数人の稀有な独創格局',
        shortTrait: '稀有な独創性 · 広い視座',
        plainNote:
          '「三奇貴人（甲戊庚・乙丙丁・壬癸辛）」は古来より類まれな才能と大きな器を象徴する希少格。既存の型に収まるより独自の専門領域を切り拓くほど輝きます。',
        traits: ['枠を超えた発想力', '時代を先読む直感', 'スケールの大きな器量'],
      },
    },
  },
  makeSpiritCard({
    id: 'double_huagai',
    category: 'rare',
    image: doubleHuagaiImg,
    motif: 'canopy',
    rarityTier: 'legendary',
    rarityHint: '0.04%–2.8%',
    code: 'MULTI-HUAGAI',
    sealChar: '疊',
    accentColor: '#486F5B',
    haloTint: 'rgba(72, 111, 91, 0.18)',
    cnName: '重重华盖',
    jaName: '重畳華蓋',
    archetype: '绝尘仙客 · 多重灵境',
    jaArchetype: '幾重の天蓋 · 孤高の霊性',
    tagline: '双华盖已属清贵，三重至四重华盖更是万里挑一的绝尘艺术与哲思命局',
    jaTagline: '華蓋が幾重にも重なる稀有格。深い美意識と独立した精神世界を宿す',
    shortTrait: '多重华盖 · 稀世灵悟',
    jaShortTrait: '重畳の華蓋 · 稀有な芸術性',
    plainNote: '原局同时出现两重以上华盖（双重约2.8%、三重0.35%、四重仅0.04%），代表极高密度的独立审美、哲思直觉与精神定力，极易在艺术、设计、学术或玄学领域自成一派。',
    jaPlainNote: '原局に華蓋が二重〜四重に重なる極めて希少な格局。深い内省と独自の美学で専門領域を極めます。',
    traits: ['极罕见的多重华盖叠加', '精神世界极其独立深邃', '天生适合艺术哲思与原创'],
    jaTraits: ['極めて希少な重畳星', '揺るがぬ独自の世界観', '芸術・思想分野での異彩'],
  }),
  makeSpiritCard({
    id: 'double_tianyi',
    category: 'rare',
    image: doubleTianyiImg,
    motif: 'lantern',
    rarityTier: 'rare',
    rarityHint: '3.2%',
    code: 'MULTI-TIANYI',
    sealChar: '雙',
    accentColor: '#9E6E3B',
    haloTint: 'rgba(158, 110, 59, 0.18)',
    cnName: '双重天乙',
    jaName: '重畳天乙',
    archetype: '双灯映福者 · 众星拱照',
    jaArchetype: '二灯の守護 · 重なる貴人運',
    tagline: '命盘多柱并见天乙贵人，一生行到水穷处，总有不止一盏明灯为你照路',
    jaTagline: '複数の柱に天乙貴人が宿る幸運格。節目ごとに温かな援軍が集う',
    shortTrait: '重重贵护 · 逢凶化吉',
    jaShortTrait: '幾重の貴人運 · 強い守護',
    plainNote: '四柱内见两重以上天乙贵人（三重更低于0.5%），象征跨圈层、跨人生阶段的厚重人缘与庇佑，遇难呈祥之力远胜常格。',
    jaPlainNote: '複数の柱に天乙貴人が重なる稀有な守護格。人生の要所で異なる縁からの支援に恵まれます。',
    traits: ['跨圈层贵人运层层护持', '逢坎常有多重转圜余地', '人际信任与口碑极厚'],
    jaTraits: ['多層的な良縁の支え', '危機を好機に変える強運', '揺るぎない人望'],
  }),
  makeSpiritCard({
    id: 'tianshe',
    category: 'rare',
    image: tiansheImg,
    motif: 'lotus',
    rarityTier: 'legendary',
    rarityHint: '1.6%',
    code: 'TIAN-SHE',
    sealChar: '赦',
    accentColor: '#4A7B68',
    haloTint: 'rgba(74, 123, 104, 0.18)',
    cnName: '天赦大吉',
    jaName: '天赦大吉',
    archetype: '四时恩赦者 · 万厄冰消',
    jaArchetype: '天赦の瑞星 · 災いを解く大吉',
    tagline: '春戊寅、夏甲午、秋戊申、冬甲子——四季难逢的极品解厄大吉星',
    jaTagline: '四季にわずか数日しか巡らぬ天赦日生まれ。大難を小難へ転じる守護',
    shortTrait: '天时恩赦 · 化险为夷',
    jaShortTrait: '極上の吉日格 · 深い守護力',
    plainNote: '「天赦」为天地开恩赦免之神日，全年仅数日，全网出现率约1.6%。命带天赦者自带豁达格局与极强转运底气，遇事总能在紧要关头峰回路转。',
    jaPlainNote: '「天赦」は年に数日しかない最上級の吉星。大きな試練も穏やかに乗り越える強運を宿します。',
    traits: ['全年罕见的四大天赦日格', '极强化解厄运与转圜力', '心胸宽广自带天地护佑'],
    jaTraits: ['年に数日の極めて希少な星', '困難を解き放つ強い守護', 'おおらかな大器'],
  }),
  makeSpiritCard({
    id: 'jinshen',
    category: 'rare',
    image: jinshenImg,
    motif: 'sword',
    rarityTier: 'rare',
    rarityHint: '4.8%',
    code: 'JIN-SHEN',
    sealChar: '金',
    accentColor: '#A67C2E',
    haloTint: 'rgba(166, 124, 46, 0.18)',
    cnName: '金神贵格',
    jaName: '金神貴格',
    archetype: '真金烈火者 · 大器晚鸣',
    jaArchetype: '真金の貴格 · 鍛えて輝く才',
    tagline: '乙丑、己巳、癸酉三柱金神，越经火炼历练，越能锻出耀眼的大成气度',
    jaTagline: '試練の火を経てこそ真価が輝く、稀代の硬骨と大器の星',
    shortTrait: '真金耐炼 · 大器锋芒',
    jaShortTrait: '鍛錬で大成 · 揺るがぬ底力',
    plainNote: '「金神」以乙丑、己巳、癸酉三组干支为正格，古云「金神入火乡，富贵天下响」。命带金神者骨气硬朗、耐力惊人，越逢大风大浪越能成大事。',
    jaPlainNote: '「金神」は厳しい試練を糧に大きく飛躍する古典的名格。強い意志と実行力を備えます。',
    traits: ['乙丑己巳癸酉罕见金神格', '越经打磨越显贵重锋芒', '行火运或大舞台一飞冲天'],
    jaTraits: ['古典名格の強い底力', '逆境で磨かれる真価', '大舞台での飛躍力'],
  }),
  makeSpiritCard({
    id: 'gonglu',
    category: 'rare',
    image: gongluImg,
    motif: 'vault',
    rarityTier: 'legendary',
    rarityHint: '0.9%',
    code: 'GONG-LU',
    sealChar: '拱',
    accentColor: '#9C713E',
    haloTint: 'rgba(156, 113, 62, 0.18)',
    cnName: '拱禄贵格',
    jaName: '拱禄貴格',
    archetype: '虚拱天禄者 · 隐贵大成',
    jaArchetype: '虚拱の貴格 · 見えざる大禄',
    tagline: '日时双柱隔空拱出真禄，不显于面却暗藏百中无一的隐贵大格局',
    jaTagline: '日柱と時柱が秘やかに禄を挟み込む、百に一つの隠れた名格',
    shortTrait: '虚拱奇格 · 隐贵厚禄',
    jaShortTrait: '極めて希少な外格 · 厚い福禄',
    plainNote: '「拱禄」属《三命通会》著名古籍奇格（如癸亥见癸丑拱子禄、丁巳见丁未拱午禄等），全网出现率不足1%，主暗中汇聚大资源与高阶机遇。',
    jaPlainNote: '「拱禄」は古典『三命通会』に伝わる希少な外格。見えないところから大きな福禄と機会が寄せられます。',
    traits: ['古籍盛赞的不足1%稀世奇格', '不张扬却暗藏丰厚资源', '逢填实岁运易迎大跃升'],
    jaTraits: ['出現率1%未満の希少名格', '静かに集まる大きな資源', '転機の年に大きく開花'],
  }),
  makeSpiritCard({
    id: 'jialu',
    category: 'rare',
    image: jialuImg,
    motif: 'vault',
    rarityTier: 'legendary',
    rarityHint: '1.1%',
    code: 'JIA-LU',
    sealChar: '夾',
    accentColor: '#8E6743',
    haloTint: 'rgba(142, 103, 67, 0.18)',
    cnName: '夹禄暗贵',
    jaName: '夾禄の暗貴',
    archetype: '双翼护禄者 · 暗聚财源',
    jaArchetype: '両翼の守禄 · 秘めた豊かさ',
    tagline: '禄位虽隐于幕后，却由左右双支暗暗拱夹，主不露锋芒而家底丰实',
    jaTagline: '左右の支が静かに禄を抱き込む、奥ゆかしくも豊かな財格',
    shortTrait: '双支夹禄 · 隐财厚实',
    jaShortTrait: '希少な夾格 · 奥深い財運',
    plainNote: '「夹禄」指四柱虽未明现日禄，却同时坐拥禄位前后两支将真禄夹拱于中，全网约1.1%，象征左右逢源、不动声色的财禄积蓄。',
    jaPlainNote: '「夾禄」は表に見えずとも左右から豊かさを支えられる希少格。堅実な資産と良縁をもたらします。',
    traits: ['稀见的双支暗夹真禄格', '左右逢源常得隐性助力', '财禄留存度高且后劲足'],
    jaTraits: ['左右の縁に支えられる希少格', '目立たず育つ確かな財', '長期的な安定運'],
  }),
  makeSpiritCard({
    id: 'luma_jiaochi',
    category: 'rare',
    image: lumaJiaochiImg,
    motif: 'cloudsteed',
    rarityTier: 'rare',
    rarityHint: '2.4%',
    code: 'LU-MA-CHI',
    sealChar: '馳',
    accentColor: '#567872',
    haloTint: 'rgba(86, 120, 114, 0.18)',
    cnName: '禄马交驰',
    jaName: '禄馬交馳',
    archetype: '奔腾致远者 · 动中生财',
    jaArchetype: '馳せる財禄 · 躍動の富貴格',
    tagline: '禄神与驿马交相辉映，走得越远、跨界越广，事业与财富越奔腾丰盈',
    jaTagline: '禄神と駅馬が響き合う名格。行動範囲を広げるほど豊かさが加速する',
    shortTrait: '动中发财 · 跨界腾飞',
    jaShortTrait: '躍動の財運 · 越境の成功',
    plainNote: '「禄马交驰」为命盘同时兼具禄神与驿马的罕见组合，古称「发财快速、远方得利」。现代最利跨境贸易、异地拓展、多城布局与高速成长赛道。',
    jaPlainNote: '「禄馬交馳」は行動力と実りが同時に巡る希少な吉格。遠方や新天地で大きな成果を築きます。',
    traits: ['禄神驿马并见的高能组合', '跨城跨界最易打开财路', '行动力直接变现为成果'],
    jaTraits: ['行動がそのまま実る吉格', '海外・遠方での発展運', '勢いある成長曲線'],
  }),
  makeSpiritCard({
    id: 'luma_tongxiang',
    category: 'rare',
    image: lumaTongxiangImg,
    motif: 'cloudsteed',
    rarityTier: 'legendary',
    rarityHint: '1.5%',
    code: 'LU-MA-XIANG',
    sealChar: '鄉',
    accentColor: '#486E78',
    haloTint: 'rgba(72, 110, 120, 0.18)',
    cnName: '禄马同乡',
    jaName: '禄馬同郷',
    archetype: '一柱兼双瑞 · 天纵顺风',
    jaArchetype: '一柱双瑞 · 恵まれた追い風',
    tagline: '单柱之内禄神与驿马同宫落位，如乘顺风宝船，既有底气又具远行魄力',
    jaTagline: '一つの柱に禄と駅馬が同居する希少格。安定と飛躍を同時に叶える',
    shortTrait: '一柱双瑞 · 贵气远扬',
    jaShortTrait: '稀有な同宮格 · 遠方からの福',
    plainNote: '「禄马同乡」（如壬申、癸亥等奇柱）指禄位与驿马落在同一地支，全网罕见。主外出有根基、远行有收获，兼得安稳与开拓之妙。',
    jaPlainNote: '「禄馬同郷」は安定の禄と飛躍の駅馬が一柱に重なる稀格。どこへ行っても豊かな縁を得やすい星です。',
    traits: ['约1.5%罕见的单柱双瑞格', '远行开拓亦不失稳固后盾', '擅长在流动中精准抓机遇'],
    jaTraits: ['出現率約1.5%の希少格', '移動先でも基盤が整う強運', '機を見る鋭いセンス'],
  }),
  makeSpiritCard({
    id: 'yutang',
    category: 'rare',
    image: yutangImg,
    motif: 'lantern',
    rarityTier: 'legendary',
    rarityHint: '1.9%',
    code: 'YU-TANG',
    sealChar: '堂',
    accentColor: '#9D784B',
    haloTint: 'rgba(157, 120, 75, 0.18)',
    cnName: '玉堂双贵',
    jaName: '玉堂双貴',
    archetype: '昼夜同明者 · 玉堂清贵',
    jaArchetype: '昼夜の貴人 · 玉堂の栄誉',
    tagline: '阳贵与阴贵同时落盘，无论台前还是幕后皆有高阶贵人相迎相护',
    jaTagline: '陽貴・陰貴の両天乙が揃う玉堂格。表舞台でも陰でも厚い信頼を得る',
    shortTrait: '阴阳双贵 · 玉堂声望',
    jaShortTrait: '両貴揃い · 高雅な人望',
    plainNote: '「玉堂」即古称阴阳天乙贵人齐聚一盘，全网不足2%。象征明暗双路贵人俱全，气质清贵温润，在文化、高阶管理与品牌声誉领域尤为得势。',
    jaPlainNote: '「玉堂」は陽と陰ふたつの天乙貴人が揃う希少格。気品ある名望と二重の守護を授かります。',
    traits: ['阴阳天乙双全的稀世贵格', '明面平台与幕后人脉兼得', '自带温润清贵的玉堂风度'],
    jaTraits: ['陰陽両貴人が揃う稀有格', '公私ともに厚い人脈', '洗練された気品と名望'],
  }),
  makeSpiritCard({
    id: 'yuede_tiande',
    category: 'rare',
    image: yuedeTiandeImg,
    motif: 'lotus',
    rarityTier: 'legendary',
    rarityHint: '0.8%',
    code: 'ER-DE',
    sealChar: '瑞',
    accentColor: '#487B6C',
    haloTint: 'rgba(72, 123, 108, 0.18)',
    cnName: '二德扶身',
    jaName: '二徳扶身',
    archetype: '天地双护者 · 百煞退避',
    jaArchetype: '天月二徳の守護 · 至高の平穏',
    tagline: '天德贵人与月德贵人罕见并临同盘，如天地双伞护持，百煞见之自化清风',
    jaTagline: '天徳と月徳が同時に宿る千に八つの大吉格。あらゆる波乱を静める',
    shortTrait: '天月并临 · 极品福泽',
    jaShortTrait: '二徳並臨 · 最上級の守護',
    plainNote: '「二德扶身」须天德与月德同时落于四柱，全网仅约0.8%。古书称「天月二德临，逢凶自化吉」，象征极为深厚的内在善缘、心理安宁与长线福气。',
    jaPlainNote: '「二徳扶身」は天徳・月徳の双方が宿る出現率1%未満の名格。深い安心と厚い人徳に守られます。',
    traits: ['不足1%的天月二德并临格', '极强化解冲克与是非能量', '一生福泽绵长心境清安'],
    jaTraits: ['1%未満の極稀な守護格', '波風を鎮める圧倒的な徳', '生涯を通じた穏やかな福運'],
  }),
  makeSpiritCard({
    id: 'rilu_guishi',
    category: 'rare',
    image: riluGuishiImg,
    motif: 'ruyi',
    rarityTier: 'legendary',
    rarityHint: '1.8%',
    code: 'RI-LU-SHI',
    sealChar: '歸',
    accentColor: '#A67A3D',
    haloTint: 'rgba(166, 122, 61, 0.18)',
    cnName: '日禄归时',
    jaName: '日禄帰時',
    archetype: '晚景丰隆者 · 归仓大成',
    jaArchetype: '日禄帰時の名格 · 満ちる実り',
    tagline: '日主真禄稳落归宿时柱，越沉淀越丰厚，中晚年自有底气与作品长存',
    jaTagline: '日干の禄が時柱に収まる古典名格。年齢を重ねるほど豊かさが深まる',
    shortTrait: '真禄归时 · 晚运厚实',
    jaShortTrait: '時柱の禄 · 息の長い繁栄',
    plainNote: '「日禄归时」是《渊海子平》极推崇的古典名格，全网约1.8%。主白手兴家、成果归仓，越到人生中后期越能享受自由丰盈的成果。',
    jaPlainNote: '「日禄帰時」は自らの力で築いた実りがしっかりと手元に残る、大器晩成の名格です。',
    traits: ['经典子平古籍盛赞名格', '越沉淀越稳健的大器曲线', '中晚年财禄与自由度兼佳'],
    jaTraits: ['古典に名高い吉格', '時を重ねるほど増す安定', '実り豊かな後半生'],
  }),
  makeSpiritCard({
    id: 'bianye_taohua',
    category: 'rare',
    image: bianyeTaohuaImg,
    motif: 'phoenix',
    rarityTier: 'legendary',
    rarityHint: '0.6%',
    code: 'ALL-TAOHUA',
    sealChar: '瀾',
    accentColor: '#B85B6C',
    haloTint: 'rgba(184, 91, 108, 0.18)',
    cnName: '遍野桃花',
    jaName: '遍野桃花',
    archetype: '绝世风华者 · 万众瞩目',
    jaArchetype: '満開の華 · 圧倒的スター性',
    tagline: '子午卯酉四正星群聚三柱以上，天生自带顶流级审美磁吸与舞台感染力',
    jaTagline: '子午卯酉が三柱以上に集う千に六つの華星格。衆目を惹く天性のスター性',
    shortTrait: '四正群聚 · 顶级人气',
    jaShortTrait: '希少な大華格 · 強い発信力',
    plainNote: '「遍野桃花」指四柱地支见三字以上子午卯酉，全网仅约0.6%。在当代社交与美学时代，这是极具爆发力的艺术魅力、镜头表现力与品牌号召力象征。',
    jaPlainNote: '「遍野桃花」は四正が三柱以上に重なる極めて華やかな希少格。表現・芸能・ブランド分野で強い輝きを放ちます。',
    traits: ['仅0.6%罕见的四正桃花群格', '天生舞台张力与超级观众缘', '适合艺术美学与大众影响力'],
    jaTraits: ['出現率0.6%の極めて華やかな格', '人を惹きつけてやまない表現力', '大衆発信・美の分野で開花'],
  }),
  makeSpiritCard({
    id: 'jiang_yin',
    category: 'rare',
    image: jiangYinImg,
    motif: 'seal',
    rarityTier: 'legendary',
    rarityHint: '1.4%',
    code: 'JIANG-YIN',
    sealChar: '帥',
    accentColor: '#415B70',
    haloTint: 'rgba(65, 91, 112, 0.18)',
    cnName: '将印同宫',
    jaName: '将印同宮',
    archetype: '帅印双全者 · 权信合一',
    jaArchetype: '将星と国印の合 · 統率と信望',
    tagline: '将星统帅力与国印公信力并临一盘，既能带队打硬仗，又能稳掌大局信誉',
    jaTagline: '将星の統率力と国印の信頼が同時に宿る名格。実力と名望を兼ね備える',
    shortTrait: '将印并临 · 权信双全',
    jaShortTrait: '統率と信用の融合 · 指導者格',
    plainNote: '「将印同宫」指命盘兼见将星与国印贵人，全网约1.4%，是极佳的领导者与专业掌门人配置——既有冲锋破局的威望，又有制度护航的公信。',
    jaPlainNote: '「将印同宮」はリーダーシップと公的信頼が響き合う希少格。組織や専門領域を牽引する器です。',
    traits: ['将星与国印齐聚的罕见权格', '兼具魄力统筹与专业背书', '越承担核心责任越显风采'],
    jaTraits: ['将星と国印が揃う希少名格', '推進力と確かな信頼性の両立', '要職や独立で真価を発揮'],
  }),
  // =========================================================================
  // 稀世古格典藏新增 8 張 (SSR 傳奇孤本)
  // =========================================================================
  makeSpiritCard({
    id: 'hudie_shuangfei',
    category: 'rare',
    motif: 'phoenix',
    rarityTier: 'legendary',
    rarityHint: '0.03%',
    code: 'HU-DIE-FEI',
    sealChar: '蝶',
    accentColor: '#7C5D8A',
    haloTint: 'rgba(124, 93, 138, 0.2)',
    cnName: '蝴蝶双飞格',
    twName: '蝴蝶雙飛格',
    jaName: '胡蝶双飛格',
    archetype: '镜像比翼者 · 双轨共振',
    jaArchetype: '双翼の鏡映 · 稀代の対称格',
    tagline: '四柱干支两两成双对映，如双蝶并翼穿云，万中难寻的镜像孤本奇格',
    jaTagline: '四柱が対称に響き合う万に三つの孤本格。二軸の才能が翼のように飛翔する',
    shortTrait: '万中难寻 · 镜像双翼',
    jaShortTrait: '極稀孤本 · 双軸共鳴',
    plainNote: '「蝴蝶双飞格」须四柱两两相同成对（如年日同柱、月时同柱），出现率仅约0.03%。主天生自带双轨共振磁场，极易在跨界双主业、合拍伴侣或灵魂搭档共创中爆发成倍势能。',
    jaPlainNote: '「胡蝶双飛格」は四柱が対を成す出現率0.03%の極稀な古格。二つの領域や良き相棒と響き合い大きく飛躍します。',
    traits: ['约0.03%极罕见的对称孤本', '擅长跨界双轨与默契共创', '顺运乘双翼齐飞势能惊人'],
    jaTraits: ['出現率0.03%の極めて稀な孤本', '二つの才覚が響き合う構造', '好機に一気に跳ねる飛躍力'],
  }),
  makeSpiritCard({
    id: 'tiandi_dehe',
    category: 'rare',
    motif: 'jade',
    rarityTier: 'legendary',
    rarityHint: '0.12%',
    code: 'TIAN-DI-HE',
    sealChar: '鴛',
    accentColor: '#A8584F',
    haloTint: 'rgba(168, 88, 79, 0.2)',
    cnName: '天地德合',
    twName: '天地德合',
    jaName: '天地徳合・双鴛鴦',
    archetype: '鸳鸯双合者 · 贵气和鸣',
    jaArchetype: '天地の和合 · 良縁と貴気',
    tagline: '相邻两柱同时构成天干五合与地支六合，天地同心，天生自带和鸣贵气',
    jaTagline: '天干五合と地支六合が同時に重なる希少格。表裏なき誠実さが良縁を呼ぶ',
    shortTrait: '干支双合 · 天作和鸣',
    jaShortTrait: '干支同時合 · 至高の調和',
    plainNote: '「天地德合」又称「鸳鸯双合」，须相邻两柱天干五合且地支六合同时成立，全网约0.12%。象征表里如一、贵人同频，既利高阶合作共赢，也主深厚默契的缘分磁场。',
    jaPlainNote: '「天地徳合」は干支が二重に結び合う千に一つの貴格。人望と良縁に恵まれ、協力関係で大きな実りを築きます。',
    traits: ['天干五合兼地支六合奇格', '人际合作自带天然默契场', '善化分歧为玉帛左右逢源'],
    jaTraits: ['干合・支合が重なる名格', '信頼と調和を招く人徳', '良き伴侶・協力者に恵まれる'],
  }),
  makeSpiritCard({
    id: 'lianzhu_lianru',
    category: 'rare',
    motif: 'dipper',
    rarityTier: 'legendary',
    rarityHint: '0.08%',
    code: 'LIAN-ZHU',
    sealChar: '珠',
    accentColor: '#485E7D',
    haloTint: 'rgba(72, 94, 125, 0.2)',
    cnName: '天干连珠',
    twName: '天干連珠',
    jaName: '天干連珠・地支連茹',
    archetype: '星河贯珠者 · 气贯长虹',
    jaArchetype: '連なる星河 · 一気貫通の才',
    tagline: '四柱干支严密顺逆相接如北斗连珠，气脉无断层，主长线复利与非凡传承',
    jaTagline: '四柱の干支が途切れなく連なる希少格。積み上げがそのまま大きな潮流となる',
    shortTrait: '星河贯珠 · 气脉不断',
    jaShortTrait: '連続配列 · 長期複利運',
    plainNote: '「天干连珠／地支连茹」指四柱天干或地支依次连续排列（如甲乙丙丁或寅卯辰巳），出现率不足0.1%。古誉气贯长虹，主人生节奏连贯、极擅借势迭代并做大长期复利。',
    jaPlainNote: '「天干連珠・地支連茹」は干支が連続して並ぶ0.1%未満の稀格。一貫した流れと揺るぎない継続力で大成します。',
    traits: ['不足0.1%的连续干支古格', '能量递进顺畅极擅长期复利', '站上行业周期便层层跃升'],
    jaTraits: ['0.1%未満の希少な連続格', '段階的に勢いを増す成長線', '時代の流れに乗る一貫性'],
  }),
  makeSpiritCard({
    id: 'zhuanwang_wuge',
    category: 'rare',
    motif: 'crown',
    rarityTier: 'legendary',
    rarityHint: '0.15%',
    code: 'ZHUAN-WANG',
    sealChar: '專',
    accentColor: '#9E4638',
    haloTint: 'rgba(158, 70, 56, 0.2)',
    cnName: '专旺五格',
    twName: '專旺五格',
    jaName: '専旺五格（曲直・炎上）',
    archetype: '一气独尊者 · 宗师气象',
    jaArchetype: '一気専旺 · 揺るがぬ覇道',
    tagline: '曲直、炎上、稼穑、从革、润下五格之一纯正成势，以极致纯粹开宗立派',
    jaTagline: '単一の五行が純粋に極まる古典の五大専旺格。圧倒的な専門性で時代を拓く',
    shortTrait: '五行粹聚 · 开宗立派',
    jaShortTrait: '純粋極旺 · 頂点の専門格',
    plainNote: '「专旺五格」乃《滴天髓》五大顶级异格（木曲直、火炎上、土稼穑、金从革、水润下），出现率约0.15%。不走平庸均衡之路，顺其纯粹气势深耕核心王牌便能自成标杆。',
    jaPlainNote: '「専旺五格」は一つの五行が純度高く結実する名格。一点突破の徹底力が他にはない権威と成果を生みます。',
    traits: ['滴天髓五大顶级专旺古格', '意志纯粹专注力远超常人', '顺势泄秀极易自成一派标杆'],
    jaTraits: ['古典に名高い五大専旺格', '迷いのない純粋な推進力', '専門分野の第一人者となる器'],
  }),
  makeSpiritCard({
    id: 'wuqi_chaoyuan',
    category: 'rare',
    motif: 'lotus',
    rarityTier: 'legendary',
    rarityHint: '0.22%',
    code: 'WU-QI-YUAN',
    sealChar: '元',
    accentColor: '#4F7A6A',
    haloTint: 'rgba(79, 122, 106, 0.2)',
    cnName: '五气朝元',
    twName: '五氣朝元',
    jaName: '五気朝元・連環相生',
    archetype: '周流化生者 · 生生不息',
    jaArchetype: '五気循環 · 尽きぬ調和力',
    tagline: '四柱五行首尾相衔一路顺生无阻，如玉环周流不息，主通达圆融与长久后劲',
    jaTagline: '五行が途切れず相生し続ける希少格。あらゆる経験が次の実りへ滑らかに繋がる',
    shortTrait: '连环相生 · 通达无碍',
    jaShortTrait: '循環相生 · 尽きない再生力',
    plainNote: '「五气朝元・连环相生」指四柱五行按木火土金水依次顺生贯通，出现率约0.22%。主能量循环无战克内耗，每次人生转场都能把旧积累丝滑转化为新高度。',
    jaPlainNote: '「五気朝元」は五行が相生の連鎖を描く流通の名格。変化にしなやかに適応し、経験すべてを糧にできます。',
    traits: ['四柱顺生无阻的流通奇格', '极少内耗转型衔接丝滑', '越往后走复利与气韵越厚'],
    jaTraits: ['滞りのない相生循環格', '内面の消耗が少なく穏やか', '転機ごとに力を増す構成'],
  }),
  makeSpiritCard({
    id: 'feitian_luma',
    category: 'rare',
    motif: 'cloudsteed',
    rarityTier: 'legendary',
    rarityHint: '0.25%',
    code: 'FEI-TIAN',
    sealChar: '飛',
    accentColor: '#8B683B',
    haloTint: 'rgba(139, 104, 59, 0.2)',
    cnName: '飞天禄马',
    twName: '飛天祿馬',
    jaName: '飛天禄馬・暗沖奇格',
    archetype: '暗冲破局者 · 无中生有',
    jaArchetype: '飛天の奇才 · 未知を拓く翼',
    tagline: '涵盖飞天禄马、六阴朝阳与六乙鼠贵，不走寻常明路而能暗借天地官禄奇机',
    jaTagline: '目に見えぬ対宮の官禄を呼び込む古典の奇格。常識外のブルーオーシャンで輝く',
    shortTrait: '暗冲暗借 · 蓝海奇才',
    jaShortTrait: '暗沖の奇格 · 独創の突破力',
    plainNote: '「飞天禄马／六阴朝阳／六乙鼠贵」皆为《三命通会》著名的外格奇局，全网约0.25%。象征极强的逆向洞察与破常规魄力，擅长在旁人未曾察觉的新赛道无中生有。',
    jaPlainNote: '「飛天禄馬」などの暗沖外格は、既成概念にとらわれない発想で思いがけない栄誉と財を掴む希少格です。',
    traits: ['三命通会经典暗借奇格', '擅长辟蓝海以巧思破僵局', '低调深耕后往往一鸣惊人'],
    jaTraits: ['古典に伝わる稀少な外格', '常識を超える発想と突破力', '静かな準備から一気に開花'],
  }),
  makeSpiritCard({
    id: 'ziwei_sanqi',
    category: 'rare',
    motif: 'crown',
    rarityTier: 'legendary',
    rarityHint: '0.35%',
    code: 'ZW-SAN-QI',
    sealChar: '嘉',
    accentColor: '#664B7A',
    haloTint: 'rgba(102, 75, 122, 0.22)',
    cnName: '紫微三奇嘉会',
    twName: '紫微三奇嘉會',
    jaName: '紫微・三奇嘉会格',
    archetype: '禄权科齐鸣 · 至尊富贵',
    jaArchetype: '禄権科の共振 · 紫微の極格',
    tagline: '紫微命宫三方四正罕见齐聚化禄、化权、化科三奇，财源、实权与声望三线共振',
    jaTagline: '化禄・化権・化科の三奇が命宮に集う紫微斗数の最高峰格。財・権・名が響き合う',
    shortTrait: '禄权科全 · 紫微奇格',
    jaShortTrait: '三奇嘉会 · 財権名の調和',
    plainNote: '「紫微三奇嘉会格」须生年化禄、化权、化科三奇同时会照命宫三方四正，出现率仅约0.35%。禄聚财、权立威、科扬名，乃紫微斗数中最负盛名的顶级富贵大格。',
    jaPlainNote: '「三奇嘉会格」は化禄・化権・化科の三吉化が命宮の三方四正に揃う稀格。豊かさ・主導力・名声を兼ね備えます。',
    traits: ['化禄化权化科三奇齐会命宫', '兼具商业变现、魄力与口碑', '人生重要周期皆易遇高光'],
    jaTraits: ['三吉化が命宮に集う最高峰格', '財運・実行力・評価の三拍子', '大舞台で真価を発揮する星'],
  }),
  makeSpiritCard({
    id: 'junchen_qinghui',
    category: 'rare',
    motif: 'seal',
    rarityTier: 'legendary',
    rarityHint: '0.40%',
    code: 'JUN-CHEN',
    sealChar: '慶',
    accentColor: '#7D4E42',
    haloTint: 'rgba(125, 78, 66, 0.2)',
    cnName: '极向离明·君臣庆会',
    twName: '極向離明·君臣慶會',
    jaName: '極向離明・君臣慶会',
    archetype: '百官朝拱者 · 群贤毕至',
    jaArchetype: '帝星と百官 · 衆望を集める器',
    tagline: '北斗帝星紫微居午宫离明无煞，或得辅弼昌曲魁钺齐拱，自带凝聚群贤的领袖气度',
    jaTagline: '紫微帝星が午宮に輝く、あるいは吉星群に囲まれる大格。良き仲間と大業を成す',
    shortTrait: '帝星会吉 · 群贤朝拱',
    jaShortTrait: '紫微大格 · 衆望と統率力',
    plainNote: '「极向离明／君臣庆会格」乃紫微帝星最尊贵的成格状态，全网约0.40%。象征坦荡公信与极强团队凝聚力，身边易聚良师益友与干将，宜统领大局成就长远事业。',
    jaPlainNote: '「極向離明・君臣慶会」は紫微星が最大限に輝く稀格。優れた仲間や支援者を集め、大きな志を形にできます。',
    traits: ['紫微居午或百官朝拱大格', '自带凝聚高手与盟友的磁场', '格局坦荡最宜领军筑基业'],
    jaTraits: ['紫微帝星が最も輝く名格', '優秀な協力者を引き寄せる器', '堂々たる統率力と信望'],
  }),
  ...EXPANDED_SPIRIT_PROFILES,
];

export const SPIRIT_PROFILES: SpiritProfile[] = RAW_SPIRIT_PROFILES.map((item) => {
  if (item.image) return item;
  const resolved = CELESTIAL_IMAGE_BY_ID[item.id];
  return resolved ? { ...item, image: resolved } : item;
});

export const SPIRIT_MAP: Record<SpiritId, SpiritProfile> = SPIRIT_PROFILES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<SpiritId, SpiritProfile>
);

const ELEMENT_FALLBACK_SPIRIT: Record<ElementKey, SpiritId> = {
  wood: 'xuetang',
  fire: 'hongluan',
  earth: 'fuxing',
  metal: 'tianguan',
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

// Direct 1-to-1 ShenSha engine ID -> SpiritCard ID mapping (100% coverage of all 120 ShenSha)
const ENGINE_ID_TO_SPIRIT: Partial<Record<string, SpiritId>> = {
  ...EXPANDED_ENGINE_ID_MAP,
  sanqi_tian: 'sanqi',
  sanqi_di: 'sanqi',
  sanqi_ren: 'sanqi',
  tianshe: 'tianshe',
  yuede_tiande: 'yuede_tiande',
  gonglu: 'gonglu',
  jialu: 'jialu',
  luma_tongxiang: 'luma_tongxiang',
  luma_jiaochi: 'luma_jiaochi',
  yutang: 'yutang',
  rilu_guishi: 'rilu_guishi',
  bianye_taohua: 'bianye_taohua',
  jiang_yin: 'jiang_yin',
  jinshen: 'jinshen',
  kuigang: 'kuigang',
  dizuo: 'dizuo',
  tianyi: 'tianyi',
  fuxing: 'fuxing',
  taiji: 'taiji',
  huagai: 'huagai',
  wenchang: 'wenchang',
  taohua: 'taohua',
  hongluan: 'hongluan',
  yima: 'yima',
  lushen: 'lushen',
  tiande: 'tiande',
  yuede: 'yuede',
  tiandehe: 'tiandehe',
  yuedehe: 'yuedehe',
  tianguan: 'tianguan',
  xuetang: 'xuetang',
  guoyin: 'guoyin',
  jiangxing: 'jiangxing',
  tianyi_doc: 'tianyi_doc',
  tianchu: 'tianchu',
  dexiu: 'dexiu',
  tianfu: 'tianfu',
  longde: 'longde',
  tianluo_jie: 'tianluo_jie',
  ciguan: 'ciguan',
  wenqu: 'wenqu',
  jinyu: 'jinyu',
  fengge: 'fengge',
  mochi: 'mochi',
  longchi: 'longchi',
  shiling: 'shiling',
  yangren: 'yangren',
  jinshen_ji: 'jinshen_ji',
  anlu: 'anlu',
  jiedu: 'jiedu',
  santai: 'santai',
  jin_feng: 'jin_feng',
  tianxi: 'tianxi',
  hongyan: 'hongyan',
  qiangwai_taohua: 'qiangwai_taohua',
  liuxia: 'liuxia',
  liuxiu: 'liuxiu',
};

export function resolveChartPersona(chart: FullChartResult, lang: Lang): ResolvedChartPersona {
  const shenShaFull = chart.bazi.shenShaFull || [];
  const shenShaJoined = chart.bazi.shenSha.join(' ');
  const tenGodsJoined = chart.bazi.pillars
    .map((p) => `${p.tenGod} ${p.hiddenStems.map((h) => h.tenGod).join(' ')}`)
    .join(' ');
  const lifeStagesJoined = chart.bazi.pillars.map((p) => p.lifeStage).join(' ');
  const lifePalace = chart.ziwei.palaces[chart.ziwei.lifePalaceIndex];
  const hasZiweiEmperor = Boolean(lifePalace?.majorStars.some((s) => /紫微/.test(s.name)));
  const ziweiAdjJoined = chart.ziwei.palaces
    .slice(0, 12)
    .filter(
      (_, idx) =>
        idx === chart.ziwei.lifePalaceIndex ||
        /命|夫妻|官|財|财/.test(chart.ziwei.palaces[idx]?.name || '')
    )
    .map((p) => p.keyAdjStars.join(' '))
    .join(' ');

  const detected: SpiritId[] = [];
  const pushUnique = (id: SpiritId) => {
    if (!detected.includes(id) && SPIRIT_MAP[id]) detected.push(id);
  };

  // 1. Check stacked rare patterns first from the 120-star full engine
  const countMap = new Map<string, number>();
  shenShaFull.forEach((s) => countMap.set(s.id, s.count));

  if ((countMap.get('huagai') || 0) >= 2) pushUnique('double_huagai');
  if ((countMap.get('tianyi') || 0) >= 2) pushUnique('double_tianyi');
  if (countMap.has('jiangxing') && countMap.has('guoyin')) pushUnique('jiang_yin');

  // 2. Map every matched ShenSha in the 120-star engine directly to its SpiritCard
  shenShaFull.forEach((s) => {
    const mapped = ENGINE_ID_TO_SPIRIT[s.id];
    if (mapped) pushUnique(mapped);
  });

  // 3. Cross-check Ziwei & BaZi life stages / Ten Gods + Rare Classical Formations
  if (/帝旺/.test(lifeStagesJoined) || hasZiweiEmperor) pushUnique('dizuo');
  if (/紅鸞|红鸾/.test(ziweiAdjJoined)) pushUnique('hongluan');
  if (/天喜/.test(ziweiAdjJoined)) pushUnique('tianxi');
  if (/咸池|天姚/.test(ziweiAdjJoined)) pushUnique('taohua');
  if (/七殺|七杀|偏官/.test(tenGodsJoined)) pushUnique('qisha');

  // Auto-unlock any ultra-rare classical formations matched by the rarity engine
  const rareReport = evaluateChartRarity(chart, shenShaFull, lang);
  for (const rp of rareReport.patterns) {
    if (rp.spiritId && (rp.tier === 'legendary' || rp.tier === 'rare')) {
      pushUnique(rp.spiritId);
    }
  }

  // Legacy fallback regex checks if shenShaFull was empty
  if (shenShaFull.length === 0) {
    if (/三奇/.test(shenShaJoined)) pushUnique('sanqi');
    if (/天乙/.test(shenShaJoined)) pushUnique('tianyi');
    if (/福星/.test(shenShaJoined)) pushUnique('fuxing');
    if (/太極|太极/.test(shenShaJoined)) pushUnique('taiji');
    if (/華蓋|华盖/.test(shenShaJoined)) pushUnique('huagai');
    if (/文昌/.test(shenShaJoined)) pushUnique('wenchang');
  }

  const matchedFromChart = detected.length > 0;
  if (!matchedFromChart) {
    pushUnique(ELEMENT_FALLBACK_SPIRIT[chart.bazi.dayMasterElement]);
    pushUnique('tianyi');
  }

  // Sort unlocked spirits: Painted Signature Deities & Legendary Rare first so hero card looks rich & resonant
  const tierWeight: Record<SpiritRarityTier, number> = {
    legendary: 4,
    core: 3,
    rare: 2,
    mainstream: 1,
  };
  const unlockedSpirits = detected
    .map((id) => SPIRIT_MAP[id])
    .sort((a, b) => {
      const aHasPaint = a.image ? 1 : 0;
      const bHasPaint = b.image ? 1 : 0;
      if (a.rarityTier === 'legendary' && aHasPaint && !(b.rarityTier === 'legendary' && bHasPaint)) return -1;
      if (b.rarityTier === 'legendary' && bHasPaint && !(a.rarityTier === 'legendary' && aHasPaint)) return 1;
      if (bHasPaint !== aHasPaint) return bHasPaint - aHasPaint;
      return tierWeight[b.rarityTier] - tierWeight[a.rarityTier];
    });

  const primarySpirit = unlockedSpirits[0];

  // Deterministic 5 Dual-Pole Energy Spectrum Dimensions derived from real BaZi & Ziwei chart
  const counts = chart.bazi.elementCounts;
  const yangCount = chart.bazi.pillars.reduce((sum, p) => sum + (YANG_STEMS.has(p.gan) ? 1 : 0), 0);
  const dm = chart.bazi.dayMaster;
  const dmSeed = dm.charCodeAt(0) % 7;

  const has = (id: SpiritId) => detected.includes(id);

  // 1. Outward Action vs Inward Depth
  const outwardRaw =
    42 +
    yangCount * 5.5 +
    (counts.fire + counts.wood - counts.water - counts.earth) * 4 +
    (has('yima') ? 7 : 0) +
    (has('dizuo') ? 6 : 0) +
    (has('jiangxing') ? 5 : 0) +
    (has('taohua') ? 4 : 0) +
    (has('yangren') ? 4 : 0) -
    (has('huagai') ? 7 : 0) -
    (has('double_huagai') ? 5 : 0) -
    (has('xuetang') ? 4 : 0) -
    (has('tiande') ? 3 : 0);
  const outwardPct = clampPct(outwardRaw);

  // 2. Intuitive Spark vs Grounded Execution
  const intuitiveRaw =
    46 +
    (counts.water + counts.fire - counts.earth - counts.metal) * 4.5 +
    (has('sanqi') ? 8 : 0) +
    (has('huagai') ? 7 : 0) +
    (has('taiji') ? 6 : 0) +
    (has('shiling') ? 5 : 0) +
    (has('hongluan') ? 4 : 0) -
    (has('lushen') ? 6 : 0) -
    (has('tianguan') ? 5 : 0) -
    (has('guoyin') ? 5 : 0) +
    dmSeed -
    3;
  const intuitivePct = clampPct(intuitiveRaw);

  // 3. Clear Boundary (Rational) vs Warm Empathy
  const rationalRaw =
    48 +
    (counts.metal + counts.water - counts.wood - counts.fire) * 4.5 +
    (has('qisha') ? 7 : 0) +
    (has('kuigang') ? 6 : 0) +
    (has('dizuo') ? 5 : 0) +
    (has('tianguan') ? 5 : 0) +
    (has('jiangxing') ? 4 : 0) +
    (has('guoyin') ? 4 : 0) -
    (has('tianyi') ? 5 : 0) -
    (has('fuxing') ? 5 : 0) -
    (has('tiande') ? 5 : 0) -
    (has('hongluan') ? 4 : 0);
  const rationalPct = clampPct(rationalRaw);

  // 4. Breakthrough Agility vs Steady Rhythm
  const agileRaw =
    45 +
    (counts.fire + counts.water - counts.earth) * 4 +
    (has('yima') ? 7 : 0) +
    (has('sanqi') ? 7 : 0) +
    (has('qisha') ? 5 : 0) +
    (has('luma_jiaochi') ? 5 : 0) +
    (has('taohua') ? 4 : 0) -
    (has('lushen') ? 6 : 0) -
    (has('tianguan') ? 5 : 0) -
    (has('fuxing') ? 4 : 0) -
    (has('guoyin') ? 5 : 0) -
    (counts.earth >= 2 ? 6 : 0);
  const agilePct = clampPct(agileRaw);

  // 5. Social Resonance vs Solo Recharge
  const socialRaw =
    48 +
    (has('tianyi') ? 7 : 0) +
    (has('taohua') ? 7 : 0) +
    (has('hongluan') ? 6 : 0) +
    (has('fuxing') ? 5 : 0) +
    (has('yima') ? 4 : 0) +
    (has('tianxi') ? 4 : 0) +
    (counts.fire - counts.metal) * 3 -
    (has('huagai') ? 10 : 0) -
    (has('double_huagai') ? 6 : 0) -
    (has('xuetang') ? 5 : 0) -
    (has('wenchang') ? 4 : 0) -
    (has('taiji') ? 4 : 0);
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
