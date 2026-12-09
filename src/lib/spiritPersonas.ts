import type { ElementKey, FullChartResult } from './astroEngine';
import type { Lang } from './i18n';

import huagaiImg from '../assets/images/spirit_huagai_1796690621661.jpg';
import taijiImg from '../assets/images/spirit_taiji_1796690622491.jpg';
import tianyiImg from '../assets/images/spirit_tianyi_1796690624301.jpg';
import qishaImg from '../assets/images/spirit_qisha_1796690623620.jpg';
import wenchangImg from '../assets/images/spirit_wenchang_1796690623927.jpg';
import taohuaImg from '../assets/images/spirit_taohua_1796690626404.jpg';
import lushenImg from '../assets/images/spirit_lushen_1796742170133.jpg';
import yimaImg from '../assets/images/spirit_yima_1796742171319.jpg';
import jiangxingImg from '../assets/images/spirit_jiangxing_1796742173626.jpg';
import hongluanImg from '../assets/images/spirit_hongluan_1796742172181.jpg';
import tiandeImg from '../assets/images/spirit_tiande_1796742176124.jpg';
import guoyinImg from '../assets/images/spirit_guoyin_1796742175041.jpg';
import tianguanImg from '../assets/images/spirit_tianguan_1796742977564.jpg';
import xuetangImg from '../assets/images/spirit_xuetang_1796742979458.jpg';
import fuxingImg from '../assets/images/spirit_fuxing_1796742979688.jpg';
import sanqiImg from '../assets/images/spirit_sanqi_1796742979651.jpg';
import dizuoImg from '../assets/images/spirit_dizuo_1796742981604.jpg';

export type SpiritId =
  | 'tianyi'
  | 'fuxing'
  | 'sanqi'
  | 'tiande'
  | 'taiji'
  | 'huagai'
  | 'xuetang'
  | 'wenchang'
  | 'guoyin'
  | 'dizuo'
  | 'tianguan'
  | 'lushen'
  | 'jiangxing'
  | 'qisha'
  | 'taohua'
  | 'hongluan'
  | 'yima';

export type SpiritCategory = 'noble' | 'talent' | 'career' | 'charm';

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

export const SPIRIT_CATEGORY_LABELS: Record<Lang, Record<'all' | SpiritCategory, string>> = {
  'zh-TW': {
    all: '全部十七神煞',
    noble: '貴人護佑',
    talent: '才華學堂',
    career: '官祿帝座',
    charm: '桃花機緣',
  },
  'zh-CN': {
    all: '全部十七神煞',
    noble: '贵人护佑',
    talent: '才华学堂',
    career: '官禄帝座',
    charm: '桃花机缘',
  },
  'ja-JP': {
    all: '全十七星霊',
    noble: '貴人・守護',
    talent: '学堂・美意識',
    career: '官禄・帝座',
    charm: '縁・転機',
  },
};

