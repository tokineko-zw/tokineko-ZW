import type { Lang } from './i18n';
import { japanese } from './readingLocale';

export type ShenShaCategory = 'noble' | 'talent' | 'charm' | 'special' | 'trial';
export type ShenShaPolarity = 'ji' | 'neutral' | 'sha';

export interface ShenShaMeta {
  id: string;
  cn: string;
  tw: string;
  ja: string;
  category: ShenShaCategory;
  polarity: ShenShaPolarity;
  core?: boolean;
  summary: string;
  source: string;
  formula: string;
}

export interface ExtendedShenShaContext {
  yearGan: string;
  yearZhi: string;
  monthGan: string;
  monthZhi: string;
  dayGan: string;
  dayZhi: string;
  timeGan: string;
  timeZhi: string;
  gender: 'male' | 'female';
  yearNaYin?: string;
  yearXunKong?: string;
  dayXunKong?: string;
  lang: Lang;
  unknownTime?: boolean;
}

export interface PillarShenShaItem {
  id: string;
  name: string;
  category: ShenShaCategory;
  polarity: ShenShaPolarity;
  core: boolean;
}

export interface ChartShenShaSummaryItem {
  id: string;
  name: string;
  category: ShenShaCategory;
  polarity: ShenShaPolarity;
  core: boolean;
  count: number;
  pillars: string[];
  summary: string;
  source: string;
  formula: string;
}

// Traditional conversion helper for zh-CN vs zh-TW prose
const S2T_CHAR: Record<string, string> = {
  贵: '貴', 华: '華', 盖: '蓋', 极: '極', 学: '學', 国: '國', 驿: '驛', 马: '馬',
  鸾: '鸞', 冲: '沖', 会: '會', 阴: '陰', 阳: '陽', 处: '處', 实: '實', 关: '關',
  系: '係', 经: '經', 论: '論', 说: '說', 为: '為', 与: '與', 于: '於', 则: '則',
  当: '當', 应: '應', 变: '變', 动: '動', 静: '靜', 独: '獨', 领: '領', 导: '導',
  统: '統', 筹: '籌', 决: '決', 断: '斷', 节: '節', 进: '進', 顺: '順', 逆: '逆',
  数: '數', 岁: '歲', 历: '曆', 盘: '盤', 宫: '宮', 藏: '藏', 纳: '納', 长: '長',
  带: '帶', 临: '臨', 绝: '絕', 养: '養', 职: '職', 业: '業', 专: '專', 艺: '藝',
  术: '術', 审: '審', 灵: '靈', 温: '溫', 润: '潤', 诚: '誠', 宽: '寬', 泽: '澤',
  灾: '災', 难: '難', 转: '轉', 机: '機', 缘: '緣', 庆: '慶', 欢: '歡', 丰: '豐',
  积: '積', 稳: '穩', 刚: '剛', 锋: '鋒', 锐: '銳', 护: '護', 显: '顯', 达: '達',
  誉: '譽', 权: '權', 势: '勢', 驾: '駕', 驭: '馭', 凭: '憑', 证: '證', 舆: '輿',
  车: '車', 辅: '輔', 并: '並', 击: '擊', 杂: '雜', 余: '餘', 开: '開', 启: '啟',
  征: '徵', 汇: '彙', 总: '總', 纲: '綱', 枢: '樞', 纽: '紐', 亲: '親', 属: '屬',
  远: '遠', 异: '異', 乡: '鄉', 迁: '遷', 飞: '飛', 跃: '躍', 读: '讀', 书: '書',
  笔: '筆', 试: '試', 场: '場', 门: '門', 户: '戶', 头: '頭', 剑: '劍', 财: '財',
  杀: '殺', 伤: '傷', 禄: '祿', 体: '體', 气: '氣', 运: '運', 时: '時', 罗: '羅',
  网: '網', 丧: '喪', 悬: '懸', 针: '針', 脚: '腳', 词: '詞', 馆: '館', 厨: '廚',
  医: '醫', 凤: '鳳', 阁: '閣', 龙: '龍', 艳: '艷', 墙: '牆', 滚: '滾', 错: '錯',
  恶: '惡', 败: '敗', 丑: '丑', 废: '廢', 铁: '鐵', 扫: '掃', 绞: '絞', 耗: '耗',
  吊: '吊', 陷: '陷', 截: '截', 隔: '隔', 碎: '碎', 隐: '隱', 护佑: '護佑', 补: '補',
  强: '強', 压: '壓', 释: '釋', 对: '對', 参: '參', 观: '觀', 点: '點', 评: '評',
  结: '結', 构: '構', 资: '資', 条: '條', 规: '規', 范: '範', 围: '圍', 态: '態',
  来: '來', 里: '裡', 们: '們', 还: '還', 没: '沒', 个: '個', 这: '這', 样: '樣',
  发: '發', 现: '現', 创: '創', 筑: '築', 质: '質', 从: '從', 优: '優', 细: '細',
  腻: '膩', 觉: '覺', 爱: '愛', 恋: '戀', 侣: '侶', 双: '雙', 单: '單', 义: '義',
  礼: '禮', 将: '將', 帅: '帥', 军: '軍', 阵: '陣', 严: '嚴', 谨: '謹', 谦: '謙',
  虚: '虛', 节律: '節律', 见: '見', 易: '易', 较: '較', 际: '際', 轻: '輕', 获: '獲',
  帮: '幫', 助: '助', 逢: '逢', 凶: '凶', 化: '化', 吉: '吉', 离: '離', 扰: '擾',
  险: '險', 损: '損', 阻: '阻', 滞: '滯', 护持: '護持', 贵气: '貴氣', 执: '執', 韧: '韌',
  财库: '財庫', 仓: '倉', 储: '儲', 丰盈: '豐盈', 荣: '榮', 寿: '壽', 健: '健', 康: '康',
  药: '藥', 疗: '療', 愈: '癒', 诗: '詩', 赋: '賦', 艺文: '藝文', 辞: '辭', 辩: '辯',
  驰: '馳', 骋: '騁', 奔: '奔', 波: '波', 荡: '蕩', 缠: '纏', 绵: '綿', 绊: '絆',
  折: '折', 腾: '騰', 夹: '夾', 暗: '暗', 拱: '拱', 魁: '魁', 罡: '罡',
};

function toTW(text: string): string {
  return text
    .split('')
    .map((ch) => S2T_CHAR[ch] || ch)
    .join('');
}

/**
 * Complete Catalog of 108 Authentic Classical BaZi ShenSha (《三命通会》《渊海子平》《星平会海》)
 */
