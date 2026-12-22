import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Camera,
  Check,
  Copy,
  ExternalLink,
  Eye,
  KeyRound,
  Loader2,
  Lock,
  Printer,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import type {
  PalmAuxiliaryLine,
  PalmHandSide,
  PalmMountReading,
  PalmRareMark,
  PalmReadingReport,
  SiteSettings,
} from '../lib/cmsTypes';
import type { Lang } from '../lib/i18n';
import { CatSealSquare } from './BrandMarks';
import palmExampleGuideImg from '../assets/images/palm_photo_example_guide_1796817603860.jpg';
import type { MemberProfile } from '../lib/memberClient';
import type { AuthPromptReason } from './MemberAuthModal';
import { PalmReferralCard } from './PalmReferralCard';

interface PalmReadingPageViewProps {
  lang: Lang;
  settings: SiteSettings | null;
  onOpenBooking: (palmNote?: string) => void;
  onGoBazi: () => void;
  onGoZiwei: () => void;
  member?: MemberProfile | null;
  referralThreshold?: number;
  presetUnlockCode?: string | null;
  onClearPresetCode?: () => void;
  onOpenAuth?: (reason?: AuthPromptReason) => void;
  onRefreshMember?: () => Promise<MemberProfile | null>;
}

interface SamplePalmCase {
  id: string;
  tabLabel: Record<Lang, string>;
  ownerLabel: Record<Lang, string>;
  report: Record<Lang, PalmReadingReport>;
}