export const SPIRIT_PROFILES: SpiritProfile[] = [
  // ========================
  // 貴人護佑 (Noble & Blessing)
  // ========================
  {
    id: 'tianyi',
    category: 'noble',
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
    id: 'fuxing',
    category: 'noble',
    image: fuxingImg,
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
    id: 'sanqi',
    category: 'noble',
    image: sanqiImg,
    code: 'SAN-QI',
    sealChar: '奇',
    accentColor: '#665C84',
    haloTint: 'rgba(102, 92, 132, 0.16)',
    copy: {
      'zh-TW': {
        name: '三奇貴人',
        archetype: '天馬奇才 · 獨闢蹊徑',
        tagline: '天生不愛循規蹈矩，總能在眾人沒留意的角度看見破題星光',
        shortTrait: '奇才異稟 · 胸襟超凡',
        plainNote:
          '命理有「天上甲戊庚、地下乙丙丁、人中壬癸辛」三大三奇貴人，是極具靈氣的罕見格局。帶三奇的人思維跳躍而深遠，不適合被傳統框架綁住，越敢走原創路線越容易一鳴驚人。',
        traits: ['視野超前有遠見', '原創靈感與眾不同', '胸襟開闊不流俗'],
      },
      'zh-CN': {
        name: '三奇贵人',
        archetype: '天马奇才 · 独辟蹊径',
        tagline: '天生不爱循规蹈矩，总能在众人没留意的角度看见破题星光',
        shortTrait: '奇才异禀 · 胸襟超凡',
        plainNote:
          '命理有「天上甲戊庚、地下乙丙丁、人中壬癸辛」三大三奇贵人，是极具灵气的罕见格局。带三奇的人思维跳跃而深远，不适合被传统框架绑住，越敢走原创路线越容易一鸣惊人。',
        traits: ['视野超前有远见', '原创灵感与众不同', '胸襟开阔不流俗'],
      },
      'ja-JP': {
        name: '三奇貴人',
        archetype: '星を詠む異才 · 独自の航路',
        tagline: '常識の枠にとらわれず、誰も気づかぬ星筋から新しい扉を拓く',
        shortTrait: '稀有な独創性 · 広い視座',
        plainNote:
          '「三奇貴人（甲戊庚・乙丙丁・壬癸辛）」は古来より類まれな才能と大きな器を象徴します。既存の型に収まるより、独自の感性や専門領域を切り拓くことで大きく輝きます。',
        traits: ['枠を超えた発想力', '時代を先読む直感', 'スケールの大きな器量'],
      },
    },
  },
  {
    id: 'tiande',
    category: 'noble',
    image: tiandeImg,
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
          '「天德、月德貴人」被古人稱為「福澤之星」，象徵寬厚與內在福氣。命盤帶此星的人，往往心性純良不喜爭鬥，越是在複雜局面裡保持善意與從容，越容易自然化解摩擦。',
        traits: ['溫厚寬容少計較', '直覺能避開消耗局', '自帶療癒安定氣場'],
      },
      'zh-CN': {
        name: '天德瑞灵',
        archetype: '清和护佑者 · 逢凶化吉',
        tagline: '心怀善意如温茶润物，总能在风浪里替自己与身边人留出退路',
        shortTrait: '清和善念 · 静气解厄',
        plainNote:
          '「天德、月德贵人」被古人称为「福泽之星」，象征宽厚与内在福气。命盘带此星的人，往往心性纯良不喜争斗，越是在复杂局面里保持善意与从容，越容易自然化解摩擦。',
        traits: ['温厚宽容少计较', '直觉能避开消耗局', '自带疗愈安定气场'],
      },
      'ja-JP': {
        name: '天徳の瑞霊',
        archetype: '穏やかな守り手 · 福徳の調和',
        tagline: '柔らかな思いやりが場の角を丸め、自然と安らぎを引き寄せる',
        shortTrait: '温厚な福徳 · 調和力',
        plainNote:
          '「天徳・月徳貴人」は災いを和らげ穏やかな福をもたらす吉星です。争いを好まず誠実に歩む姿勢が、長い目で見て大きな安心と信頼を育ててくれます。',
        traits: ['柔らかな包容力', '波風を鎮める落ち着き', '自然と集まる好意'],
      },
    },
  },
  {
    id: 'taiji',
    category: 'noble',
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

  // ========================
  // 才華學堂 (Talent & Scholarship)
  // ========================
  {
    id: 'huagai',
    category: 'talent',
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
    id: 'xuetang',
    category: 'talent',
    image: xuetangImg,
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
    id: 'wenchang',
    category: 'talent',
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
    id: 'guoyin',
    category: 'talent',
    image: guoyinImg,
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

  // ========================
  // 官祿帝座 (Career, Sovereignty & Wealth)
  // ========================
  {
    id: 'dizuo',
    category: 'career',
    image: dizuoImg,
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
    id: 'tianguan',
    category: 'career',
    image: tianguanImg,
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
    id: 'lushen',
    category: 'career',
    image: lushenImg,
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
    id: 'jiangxing',
    category: 'career',
    image: jiangxingImg,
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
  {
    id: 'qisha',
    category: 'career',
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

  // ========================
  // 桃花機緣 (Charm & Serendipity)
  // ========================
  {
    id: 'taohua',
    category: 'charm',
    image: taohuaImg,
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
        traits: ['适应新环境速度极快', '异地与跨界常藏贵人', '行动强不惧变化'],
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
];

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

export function resolveChartPersona(chart: FullChartResult, lang: Lang): ResolvedChartPersona {
  const shenShaJoined = chart.bazi.shenSha.join(' ');
  const tenGodsJoined = chart.bazi.pillars
    .map((p) => `${p.tenGod} ${p.hiddenStems.map((h) => h.tenGod).join(' ')}`)
    .join(' ');
  const lifeStagesJoined = chart.bazi.pillars.map((p) => p.lifeStage).join(' ');
  const lifePalace = chart.ziwei.palaces[chart.ziwei.lifePalaceIndex];
  const hasZiweiEmperor = Boolean(lifePalace?.majorStars.some((s) => /紫微/.test(s.name)));
  const ziweiAdjJoined = chart.ziwei.palaces
    .slice(0, 12)
    .filter((_, idx) => idx === chart.ziwei.lifePalaceIndex || /命|夫妻|官|財|财/.test(chart.ziwei.palaces[idx]?.name || ''))
    .map((p) => p.keyAdjStars.join(' '))
    .join(' ');

  const detected: SpiritId[] = [];
  const pushUnique = (id: SpiritId) => {
    if (!detected.includes(id)) detected.push(id);
  };

  if (/三奇/.test(shenShaJoined)) pushUnique('sanqi');
  if (/帝座/.test(shenShaJoined) || /帝旺/.test(lifeStagesJoined) || hasZiweiEmperor) pushUnique('dizuo');
  if (/天乙/.test(shenShaJoined)) pushUnique('tianyi');
  if (/天官/.test(shenShaJoined)) pushUnique('tianguan');
  if (/福星/.test(shenShaJoined)) pushUnique('fuxing');
  if (/太極|太极/.test(shenShaJoined)) pushUnique('taiji');
  if (/華蓋|华盖/.test(shenShaJoined)) pushUnique('huagai');
  if (/學堂|学堂/.test(shenShaJoined)) pushUnique('xuetang');
  if (/天德|天徳|月德|月徳/.test(shenShaJoined)) pushUnique('tiande');
  if (/文昌/.test(shenShaJoined)) pushUnique('wenchang');
  if (/祿神|禄神/.test(shenShaJoined)) pushUnique('lushen');
  if (/將星|将星/.test(shenShaJoined)) pushUnique('jiangxing');
  if (/國印|国印/.test(shenShaJoined)) pushUnique('guoyin');
  if (/驛馬|驿马|駅馬/.test(shenShaJoined)) pushUnique('yima');
  if (/紅鸞|红鸾|天喜/.test(shenShaJoined) || /紅鸞|红鸾|天喜/.test(ziweiAdjJoined)) pushUnique('hongluan');
  if (/桃花|咸池/.test(shenShaJoined) || /咸池|天姚/.test(ziweiAdjJoined)) pushUnique('taohua');
  if (/七殺|七杀|偏官/.test(tenGodsJoined)) pushUnique('qisha');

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

  const has = (id: SpiritId) => detected.includes(id);

  // 1. Outward Action vs Inward Depth
  const outwardRaw =
    42 +
    yangCount * 5.5 +
    (counts.fire + counts.wood - counts.water - counts.earth) * 4 +
    (has('yima') ? 7 : 0) +
    (has('dizuo') ? 6 : 0) +
    (has('jiangxing') ? 5 : 0) +
    (has('taohua') ? 4 : 0) -
    (has('huagai') ? 7 : 0) -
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
    (counts.fire - counts.metal) * 3 -
    (has('huagai') ? 10 : 0) -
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