export const SHENSHA_CATALOG: ShenShaMeta[] = [
  // ==========================================
  // 一、贵人吉神类 (28 星)
  // ==========================================
  {
    id: 'tianyi',
    cn: '天乙贵人',
    tw: '天乙貴人',
    ja: '天乙貴人',
    category: 'noble',
    polarity: 'ji',
    core: true,
    summary: '众神之首、吉星之冠。主仁慈聪敏、人缘极佳，遇困境与关键转折常得长辈或贵人暗中提携，逢凶化吉。',
    source: '《三命通会·论天乙贵人》',
    formula: '甲戊庚牛羊，乙己鼠猴乡，丙丁猪鸡位，壬癸兔蛇藏，六辛逢马虎（以日干/年干查地支）。',
  },
  {
    id: 'taiji',
    cn: '太极贵人',
    tw: '太極貴人',
    ja: '太極貴人',
    category: 'noble',
    polarity: 'ji',
    core: true,
    summary: '主悟性通透、好学深思，对哲学、心理学、传统文化与规律洞察有天然灵气，做事有始有终。',
    source: '《三命通会·论太极贵人》',
    formula: '甲乙生人子午中，丙丁鸡兔定亨通，戊己两干临四季，庚辛寅亥禄丰隆，壬癸巳申偏喜美。',
  },
  {
    id: 'tiande',
    cn: '天德贵人',
    tw: '天德貴人',
    ja: '天徳貴人',
    category: 'noble',
    polarity: 'ji',
    core: true,
    summary: '天地德秀之气，主心地仁厚、福泽深长，一生多能避开无妄消耗，危机之时自有转机化解。',
    source: '《渊海子平·论天月二德》',
    formula: '正丁二申宫，三壬四辛同，五亥六甲上，七癸八寅逢，九丙十居乙，子巳丑庚中（以月支查四柱干支）。',
  },
  {
    id: 'yuede',
    cn: '月德贵人',
    tw: '月德貴人',
    ja: '月徳貴人',
    category: 'noble',
    polarity: 'ji',
    core: true,
    summary: '太阴仁德之星，主宽容大度、温润有礼、人望甚佳，与天德并见称「天月二德」，解厄之力倍增。',
    source: '《三命通会·论月德贵人》',
    formula: '寅午戌月见丙，申子辰月见壬，亥卯未月见甲，巳酉丑月见庚（以月支查四柱天干）。',
  },
  {
    id: 'tiandehe',
    cn: '天德合',
    tw: '天德合',
    ja: '天徳合',
    category: 'noble',
    polarity: 'ji',
    summary: '与天德相合之干支，主暗中护佑与合作贵人，虽不如天德显赫，却常在人际协作中带来顺水推舟之福。',
    source: '《三命通会·论天德合》',
    formula: '以月支所对应天德干支的五合或六合求之（如寅月天德丁，丁壬合，见壬即天德合）。',
  },
  {
    id: 'yuedehe',
    cn: '月德合',
    tw: '月德合',
    ja: '月徳合',
    category: 'noble',
    polarity: 'ji',
    summary: '与月德天干相合之星，主亲和包容、善解人意，能化干戈为玉帛，利团队协作与家宅安宁。',
    source: '《三命通会·论月德合》',
    formula: '寅午戌月见辛，申子辰月见丁，亥卯未月见己，巳酉丑月见乙。',
  },
  {
    id: 'tianguan',
    cn: '天官贵人',
    tw: '天官貴人',
    ja: '天官貴人',
    category: 'noble',
    polarity: 'ji',
    core: true,
    summary: '主官禄晋升、职级顺遂与公信力，行事有章法，易获上位者器重与大平台背书。',
    source: '《三命通会·论天官贵人》',
    formula: '甲未乙辰丙巳丁酉戊戌己卯庚亥辛申壬寅癸午（以日干/年干查地支）。',
  },
  {
    id: 'fuxing',
    cn: '福星贵人',
    tw: '福星貴人',
    ja: '福星貴人',
    category: 'noble',
    polarity: 'ji',
    core: true,
    summary: '主平安知足、衣食丰足与生活舒心，一生少大起大落之惊涛，越放松专注越有小确幸相伴。',
    source: '《三命通会·论福星贵人》',
    formula: '甲丙相邀入虎乡（寅子），更游鼠穴最高强；戊猴己未丁宜亥，乙癸逢牛卯禄昌，庚赶马头辛到巳，唯有龙吟壬水乡。',
  },
  {
    id: 'wenchang',
    cn: '文昌贵人',
    tw: '文昌貴人',
    ja: '文昌貴人',
    category: 'noble',
    polarity: 'ji',
    core: true,
    summary: '主聪明伶俐、文思敏捷、举一反三，利学业考试、文案创作、策划表达与专业进阶。',
    source: '《三命通会·论食神文昌》',
    formula: '甲乙巳午报君知，丙戊申宫丁己鸡，庚猪辛鼠壬逢虎，癸人见卯入云梯。',
  },
  {
    id: 'guoyin',
    cn: '国印贵人',
    tw: '國印貴人',
    ja: '国印貴人',
    category: 'noble',
    polarity: 'ji',
    core: true,
    summary: '古指掌印凭信，现代主个人信誉、专业资质、管理权限与守诺可靠，适合掌舵核心业务。',
    source: '《渊海子平·论国印贵人》',
    formula: '甲见戌，乙见亥，丙戊见丑，丁己见寅，庚见辰，辛见巳，壬见未，癸见申。',
  },
  {
    id: 'dexiu',
    cn: '德秀贵人',
    tw: '德秀貴人',
    ja: '徳秀貴人',
    category: 'noble',
    polarity: 'ji',
    core: true,
    summary: '主气质清雅、言谈温润、德才兼备，赋性聪明而有书卷气，遇难常能以仁德化解。',
    source: '《三命通会·论德秀贵人》',
    formula: '寅午戌月丙丁为德、戊癸为秀；申子辰月壬癸戊己为德、丙辛甲己为秀；巳酉丑月庚辛为德、乙庚为秀；亥卯未月甲乙为德、丁壬为秀。',
  },
  {
    id: 'ciguan',
    cn: '词馆',
    tw: '詞館',
    ja: '詞館',
    category: 'noble',
    polarity: 'ji',
    summary: '古指翰林词臣之署，主口才文采兼备、擅长学术研究、演讲教学与高密度知识输出。',
    source: '《三命通会·论学堂词馆》',
    formula: '以年干或日干纳音五行临官禄地查之（金见壬申、木见庚寅、水见癸亥、火见乙巳、土见丁巳，亦通十干临官干支）。',
  },
  {
    id: 'xuetang',
    cn: '十干学堂',
    tw: '十干學堂',
    ja: '十干学堂',
    category: 'noble',
    polarity: 'ji',
    core: true,
    summary: '取天干五行长生之地，主求知若渴、学习吸收力强，适合深耕高壁垒专业与终身进修。',
    source: '《三命通会·论学堂》',
    formula: '甲亥、乙午、丙寅、丁酉、戊寅、己酉、庚巳、辛子、壬申、癸卯。',
  },
  {
    id: 'lushen',
    cn: '禄神',
    tw: '祿神',
    ja: '禄神',
    category: 'noble',
    polarity: 'ji',
    core: true,
    summary: '日干临官旺地，主衣食丰足、自力更生与务实生财底气，最怕受重冲或落空亡。',
    source: '《渊海子平·论禄》',
    formula: '甲禄在寅，乙禄在卯，丙戊禄在巳，丁己禄在午，庚禄在申，辛禄在酉，壬禄在亥，癸禄在子。',
  },
  {
    id: 'jinyu',
    cn: '金舆',
    tw: '金輿',
    ja: '金輿',
    category: 'noble',
    polarity: 'ji',
    core: true,
    summary: '古指君王华车，主生活体面有品味、出入安稳、易享配偶或家庭资源滋养。',
    source: '《三命通会·论金舆》',
    formula: '禄前二位即是金舆：甲辰、乙巳、丙戊未、丁己申、庚戌、辛亥、壬丑、癸寅。',
  },
  {
    id: 'tianchu',
    cn: '天厨贵人',
    tw: '天廚貴人',
    ja: '天厨貴人',
    category: 'noble',
    polarity: 'ji',
    summary: '主口福极佳、衣食无忧、懂得享受美食与生活美学，亦利餐饮、款待、生活消费相关领域。',
    source: '《三命通会·论天厨贵人》',
    formula: '丙干见巳、丁干见午、戊干见申、己干见酉、庚干见亥、辛干见子、壬干见寅、癸干见卯、甲见巳、乙见午（食神禄地）。',
  },
  {
    id: 'tianshe',
    cn: '天赦',
    tw: '天赦',
    ja: '天赦',
    category: 'noble',
    polarity: 'ji',
    core: true,
    summary: '皇天赦过之大吉星，主心宽体胖、遇难呈祥，凡有官非波折或困顿，皆易获宽宥与生机。',
    source: '《协纪辨方书·天赦》',
    formula: '春戊寅（寅卯辰月见戊寅日），夏甲午（巳午未月见甲午日），秋戊申（申酉戌月见戊申日），冬甲子（亥子丑月见甲子日）。',
  },
  {
    id: 'sanqi_tian',
    cn: '天上三奇',
    tw: '天上三奇',
    ja: '天上三奇',
    category: 'noble',
    polarity: 'ji',
    core: true,
    summary: '甲戊庚顺排三干齐聚之稀世奇格，主胸襟宏阔、视野超前、才华卓绝，易在时代浪潮中独树一帜。',
    source: '《三命通会·论三奇贵人》',
    formula: '四柱天干顺见「甲、戊、庚」（年月日或月日时顺布）。',
  },
  {
    id: 'sanqi_di',
    cn: '地下三奇',
    tw: '地下三奇',
    ja: '地下三奇',
    category: 'noble',
    polarity: 'ji',
    core: true,
    summary: '乙丙丁顺排三干齐聚之灵秀奇格，主文采风流、创意澎湃、灵感敏锐，自带出众审美与表达天赋。',
    source: '《三命通会·论三奇贵人》',
    formula: '四柱天干顺见「乙、丙、丁」（年月日或月日时顺布）。',
  },
  {
    id: 'sanqi_ren',
    cn: '人中三奇',
    tw: '人中三奇',
    ja: '人中三奇',
    category: 'noble',
    polarity: 'ji',
    core: true,
    summary: '壬癸辛顺排三干齐聚之奇格，主深谋远虑、智识超群、通达人情世故，善以柔克刚。',
    source: '《三命通会·论三奇贵人》',
    formula: '四柱天干顺见「壬、癸、辛」（年月日或月日时顺布）。',
  },
  {
    id: 'tianyi_doc',
    cn: '天医',
    tw: '天醫',
    ja: '天医',
    category: 'noble',
    polarity: 'ji',
    core: true,
    summary: '掌管医药、疗愈、身心调养与玄学洞察，带此星者若走医疗、心理、健康、命理领域往往颇具天赋。',
    source: '《三命通会·论天医》',
    formula: '月支退后一位即是天医（如寅月见丑、卯月见寅，依十二支逆推一位）。',
  },
  {
    id: 'jiedu',
    cn: '节度贵人',
    tw: '節度貴人',
    ja: '節度貴人',
    category: 'noble',
    polarity: 'ji',
    summary: '主掌权节制、处事有度、信守规章，在大型机构或关键项目中容易担任把关核心。',
    source: '《星平会海》',
    formula: '甲见巳、乙见午、丙见申、丁见酉、戊见申、己见酉、庚见亥、辛见子、壬见寅、癸见卯之贵格参看（或禄后一位合印）。',
  },
  {
    id: 'jinshen_ji',
    cn: '进神',
    tw: '進神',
    ja: '進神',
    category: 'noble',
    polarity: 'ji',
    summary: '主锐意进取、步伐向前、事业逐级攀升，不甘停滞于舒适区，行旺运则跃迁极快。',
    source: '《三命通会·论进神》',
    formula: '日柱或时柱见甲子、甲午、己卯、己酉四柱之一。',
  },
  {
    id: 'tianfu',
    cn: '天福贵人',
    tw: '天福貴人',
    ja: '天福貴人',
    category: 'noble',
    polarity: 'ji',
    summary: '主福寿绵长、处世厚道、常有意外喜讯与安稳后福，心态从容不易焦虑。',
    source: '《星平会海》',
    formula: '甲见酉、乙见申、丙见子、丁见亥、戊见卯、己见寅、庚见午、辛见巳、壬见午、癸见巳（以年/日干查支）。',
  },
  {
    id: 'tiancai',
    cn: '天财星',
    tw: '天財星',
    ja: '天財星',
    category: 'noble',
    polarity: 'ji',
    summary: '主财路灵活、商业嗅觉敏锐，懂得借势生财与经营副业资产，财运来源多元。',
    source: '《神峰通考》',
    formula: '甲乙见辰戌、丙丁见申酉、戊己见亥子、庚辛见寅卯、壬癸见巳午（以日干见正偏财旺库）。',
  },
  {
    id: 'tianen',
    cn: '天恩',
    tw: '天恩',
    ja: '天恩',
    category: 'noble',
    polarity: 'ji',
    summary: '主承蒙长辈恩泽、体制照顾或时代红利，容易在重要节点获得政策、家庭或贵人扶持。',
    source: '《协纪辨方书》',
    formula: '日柱见甲子、乙丑、丙寅、丁卯、戊辰、己卯、庚辰、辛巳、壬午、癸未、己酉、庚戌、辛亥、壬子、癸丑。',
  },
  {
    id: 'longde',
    cn: '龙德',
    tw: '龍德',
    ja: '龍徳',
    category: 'noble',
    polarity: 'ji',
    summary: '岁神大吉星之一，主逢凶化吉、化解口舌小人、贵人扶危，在流年大运遇之尤主转危为安。',
    source: '《协纪辨方书·龙德》',
    formula: '以太岁（年支）顺数第八位（如子年见未、丑年见申）。',
  },
  {
    id: 'fengge',
    cn: '凤阁',
    tw: '鳳閣',
    ja: '鳳閣',
    category: 'noble',
    polarity: 'ji',
    summary: '主仪表雅致、审美格调高、重视居住环境与品质，利艺术设计、时尚建筑与文雅行业。',
    source: '《星平会海》',
    formula: '以年支逆数一位对照地支（子见戌、丑见酉、寅见申、卯见未、辰见午、巳见巳、午见辰、未见卯、申见寅、酉见丑、戌见子、亥见亥）。',
  },

  // ==========================================
  // 二、才华官禄类 (20 星)
  // ==========================================
  {
    id: 'huagai',
    cn: '华盖',
    tw: '華蓋',
    ja: '華蓋',
    category: 'talent',
    polarity: 'neutral',
    core: true,
    summary: '古称帝王华美车盖，主高敏审美、艺术才情、精神独立与清雅气度；重见者（双重/三重/四重）往往具备极深的内在精神世界与非凡悟性。',
    source: '《三命通会·论华盖》',
    formula: '寅午戌见戌，亥卯未见未，申子辰见辰，巳酉丑见丑（以年支/日支查余支）。',
  },
  {
    id: 'jiangxing',
    cn: '将星',
    tw: '將星',
    ja: '将星',
    category: 'talent',
    polarity: 'ji',
    core: true,
    summary: '如中军帅旗，主统筹魄力、临危不乱、自带团队凝聚力与担当气场，喜与官印同柱。',
    source: '《古歌·论将星》',
    formula: '寅午戌见午，巳酉丑见酉，申子辰见子，亥卯未见卯（以年支/日支查余支）。',
  },
  {
    id: 'dizuo',
    cn: '帝座',
    tw: '帝座',
    ja: '帝座',
    category: 'talent',
    polarity: 'ji',
    core: true,
    summary: '日主帝旺尊贵之位，主气度雍容、自尊自强、不甘人后，具备独立掌舵与核心主见。',
    source: '《渊海子平》',
    formula: '日干临帝旺之地支（甲卯、乙寅、丙午、丁巳、戊午、己巳、庚酉、辛申、壬子、癸亥）。',
  },
  {
    id: 'yima',
    cn: '驿马',
    tw: '驛馬',
    ja: '駅馬',
    category: 'talent',
    polarity: 'neutral',
    core: true,
    summary: '主流动迁移、出差远行、跨境发展与敏捷应变，动中生财、越跨界越易打开大格局。',
    source: '《三命通会·论驿马》',
    formula: '申子辰马在寅，寅午戌马在申，巳酉丑马在亥，亥卯未马在巳（以年支/日支查余支）。',
  },
  {
    id: 'yangren',
    cn: '羊刃',
    tw: '羊刃',
    ja: '羊刃',
    category: 'talent',
    polarity: 'sha',
    core: true,
    summary: '阳干极旺锋芒之地，主果敢刚毅、执行力极强、抗压能扛事；若缺制化则易急躁冲动，见七杀配刃称「羊刃驾杀」反成大器。',
    source: '《三命通会·论羊刃》',
    formula: '甲刃在卯，丙戊刃在午，庚刃在酉，壬刃在子（五阳干禄前一位）。',
  },
  {
    id: 'feiren',
    cn: '飞刃',
    tw: '飛刃',
    ja: '飛刃',
    category: 'talent',
    polarity: 'sha',
    summary: '羊刃对冲之位，主爆发力与突然变动，行事雷厉风行，同时提醒注意交通安全、情绪收放与人际碰撞。',
    source: '《三命通会·论飞刃》',
    formula: '羊刃之六冲支：甲见酉、丙戊见子、庚见卯、壬见午。',
  },
  {
    id: 'kuigang',
    cn: '魁罡',
    tw: '魁罡',
    ja: '魁罡',
    category: 'talent',
    polarity: 'neutral',
    core: true,
    summary: '刚烈果决之尊贵奇星，主聪明绝顶、赏罚分明、极具领导魄力与抗压骨气，不喜刑冲破害。',
    source: '《渊海子平·论魁罡》',
    formula: '日柱或四柱见庚辰、庚戌、壬辰、戊戌（以日柱最重，他柱重见称叠魁罡）。',
  },
  {
    id: 'jinshen',
    cn: '金神',
    tw: '金神',
    ja: '金神',
    category: 'talent',
    polarity: 'neutral',
    core: true,
    summary: '刚锐精明之奇格，主才智锋锐、不屈不挠，喜入火乡炼而成器（古云「金神入火乡，富贵天下响」）。',
    source: '《三命通会·论金神》',
    formula: '日柱或时柱见乙丑、己巳、癸酉三柱之一。',
  },
  {
    id: 'gonglu',
    cn: '拱禄',
    tw: '拱祿',
    ja: '拱禄',
    category: 'talent',
    polarity: 'ji',
    core: true,
    summary: '日时二支虚拱日主禄神而不填实，主暗藏大福、不显山露水却能稳聚厚实资源。',
    source: '《三命通会·论拱禄格》',
    formula: '癸亥日癸丑时（拱子）、癸丑日癸亥时（拱子）、丁巳日丁未时（拱午）、己未日己巳时（拱午）、戊辰日戊午时（拱巳）。',
  },
  {
    id: 'anlu',
    cn: '暗禄',
    tw: '暗祿',
    ja: '暗禄',
    category: 'talent',
    polarity: 'ji',
    summary: '与日主禄神六合之地支，主暗财、隐性福利与意想不到的资源回流，常有绝处逢生之喜。',
    source: '《三命通会·论暗禄》',
    formula: '禄神六合支：甲见亥、乙见戌、丙戊见申、丁己见未、庚见巳、辛见辰、壬见寅、癸见丑。',
  },
  {
    id: 'jialu',
    cn: '夹禄',
    tw: '夾祿',
    ja: '夾禄',
    category: 'talent',
    polarity: 'ji',
    summary: '四柱地支前后夹住日主禄神，主财禄有靠、虽未明现却常受左右护持与人脉托举。',
    source: '《星平会海》',
    formula: '四柱地支同时具备禄神前一位与后一位（如甲禄在寅，局中见丑与卯夹寅）。',
  },
  {
    id: 'luma_tongxiang',
    cn: '禄马同乡',
    tw: '祿馬同鄉',
    ja: '禄馬同郷',
    category: 'talent',
    polarity: 'ji',
    core: true,
    summary: '同柱兼见禄神与驿马（或官财得马），主行动生财、异地发迹、仕途商路皆易乘风而起。',
    source: '《渊海子平》',
    formula: '同一柱中同时触发禄神与驿马。',
  },
  {
    id: 'luma_jiaochi',
    cn: '禄马交驰',
    tw: '祿馬交馳',
    ja: '禄馬交馳',
    category: 'talent',
    polarity: 'ji',
    core: true,
    summary: '局中既有禄神坐镇、又有驿马奔腾，主守成与开拓兼得，事业财源源源流动。',
    source: '《三命通会》',
    formula: '原局四柱同时见禄神与驿马二星。',
  },
  {
    id: 'kejia',
    cn: '科甲星',
    tw: '科甲星',
    ja: '科甲星',
    category: 'talent',
    polarity: 'ji',
    summary: '主考运亨通、职称认证顺遂，擅长体系化答辩、学术竞赛与权威资格考核。',
    source: '《星平会海》',
    formula: '原局同见文昌贵人与十干学堂，或文昌配印星坐实。',
  },
  {
    id: 'mochi',
    cn: '墨池',
    tw: '墨池',
    ja: '墨池',
    category: 'talent',
    polarity: 'ji',
    summary: '文人雅士之笔墨清气，主字画文章、编纂策划、内容创作与艺术鉴赏力出众。',
    source: '《命理约言》',
    formula: '以年/日支三合见文昌或癸水坐金水之地（申子辰见癸、亥卯未见乙、寅午戌见丁、巳酉丑见辛）。',
  },
  {
    id: 'yutang',
    cn: '玉堂',
    tw: '玉堂',
    ja: '玉堂',
    category: 'talent',
    polarity: 'ji',
    summary: '古称翰林玉堂，主儒雅温润、举止得体、善与贤达往来，有清贵书香之气。',
    source: '《星平会海》',
    formula: '日干阳贵与阴贵互见（甲戊庚丑未并见、乙己子申并见、丙丁亥酉并见、壬癸卯巳并见、辛午寅并见）。',
  },
  {
    id: 'longchi',
    cn: '龙池',
    tw: '龍池',
    ja: '龍池',
    category: 'talent',
    polarity: 'ji',
    summary: '主听觉审美细腻、音乐音律与空间美学感出众，性情清雅而重精神质感。',
    source: '《星平会海》',
    formula: '由辰宫顺数至年支对应之支（子见辰、丑见巳、寅见午、卯见未、辰见申、巳见酉、午见戌、未见亥、申见子、酉见丑、戌见寅、亥见卯）。',
  },
  {
    id: 'tianyin',
    cn: '天印',
    tw: '天印',
    ja: '天印',
    category: 'talent',
    polarity: 'ji',
    summary: '主天然权威感与诚信背书，易获机构委任、项目签字权或领域内专业话语权。',
    source: '《玉照定真经》',
    formula: '年支或日支墓库逢印星透干，或国印与天官同现于局中。',
  },
  {
    id: 'suide',
    cn: '岁德',
    tw: '歲德',
    ja: '歳徳',
    category: 'talent',
    polarity: 'ji',
    summary: '岁君布德之星，主承接年度大势福气、温和化解岁运冲克，行事易得天时之便。',
    source: '《协纪辨方书·岁德》',
    formula: '阳年取本干、阴年取五合阳干（甲己年见甲，乙庚年见庚，丙辛年见丙，丁壬年见壬，戊癸年见戊）。',
  },
  {
    id: 'wenqu',
    cn: '文曲星',
    tw: '文曲星',
    ja: '文曲星',
    category: 'talent',
    polarity: 'ji',
    summary: '主巧思机辩、口才灵动、审美时尚，擅长创意表达、影视设计、媒体传播与跨界创新。',
    source: '《渊海子平》',
    formula: '与文昌相对之灵动文星：甲见亥、乙见戌、丙见申、丁见未、戊见巳、己见辰、庚见寅、辛见丑、壬见亥、癸见酉。',
  },

  // ==========================================
  // 三、桃花情缘类 (16 星)
  // ==========================================
  {
    id: 'taohua',
    cn: '桃花',
    tw: '桃花',
    ja: '咸池',
    category: 'charm',
    polarity: 'neutral',
    core: true,
    summary: '又称咸池，主气质魅力、艺术审美、好人缘与情感吸引力，在内容创作与社交场合尤具感染力。',
    source: '《三命通会·论咸池》',
    formula: '申子辰在酉，寅午戌在卯，巳酉丑在午，亥卯未在子（以年支/日支查余支）。',
  },
  {
    id: 'hongluan',
    cn: '红鸾',
    tw: '紅鸞',
    ja: '紅鸞',
    category: 'charm',
    polarity: 'ji',
    core: true,
    summary: '传统吉曜，主正缘良配、喜庆佳音、温厚真挚的情感关系与家宅欢欣。',
    source: '《渊海子平·论红鸾天喜》',
    formula: '红鸾由卯逆行十二支：子见卯、丑见寅、寅见丑、卯见子、辰见亥、巳见戌、午见酉、未见申、申见未、酉见午、戌见巳、亥见辰。',
  },
  {
    id: 'tianxi',
    cn: '天喜',
    tw: '天喜',
    ja: '天喜',
    category: 'charm',
    polarity: 'ji',
    core: true,
    summary: '红鸾对宫之吉星，主喜事临门、笑容有感染力、人际友善及家庭添喜。',
    source: '《渊海子平·论红鸾天喜》',
    formula: '红鸾对冲之支即为天喜（子见酉、丑见申、寅见未、卯见午、辰见巳、巳见辰、午见卯、未见寅、申见丑、酉见子、戌见亥、亥见戌）。',
  },
  {
    id: 'hongyan',
    cn: '红艳煞',
    tw: '紅艷煞',
    ja: '紅艶殺',
    category: 'charm',
    polarity: 'neutral',
    core: true,
    summary: '主外在辨识度与浪漫多情气质，情感细腻而富艺术表现力，需注意情感边界与理性取舍。',
    source: '《三命通会·论红艳》',
    formula: '多情多欲少人知，六丙逢寅辛见鸡，癸临申上丁见未，眉开眼笑乐嘻嘻；甲乙午申庚见戌，世间只是众人妻；戊己怕辰壬怕子，禄马相逢作路妓（现代解为高魅力与浪漫体质）。',
  },
  {
    id: 'liuxia',
    cn: '流霞',
    tw: '流霞',
    ja: '流霞',
    category: 'charm',
    polarity: 'sha',
    summary: '古指血光与情绪波澜，现代亦提醒注意作息调养、出行安全及情绪高敏感期的自我保护。',
    source: '《渊海子平·论流霞》',
    formula: '甲鸡乙犬丙羊加，丁是猴乡戊见蛇，己马庚龙辛逐兔，壬猪癸虎是流霞。',
  },
  {
    id: 'qiangnei_taohua',
    cn: '墙内桃花',
    tw: '牆內桃花',
    ja: '牆内桃花',
    category: 'charm',
    polarity: 'ji',
    summary: '桃花落于年柱或月柱，主气质温婉得体、夫妻感情融洽、家庭氛围浪漫有情调。',
    source: '《三命通会》',
    formula: '年柱或月柱地支见咸池桃花。',
  },
  {
    id: 'qiangwai_taohua',
    cn: '墙外桃花',
    tw: '牆外桃花',
    ja: '牆外桃花',
    category: 'charm',
    polarity: 'neutral',
    summary: '桃花落于日柱或时柱，主外缘活跃、公众吸引力强，极利自媒体、品牌公关与艺术表现，感情重坦诚守界。',
    source: '《三命通会》',
    formula: '日柱或时柱地支见咸池桃花。',
  },
  {
    id: 'muyu_taohua',
    cn: '沐浴桃花',
    tw: '沐浴桃花',
    ja: '沐浴桃花',
    category: 'charm',
    polarity: 'neutral',
    summary: '日坐沐浴或沐浴与桃花同柱，主风雅爱美、审美敏锐、情绪鲜活，重仪式感与精致生活。',
    source: '《三命通会》',
    formula: '单柱同时满足十二长生「沐浴」且见咸池桃花。',
  },
  {
    id: 'gunlang_taohua',
    cn: '滚浪桃花',
    tw: '滾浪桃花',
    ja: '滾浪桃花',
    category: 'charm',
    polarity: 'sha',
    summary: '天干相合且地支相刑又带桃花，主情感张力强、爱恨分明，宜在关系中保持清醒节奏与边界感。',
    source: '《星平会海》',
    formula: '丙子日辛卯时或辛卯日丙子时等天干五合、地支子卯相刑带桃花组合。',
  },
  {
    id: 'bianye_taohua',
    cn: '遍野桃花',
    tw: '遍野桃花',
    ja: '遍野桃花',
    category: 'charm',
    polarity: 'neutral',
    core: true,
    summary: '子午卯酉四正桃花位齐聚三至四柱，主极强大众魅力与舞台光环，天生自带目光焦点。',
    source: '《三命通会》',
    formula: '四柱地支有三柱及以上落于子、午、卯、酉四正位。',
  },
  {
    id: 'yinyang_chacuo',
    cn: '阴阳差错',
    tw: '陰陽差錯',
    ja: '陰陽差錯',
    category: 'charm',
    polarity: 'sha',
    core: true,
    summary: '主亲密关系与姻亲沟通中容易因节奏、表达错位而产生误解，宜多换位沟通、慢热稳进。',
    source: '《三命通会·论阴阳差错》',
    formula: '日柱见丙子、丁丑、戊寅、辛卯、壬辰、癸巳、丙午、丁未、戊申、辛酉、壬戌、癸亥十二日。',
  },
  {
    id: 'guluan',
    cn: '孤鸾煞',
    tw: '孤鸞煞',
    ja: '孤鸞殺',
    category: 'charm',
    polarity: 'sha',
    core: true,
    summary: '古称「木火逢蛇大不祥」等八日，主感情标准高、精神独立、宁缺毋滥，适合寻找思想同频的伴侣。',
    source: '《渊海子平·论孤鸾煞》',
    formula: '日柱见乙巳、丁巳、辛亥、戊申、甲寅、戊午、壬子、丙午八日之一。',
  },
  {
    id: 'guchen',
    cn: '孤辰',
    tw: '孤辰',
    ja: '孤辰',
    category: 'charm',
    polarity: 'sha',
    core: true,
    summary: '主性情独立、清冷自持、享受独处空间，外热内冷不易轻易交心，独立工作能力极强。',
    source: '《三命通会·论孤辰寡宿》',
    formula: '亥子丑人见寅，寅卯辰人见巳，巳午未人见申，申酉戌人见亥（以年支查余支）。',
  },
  {
    id: 'guasu',
    cn: '寡宿',
    tw: '寡宿',
    ja: '寡宿',
    category: 'charm',
    polarity: 'sha',
    core: true,
    summary: '主内心细腻敏感、独立克制，习惯自我消化情绪，在亲密关系中更需要安全感与私人呼吸空间。',
    source: '《三命通会·论孤辰寡宿》',
    formula: '亥子丑人见戌，寅卯辰人见丑，巳午未人见辰，申酉戌人见未（以年支查余支）。',
  },
  {
    id: 'taohua_ren',
    cn: '桃花带刃',
    tw: '桃花帶刃',
    ja: '桃花帯刃',
    category: 'charm',
    polarity: 'neutral',
    summary: '魅力与锋芒并存，个性飒爽鲜明、敢爱敢恨，在竞争激烈的创意或演艺领域辨识度极高。',
    source: '《星平会海》',
    formula: '同柱兼见咸池桃花与羊刃。',
  },
  {
    id: 'luoxing_taohua',
    cn: '倒插桃花',
    tw: '倒插桃花',
    ja: '倒挿桃花',
    category: 'charm',
    polarity: 'neutral',
    summary: '日支反见年支之桃花，或年柱带日支之桃花，主早年人缘出众、长辈缘佳，自带清新灵动之气。',
    source: '《命理探源》',
    formula: '以日支查桃花落在年支上。',
  },

  // ==========================================
  // 四、日柱专神与特殊干支类 (20 星)
  // ==========================================
  {
    id: 'shie_dabai',
    cn: '十恶大败',
    tw: '十惡大敗',
    ja: '十悪大敗',
    category: 'special',
    polarity: 'sha',
    core: true,
    summary: '古指花钱爽快、不擅精打细算守财，现代提醒养成预算与资产配置习惯，若局中财官有情反主敢于投资成事。',
    source: '《渊海子平·论十恶大败》',
    formula: '日柱见甲辰、乙巳、丙申、丁亥、戊戌、己丑、庚辰、辛巳、壬申、癸亥十日。',
  },
  {
    id: 'liuxiu',
    cn: '六秀日',
    tw: '六秀日',
    ja: '六秀日',
    category: 'special',
    polarity: 'ji',
    core: true,
    summary: '天赋聪颖、仪表清秀、多才多艺之六大吉日，主悟性高、审美佳、易得人喜爱。',
    source: '《三命通会·论六秀》',
    formula: '日柱见丙午、丁未、戊子、戊午、己丑、己未六日之一。',
  },
  {
    id: 'shiling',
    cn: '十灵日',
    tw: '十靈日',
    ja: '十霊日',
    category: 'special',
    polarity: 'ji',
    core: true,
    summary: '主灵性极高、直觉敏锐、审美出众，对文学艺术、心理洞察与传统文化有天然领悟力。',
    source: '《三命通会·论十灵》',
    formula: '日柱见甲辰、乙亥、丙辰、丁酉、戊午、庚戌、庚寅、辛亥、壬寅、癸未十日。',
  },
  {
    id: 'bazhuan',
    cn: '八专日',
    tw: '八專日',
    ja: '八専日',
    category: 'special',
    polarity: 'neutral',
    summary: '干支同气专旺之日，主精力充沛、意志坚定、专注力强，情感与行事皆重直觉与投入度。',
    source: '《三命通会·论八专》',
    formula: '日柱见甲寅、乙卯、丁未、戊戌、己未、庚申、辛酉、癸丑八日。',
  },
  {
    id: 'jiuchou',
    cn: '九丑日',
    tw: '九醜日',
    ja: '九醜日',
    category: 'special',
    polarity: 'neutral',
    summary: '非指容貌，古称其人多有才华魅力、情感故事丰富，唯须爱惜羽毛、谨防流言蜚语与冲动抉择。',
    source: '《三命通会·论九丑》',
    formula: '日柱见丁酉、戊子、戊午、己卯、己酉、辛卯、辛酉、壬子、壬午九日。',
  },
  {
    id: 'sifei',
    cn: '四废日',
    tw: '四廢日',
    ja: '四廃日',
    category: 'special',
    polarity: 'sha',
    summary: '日柱逢当令失气之候，主早期容易犹豫拖延、精力分散，需靠后天规律作息与贵人印星扶助方能稳健成事。',
    source: '《三命通会·论四废》',
    formula: '春庚申辛酉、夏壬子癸亥、秋甲寅乙卯、冬丙午丁巳日生。',
  },
  {
    id: 'tianluo',
    cn: '天罗',
    tw: '天羅',
    ja: '天羅',
    category: 'special',
    polarity: 'sha',
    core: true,
    summary: '戌亥为天门罗网，主思虑较深、阶段性受困于条框或合约细节，遇天月二德可自然化解。',
    source: '《三命通会·论天罗地网》',
    formula: '年支或日支见戌而余支见亥，或见亥而余支见戌（火命人最重，男命尤忌天罗）。',
  },
  {
    id: 'diwang',
    cn: '地网',
    tw: '地網',
    ja: '地網',
    category: 'special',
    polarity: 'sha',
    core: true,
    summary: '辰巳为地户之网，主情绪缠绕或环境牵绊，提醒遇事切忌钻牛角尖，借外部视角即可破局。',
    source: '《三命通会·论天罗地网》',
    formula: '年支或日支见辰而余支见巳，或见巳而余支见辰（水土命人最重，女命尤忌地网）。',
  },
  {
    id: 'tiesaozhou',
    cn: '铁扫帚',
    tw: '鐵掃帚',
    ja: '鉄掃帚',
    category: 'special',
    polarity: 'sha',
    summary: '古传耗财之星，提醒重视财务留存与契约审核；现代亦主敢于破旧立新、不守陈规。',
    source: '《星平会海》',
    formula: '申子辰年男正月女十二月、亥卯未年男二月女八月、寅午戌年男四月女七月、巳酉丑年男六月女九月（以年支查月支）。',
  },
  {
    id: 'jiaosha',
    cn: '绞煞',
    tw: '絞煞',
    ja: '絞殺',
    category: 'special',
    polarity: 'sha',
    summary: '主暗中纠葛、口舌缠绕或协作阻滞，签合同与人际表态宜留痕清晰，忌模棱两可。',
    source: '《三命通会·论勾绞煞》',
    formula: '阳男阴女命前三位为勾、命后三位为绞；阴男阳女命前三位为绞、命后三位为勾（以年支起算）。',
  },
  {
    id: 'gousha',
    cn: '勾煞',
    tw: '勾煞',
    ja: '勾殺',
    category: 'special',
    polarity: 'sha',
    summary: '与绞煞成对，主牵连扯皮、思绪反复或合作磨合成本偏高，贵在当断则断。',
    source: '《三命通会·论勾绞煞》',
    formula: '阳男阴女年支顺数第三位为勾；阴男阳女年支逆数第三位为勾。',
  },
  {
    id: 'tongzi',
    cn: '童子煞',
    tw: '童子煞',
    ja: '童子殺',
    category: 'special',
    polarity: 'neutral',
    core: true,
    summary: '主外貌显年轻、内心纯真敏感、极具灵性与精神洁癖，对俗世功利淡然，适合文化艺术与身心探索。',
    source: '民间命诀《童子歌》',
    formula: '春秋寅子贵，冬夏卯未辰（以月令查日时支）；金木马卯合，水火鸡犬多，土命逢辰巳（以年纳音查日时支）。',
  },
  {
    id: 'yuanchen',
    cn: '元辰',
    tw: '元辰',
    ja: '元辰',
    category: 'special',
    polarity: 'sha',
    core: true,
    summary: '又称大耗，主思虑多变、偶有精力内耗或意外开支，保持生活秩序与储蓄缓冲即可稳妥化解。',
    source: '《三命通会·论元辰》',
    formula: '阳男阴女冲前一位，阴男阳女冲后一位（以年支查余支，如甲子男冲午之前位未为元辰）。',
  },
  {
    id: 'sangmen',
    cn: '丧门',
    tw: '喪門',
    ja: '喪門',
    category: 'special',
    polarity: 'sha',
    summary: '岁煞之一，主感性多愁、对家宅与长辈健康格外关切，流年遇之宜多陪伴家人、注重休养。',
    source: '《三命通会·论丧门吊客》',
    formula: '年支顺数前二位即是丧门（如子年见寅、丑年见卯）。',
  },
  {
    id: 'diaoke',
    cn: '吊客',
    tw: '弔客',
    ja: '弔客',
    category: 'special',
    polarity: 'sha',
    summary: '与丧门对映，主情绪易受外界消息牵动，流年逢之宜少涉是非场合、稳守身心能量。',
    source: '《三命通会·论丧门吊客》',
    formula: '年支逆数后二位即是吊客（如子年见戌、丑年见亥）。',
  },
  {
    id: 'pima',
    cn: '披麻',
    tw: '披麻',
    ja: '披麻',
    category: 'special',
    polarity: 'sha',
    summary: '主情感负担偏重、易为家事操劳，提醒学会分担与适时求助，莫独自扛压。',
    source: '《协纪辨方书》',
    formula: '年支逆数后三位（如子年见酉、丑年见戌）。',
  },
  {
    id: 'baihu',
    cn: '白虎',
    tw: '白虎',
    ja: '白虎',
    category: 'special',
    polarity: 'sha',
    summary: '主性格刚强果敢、办事雷厉，唯流年冲克时须留意意外擦伤、运动防护与沟通火气。',
    source: '《协纪辨方书·白虎》',
    formula: '年支顺数第九位（如子年见申、丑年见酉）。',
  },
  {
    id: 'xueren',
    cn: '血刃',
    tw: '血刃',
    ja: '血刃',
    category: 'special',
    polarity: 'sha',
    summary: '主锐利敏锐与外科/技术实操天赋，同时提醒日常注意锐器防护、体检与健康保养。',
    source: '《协纪辨方书·血刃》',
    formula: '寅月丑、卯月未、辰月寅、巳月申、午月卯、未月酉、申月辰、酉月戌、戌月巳、亥月亥、子月午、丑月子（以月支查支）。',
  },
  {
    id: 'xuezhi',
    cn: '血支',
    tw: '血支',
    ja: '血支',
    category: 'special',
    polarity: 'sha',
    summary: '与血刃同参，主气血循环与体力恢复节奏，宜规律睡眠、避免过度透支体力。',
    source: '《协纪辨方书》',
    formula: '月支逆退一位（与天医同位而凶吉异用，无吉神护时主留意气血养护）。',
  },
  {
    id: 'feilian',
    cn: '飞廉',
    tw: '飛廉',
    ja: '飛廉',
    category: 'special',
    polarity: 'sha',
    summary: '古称大杀，主行动力快、节奏紧凑，唯须防人际突发口舌或急躁行事带来小损。',
    source: '《三命通会·论飞廉》',
    formula: '子见申、丑见酉、寅见戌、卯见巳、辰见午、巳见未、午见寅、未见卯、申见辰、酉见亥、戌见子、亥见丑。',
  },

  // ==========================================
  // 五、岁运与制化星煞类 (24 星)
  // ==========================================
  {
    id: 'jiesha',
    cn: '劫煞',
    tw: '劫煞',
    ja: '劫殺',
    category: 'trial',
    polarity: 'sha',
    core: true,
    summary: '主竞争突袭、节奏骤变与压力考验；若为喜用或有贵人制化，反主临机果断、绝处翻盘之大才。',
    source: '《三命通会·论劫煞》',
    formula: '申子辰见巳，亥卯未见申，寅午戌见亥，巳酉丑见寅（以年支/日支查余支）。',
  },
  {
    id: 'wangshen',
    cn: '亡神',
    tw: '亡神',
    ja: '亡神',
    category: 'trial',
    polarity: 'sha',
    core: true,
    summary: '主城府深沉、思虑周密、谋略洞察力强；若为忌且无制，则易精神紧绷、多疑劳心。',
    source: '《三命通会·论亡神》',
    formula: '寅午戌见巳，亥卯未见寅，巳酉丑见申，申子辰见亥（以年支/日支查余支）。',
  },
  {
    id: 'zaisha',
    cn: '灾煞',
    tw: '災煞',
    ja: '災殺',
    category: 'trial',
    polarity: 'sha',
    core: true,
    summary: '又称白虎煞，位居将星对冲，主风浪考验与竞争压力；若得印星福德化解，反主大将担当之权。',
    source: '《三命通会·论灾煞》',
    formula: '申子辰见午，亥卯未见酉，寅午戌见子，巳酉丑见卯（将星对冲支）。',
  },
  {
    id: 'suisha',
    cn: '岁煞',
    tw: '歲煞',
    ja: '歳殺',
    category: 'trial',
    polarity: 'sha',
    summary: '三煞之一，主阶段性计划受阻或推进放缓，遇之宜稳扎稳打、忌冒进动土大改。',
    source: '《协纪辨方书》',
    formula: '申子辰见未，寅午戌见丑，巳酉丑见辰，亥卯未见戌（库位后冲）。',
  },
  {
    id: 'suipo',
    cn: '岁破',
    tw: '歲破',
    ja: '歳破',
    category: 'trial',
    polarity: 'sha',
    summary: '与太岁（年支）六冲之地支，主变动突破、不破不立，宜顺势革新而非硬扛冲突。',
    source: '《协纪辨方书·岁破》',
    formula: '年支之六冲支（子午、丑未、寅申、卯酉、辰戌、巳亥）。',
  },
  {
    id: 'guanfu',
    cn: '官符',
    tw: '官符',
    ja: '官符',
    category: 'trial',
    polarity: 'sha',
    summary: '主文书合约、合规条款与制度压力，职场与商业往来务必细审条款、谨守合规底线。',
    source: '《协纪辨方书》',
    formula: '年支顺数第五位（如子年见辰、丑年见巳）。',
  },
  {
    id: 'bingfu',
    cn: '病符',
    tw: '病符',
    ja: '病符',
    category: 'trial',
    polarity: 'sha',
    summary: '主身体疲倦或免疫力波动的温馨提示，流年遇之最宜规律体检、早睡养生。',
    source: '《协纪辨方书》',
    formula: '年支逆数一位（如子年见亥、丑年见子）。',
  },
  {
    id: 'sifu',
    cn: '死符',
    tw: '死符',
    ja: '死符',
    category: 'trial',
    polarity: 'sha',
    summary: '与小耗同宫，主项目收尾、旧事清零与精气神消耗，宜断舍离无效社交、蓄力待发。',
    source: '《协纪辨方书》',
    formula: '年支顺数第六位（如子年见巳、丑年见午）。',
  },
  {
    id: 'wugui',
    cn: '五鬼',
    tw: '五鬼',
    ja: '五鬼',
    category: 'trial',
    polarity: 'sha',
    summary: '主敏锐直觉但也易多思疑虑、遇小人流言，行事光明磊落、远离八卦圈层即可自安。',
    source: '《协纪辨方书》',
    formula: '年支顺数第五位（同官符宫位，侧重人际暗耗与心念杂扰）。',
  },
  {
    id: 'xiaohao',
    cn: '小耗',
    tw: '小耗',
    ja: '小耗',
    category: 'trial',
    polarity: 'sha',
    summary: '主零碎消费、计划外小额支出或物品遗失，适当做定投储蓄可化耗为积。',
    source: '《协纪辨方书》',
    formula: '年支顺数第六位（与死符同宫）。',
  },
  {
    id: 'pitou',
    cn: '披头',
    tw: '披頭',
    ja: '披頭',
    category: 'trial',
    polarity: 'sha',
    summary: '主操心琐务、容易为亲友或旧事挂怀，提醒保持情绪边界、及时疏解压力。',
    source: '《星平会海》',
    formula: '年支顺数第三位对照丧门系统（子见辰、丑见卯、寅见寅、卯见丑、辰见子、巳见亥、午见戌、未见酉、申见申、酉见未、戌见午、亥见巳）。',
  },
  {
    id: 'liue',
    cn: '六厄',
    tw: '六厄',
    ja: '六厄',
    category: 'trial',
    polarity: 'sha',
    summary: '三合五行死地，主怀才不遇之感或阶段性蛰伏期，最宜借此时段默默沉淀作品与实力。',
    source: '《三命通会·论六厄》',
    formula: '申子辰见卯，亥卯未见午，寅午戌见酉，巳酉丑见子（桃花对冲位）。',
  },
  {
    id: 'xunkong',
    cn: '空亡',
    tw: '空亡',
    ja: '空亡',
    category: 'trial',
    polarity: 'neutral',
    core: true,
    summary: '六十甲子十干配十二支所余二空位。吉星落空减力、凶煞落空反能减凶，亦主洒脱淡泊与玄学慧根。',
    source: '《三命通会·论空亡》',
    formula: '以日柱或年柱所在旬推空亡二支，余柱见之即落空亡。',
  },
  {
    id: 'jielu_kongwang',
    cn: '截路空亡',
    tw: '截路空亡',
    ja: '截路空亡',
    category: 'trial',
    polarity: 'sha',
    summary: '时柱落于日干壬癸水旺截路之位，主出行计划或临门一脚偶有波折，行事宜预留备选方案。',
    source: '《三命通会·论截路空亡》',
    formula: '甲己见申酉、乙庚见午未、丙辛见辰巳、丁壬见寅卯、戊癸见子丑（以日干查时支）。',
  },
  {
    id: 'gejiao',
    cn: '隔角煞',
    tw: '隔角煞',
    ja: '隔角殺',
    category: 'trial',
    polarity: 'sha',
    summary: '日时二支相隔一位，主早晚心境反差、行事独立带棱角，在需要坚持原则的岗位上反能守正不阿。',
    source: '《三命通会·论隔角》',
    formula: '日支与时支在十二地支序中恰好相隔一位（如子日寅时、丑日卯时等）。',
  },
  {
    id: 'posui',
    cn: '破碎煞',
    tw: '破碎煞',
    ja: '破碎殺',
    category: 'trial',
    polarity: 'sha',
    summary: '主完美主义或计划易被打断重来，适合拆解大目标为小里程碑，化整为零稳步落地。',
    source: '《协纪辨方书》',
    formula: '子午卯酉见巳，寅申巳亥见酉，辰戌丑未见丑（以年支查余支）。',
  },
  {
    id: 'xuanzhen',
    cn: '悬针煞',
    tw: '懸針煞',
    ja: '懸針殺',
    category: 'special',
    polarity: 'neutral',
    summary: '干支字形垂直如针（甲、辛、卯、午、申），主目光锐利、细致严谨，适合精密技术、医疗、审计与手艺领域。',
    source: '《星平会海》',
    formula: '柱中天干见甲、辛，或地支见卯、午、申且多柱叠加。',
  },
  {
    id: 'pingtou',
    cn: '平头煞',
    tw: '平頭煞',
    ja: '平頭殺',
    category: 'special',
    polarity: 'neutral',
    summary: '干支字形平首（甲、丙、丁、壬、子、辰），主条理清晰、守序端正，做事重规范与逻辑结构。',
    source: '《星平会海》',
    formula: '柱中见甲、丙、丁、壬与子、辰组合。',
  },
  {
    id: 'qujiao',
    cn: '曲脚煞',
    tw: '曲腳煞',
    ja: '曲脚殺',
    category: 'special',
    polarity: 'neutral',
    summary: '干支字形含曲勾（乙、己、巳、亥），主身段柔软、懂迂回变通，日常宜注意足踝与膝盖保暖。',
    source: '《星平会海》',
    formula: '柱中见乙、己、巳、亥。',
  },
  {
    id: 'tiangou',
    cn: '天狗',
    tw: '天狗',
    ja: '天狗',
    category: 'trial',
    polarity: 'sha',
    summary: '岁煞之一，主出行差旅偶有延误或微小磕碰，流年见之宜从容安排行程、平安第一。',
    source: '《协纪辨方书·天狗》',
    formula: '年支顺数第十一位（即年支后退二位之对宫，如子年见戌前一位即戌？传统口诀：子见戌、丑见亥，顺行十二支）。',
  },
  {
    id: 'fuchen',
    cn: '浮沉煞',
    tw: '浮沉煞',
    ja: '浮沈殺',
    category: 'trial',
    polarity: 'sha',
    summary: '主情绪或境遇起伏如水波，水边出行注意安全；亦主适应风浪后韧性极强。',
    source: '《三命通会》',
    formula: '以年柱丙丁壬癸见亥子丑水旺，或申子辰见辰、亥卯未见未遇冲（传统以水旺失堤论）。',
  },
  {
    id: 'tunxian',
    cn: '吞陷煞',
    tw: '吞陷煞',
    ja: '吞陥殺',
    category: 'trial',
    polarity: 'sha',
    summary: '主合作易被他人抢功或资源被暗中稀释，重要成果宜及时署名确权、明晰权责。',
    source: '《星平会海》',
    formula: '猪犬羊逢虎必伤（亥戌未见寅），猴蛇鸡见犬（申巳酉见戌），鼠牛逢马（子丑见午），兔龙遇蛇（卯辰见巳）。',
  },
  {
    id: 'taohuajie',
    cn: '桃花劫',
    tw: '桃花劫',
    ja: '桃花劫',
    category: 'trial',
    polarity: 'sha',
    summary: '桃花与劫煞同柱相逢，主感情与金钱不宜混为一谈，交友恋爱宜慢察人品、守好底线。',
    source: '《命理探源》',
    formula: '同柱兼见咸池桃花与劫煞。',
  },
  {
    id: 'bangzhang',
    cn: '棒杖煞',
    tw: '棒杖煞',
    ja: '棒杖殺',
    category: 'trial',
    polarity: 'sha',
    summary: '主性情耿直、敢言直言，容易因锋芒外露招致摩擦，懂得圆融表达则化阻力为助力。',
    source: '《三命通会》',
    formula: '月支见寅申巳亥四孟且与日时形成相刑相冲组合。',
  },
  // ==========================================
  // 六、经典增补神煞（补足至 108 星煞全谱）
  // ==========================================
  {
    id: 'tianguan_he',
    cn: '官贵学馆',
    tw: '官貴學館',
    ja: '官貴学館',
    category: 'noble',
    polarity: 'ji',
    summary: '官星与学堂并曜，主学历与仕途相辅相成，利考公、晋升、研究机构与名校深造。',
    source: '《三命通会》',
    formula: '原局同见天官贵人与十干学堂。',
  },
  {
    id: 'tianluo_jie',
    cn: '解神',
    tw: '解神',
    ja: '解神',
    category: 'noble',
    polarity: 'ji',
    core: true,
    summary: '逢凶化吉、消灾解厄之柔和吉星，常能在局面僵持或误会升级前悄然疏通。',
    source: '《协纪辨方书·解神》',
    formula: '正二月见申，三四月见戌，五六月见子，七八月见寅，九十月见辰，十一十二月见午（以月支查地支）。',
  },
  {
    id: 'yuekong',
    cn: '月空',
    tw: '月空',
    ja: '月空',
    category: 'noble',
    polarity: 'ji',
    summary: '月德对冲之天干，古称「能解百煞、利呈文谋事」，主化解烦恼与虚惊一场。',
    source: '《协纪辨方书·月空》',
    formula: '寅午戌月见壬，申子辰月见丙，亥卯未月见庚，巳酉丑月见甲。',
  },
  {
    id: 'santai',
    cn: '三台',
    tw: '三台',
    ja: '三台',
    category: 'talent',
    polarity: 'ji',
    summary: '主步步高升、位阶稳进，利于系统化晋升、行业影响力拓展与公众声誉积累。',
    source: '《星平会海》',
    formula: '依月支顺推辰位所临之支（子月辰、丑月巳…循环顺行）。',
  },
  {
    id: 'bazuo',
    cn: '八座',
    tw: '八座',
    ja: '八座',
    category: 'talent',
    polarity: 'ji',
    summary: '与三台呼应，主名望端重、人际体面、易得同侪推举与核心席位。',
    source: '《星平会海》',
    formula: '依月支逆推戌位所临之支（子月戌、丑月酉…循环逆行）。',
  },
  {
    id: 'tiancai_gui',
    cn: '天喜合贵',
    tw: '天喜合貴',
    ja: '天喜合貴',
    category: 'noble',
    polarity: 'ji',
    summary: '同柱见天乙贵人与天喜/红鸾，主良缘带贵、人际喜气洋洋，常因好人缘开启新机会。',
    source: '《命理探源》',
    formula: '同柱兼见天乙贵人与红鸾或天喜。',
  },
  {
    id: 'shigan_dalu',
    cn: '专禄日',
    tw: '專祿日',
    ja: '専禄日',
    category: 'talent',
    polarity: 'ji',
    core: true,
    summary: '日干自坐本禄（甲寅、乙卯、庚申、辛酉），主根基深厚、自立自强、凭真本事安身立命。',
    source: '《三命通会·论日禄归时》',
    formula: '日柱为甲寅、乙卯、庚申、辛酉四日之一。',
  },
  {
    id: 'rilu_guishi',
    cn: '日禄归时',
    tw: '日祿歸時',
    ja: '日禄帰時',
    category: 'talent',
    polarity: 'ji',
    core: true,
    summary: '日主禄神落于时柱，古称大贵之格，主中晚年根基丰厚、越老越稳、作品与福禄兼收。',
    source: '《渊海子平·论日禄归时格》',
    formula: '日干之禄神恰好落在时支。',
  },
  {
    id: 'jin_feng',
    cn: '金匮',
    tw: '金匱',
    ja: '金匱',
    category: 'noble',
    polarity: 'ji',
    summary: '古称财帛宝匮，主善于聚财储蓄、资产稳健增值，对家庭财富规划有天然定力。',
    source: '《协纪辨方书》',
    formula: '与将星同宫（申子辰见子、寅午戌见午、巳酉丑见酉、亥卯未见卯），主聚财护库。',
  },
  {
    id: 'jiang_yin',
    cn: '将印同宫',
    tw: '將印同宮',
    ja: '将印同宮',
    category: 'talent',
    polarity: 'ji',
    summary: '将星与国印或正印同柱，主名正言顺掌实权，既有统筹气度又有制度与信任托底。',
    source: '《渊海子平》',
    formula: '同柱兼见将星与国印贵人（或天官贵人）。',
  },
  {
    id: 'tianyi_fuxing',
    cn: '贵福同临',
    tw: '貴福同臨',
    ja: '貴福同臨',
    category: 'noble',
    polarity: 'ji',
    summary: '天乙贵人与福星贵人齐落一柱，主福气与贵人并至，逢关键节点多得顺遂加持。',
    source: '《星平会海》',
    formula: '同柱同时触发天乙贵人与福星贵人。',
  },
  {
    id: 'yuede_tiande',
    cn: '二德扶身',
    tw: '二德扶身',
    ja: '二徳扶身',
    category: 'noble',
    polarity: 'ji',
    core: true,
    summary: '天德贵人与月德贵人同现于原局，古称「天月二德扶身，一生安泰无虞」，解厄增福之力极强。',
    source: '《三命通会·论天月二德》',
    formula: '原局四柱同时见天德贵人与月德贵人。',
  },
];

