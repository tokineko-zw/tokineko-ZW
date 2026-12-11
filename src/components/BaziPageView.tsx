import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CalendarCheck2,
  ChevronDown,
  ChevronUp,
  Compass,
  LayoutGrid,
  Share2,
  ShieldCheck,
  Sparkles,
  Sun,
  Wind,
} from 'lucide-react';
import type { BirthInput, ElementKey, FullChartResult } from '../lib/astroEngine';
import type { BookingServiceType, SiteSettings } from '../lib/cmsTypes';
import type { Lang, UIStrings } from '../lib/i18n';
import type { SpiritId } from '../lib/spiritPersonas';
import { BaziChartSection } from './BaziChartSection';
import { BirthInputFields } from './BirthInputForm';
import { ChartPersonaCard } from './ChartPersonaCard';
import { MasterPaywallCard } from './MasterPaywallCard';
import { RarePatternMasterCard } from './RarePatternMasterCard';

interface BaziPageViewProps {
  chart: FullChartResult;
  draft: BirthInput;
  onDraftChange: (next: BirthInput) => void;
  hasGeneratedChart: boolean;
  onSubmitBirth: (e: React.FormEvent) => void;
  onResetToForm: () => void;
  onLoadSample: () => void;
  onGoZiwei: () => void;
  onGoCompat: () => void;
  onOpenBooking: (serviceType?: BookingServiceType, presetQuestion?: string) => void;
  onOpenConcierge: (prompt?: string) => void;
  onOpenShare: (spiritId?: SpiritId) => void;
  onOpenPrivacy: () => void;
  masterUnlocked: boolean;
  onMasterUnlockedChange: (v: boolean) => void;
  settings: SiteSettings | null;
  lang: Lang;
  t: UIStrings;
}

interface DayMasterMeta {
  archetype: Record<Lang, string>;
  imagery: Record<Lang, string>;
  motto: Record<Lang, string>;
}