const SAMPLE_CASES: SamplePalmCase[] = [
  {
    id: 'sample-wood-female',
    tabLabel: {
      'zh-TW': '示例一 · 林小姐（木形掌 · 金星環）',
      'zh-CN': '示例一 · 林小姐（木形掌 · 金星环）',
      'ja-JP': '見本1・林様（木型掌・金星帯）',
    },
    ownerLabel: {
      'zh-TW': '示例檔案 · 林小姐（29歲 · 女命 · 右手後天掌）',
      'zh-CN': '示例档案 · 林小姐（29岁 · 女命 · 右手后天掌）',
      'ja-JP': 'サンプル・林様（29歳・女性・右手）',
    },
    report: {
      'zh-TW': {
        id: 'sample-1',
        createdAt: '2026-12-06T10:15:00.000Z',
        handSide: 'right',
        gender: 'female',
        focusArea: 'career',
        handElementType: '木形清秀掌 · 靈秀審美格',
        handShapeTagline: '指節修長藏慧氣，金星映月、先思後行而後發之象',
        palmColorAndTexture:
          '掌色白潤微透粉紅，氣血勻和；明堂（掌心）微凹聚氣，指縫密合少漏隙，屬思慮細膩且能守成之質。',
        overallSummary:
          '掌型偏修長、指節勻稱且掌上細紋清雅，屬典型「木形清秀掌」兼帶罕見「金星環半月弧」。你天生對審美、情緒張力與文字策略具高度感知力，不喜粗放硬衝，更擅長用作品氣質與專業深度建立護城河。唯一需留心的是共情力過強、偶爾因追求完美而延遲出手。',
        scores: { vitality: 62, wisdom: 94, love: 88, wealth: 74 },
        lines: {
          lifeLine: {
            trait: '弧度修長圓潤、28–33 歲段見雙條向上努力支紋',
            reading:
              '底氣柔和而耐力持久，早年作息易受情緒牽動；中段浮現細緻向上支線，代表透過自主事業或專業深耕，30 歲前後生活掌控感顯著躍升。',
          },
          headLine: {
            trait: '起點與生命線微離、尾端優雅下彎伸向太陰月丘',
            reading:
              '獨立思考意識極強，兼具理性架構與藝術想像（月丘靈感足），特別適合品牌策劃、美學創作、顧問諮詢或獨立專業路線。',
          },
          heartLine: {
            trait: '深長清晰、末端微開雙叉指向木星丘下方',
            reading:
              '重精神共鳴與雙向尊重，不輕易將就。感情中既能細膩共情，也極度看重彼此的邊界與成長節奏；遇事習慣先內化再表達。',
          },
          fateLine: {
            trait: '自月丘外側斜升、穿過智慧線後轉為清晰筆直',
            reading:
              '典型的「貴人與口碑牽引型」玉柱紋。前期多靠自我探索與試錯，過智慧線（約 30–32 歲）後職能定型，越做個人招牌越響亮。',
          },
        },
        auxiliaryLines: [
          {
            key: 'venusRing',
            name: '金星環（金星帶）',
            presence: 'clear',
            trait: '食中指縫至無名小指縫間見斷續優雅半月弧',
            reading:
              '高階審美、藝術天賦與強烈情感磁場的象徵。你對色彩、氛圍、人性微表情極敏銳，自帶耐看氣質；惟情緒起伏較細膩，需為自己保留獨處修復的靜心空間。',
          },
          {
            key: 'sunLine',
            name: '太陽線（成功線）',
            presence: 'clear',
            trait: '無名指下方見筆直細紋自感情線向上延伸',
            reading:
              '口碑與名聲正在聚勢期，代表中年階段極易憑代表作或個人風格出圈，獲得高質客戶轉介紹與體面聲譽財。',
          },
          {
            key: 'mercuryLine',
            name: '水星線（財運線）',
            presence: 'faint',
            trait: '小指下方見兩條細直理財小紋、底段尚淺',
            reading:
              '對現金流與商業定價具直覺，但現階段偏向「輕資產變現」，建議建立穩定儲蓄與長期複利結構，避免情緒消費。',
          },
          {
            key: 'marriageLine',
            name: '婚姻線（深緣紋）',
            presence: 'clear',
            trait: '小指側緣見一條平直深長主紋、無雜亂下垂叉',
            reading:
              '深緣重質不重量，傾向與成熟穩重、具精神對話深度的伴侶長久相守，晚定反更穩固和諧。',
          },
          {
            key: 'braceletLine',
            name: '手腕線（手頸紋）',
            presence: 'clear',
            trait: '掌根見雙道完整平緩弧紋、無中斷雜紋',
            reading:
              '先天氣血根基平穩，中晚年生活節奏從容安適，越懂得順勢休養越能延展後福。',
          },
        ],
        mounts: [
          {
            key: 'jupiter',
            name: '木星丘',
            level: 86,
            note: '食指下微隆有光，主自律理想高、適合掌舵個人品牌。',
          },
          {
            key: 'saturn',
            name: '土星丘',
            level: 64,
            note: '平緩偏斂，能沉心研究深學，偶爾容易思慮過度而放慢節奏。',
          },
          {
            key: 'apollo',
            name: '太陽丘',
            level: 92,
            note: '無名指下飽滿光潤，審美表現力與貴人賞識度出眾。',
          },
          {
            key: 'mercury',
            name: '水星丘',
            level: 75,
            note: '語言表達精準，善於把抽象靈感轉化為清晰方案。',
          },
          {
            key: 'venus',
            name: '金星丘',
            level: 58,
            note: '偏清瘦柔和，待人真誠重情義，唯體能續航較吃作息與情緒。',
          },
          {
            key: 'luna',
            name: '太陰月丘',
            level: 94,
            note: '飽滿柔潤見靈感紋，直覺、文藝與遠方異地緣分俱旺。',
          },
        ],
        rareMarks: [
          {
            name: '金星環半月弧（審美魅力紋）',
            location: '中指與無名指下方弧帶',
            rarity: 'rare',
            meaning:
              '少數高敏感審美者方見的優雅弧紋，主藝術直覺、獨特魅力與高度共情力，極利美學、內容、療癒或高端顧問行業。',
          },
          {
            name: '拇指鳳眼紋（佛眼初現）',
            location: '大拇指第一指節中央',
            rarity: 'uncommon',
            meaning:
              '主直覺準確、第六感敏銳，遇關鍵抉擇時常能逢凶化吉、避開暗坑。',
          },
          {
            name: '月丘斜升貴人事業線',
            location: '太陰月丘至明堂中央',
            rarity: 'notable',
            meaning:
              '代表事業發力點來自外地市場、網路大眾口碑或異性／跨界貴人提攜，不宜閉門造車。',
          },
        ],
        ageMilestones: [
          {
            ageRange: '26–29 歲',
            focus: '審美積累 · 破局試煉',
            note: '內在標準高於環境現狀，易對舊跑道產生倦怠，正是打磨個人不可替代技能的關鍵伏筆期。',
          },
          {
            ageRange: '30–34 歲',
            focus: '玉柱透晴 · 名聲起勢',
            note: '事業線穿過智慧線轉深且太陽線響應，職能或個人招牌正式定型，迎來口碑與收入雙升窗口。',
          },
          {
            ageRange: '36–41 歲',
            focus: '金星潤澤 · 財庫穩收',
            note: '情感與事業節奏趨於從容，適合從親力親為轉向方法論輸出、團隊協作或高客單精品服務。',
          },
        ],
        specialMarks: [
          {
            name: '金星環半月弧（審美與共情磁場）',
            meaning: '審美力與情感敏銳度出眾，極利個人品牌、設計、內容或高端顧問路線。',
          },
          {
            name: '太陽丘飽滿見太陽線',
            meaning: '中後期口碑長尾效應極強，作品穩定輸出即可源源不斷帶來轉介紹。',
          },
        ],
        nearTermAdvice:
          '近半年建議把金星環帶來的豐沛感知力收束在「1 個高質感代表作或主力服務」，避免因同時顧及太多情緒與雜務而內耗；每週預留半日靜心散步或接觸自然，能讓木形掌的直覺與決策力維持巔峰。',
        upsellHook:
          '手相已明確顯現金星環、30 歲後玉柱紋轉深與太陽線起勢，但「具體哪個季度利於自立門戶或跳槽、金星環帶來的桃花何時落實為正緣」，建議結合精準真太陽時八字大運與紫微官祿／夫妻宮四化合參定時。',
      },
      'zh-CN': {
        id: 'sample-1',
        createdAt: '2026-12-06T10:15:00.000Z',
        handSide: 'right',
        gender: 'female',
        focusArea: 'career',
        handElementType: '木形清秀掌 · 灵秀审美格',
        handShapeTagline: '指节修长藏慧气，金星映月、先思后行而后发之象',
        palmColorAndTexture:
          '掌色白润微透粉红，气血匀和；明堂（掌心）微凹聚气，指缝密合少漏隙，属思虑细腻且能守成之质。',
        overallSummary:
          '掌型偏修长、指节匀称且掌上细纹清雅，属典型「木形清秀掌」兼带罕见「金星环半月弧」。你天生对审美、情绪张力与策略极具感知力，不喜粗放硬冲，更擅长用作品气质与专业深度建立护城河。唯一需留心的是共情力过强、偶尔因追求完美而延迟出手。',
        scores: { vitality: 62, wisdom: 94, love: 88, wealth: 74 },
        lines: {
          lifeLine: {
            trait: '弧度修长圆润、28–33 岁段见双条向上努力支纹',
            reading:
              '底气柔和而耐力持久，早年作息易受情绪牵动；中段浮现细致向上支线，代表通过自主事业或专业深耕，30 岁前后生活掌控感显著跃升。',
          },
          headLine: {
            trait: '起点与生命线微离、尾端优雅下弯伸向太阴月丘',
            reading:
              '独立思考意识极强，兼具理性架构与艺术想象（月丘灵感足），特别适合品牌策划、美学创作、顾问咨询或独立专业路线。',
          },
          heartLine: {
            trait: '深长清晰、末端微开双叉指向木星丘下方',
            reading:
              '重精神共鸣与双向尊重，不轻易将就。感情中既能细腻共情，也极度看重彼此的边界与成长节奏；遇事习惯先内化再表达。',
          },
          fateLine: {
            trait: '自月丘外侧斜升、穿过智慧线后转为清晰笔直',
            reading:
              '典型的「贵人与口碑牵引型」玉柱纹。前期多靠自我探索与试错，过智慧线（约 30–32 岁）后职能定型，越做个人招牌越响亮。',
          },
        },
        auxiliaryLines: [
          {
            key: 'venusRing',
            name: '金星环（金星带）',
            presence: 'clear',
            trait: '食中指缝至无名小指缝间见断续优雅半月弧',
            reading:
              '高阶审美、艺术天赋与强烈情感磁场的象征。你对色彩、氛围、人性微表情极敏锐，自带耐看气质；惟情绪起伏较细腻，需为自己保留独处修复的静心空间。',
          },
          {
            key: 'sunLine',
            name: '太阳线（成功线）',
            presence: 'clear',
            trait: '无名指下方见笔直细纹自感情线向上延伸',
            reading:
              '口碑与名声正在聚势期，代表中年阶段极易凭代表作或个人风格出圈，获得高质客户转介绍与体面声誉财。',
          },
          {
            key: 'mercuryLine',
            name: '水星线（财运线）',
            presence: 'faint',
            trait: '小指下方见两条细直理财小纹、底段尚浅',
            reading:
              '对现金流与商业定价具直觉，但现阶段偏向「轻资产变现」，建议建立稳定储蓄与长期复利结构，避免情绪消费。',
          },
          {
            key: 'marriageLine',
            name: '婚姻线（深缘纹）',
            presence: 'clear',
            trait: '小指侧缘见一条平直深长主纹、无杂乱下垂叉',
            reading:
              '深缘重质不重量，倾向与成熟稳重、具精神对话深度的伴侣长久相守，晚定反更稳固和谐。',
          },
          {
            key: 'braceletLine',
            name: '手腕线（手颈纹）',
            presence: 'clear',
            trait: '掌根见双道完整平缓弧纹、无中断杂纹',
            reading:
              '先天气血根基平稳，中晚年生活节奏从容安适，越懂得顺势休养越能延展后福。',
          },
        ],
        mounts: [
          {
            key: 'jupiter',
            name: '木星丘',
            level: 86,
            note: '食指下微隆有光，主自律理想高、适合掌舵个人品牌。',
          },
          {
            key: 'saturn',
            name: '土星丘',
            level: 64,
            note: '平缓偏敛，能沉心研究深学，偶尔容易思虑过度而放慢节奏。',
          },
          {
            key: 'apollo',
            name: '太阳丘',
            level: 92,
            note: '无名指下饱满光润，审美表现力与贵人赏识度出众。',
          },
          {
            key: 'mercury',
            name: '水星丘',
            level: 75,
            note: '语言表达精准，善于把抽象灵感转化为清晰方案。',
          },
          {
            key: 'venus',
            name: '金星丘',
            level: 58,
            note: '偏清瘦柔和，待人真诚重情义，唯体能续航较吃作息与情绪。',
          },
          {
            key: 'luna',
            name: '太阴月丘',
            level: 94,
            note: '饱满柔润见灵感纹，直觉、文艺与远方异地缘分俱旺。',
          },
        ],
        rareMarks: [
          {
            name: '金星环半月弧（审美魅力纹）',
            location: '中指与无名指下方弧带',
            rarity: 'rare',
            meaning:
              '少数高敏感审美者方见的优雅弧纹，主艺术直觉、独特魅力与高度共情力，极利美学、内容、疗愈或高端顾问行业。',
          },
          {
            name: '拇指凤眼纹（佛眼初现）',
            location: '大拇指第一指节中央',
            rarity: 'uncommon',
            meaning:
              '主直觉准确、第六感敏锐，遇关键抉择时常能逢凶化吉、避开暗坑。',
          },
          {
            name: '月丘斜升贵人事业线',
            location: '太阴月丘至明堂中央',
            rarity: 'notable',
            meaning:
              '代表事业发力点来自外地市场、网络大众口碑或跨界贵人提携，不宜闭门造车。',
          },
        ],
        ageMilestones: [
          {
            ageRange: '26–29 岁',
            focus: '审美积累 · 破局试炼',
            note: '内在标准高于环境现状，易对旧跑道产生倦怠，正是打磨个人不可替代技能的关键伏笔期。',
          },
          {
            ageRange: '30–34 岁',
            focus: '玉柱透晴 · 名声起势',
            note: '事业线穿过智慧线转深且太阳线响应，职能或个人招牌正式定型，迎来口碑与收入双升窗口。',
          },
          {
            ageRange: '36–41 岁',
            focus: '金星润泽 · 财库稳收',
            note: '情感与事业节奏趋于从容，适合从亲力亲为转向方法论输出、团队协作或高客单精品服务。',
          },
        ],
        specialMarks: [
          {
            name: '金星环半月弧（审美与共情磁场）',
            meaning: '审美力与情感敏锐度出众，极利个人品牌、设计、内容或高端顾问路线。',
          },
          {
            name: '太阳丘饱满见太阳线',
            meaning: '中后期口碑长尾效应极强，作品稳定输出即可源源不断带来转介绍。',
          },
        ],
        nearTermAdvice:
          '近半年建议把金星环带来的丰沛感知力收束在「1 个高质感代表作或主力服务」，避免因同时顾及太多情绪与杂务而内耗；每周预留半日静心散步或接触自然，能让木形掌的直觉与决策力维持巅峰。',
        upsellHook:
          '手相已明确显现金星环、30 岁后玉柱纹转深与太阳线起势，但「具体哪个季度利于自立门户或跳槽、金星环带来的桃花何时落实为正缘」，建议结合精准真太阳时八字大运与紫微官禄/夫妻宫四化合参定时。',
      },
      'ja-JP': {
        id: 'sample-1',
        createdAt: '2026-12-06T10:15:00.000Z',
        handSide: 'right',
        gender: 'female',
        focusArea: 'career',
        handElementType: '木型清秀掌・審美企画格',
        handShapeTagline: '細長い指に知性が宿り、金星帯と月丘が響き合う相',
        palmColorAndTexture:
          '掌の色艶は淡い桜色で血色良好。明堂（掌の中央）に穏やかなくぼみがあり、指の隙間も締まり財と品格を保つ質です。',
        overallSummary:
          'すらりとした木型掌に加え、美意識と繊細な魅力を象徴する「金星帯（ヴィーナスリング）」が刻まれています。力押しではなく独自の審美眼と企画力で信頼を築くタイプ。共感力が高いゆえに考えすぎやすい点だけ整えると飛躍が早まります。',
        scores: { vitality: 62, wisdom: 94, love: 88, wealth: 74 },
        lines: {
          lifeLine: {
            trait: '穏やかな弧を描き、28〜33歳頃に上向きの開運支線',
            reading:
              '繊細ながら持続力があり、30歳前後から自律的な働き方へとシフトすることで生活の安定感が一気に高まります。',
          },
          headLine: {
            trait: '生命線と少し離れて始まり、月丘へ優雅に下降',
            reading:
              '独立心と論理力に加え、月丘の豊かな直感力を併せ持つ相。ブランド企画、デザイン、執筆、個別コンサルに好適です。',
          },
          heartLine: {
            trait: 'くっきりと伸び、先端が木星丘に向けて分岐',
            reading:
              '精神的な共鳴と誠実さを重んじる愛情観。価値観の合う相手とは深く穏やかなパートナーシップを育めます。',
          },
          fateLine: {
            trait: '月丘側から斜めに立ち上がり、知能線上で鮮明化',
            reading:
              '周囲の評価や口コミに引き上げられる大器晩成型の運命線。30歳前後で専門性が定まり個人の看板が立ちます。',
          },
        },
        auxiliaryLines: [
          {
            key: 'venusRing',
            name: '金星帯（ヴィーナスリング）',
            presence: 'clear',
            trait: '中指と薬指の下に繊細な半円弧が出現',
            reading:
              '卓越した美的センス、芸術的直感、人を惹きつける独特の品格を示す稀少な線。感性が豊かな分、静かなひとり時間で心を整える習慣が開運の鍵です。',
          },
          {
            key: 'sunLine',
            name: '太陽線（成功線）',
            presence: 'clear',
            trait: '薬指の下に感情線から上向く明瞭な縦線',
            reading:
              '人気・信用・紹介運が育つ吉相。丁寧な発信や代表作を続けるほど評価が複利で広がります。',
          },
          {
            key: 'mercuryLine',
            name: '財運線（水星線）',
            presence: 'faint',
            trait: '小指下に繊細な縦線が二本萌芽',
            reading:
              '価格設計や収支センスは良好。資産の自動化・積立の仕組みを整えると安定感が増します。',
          },
          {
            key: 'marriageLine',
            name: '結婚線（良縁紋）',
            presence: 'clear',
            trait: '小指側面にまっすぐ整った主線が一本',
            reading:
              '量より質を重んじる誠実なご縁。精神的に成熟した相手と穏やかな長期関係を築きやすい相です。',
          },
          {
            key: 'braceletLine',
            name: '手首線（ブレスレット線）',
            presence: 'clear',
            trait: '手首に途切れのない二本の穏やかな弧線',
            reading:
              '基礎体力の土台が安定しており、中晩年にかけて心穏やかな暮らしを築ける吉相です。',
          },
        ],
        mounts: [
          { key: 'jupiter', name: '木星丘', level: 86, note: '向上心と品格があり、自身の世界観を確立する力。' },
          { key: 'saturn', name: '土星丘', level: 64, note: '思慮深く落ち着いた気質。考えすぎによる消耗に注意。' },
          { key: 'apollo', name: '太陽丘', level: 92, note: '美的表現力と人気・紹介運がひときわ豊か。' },
          { key: 'mercury', name: '水星丘', level: 75, note: '言語化能力が高く、的確な提案が得意。' },
          { key: 'venus', name: '金星丘', level: 58, note: '繊細で穏やか。十分な睡眠と休息が回復力の鍵。' },
          { key: 'luna', name: '月丘', level: 94, note: '直感・創造性・遠方や発信を通じたご縁が旺盛。' },
        ],
        rareMarks: [
          {
            name: '金星帯の半月弧',
            location: '中指・薬指の付け根下部',
            rarity: 'rare',
            meaning: '繊細な美意識とカリスマ性を宿す希少線。クリエイティブ・美容・相談業で真価を発揮。',
          },
          {
            name: '仏眼相（親指の鳳眼紋）',
            location: '親指の第一関節中央',
            rarity: 'uncommon',
            meaning: '優れた直感力と守護運を示し、大事な選択で自然と良縁を選びやすい相。',
          },
        ],
        ageMilestones: [
          { ageRange: '26〜29歳', focus: '感性研磨・模索期', note: '自分の美意識に合う専門軸を見極める助走期間。' },
          { ageRange: '30〜34歳', focus: '運命線鮮明・躍進期', note: '太陽線と運命線が響き合い、評価と収入が一段上へ。' },
          { ageRange: '36〜41歳', focus: '信用定着・円熟期', note: '紹介とリピートを軸にしたゆとりある働き方へ移行。' },
        ],
        specialMarks: [
          { name: '金星帯（美的カリスマ）', meaning: '独特の品格と感性が仕事でも魅力となります。' },
          { name: '太陽線の伸長', meaning: '継続発信が信用と紹介運を着実に広げます。' },
        ],
        nearTermAdvice:
          '今後半年は取り組むテーマを一つに絞り込むほど金星帯の感性が一点に結晶します。週に一度は静かな自然の中で頭を休めると直感の精度がさらに高まります。',
        upsellHook:
          '金星帯と30歳以降の太陽線に大きな転機が表れていますが、「転職・独立のベストな月」や「良縁の具体的な時期」は真太陽時の四柱推命・紫微斗数と合わせて読むと精密に特定できます。',
      },
    },
  },
  {
    id: 'sample-earth-male',
    tabLabel: {
      'zh-TW': '示例二 · 陳先生（火土掌 · 元寶財庫）',
      'zh-CN': '示例二 · 陈先生（火土掌 · 元宝财库）',
      'ja-JP': '見本2・陳様（火土掌・元宝財庫）',
    },
    ownerLabel: {
      'zh-TW': '示例檔案 · 陳先生（34歲 · 男命 · 左手先天掌）',
      'zh-CN': '示例档案 · 陈先生（34岁 · 男命 · 左手先天掌）',
      'ja-JP': 'サンプル・陳様（34歳・男性・左手）',
    },
    report: {
      'zh-TW': {
        id: 'sample-2',
        createdAt: '2026-12-07T14:40:00.000Z',
        handSide: 'left',
        gender: 'male',
        focusArea: 'turning',
        handElementType: '火土厚實掌 · 元寶掌局格',
        handShapeTagline: '掌厚有托、元寶藏庫，先穩根基而後起大勢',
        palmColorAndTexture:
          '掌肉厚實紅潤富有彈性，四丘均勻隆起；掌心形成封閉清晰的梯形「元寶紋」，屬於典型守財聚庫、承載力強的實幹掌質。',
        overallSummary:
          '掌肉厚實、金星丘與水星丘皆飽滿有力，屬兼具執行魄力與穩健財庫的「火土厚實掌」。你抗壓能力出眾，關鍵時刻敢扛責任，靠實績而非花言巧語服人。早年容易替人操心背鍋，中年後一旦守住合作邊界，資產累積相當扎實。',
        scores: { vitality: 93, wisdom: 78, love: 59, wealth: 95 },
        lines: {
          lifeLine: {
            trait: '弧度寬廣包覆金星丘、線條深厚且內側伴生貴人紋',
            reading:
              '精力充沛、恢復力極佳，家庭觀念與守護意識強。內側伴生火星貴人線，代表承擔大型專案或遇波動時，常有家人或資深長輩暗中支援。',
          },
          headLine: {
            trait: '平直延伸至第二火星丘、極少雜紋干擾',
            reading:
              '務實果斷、執行效率高，遇到難題習慣直接拆解落地，非常適合團隊管理、營運操盤、實體創業或技術架構領域。',
          },
          heartLine: {
            trait: '線條平穩偏直、末端止於土星丘下方',
            reading:
              '情感表達偏含蓄內斂，不善甜言蜜語，卻習慣用實際承擔與物質保障證明在乎；適度練習口頭表達能讓親密關係更升溫。',
          },
          fateLine: {
            trait: '自手腕處穩健直上、34 歲區段旁生一條平行副事業線',
            reading:
              '主業根基穩固，34–38 歲之間浮現第二條平行收入支線，顯示除了本職外，具備跨界合夥或第二曲線資產布局良機。',
          },
        },
        auxiliaryLines: [
          {
            key: 'venusRing',
            name: '金星環（金星帶）',
            presence: 'absent',
            trait: '指下區域潔淨平穩、無明顯金星弧紋',
            reading:
              '平靜未顯反而是務實穩重的吉兆——代表情志單純專注、不易受瑣碎情緒與感性波動牽絆，決策冷靜果決。',
          },
          {
            key: 'sunLine',
            name: '太陽線（成功線）',
            presence: 'faint',
            trait: '感情線上方無名指處見穩健短縱紋初成',
            reading:
              '名望不靠張揚造勢，而屬「行內口碑發酵型」，35 歲後隨著專案落地成果累積，在圈內的話語權明顯抬升。',
          },
          {
            key: 'mercuryLine',
            name: '水星線（財運線）',
            presence: 'clear',
            trait: '清晰斜上伸入水星丘、與智慧線事業線圍成元寶梯形',
            reading:
              '商業嗅覺與現金流控管力極強，既會賺也能守，極適合掌握預算、投資配置或實業經營。',
          },
          {
            key: 'marriageLine',
            name: '婚姻線（深緣紋）',
            presence: 'clear',
            trait: '小指側緣見穩健深紋一條，末端平直微揚',
            reading:
              '重視家庭穩定與長期承諾，婚後往往成為事業更上一層樓的穩壓器。',
          },
          {
            key: 'braceletLine',
            name: '手腕線（手頸紋）',
            presence: 'clear',
            trait: '手腕見三道深清晰弧紋、線條緊實',
            reading:
              '相學稱「三約紋」，主體能續航雄厚、基業穩固，屬於後福與長線累積越走越寬之象。',
          },
        ],
        mounts: [
          { key: 'jupiter', name: '木星丘', level: 85, note: '領袖擔當感強，具統籌調度與帶團隊氣場。' },
          { key: 'saturn', name: '土星丘', level: 74, note: '紀律感與耐力扎實，扛得住長週期壓力。' },
          { key: 'apollo', name: '太陽丘', level: 61, note: '較偏平低調，不愛張揚，靠實績而非包裝服人。' },
          { key: 'mercury', name: '水星丘', level: 93, note: '商業談判與財務風控嗅覺極為出色。' },
          { key: 'venus', name: '金星丘', level: 95, note: '厚實紅潤，生命元氣與人脈福澤豐沛。' },
          { key: 'luna', name: '太陰月丘', level: 52, note: '較扁平務實，不空想盲動，唯感性表達與柔軟度較弱。' },
        ],
        rareMarks: [
          {
            name: '元寶聚財紋（封閉梯形財庫）',
            location: '智慧線、事業線與水星線交會明堂處',
            rarity: 'rare',
            meaning:
              '上窄下寬、四角閉合嚴密，屬上等聚財庫象，代表中年後資產留存率高，利於置產與長期財富配置。',
          },
          {
            name: '火星內側貴人護持紋',
            location: '生命線內側平行伴生線',
            rarity: 'uncommon',
            meaning:
              '象徵關鍵節點常獲伯樂或家人托舉，抗風險與逢凶化吉能力強。',
          },
        ],
        ageMilestones: [
          { ageRange: '28–33 歲', focus: '深耕本業 · 扛責立信', note: '親力親為打下紮實基本盤，雖操心較多但贏得核心信任。' },
          { ageRange: '34–38 歲', focus: '副線萌發 · 跨界聚庫', note: '副事業線與水星財運線同步發力，適合拓展第二收益管道與合夥。' },
          { ageRange: '40–46 歲', focus: '元寶成勢 · 資產沉澱', note: '從單純勞力輸出轉向資源整合與資產配置，格局穩健長青。' },
        ],
        specialMarks: [
          {
            name: '明堂元寶聚財紋',
            meaning: '封閉財庫成形，現金流留存與資產配置能力強。',
          },
          {
            name: '生命線內側貴人線',
            meaning: '底氣雄厚且遇關卡多有外援扶助，長線耐力出眾。',
          },
        ],
        nearTermAdvice:
          '未來半年面臨擴張或合作邀約時，切忌僅憑人情義氣口頭答應，務必白紙黑字釐清權責與分潤比例；同時留意肩頸與作息節奏，穩中求進最利守財。',
        upsellHook:
          '副事業線與元寶財庫已顯露新財源訊號，但是否適合「與特定合夥人共事」及「今年流年財帛宮有無暗礁」，建議搭配雙人合盤與八字流年詳批精準把關。',
      },
      'zh-CN': {
        id: 'sample-2',
        createdAt: '2026-12-07T14:40:00.000Z',
        handSide: 'left',
        gender: 'male',
        focusArea: 'turning',
        handElementType: '火土厚实掌 · 元宝掌局格',
        handShapeTagline: '掌厚有托、元宝藏库，先稳根基而后起大势',
        palmColorAndTexture:
          '掌肉厚实红润富有弹性，四丘均匀隆起；掌心形成封闭清晰的梯形「元宝纹」，属于典型守财聚库、承载力强的实干掌质。',
        overallSummary:
          '掌肉厚实、金星丘与水星丘皆饱满有力，属兼具执行魄力与稳健财库的「火土厚实掌」。你抗压能力出众，关键时刻敢扛责任，靠实绩而非花言巧语服人。早年容易替人操心背锅，中年后一旦守住合作边界，资产累积相当扎实。',
        scores: { vitality: 93, wisdom: 78, love: 59, wealth: 95 },
        lines: {
          lifeLine: {
            trait: '弧度宽广包覆金星丘、线条深厚且内侧伴生贵人纹',
            reading:
              '精力充沛、恢复力极佳，家庭观念与守护意识强。内侧伴生火星贵人线，代表承担大型项目或遇波动时，常有家人或资深长辈暗中支援。',
          },
          headLine: {
            trait: '平直延伸至第二火星丘、极少杂纹干扰',
            reading:
              '务实果断、执行效率高，遇到难题习惯直接拆解落地，非常适合团队管理、运营操盘、实体创业或技术架构领域。',
          },
          heartLine: {
            trait: '线条平稳偏直、末端止于土星丘下方',
            reading:
              '情感表达偏含蓄内敛，不善甜言蜜语，却习惯用实际承担与物质保障证明在乎；适度练习口头表达能让亲密关系更升温。',
          },
          fateLine: {
            trait: '自手腕处稳健直上、34 岁区段旁生一条平行副事业线',
            reading:
              '主业根基稳固，34–38 岁之间浮现第二条平行收入支线，显示除了本职外，具备跨界合伙或第二曲线资产布局良机。',
          },
        },
        auxiliaryLines: [
          {
            key: 'venusRing',
            name: '金星环（金星带）',
            presence: 'absent',
            trait: '指下区域洁净平稳、无明显金星弧纹',
            reading:
              '平静未显反而是务实稳重的吉兆——代表情志单纯专注、不易受琐碎情绪与感性波动牵绊，决策冷静果决。',
          },
          {
            key: 'sunLine',
            name: '太阳线（成功线）',
            presence: 'faint',
            trait: '感情线上方无名指处见稳健短纵纹初成',
            reading:
              '名望不靠张扬造势，而属「行内口碑发酵型」，35 岁后随着项目落地成果累积，在圈内的话语权明显抬升。',
          },
          {
            key: 'mercuryLine',
            name: '水星线（财运线）',
            presence: 'clear',
            trait: '清晰斜上伸入水星丘、与智慧线事业线围成元宝梯形',
            reading:
              '商业嗅觉与现金流控管力极强，既会赚也能守，极适合掌握预算、投资配置或实业经营。',
          },
          {
            key: 'marriageLine',
            name: '婚姻线（深缘纹）',
            presence: 'clear',
            trait: '小指侧缘见稳健深纹一条，末端平直微扬',
            reading:
              '重视家庭稳定与长期承诺，婚后往往成为事业更上一层楼的稳压器。',
          },
          {
            key: 'braceletLine',
            name: '手腕线（手颈纹）',
            presence: 'clear',
            trait: '手腕见三道深清晰弧纹、线条紧实',
            reading:
              '相学称「三约纹」，主体能续航雄厚、基业稳固，属于后福与长线累积越走越宽之象。',
          },
        ],
        mounts: [
          { key: 'jupiter', name: '木星丘', level: 85, note: '领袖担当感强，具统筹调度与带团队气场。' },
          { key: 'saturn', name: '土星丘', level: 74, note: '纪律感与耐力扎实，扛得住长周期压力。' },
          { key: 'apollo', name: '太阳丘', level: 61, note: '较偏平低调，不爱张扬，靠实绩而非包装服人。' },
          { key: 'mercury', name: '水星丘', level: 93, note: '商业谈判与财务风控嗅觉极为出色。' },
          { key: 'venus', name: '金星丘', level: 95, note: '厚实红润，生命元气与人脉福泽丰沛。' },
          { key: 'luna', name: '太阴月丘', level: 52, note: '较扁平务实，不空想盲动，唯感性表达与柔软度较弱。' },
        ],
        rareMarks: [
          {
            name: '元宝聚财纹（封闭梯形财库）',
            location: '智慧线、事业线与水星线交会明堂处',
            rarity: 'rare',
            meaning:
              '上窄下宽、四角闭合严密，属上等聚财库象，代表中年后资产留存率高，利于置产与长期财富配置。',
          },
          {
            name: '火星内侧贵人护持纹',
            location: '生命线内侧平行伴生线',
            rarity: 'uncommon',
            meaning:
              '象征关键节点常获伯乐或家人托举，抗风险与逢凶化吉能力强。',
          },
        ],
        ageMilestones: [
          { ageRange: '28–33 岁', focus: '深耕本业 · 扛责立信', note: '亲力亲为打下扎实基本盘，虽操心较多但赢得核心信任。' },
          { ageRange: '34–38 岁', focus: '副线萌发 · 跨界聚库', note: '副事业线与水星财运线同步发力，适合拓展第二收益管道与合伙。' },
          { ageRange: '40–46 岁', focus: '元宝成势 · 资产沉淀', note: '从单纯劳力输出转向资源整合与资产配置，格局稳健长青。' },
        ],
        specialMarks: [
          { name: '明堂元宝聚财纹', meaning: '封闭财库成形，现金流留存与资产配置能力强。' },
          { name: '生命线内侧贵人线', meaning: '底气雄厚且遇关卡多有外援扶助，长线耐力出众。' },
        ],
        nearTermAdvice:
          '未来半年面临扩张或合作邀约时，切忌仅凭人情义气口头答应，务必白纸黑字厘清权责与分润比例；同时留意肩颈与作息节奏，稳中求进最利守财。',
        upsellHook:
          '副事业线与元宝财库已显露新财源信号，但是否适合「与特定合伙人共事」及「今年流年财帛宫有无暗礁」，建议搭配双人合盘与八字流年详批精准把关。',
      },
      'ja-JP': {
        id: 'sample-2',
        createdAt: '2026-12-07T14:40:00.000Z',
        handSide: 'left',
        gender: 'male',
        focusArea: 'turning',
        handElementType: '火土厚実掌・元宝財庫格',
        handShapeTagline: '厚みある掌に元宝財庫を宿し、基盤を固めて飛躍する相',
        palmColorAndTexture:
          '手のひらに弾力と赤みがあり、中央の明堂に閉じた台形の「元宝紋（財庫）」がくっきり現れる堅実な実業相。',
        overallSummary:
          '金星丘と水星丘がひときわ充実した「火土厚実掌」。プレッシャーに強く、言葉より実績で信頼を勝ち取るリーダー気質です。役割の線引きを明確にするほど中年期以降の財運が安定します。',
        scores: { vitality: 93, wisdom: 78, love: 59, wealth: 95 },
        lines: {
          lifeLine: {
            trait: '金星丘を大きく包む太い弧と内側の二重生命線',
            reading:
              '基礎体力と回復力が高く、内側の二重線（貴人線）が長期プロジェクトや節目の危機を支える強い守護を示します。',
          },
          headLine: {
            trait: '第二火星丘へまっすぐ伸びる実務型',
            reading:
              '判断が現実的で実行力抜群。マネジメント、事業運営、技術設計など仕組みを動かす分野で頼りにされます。',
          },
          heartLine: {
            trait: '落ち着いた直線基調で誠実な長さ',
            reading:
              '愛情表現は控えめながら一途。行動で誠意を示すタイプのため、言葉で感謝を添えると関係がさらに円満になります。',
          },
          fateLine: {
            trait: '手首から力強く立ち上がり、34歳付近で副線が並走',
            reading:
              '本業の軸が安定しつつ、34〜38歳頃に二つ目の収入柱や新規事業の芽が育つ兆しが見えます。',
          },
        },
        auxiliaryLines: [
          {
            key: 'venusRing',
            name: '金星帯（ヴィーナスリング）',
            presence: 'absent',
            trait: '指下はすっきり静かで不要な揺らぎなし',
            reading:
              '感情に振り回されにくく、実務と約束を淡々と遂行できる揺るぎない精神力の表れです。',
          },
          {
            key: 'sunLine',
            name: '太陽線（成功線）',
            presence: 'faint',
            trait: '薬指下に短いながら芯のある縦線が萌芽',
            reading: '派手さよりも業界内の確かな信用で35歳以降に存在感が増します。',
          },
          {
            key: 'mercuryLine',
            name: '財運線（水星線）',
            presence: 'clear',
            trait: '水星丘へ鮮明に伸び、知能線・運命線と元宝形を形成',
            reading: 'キャッシュフロー感覚とリスク管理力に長け、蓄財運が際立ちます。',
          },
          {
            key: 'marriageLine',
            name: '結婚線（良縁紋）',
            presence: 'clear',
            trait: '小指側面に深く整った一本線',
            reading: '家庭を土台に仕事運も安定していく誠実なパートナーシップ相です。',
          },
          {
            key: 'braceletLine',
            name: '手首線（ブレスレット線）',
            presence: 'clear',
            trait: '手首に三本の整った弧線（三約紋）',
            reading: '長期的な健康運と着実な財基盤を支える吉相です。',
          },
        ],
        mounts: [
          { key: 'jupiter', name: '木星丘', level: 85, note: '統率力と責任感があり周囲を牽引。' },
          { key: 'saturn', name: '土星丘', level: 74, note: '粘り強い継続力と規律感。' },
          { key: 'apollo', name: '太陽丘', level: 61, note: '控えめで実直。華やかさより実務評価型。' },
          { key: 'mercury', name: '水星丘', level: 93, note: '商才・交渉・財務センスが突出。' },
          { key: 'venus', name: '金星丘', level: 95, note: '充実したバイタリティと温かい人望。' },
          { key: 'luna', name: '月丘', level: 52, note: '極めて現実派。情緒的な寄り添いを少し意識すると吉。' },
        ],
        rareMarks: [
          {
            name: '元宝財庫紋（閉じた台形）',
            location: '掌中央の明堂（三線交差部）',
            rarity: 'rare',
            meaning: '稼いだ財を手元に残す希少な財庫相。資産形成や不動産縁と好相性。',
          },
          {
            name: '二重生命線（貴人守護線）',
            location: '生命線の内側',
            rarity: 'uncommon',
            meaning: 'タフな持久力と困った時の周囲の引き立てを示します。',
          },
        ],
        ageMilestones: [
          { ageRange: '28〜33歳', focus: '基盤構築・信頼獲得', note: '現場で実力を磨き揺るぎない信用を積む時期。' },
          { ageRange: '34〜38歳', focus: '副線台頭・事業拡張', note: '第二の収益柱や提携チャンスが動き出す好機。' },
          { ageRange: '40〜46歳', focus: '財庫成熟・資産定着', note: '仕組み化と資産運用で安定成長へ。' },
        ],
        specialMarks: [
          { name: '明堂の元宝財庫紋', meaning: '資金管理と蓄財の器が非常に整っています。' },
          { name: '二重生命線（貴人線）', meaning: '粘り強さと要所での支援運に恵まれます。' },
        ],
        nearTermAdvice:
          '今後半年は新しい提携話が増えやすい時期。義理だけで引き受けず、役割と条件を明文化することで堅実に財を守れます。',
        upsellHook:
          '副業・協業の好機と元宝財庫が見えますが、パートナーとの相性や今年の財帛宮の注意点は、四柱推命・紫微斗数の個別鑑定で詳細に確認できます。',
      },
    },
  },
  {
    id: 'sample-metal-water-female',
    tabLabel: {
      'zh-TW': '示例三 · 蘇小姐（金水掌 · 神秘十字）',
      'zh-CN': '示例三 · 苏小姐（金水掌 · 神秘十字）',
      'ja-JP': '見本3・蘇様（金水掌・神秘十字）',
    },
    ownerLabel: {
      'zh-TW': '示例檔案 · 蘇小姐（31歲 · 女命 · 右手後天掌）',
      'zh-CN': '示例档案 · 苏小姐（31岁 · 女命 · 右手后天掌）',
      'ja-JP': 'サンプル・蘇様（31歳・女性・右手）',
    },
    report: {
      'zh-TW': {
        id: 'sample-3',
        createdAt: '2026-12-08T19:20:00.000Z',
        handSide: 'right',
        gender: 'female',
        focusArea: 'love',
        handElementType: '金水交融掌 · 慧悟遠行格',
        handShapeTagline: '掌方帶潤、明堂藏十字，靜觀人心而越走越寬之象',
        palmColorAndTexture:
          '掌型方圓勻淨、掌色白皙透澤，土星與太陰月丘俱潤；感情線與智慧線之間正見清晰端正的「神秘十字紋」，主靈性悟性高、遇事冷靜通透。',
        overallSummary:
          '結合了金形掌的果斷條理與水形掌的溫潤彈性，屬於少見的「金水交融掌」。你外表看似從容好相處，實則內心有極清晰的是非尺與直覺雷達，對人性真假一眼看穿。情感上既渴望靈魂同頻，又不願委屈自己失去獨立空間，31 歲後迎來跨城或跨領域的新局。',
        scores: { vitality: 61, wisdom: 95, love: 71, wealth: 86 },
        lines: {
          lifeLine: {
            trait: '弧度流暢勻稱、尾端分出一條清晰斜向月丘的旅行支線',
            reading:
              '氣血節奏平穩、適應環境能力出眾；尾端朝太陰月丘延伸出明顯「遠行紋」，代表異地發展、海外連線或跨城市資源特別容易帶來好運與貴人。',
          },
          headLine: {
            trait: '深長平穩微帶弧度、尾端開出細緻「創作／企劃雙叉」',
            reading:
              '既能用理性拆解商業結構，又能精準洞察人心心理，非常適合心理諮詢、文化出版、跨境電商、命理玄學研究或高客單顧問服務。',
          },
          heartLine: {
            trait: '秀麗上揚伸入木星與土星丘之間、中段見短暫小支紋',
            reading:
              '對親密關係有高純度要求，早年容易遇見讓自己迅速成長的情感課題；30 歲後感情線轉為清朗筆直，代表篩選眼光成熟、更易吸引穩定長情之人。',
          },
          fateLine: {
            trait: '中段略微轉換軌道後重新深直上升，貫穿明堂十字區域',
            reading:
              '典型的「中途轉型後大放異彩」玉柱紋。30–32 歲之間會有一次主動轉換跑道或工作模式升級，轉型後反而比舊路順遂許多。',
          },
        },
        auxiliaryLines: [
          {
            key: 'venusRing',
            name: '金星環（金星帶）',
            presence: 'faint',
            trait: '無名指與中指下見細雅半弧初顯',
            reading:
              '兼具審美品味與節制感——既能敏銳感受藝術與情感溫度，又不會像過深金星環那樣輕易陷入情緒內耗，拿捏分寸極佳。',
          },
          {
            key: 'sunLine',
            name: '太陽線（成功線）',
            presence: 'clear',
            trait: '自智慧線起筆直上無名指下方，色澤清亮',
            reading:
              '憑「腦力與洞察力」贏得聲望的典型成功線，越往中年越容易靠專業口碑建立影響力，適合做長期信任型事業。',
          },
          {
            key: 'mercuryLine',
            name: '水星線（財運線）',
            presence: 'clear',
            trait: '細直清晰指向水星丘、伴生兩條平行理財小紋',
            reading:
              '對多元變現與副業現金流敏感度高，除了固定收入外，極具知識付費、諮詢或輕資產資產配置的變現潛力。',
          },
          {
            key: 'marriageLine',
            name: '婚姻線（深緣紋）',
            presence: 'clear',
            trait: '小指側見一淺一深兩道紋，主紋平直略微上揚',
            reading:
              '早段偏重經歷與自我覺察，真正落地的主緣線深長微揚，代表伴侶關係傾向互相滋養、共同成長的成熟型姻緣。',
          },
          {
            key: 'braceletLine',
            name: '手腕線（手頸紋）',
            presence: 'clear',
            trait: '雙道平緩圓潤手腕線，中央無明顯斷裂',
            reading:
              '底盤穩健且抗壓韌性良好，只要維持規律睡眠與舒緩肩頸，中年後體力與專注度皆能穩定在線。',
          },
        ],
        mounts: [
          { key: 'jupiter', name: '木星丘', level: 76, note: '自尊獨立、重視個人成長與體面生活。' },
          { key: 'saturn', name: '土星丘', level: 91, note: '沉靜有定力，對深層哲思與規律極具悟性。' },
          { key: 'apollo', name: '太陽丘', level: 83, note: '氣質溫雅耐看，善於以真誠口碑聚集同頻客群。' },
          { key: 'mercury', name: '水星丘', level: 89, note: '談吐條理清晰，分析與變現思維俱佳。' },
          { key: 'venus', name: '金星丘', level: 59, note: '情感克制有邊界，慢熱且容易消耗在獨自思考裡。' },
          { key: 'luna', name: '太陰月丘', level: 94, note: '直覺敏銳且異地遠方緣旺，利跨城與線上發展。' },
        ],
        rareMarks: [
          {
            name: '明堂神秘十字紋（慧悟直覺紋）',
            location: '感情線與智慧線之間明堂中央',
            rarity: 'rare',
            meaning:
              '古典相學稱「慧眼通靈」，主第六感極準、對心理、文化、哲學與命理具天然領悟力，遇危機常有莫名直覺提點。',
          },
          {
            name: '太陰月丘遠行遷移紋',
            location: '生命線下段斜伸向月丘外側',
            rarity: 'uncommon',
            meaning:
              '代表「動中得財、遠方遇貴」，透過旅行、跨城合作、海外客戶或線上觸達遠方人群特別容易打開新運。',
          },
          {
            name: '智慧線雙叉企劃紋',
            location: '智慧線末端開叉指向水星與月丘',
            rarity: 'notable',
            meaning:
              '兼具理性邏輯與靈性創意，不易被單一職能框住，適合斜槓或一人公司模式。',
          },
        ],
        ageMilestones: [
          { ageRange: '27–30 歲', focus: '情感覺醒 · 思維蛻變', note: '透過幾段關鍵人際或職場歷練看清自己真正要的生活邊界。' },
          { ageRange: '31–35 歲', focus: '玉柱換軌 · 遠方來喜', note: '事業線換軌後更清晰，伴隨旅行紋與太陽線同步啟動，迎來跨城／跨界轉型與成熟正緣窗口。' },
          { ageRange: '37–43 歲', focus: '慧心聚祿 · 從容自洽', note: '靠專業方法論與口碑累積進入穩定收成期，內外生活高度自洽。' },
        ],
        specialMarks: [
          { name: '明堂神秘十字紋', meaning: '直覺洞察與領悟力超群，極具遇事逢凶化吉的敏銳度。' },
          { name: '月丘遠行遷移紋', meaning: '跨城、線上或海外互動易遇貴人與新機會。' },
        ],
        nearTermAdvice:
          '近半年正處於事業線換軌與情感線轉清朗的交界期，建議多走出去接觸不同城市或跨圈層交流，別把自己困在熟悉卻消耗的小圈子；感情上相信神秘十字帶給你的第一直覺，舒服自然才是最長久的答案。',
        upsellHook:
          '手相已明確顯現明堂神秘十字、31 歲事業換軌與遠行紋，但「跨城轉型的最佳方位、這兩年紅鸞／天喜正緣落點在哪個流月」，建議結合精準真太陽時八字與紫微遷移／夫妻宮四化合參定時。',
      },
      'zh-CN': {
        id: 'sample-3',
        createdAt: '2026-12-08T19:20:00.000Z',
        handSide: 'right',
        gender: 'female',
        focusArea: 'love',
        handElementType: '金水交融掌 · 慧悟远行格',
        handShapeTagline: '掌方带润、明堂藏十字，静观人心而越走越宽之象',
        palmColorAndTexture:
          '掌型方圆匀净、掌色白皙透泽，土星与太阴月丘俱润；感情线与智慧线之间正见清晰端正的「神秘十字纹」，主灵性悟性高、遇事冷静通透。',
        overallSummary:
          '结合了金形掌的果断条理与水形掌的温润弹性，属于少见的「金水交融掌」。你外表看似从容好相处，实则内心有极清晰的是非尺与直觉雷达，对人性真假一眼看穿。情感上既渴望灵魂同频，又不愿委屈自己失去独立空间，31 岁后迎来跨城或跨领域的新局。',
        scores: { vitality: 61, wisdom: 95, love: 71, wealth: 86 },
        lines: {
          lifeLine: {
            trait: '弧度流畅匀称、尾端分出一条清晰斜向月丘的旅行支线',
            reading:
              '气血节奏平稳、适应环境能力出众；尾端朝太阴月丘延伸出明显「远行纹」，代表异地发展、海外连线或跨城市资源特别容易带来好运与贵人。',
          },
          headLine: {
            trait: '深长平稳微带弧度、尾端开出细致「创作/企划双叉」',
            reading:
              '既能用理性拆解商业结构，又能精准洞察人心心理，非常适合心理咨询、文化出版、跨境电商、玄学研究或高客单顾问服务。',
          },
          heartLine: {
            trait: '秀丽上扬伸入木星与土星丘之间、中段见短暂小支纹',
            reading:
              '对亲密关系有高纯度要求，早年容易遇见让自己迅速成长的情感课题；30 岁后感情线转为清朗笔直，代表筛选眼光成熟、更易吸引稳定长情之人。',
          },
          fateLine: {
            trait: '中段略微转换轨道后重新深直上升，贯穿明堂十字区域',
            reading:
              '典型的「中途转型后大放异彩」玉柱纹。30–32 岁之间会有一次主动转换跑道或工作模式升级，转型后反而比旧路顺遂许多。',
          },
        },
        auxiliaryLines: [
          {
            key: 'venusRing',
            name: '金星环（金星带）',
            presence: 'faint',
            trait: '无名指与中指下见细雅半弧初显',
            reading:
              '兼具审美品味与节制感——既能敏锐感受艺术与情感温度，又不会像过深金星环那样轻易陷入情绪内耗，拿捏分寸极佳。',
          },
          {
            key: 'sunLine',
            name: '太阳线（成功线）',
            presence: 'clear',
            trait: '自智慧线起笔直上无名指下方，色泽清亮',
            reading:
              '凭「脑力与洞察力」赢得声望的典型成功线，越往中年越容易靠专业口碑建立影响力，适合做长期信任型事业。',
          },
          {
            key: 'mercuryLine',
            name: '水星线（财运线）',
            presence: 'clear',
            trait: '细直清晰指向水星丘、伴生两条平行理财小纹',
            reading:
              '对多元变现与副业现金流敏感度高，除了固定收入外，极具知识付费、咨询或轻资产配置的变现潜力。',
          },
          {
            key: 'marriageLine',
            name: '婚姻线（深缘纹）',
            presence: 'clear',
            trait: '小指侧见一浅一深两道纹，主纹平直略微上扬',
            reading:
              '早段偏重经历与自我觉察，真正落地的主缘线深长微扬，代表伴侣关系倾向互相滋养、共同成长的成熟型姻缘。',
          },
          {
            key: 'braceletLine',
            name: '手腕线（手颈纹）',
            presence: 'clear',
            trait: '双道平缓圆润手腕线，中央无明显断裂',
            reading:
              '底盘稳健且抗压韧性良好，只要维持规律睡眠与舒缓肩颈，中年后体力与专注度皆能稳定在线。',
          },
        ],
        mounts: [
          { key: 'jupiter', name: '木星丘', level: 76, note: '自尊独立、重视个人成长与体面生活。' },
          { key: 'saturn', name: '土星丘', level: 91, note: '沉静有定力，对深层哲思与规律极具悟性。' },
          { key: 'apollo', name: '太阳丘', level: 83, note: '气质温雅耐看，善于以真诚口碑聚集同频客群。' },
          { key: 'mercury', name: '水星丘', level: 89, note: '谈吐条理清晰，分析与变现思维俱佳。' },
          { key: 'venus', name: '金星丘', level: 59, note: '情感克制有边界，慢热且容易消耗在独自思考里。' },
          { key: 'luna', name: '太阴月丘', level: 94, note: '直觉敏锐且异地远方缘旺，利跨城与线上发展。' },
        ],
        rareMarks: [
          {
            name: '明堂神秘十字纹（慧悟直觉纹）',
            location: '感情线与智慧线之间明堂中央',
            rarity: 'rare',
            meaning:
              '古典相学称「慧眼通灵」，主第六感极准、对心理、文化、哲学与命理具天然领悟力，遇危机常有莫名直觉提点。',
          },
          {
            name: '太阴月丘远行迁移纹',
            location: '生命线下段斜伸向月丘外侧',
            rarity: 'uncommon',
            meaning:
              '代表「动中得财、远方遇贵」，通过旅行、跨城合作、海外客户或线上触达远方人群特别容易打开新运。',
          },
          {
            name: '智慧线双叉企划纹',
            location: '智慧线末端开叉指向水星与月丘',
            rarity: 'notable',
            meaning:
              '兼具理性逻辑与灵性创意，不易被单一职能框住，适合斜杠或一人公司模式。',
          },
        ],
        ageMilestones: [
          { ageRange: '27–30 岁', focus: '情感觉醒 · 思维蜕变', note: '通过几段关键人际或职场历练看清自己真正要的生活边界。' },
          { ageRange: '31–35 岁', focus: '玉柱换轨 · 远方来喜', note: '事业线换轨后更清晰，伴随旅行纹与太阳线同步启动，迎来跨城/跨界转型与成熟正缘窗口。' },
          { ageRange: '37–43 岁', focus: '慧心聚禄 · 从容自洽', note: '靠专业方法论与口碑累积进入稳定收成期，内外生活高度自洽。' },
        ],
        specialMarks: [
          { name: '明堂神秘十字纹', meaning: '直觉洞察与领悟力超群，极具遇事逢凶化吉的敏锐度。' },
          { name: '月丘远行迁移纹', meaning: '跨城、线上或海外互动易遇贵人与新机会。' },
        ],
        nearTermAdvice:
          '近半年正处于事业线换轨与感情线转清朗的交界期，建议多走出去接触不同城市或跨圈层交流，别把自己困在熟悉却消耗的小圈子；感情上相信神秘十字带给你的第一直觉，舒服自然才是最长久的答案。',
        upsellHook:
          '手相已明确显现明堂神秘十字、31 岁事业换轨与远行纹，但「跨城转型的最佳方位、这两年红鸾/天喜正缘落点在哪个流月」，建议结合精准真太阳时八字与紫微迁移/夫妻宫四化合参定时。',
      },
      'ja-JP': {
        id: 'sample-3',
        createdAt: '2026-12-08T19:20:00.000Z',
        handSide: 'right',
        gender: 'female',
        focusArea: 'love',
        handElementType: '金水交融掌・慧悟遠行格',
        handShapeTagline: '掌中央に神秘十字を宿し、直感と遠方のご縁で道が開く相',
        palmColorAndTexture:
          '端正な掌型に透明感のある肌艶。感情線と知能線のちょうど中央に均整の取れた「神秘十字線」が刻まれる稀有な洞察相です。',
        overallSummary:
          '金型の論理性としなやかな水型の感性を兼ね備えた「金水交融掌」。穏やかな物腰の内側に鋭い観察眼を秘め、人や物事の本質を見抜く力に優れます。31歳前後から拠点や働き方を広げ、遠方やオンラインのご縁で運気が大きく開けます。',
        scores: { vitality: 61, wisdom: 95, love: 71, wealth: 86 },
        lines: {
          lifeLine: {
            trait: '滑らかな弧の下部から月丘へ伸びる明瞭な旅行線',
            reading:
              '環境適応力が高く、移動や越境が運気を動かす相。出張・移住・遠隔発信など広い世界と繋がるほど良縁に恵まれます。',
          },
          headLine: {
            trait: '知能線末端が水星丘と月丘へ向けて優雅に二股分岐',
            reading:
              'ビジネス設計力と心理的洞察を両立。カウンセリング、編集、越境事業、専門コンサルなどで唯一無二の価値を発揮します。',
          },
          heartLine: {
            trait: '木星丘と土星丘の間へ美しく上向く誠実な曲線',
            reading:
              '精神的な深みと自立を大切にする愛情観。30歳以降は線が一層澄み、穏やかに支え合える成熟したご縁を引き寄せます。',
          },
          fateLine: {
            trait: '中盤でわずかに軌道を変え、神秘十字を貫いて鮮明上昇',
            reading:
              '30〜32歳頃のキャリア転換・独立が吉と出る相。新軌道へ移るほど手応えと納得感が増します。',
          },
        },
        auxiliaryLines: [
          {
            key: 'venusRing',
            name: '金星帯（ヴィーナスリング）',
            presence: 'faint',
            trait: '中指・薬指の下に上品な淡い弧線が萌芽',
            reading: '繊細な美意識を保ちつつ感情に溺れにくい、絶妙なバランスの魅力を示します。',
          },
          {
            key: 'sunLine',
            name: '太陽線（成功線）',
            presence: 'clear',
            trait: '知能線から薬指下へまっすぐ伸びる知性型成功線',
            reading: '専門知識と誠実な洞察が中盤以降の確かな名声と信頼へ結びつきます。',
          },
          {
            key: 'mercuryLine',
            name: '財運線（水星線）',
            presence: 'clear',
            trait: '小指下へ整った縦線と並行する細い理財線',
            reading: '複数の収入源を賢く組み立てる才覚があり、無形資産や相談業と好相性です。',
          },
          {
            key: 'marriageLine',
            name: '結婚線（良縁紋）',
            presence: 'clear',
            trait: '小指側面にやや上向きの明瞭な本命線',
            reading: '互いの個性を尊重し合える温かで長続きするパートナーシップを築く相です。',
          },
          {
            key: 'braceletLine',
            name: '手首線（ブレスレット線）',
            presence: 'clear',
            trait: '途切れのない穏やかな二本の弧線',
            reading: '心身の回復リズムが安定しており、長くマイペースに活躍できます。',
          },
        ],
        mounts: [
          { key: 'jupiter', name: '木星丘', level: 76, note: '自立心と品位があり、納得いく生き方を選ぶ力。' },
          { key: 'saturn', name: '土星丘', level: 91, note: '深い思索力と揺るがない精神的支柱。' },
          { key: 'apollo', name: '太陽丘', level: 83, note: '落ち着いた華やぎで共感者を惹きつける。' },
          { key: 'mercury', name: '水星丘', level: 89, note: '言語化・分析・収益設計のバランスが秀逸。' },
          { key: 'venus', name: '金星丘', level: 59, note: '慎重で境界線が明確。心身を温める習慣が吉。' },
          { key: 'luna', name: '月丘', level: 94, note: '直感と遠方運が豊かで、旅や発信が開運の鍵。' },
        ],
        rareMarks: [
          {
            name: '神秘十字線（強運と直感の紋）',
            location: '掌中央（感情線と知能線の間）',
            rarity: 'rare',
            meaning: '優れた直感力・先見の明・見えない守護を象徴する希少紋。迷った時ほど第一印象が的中します。',
          },
          {
            name: '月丘の旅行線（越境開運紋）',
            location: '生命線下部から月丘への分岐',
            rarity: 'uncommon',
            meaning: '移動・旅・海外や遠方との繋がりがチャンスと良縁を運ぶ兆し。',
          },
        ],
        ageMilestones: [
          { ageRange: '27〜30歳', focus: '価値観精査・内省期', note: '人間関係と仕事の経験から本当に望む輪郭が明確に。' },
          { ageRange: '31〜35歳', focus: '軌道転換・遠方開運', note: '運命線の切り替わりと旅行線が連動し、新天地と良縁が動き出す好機。' },
          { ageRange: '37〜43歳', focus: '洞察円熟・自在期', note: '専門性と信頼が定着し、心身ともにゆとりあるステージへ。' },
        ],
        specialMarks: [
          { name: '神秘十字線', meaning: '高い直感力とピンチを乗り切る強運の証。' },
          { name: '月丘の旅行線', meaning: '行動範囲を広げるほど新しい縁が巡ります。' },
        ],
        nearTermAdvice:
          '今後半年は運命線の切り替わり期。慣れた環境にとどまらず、新しい街や異分野の集まりに足を運ぶほど神秘十字の直感が冴え渡ります。',
        upsellHook:
          '神秘十字線と31歳以降の転換点・旅行線が鮮明ですが、「最適な移転方位や良縁が実る具体的な月」は四柱推命・紫微斗数の遷移宮・夫妻宮と合わせて精密に読み解けます。',
      },
    },
  },
];