export const SHENSHA_BY_ID: Record<string, ShenShaMeta> = SHENSHA_CATALOG.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<string, ShenShaMeta>
);

export const SHENSHA_BY_NAME: Record<string, ShenShaMeta> = SHENSHA_CATALOG.reduce(
  (acc, item) => {
    acc[item.cn] = item;
    acc[item.tw] = item;
    acc[item.ja] = item;
    return acc;
  },
  {} as Record<string, ShenShaMeta>
);

export function getShenShaName(id: string, lang: Lang): string {
  const m = SHENSHA_BY_ID[id];
  if (!m) return id;
  if (lang === 'ja-JP') return m.ja;
  if (lang === 'zh-TW') return m.tw;
  return m.cn;
}

export function getShenShaLocalizedDesc(meta: ShenShaMeta, lang: Lang): {
  name: string;
  summary: string;
  source: string;
  formula: string;
} {
  if (lang === 'zh-TW') {
    return {
      name: meta.tw,
      summary: toTW(meta.summary),
      source: toTW(meta.source),
      formula: toTW(meta.formula),
    };
  }
  if (lang === 'ja-JP') {
    const ja = japanese().SHENSHA_JA_MAP[meta.id];
    if (ja) {
      return {
        name: meta.ja,
        summary: ja.summary,
        source: ja.source,
        formula: ja.formula,
      };
    }
    return {
      name: meta.ja,
      summary: toTW(meta.summary),
      source: toTW(meta.source),
      formula: toTW(meta.formula),
    };
  }
  return {
    name: meta.cn,
    summary: meta.summary,
    source: meta.source,
    formula: meta.formula,
  };
}