const DAY_MASTER_META: Record<string, DayMasterMeta> = {
  甲: {
    archetype: { 'zh-CN': '参天栋梁之木', 'zh-TW': '參天棟樑之木', 'ja-JP': '大樹・棟梁の陽木' },
    imagery: {
      'zh-CN': '直上青云、担当开路。重原则与成长势能，宜扎根主业，忌多线分心。',
      'zh-TW': '直上青雲、擔當開路。重原則與成長勢能，宜扎根主業，忌多線分心。',
      'ja-JP': '真っ直ぐ伸びる大樹の気質。志と責任感が強く、専門の幹を育てるほど実りが深まります。',
    },
    motto: { 'zh-CN': '根深叶茂，厚积而发', 'zh-TW': '根深葉茂，厚積而發', 'ja-JP': '根を張り、時を得て伸びる' },
  },
  乙: {
    archetype: { 'zh-CN': '芝兰藤蔓之木', 'zh-TW': '芝蘭藤蔓之木', 'ja-JP': '草花・しなやかな陰木' },
    imagery: {
      'zh-CN': '柔韧善通、借势成林。长于审美协同与细水长流的经营，以柔克刚。',
      'zh-TW': '柔韌善通、借勢成林。長於審美協同與細水長流的經營，以柔克剛。',
      'ja-JP': '風にしなる草花のように柔軟で粘り強い気質。人脈や環境を味方につけて花開きます。',
    },
    motto: { 'zh-CN': '随风潜润，婉转成器', 'zh-TW': '隨風潛潤，婉轉成器', 'ja-JP': '柔軟さが最大の強み' },
  },
  丙: {
    archetype: { 'zh-CN': '丽日朗照之火', 'zh-TW': '麗日朗照之火', 'ja-JP': '太陽・朗らかな陽火' },
    imagery: {
      'zh-CN': '光明磊落、感染力强。擅长点燃团队与表达主张，需留白休养生息。',
      'zh-TW': '光明磊落、感染力強。擅長點燃團隊與表達主張，需留白休養生息。',
      'ja-JP': '周囲を明るく照らす太陽の気質。発信力と熱意に恵まれ、余白を持つことで持続力が増します。',
    },
    motto: { 'zh-CN': '明照四方，温而不燥', 'zh-TW': '明照四方，溫而不燥', 'ja-JP': '光を分かち、穏やかに燃やす' },
  },
  丁: {
    archetype: { 'zh-CN': '灯烛星辉之火', 'zh-TW': '燈燭星輝之火', 'ja-JP': '灯火・繊細な陰火' },
    imagery: {
      'zh-CN': '温润内秀、洞察入微。擅长专注深研与情绪共鸣，宜静水深流、忌耗神过虑。',
      'zh-TW': '溫潤內秀、洞察入微。擅長專注深研與情緒共鳴，宜靜水深流、忌耗神過慮。',
      'ja-JP': '静かに灯る燭火の気質。直感と集中力に優れ、一点を深める仕事で真価を発揮します。',
    },
    motto: { 'zh-CN': '微光烛照，静心致远', 'zh-TW': '微光燭照，靜心致遠', 'ja-JP': '小さな灯が深い道を示す' },
  },
  戊: {
    archetype: { 'zh-CN': '高山厚载之土', 'zh-TW': '高山厚載之土', 'ja-JP': '山岳・包容の陽土' },
    imagery: {
      'zh-CN': '沉稳守信、器量宽厚。擅长统筹全局与托底承压，忌固守旧例而错失转机。',
      'zh-TW': '沉穩守信、器量寬厚。擅長統籌全局與托底承壓，忌固守舊例而錯失轉機。',
      'ja-JP': '揺るがぬ山のような安心感と包容力。信頼を積み重ねるほど大きな器が整います。',
    },
    motto: { 'zh-CN': '厚德载物，稳步成峰', 'zh-TW': '厚德載物，穩步成峰', 'ja-JP': '動かぬ芯が信頼を呼ぶ' },
  },
  己: {
    archetype: { 'zh-CN': '田园沃壤之土', 'zh-TW': '田園沃壤之土', 'ja-JP': '大地・実りの陰土' },
    imagery: {
      'zh-CN': '细密周全、滋养万物。长于整理秩序与精耕细作，宜明晰边界、避免过度承揽。',
      'zh-TW': '細密周全、滋養萬物。長於整理秩序與精耕細作，宜明晰邊界、避免過度承攬。',
      'ja-JP': '万物を育む豊かな田畑の気質。細やかな気配りと実務力で着実に成果を育てます。',
    },
    motto: { 'zh-CN': '细耕沃野，静待丰年', 'zh-TW': '細耕沃野，靜待豐年', 'ja-JP': '日々の丁寧さが豊かさになる' },
  },
  庚: {
    archetype: { 'zh-CN': '剑戟矿冶之金', 'zh-TW': '劍戟礦冶之金', 'ja-JP': '鋼鉄・決断の陽金' },
    imagery: {
      'zh-CN': '果决刚毅、破局革新。遇大局不怯场，宜以火炼器、以温言润锋芒。',
      'zh-TW': '果決剛毅、破局革新。遇大局不怯場，宜以火煉器、以溫言潤鋒芒。',
      'ja-JP': '鋭い決断力と実行力を備えた鋼の気質。試練を通じて磨かれるほど存在感が際立ちます。',
    },
    motto: { 'zh-CN': '百炼成锋，刚柔并济', 'zh-TW': '百煉成鋒，剛柔並濟', 'ja-JP': '磨くほど澄んだ切れ味になる' },
  },
  辛: {
    archetype: { 'zh-CN': '珠玉清雅之金', 'zh-TW': '珠玉清雅之金', 'ja-JP': '宝石・洗練の陰金' },
    imagery: {
      'zh-CN': '细腻精致、自尊重格。天然具备审美挑剔与品质把控力，宜以水淘洗见华彩。',
      'zh-TW': '細膩精緻、自尊重格。天然具備審美挑剔與品質把控力，宜以水淘洗見華彩。',
      'ja-JP': '繊細な美意識と品格を備えた宝石の気質。こだわりを形にする専門分野で輝きます。',
    },
    motto: { 'zh-CN': '淘沙见玉，清润自华', 'zh-TW': '淘沙見玉，清潤自華', 'ja-JP': '美意識と静けさが品格を育む' },
  },
  壬: {
    archetype: { 'zh-CN': '江河奔流之水', 'zh-TW': '江河奔流之水', 'ja-JP': '大河・自在の陽水' },
    imagery: {
      'zh-CN': '气度开阔、思维灵动。善跨界整合与顺势行舟，宜立堤岸定锚点。',
      'zh-TW': '氣度開闊、思維靈動。善跨界整合與順勢行舟，宜立堤岸定錨點。',
      'ja-JP': '海へと注ぐ大河のように発想が豊かで行動力抜群。軸となる目標を定めると大きく伸びます。',
    },
    motto: { 'zh-CN': '奔流不息，有堤则成海', 'zh-TW': '奔流不息，有堤則成海', 'ja-JP': '流れの広さを芯で束ねる' },
  },
  癸: {
    archetype: { 'zh-CN': '雨露山泉之水', 'zh-TW': '雨露山泉之水', 'ja-JP': '雨露・澄んだ陰水' },
    imagery: {
      'zh-CN': '静谧聪慧、润物无声。直觉与谋略兼备，宜在静境蓄力、稳步显化。',
      'zh-TW': '靜謐聰慧、潤物無聲。直覺與謀略兼備，宜在靜境蓄力、穩步顯化。',
      'ja-JP': '静かに染み渡る雨露の気質。深い洞察力と知恵で、気づけば周囲を導く力を持ちます。',
    },
    motto: { 'zh-CN': '润物细微，澄澈见底', 'zh-TW': '潤物細微，澄澈見底', 'ja-JP': '静かな知恵が道をひらく' },
  },
};

interface ElementLifestyleInfo {
  label: Record<Lang, string>;
  direction: Record<Lang, string>;
  season: Record<Lang, string>;
  swatches: { name: Record<Lang, string>; hex: string }[];
  ritual: Record<Lang, string>;
  careerAffinity: Record<Lang, string>;
}