function isSafeHttpUrl(url: string | undefined): url is string {
  return Boolean(url && /^https?:\/\//i.test(url.trim()));
}

interface PalmErrorNotice {
  title: string;
  detail: string;
  canReselect?: boolean;
  stamp: number;
}

const SUPPORTED_IMAGE_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const MAX_ORIGINAL_FILE_BYTES = 20 * 1024 * 1024; // 20 MB before client resize
const MIN_IMAGE_DIM = 320;

/**
 * Validates format, size, and minimum resolution, then downscales client-side
 * to <= 1080px JPEG so mobile photos upload fast while preserving fine creases.
 */
function compressPalmImageFile(
  file: File,
  lang: Lang
): Promise<{ base64: string; mimeType: string; previewUrl: string }> {
  const errCopy = (titleTw: string, titleCn: string, titleJa: string, detailTw: string, detailCn: string, detailJa: string) => ({
    title: lang === 'ja-JP' ? titleJa : lang === 'zh-CN' ? titleCn : titleTw,
    detail: lang === 'ja-JP' ? detailJa : lang === 'zh-CN' ? detailCn : detailTw,
  });

  return new Promise((resolve, reject) => {
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    const isSupportedType =
      (file.type && SUPPORTED_IMAGE_TYPES.has(file.type.toLowerCase())) ||
      (!file.type && ['jpg', 'jpeg', 'png', 'webp'].includes(ext));

    if (!isSupportedType) {
      reject(
        errCopy(
          '圖片格式不支援',
          '图片格式不支持',
          '画像形式が非対応です',
          '僅支援 JPG、PNG 或 WebP 照片。若使用 iPhone HEIC 原圖，請先截圖或轉存為 JPG 後再上傳。',
          '仅支持 JPG、PNG 或 WebP 照片。若使用 iPhone HEIC 原图，请先截图或转存为 JPG 后再上传。',
          'JPG・PNG・WebP形式のみ対応しています。HEIC形式の場合はスクリーンショットまたはJPG変換後にアップロードしてください。'
        )
      );
      return;
    }

    if (file.size > MAX_ORIGINAL_FILE_BYTES) {
      reject(
        errCopy(
          '照片檔案過大',
          '照片文件过大',
          'ファイルサイズが大きすぎます',
          '單張照片請小於 20MB，建議重新用手機相機拍攝或截圖後再上傳。',
          '单张照片请小于 20MB，建议重新用手机相机拍摄或截图后再上传。',
          '1枚あたり20MB以下の画像を選択してください。'
        )
      );
      return;
    }

    const reader = new FileReader();
    reader.onerror = () =>
      reject(
        errCopy(
          '照片讀取失敗',
          '照片读取失败',
          '画像の読み込みに失敗しました',
          '瀏覽器無法讀取此圖片檔案，請確認相簿權限或重新選擇一張照片。',
          '浏览器无法读取此图片文件，请确认相册权限或重新选择一张照片。',
          'ブラウザで画像を読み込めませんでした。別の写真を選び直してください。'
        )
      );
    reader.onload = () => {
      const img = new Image();
      img.onerror = () =>
        reject(
          errCopy(
            '圖片已損毀或格式不相容',
            '图片已损坏或格式不兼容',
            '画像をデコードできません',
            '無法解析此照片，請重新拍攝清晰的 JPG / PNG 展開手掌照片後上傳。',
            '无法解析此照片，请重新拍摄清晰的 JPG / PNG 展开手掌照片后上传。',
            'この写真は開けませんでした。鮮明なJPG/PNG形式の手のひら写真を選び直してください。'
          )
        );
      img.onload = () => {
        if (img.width < MIN_IMAGE_DIM || img.height < MIN_IMAGE_DIM) {
          reject(
            errCopy(
              '照片解析度過低',
              '照片分辨率过低',
              '解像度が低すぎます',
              `目前圖片僅 ${img.width}×${img.height}px，過於模糊無法辨識金星環與細紋，請上傳原圖（建議寬高大於 600px）。`,
              `当前图片仅 ${img.width}×${img.height}px，过于模糊无法识别金星环与细纹，请上传原图（建议宽高大于 600px）。`,
              `現在の画像は ${img.width}×${img.height}px と小さいため細紋を読み取れません。より鮮明な原寸写真をアップロードしてください。`
            )
          );
          return;
        }
        const maxDim = 1080;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(
            errCopy(
              '瀏覽器圖片處理失敗',
              '浏览器图片处理失败',
              '画像の変換に失敗しました',
              '目前瀏覽器畫布不可用，請重新整理頁面或更換瀏覽器再試。',
              '当前浏览器画布不可用，请刷新页面或更换浏览器重试。',
              'ブラウザの画像処理機能が利用できません。ページを再読み込みしてお試しください。'
            )
          );
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.84);
        const base64 = dataUrl.replace(/^data:image\/jpeg;base64,/, '');
        if (base64.length < 200) {
          reject(
            errCopy(
              '圖片壓縮異常',
              '图片压缩异常',
              '画像の処理に失敗しました',
              '生成的圖片資料為空，請重新選擇或拍攝照片後上傳。',
              '生成的图片数据为空，请重新选择或拍摄照片后上传。',
              '画像データを生成できませんでした。写真を選び直してください。'
            )
          );
          return;
        }
        resolve({ base64, mimeType: 'image/jpeg', previewUrl: dataUrl });
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

function SongPalmDiagramSvg({
  handSide,
  auxiliaryLines,
}: {
  handSide: PalmHandSide;
  auxiliaryLines?: PalmAuxiliaryLine[];
}) {
  const auxPresence = (key: PalmAuxiliaryLine['key']) =>
    auxiliaryLines?.find((a) => a.key === key)?.presence ?? 'faint';

  const venusState = auxPresence('venusRing');
  const sunState = auxPresence('sunLine');
  const mercuryState = auxPresence('mercuryLine');
  const marriageState = auxPresence('marriageLine');
  const braceletState = auxPresence('braceletLine');

  // Base SVG path has thumb on the LEFT (anatomically a RIGHT palm facing viewer).
  // Mirror horizontally only when rendering the LEFT palm (thumb on the RIGHT).
  const isLeft = handSide === 'left';
  const mountLabels = isLeft
    ? [
        { x: 112, y: 100, ch: '木' },
        { x: 96, y: 97, ch: '土' },
        { x: 78, y: 100, ch: '日' },
        { x: 64, y: 108, ch: '水' },
        { x: 112, y: 158, ch: '金' },
        { x: 67, y: 156, ch: '月' },
      ]
    : [
        { x: 68, y: 100, ch: '木' },
        { x: 84, y: 97, ch: '土' },
        { x: 102, y: 100, ch: '日' },
        { x: 116, y: 108, ch: '水' },
        { x: 68, y: 158, ch: '金' },
        { x: 113, y: 156, ch: '月' },
      ];

  return (
    <svg
      viewBox="0 0 180 220"
      fill="none"
      className="w-40 sm:w-44 h-auto shrink-0"
      aria-hidden="true"
    >
      {/* Subtle circular astronomical framing */}
      <circle cx="90" cy="116" r="80" stroke="#DDD4C5" strokeWidth="1" strokeDasharray="3 5" />
      <circle cx="90" cy="116" r="68" stroke="#EAE2D5" strokeWidth="0.75" />

      {/* Mirrored hand geometry group so right/left palm stay anatomically true while Kanji labels stay upright */}
      <g transform={isLeft ? 'translate(180 0) scale(-1 1)' : undefined}>
        {/* Minimalist Song ink-line open palm silhouette */}
        <path
          d="M56 190 C52 170 46 155 44 134 C41 114 31 102 25 90 C21 82 28 76 35 83 C42 90 48 100 54 108 L54 54 C54 44 65 44 66 54 L68 96 L73 38 C74 28 86 28 86 38 L87 93 L95 34 C96 24 108 24 108 35 L106 94 L117 48 C119 39 130 42 128 52 L119 106 C125 128 123 158 114 190 Z"
          fill="#F5F0E6"
          stroke="#8B7E6D"
          strokeWidth="1.35"
          strokeLinejoin="round"
        />

        {/* Girdle of Venus (金星環 - Plum Cinnabar arc under middle & ring fingers) */}
        <path
          d="M71 97 C80 107 96 107 109 98"
          stroke="#8C4A5E"
          strokeWidth={venusState === 'clear' ? '1.9' : '1.3'}
          strokeOpacity={venusState === 'clear' ? 0.94 : venusState === 'faint' ? 0.62 : 0.22}
          strokeDasharray={venusState === 'clear' ? undefined : '2.5 2.5'}
          strokeLinecap="round"
        />

        {/* Heart Line (感情線 - Cinnabar) */}
        <path
          d="M120 114 C104 116 86 113 68 103"
          stroke="#B25749"
          strokeWidth="2.0"
          strokeLinecap="round"
        />

        {/* Marriage Lines (婚姻線 - delicate edge strokes above heart line) */}
        <path
          d="M121 107 L113 108 M120 111 L114 111.5"
          stroke="#B25749"
          strokeWidth="1.3"
          strokeOpacity={marriageState === 'absent' ? 0.24 : marriageState === 'faint' ? 0.58 : 0.85}
          strokeLinecap="round"
        />

        {/* Head Line (智慧線 - Indigo) */}
        <path
          d="M55 123 C74 124 94 129 112 141"
          stroke="#2A6496"
          strokeWidth="2.0"
          strokeLinecap="round"
        />

        {/* Life Line (生命線 - Mineral Jade) */}
        <path
          d="M56 124 C74 137 78 159 69 184"
          stroke="#2E7D5B"
          strokeWidth="2.1"
          strokeLinecap="round"
        />

        {/* Fate Line (事業線 / 玉柱紋 - Ochre) */}
        <path
          d="M89 182 C89 160 90 138 92 108"
          stroke="#9E6A32"
          strokeWidth="1.7"
          strokeDasharray="3 2"
          strokeLinecap="round"
        />

        {/* Sun Line (太陽線 / 成功線 - Antique Gold under ring finger) */}
        <path
          d="M101 142 C101 128 102 114 102 102"
          stroke="#B88433"
          strokeWidth={sunState === 'clear' ? '1.75' : '1.25'}
          strokeOpacity={sunState === 'clear' ? 0.94 : sunState === 'faint' ? 0.62 : 0.22}
          strokeLinecap="round"
        />

        {/* Mercury / Wealth Line (水星線 / 財運線 - Mineral Teal toward pinky) */}
        <path
          d="M93 162 C100 148 108 132 114 114"
          stroke="#3B6E6C"
          strokeWidth={mercuryState === 'clear' ? '1.65' : '1.2'}
          strokeOpacity={mercuryState === 'clear' ? 0.92 : mercuryState === 'faint' ? 0.62 : 0.22}
          strokeDasharray={mercuryState === 'clear' ? undefined : '2 2.5'}
          strokeLinecap="round"
        />

        {/* Bracelet Lines (手腕線 / 手頸紋) */}
        <path
          d="M60 194 C78 197 96 197 112 194 M62 200 C78 203 96 203 110 200"
          stroke="#8B7E6D"
          strokeWidth="1.25"
          strokeOpacity={braceletState === 'absent' ? 0.28 : braceletState === 'faint' ? 0.58 : 0.8}
          strokeLinecap="round"
        />
      </g>

      {/* Subtle upright Classical Mount Kanji Markers (六丘落點微標) */}
      {mountLabels.map((m) => (
        <text
          key={m.ch}
          x={m.x}
          y={m.y}
          textAnchor="middle"
          fontSize="7.5"
          fill="#7D7263"
          fillOpacity="0.72"
          fontFamily="serif"
        >
          {m.ch}
        </text>
      ))}
    </svg>
  );
}

export function PalmReadingPageView({
  lang,
  settings,
  onOpenBooking,
  onGoBazi,
  onGoZiwei,
  member = null,
  referralThreshold = 2,
  presetUnlockCode = null,
  onClearPresetCode,
  onOpenAuth,
  onRefreshMember,
}: PalmReadingPageViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const reportFolioRef = useRef<HTMLDivElement | null>(null);

  const [codeInput, setCodeInput] = useState('');
  const [verifyingCode, setVerifyingCode] = useState(false);
  const [verifiedCode, setVerifiedCode] = useState<string | null>(null);
  const [remainingUses, setRemainingUses] = useState<number>(0);
  const [codeError, setCodeError] = useState('');
  const [showContactGuide, setShowContactGuide] = useState(false);
  const [copiedContact, setCopiedContact] = useState(false);
  const [guideLightboxOpen, setGuideLightboxOpen] = useState(false);

  // Upload & analysis state
  const [handSide, setHandSide] = useState<PalmHandSide>('right');
  const [gender, setGender] = useState<'female' | 'male'>('female');
  const [imagePayload, setImagePayload] = useState<{
    base64: string;
    mimeType: string;
    previewUrl: string;
  } | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<PalmErrorNotice | null>(null);

  // Report viewer: either user's generated report or one of the 3 authentic samples
  const [userReport, setUserReport] = useState<PalmReadingReport | null>(null);
  const [selectedView, setSelectedView] = useState<'sample-0' | 'sample-1' | 'sample-2' | 'mine'>('sample-0');
  const [copiedReport, setCopiedReport] = useState(false);
  const [completionBanner, setCompletionBanner] = useState<{
    elementType: string;
    stamp: number;
  } | null>(null);
  const [justGeneratedKey, setJustGeneratedKey] = useState<number>(0);

  useEffect(() => {
    if (!completionBanner) return;
    const timer = window.setTimeout(() => setCompletionBanner(null), 4800);
    return () => window.clearTimeout(timer);
  }, [completionBanner]);

  useEffect(() => {
    if (!guideLightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setGuideLightboxOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [guideLightboxOpen]);

  const priceLabel = useMemo(() => {
    if (lang === 'zh-CN') return settings?.pricePalmCn || '¥ 19.9';
    if (lang === 'ja-JP') return settings?.pricePalmJp || '¥ 450';
    return settings?.pricePalmTw || 'NT$ 99';
  }, [lang, settings]);

  const checkoutUrl = isSafeHttpUrl(settings?.palmCheckoutUrl) ? settings!.palmCheckoutUrl!.trim() : '';

  const ui = useMemo(() => {
    if (lang === 'ja-JP') {
      return {
        kicker: 'AI 精細観相・宋式宣紙《手相精批初診書》',
        title: '金星帯・六丘・元宝財庫まで、一掌に宿る気配を宣紙へ。',
        lead: '購入前に右側の宋式宣紙《手相精批初診書》実例と撮影見本をご確認いただけます。コード認証後に手のひら写真をアップすると、四大主線に加え金星帯・太陽線・財運線・六大星丘・流年節目を精密解析します。',
        priceNote: '精批初診アンロック',
        deductNote: '7日以内の1対1命盤鑑定に全額充当可',
        step1Title: '手順 1｜アンロックコードを取得',
        step1Desc: '決済後に自動発行される専用コード（PALM-XXXX-XXXX）をお受け取りください。',
        buyBtn: `今すぐ購入してコード取得（${priceLabel}）`,
        contactBtn: `LINE / WeChat でコードを取得（${priceLabel}）`,
        step2Title: '手順 2｜コードを入力してアップロード解禁',
        codePlaceholder: '例：PALM-A8K2-9M4Q',
        verifyBtn: 'コードを認証して解禁',
        verifyingBtn: '認証中…',
        unlockedTitle: 'アップロード解禁済み',
        remainingLabel: '残り回数',
        switchCode: '別のコードを使う',
        handLabel: '撮影する手',
        leftHand: '左手（先天）',
        rightHand: '右手（現在・後天）',
        genderLabel: '性別',
        female: '女性',
        male: '男性',
        focusLabel: '特に見たいテーマ',
        focusOpts: {
          overall: '総合・金星帯と六丘',
          love: '感情・金星帯・結婚線',
          career: '事業・太陽・財運線',
          turning: '流年節目と転機',
        },
        guideTitle: '標準撮影見本・高精細認識ガイド',
        guideSub: '金星帯や太陽線などの細紋まで正確に読むため、下の見本のように撮影してください。',
        guideZoom: '見本を拡大',
        guideDos: [
          '明るい自然光の下で、背景をシンプルに（白・無地の机など）',
          '掌をカメラ正面へ向け、五指を力を抜いて軽く開く',
          '指先から手首線（手頸紋）まで全体が入るように撮影',
          '美肌フィルターや加工はオフ（細紋が消えないように）',
        ],
        guideDonts: '逆光・強い影・手の丸めすぎ・美肌加工は細紋を識別できない原因になります。',
        guideSampleCaption: '見本：右手のひら（親指が左）',
        handGuideTitle: '左手と右手、どちらを撮る？',
        handGuideRight: '右手（利き手・後天現況）：現在の仕事・財運・恋愛傾向と今後の流れ（初めての方は右手がおすすめ・見本も右手）。',
        handGuideLeft: '左手（非利き手・先天素質）：生まれ持った気質・内面の感性・本来のポテンシャル（左利きの方は左右逆）。',
        handGuideTip: '上の「撮影する手」の選択と実際に撮った手を一致させ、自撮り鏡像反転はオフにしてください。',
        handActiveHintRight: '右手を選択中：現在の仕事・財運・恋愛の流れを重視（親指が左）',
        handActiveHintLeft: '左手を選択中：先天的な素質・内面の気質を重視（親指が右）',
        uploadPrompt: '見本を参考に手のひら写真を選択（JPG / PNG）',
        uploadHint: '自然光・無加工・手首線まで収めた写真が最も高精度です。',
        reselectPhoto: '写真を選び直す',
        analyzeBtn: '高精細 AI 掌紋解析を開始・宋式レポート生成',
        analyzingBtn: '四大主線・金星帯・六丘・吉紋を精密解析中…',
        privacyNote: '原始写真は今回の解析のみに使用し、サーバーには一切保存されません。不鮮明な写真の場合は回数を消費しません。',
        sampleBadge: '実例サンプル（購入前に品質をご確認いただけます）',
        myReportTab: '私の手相精批初診書',
        sealTop: '観',
        sealBottom: '掌',
        scrollTitle: '宋式宣紙・手相精批初診書',
        complexionLabel: '掌色・明堂気勢',
        scoresLabels: { vitality: '生命元気', wisdom: '思考・知性', love: '愛情深度', wealth: '財禄・後勁' },
        vol1Title: '巻一・四大主線精論',
        vol2Title: '巻二・五大補助線細察（金星帯・太陽・財運・結婚・手首線）',
        vol3Title: '巻三・六大星丘の充実度',
        vol4Title: '巻四・希少吉紋と特徴的な徴候',
        vol5Title: '巻五・流年法による転機の節目',
        presenceLabels: { clear: '明瞭に出現', faint: '淡く萌芽', absent: '静謐・未出' },
        rarityLabels: { rare: '希少吉紋', uncommon: '特徴紋', notable: '注目点' },
        lineTitles: {
          lifeLine: '生命線（体質・持久力）',
          headLine: '知能線（思考・適職）',
          heartLine: '感情線（愛情・対人）',
          fateLine: '運命線（事業・転機）',
        },
        legendItems: [
          { label: '— 生命', color: '#2E7D5B' },
          { label: '— 知能', color: '#2A6496' },
          { label: '— 感情', color: '#B25749' },
          { label: '-- 運命', color: '#9E6A32' },
          { label: '⌒ 金星帯', color: '#8C4A5E' },
          { label: '| 太陽', color: '#B88433' },
          { label: '/ 財運', color: '#3B6E6C' },
        ],
        adviceTitle: '今後3〜6ヶ月の穏やかな行動指針',
        upsellTitle: '本格命盤鑑定へステップアップ（初診料 全額充当）',
        upsellBtn: '手相精批メモ付きで個別詳批を予約 →',
        copyReport: 'テキストをコピー',
        copiedReport: 'コピー済',
        printReport: 'PDF保存 / 印刷',
        baziLink: '無料四柱推命へ',
        ziweiLink: '紫微十二宮へ',
      };
    }
    if (lang === 'zh-CN') {
      return {
        kicker: 'AI 精微掌纹观象 · 高阶轻付费初诊',
        title: '金星环、六大星丘与元宝库：宋式宣纸《手相精批初诊书》',
        lead: '下单前可先预览右侧完整《手相精批初诊书》实测示例与标准拍手示范。解锁后上传掌心照片，即刻精析五行掌形、明堂气色、四大主线、金星环等五大辅线、六大星丘及流年节点；7 天内升级老师 1v1 详批可全额折抵。',
        priceNote: '精批初诊解锁价',
        deductNote: '7 天内升级 1v1 八字紫微人工详批全额抵扣',
        step1Title: '第一步｜下单获取专属解锁码（自动发卡）',
        step1Desc: '下单后自动获取卡密（如 PALM-XXXX-XXXX），免加微信等待，随时自助上传测算。',
        buyBtn: `立即下单获取解锁码（${priceLabel}）`,
        contactBtn: `联系客服获取解锁码（${priceLabel}）`,
        step2Title: '第二步｜输入解锁码开启上传',
        codePlaceholder: '输入已购卡密，如 PALM-A8K2-9M4Q',
        verifyBtn: '验证并解锁手相上传',
        verifyingBtn: '正在核验…',
        unlockedTitle: '已解锁高阶自助看手相',
        remainingLabel: '剩余可用次数',
        switchCode: '更换解锁码',
        handLabel: '拍摄手别',
        leftHand: '左手（先天底色）',
        rightHand: '右手（后天现况）',
        genderLabel: '性别',
        female: '女命',
        male: '男命',
        focusLabel: '本次重点关注',
        focusOpts: {
          overall: '综合格局·金星环六丘',
          love: '感情·金星环·婚姻线',
          career: '事业·太阳·水星财运',
          turning: '流年节点与半年转折',
        },
        guideTitle: '合规拍手标准示例（这样拍最易识别金星环与细纹）',
        guideSub: '对照下方实拍范例，使用手机后置原相机在自然光下平拍，细纹识别准确度翻倍。',
        guideZoom: '查看大图',
        guideDos: [
          '自然散射光拍摄（窗边明亮处最佳），避免顶灯强反光',
          '掌心正对镜头平摊，五指自然微张不紧并、不弯曲',
          '画面需完整拍入五指、掌心明堂与掌根手腕线',
          '务必关闭美颜/磨皮滤镜，保留金星环、太阳线等微细纹理',
        ],
        guideDonts: '请避免：逆光阴影、美颜磨皮、单手倾斜反光或仅拍局部掌心（系统识别不清晰时将提示重拍，不扣除次数）。',
        guideSampleCaption: '示范：右手掌心（大拇指朝左）',
        handGuideTitle: '拍左手还是右手？左右手选择说明',
        handGuideRight: '右手（惯用手 · 后天现况）：看当下事业财运、现阶段感情与 30 岁后走向（首次测算推荐优先拍右手；上图范例即为右手）。',
        handGuideLeft: '左手（非惯用手 · 先天底色）：看天生潜质、原局性格与内在情感底色（左撇子左右手互换；亦可搭配“男左女右”对照）。',
        handGuideTip: '请确保上方「拍摄手别」与所拍手掌一致，并使用后置镜头拍摄（避免前置自拍镜像翻转）。',
        handActiveHintRight: '已选右手：侧重当下事业财运与现实走向（掌心朝镜头时大拇指朝左）',
        handActiveHintLeft: '已选左手：侧重先天潜质与内在情感底色（掌心朝镜头时大拇指朝右）',
        uploadPrompt: '对照示例，点击选择或拍摄展开手掌照片',
        uploadHint: '支持 JPG / PNG / WebP，建议使用手机原相机自然光平拍。',
        reselectPhoto: '重新选择照片',
        analyzeBtn: '开始高阶 AI 掌纹精析 · 生成宋式报告',
        analyzingBtn: '正在精读四大主线、金星环、六大星丘与稀有吉纹…',
        privacyNote: '原始照片仅用于本次即时辨识，服务器不留存手掌照片；若上传非手掌或模糊图，本次不会扣除解锁次数。',
        sampleBadge: '真实生成示例 · 下单前可先预览成品质感',
        myReportTab: '我的手相精批初诊书',
        sealTop: '观',
        sealBottom: '掌',
        scrollTitle: '宋式宣纸 · 手相精批初诊书',
        complexionLabel: '掌色气血与明堂格局',
        scoresLabels: { vitality: '生命元气', wisdom: '思维格局', love: '情感深度', wealth: '财禄后劲' },
        vol1Title: '卷一 · 四大主线精论',
        vol2Title: '卷二 · 五大进阶辅线细察（金星环 / 太阳 / 水星 / 婚姻 / 手腕线）',
        vol3Title: '卷三 · 六大星丘气势图谱',
        vol4Title: '卷四 · 稀有吉纹与细节征兆',
        vol5Title: '卷五 · 掌纹流年关键节点推演',
        presenceLabels: { clear: '显现清晰', faint: '隐约初现', absent: '平静未显' },
        rarityLabels: { rare: '罕见吉纹', uncommon: '少见特征', notable: '显著征兆' },
        lineTitles: {
          lifeLine: '生命线 · 体质与续航',
          headLine: '智慧线 · 思维与定位',
          heartLine: '感情线 · 亲密与边界',
          fateLine: '事业线 · 玉柱与转折',
        },
        legendItems: [
          { label: '— 生命', color: '#2E7D5B' },
          { label: '— 智慧', color: '#2A6496' },
          { label: '— 感情', color: '#B25749' },
          { label: '-- 事业', color: '#9E6A32' },
          { label: '⌒ 金星环', color: '#8C4A5E' },
          { label: '| 太阳', color: '#B88433' },
          { label: '/ 水星财', color: '#3B6E6C' },
        ],
        adviceTitle: '近 3–6 个月节奏与温柔建议',
        upsellTitle: '专属贵宾通道 · 凭本报告全额折抵升级 1v1 详批',
        upsellBtn: '带手相精批结论预约老师详批 →',
        copyReport: '复制报告文字',
        copiedReport: '已复制',
        printReport: '保存 PDF / 打印',
        baziLink: '免费八字排盘',
        ziweiLink: '紫微十二宫命盘',
      };
    }
    return {
      kicker: 'AI 精微掌紋觀象 · 高階輕付費初診',
      title: '金星環、六大星丘與元寶庫：宋式宣紙《手相精批初診書》',
      lead: '下單前可先預覽右側完整《手相精批初診書》實測示例與標準拍手示範。解鎖後上傳掌心照片，即刻精析五行掌形、明堂氣色、四大主線、金星環等五大輔線、六大星丘及流年節點；7 天內升級老師 1v1 詳批可全額折抵。',
      priceNote: '精批初診解鎖價',
      deductNote: '7 天內升級 1v1 八字紫微人工詳批全額抵扣',
      step1Title: '第一步｜下單取得專屬解鎖碼（自動發卡）',
      step1Desc: '下單後自動取得卡密（如 PALM-XXXX-XXXX），無需加微信苦等，隨時自助上傳測算。',
      buyBtn: `立即下單取得解鎖碼（${priceLabel}）`,
      contactBtn: `聯繫客服取得解鎖碼（${priceLabel}）`,
      step2Title: '第二步｜輸入解鎖碼開啟上傳',
      codePlaceholder: '輸入已購卡密，如 PALM-A8K2-9M4Q',
      verifyBtn: '驗證並解鎖手相上傳',
      verifyingBtn: '正在核驗…',
      unlockedTitle: '已解鎖高階自助看手相',
      remainingLabel: '剩餘可用次數',
      switchCode: '更換解鎖碼',
      handLabel: '拍攝手別',
      leftHand: '左手（先天底色）',
      rightHand: '右手（後天現況）',
      genderLabel: '性別',
      female: '女命',
      male: '男命',
      focusLabel: '本次重點關注',
      focusOpts: {
        overall: '綜合格局·金星環六丘',
        love: '感情·金星環·婚姻線',
        career: '事業·太陽·水星財運',
        turning: '流年節點與半年轉折',
      },
      guideTitle: '合規拍手標準示例（這樣拍最易識別金星環與細紋）',
      guideSub: '對照下方實拍範例，使用手機後置原相機在自然光下平拍，細紋識別準確度翻倍。',
      guideZoom: '查看大圖',
      guideDos: [
        '自然散射光拍攝（窗邊明亮處最佳），避免頂燈強反光',
        '掌心正對鏡頭平攤，五指自然微張不緊併、不彎曲',
        '畫面需完整拍入五指、掌心明堂與掌根手腕線',
        '務必關閉美顏／磨皮濾鏡，保留金星環、太陽線等微細紋理',
      ],
      guideDonts: '請避免：逆光陰影、美顏磨皮、單手傾斜反光或僅拍局部掌心（系統識別不清晰時將提示重拍，不扣除次數）。',
      guideSampleCaption: '示範：右手掌心（大拇指朝左）',
      handGuideTitle: '拍左手還是右手？左右手選擇說明',
      handGuideRight: '右手（慣用手 · 後天現況）：看當下事業財運、現階段感情與 30 歲後走向（首次測算推薦優先拍右手；上圖範例即為右手）。',
      handGuideLeft: '左手（非慣用手 · 先天底色）：看天生潛質、原局性格與內在情感底色（左撇子左右手互換；亦可搭配「男左女右」對照）。',
      handGuideTip: '請確保上方「拍攝手別」與所拍手掌一致，並使用後置鏡頭拍攝（避免前置自拍鏡像翻轉）。',
      handActiveHintRight: '已選右手：側重當下事業財運與現實走向（掌心朝鏡頭時大拇指朝左）',
      handActiveHintLeft: '已選左手：側重先天潛質與內在情感底色（掌心朝鏡頭時大拇指朝右）',
      uploadPrompt: '對照示例，點擊選擇或拍攝展開手掌照片',
      uploadHint: '支援 JPG / PNG / WebP，建議使用手機原相機自然光平拍。',
      reselectPhoto: '重新選擇照片',
      analyzeBtn: '開始高階 AI 掌紋精析 · 生成宋式報告',
      analyzingBtn: '正在精讀四大主線、金星環、六大星丘與稀有吉紋…',
      privacyNote: '原始照片僅用於本次即時辨識，伺服器不留存手掌照片；若上傳非手掌或模糊圖，本次不會扣除解鎖次數。',
      sampleBadge: '真實生成示例 · 下單前可先預覽成品質感',
      myReportTab: '我的手相精批初診書',
      sealTop: '觀',
      sealBottom: '掌',
      scrollTitle: '宋式宣紙 · 手相精批初診書',
      complexionLabel: '掌色氣血與明堂格局',
      scoresLabels: { vitality: '生命元氣', wisdom: '思維格局', love: '情感深度', wealth: '財祿後勁' },
      vol1Title: '卷一 · 四大主線精論',
      vol2Title: '卷二 · 五大進階輔線細察（金星環 / 太陽 / 水星 / 婚姻 / 手腕線）',
      vol3Title: '卷三 · 六大星丘氣勢圖譜',
      vol4Title: '卷四 · 稀有吉紋與細節徵兆',
      vol5Title: '卷五 · 掌紋流年關鍵節點推演',
      presenceLabels: { clear: '顯現清晰', faint: '隱約初現', absent: '平靜未顯' },
      rarityLabels: { rare: '罕見吉紋', uncommon: '少見特徵', notable: '顯著徵兆' },
      lineTitles: {
        lifeLine: '生命線 · 體質與續航',
        headLine: '智慧線 · 思維與定位',
        heartLine: '感情線 · 親密與邊界',
        fateLine: '事業線 · 玉柱與轉折',
      },
      legendItems: [
        { label: '— 生命', color: '#2E7D5B' },
        { label: '— 智慧', color: '#2A6496' },
        { label: '— 感情', color: '#B25749' },
        { label: '-- 事業', color: '#9E6A32' },
        { label: '⌒ 金星環', color: '#8C4A5E' },
        { label: '| 太陽', color: '#B88433' },
        { label: '/ 水星財', color: '#3B6E6C' },
      ],
      adviceTitle: '近 3–6 個月節奏與溫柔建議',
      upsellTitle: '專屬貴賓通道 · 憑本報告全額折抵升級 1v1 詳批',
      upsellBtn: '帶手相精批結論預約老師詳批 →',
      copyReport: '複製報告文字',
      copiedReport: '已複製',
      printReport: '保存 PDF / 列印',
      baziLink: '免費八字排盤',
      ziweiLink: '紫微十二宮命盤',
    };
  }, [lang, priceLabel]);

  const activeReport: PalmReadingReport = useMemo(() => {
    if (selectedView === 'mine' && userReport) return userReport;
    if (selectedView === 'sample-1') return SAMPLE_CASES[1].report[lang];
    if (selectedView === 'sample-2') return SAMPLE_CASES[2].report[lang];
    return SAMPLE_CASES[0].report[lang];
  }, [selectedView, userReport, lang]);

  const activeOwnerLabel = useMemo(() => {
    if (selectedView === 'mine' && userReport) {
      const handTxt = userReport.handSide === 'left' ? ui.leftHand : ui.rightHand;
      const genderTxt = userReport.gender === 'female' ? ui.female : ui.male;
      return `${ui.myReportTab} · ${genderTxt} · ${handTxt} · ${userReport.createdAt.slice(0, 10)}`;
    }
    if (selectedView === 'sample-1') return SAMPLE_CASES[1].ownerLabel[lang];
    if (selectedView === 'sample-2') return SAMPLE_CASES[2].ownerLabel[lang];
    return SAMPLE_CASES[0].ownerLabel[lang];
  }, [selectedView, userReport, lang, ui]);

  const isViewingSample = !(selectedView === 'mine' && userReport);

  const verifyCodeString = async (rawCode: string) => {
    if (verifyingCode) return;
    const trimmed = rawCode.trim();
    if (!trimmed) {
      setCodeError('請先輸入已購解鎖碼');
      return;
    }
    setCodeInput(trimmed.toUpperCase());
    setVerifyingCode(true);
    setCodeError('');
    try {
      const res = await fetch('/api/palm/verify-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: trimmed }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        code?: string;
        remainingUses?: number;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setCodeError(data.error || '解鎖碼無效，請核對後再試');
        return;
      }
      setVerifiedCode(data.code || trimmed.toUpperCase());
      setRemainingUses(data.remainingUses ?? 1);
      setAnalyzeError(null);
    } catch {
      setCodeError('網路連線異常，請稍後重試');
    } finally {
      setVerifyingCode(false);
    }
  };

  useEffect(() => {
    if (presetUnlockCode) {
      void verifyCodeString(presetUnlockCode);
      onClearPresetCode?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [presetUnlockCode]);

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    await verifyCodeString(codeInput);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Reset input value so re-selecting the same photo after an error triggers onChange again
    e.target.value = '';
    if (!file) return;
    setAnalyzeError(null);
    try {
      const compressed = await compressPalmImageFile(file, lang);
      setImagePayload(compressed);
    } catch (err) {
      const structured =
        err && typeof err === 'object' && 'title' in err && 'detail' in err
          ? (err as { title: string; detail: string })
          : {
              title: lang === 'ja-JP' ? 'アップロードに失敗しました' : lang === 'zh-CN' ? '照片上传失败' : '照片上傳失敗',
              detail:
                err instanceof Error
                  ? err.message
                  : lang === 'ja-JP'
                    ? '鮮明な JPG / PNG 写真を選び直してください。'
                    : lang === 'zh-CN'
                      ? '无法读取图片，请换一张清晰的 JPG / PNG 手掌照片重试。'
                      : '無法讀取圖片，請換一張清晰的 JPG / PNG 手掌照片重試。',
            };
      setAnalyzeError({
        title: structured.title,
        detail: structured.detail,
        canReselect: true,
        stamp: Date.now(),
      });
    }
  };

  const handleAnalyzePalm = async () => {
    if (!verifiedCode || !imagePayload || analyzing) return;
    setAnalyzing(true);
    setAnalyzeError(null);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 65000);
    try {
      const res = await fetch('/api/palm/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          code: verifiedCode,
          imageBase64: imagePayload.base64,
          mimeType: imagePayload.mimeType,
          handSide,
          gender,
          focusArea: 'overall',
          lang,
        }),
      });
      const rawText = await res.text();
      let data: {
        ok?: boolean;
        report?: PalmReadingReport;
        remainingUses?: number;
        error?: string;
      } = {};
      try {
        data = JSON.parse(rawText);
      } catch {
        // Non-JSON response (e.g. proxy 504 timeout or 413 payload limit)
      }
      if (!res.ok || !data.ok || !data.report) {
        let title =
          lang === 'ja-JP' ? '解析を完了できませんでした' : lang === 'zh-CN' ? '掌纹解析未完成' : '掌紋解析未完成';
        let detail =
          data.error ||
          (lang === 'ja-JP'
            ? '標準見本を参考に、明るい場所で撮り直してお試しください（回数は消費されません）。'
            : lang === 'zh-CN'
              ? '请对照标准拍摄示例重拍清晰掌心照片后再试（本次不扣除解锁次数）。'
              : '請對照標準拍攝示例重拍清晰掌心照片後再試（本次不扣除解鎖次數）。');
        let canReselect = false;

        if (res.status === 422) {
          title =
            lang === 'ja-JP'
              ? '手のひら写真が鮮明に認識できませんでした（回数未消費）'
              : lang === 'zh-CN'
                ? '手掌照片未通过清晰度核验（未扣除次数）'
                : '手掌照片未通過清晰度核驗（未扣除次數）';
          canReselect = true;
        } else if (res.status === 413 || res.status === 400) {
          title =
            lang === 'ja-JP'
              ? '画像のアップロードに失敗しました（回数未消費）'
              : lang === 'zh-CN'
                ? '照片上传失败（未扣除次数）'
                : '照片上傳失敗（未扣除次數）';
          if (res.status === 413 && !data.error) {
            detail =
              lang === 'ja-JP'
                ? '画像データが大きすぎます。別の写真を選ぶかスクリーンショットでお試しください。'
                : lang === 'zh-CN'
                  ? '照片体积过大，请重新选择或截图后再上传（本次不会扣除解锁次数）。'
                  : '照片體積過大，請重新選擇或截圖後再上傳（本次不會扣除解鎖次數）。';
          }
          canReselect = true;
        } else if (res.status === 403 || res.status === 404) {
          title =
            lang === 'ja-JP'
              ? 'アンロックコードが利用できません'
              : lang === 'zh-CN'
                ? '解锁码暂不可用'
                : '解鎖碼暫不可用';
        } else if (res.status === 429) {
          title =
            lang === 'ja-JP'
              ? 'リクエストが集中しています（回数未消費）'
              : lang === 'zh-CN'
                ? '请求过于频繁（未扣除次数）'
                : '請求過於頻繁（未扣除次數）';
        } else if (res.status === 502 || res.status === 503 || res.status === 504) {
          title =
            lang === 'ja-JP'
              ? 'AI解析が一時的に混み合っています（回数未消費）'
              : lang === 'zh-CN'
                ? 'AI 辨识服务暂时高峰忙碌（未扣除次数）'
                : 'AI 辨識服務暫時高峰忙碌（未扣除次數）';
          if (!data.error) {
            detail =
              lang === 'ja-JP'
                ? '数秒待ってからもう一度解析ボタンを押してください。'
                : lang === 'zh-CN'
                  ? '请稍候数秒后重新点击分析，本次不会扣除解锁次数。'
                  : '請稍候數秒後重新點擊分析，本次不會扣除解鎖次數。';
          }
        }

        setAnalyzeError({ title, detail, canReselect, stamp: Date.now() });
        if (typeof data.remainingUses === 'number') {
          setRemainingUses(data.remainingUses);
        }
        return;
      }

      const nowStamp = Date.now();
      setUserReport(data.report);
      setSelectedView('mine');
      setJustGeneratedKey(nowStamp);
      setCompletionBanner({
        elementType: data.report.handElementType,
        stamp: nowStamp,
      });
      if (typeof data.remainingUses === 'number') {
        setRemainingUses(data.remainingUses);
      }
      // Smoothly scroll the newly generated Song Xuan-paper folio into view
      window.setTimeout(() => {
        reportFolioRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 160);
    } catch (err) {
      const isAbort = err instanceof DOMException && err.name === 'AbortError';
      setAnalyzeError({
        title: isAbort
          ? lang === 'ja-JP'
            ? '解析がタイムアウトしました（回数未消費）'
            : lang === 'zh-CN'
              ? '分析请求超时（未扣除次数）'
              : '分析請求逾時（未扣除次數）'
          : lang === 'ja-JP'
            ? 'ネットワーク接続エラー（回数未消費）'
            : lang === 'zh-CN'
              ? '上传或网络连接异常（未扣除次数）'
              : '上傳或網路連線異常（未扣除次數）',
        detail:
          lang === 'ja-JP'
            ? '通信状態を確認のうえ、もう一度解析ボタンを押してください（回数は消費されません）。'
            : lang === 'zh-CN'
              ? '请检查当前网络是否稳定，稍候片刻重新点击分析即可（本次不会扣除解锁次数）。'
              : '請檢查目前網路是否穩定，稍候片刻重新點擊分析即可（本次不會扣除解鎖次數）。',
        stamp: Date.now(),
      });
    } finally {
      window.clearTimeout(timeoutId);
      setAnalyzing(false);
    }
  };

  const handleCopyReportText = async () => {
    const r = activeReport;
    const auxText = (r.auxiliaryLines || [])
      .map((a) => `・${a.name}（${ui.presenceLabels[a.presence]}｜${a.trait}）：${a.reading}`)
      .join('\n');
    const rareText = (r.rareMarks || [])
      .map((m) => `・${m.name}（${m.location}）：${m.meaning}`)
      .join('\n');
    const text = [
      `【時猫觀象｜宋式宣紙手相精批初診書】`,
      `掌形定性：${r.handElementType}`,
      `「${r.handShapeTagline}」`,
      r.palmColorAndTexture ? `掌色明堂：${r.palmColorAndTexture}` : '',
      ``,
      `總評：${r.overallSummary}`,
      `生命線（${r.lines.lifeLine.trait}）：${r.lines.lifeLine.reading}`,
      `智慧線（${r.lines.headLine.trait}）：${r.lines.headLine.reading}`,
      `感情線（${r.lines.heartLine.trait}）：${r.lines.heartLine.reading}`,
      `事業線（${r.lines.fateLine.trait}）：${r.lines.fateLine.reading}`,
      auxText ? `\n【五大進階輔線】\n${auxText}` : '',
      rareText ? `\n【稀有吉紋】\n${rareText}` : '',
      ``,
      `近半年建議：${r.nearTermAdvice}`,
    ]
      .filter(Boolean)
      .join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedReport(true);
      window.setTimeout(() => setCopiedReport(false), 1800);
    } catch {
      // Ignore clipboard restriction
    }
  };

  const handleCopyContact = async (val: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedContact(true);
      window.setTimeout(() => setCopiedContact(false), 1600);
    } catch {
      // Ignore
    }
  };

  const handleUpgradeBooking = () => {
    if (userReport) {
      const rareSummary = (userReport.rareMarks || []).map((m) => m.name).slice(0, 2).join('、');
      const venusInfo = userReport.auxiliaryLines?.find((a) => a.key === 'venusRing');
      const detailBits = [
        `掌形：${userReport.handElementType}`,
        venusInfo ? `金星環：${ui.presenceLabels[venusInfo.presence]}` : '',
        rareSummary ? `重點紋理：${rareSummary}` : '',
        `重點關切：${userReport.upsellHook}`,
      ]
        .filter(Boolean)
        .join('；');
      onOpenBooking(`【已付費手相精批用戶 · 申請 ${priceLabel} 全額折抵】${detailBits}`);
    } else {
      onOpenBooking(`【諮詢手相精批初診與完整八字紫微合參詳批】`);
    }
  };

  const presenceStyle = (p: PalmAuxiliaryLine['presence']) => {
    if (p === 'clear') return 'text-[#B25749] font-medium';
    if (p === 'faint') return 'text-[#8C6A32] font-medium';
    return 'text-[#8A8277]';
  };

  const rarityStyle = (r: PalmRareMark['rarity']) => {
    if (r === 'rare') return 'text-[#B25749]';
    if (r === 'uncommon') return 'text-[#8C6432]';
    return 'text-[#3B6E6C]';
  };

  const mountBarColor = (key: PalmMountReading['key']) => {
    switch (key) {
      case 'jupiter':
        return '#2E7D5B';
      case 'saturn':
        return '#5B6472';
      case 'apollo':
        return '#B88433';
      case 'mercury':
        return '#3B6E6C';
      case 'venus':
        return '#B25749';
      case 'luna':
        return '#48668A';
    }
  };

  // Reusable Standard Palm Photo Compliance Guide Card (shown in left column both pre-unlock and beside upload)
  const renderPhotoGuideCard = (compact = false) => (
    <section className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-4 sm:p-5 space-y-3.5">
      <div className="flex items-start justify-between gap-2">
        <div className="space-y-0.5">
          <div className="text-xs sm:text-[13px] font-serif font-semibold text-[#1E1D1B]">
            {ui.guideTitle}
          </div>
          <p className="text-[11px] text-[#6A655D] leading-relaxed">{ui.guideSub}</p>
        </div>
        <button
          type="button"
          onClick={() => setGuideLightboxOpen(true)}
          className="shrink-0 text-[11px] text-[#B25749] hover:underline inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
        >
          <Eye className="w-3.5 h-3.5" />
          <span>{ui.guideZoom}</span>
        </button>
      </div>

      <div className={`grid gap-3.5 items-start ${compact ? 'grid-cols-12' : 'grid-cols-1 sm:grid-cols-12'}`}>
        {/* Standard Real Studio Palm Photo Example with subtle optical framing corners */}
        <button
          type="button"
          onClick={() => setGuideLightboxOpen(true)}
          className={`${compact ? 'col-span-4' : 'sm:col-span-5'} relative group rounded-xl overflow-hidden border border-[#DDD4C5] bg-[#F4EFE6] aspect-[3/4] w-full max-w-[170px] mx-auto cursor-pointer focus-visible:outline-none`}
          aria-label={ui.guideZoom}
        >
          <img
            src={palmExampleGuideImg}
            alt="Standard compliant open palm photo example"
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
          {/* Subtle optical viewfinder corners (no text clutter blocking palm lines) */}
          <span className="pointer-events-none absolute top-2 left-2 w-3.5 h-3.5 border-t-2 border-l-2 border-[#FCFBF8]/85" />
          <span className="pointer-events-none absolute top-2 right-2 w-3.5 h-3.5 border-t-2 border-r-2 border-[#FCFBF8]/85" />
          <span className="pointer-events-none absolute bottom-2 left-2 w-3.5 h-3.5 border-b-2 border-l-2 border-[#FCFBF8]/85" />
          <span className="pointer-events-none absolute bottom-2 right-2 w-3.5 h-3.5 border-b-2 border-r-2 border-[#FCFBF8]/85" />
          <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1E1D1B]/72 via-[#1E1D1B]/28 to-transparent px-2 py-1.5 text-[10px] font-medium text-[#FCFBF8] text-center leading-tight">
            {ui.guideSampleCaption}
          </span>
        </button>

        {/* Compliance Checklist */}
        <div className={`${compact ? 'col-span-8' : 'sm:col-span-7'} space-y-2`}>
          <ul className="space-y-1.5 text-[11px] text-[#3F3C36] leading-relaxed">
            {ui.guideDos.map((tip, i) => (
              <li key={i} className="flex items-start gap-1.5">
                <Check className="w-3.5 h-3.5 text-[#2E7D5B] shrink-0 mt-0.5" />
                <span>{tip}</span>
              </li>
            ))}
          </ul>
          <p className="pt-1.5 border-t border-[#EFE9DE] text-[10.5px] text-[#8C6459] leading-relaxed">
            {ui.guideDonts}
          </p>
        </div>
      </div>

      {/* Left vs Right Hand Shooting Explanation */}
      <div className="rounded-xl bg-[#F4EFE6]/85 border border-[#E5DDD0] px-3.5 py-3 space-y-1.5 text-[11px] text-[#4A463F] leading-relaxed">
        <div className="font-serif font-semibold text-[#1E1D1B] text-[11.5px]">
          {ui.handGuideTitle}
        </div>
        <p>
          <span className="font-medium text-[#2E5E44]">• </span>
          {ui.handGuideRight}
        </p>
        <p>
          <span className="font-medium text-[#8C6432]">• </span>
          {ui.handGuideLeft}
        </p>
        <p className="pt-1 border-t border-[#E6DFD2] text-[10.5px] text-[#7A7367]">
          {ui.handGuideTip}
        </p>
      </div>
    </section>
  );

  return (
    <div className="space-y-8 relative">
      {/* Floating Song-Style Seal Completion Banner Toast */}
      {completionBanner && (
        <div
          key={completionBanner.stamp}
          role="status"
          aria-live="polite"
          className="fixed top-20 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md animate-completion-toast no-print"
        >
          <div className="rounded-2xl bg-[#FCFBF8]/96 backdrop-blur-md border border-[#C99B92] shadow-[0_14px_40px_rgba(30,29,27,0.14)] px-4 py-3.5 flex items-center gap-3.5">
            {/* Animated Cinnabar Seal Stamp */}
            <div className="relative w-10 h-10 shrink-0 flex items-center justify-center">
              <span
                className="absolute inset-0 rounded-full border border-dashed border-[#B25749]/45 celestial-spin-halo"
                aria-hidden="true"
              />
              <div className="w-8 h-8 rounded-md bg-[#B25749] text-[#FCFBF8] font-serif text-xs font-semibold flex items-center justify-center animate-seal-stamp shadow-xs">
                {lang === 'ja-JP' ? '成' : '成'}
              </div>
            </div>

            <div className="flex-1 min-w-0">
              <div className="text-xs sm:text-[13px] font-serif font-semibold text-[#1E1D1B] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#B25749] shrink-0" />
                <span>
                  {lang === 'ja-JP'
                    ? '《手相精批初診書》が落印完成しました'
                    : lang === 'zh-CN'
                      ? '《手相精批初诊书》已落印生成！'
                      : '《手相精批初診書》已落印生成！'}
                </span>
              </div>
              <p className="text-[11px] text-[#6A655D] truncate mt-0.5">
                {completionBanner.elementType} ·{' '}
                {lang === 'ja-JP'
                  ? '全五巻の鑑定結果をご確認ください'
                  : lang === 'zh-CN'
                    ? '全五卷掌纹精析已为您展开'
                    : '全五卷掌紋精析已為您展開'}
              </p>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setSelectedView('mine');
                  reportFolioRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  setCompletionBanner(null);
                }}
                className="h-7 px-2.5 rounded-lg bg-[#B25749] hover:bg-[#9C493C] text-[#FCFBF8] text-[11px] font-medium cursor-pointer transition-colors"
              >
                {lang === 'ja-JP' ? '見る' : lang === 'zh-CN' ? '查看' : '查看'}
              </button>
              <button
                type="button"
                onClick={() => setCompletionBanner(null)}
                className="p-1 rounded-lg text-[#8A8277] hover:text-[#1E1D1B] cursor-pointer"
                aria-label="Close"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Top 2-Column Editorial Split: Left Unlock/Upload + Photo Guide | Right Luxury Song Xuan-Paper Folio */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-7 items-start">
        {/* LEFT COLUMN: Value Proposition + Paid Unlock Gate / Upload Studio + Standard Photo Compliance Guide */}
        <div className="lg:col-span-5 space-y-5 no-print">
          <div className="space-y-2.5">
            <div className="text-[11px] font-semibold tracking-[0.16em] text-[#F5C96B]">
              {ui.kicker}
            </div>
            <h1 className="text-2xl sm:text-[26px] font-serif font-semibold text-[#FAF7F2] leading-snug">
              {ui.title}
            </h1>
            <p className="text-xs sm:text-sm text-[#DDD4F6] leading-relaxed">
              {ui.lead}
            </p>
            {/* Unboxed Pricing & Deduction Metadata Line */}
            <div className="pt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
              <span className="text-[#B8ACD8]">{ui.priceNote}</span>
              <span className="font-mono tabular-nums text-base font-semibold text-[#F5C96B]">
                {priceLabel}
              </span>
              <span className="text-[#A78BFA]/45" aria-hidden="true">·</span>
              <span className="text-[#6EE7B7] font-medium">{ui.deductNote}</span>
            </div>
          </div>

          {/* Viral Referral Free-Unlock Channel (Invite 2 Friends -> 1 Free Palm Reading) */}
          {!verifiedCode && onOpenAuth && (
            <PalmReferralCard
              lang={lang}
              member={member}
              threshold={referralThreshold}
              onOpenAuth={onOpenAuth}
              onRefreshMember={onRefreshMember}
              onApplyRewardCode={(code) => void verifyCodeString(code)}
            />
          )}

          {/* Paid Unlock Gate OR Unlocked Upload Studio */}
          {!verifiedCode ? (
            <div className="jade-scroll-card rounded-2xl p-5 space-y-5">
              {/* Step 1: Checkout / Get Unlock Code */}
              <div className="space-y-2.5">
                <div className="flex items-center gap-2 text-sm font-serif font-semibold text-[#1A0F33]">
                  <Lock className="w-4 h-4 text-[#D9483B]" />
                  <span>{ui.step1Title}</span>
                </div>
                <p className="text-xs text-[#4A3E66] leading-relaxed">{ui.step1Desc}</p>

                {checkoutUrl ? (
                  <a
                    href={checkoutUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-imperial-gold w-full h-11 px-4 rounded-xl text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-all"
                  >
                    <span>{ui.buyBtn}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                ) : (
                  <div className="space-y-2.5">
                    <button
                      type="button"
                      onClick={() => setShowContactGuide((v) => !v)}
                      className="btn-imperial-gold w-full h-11 px-4 rounded-xl text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
                    >
                      <span>{ui.contactBtn}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    {showContactGuide && (
                      <div className="rounded-xl bg-[#F1ECE1] border border-[#DFD4BE] p-3.5 space-y-2 text-xs text-[#4A3E66]">
                        <p className="leading-relaxed">
                          {lang === 'zh-CN'
                            ? `付款 ${priceLabel} 后即可领取专属解锁码（站长也可在后台「外观文案与设置」填入微店/面包多/Stripe 自动发卡链接，实现全程免人工自动发码）：`
                            : `付款 ${priceLabel} 後即可領取專屬解鎖碼（站長也可於後台「外觀文案與設定」填入微店／麵包多／Stripe 自動發卡連結，實現全程免人工自動發碼）：`}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 pt-0.5">
                          {settings?.wechatHandle?.trim() && (
                            <button
                              type="button"
                              onClick={() => handleCopyContact(settings.wechatHandle.trim())}
                              className="h-8 px-3 rounded-lg bg-white border border-[#DFD4BE] hover:border-[#3B1973]/60 font-mono text-[11px] text-[#1A0F33] inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <span>WeChat: {settings.wechatHandle.trim()}</span>
                              {copiedContact ? (
                                <Check className="w-3 h-3 text-[#2D7A58]" />
                              ) : (
                                <Copy className="w-3 h-3 text-[#635682]" />
                              )}
                            </button>
                          )}
                          {settings?.lineHandle?.trim() && (
                            <button
                              type="button"
                              onClick={() => handleCopyContact(settings.lineHandle.trim())}
                              className="h-8 px-3 rounded-lg bg-white border border-[#DFD4BE] hover:border-[#3B1973]/60 font-mono text-[11px] text-[#1A0F33] inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <span>LINE: {settings.lineHandle.trim()}</span>
                              <Copy className="w-3 h-3 text-[#635682]" />
                            </button>
                          )}
                          {!settings?.wechatHandle?.trim() && !settings?.lineHandle?.trim() && (
                            <span className="text-[11px] text-[#635682]">
                              {lang === 'zh-CN'
                                ? '请前往首页底部扫描 LINE / 微信二维码联系领取'
                                : '請前往首頁底部掃描 LINE／微信二維碼聯繫領取'}
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="border-t border-[#E3D8C2]" />

              {/* Step 2: Redeem Unlock Code */}
              <form onSubmit={handleVerifyCode} className="space-y-3">
                <div className="flex items-center gap-2 text-sm font-serif font-semibold text-[#1A0F33]">
                  <KeyRound className="w-4 h-4 text-[#B07828]" />
                  <span>{ui.step2Title}</span>
                </div>

                <input
                  type="text"
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                  placeholder={ui.codePlaceholder}
                  maxLength={32}
                  className="w-full h-11 px-3.5 rounded-xl bg-white border border-[#DFD4BE] font-mono text-sm tracking-wider text-[#1A0F33] placeholder:text-[#635682] placeholder:tracking-normal focus:outline-none focus:border-[#3B1973]"
                />

                {codeError && (
                  <div className="text-xs text-[#D9483B] flex items-start gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>{codeError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={verifyingCode}
                  className="w-full h-10 px-4 rounded-xl bg-[#3B1973] hover:bg-[#4B2391] disabled:opacity-60 text-[#FAF7F2] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  {verifyingCode ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>{ui.verifyingBtn}</span>
                    </>
                  ) : (
                    <span>{ui.verifyBtn}</span>
                  )}
                </button>
              </form>
            </div>
          ) : (
            /* Unlocked Upload & High-Tier Palm Reading Studio */
            <div className="jade-scroll-card rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E3D8C2]">
                <div className="space-y-0.5">
                  <div className="text-xs font-serif font-semibold text-[#2D7A58] flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5" />
                    <span>{ui.unlockedTitle}</span>
                  </div>
                  <div className="text-[11px] font-mono tabular-nums text-[#635682]">
                    {verifiedCode} · {ui.remainingLabel}：{remainingUses}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setVerifiedCode(null);
                    setCodeInput('');
                    setCodeError('');
                  }}
                  className="text-[11px] text-[#635682] hover:text-[#3B1973] underline underline-offset-2 cursor-pointer"
                >
                  {ui.switchCode}
                </button>
              </div>

              {/* Hand Side + Gender Selectors */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <span className="text-[11px] text-[#4A3E66] block">{ui.handLabel}</span>
                  <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#F1ECE1] border border-[#DFD4BE]">
                    {(['left', 'right'] as const).map((side) => (
                      <button
                        key={side}
                        type="button"
                        onClick={() => setHandSide(side)}
                        className={`h-8 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                          handSide === side
                            ? 'bg-[#3B1973] text-[#FAF7F2] shadow-2xs'
                            : 'text-[#4A3E66] hover:text-[#1A0F33] hover:bg-white/65'
                        }`}
                      >
                        {side === 'left' ? ui.leftHand.slice(0, 2) : ui.rightHand.slice(0, 2)}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="text-[11px] text-[#4A3E66] block">{ui.genderLabel}</span>
                  <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#F1ECE1] border border-[#DFD4BE]">
                    {(['female', 'male'] as const).map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setGender(g)}
                        className={`h-8 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                          gender === g
                            ? 'bg-[#3B1973] text-[#FAF7F2] shadow-2xs'
                            : 'text-[#4A3E66] hover:text-[#1A0F33] hover:bg-white/65'
                        }`}
                      >
                        {g === 'female' ? ui.female : ui.male}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <p className="text-[11px] text-[#7A7367] -mt-1.5 leading-relaxed">
                {handSide === 'right' ? ui.handActiveHintRight : ui.handActiveHintLeft}
              </p>

              {/* Palm Photo Upload Zone */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="hidden"
              />
              {!imagePayload ? (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full rounded-xl border border-dashed border-[#CFC7BA] bg-[#F6F3EC]/70 hover:border-[#B25749] hover:bg-[#F6F3EC] p-5 text-center space-y-2 transition-colors cursor-pointer"
                >
                  <Camera className="w-6 h-6 text-[#B25749] mx-auto" />
                  <div className="text-xs font-medium text-[#1E1D1B]">{ui.uploadPrompt}</div>
                  <p className="text-[11px] text-[#6A655D] leading-relaxed">{ui.uploadHint}</p>
                </button>
              ) : (
                <div className="rounded-xl border border-[#DFD9CE] bg-[#F6F3EC]/60 p-3 flex items-center gap-3.5">
                  <img
                    src={imagePayload.previewUrl}
                    alt="Palm preview"
                    className="w-20 h-24 rounded-lg object-cover border border-[#DFD9CE] shrink-0"
                  />
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="text-xs font-medium text-[#1E1D1B]">
                      {handSide === 'left' ? ui.leftHand : ui.rightHand} ·{' '}
                      {lang === 'ja-JP' ? '準備完了' : lang === 'zh-CN' ? '已就绪' : '已就緒'}
                    </div>
                    <p className="text-[11px] text-[#6A655D]">
                      {lang === 'ja-JP'
                        ? '下の見本のように掌紋が鮮明に写っているかご確認ください。'
                        : lang === 'zh-CN'
                          ? '可对照下方标准拍手范例，确认主纹与细纹清晰对焦。'
                          : '可對照下方標準拍手範例，確認主紋與細紋清晰對焦。'}
                    </p>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="text-[11px] text-[#B25749] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Upload className="w-3 h-3" />
                      <span>{ui.reselectPhoto}</span>
                    </button>
                  </div>
                </div>
              )}

              {analyzeError && (
                <div
                  key={analyzeError.stamp}
                  role="alert"
                  className="animate-error-shake rounded-xl bg-[#FDEEEB] border border-[#E2B5AC] px-3.5 py-3 text-xs text-[#8E352A] flex items-start gap-2.5"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#B25749]" />
                  <div className="space-y-1 flex-1 min-w-0">
                    <div className="font-semibold text-[#7A2B21]">{analyzeError.title}</div>
                    <p className="text-[11.5px] leading-relaxed text-[#8E352A]/95">{analyzeError.detail}</p>
                    {analyzeError.canReselect && (
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="pt-0.5 text-[11px] font-medium text-[#B25749] hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Upload className="w-3 h-3" />
                        <span>{ui.reselectPhoto}</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {justGeneratedKey > 0 && userReport && !analyzing && !analyzeError && (
                <div
                  key={`done-${justGeneratedKey}`}
                  className="animate-xuan-reveal rounded-xl bg-[#EFF6F1] border border-[#C6DEC9] px-3.5 py-2.5 text-xs text-[#28593E] flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-5 h-5 rounded-full bg-[#2E7D5B] text-[#FCFBF8] inline-flex items-center justify-center shrink-0 animate-seal-stamp">
                      <Check className="w-3 h-3" />
                    </span>
                    <span className="truncate font-medium">
                      {lang === 'ja-JP'
                        ? '生成完了・宋式レポートを表示中です'
                        : lang === 'zh-CN'
                          ? '报告已生成完毕，右侧已为您展开全五卷'
                          : '報告已生成完畢，右側已為您展開全五卷'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedView('mine');
                      reportFolioRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }}
                    className="shrink-0 text-[11px] font-medium text-[#2E7D5B] hover:underline cursor-pointer"
                  >
                    {lang === 'ja-JP' ? '報告へ ↓' : lang === 'zh-CN' ? '定位报告 ↓' : '定位報告 ↓'}
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={handleAnalyzePalm}
                disabled={!imagePayload || analyzing || remainingUses <= 0}
                className="w-full h-11 px-4 rounded-xl bg-[#B25749] hover:bg-[#9C493C] disabled:opacity-55 text-[#FCFBF8] text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {analyzing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{ui.analyzingBtn}</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>{ui.analyzeBtn}</span>
                  </>
                )}
              </button>
            </div>
          )}

          {/* Standard Compliant Palm Photo Example & Shooting Guide (always accessible) */}
          {renderPhotoGuideCard(false)}

          {/* Privacy Assurance & Cross-Links */}
          <div className="rounded-xl bg-[#FCFBF8] border border-[#E6DFD3] px-4 py-3 space-y-2 text-[11px] text-[#6A655D]">
            <div className="flex items-start gap-2">
              <ShieldCheck className="w-3.5 h-3.5 text-[#2E7D5B] shrink-0 mt-0.5" />
              <span className="leading-relaxed">{ui.privacyNote}</span>
            </div>
            <div className="pt-1.5 border-t border-[#EFE9DE] flex items-center gap-3 text-xs">
              <button
                type="button"
                onClick={onGoBazi}
                className="text-[#4A463F] hover:text-[#B25749] underline underline-offset-2 cursor-pointer"
              >
                {ui.baziLink} →
              </button>
              <span className="text-[#CFC7BA]" aria-hidden="true">·</span>
              <button
                type="button"
                onClick={onGoZiwei}
                className="text-[#4A463F] hover:text-[#B25749] underline underline-offset-2 cursor-pointer"
              >
                {ui.ziweiLink} →
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Luxury Multi-Chapter Song Xuan-Paper 《手相精批初診書》 Folio */}
        <div ref={reportFolioRef} className="lg:col-span-7 space-y-3.5 scroll-mt-24">
          {/* Interactive Sample / My Report Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-2 no-print">
            <div className="flex flex-wrap items-center gap-1.5">
              {userReport && (
                <button
                  type="button"
                  onClick={() => setSelectedView('mine')}
                  className={`h-8 px-3 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    selectedView === 'mine'
                      ? 'bg-[#B25749] text-[#FCFBF8]'
                      : 'bg-[#FCFBF8] border border-[#DFD9CE] text-[#4A463F] hover:text-[#1E1D1B]'
                  }`}
                >
                  {ui.myReportTab}
                </button>
              )}
              {SAMPLE_CASES.map((sample, idx) => {
                const key = (`sample-${idx}` as 'sample-0' | 'sample-1' | 'sample-2');
                const active = selectedView === key;
                return (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => setSelectedView(key)}
                    className={`h-8 px-3 rounded-lg text-xs transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#1E1D1B] text-[#FCFBF8] font-medium'
                        : 'bg-[#FCFBF8] border border-[#DFD9CE] text-[#5C574F] hover:text-[#1E1D1B]'
                    }`}
                  >
                    {sample.tabLabel[lang]}
                  </button>
                );
              })}
            </div>

            {isViewingSample && (
              <span className="text-[11px] text-[#8C7A62]">{ui.sampleBadge}</span>
            )}
          </div>

          {/* SONG XUAN-PAPER MASTER REPORT FOLIO */}
          <article
            key={selectedView === 'mine' && justGeneratedKey ? `mine-${justGeneratedKey}` : selectedView}
            className={`print-card relative bg-[#FCFBF8] border border-[#DDD4C5] rounded-2xl p-3 sm:p-4 shadow-[0_6px_28px_rgba(30,29,27,0.04)] ${
              selectedView === 'mine' && justGeneratedKey ? 'animate-xuan-reveal animate-report-glow' : ''
            }`}
          >
            {/* Inner Architectural Hairline Frame */}
            <div className="rounded-xl border border-[#EAE3D7] p-5 sm:p-7 space-y-6 bg-gradient-to-b from-[#FCFBF8] via-[#FAF7F0] to-[#F7F3EA]">
              {/* Folio Masthead */}
              <header className="flex items-start justify-between gap-4 border-b border-[#E5DDD0] pb-5">
                <div className="flex items-start gap-3.5 min-w-0">
                  <CatSealSquare className="w-10 h-10 shrink-0 mt-0.5" />
                  <div className="space-y-1 min-w-0">
                    <div className="text-[11px] tracking-[0.16em] text-[#8C7A62] font-medium">
                      {ui.scrollTitle}
                    </div>
                    <h2 className="text-xl sm:text-2xl font-serif font-semibold text-[#1E1D1B]">
                      {activeReport.handElementType}
                    </h2>
                    <p className="text-xs text-[#6A655D] font-serif italic">
                      「{activeReport.handShapeTagline}」
                    </p>
                  </div>
                </div>

                {/* Cinnabar Vertical Seal Stamp */}
                <div
                  className={`w-9 py-1.5 rounded-md bg-[#B25749] text-[#FCFBF8] font-serif text-xs font-semibold leading-tight flex flex-col items-center justify-center shrink-0 select-none ${
                    selectedView === 'mine' && justGeneratedKey ? 'animate-seal-stamp' : ''
                  }`}
                  aria-hidden="true"
                >
                  <span>{ui.sealTop}</span>
                  <span>{ui.sealBottom}</span>
                </div>
              </header>

              {/* Owner / Sample Metadata Strip */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-[#7C756A]">
                <span>{activeOwnerLabel}</span>
                <div className="flex items-center gap-3 no-print">
                  <button
                    type="button"
                    onClick={handleCopyReportText}
                    className="hover:text-[#1E1D1B] inline-flex items-center gap-1 cursor-pointer"
                  >
                    {copiedReport ? <Check className="w-3 h-3 text-[#2E7D5B]" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedReport ? ui.copiedReport : ui.copyReport}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="hover:text-[#1E1D1B] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Printer className="w-3 h-3" />
                    <span>{ui.printReport}</span>
                  </button>
                </div>
              </div>

              {/* Palm Complexion & Ming-Tang Strip */}
              {activeReport.palmColorAndTexture && (
                <div className="rounded-xl bg-[#F4EFE6]/85 border border-[#E6DED0] px-4 py-3 text-xs text-[#4A463F] leading-relaxed">
                  <span className="font-serif font-semibold text-[#8C6432] mr-2">
                    {ui.complexionLabel}：
                  </span>
                  <span>{activeReport.palmColorAndTexture}</span>
                </div>
              )}

              {/* Overall Summary + Upgraded Vector Palm Anatomy (Major + Auxiliary Lines + 6 Mounts) & 4-Dimension Scores */}
              <section className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
                <div className="sm:col-span-5 flex flex-col items-center justify-center gap-2">
                  <SongPalmDiagramSvg
                    handSide={activeReport.handSide}
                    auxiliaryLines={activeReport.auxiliaryLines}
                  />
                  <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-[10px]">
                    {ui.legendItems.map((it) => (
                      <span key={it.label} style={{ color: it.color }}>
                        {it.label}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="sm:col-span-7 space-y-4">
                  <p className="text-xs sm:text-[13px] text-[#35322D] leading-relaxed">
                    {activeReport.overallSummary}
                  </p>

                  {/* Tabular 4-Dimension Mineral Bars */}
                  <div className="space-y-2.5 pt-1">
                    {(
                      [
                        { key: 'vitality', color: '#2E7D5B', val: activeReport.scores.vitality },
                        { key: 'wisdom', color: '#2A6496', val: activeReport.scores.wisdom },
                        { key: 'love', color: '#B25749', val: activeReport.scores.love },
                        { key: 'wealth', color: '#9E6A32', val: activeReport.scores.wealth },
                      ] as const
                    ).map((bar) => (
                      <div key={bar.key} className="space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-[#5C574F]">{ui.scoresLabels[bar.key]}</span>
                          <span className="font-mono tabular-nums font-medium text-[#1E1D1B]">
                            {bar.val} / 100
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-[#EAE3D7] overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{ width: `${bar.val}%`, backgroundColor: bar.color }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              {/* Volume 1: Four Major Palm Lines */}
              <section className="space-y-3 pt-1">
                <div className="text-xs font-serif font-semibold tracking-[0.06em] text-[#1E1D1B] border-b border-[#EAE2D6] pb-2">
                  {ui.vol1Title}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {(
                    [
                      { key: 'lifeLine', color: '#2E7D5B', data: activeReport.lines.lifeLine },
                      { key: 'headLine', color: '#2A6496', data: activeReport.lines.headLine },
                      { key: 'heartLine', color: '#B25749', data: activeReport.lines.heartLine },
                      { key: 'fateLine', color: '#9E6A32', data: activeReport.lines.fateLine },
                    ] as const
                  ).map((item) => (
                    <div
                      key={item.key}
                      className="rounded-xl bg-[#FCFBF8]/90 border border-[#E6DFD3] p-4 space-y-1.5"
                    >
                      <div className="text-xs font-serif font-semibold" style={{ color: item.color }}>
                        {ui.lineTitles[item.key]}
                      </div>
                      <div className="text-[11px] font-medium text-[#1E1D1B]">
                        {item.data.trait}
                      </div>
                      <p className="text-xs text-[#5C574F] leading-relaxed">
                        {item.data.reading}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              {/* Volume 2: Five High-Tier Auxiliary Lines (Girdle of Venus, Sun, Mercury, Marriage, Bracelet) */}
              {activeReport.auxiliaryLines && activeReport.auxiliaryLines.length > 0 && (
                <section className="space-y-3 pt-1">
                  <div className="text-xs font-serif font-semibold tracking-[0.06em] text-[#1E1D1B] border-b border-[#EAE2D6] pb-2">
                    {ui.vol2Title}
                  </div>
                  <div className="divide-y divide-[#EDE7DC] rounded-xl bg-[#FCFBF8]/85 border border-[#E6DFD3]">
                    {activeReport.auxiliaryLines.map((aux) => (
                      <div key={aux.key} className="p-3.5 sm:p-4 space-y-1">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <div className="flex flex-wrap items-baseline gap-2">
                            <span className="text-xs font-serif font-semibold text-[#1E1D1B]">
                              {aux.name}
                            </span>
                            <span className="text-[11px] text-[#7A7367]">{aux.trait}</span>
                          </div>
                          <span className={`text-[11px] shrink-0 ${presenceStyle(aux.presence)}`}>
                            {ui.presenceLabels[aux.presence]}
                          </span>
                        </div>
                        <p className="text-xs text-[#5C574F] leading-relaxed">{aux.reading}</p>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Volume 3: Six Planetary Mounts */}
              {activeReport.mounts && activeReport.mounts.length > 0 && (
                <section className="space-y-3 pt-1">
                  <div className="text-xs font-serif font-semibold tracking-[0.06em] text-[#1E1D1B] border-b border-[#EAE2D6] pb-2">
                    {ui.vol3Title}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {activeReport.mounts.map((mount) => (
                      <div
                        key={mount.key}
                        className="rounded-xl bg-[#FCFBF8]/80 border border-[#E8E1D5] px-3.5 py-3 space-y-1.5"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-serif font-semibold text-[#1E1D1B]">
                            {mount.name}
                          </span>
                          <span className="font-mono tabular-nums text-[11px] text-[#6A655D]">
                            {mount.level}%
                          </span>
                        </div>
                        <div className="h-1 rounded-full bg-[#ECE5D9] overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${mount.level}%`,
                              backgroundColor: mountBarColor(mount.key),
                            }}
                          />
                        </div>
                        <p className="text-[11.5px] text-[#5C574F] leading-relaxed">{mount.note}</p>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Volume 4: Rare Marks & Subtle Signatures */}
              {activeReport.rareMarks && activeReport.rareMarks.length > 0 ? (
                <section className="space-y-3 pt-1">
                  <div className="text-xs font-serif font-semibold tracking-[0.06em] text-[#1E1D1B] border-b border-[#EAE2D6] pb-2">
                    {ui.vol4Title}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {activeReport.rareMarks.map((mark, idx) => (
                      <div
                        key={`${mark.name}-${idx}`}
                        className="rounded-xl bg-[#F4EFE6]/80 border border-[#E5DDD0] px-4 py-3.5 space-y-1.5"
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-xs font-serif font-semibold text-[#1E1D1B]">
                            {mark.name}
                          </span>
                          <span className={`text-[10.5px] font-medium shrink-0 ${rarityStyle(mark.rarity)}`}>
                            {ui.rarityLabels[mark.rarity]}
                          </span>
                        </div>
                        <div className="text-[10.5px] text-[#8C7A62]">{mark.location}</div>
                        <p className="text-xs text-[#5C574F] leading-relaxed">{mark.meaning}</p>
                      </div>
                    ))}
                  </div>
                </section>
              ) : (
                activeReport.specialMarks.length > 0 && (
                  <section className="space-y-2.5 pt-1">
                    <div className="text-xs font-serif font-semibold text-[#1E1D1B]">
                      {ui.vol4Title}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {activeReport.specialMarks.map((mark, idx) => (
                        <div
                          key={`${mark.name}-${idx}`}
                          className="rounded-xl bg-[#F4EFE6]/75 border border-[#E7E0D3] px-3.5 py-3 space-y-1"
                        >
                          <div className="text-xs font-serif font-semibold text-[#8C6432]">
                            {mark.name}
                          </div>
                          <p className="text-xs text-[#5C574F] leading-relaxed">{mark.meaning}</p>
                        </div>
                      ))}
                    </div>
                  </section>
                )
              )}

              {/* Volume 5: Palmistry Age Milestones Timeline */}
              {activeReport.ageMilestones && activeReport.ageMilestones.length > 0 && (
                <section className="space-y-3 pt-1">
                  <div className="text-xs font-serif font-semibold tracking-[0.06em] text-[#1E1D1B] border-b border-[#EAE2D6] pb-2">
                    {ui.vol5Title}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {activeReport.ageMilestones.map((ms, idx) => (
                      <div
                        key={`${ms.ageRange}-${idx}`}
                        className="rounded-xl bg-[#FCFBF8] border border-[#E6DFD3] p-3.5 space-y-1"
                      >
                        <div className="font-mono tabular-nums text-[11px] font-semibold text-[#B25749]">
                          {ms.ageRange}
                        </div>
                        <div className="text-xs font-serif font-semibold text-[#1E1D1B]">
                          {ms.focus}
                        </div>
                        <p className="text-[11.5px] text-[#5C574F] leading-relaxed">{ms.note}</p>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Near-Term Advice */}
              <section className="rounded-xl bg-[#FCFBF8] border border-[#E4DDD0] p-4 space-y-1.5">
                <div className="text-xs font-serif font-semibold text-[#1E1D1B]">
                  {ui.adviceTitle}
                </div>
                <p className="text-xs sm:text-[13px] text-[#4A463F] leading-relaxed">
                  {activeReport.nearTermAdvice}
                </p>
              </section>

              {/* High-Ticket VIP Upsell Bridge (Full Deduction to 1v1 Master Reading) */}
              <section className="rounded-xl bg-[#1E1D1B] text-[#FCFBF8] p-5 space-y-3 no-print">
                <div className="space-y-1">
                  <div className="text-[11px] tracking-[0.12em] text-[#E5B3A9] font-medium">
                    {ui.upsellTitle}
                  </div>
                  <p className="text-xs text-[#DDD6C9] leading-relaxed">
                    {activeReport.upsellHook}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleUpgradeBooking}
                  className="h-10 px-4 rounded-xl bg-[#B25749] hover:bg-[#9C493C] text-[#FCFBF8] text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <span>{ui.upsellBtn}</span>
                </button>
              </section>
            </div>
          </article>
        </div>
      </div>

      {/* Standard Photo Example Lightbox Modal */}
      {guideLightboxOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#1E1D1B]/65 backdrop-blur-xs flex items-center justify-center p-4 no-print"
          onClick={() => setGuideLightboxOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label={ui.guideTitle}
        >
          <div
            className="w-full max-w-md bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="text-sm font-serif font-semibold text-[#1E1D1B]">
                {ui.guideTitle}
              </div>
              <button
                type="button"
                onClick={() => setGuideLightboxOpen(false)}
                className="p-1.5 rounded-lg text-[#6A655D] hover:text-[#1E1D1B] hover:bg-[#F3EFE7] cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative rounded-xl overflow-hidden border border-[#DDD4C5] bg-[#F4EFE6]">
              <img
                src={palmExampleGuideImg}
                alt="Standard compliant palm photo example"
                className="w-full h-auto object-cover"
              />
              <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1E1D1B]/72 via-[#1E1D1B]/25 to-transparent px-3 py-2 text-xs font-medium text-[#FCFBF8] text-center">
                {ui.guideSampleCaption}
              </span>
            </div>

            <div className="rounded-xl bg-[#F4EFE6]/90 border border-[#E5DDD0] px-3.5 py-3 space-y-1.5 text-xs text-[#4A463F] leading-relaxed">
              <div className="font-serif font-semibold text-[#1E1D1B]">
                {ui.handGuideTitle}
              </div>
              <p>• {ui.handGuideRight}</p>
              <p>• {ui.handGuideLeft}</p>
              <p className="pt-1 border-t border-[#E6DFD2] text-[11px] text-[#7A7367]">
                {ui.handGuideTip}
              </p>
            </div>

            <ul className="space-y-1.5 text-xs text-[#3F3C36] leading-relaxed">
              {ui.guideDos.map((tip, i) => (
                <li key={i} className="flex items-start gap-2">
                  <Check className="w-3.5 h-3.5 text-[#2E7D5B] shrink-0 mt-0.5" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>

            <p className="text-[11px] text-[#8C6459] leading-relaxed border-t border-[#EDE7DC] pt-2.5">
              {ui.guideDonts}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