// ==========================================
// Classical Lookup Tables (100% Deterministic)
// ==========================================
const ZHI_SEQ = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'] as const;
const YANG_GANS = new Set(['甲', '丙', '戊', '庚', '壬']);

const TIAN_YI: Record<string, string[]> = {
  甲: ['丑', '未'], 戊: ['丑', '未'], 庚: ['丑', '未'],
  乙: ['子', '申'], 己: ['子', '申'],
  丙: ['亥', '酉'], 丁: ['亥', '酉'],
  壬: ['卯', '巳'], 癸: ['卯', '巳'],
  辛: ['午', '寅'],
};
const TAI_JI: Record<string, string[]> = {
  甲: ['子', '午'], 乙: ['子', '午'],
  丙: ['卯', '酉'], 丁: ['卯', '酉'],
  戊: ['辰', '戌', '丑', '未'], 己: ['辰', '戌', '丑', '未'],
  庚: ['寅', '亥'], 辛: ['寅', '亥'],
  壬: ['巳', '申'], 癸: ['巳', '申'],
};
const TIAN_DE_BY_MONTH: Record<string, string> = {
  寅: '丁', 卯: '申', 辰: '壬', 巳: '辛', 午: '亥', 未: '甲',
  申: '癸', 酉: '寅', 戌: '丙', 亥: '乙', 子: '巳', 丑: '庚',
};
const TIAN_DE_HE_BY_MONTH: Record<string, string> = {
  寅: '壬', 卯: '巳', 辰: '丁', 巳: '丙', 午: '寅', 未: '己',
  申: '戊', 酉: '亥', 戌: '辛', 亥: '庚', 子: '申', 丑: '乙',
};
const TIAN_GUAN: Record<string, string> = {
  甲: '未', 乙: '辰', 丙: '巳', 丁: '酉', 戊: '戌',
  己: '卯', 庚: '亥', 辛: '申', 壬: '寅', 癸: '午',
};
const FU_XING: Record<string, string[]> = {
  甲: ['寅', '子'], 丙: ['寅', '子'],
  乙: ['丑', '卯'], 癸: ['丑', '卯'],
  丁: ['亥'], 戊: ['申'], 己: ['未'], 庚: ['午'], 辛: ['巳'], 壬: ['辰'],
};
const WEN_CHANG: Record<string, string> = {
  甲: '巳', 乙: '午', 丙: '申', 丁: '酉', 戊: '申',
  己: '酉', 庚: '亥', 辛: '子', 壬: '寅', 癸: '卯',
};
const GUO_YIN: Record<string, string> = {
  甲: '戌', 乙: '亥', 丙: '丑', 丁: '寅', 戊: '丑',
  己: '寅', 庚: '辰', 辛: '巳', 壬: '未', 癸: '申',
};
const XUE_TANG: Record<string, string> = {
  甲: '亥', 乙: '午', 丙: '寅', 丁: '酉', 戊: '寅',
  己: '酉', 庚: '巳', 辛: '子', 壬: '申', 癸: '卯',
};
const LU_SHEN: Record<string, string> = {
  甲: '寅', 乙: '卯', 丙: '巳', 丁: '午', 戊: '巳',
  己: '午', 庚: '申', 辛: '酉', 壬: '亥', 癸: '子',
};
const AN_LU: Record<string, string> = {
  甲: '亥', 乙: '戌', 丙: '申', 丁: '未', 戊: '申',
  己: '未', 庚: '巳', 辛: '辰', 壬: '寅', 癸: '丑',
};
const JIN_YU: Record<string, string> = {
  甲: '辰', 乙: '巳', 丙: '未', 丁: '申', 戊: '未',
  己: '申', 庚: '戌', 辛: '亥', 壬: '丑', 癸: '寅',
};
const DI_ZUO: Record<string, string> = {
  甲: '卯', 乙: '寅', 丙: '午', 丁: '巳', 戊: '午',
  己: '巳', 庚: '酉', 辛: '申', 壬: '子', 癸: '亥',
};
const YANG_REN: Record<string, string> = {
  甲: '卯', 丙: '午', 戊: '午', 庚: '酉', 壬: '子',
};
const FEI_REN: Record<string, string> = {
  甲: '酉', 丙: '子', 戊: '子', 庚: '卯', 壬: '午',
};
const TIAN_CHU: Record<string, string> = {
  甲: '巳', 乙: '午', 丙: '巳', 丁: '午', 戊: '申',
  己: '酉', 庚: '亥', 辛: '子', 壬: '寅', 癸: '卯',
};
const TIAN_FU: Record<string, string> = {
  甲: '酉', 乙: '申', 丙: '子', 丁: '亥', 戊: '卯',
  己: '寅', 庚: '午', 辛: '巳', 壬: '午', 癸: '巳',
};
const WEN_QU: Record<string, string> = {
  甲: '亥', 乙: '戌', 丙: '申', 丁: '未', 戊: '巳',
  己: '辰', 庚: '寅', 辛: '丑', 壬: '亥', 癸: '酉',
};
const HONG_LUAN: Record<string, string> = {
  子: '卯', 丑: '寅', 寅: '丑', 卯: '子', 辰: '亥', 巳: '戌',
  午: '酉', 未: '申', 申: '未', 酉: '午', 戌: '巳', 亥: '辰',
};
const TIAN_XI: Record<string, string> = {
  子: '酉', 丑: '申', 寅: '未', 卯: '午', 辰: '巳', 巳: '辰',
  午: '卯', 未: '寅', 申: '丑', 酉: '子', 戌: '亥', 亥: '戌',
};
const HONG_YAN: Record<string, string[]> = {
  甲: ['午'], 乙: ['午', '申'], 丙: ['寅'], 丁: ['未'],
  戊: ['辰'], 己: ['辰'], 庚: ['戌'], 辛: ['酉'], 壬: ['子'], 癸: ['申'],
};
const LIU_XIA: Record<string, string> = {
  甲: '酉', 乙: '戌', 丙: '未', 丁: '申', 戊: '巳',
  己: '午', 庚: '辰', 辛: '卯', 壬: '亥', 癸: '寅',
};
const XUE_REN_BY_MONTH: Record<string, string> = {
  寅: '丑', 卯: '未', 辰: '寅', 巳: '申', 午: '卯', 未: '酉',
  申: '辰', 酉: '戌', 戌: '巳', 亥: '亥', 子: '午', 丑: '子',
};
const FEI_LIAN: Record<string, string> = {
  子: '申', 丑: '酉', 寅: '戌', 卯: '巳', 辰: '午', 巳: '未',
  午: '寅', 未: '卯', 申: '辰', 酉: '亥', 戌: '子', 亥: '丑',
};
const JIE_LU_BY_DAY_GAN: Record<string, string[]> = {
  甲: ['申', '酉'], 己: ['申', '酉'],
  乙: ['午', '未'], 庚: ['午', '未'],
  丙: ['辰', '巳'], 辛: ['辰', '巳'],
  丁: ['寅', '卯'], 壬: ['寅', '卯'],
  戊: ['子', '丑'], 癸: ['子', '丑'],
};
const JIE_SHEN_BY_MONTH: Record<string, string> = {
  寅: '申', 卯: '申', 辰: '戌', 巳: '戌', 午: '子', 未: '子',
  申: '寅', 酉: '寅', 戌: '辰', 亥: '辰', 子: '午', 丑: '午',
};
const MUYU_ZHI: Record<string, string> = {
  甲: '子', 乙: '巳', 丙: '卯', 丁: '申', 戊: '卯',
  己: '申', 庚: '午', 辛: '亥', 壬: '酉', 癸: '寅',
};
const KUIGANG_SET = new Set(['庚辰', '庚戌', '壬辰', '戊戌']);
const JINSHEN_SET = new Set(['乙丑', '己巳', '癸酉']);
const JINSHEN_JI_SET = new Set(['甲子', '甲午', '己卯', '己酉']);
const SHIE_SET = new Set(['甲辰', '乙巳', '丙申', '丁亥', '戊戌', '己丑', '庚辰', '辛巳', '壬申', '癸亥']);
const LIUXIU_SET = new Set(['丙午', '丁未', '戊子', '戊午', '己丑', '己未']);
const SHILING_SET = new Set(['甲辰', '乙亥', '丙辰', '丁酉', '戊午', '庚戌', '庚寅', '辛亥', '壬寅', '癸未']);
const BAZHUAN_SET = new Set(['甲寅', '乙卯', '丁未', '戊戌', '己未', '庚申', '辛酉', '癸丑']);
const JIUCHOU_SET = new Set(['丁酉', '戊子', '戊午', '己卯', '己酉', '辛卯', '辛酉', '壬子', '壬午']);
const GULUAN_SET = new Set(['乙巳', '丁巳', '辛亥', '戊申', '甲寅', '戊午', '壬子', '丙午']);
const YINYANG_CHACUO_SET = new Set([
  '丙子', '丁丑', '戊寅', '辛卯', '壬辰', '癸巳',
  '丙午', '丁未', '戊申', '辛酉', '壬戌', '癸亥',
]);
const TIANEN_SET = new Set([
  '甲子', '乙丑', '丙寅', '丁卯', '戊辰',
  '己卯', '庚辰', '辛巳', '壬午', '癸未',
  '己酉', '庚戌', '辛亥', '壬子', '癸丑',
]);
const ZHUANLU_SET = new Set(['甲寅', '乙卯', '庚申', '辛酉']);