const ELEMENT_LIFESTYLE: Record<ElementKey, ElementLifestyleInfo> = {
  wood: {
    label: { 'zh-CN': '木', 'zh-TW': '木', 'ja-JP': '木' },
    direction: { 'zh-CN': '正东 · 东南', 'zh-TW': '正東 · 東南', 'ja-JP': '東・南東' },
    season: { 'zh-CN': '春季（寅卯辰月）', 'zh-TW': '春季（寅卯辰月）', 'ja-JP': '春（寅・卯・辰月）' },
    swatches: [
      { name: { 'zh-CN': '竹青', 'zh-TW': '竹青', 'ja-JP': '竹青' }, hex: '#5D7A67' },
      { name: { 'zh-CN': '松霜', 'zh-TW': '松霜', 'ja-JP': '松葉' }, hex: '#7D9682' },
    ],
    ritual: {
      'zh-CN': '书桌置一枝常青绿植或木质笔器，晨起散步林荫道，利于舒展肝气与思绪。',
      'zh-TW': '書桌置一枝常青綠植或木質筆器，晨起散步林蔭道，利於舒展氣機與思緒。',
      'ja-JP': '机に小さな観葉植物や木製の文具を添え、朝の散歩で気巡りを整えると吉。',
    },
    careerAffinity: {
      'zh-CN': '教育出版、设计策划、疗愈植物、品牌内容与长期成长型业务',
      'zh-TW': '教育出版、設計企劃、療癒植栽、品牌內容與長期成長型業務',
      'ja-JP': '教育・編集・デザイン・企画・ウェルネス・長期育成型ビジネス',
    },
  },
  fire: {
    label: { 'zh-CN': '火', 'zh-TW': '火', 'ja-JP': '火' },
    direction: { 'zh-CN': '正南', 'zh-TW': '正南', 'ja-JP': '南' },
    season: { 'zh-CN': '夏季（巳午未月）', 'zh-TW': '夏季（巳午未月）', 'ja-JP': '夏（巳・午・未月）' },
    swatches: [
      { name: { 'zh-CN': '暮山紫', 'zh-TW': '暮山紫', 'ja-JP': '暮山紫' }, hex: '#6B5478' },
      { name: { 'zh-CN': '朱砂暖', 'zh-TW': '硃砂暖', 'ja-JP': '朱色' }, hex: '#B25749' },
    ],
    ritual: {
      'zh-CN': '多晒午后暖阳、居室添柔和暖黄灯光或淡紫香薰，能提振心力与贵人能见度。',
      'zh-TW': '多曬午後暖陽、居室添柔和暖黃燈光或淡紫薰香，能提振心力與貴人能見度。',
      'ja-JP': '穏やかな陽光や暖色の間接照明、紫系の香りを取り入れると直感と発信力が冴えます。',
    },
    careerAffinity: {
      'zh-CN': '文化传媒、美学视觉、AI 科技、演讲咨询与舞台表现类领域',
      'zh-TW': '文化傳媒、美學視覺、AI 科技、演講顧問與舞台表現類領域',
      'ja-JP': 'メディア・表現・テクノロジー・照明・コンサルティング分野',
    },
  },
  earth: {
    label: { 'zh-CN': '土', 'zh-TW': '土', 'ja-JP': '土' },
    direction: { 'zh-CN': '中宫 · 东北 · 西南', 'zh-TW': '中宮 · 東北 · 西南', 'ja-JP': '中央・北東・南西' },
    season: { 'zh-CN': '四季之末（辰戌丑未月）', 'zh-TW': '四季之末（辰戌丑未月）', 'ja-JP': '土用（辰・戌・丑・未月）' },
    swatches: [
      { name: { 'zh-CN': '赭陶', 'zh-TW': '赭陶', 'ja-JP': '赭土' }, hex: '#A17D57' },
      { name: { 'zh-CN': '暖宣', 'zh-TW': '暖宣', 'ja-JP': '生成り' }, hex: '#D4C3A8' },
    ],
    ritual: {
      'zh-CN': '器皿多用陶器或粗瓷，保持规律作息与温和热食，可稳住心神与财库蓄积。',
      'zh-TW': '器皿多用陶器或粗瓷，保持規律作息與溫和熱食，可穩住心神與財庫蓄積。',
      'ja-JP': '陶器の器で温かいお茶を楽しみ、生活リズムを整えるほど運気の土台が盤石になります。',
    },
    careerAffinity: {
      'zh-CN': '资产配置、建筑空间、运营管理、信贷法务与平台统筹类领域',
      'zh-TW': '資產配置、建築空間、營運管理、信託法務與平台統籌類領域',
      'ja-JP': '不動産・建築・資産管理・運営統括・法務・信頼基盤型ビジネス',
    },
  },
  metal: {
    label: { 'zh-CN': '金', 'zh-TW': '金', 'ja-JP': '金' },
    direction: { 'zh-CN': '正西 · 西北', 'zh-TW': '正西 · 西北', 'ja-JP': '西・北西' },
    season: { 'zh-CN': '秋季（申酉戌月）', 'zh-TW': '秋季（申酉戌月）', 'ja-JP': '秋（申・酉・戌月）' },
    swatches: [
      { name: { 'zh-CN': '月白', 'zh-TW': '月白', 'ja-JP': '月白' }, hex: '#D7D2C8' },
      { name: { 'zh-CN': '古银', 'zh-TW': '古銀', 'ja-JP': '銀鼠' }, hex: '#9D978C' },
    ],
    ritual: {
      'zh-CN': '桌面保持极简留白，定期做断舍离与清单复盘，佩戴素银或金属表壳可凝神决断。',
      'zh-TW': '桌面保持極簡留白，定期做斷捨離與清單覆盤，配戴素銀或金屬腕錶可凝神決斷。',
      'ja-JP': '机上をすっきり整え、不要な予定を手放すことで判断力と金運のキレが高まります。',
    },
    careerAffinity: {
      'zh-CN': '金融量化、精密工程、律政风控、珠宝设计与架构决策类领域',
      'zh-TW': '金融量化、精密工程、律政風控、珠寶設計與架構決策類領域',
      'ja-JP': '金融・精密工学・法務・リスク管理・ジュエリー・構造設計分野',
    },
  },
  water: {
    label: { 'zh-CN': '水', 'zh-TW': '水', 'ja-JP': '水' },
    direction: { 'zh-CN': '正北', 'zh-TW': '正北', 'ja-JP': '北' },
    season: { 'zh-CN': '冬季（亥子丑月）', 'zh-TW': '冬季（亥子丑月）', 'ja-JP': '冬（亥・子・丑月）' },
    swatches: [
      { name: { 'zh-CN': '黛蓝', 'zh-TW': '黛藍', 'ja-JP': '藍墨' }, hex: '#4E6174' },
      { name: { 'zh-CN': '墨灰', 'zh-TW': '墨灰', 'ja-JP': '墨灰' }, hex: '#3D444E' },
    ],
    ritual: {
      'zh-CN': '多近江海溪畔或常备温水清茶，睡前静坐写作梳理思绪，利于激发灵感与流动性财源。',
      'zh-TW': '多近江海溪畔或常備溫水清茶，睡前靜坐書寫梳理思緒，利於激發靈感與流動財源。',
      'ja-JP': '水辺の散策や静かな夜の記録習慣が直感を研ぎ澄まし、柔軟なチャンスを引き寄せます。',
    },
    careerAffinity: {
      'zh-CN': '跨境贸易、航运物流、数据分析、心理洞察与自由流动型咨询',
      'zh-TW': '跨境貿易、航運物流、數據分析、心理洞察與自由流動型顧問',
      'ja-JP': '貿易・流通・データ分析・リサーチ・流動性の高い専門コンサル',
    },
  },
};