function zhiShift(zhi: string, delta: number): string {
  const idx = ZHI_SEQ.indexOf(zhi as (typeof ZHI_SEQ)[number]);
  if (idx < 0) return '';
  return ZHI_SEQ[(idx + delta + 120) % 12];
}

function getSanHeGroup(zhi: string): 'water' | 'fire' | 'wood' | 'metal' | null {
  if ('申子辰'.includes(zhi)) return 'water';
  if ('寅午戌'.includes(zhi)) return 'fire';
  if ('亥卯未'.includes(zhi)) return 'wood';
  if ('巳酉丑'.includes(zhi)) return 'metal';
  return null;
}

/**
 * Evaluate ALL 108 classical ShenSha on a specific column (年/月/日/時/胎/命/身/大運/流年/流月).
 * `pillarRole`: 'year' | 'month' | 'day' | 'time' | 'extra' | 'transit'
 */
export function computeColumnShenSha(
  gan: string,
  zhi: string,
  ctx: ExtendedShenShaContext,
  pillarRole: 'year' | 'month' | 'day' | 'time' | 'extra' | 'transit' = 'extra'
): PillarShenShaItem[] {
  const { yearGan, yearZhi, monthZhi, dayGan, dayZhi, gender, yearNaYin, yearXunKong, dayXunKong, lang } = ctx;
  const ids = new Set<string>();
  const gz = `${gan}${zhi}`;
  const isYangYear = YANG_GANS.has(yearGan);
  const isForwardGender = (isYangYear && gender === 'male') || (!isYangYear && gender === 'female');

  // 1. Stem-based Noble & Talent Stars (日干 / 年干查地支)
  if ((TIAN_YI[dayGan] || []).includes(zhi) || (TIAN_YI[yearGan] || []).includes(zhi)) ids.add('tianyi');
  if ((TAI_JI[dayGan] || []).includes(zhi) || (TAI_JI[yearGan] || []).includes(zhi)) ids.add('taiji');
  if (TIAN_GUAN[dayGan] === zhi || TIAN_GUAN[yearGan] === zhi) ids.add('tianguan');
  if ((FU_XING[dayGan] || []).includes(zhi) || (FU_XING[yearGan] || []).includes(zhi)) ids.add('fuxing');
  if (WEN_CHANG[dayGan] === zhi || WEN_CHANG[yearGan] === zhi) ids.add('wenchang');
  if (GUO_YIN[dayGan] === zhi || GUO_YIN[yearGan] === zhi) ids.add('guoyin');
  if (XUE_TANG[dayGan] === zhi || XUE_TANG[yearGan] === zhi) ids.add('xuetang');
  if (LU_SHEN[dayGan] === zhi) ids.add('lushen');
  if (AN_LU[dayGan] === zhi) ids.add('anlu');
  if (JIN_YU[dayGan] === zhi) ids.add('jinyu');
  if (DI_ZUO[dayGan] === zhi) ids.add('dizuo');
  if (YANG_REN[dayGan] === zhi) ids.add('yangren');
  if (FEI_REN[dayGan] === zhi) ids.add('feiren');
  if (TIAN_CHU[dayGan] === zhi || TIAN_CHU[yearGan] === zhi) ids.add('tianchu');
  if (TIAN_FU[dayGan] === zhi || TIAN_FU[yearGan] === zhi) ids.add('tianfu');
  if (WEN_QU[dayGan] === zhi) ids.add('wenqu');
  if ((HONG_YAN[dayGan] || []).includes(zhi)) ids.add('hongyan');
  if (LIU_XIA[dayGan] === zhi) ids.add('liuxia');
  if (WEN_CHANG[dayGan] === zhi && pillarRole !== 'year') ids.add('jiedu');

  // 词馆 (临官干支精查)
  if (
    (dayGan === '甲' && gz === '庚寅') ||
    (dayGan === '乙' && gz === '辛卯') ||
    (dayGan === '丙' && gz === '乙巳') ||
    (dayGan === '丁' && gz === '戊午') ||
    (dayGan === '戊' && gz === '丁巳') ||
    (dayGan === '己' && gz === '庚午') ||
    (dayGan === '庚' && gz === '壬申') ||
    (dayGan === '辛' && gz === '癸酉') ||
    (dayGan === '壬' && gz === '癸亥') ||
    (dayGan === '癸' && gz === '壬子')
  ) {
    ids.add('ciguan');
  }

  // 天财星
  if (
    ('甲乙'.includes(dayGan) && '辰戌'.includes(zhi)) ||
    ('丙丁'.includes(dayGan) && '申酉'.includes(zhi)) ||
    ('戊己'.includes(dayGan) && '亥子'.includes(zhi)) ||
    ('庚辛'.includes(dayGan) && '寅卯'.includes(zhi)) ||
    ('壬癸'.includes(dayGan) && '巳午'.includes(zhi))
  ) {
    ids.add('tiancai');
  }

  // 2. Month-Branch-based Stars (月支查干支)
  const td = TIAN_DE_BY_MONTH[monthZhi];
  if (td && (gan === td || zhi === td)) ids.add('tiande');
  const tdh = TIAN_DE_HE_BY_MONTH[monthZhi];
  if (tdh && (gan === tdh || zhi === tdh)) ids.add('tiandehe');

  const mGroup = getSanHeGroup(monthZhi);
  if (mGroup === 'fire') {
    if (gan === '丙') ids.add('yuede');
    if (gan === '辛') ids.add('yuedehe');
    if (gan === '壬') ids.add('yuekong');
    if ('丙丁戊癸'.includes(gan)) ids.add('dexiu');
  } else if (mGroup === 'water') {
    if (gan === '壬') ids.add('yuede');
    if (gan === '丁') ids.add('yuedehe');
    if (gan === '丙') ids.add('yuekong');
    if ('壬癸戊己丙辛'.includes(gan)) ids.add('dexiu');
  } else if (mGroup === 'wood') {
    if (gan === '甲') ids.add('yuede');
    if (gan === '己') ids.add('yuedehe');
    if (gan === '庚') ids.add('yuekong');
    if ('甲乙丁壬'.includes(gan)) ids.add('dexiu');
  } else if (mGroup === 'metal') {
    if (gan === '庚') ids.add('yuede');
    if (gan === '乙') ids.add('yuedehe');
    if (gan === '甲') ids.add('yuekong');
    if ('庚辛乙'.includes(gan)) ids.add('dexiu');
  }

  // 天医 & 血支 (月支退一位)
  if (zhi === zhiShift(monthZhi, -1)) {
    ids.add('tianyi_doc');
    if (!ids.has('tiande') && !ids.has('yuede') && !ids.has('tianyi')) {
      ids.add('xuezhi');
    }
  }
  if (XUE_REN_BY_MONTH[monthZhi] === zhi) ids.add('xueren');
  if (JIE_SHEN_BY_MONTH[monthZhi] === zhi) ids.add('tianluo_jie');

  // 三台 / 八座
  const mIdx = ZHI_SEQ.indexOf(monthZhi as (typeof ZHI_SEQ)[number]);
  if (mIdx >= 0) {
    if (zhi === ZHI_SEQ[(4 + mIdx) % 12]) ids.add('santai');
    if (zhi === ZHI_SEQ[(10 - mIdx + 12) % 12]) ids.add('bazuo');
  }

  // 岁德
  if (
    ('甲己'.includes(yearGan) && gan === '甲') ||
    ('乙庚'.includes(yearGan) && gan === '庚') ||
    ('丙辛'.includes(yearGan) && gan === '丙') ||
    ('丁壬'.includes(yearGan) && gan === '壬') ||
    ('戊癸'.includes(yearGan) && gan === '戊')
  ) {
    ids.add('suide');
  }

  // 3. Year-Branch & Day-Branch SanHe Group Stars (桃花 / 驿马 / 华盖 / 将星 / 金匮 / 劫煞 / 亡神 / 灾煞 / 岁煞 / 六厄)
  const checkSanHeRef = (refZhi: string, isRefDay: boolean) => {
    const grp = getSanHeGroup(refZhi);
    if (!grp) return;
    if (grp === 'water') {
      if (zhi === '酉') {
        ids.add('taohua');
        if (isRefDay && pillarRole === 'year') ids.add('luoxing_taohua');
      }
      if (zhi === '寅') ids.add('yima');
      if (zhi === '辰') ids.add('huagai');
      if (zhi === '子') { ids.add('jiangxing'); ids.add('jin_feng'); }
      if (zhi === '巳') ids.add('jiesha');
      if (zhi === '亥') ids.add('wangshen');
      if (zhi === '午') ids.add('zaisha');
      if (zhi === '未') ids.add('suisha');
      if (zhi === '卯') ids.add('liue');
      if (gan === '癸') ids.add('mochi');
    } else if (grp === 'fire') {
      if (zhi === '卯') {
        ids.add('taohua');
        if (isRefDay && pillarRole === 'year') ids.add('luoxing_taohua');
      }
      if (zhi === '申') ids.add('yima');
      if (zhi === '戌') ids.add('huagai');
      if (zhi === '午') { ids.add('jiangxing'); ids.add('jin_feng'); }
      if (zhi === '亥') ids.add('jiesha');
      if (zhi === '巳') ids.add('wangshen');
      if (zhi === '子') ids.add('zaisha');
      if (zhi === '丑') ids.add('suisha');
      if (zhi === '酉') ids.add('liue');
      if (gan === '丁') ids.add('mochi');
    } else if (grp === 'metal') {
      if (zhi === '午') {
        ids.add('taohua');
        if (isRefDay && pillarRole === 'year') ids.add('luoxing_taohua');
      }
      if (zhi === '亥') ids.add('yima');
      if (zhi === '丑') ids.add('huagai');
      if (zhi === '酉') { ids.add('jiangxing'); ids.add('jin_feng'); }
      if (zhi === '寅') ids.add('jiesha');
      if (zhi === '申') ids.add('wangshen');
      if (zhi === '卯') ids.add('zaisha');
      if (zhi === '辰') ids.add('suisha');
      if (zhi === '子') ids.add('liue');
      if (gan === '辛') ids.add('mochi');
    } else if (grp === 'wood') {
      if (zhi === '子') {
        ids.add('taohua');
        if (isRefDay && pillarRole === 'year') ids.add('luoxing_taohua');
      }
      if (zhi === '巳') ids.add('yima');
      if (zhi === '未') ids.add('huagai');
      if (zhi === '卯') { ids.add('jiangxing'); ids.add('jin_feng'); }
      if (zhi === '申') ids.add('jiesha');
      if (zhi === '寅') ids.add('wangshen');
      if (zhi === '酉') ids.add('zaisha');
      if (zhi === '戌') ids.add('suisha');
      if (zhi === '午') ids.add('liue');
      if (gan === '乙') ids.add('mochi');
    }
  };
  checkSanHeRef(yearZhi, false);
  checkSanHeRef(dayZhi, true);

  // 墙内 / 墙外 / 沐浴 / 桃花带刃 / 桃花劫
  if (ids.has('taohua')) {
    if (pillarRole === 'year' || pillarRole === 'month') ids.add('qiangnei_taohua');
    if (pillarRole === 'day' || pillarRole === 'time') ids.add('qiangwai_taohua');
    if (MUYU_ZHI[dayGan] === zhi) ids.add('muyu_taohua');
    if (ids.has('yangren')) ids.add('taohua_ren');
    if (ids.has('jiesha')) ids.add('taohuajie');
  }

  // 4. Year-Branch Cycle Stars (红鸾 / 天喜 / 孤辰 / 寡宿 / 岁神 / 龙德 / 凤阁 / 龙池 / 破碎 / 飞廉 / 吞陷)
  if (HONG_LUAN[yearZhi] === zhi) ids.add('hongluan');
  if (TIAN_XI[yearZhi] === zhi) ids.add('tianxi');

  if ('亥子丑'.includes(yearZhi)) {
    if (zhi === '寅') ids.add('guchen');
    if (zhi === '戌') ids.add('guasu');
  } else if ('寅卯辰'.includes(yearZhi)) {
    if (zhi === '巳') ids.add('guchen');
    if (zhi === '丑') ids.add('guasu');
  } else if ('巳午未'.includes(yearZhi)) {
    if (zhi === '申') ids.add('guchen');
    if (zhi === '辰') ids.add('guasu');
  } else if ('申酉戌'.includes(yearZhi)) {
    if (zhi === '亥') ids.add('guchen');
    if (zhi === '未') ids.add('guasu');
  }

  // Year-branch relative offsets (only on non-year pillars to prevent self-noise)
  if (pillarRole !== 'year') {
    if (zhi === zhiShift(yearZhi, 2)) ids.add('sangmen');
    if (zhi === zhiShift(yearZhi, -2)) ids.add('diaoke');
    if (zhi === zhiShift(yearZhi, -3)) ids.add('pima');
    if (zhi === zhiShift(yearZhi, 8)) ids.add('baihu');
    if (zhi === zhiShift(yearZhi, 7)) ids.add('longde');
    if (zhi === zhiShift(yearZhi, 6)) ids.add('suipo');
    if (zhi === zhiShift(yearZhi, 4)) { ids.add('guanfu'); ids.add('wugui'); }
    if (zhi === zhiShift(yearZhi, -1)) ids.add('bingfu');
    if (zhi === zhiShift(yearZhi, 5)) { ids.add('sifu'); ids.add('xiaohao'); }
    if (zhi === zhiShift(yearZhi, 10)) ids.add('tiangou');

    // 元辰 (大耗)
    const ycTarget = isForwardGender ? zhiShift(yearZhi, 7) : zhiShift(yearZhi, 5);
    if (zhi === ycTarget) ids.add('yuanchen');

    // 勾煞 / 绞煞
    const gouTarget = isForwardGender ? zhiShift(yearZhi, 3) : zhiShift(yearZhi, -3);
    const jiaoTarget = isForwardGender ? zhiShift(yearZhi, -3) : zhiShift(yearZhi, 3);
    if (zhi === gouTarget) ids.add('gousha');
    if (zhi === jiaoTarget) ids.add('jiaosha');

    // 飞廉 / 破碎 / 披头 / 龙池 / 凤阁 / 吞陷
    if (FEI_LIAN[yearZhi] === zhi) ids.add('feilian');
    if (
      ('子午卯酉'.includes(yearZhi) && zhi === '巳') ||
      ('寅申巳亥'.includes(yearZhi) && zhi === '酉') ||
      ('辰戌丑未'.includes(yearZhi) && zhi === '丑')
    ) {
      ids.add('posui');
    }
    const yIdx = ZHI_SEQ.indexOf(yearZhi as (typeof ZHI_SEQ)[number]);
    if (yIdx >= 0) {
      if (zhi === ZHI_SEQ[(4 - yIdx + 12) % 12]) ids.add('pitou');
      if (zhi === ZHI_SEQ[(4 + yIdx) % 12]) ids.add('longchi');
      if (zhi === ZHI_SEQ[(10 - yIdx + 12) % 12]) ids.add('fengge');
    }
    if (
      ('亥戌未'.includes(yearZhi) && zhi === '寅') ||
      ('申巳酉'.includes(yearZhi) && zhi === '戌') ||
      ('子丑'.includes(yearZhi) && zhi === '午') ||
      ('卯辰'.includes(yearZhi) && zhi === '巳')
    ) {
      ids.add('tunxian');
    }
  }

  // 天罗 / 地网
  if ((yearZhi === '戌' || dayZhi === '戌') && zhi === '亥') ids.add('tianluo');
  if ((yearZhi === '亥' || dayZhi === '亥') && zhi === '戌') ids.add('tianluo');
  if ((yearZhi === '辰' || dayZhi === '辰') && zhi === '巳') ids.add('diwang');
  if ((yearZhi === '巳' || dayZhi === '巳') && zhi === '辰') ids.add('diwang');

  // 铁扫帚 (年支查月支)
  if (pillarRole === 'month') {
    const yGrp = getSanHeGroup(yearZhi);
    if (
      (yGrp === 'water' && ((gender === 'male' && zhi === '寅') || (gender === 'female' && zhi === '丑'))) ||
      (yGrp === 'wood' && ((gender === 'male' && zhi === '卯') || (gender === 'female' && zhi === '酉'))) ||
      (yGrp === 'fire' && ((gender === 'male' && zhi === '巳') || (gender === 'female' && zhi === '申'))) ||
      (yGrp === 'metal' && ((gender === 'male' && zhi === '未') || (gender === 'female' && zhi === '戌')))
    ) {
      ids.add('tiesaozhou');
    }
  }

  // 5. Special Pillar GanZhi Stars
  if (KUIGANG_SET.has(gz)) ids.add('kuigang');
  if (JINSHEN_SET.has(gz) && (pillarRole === 'day' || pillarRole === 'time')) ids.add('jinshen');
  if (JINSHEN_JI_SET.has(gz) && (pillarRole === 'day' || pillarRole === 'time')) ids.add('jinshen_ji');

  if (pillarRole === 'day') {
    if (SHIE_SET.has(gz)) ids.add('shie_dabai');
    if (LIUXIU_SET.has(gz)) ids.add('liuxiu');
    if (SHILING_SET.has(gz)) ids.add('shiling');
    if (BAZHUAN_SET.has(gz)) ids.add('bazhuan');
    if (JIUCHOU_SET.has(gz)) ids.add('jiuchou');
    if (GULUAN_SET.has(gz)) ids.add('guluan');
    if (YINYANG_CHACUO_SET.has(gz)) ids.add('yinyang_chacuo');
    if (TIANEN_SET.has(gz)) ids.add('tianen');
    if (ZHUANLU_SET.has(gz)) ids.add('shigan_dalu');

    // 天赦日
    if (
      ('寅卯辰'.includes(monthZhi) && gz === '戊寅') ||
      ('巳午未'.includes(monthZhi) && gz === '甲午') ||
      ('申酉戌'.includes(monthZhi) && gz === '戊申') ||
      ('亥子丑'.includes(monthZhi) && gz === '甲子')
    ) {
      ids.add('tianshe');
    }

    // 四废日
    if (
      ('寅卯辰'.includes(monthZhi) && (gz === '庚申' || gz === '辛酉')) ||
      ('巳午未'.includes(monthZhi) && (gz === '壬子' || gz === '癸亥')) ||
      ('申酉戌'.includes(monthZhi) && (gz === '甲寅' || gz === '乙卯')) ||
      ('亥子丑'.includes(monthZhi) && (gz === '丙午' || gz === '丁巳'))
    ) {
      ids.add('sifei');
    }
  }

  // 时柱专神 (截路空亡 / 日禄归时 / 隔角煞 / 滚浪桃花)
  if (pillarRole === 'time') {
    if ((JIE_LU_BY_DAY_GAN[dayGan] || []).includes(zhi)) ids.add('jielu_kongwang');
    if (LU_SHEN[dayGan] === zhi) ids.add('rilu_guishi');
    const dIdx = ZHI_SEQ.indexOf(dayZhi as (typeof ZHI_SEQ)[number]);
    const tIdx = ZHI_SEQ.indexOf(zhi as (typeof ZHI_SEQ)[number]);
    if (dIdx >= 0 && tIdx >= 0 && ((tIdx - dIdx + 12) % 12 === 2 || (dIdx - tIdx + 12) % 12 === 2)) {
      ids.add('gejiao');
    }
    const dayGz = `${dayGan}${dayZhi}`;
    if ((dayGz === '丙子' && gz === '辛卯') || (dayGz === '辛卯' && gz === '丙子')) {
      ids.add('gunlang_taohua');
    }
  }

  // 童子煞 (日柱/时柱查月令与年纳音)
  if (pillarRole === 'day' || pillarRole === 'time') {
    const isSpringAutumn = '寅卯辰申酉戌'.includes(monthZhi);
    const isWinterSummer = '巳午未亥子丑'.includes(monthZhi);
    if ((isSpringAutumn && '寅子'.includes(zhi)) || (isWinterSummer && '卯未辰'.includes(zhi))) {
      ids.add('tongzi');
    } else if (yearNaYin) {
      if ((/金|木/.test(yearNaYin) && '午卯'.includes(zhi)) ||
          (/水|火/.test(yearNaYin) && '酉戌'.includes(zhi)) ||
          (/土/.test(yearNaYin) && '辰巳'.includes(zhi))) {
        ids.add('tongzi');
      }
    }
  }

  // 空亡 (年空/日空落在他柱)
  if (pillarRole !== 'day' && dayXunKong && dayXunKong.includes(zhi)) ids.add('xunkong');
  else if (pillarRole !== 'year' && yearXunKong && yearXunKong.includes(zhi)) ids.add('xunkong');

  // 字形煞 (悬针 / 平头 / 曲脚)
  if ('甲辛'.includes(gan) && '卯午申'.includes(zhi)) ids.add('xuanzhen');
  if ('甲丙丁壬'.includes(gan) && '子辰'.includes(zhi)) ids.add('pingtou');
  if ('乙己'.includes(gan) && '巳亥'.includes(zhi)) ids.add('qujiao');

  // 浮沉煞 / 棒杖煞
  if ('丙丁壬癸'.includes(gan) && '亥子丑'.includes(zhi) && getSanHeGroup(yearZhi) === 'water') ids.add('fuchen');
  if ('寅申巳亥'.includes(monthZhi) && '寅申巳亥'.includes(zhi) && zhi === zhiShift(monthZhi, 6)) ids.add('bangzhang');

  // 同柱复合吉星 (禄马同乡 / 天喜合贵 / 将印同宫 / 贵福同临)
  if (ids.has('lushen') && ids.has('yima')) ids.add('luma_同乡'.replace('_同乡', '_tongxiang'));
  if (ids.has('tianyi') && (ids.has('hongluan') || ids.has('tianxi'))) ids.add('tiancai_gui');
  if (ids.has('jiangxing') && (ids.has('guoyin') || ids.has('tianguan'))) ids.add('jiang_yin');
  if (ids.has('tianyi') && ids.has('fuxing')) ids.add('tianyi_fuxing');

  // Sort: core stars first, then auspicious -> talent -> charm -> special -> trial
  const catOrder: Record<ShenShaCategory, number> = { noble: 0, talent: 1, charm: 2, special: 3, trial: 4 };
  return Array.from(ids)
    .map((id) => SHENSHA_BY_ID[id])
    .filter((m): m is ShenShaMeta => Boolean(m))
    .sort((a, b) => {
      if (Boolean(a.core) !== Boolean(b.core)) return a.core ? -1 : 1;
      return catOrder[a.category] - catOrder[b.category];
    })
    .map((m) => ({
      id: m.id,
      name: getShenShaName(m.id, lang),
      category: m.category,
      polarity: m.polarity,
      core: Boolean(m.core),
    }));
}