export function BaziPageView({
  chart,
  draft,
  onDraftChange,
  hasGeneratedChart,
  onSubmitBirth,
  onResetToForm,
  onLoadSample,
  onGoZiwei,
  onGoCompat,
  onOpenBooking,
  onOpenConcierge,
  onOpenShare,
  onOpenPrivacy,
  masterUnlocked,
  onMasterUnlockedChange,
  settings,
  lang,
  t,
}: BaziPageViewProps) {
  const [editDrawerOpen, setEditDrawerOpen] = useState(false);

  const ui = useMemo(() => {
    if (lang === 'ja-JP') {
      return {
        kicker: 'ZIPING BAZI · 真太陽時四柱推命専頁',
        intakeTitle: '四柱推命（八字）専門細盤・調候と神煞百科',
        intakeSubtitle:
          '出生地の経度と均時差から真太陽時を自動補正。四柱干支・蔵干十神・五行旺衰・調候開運指針・120伝統神煞・大運流年流月まで一紙に展開します。',
        submitBtn: '四柱推命の専門細盤を展開する',
        sampleBtn: '生年月日が未定ですか？サンプル八字細盤を見る',
        privacyNote: '純ローカル即時演算 · 入力した生辰はサーバーへ保存されません',
        privacyLink: 'プライバシーと免責',
        backForm: '生辰を再入力',
        resultTitle: '四柱推命（八字）専門細盤 · 調候與四限',
        resultSubtitle: '真太陽時・節気交月で算出済み。盤面の十神や神煞をクリックすると古典出典を確認できます。',
        switchZiwei: '紫微十二宮へ切替',
        bookBtn: '命盤付き個別予約',
        shareBtn: 'シェア画像生成',
        editBtn: '生辰を変更',
        collapseBtn: 'フォームを閉じる',
        compassKicker: 'BAZI EXCLUSIVE · 日主気象と調候開運指針',
        compassTitle: '本命の気象と五行バランス処方',
        favorableLabel: '喜用五行・開運色',
        directionLabel: '利好方位・旺相季節',
        ritualLabel: '日常の整え方・机上習慣',
        careerLabel: '相性の良い仕事領域',
        tiaoHouLabel: '節気調候メモ',
        stagesKicker: 'FOUR PILLARS · 四柱四限と納音象意',
        stagesTitle: '人生の四限タイムライン・納音と真太陽時天文明細',
        solarCalLabel: '真太陽時・天文補正データ',
        goZiweiCardTitle: '紫微斗数十二宮もあわせて合参する',
        goZiweiCardDesc: '現在の生辰は同期済みです。三方四正ライン・生年四化・古典出典モーダルを紫微専頁で確認できます。',
        goZiweiBtn: '紫微命盤専頁を開く',
        goCompatBtn: '二人合盤を観る',
        methodItems: [
          { num: '壹', title: '経度真太陽時', desc: '標準時と出生地経度差・均時差を分単位で自動補正。' },
          { num: '貳', title: '二十四節気交月', desc: '旧暦の朔日ではなく厳密な節気時刻で月柱を確定。' },
          { num: '參', title: '調候と五行処方', desc: '日主の旺衰と寒暖から喜用色・方位・行動指針を提示。' },
          { num: '肆', title: '120伝統神煞百科', desc: '四柱・大運・流年の神煞をクリックして古籍出典を閲覧。' },
        ],
      };
    }
    if (lang === 'zh-CN') {
      return {
        kicker: 'ZIPING BAZI · 真太阳时子平八字专页',
        intakeTitle: '子平八字四柱专业细盘 · 调候指南与神煞百科',
        intakeSubtitle:
          '依出生地经度与均时差自动校准真太阳时，完整呈现四柱干支、藏干十神、日主气象调候指南、人生四限纳音、120 传统神煞与大运流年流月联动。',
        submitBtn: '展开八字四柱专业细盘',
        sampleBtn: '暂不输入生辰？先查看示例八字细盘',
        privacyNote: '纯本地实时演算 · 生辰资料不上传不留存',
        privacyLink: '隐私与免责',
        backForm: '重新输入生辰',
        resultTitle: '子平八字专业细盘 · 日主气象与四限全览',
        resultSubtitle: '已完成真太阳时与节气交月校准；点击盘内任意十神、长生或神煞即可查阅古籍出处。',
        switchZiwei: '切换紫微十二宫',
        bookBtn: '带盘预约详批',
        shareBtn: '生成分享海报',
        editBtn: '修改生辰',
        collapseBtn: '收起表单',
        compassKicker: 'BAZI EXCLUSIVE · 日主气象与调候开运指南',
        compassTitle: '本命气象意象与五行平衡处方',
        favorableLabel: '喜用五行 · 国风开运色',
        directionLabel: '利好方位与旺相季节',
        ritualLabel: '日常案头与起居调候',
        careerLabel: '契合事业赛道倾向',
        tiaoHouLabel: '月令寒暖调候提示',
        stagesKicker: 'FOUR PILLARS · 四柱四限与纳音脉络',
        stagesTitle: '人生四限时间轴 · 纳音意象与真太阳时天文明细',
        solarCalLabel: '真太阳时天文校准明细',
        goZiweiCardTitle: '同步查看紫微斗数十二宫（八字 × 紫微合参）',
        goZiweiCardDesc: '当前生辰已自动同步，点击即可在独立紫微专页浏览四乘四十二宫方盘、三方四正飞线与生年四化。',
        goZiweiBtn: '前往紫微命盘专页',
        goCompatBtn: '去测双人合盘',
        methodItems: [
          { num: '壹', title: '经度真太阳时', desc: '按出生地经度差、均时差与夏令时自动精确校准时辰。' },
          { num: '貳', title: '二十四节气定月', desc: '严格依交节时刻切分月柱与年柱，还原古法子平排盘。' },
          { num: '參', title: '日主气象与调候', desc: '结合身强身弱与月令寒暖，给出专属开运色与方位心法。' },
          { num: '肆', title: '120 传统神煞百科', desc: '涵盖四柱、三垣与流年神煞，点击词条即见古籍出处。' },
        ],
      };
    }
    return {
      kicker: 'ZIPING BAZI · 真太陽時子平八字專頁',
      intakeTitle: '子平八字四柱專業細盤 · 調候指南與神煞百科',
      intakeSubtitle:
        '依出生地經度與均時差自動校準真太陽時，完整呈現四柱干支、藏干十神、日主氣象調候指南、人生四限納音、120 傳統神煞與大運流年流月連動。',
      submitBtn: '展開八字四柱專業細盤',
      sampleBtn: '暫不輸入生辰？先查看示例八字細盤',
      privacyNote: '純本地即時演算 · 生辰資料不上傳不留存',
      privacyLink: '隱私與免責',
      backForm: '重新輸入生辰',
      resultTitle: '子平八字專業細盤 · 日主氣象與四限全覽',
      resultSubtitle: '已完成真太陽時與節氣交月校準；點擊盤內任意十神、長生或神煞即可查閱古籍出處。',
      switchZiwei: '切換紫微十二宮',
      bookBtn: '帶盤預約詳批',
      shareBtn: '生成分享海報',
      editBtn: '修改生辰',
      collapseBtn: '收起表單',
      compassKicker: 'BAZI EXCLUSIVE · 日主氣象與調候開運指南',
      compassTitle: '本命氣象意象與五行平衡處方',
      favorableLabel: '喜用五行 · 國風開運色',
      directionLabel: '利好方位與旺相季節',
      ritualLabel: '日常案頭與起居調候',
      careerLabel: '契合事業賽道傾向',
      tiaoHouLabel: '月令寒暖調候提示',
      stagesKicker: 'FOUR PILLARS · 四柱四限與納音脈絡',
      stagesTitle: '人生四限時間軸 · 納音意象與真太陽時天文明細',
      solarCalLabel: '真太陽時天文校準明細',
      goZiweiCardTitle: '同步查看紫微斗數十二宮（八字 × 紫微合參）',
      goZiweiCardDesc: '當前生辰已自動同步，點擊即可在獨立紫微專頁瀏覽四乘四十二宮方盤、三方四正飛線與生年四化。',
      goZiweiBtn: '前往紫微命盤專頁',
      goCompatBtn: '去測雙人合盤',
      methodItems: [
        { num: '壹', title: '經度真太陽時', desc: '按出生地經度差、均時差與夏令時自動精確校準時辰。' },
        { num: '貳', title: '二十四節氣定月', desc: '嚴格依交節時刻切分月柱與年柱，還原古法子平排盤。' },
        { num: '參', title: '日主氣象與調候', desc: '結合身強身弱與月令寒暖，給出專屬開運色與方位心法。' },
        { num: '肆', title: '120 傳統神煞百科', desc: '涵蓋四柱、三垣與流年神煞，點擊詞條即見古籍出處。' },
      ],
    };
  }, [lang]);

  const dayMasterInfo = DAY_MASTER_META[chart.bazi.dayMaster] || DAY_MASTER_META['甲'];
  const favorableList = useMemo<ElementKey[]>(() => {
    const raw = chart.bazi.strength.favorableElements;
    return raw && raw.length > 0 ? raw : [chart.bazi.lackingElement];
  }, [chart.bazi.strength.favorableElements, chart.bazi.lackingElement]);

  const primaryFavorable = ELEMENT_LIFESTYLE[favorableList[0]];
  const secondaryFavorable = favorableList[1] ? ELEMENT_LIFESTYLE[favorableList[1]] : null;

  const lifeStages = useMemo(() => {
    const labels =
      lang === 'ja-JP'
        ? [
            { pillar: '年柱', span: '1–16歳 · 祖蔭と幼少期', focus: '家風・原点の気質' },
            { pillar: '月柱', span: '17–32歳 · 事業と門戸', focus: '社会性・月令の軸' },
            { pillar: '日柱', span: '33–48歳 · 本我と伴侶', focus: '内面の芯・婚姻縁' },
            { pillar: '時柱', span: '49歳以降 · 帰宿と晩景', focus: '実り・後輩と余生' },
          ]
        : lang === 'zh-CN'
          ? [
              { pillar: '年柱', span: '1–16岁 · 祖荫根基', focus: '早年家境与先天印记' },
              { pillar: '月柱', span: '17–32岁 · 事业门户', focus: '立业舞台与月令提纲' },
              { pillar: '日柱', span: '33–48岁 · 本我夫妻', focus: '心性核心与亲密伴侣' },
              { pillar: '时柱', span: '49岁后 · 晚景归宿', focus: '事业沉淀、子女与晚运' },
            ]
          : [
              { pillar: '年柱', span: '1–16歲 · 祖蔭根基', focus: '早年家境與先天印記' },
              { pillar: '月柱', span: '17–32歲 · 事業門戶', focus: '立業舞台與月令提綱' },
              { pillar: '日柱', span: '33–48歲 · 本我夫妻', focus: '心性核心與親密伴侶' },
              { pillar: '時柱', span: '49歲後 · 晚景歸宿', focus: '事業沉澱、子女與晚運' },
            ];
    return chart.bazi.pillars.map((p, idx) => ({
      ...labels[idx],
      item: p,
      isHourUnknown: idx === 3 && Boolean(chart.ruleMeta?.unknownTime),
    }));
  }, [chart.bazi.pillars, chart.ruleMeta?.unknownTime, lang]);

  if (!hasGeneratedChart) {
    return (
      <div className="space-y-8 pt-2 max-w-4xl mx-auto">
        {/* Literary Header in Low-Saturation Guofeng Purple */}
        <header className="space-y-2.5 border-b border-[#E0D9E5] pb-5">
          <div className="flex items-center gap-3 text-xs font-mono tracking-[0.18em] text-[#6B5A78]">
            <span className="w-7 h-px bg-[#B7A7C2]" aria-hidden="true" />
            <span>{ui.kicker}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif font-semibold tracking-wide text-[#1E1D1B]">
            {ui.intakeTitle}
          </h1>
          <p className="text-xs sm:text-sm text-[#5C5563] leading-relaxed max-w-2xl">
            {ui.intakeSubtitle}
          </p>
        </header>

        {/* Four-Pillar Classical Method Strip (Exclusive to /bazi Intake) */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {ui.methodItems.map((m) => (
            <div
              key={m.num}
              className="rounded-xl bg-[#FCFBF8] border border-[#E2DAE8] p-4 space-y-1.5"
            >
              <div className="flex items-center gap-2">
                <span className="font-serif text-sm font-semibold text-[#5E4C6C]">{m.num}</span>
                <span className="w-3 h-px bg-[#C7B9D1]" aria-hidden="true" />
                <h2 className="text-xs font-serif font-semibold text-[#1E1D1B]">{m.title}</h2>
              </div>
              <p className="text-[11px] text-[#635B6B] leading-relaxed">{m.desc}</p>
            </div>
          ))}
        </section>

        {/* Dedicated BaZi Birth Intake Form */}
        <form
          onSubmit={onSubmitBirth}
          className="bg-[#FCFBF8] border border-[#DDD4E3] rounded-2xl p-5 sm:p-7 space-y-6 shadow-[0_12px_34px_-24px_rgba(70,55,83,0.16)]"
        >
          <BirthInputFields
            value={draft}
            onChange={onDraftChange}
            lang={lang}
            t={t}
            idPrefix="bazi-page-intake"
          />

          <div className="pt-3 border-t border-[#EAE3EF] space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <button
                type="button"
                onClick={onLoadSample}
                className="text-xs text-[#6B5A78] hover:text-[#463753] underline underline-offset-4 transition-colors text-left cursor-pointer"
              >
                {ui.sampleBtn}
              </button>

              <button
                type="submit"
                className="w-full sm:w-auto h-12 px-8 rounded-xl bg-[#463753] text-[#FCFBF8] text-sm font-medium hover:bg-[#5E4C6C] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <span>{ui.submitBtn}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#847A8C]">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#6B8874] shrink-0" />
                <span>{ui.privacyNote}</span>
              </span>
              <button
                type="button"
                onClick={onOpenPrivacy}
                className="underline underline-offset-2 hover:text-[#1E1D1B] transition-colors cursor-pointer"
              >
                {ui.privacyLink}
              </button>
            </div>
          </div>
        </form>

        {/* Quiet Link to Ziwei Page */}
        <div className="rounded-2xl bg-[#F3EFF6]/65 border border-[#DDD4E3] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <span className="text-[#544A5C]">{ui.goZiweiCardDesc}</span>
          <button
            type="button"
            onClick={onGoZiwei}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D4CADB] bg-[#FCFBF8] text-[#1E1D1B] hover:border-[#5E4C6C] hover:text-[#5E4C6C] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LayoutGrid className="w-3.5 h-3.5 text-[#5E4C6C]" />
            <span>{ui.goZiweiBtn}</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pt-1">
      {/* Standalone BaZi Results Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E0D9E5] pb-5">
        <div className="space-y-2">
          <button
            type="button"
            onClick={onResetToForm}
            className="inline-flex items-center gap-1.5 text-xs text-[#6B5A78] hover:text-[#463753] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{ui.backForm}</span>
          </button>
          <h1 className="text-2xl sm:text-3xl font-serif font-semibold tracking-wide text-[#1E1D1B]">
            {ui.resultTitle}
          </h1>
          <p className="text-xs sm:text-sm text-[#5C5563]">{ui.resultSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center justify-between md:justify-end gap-2">
          <button
            type="button"
            onClick={onGoZiwei}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D4CADB] bg-[#F3EFF6]/70 text-[#463753] text-xs font-medium hover:bg-[#463753] hover:text-[#FCFBF8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>{ui.switchZiwei}</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenBooking('master_report')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#B25749] text-[#FCFBF8] text-xs font-medium hover:bg-[#9B483B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <CalendarCheck2 className="w-3.5 h-3.5" />
            <span>{ui.bookBtn}</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenShare()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D4CADB] bg-[#FCFBF8] text-[#5E4C6C] text-xs font-medium hover:bg-[#F3EFF6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>{ui.shareBtn}</span>
          </button>
          <button
            type="button"
            onClick={() => setEditDrawerOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#463753] text-[#FCFBF8] text-xs font-medium hover:bg-[#5E4C6C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{editDrawerOpen ? ui.collapseBtn : ui.editBtn}</span>
            {editDrawerOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Collapsible Edit Drawer */}
      {editDrawerOpen && (
        <form
          onSubmit={(e) => {
            onSubmitBirth(e);
            setEditDrawerOpen(false);
          }}
          className="bg-[#FCFBF8] border border-[#DDD4E3] rounded-2xl p-5 sm:p-6 space-y-5"
        >
          <BirthInputFields
            value={draft}
            onChange={onDraftChange}
            lang={lang}
            t={t}
            idPrefix="bazi-page-edit"
          />
          <div className="flex justify-end pt-1">
            <button
              type="submit"
              className="w-full sm:w-auto px-7 py-2.5 rounded-lg bg-[#463753] text-[#FCFBF8] text-sm font-medium hover:bg-[#5E4C6C] transition-colors cursor-pointer"
            >
              {ui.submitBtn}
            </button>
          </div>
        </form>
      )}

      {/* EXCLUSIVE MODULE 1: Day Master Climate & Five-Element Lifestyle Compass */}
      <section className="rounded-2xl bg-gradient-to-br from-[#FCFBF8] via-[#FCFBF8] to-[#F4F0F7] border border-[#DDD4E3] p-5 sm:p-6 space-y-5 print-card">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#EAE3EF] pb-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-[11px] font-mono tracking-[0.16em] text-[#6B5A78]">
              <Sparkles className="w-3.5 h-3.5 text-[#7A6A87]" />
              <span>{ui.compassKicker}</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-serif font-semibold text-[#1E1D1B]">
              {ui.compassTitle}
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#463753] text-[#FCFBF8] flex items-center justify-center font-serif text-2xl font-semibold shrink-0">
              {chart.bazi.dayMaster}
            </div>
            <div className="space-y-0.5">
              <div className="text-sm font-serif font-semibold text-[#1E1D1B]">
                {dayMasterInfo.archetype[lang]}
                <span className="ml-2 text-xs font-normal text-[#6B5A78]">
                  · {chart.bazi.strength.levelLabel}
                </span>
              </div>
              <div className="text-xs text-[#6A655D] font-serif">{dayMasterInfo.motto[lang]}</div>
            </div>
          </div>
        </div>

        <p className="text-xs sm:text-sm text-[#433E48] leading-[1.85]">{dayMasterInfo.imagery[lang]}</p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {/* Card 1: Favorable Five Elements & Guofeng Color Swatches */}
          <div className="rounded-xl bg-[#FCFBF8] border border-[#E6DFEC] p-4 space-y-2.5">
            <div className="text-[11px] font-medium text-[#6B5A78]">{ui.favorableLabel}</div>
            <div className="font-serif text-base font-semibold text-[#1E1D1B]">
              {favorableList.map((el) => ELEMENT_LIFESTYLE[el].label[lang]).join(' · ')}
            </div>
            <div className="flex flex-wrap items-center gap-3 pt-0.5">
              {[...primaryFavorable.swatches, ...(secondaryFavorable ? [secondaryFavorable.swatches[0]] : [])].map(
                (sw) => (
                  <span key={sw.hex} className="inline-flex items-center gap-1.5 text-xs text-[#4A463F]">
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-black/10 shrink-0"
                      style={{ backgroundColor: sw.hex }}
                      aria-hidden="true"
                    />
                    <span>{sw.name[lang]}</span>
                  </span>
                )
              )}
            </div>
          </div>

          {/* Card 2: Direction & Season */}
          <div className="rounded-xl bg-[#FCFBF8] border border-[#E6DFEC] p-4 space-y-2">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#6B5A78]">
              <Compass className="w-3.5 h-3.5 text-[#7A6A87]" />
              <span>{ui.directionLabel}</span>
            </div>
            <div className="font-serif text-sm font-semibold text-[#1E1D1B]">
              {primaryFavorable.direction[lang]}
              {secondaryFavorable ? ` / ${secondaryFavorable.direction[lang]}` : ''}
            </div>
            <div className="text-xs text-[#5C5563] leading-relaxed">
              {primaryFavorable.season[lang]}
            </div>
          </div>

          {/* Card 3: Daily Ritual */}
          <div className="rounded-xl bg-[#FCFBF8] border border-[#E6DFEC] p-4 space-y-2">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#6B5A78]">
              <Wind className="w-3.5 h-3.5 text-[#7A6A87]" />
              <span>{ui.ritualLabel}</span>
            </div>
            <p className="text-xs text-[#433E48] leading-[1.75]">{primaryFavorable.ritual[lang]}</p>
          </div>

          {/* Card 4: Career Affinity */}
          <div className="rounded-xl bg-[#FCFBF8] border border-[#E6DFEC] p-4 space-y-2">
            <div className="text-[11px] font-medium text-[#6B5A78]">{ui.careerLabel}</div>
            <p className="text-xs text-[#433E48] leading-[1.75]">
              {primaryFavorable.careerAffinity[lang]}
            </p>
          </div>
        </div>

        {/* TiaoHou Climate Note */}
        {chart.bazi.strength.tiaoHouHint && (
          <div className="rounded-xl bg-[#F3EFF6]/75 border border-[#DFD6E6] px-4 py-3 text-xs text-[#473D52] leading-[1.8] flex items-start gap-2.5">
            <Sun className="w-4 h-4 text-[#6B5A78] shrink-0 mt-0.5" />
            <div>
              <span className="font-serif font-semibold text-[#463753] mr-1.5">{ui.tiaoHouLabel}：</span>
              <span>{chart.bazi.strength.tiaoHouHint}</span>
            </div>
          </div>
        )}
      </section>

      {/* FULL PROFESSIONAL INTERACTIVE BAZI CHART SECTION */}
      <BaziChartSection chart={chart} t={t} lang={lang} />

      {/* EXCLUSIVE MODULE 2: Four-Pillar Life Stages Timeline + True Solar Astronomy Ledger */}
      <section className="rounded-2xl bg-[#FCFBF8] border border-[#DDD4E3] p-5 sm:p-6 space-y-5 print-card">
        <div className="space-y-1 border-b border-[#EAE3EF] pb-4">
          <div className="text-[11px] font-mono tracking-[0.16em] text-[#6B5A78]">{ui.stagesKicker}</div>
          <h2 className="text-lg sm:text-xl font-serif font-semibold text-[#1E1D1B]">{ui.stagesTitle}</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {lifeStages.map((st, idx) => (
            <div
              key={st.pillar}
              className={`rounded-xl border p-4 space-y-2.5 ${
                idx === 2
                  ? 'bg-[#F3EFF6]/65 border-[#C7B8D4]'
                  : 'bg-[#FAF8F4]/70 border-[#E5DFD5]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-serif font-semibold text-[#5E4C6C]">{st.pillar}</span>
                <span className="text-[11px] font-mono text-[#7A6F82] tabular-nums">{st.span}</span>
              </div>

              <div className="flex items-baseline justify-between border-y border-[#EAE3EF] py-2">
                <div className="font-serif text-2xl font-semibold tracking-widest text-[#1E1D1B]">
                  {st.isHourUnknown ? '待定' : `${st.item.gan}${st.item.zhi}`}
                </div>
                <div className="text-right">
                  <div className="text-xs font-medium text-[#5E4C6C]">
                    {st.isHourUnknown ? '—' : st.item.naYin}
                  </div>
                  <div className="text-[11px] text-[#7A6F82]">
                    {st.isHourUnknown ? '' : `${st.item.tenGod} · ${st.item.selfSeat}`}
                  </div>
                </div>
              </div>

              <div className="text-[11px] text-[#5C5563] leading-relaxed">{st.focus}</div>
            </div>
          ))}
        </div>

        {/* Astronomical True Solar Calibration Ledger */}
        <div className="rounded-xl bg-[#F6F3EC]/85 border border-[#E5DFD5] px-4 py-3.5 space-y-2">
          <div className="text-[11px] font-medium text-[#6B5A78]">{ui.solarCalLabel}</div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono tabular-nums">
            <div>
              <div className="text-[10px] text-[#847A8C] font-sans">
                {lang === 'ja-JP' ? '出生地・経度' : lang === 'zh-CN' ? '出生地与经度' : '出生地與經度'}
              </div>
              <div className="text-[#1E1D1B] mt-0.5">
                {chart.trueSolar.cityLabel} ({chart.trueSolar.lon.toFixed(2)}°)
              </div>
            </div>
            <div>
              <div className="text-[10px] text-[#847A8C] font-sans">
                {lang === 'ja-JP' ? '真太陽時差' : lang === 'zh-CN' ? '真太阳总时差' : '真太陽總時差'}
              </div>
              <div className="text-[#5E4C6C] font-semibold mt-0.5">
                {chart.trueSolar.offsetMinutes >= 0 ? '+' : ''}
                {chart.trueSolar.offsetMinutes} min
                {chart.trueSolar.dstDeducted ? ' (DST -60m)' : ''}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-[#847A8C] font-sans">
                {lang === 'ja-JP' ? '補正後・真太陽時' : lang === 'zh-CN' ? '校准后真太阳时' : '校準後真太陽時'}
              </div>
              <div className="text-[#1E1D1B] mt-0.5">{chart.trueSolar.formatted}</div>
            </div>
            <div>
              <div className="text-[10px] text-[#847A8C] font-sans">
                {lang === 'ja-JP' ? '起運と交節' : lang === 'zh-CN' ? '起运与节气' : '起運與節氣'}
              </div>
              <div className="text-[#1E1D1B] mt-0.5 font-sans">
                {chart.bazi.solarTerms.startYunText}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Rare Pattern Ranking + Spirit Persona + Master Paywall */}
      <RarePatternMasterCard
        chart={chart}
        lang={lang}
        unlocked={masterUnlocked}
        onUnlockedChange={onMasterUnlockedChange}
        onOpenBooking={onOpenBooking}
        onOpenConcierge={onOpenConcierge}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7">
          <ChartPersonaCard
            chart={chart}
            lang={lang}
            onAskConcierge={onOpenConcierge}
            onOpenShare={(spiritId) => onOpenShare(spiritId)}
          />
        </div>
        <div className="lg:col-span-5">
          <MasterPaywallCard
            chart={chart}
            lang={lang}
            t={t}
            settings={settings}
            unlocked={masterUnlocked}
            onUnlockedChange={onMasterUnlockedChange}
            onOpenConcierge={onOpenConcierge}
            onOpenBooking={onOpenBooking}
          />
        </div>
      </div>

      {/* Cross-Link Bridge to Ziwei & Compatibility */}
      <div className="rounded-2xl bg-[#F3EFF6]/65 border border-[#DDD4E3] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 no-print">
        <div className="space-y-1 min-w-0">
          <div className="font-serif text-sm sm:text-base font-semibold text-[#1E1D1B]">
            {ui.goZiweiCardTitle}
          </div>
          <p className="text-xs text-[#5C5563] leading-relaxed">{ui.goZiweiCardDesc}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onGoZiwei}
            className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-xl bg-[#463753] text-[#FCFBF8] text-xs font-medium hover:bg-[#5E4C6C] transition-colors whitespace-nowrap cursor-pointer"
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>{ui.goZiweiBtn}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onGoCompat}
            className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-xl border border-[#D4CADB] bg-[#FCFBF8] text-[#1E1D1B] text-xs font-medium hover:bg-[#F3EFF6] transition-colors whitespace-nowrap cursor-pointer"
          >
            <span>{ui.goCompatBtn}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