/**
 * Full-Chart Holistic ShenSha Analyzer (includes multi-pillar combinations like 三奇、拱禄、夹禄、遍野桃花、玉堂、二德扶身、禄马交驰、科甲星、官贵学馆、天印)
 */
export function analyzeChartShenShaFull(
  pillars: { gan: string; zhi: string; pillarShenShaIds?: string[] }[],
  ctx: ExtendedShenShaContext
): {
  perPillar: PillarShenShaItem[][];
  summary: ChartShenShaSummaryItem[];
  coreNames: string[];
  totalCatalogCount: number;
} {
  const { lang, unknownTime } = ctx;
  const roles: ('year' | 'month' | 'day' | 'time')[] = ['year', 'month', 'day', 'time'];
  const pillarLabels =
    lang === 'ja-JP'
      ? ['年柱', '月柱', '日柱', '時柱']
      : lang === 'zh-TW'
        ? ['年柱', '月柱', '日柱', '時柱']
        : ['年柱', '月柱', '日柱', '时柱'];

  const perPillar: PillarShenShaItem[][] = pillars.map((p, idx) => {
    if (unknownTime && idx === 3) return [];
    return computeColumnShenSha(p.gan, p.zhi, ctx, roles[idx]);
  });

  const activePillars = unknownTime ? pillars.slice(0, 3) : pillars;
  const gans = activePillars.map((p) => p.gan);
  const zhis = activePillars.map((p) => p.zhi);

  // Track counts & pillar attributions across natal pillars
  const map = new Map<string, { count: number; pillars: string[] }>();
  const record = (id: string, pLabel: string) => {
    const existing = map.get(id);
    if (existing) {
      existing.count += 1;
      if (!existing.pillars.includes(pLabel)) existing.pillars.push(pLabel);
    } else {
      map.set(id, { count: 1, pillars: [pLabel] });
    }
  };

  perPillar.forEach((items, idx) => {
    if (unknownTime && idx === 3) return;
    items.forEach((it) => record(it.id, pillarLabels[idx]));
  });

  const fullChartLabel = lang === 'ja-JP' ? '全盤合参' : lang === 'zh-TW' ? '全盤成格' : '全盘成格';
  const recordGlobal = (id: string) => {
    if (!map.has(id)) map.set(id, { count: 1, pillars: [fullChartLabel] });
  };

  // Multi-pillar holistic stars
  const ganSeq = gans.join('');
  if (ganSeq.includes('甲戊庚')) recordGlobal('sanqi_tian');
  if (ganSeq.includes('乙丙丁')) recordGlobal('sanqi_di');
  if (ganSeq.includes('壬癸辛')) recordGlobal('sanqi_ren');

  // 拱禄 (日时拱禄)
  if (!unknownTime && pillars.length >= 4) {
    const dayTime = `${pillars[2].gan}${pillars[2].zhi}-${pillars[3].gan}${pillars[3].zhi}`;
    if (
      dayTime === '癸亥-癸丑' ||
      dayTime === '癸丑-癸亥' ||
      dayTime === '丁巳-丁未' ||
      dayTime === '己未-己巳' ||
      dayTime === '戊辰-戊午'
    ) {
      recordGlobal('gonglu');
    }
  }

  // 夹禄
  const luZhi = LU_SHEN[ctx.dayGan];
  if (luZhi) {
    const prevLu = zhiShift(luZhi, -1);
    const nextLu = zhiShift(luZhi, 1);
    if (zhis.includes(prevLu) && zhis.includes(nextLu) && !zhis.includes(luZhi)) {
      recordGlobal('jialu');
    }
  }

  // 遍野桃花 (3+ of 子午卯酉)
  const fourCardinals = zhis.filter((z) => '子午卯酉'.includes(z)).length;
  if (fourCardinals >= 3) recordGlobal('bianye_taohua');

  // 玉堂 (阴阳天乙并见)
  const tyPair = TIAN_YI[ctx.dayGan] || [];
  if (tyPair.length === 2 && zhis.includes(tyPair[0]) && zhis.includes(tyPair[1])) {
    recordGlobal('yutang');
  }

  // 组合星
  if (map.has('lushen') && map.has('yima')) recordGlobal('luma_jiaochi');
  if (map.has('wenchang') && map.has('xuetang')) recordGlobal('kejia');
  if (map.has('tianguan') && map.has('xuetang')) recordGlobal('tianguan_he');
  if (map.has('guoyin') && map.has('tianguan')) recordGlobal('tianyin');
  if (map.has('tiande') && map.has('yuede')) recordGlobal('yuede_tiande');

  const catOrder: Record<ShenShaCategory, number> = { noble: 0, talent: 1, charm: 2, special: 3, trial: 4 };
  const summary: ChartShenShaSummaryItem[] = Array.from(map.entries())
    .map(([id, info]) => {
      const meta = SHENSHA_BY_ID[id];
      if (!meta) return null;
      const loc = getShenShaLocalizedDesc(meta, lang);
      return {
        id: meta.id,
        name: loc.name,
        category: meta.category,
        polarity: meta.polarity,
        core: Boolean(meta.core),
        count: info.count,
        pillars: info.pillars,
        summary: loc.summary,
        source: loc.source,
        formula: loc.formula,
      };
    })
    .filter((item): item is ChartShenShaSummaryItem => Boolean(item))
    .sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      if (a.core !== b.core) return a.core ? -1 : 1;
      return catOrder[a.category] - catOrder[b.category];
    });

  const coreNames = summary
    .filter((s) => s.core || s.count >= 2)
    .slice(0, 14)
    .map((s) => (s.count >= 2 ? `${s.name}×${s.count}` : s.name));

  return {
    perPillar,
    summary,
    coreNames,
    totalCatalogCount: SHENSHA_CATALOG.length,
  };
}
