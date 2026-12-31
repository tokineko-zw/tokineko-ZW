import type { Lang } from './i18n';
import type { SpiritId } from './spiritPersonas';
import { SHENSHA_BY_NAME, getShenShaLocalizedDesc } from './shenShaEngine';
import { japanese } from './readingLocale';

export interface TermExplanation {
  title: string;
  category: string;
  summary: string;
  classicalSource: string;
  classicalQuote?: string;
  formula?: string;
  contextNote?: string;
  spiritId?: SpiritId;
}

interface RawEntry {
  category: string;
  summary: string;
  source: string;
  quote?: string;
  formula?: string;
  spiritId?: SpiritId;
}

const S2T_BASIC: Record<string, string> = {};

function adaptZh(text: string, lang: Lang): string {
  if (lang !== 'zh-CN') return text;
  // Convert key traditional characters to simplified when lang === 'zh-CN'
  const map: Record<string, string> = {
    體: '体', 氣: '气', 運: '运', 時: '时', 貴: '贵', 財: '财', 殺: '杀', 傷: '伤', 祿: '禄',
    華: '华', 蓋: '盖', 極: '极', 學: '学', 國: '国', 驛: '驿', 馬: '马', 鸞: '鸾', 沖: '冲',
    會: '会', 陰: '阴', 陽: '阳', 乾: '干', 處: '处', 實: '实', 際: '际', 關: '关', 係: '系',
    歷: '历', 經: '经', 記: '记', 載: '载', 論: '论', 說: '说', 為: '为', 與: '与', 於: '于',
    則: '则', 當: '当', 應: '应', 變: '变', 動: '动', 靜: '静', 獨: '独', 領: '领', 導: '导',
    統: '统', 籌: '筹', 決: '决', 斷: '断', 節: '节', 進: '进', 順: '顺', 數: '数', 歲: '岁',
    農: '农', 曆: '历', 盤: '盘', 宮: '宫', 納: '纳', 長: '长', 帶: '带', 臨: '临', 絕: '绝',
    養: '养', 職: '职', 業: '业', 專: '专', 藝: '艺', 術: '术', 審: '审', 靈: '灵', 溫: '温',
    潤: '润', 誠: '诚', 寬: '宽', 澤: '泽', 災: '灾', 難: '难', 轉: '转', 機: '机', 緣: '缘',
    慶: '庆', 歡: '欢', 悅: '悦', 豐: '丰', 積: '积', 穩: '稳', 剛: '刚', 鋒: '锋', 銳: '锐',
    護: '护', 顯: '显', 達: '达', 譽: '誉', 權: '权', 勢: '势', 駕: '驾', 馭: '驭', 憑: '凭',
    證: '证', 輿: '舆', 車: '车', 輔: '辅', 並: '并', 剋: '克', 擊: '击', 雜: '杂', 餘: '余',
    開: '开', 啟: '启', 徵: '征', 彙: '汇', 總: '总', 綱: '纲', 樞: '枢', 紐: '纽', 親: '亲',
    屬: '属', 鄰: '邻', 遠: '远', 異: '异', 鄉: '乡', 遷: '迁', 飛: '飞', 躍: '跃', 讀: '读',
    書: '书', 筆: '笔', 試: '试', 場: '场', 門: '门', 戶: '户', 頭: '头', 劍: '剑', 澗: '涧',
    楊: '杨', 爐: '炉', 燈: '灯', 靂: '雳', 蠟: '蜡', 釵: '钗', 釧: '钏', 傳: '传', 補: '补',
    強: '强', 壓: '压', 釋: '释', 對: '对', 參: '参', 觀: '观', 點: '点', 評: '评', 議: '议',
    題: '题', 結: '结', 構: '构', 網: '网', 絡: '络', 資: '资', 條: '条', 規: '规', 範: '范',
    圍: '围', 態: '态', 廳: '厅', 館: '馆', 閣: '阁', 來: '来', 裡: '里', 們: '们', 還: '还',
    沒: '没', 個: '个', 這: '这', 樣: '样', 麼: '么', 發: '发', 現: '现', 創: '创', 築: '筑',
    質: '质', 從: '从', 優: '优', 細: '细', 膩: '腻', 覺: '觉', 愛: '爱', 戀: '恋', 侶: '侣',
    雙: '双', 單: '单', 練: '练', 義: '义', 禮: '礼', 將: '将', 帥: '帅', 軍: '军', 營: '营',
    陣: '阵', 號: '号', 嚴: '严', 謹: '谨', 謙: '谦', 遜: '逊', 暢: '畅', 虛: '虚', 歸: '归',
    繫: '系', 驚: '惊', 蟄: '蛰', 詮: '诠', 攝: '摄', 稱: '称', 輩: '辈', 繞: '绕',
    響: '响', 層: '层', 類: '类', 飾: '饰', 講: '讲', 衛: '卫', 醫: '医', 藥: '药',
  };
  return text
    .split('')
    .map((ch) => map[ch] || S2T_BASIC[ch] || ch)
    .join('');
}

const CORE_GLOSSARY: Record<string, RawEntry> = {
  // ========================
  // 柱位與三垣・歲運
  // ========================
  年柱: {
    category: '四柱宮位',
    summary: '代表祖輩根基、原生家庭氛圍、童年時期（約 1–16 歲）以及外在第一印象與時代大背景，古稱「根苗」。',
    source: '《淵海子平》·《三命通會》',
    quote: '傳統口訣意旨：年為根，月為苗，日為花，時為果。',
    formula: '以立春交節為歲首，依出生年份干支定年柱。',
  },
  月柱: {
    category: '四柱宮位',
    summary: '八字全盤之「提綱」與氣候中樞，掌管父母手足、青年事業起步（約 17–32 歲）及季節寒暖旺衰，是判斷日主強弱與格局的首要依據。',
    source: '《子平真詮》·《滴天髓》',
    quote: '傳統口訣意旨：八字用神，專求月令；月令提綱，總攝全盤旺衰。',
    formula: '以十二節氣（立春、驚蟄、清明等）交界定月支，依「五虎遁」推月干。',
  },
  日柱: {
    category: '四柱宮位',
    summary: '日干稱「日主／元神」，代表命主本我心性；日支稱「夫妻宮」，反映親密關係、伴侶氣質與中年核心生活狀態（約 33–48 歲）。',
    source: '《三命通會》·《滴天髓》',
    quote: '傳統口訣意旨：日干為主，日支為配，一身之休咎皆繫於此。',
    formula: '依真太陽時校正後之出生日干支定柱，日柱為論命之坐標原點。',
  },
  時柱: {
    category: '四柱宮位',
    summary: '稱「歸宿之宮」，掌管子女緣、晚年運勢（約 49 歲以後）、內心深層渴望以及事業最終成果與作品留存。',
    source: '《淵海子平》·《神峰通考》',
    quote: '傳統口訣意旨：時柱如花木之結實，晚景與子息皆觀於此。',
    formula: '依真太陽時所落時辰定時支，依「五鼠遁」由日干推時干。',
  },
  胎元: {
    category: '三垣輔助',
    summary: '象徵生命受精結胎之初的先天稟賦與體質底色，常用於補充觀察先天健康、潛在性格及命盤氣機的延續。',
    source: '《三命通會·論胎元》',
    quote: '傳統口訣意旨：夫胎者，受形之始，生氣之源。',
    formula: '月干順進一位、月支順進三位（例如月柱甲寅，胎元即為乙巳）。',
  },
  命宮: {
    category: '三垣輔助',
    summary: '八字三垣之一，猶如宅舍之正堂，代表內在精神志向、人生價值觀與危機時的心理支撐點。',
    source: '《三命通會·論命宮》',
    quote: '傳統口訣意旨：神無廟無所歸，人無室無所棲，命無宮無所主。',
    formula: '依生月與生時逆順推算地支，再由年干五虎遁起天干。',
  },
  身宮: {
    category: '三垣輔助',
    summary: '八字三垣之一，側重後天行動表現、中晚年重心轉移以及身體與環境互動的實際適應力。',
    source: '《星平會海》·《三命通會》',
    quote: '傳統口訣意旨：命宮主先天之志，身宮主後天之行。',
    formula: '由生月順數至生時落宮，常與命宮合參後天發展。',
  },
  大運: {
    category: '歲運推演',
    summary: '每十年一換的人生大季節與舞台背景。原局如「車」，大運如「路」，決定該十年整體順逆、行業風口與核心課題。',
    source: '《淵海子平》·《滴天髓》',
    quote: '傳統口訣意旨：命好不如運好，原局定格局，大運定起伏。',
    formula: '陽男陰女順排月柱干支，陰男陽女逆排；以出生距前後節氣天數折算起運歲數（三天折一歲）。',
  },
  流年: {
    category: '歲運推演',
    summary: '每一年輪值的太歲干支，掌管該年具體發生的事件、轉折與應期。與原局和大運產生刑沖合會時，最容易引動實質變化。',
    source: '《三命通會·論太歲》',
    quote: '傳統口訣意旨：太歲乃眾煞之主，入命未必為凶，如遇合沖刑剋，吉凶立見。',
    formula: '以每年立春為界切換流年干支，與大運、原局合稱「歲運並參」。',
  },
  流月: {
    category: '歲運推演',
    summary: '以十二節氣劃分的月度運勢切片，用於進一步細化該年哪幾個月適合推進簽約、求職、告白或低調蓄力。',
    source: '《子平真詮》·《協紀辨方書》',
    quote: '傳統口訣意旨：歲統十二月，月應節氣而變，進退緩急皆可於流月察之。',
    formula: '以流年天干按「五虎遁」推算正月（立春寅月）至十二月（小寒丑月）干支。',
  },

  // ========================
  // 細盤欄目名詞
  // ========================
  主星: {
    category: '細盤欄目',
    summary: '即各柱天干與日主之間的「十神」關係（如正官、偏財、食神等），用來描繪一個人外顯的處事風格、事業路徑與人際角色。',
    source: '《子平真詮》',
    quote: '傳統口訣意旨：十神者，以日干為主，察陰陽生剋之情，定人事六親之象。',
  },
  天干: {
    category: '細盤欄目',
    summary: '甲乙丙丁戊己庚辛壬癸共十位，代表顯露於外的氣場、思想表達、社會形象與主動意願，分陰陽與五行。',
    source: '《滴天髓·天干論》',
    quote: '傳統口訣意旨：天干動而不居，主外顯之氣與名望象意。',
  },
  地支: {
    category: '細盤欄目',
    summary: '子丑寅卯辰巳午未申酉戌亥共十二位，代表內在根基、現實環境、時間季節以及潛藏的行動能量。',
    source: '《滴天髓·地支論》',
    quote: '傳統口訣意旨：地支靜而待用，藏人元於其內，主實質根基。',
  },
  藏干副星: {
    category: '細盤欄目',
    summary: '每個地支內部蘊藏 1–3 個天干（本氣、中氣、餘氣），其對應的十神稱為「副星」，揭示內心真實想法與不輕易示人的潛在才華。',
    source: '《淵海子平·地支遁藏》',
    quote: '傳統口訣意旨：天干為天元，地支為地元，支中所藏為人元。',
  },
  星運: {
    category: '細盤欄目',
    summary: '以「日主天干」對照各柱地支所處的十二長生狀態（如長生、臨官、帝旺、墓庫等），衡量日主在不同人生階段與宮位的能量強弱。',
    source: '《三命通會·論十二宮》',
    quote: '傳統口訣意旨：五行寄生十二宮，自長生至養，如萬物之盛衰往復。',
  },
  自坐: {
    category: '細盤欄目',
    summary: '該柱「自身天干」坐在「自身地支」上的十二長生狀態，用來判斷該柱十神本身是否扎根有力（例如財星自坐臨官、官星自坐墓庫）。',
    source: '《子平真詮》·現代盲派／子平細盤',
    quote: '傳統口訣意旨：干坐支上，先觀自坐旺衰，可知此星氣力厚薄。',
  },
  空亡: {
    category: '細盤欄目',
    summary: '又稱「旬空」。六十甲子每十天為一旬，十干配十二支必餘兩支落空。落空之支能量減弱或偏向精神層面，逢沖或填實之年則會顯化。',
    source: '《三命通會·論空亡》',
    quote: '傳統口訣意旨：吉神逢空則力減，凶煞逢空則禍輕，遇沖合則出空。',
    formula: '如甲子旬（甲子至癸酉）中，戌、亥二支未配天干，故稱戌亥空亡。',
  },
  納音: {
    category: '細盤欄目',
    summary: '古人將六十甲子與五音十二律相配而成的三十種意象五行（如海中金、爐中火、大林木），常用於輔助取象、看氣質韻味與合婚參考。',
    source: '《三命通會·論六十甲子納音》',
    quote: '傳統口訣意旨：六十甲子納音，取象於自然萬物，以明氣質之清濁剛柔。',
  },
  神煞: {
    category: '細盤欄目',
    summary: '古代星命學留傳的象徵符號系統（如天乙貴人、文昌、華蓋、驛馬、桃花等）。現代論命以五行生剋為骨、神煞為肉，能讓性格與際遇畫面更生動。',
    source: '《三命通會》·《協紀辨方書》',
    quote: '傳統口訣意旨：神煞雖非格局之本，然參以取象，往往曲盡人情之妙。',
  },

  // ========================
  // 十神（主星・副星）
  // ========================
  元男: {
    category: '日主本我',
    summary: '乾造（男命）日柱天干之尊稱，代表命主本人之核心氣質與立命原點，全盤十神皆以日主為中心推演。',
    source: '《淵海子平》',
    quote: '傳統口訣意旨：乾造稱元男，坤造稱元女，皆指日主元神。',
  },
  元女: {
    category: '日主本我',
    summary: '坤造（女命）日柱天干之尊稱，代表命主本人之核心氣質與立命原點，全盤十神皆以日主為中心推演。',
    source: '《淵海子平》',
    quote: '傳統口訣意旨：乾造稱元男，坤造稱元女，皆指日主元神。',
  },
  比肩: {
    category: '十神主星',
    summary: '與日主同五行且同陰陽。代表獨立自主、自我意識、同輩朋友與合夥平權意識，重原則且不輕易妥協。',
    source: '《子平真詮》',
    quote: '傳統口訣意旨：同我者為比劫，比肩主自尊自立、與人分庭抗禮。',
  },
  劫財: {
    category: '十神主星',
    summary: '與日主同五行但異陰陽。代表熱血行動力、社交擴張、競爭意識與講義氣，擅長開拓人脈，理財上需留意衝動花費。',
    source: '《三命通會》',
    quote: '傳統口訣意旨：劫財具開拓之勇與合群之氣，宜以官殺制之、食傷化之。',
  },
  食神: {
    category: '十神主星',
    summary: '日主所生且同陰陽。象徵溫潤才華、審美品味、口福享受與從容創造力，擅長用細水長流的方式把專長轉化為財富。',
    source: '《子平真詮·論食神》',
    quote: '傳統口訣意旨：食神有氣勝財官，主溫厚福壽、才藝生財。',
  },
  傷官: {
    category: '十神主星',
    summary: '日主所生但異陰陽。代表極強的表達欲、反叛創新、敏銳美感與技術突破力，不愛墨守成規，極具個人鋒芒。',
    source: '《滴天髓》·《子平真詮》',
    quote: '傳統口訣意旨：傷官聰明傲物，佩印則貴，生財則富。',
  },
  偏財: {
    category: '十神主星',
    summary: '日主所剋且同陰陽。代表商業嗅覺、跨界資源整合、流動財與大方豪爽的氣度，擅長抓趨勢與經營副業投資。',
    source: '《淵海子平》',
    quote: '傳統口訣意旨：偏財乃眾人之財，慷慨重義，善於通變取利。',
  },
  正財: {
    category: '十神主星',
    summary: '日主所剋但異陰陽。代表踏實耕耘、穩定現金流、守信務實與重視生活安全感，擅長長期累積資產與口碑。',
    source: '《子平真詮·論財》',
    quote: '傳統口訣意旨：正財者，勤儉自持、量入為出之穩健之財。',
  },
  七殺: {
    category: '十神主星',
    summary: '又稱「偏官」，剋日主且同陰陽。象徵危機應變力、強烈野心、果斷魄力與開創精神，有制化時常成大器與團隊領袖。',
    source: '《子平真詮·論偏官》',
    quote: '傳統口訣意旨：七殺有制化為權，英雄豪傑多出此格。',
    spiritId: 'qisha',
  },
  偏官: {
    category: '十神主星',
    summary: '即「七殺」，剋日主且同陰陽。代表高抗壓性、果決行動與開拓魄力，越遇挑戰越能激發潛能。',
    source: '《子平真詮·論偏官》',
    quote: '傳統口訣意旨：偏官有制為權柄，化壓力為開疆拓土之能。',
    spiritId: 'qisha',
  },
  正官: {
    category: '十神主星',
    summary: '剋日主且異陰陽。代表責任感、秩序名譽、管理才能與社會公信力，行事講究體面、規則與長遠口碑。',
    source: '《子平真詮·論正官》',
    quote: '傳統口訣意旨：正官乃約身引善之星，主清貴、自律與名望。',
  },
  偏印: {
    category: '十神主星',
    summary: '又稱「梟神」，生日主且同陰陽。象徵獨到直覺、冷門專精、藝術哲思與洞察力，常在心理、玄學、設計或研究領域展現天賦。',
    source: '《三命通會》',
    quote: '參考《三命通會》意旨：偏印常被解讀為思慮細密，喜歡鑽研特殊技藝。',
  },
  正印: {
    category: '十神主星',
    summary: '又稱「印綬」，生日主且異陰陽。象徵慈愛包容、學習吸收力、貴人庇蔭與體面學歷，內心溫厚重原則。',
    source: '《子平真詮·論印綬》',
    quote: '參考《子平真詮·論印綬》意旨：印綬生扶日主，可理解為支持與庇護。',
  },
  印綬: {
    category: '十神主星',
    summary: '即「正印」，生日主且異陰陽，代表學識涵養、溫厚庇護與長輩貴人緣。',
    source: '《子平真詮·論印綬》',
    quote: '參考《子平真詮·論印綬》意旨：以母親養育子女比喻印綬對日主的生扶。',
  },

  // ========================
  // 十二長生（星運・自坐）
  // ========================
  長生: { category: '十二長生', summary: '如初生萌芽、旭日東升，象徵新機會、成長潛力、溫潤生機與持續學習的活力。', source: '《三命通會·論十二宮》', quote: '傳統口訣意旨：長生如人之初生，生氣盎然，欣欣向榮。' },
  沐浴: { category: '十二長生', summary: '又名敗地／桃花位，如幼苗展葉，代表對美感與新奇事物的強烈渴望，感情與創作力豐富，宜防心性搖擺。', source: '《三命通會·論十二宮》', quote: '傳統口訣意旨：沐浴如嬰兒初浴，喜新慕美，靈動多情。' },
  冠帶: { category: '十二長生', summary: '如青年加冠成年，代表開始展現獨立形象、進取心強、注重儀表與事業起步期的銳氣。', source: '《三命通會·論十二宮》', quote: '傳統口訣意旨：冠帶者，衣冠漸成，志氣方張。' },
  臨官: { category: '十二長生', summary: '又稱「建祿」，如步入盛年任職，代表能力成熟、腳踏實地、靠自身專業穩步建功立業。', source: '《三命通會·論十二宮》', quote: '傳統口訣意旨：臨官如人出仕建祿，務實穩健、自力成家。' },
  建祿: { category: '十二長生', summary: '即「臨官」，象徵成熟自強、專業扎實、自給自足的穩健運勢。', source: '《三命通會·論十二宮》', quote: '傳統口訣意旨：臨官建祿，精力充沛，最利興業。' },
  帝旺: { category: '十二長生', summary: '十二宮氣勢之巔峰，象徵自信獨立、主導力極強與事業高峰，盛極之時更宜懂得謙和留餘地。', source: '《三命通會·論十二宮》', quote: '傳統口訣意旨：帝旺如日中天，威儀顯赫，盛極須知守中。', spiritId: 'dizuo' },
  衰: { category: '十二長生', summary: '盛極轉緩之象，不代表失敗，而是性格趨於圓融沉穩、懂得收斂鋒芒、擅長守成與幕後規劃。', source: '《三命通會·論十二宮》', quote: '傳統口訣意旨：衰者氣緩，轉剛為柔，反得穩重長久。' },
  病: { category: '十二長生', summary: '外在動能放慢而內心感性細膩，想像力豐富、同理心強，適合靜態創作、策劃與注重作息保養。', source: '《三命通會·論十二宮》', quote: '傳統口訣意旨：病地主思慮綿密、感性敏銳，宜養神靜氣。' },
  死: { category: '十二長生', summary: '非字面生死之意，而是「靜止沉澱」之象。性格安靜專注、有鑽研深度，適合幕後研究或專精技術。', source: '《三命通會·論十二宮》', quote: '傳統口訣意旨：死地主靜定專一，去浮華而歸本真。' },
  墓: { category: '十二長生', summary: '又稱「庫」，代表收藏、積蓄、儲備與內斂厚實。財官入庫常主善於聚財守成，逢沖開庫可引申為資源調度的變化。', source: '《滴天髓》·《三命通會》', quote: '傳統口訣意旨：墓者收藏之庫，能蓄能藏，待時而發。' },
  絕: { category: '十二長生', summary: '舊循環結束、新轉折孕育之交界。代表思維跳脫、絕處逢生與極強的跨界重啟能力。', source: '《三命通會·論十二宮》', quote: '傳統口訣意旨：絕處逢生，氣極必反，主破舊立新。' },
  胎: { category: '十二長生', summary: '如種子孕育於土，代表新想法、企劃萌芽、對未來懷抱希望與柔和可塑性。', source: '《三命通會·論十二宮》', quote: '傳統口訣意旨：胎者受氣成形，萬象萌動之始。' },
  養: { category: '十二長生', summary: '如在母胎中滋養蓄力，象徵溫和有耐心、得人照拂與在安穩環境中默默累積實力。', source: '《三命通會·論十二宮》', quote: '傳統口訣意旨：養地主溫潤蓄勢，厚積而薄發。' },

  // ========================
  // 全部神煞星曜（含 17 靈獸＋羊刃／金輿／月德／天喜）
  // ========================
  天乙貴人: {
    category: '神煞 · 貴人護佑',
    summary: '八字眾吉神之首。代表遇難呈祥、關鍵時刻常遇良師益友提點相助，源於自身真誠與溫潤分寸感。',
    source: '《三命通會·論天乙貴人》',
    quote: '傳統口訣意旨：天乙者，乃天上之神，其神最尊貴，所至之處，一切凶煞隱然而避。',
    formula: '甲戊庚牛羊，乙己鼠猴鄉，丙丁豬雞位，壬癸兔蛇藏，六辛逢馬虎，此是貴人方。',
    spiritId: 'tianyi',
  },
  天官貴人: {
    category: '神煞 · 官祿帝座',
    summary: '主職級晉升、公信力與管理威望。命帶天官者處事得體有章法，容易在大平台或專業領域獲得賞識與重任。',
    source: '《三命通會·論天官貴人》',
    quote: '傳統口訣意旨：天官者，乃天朝賜福之星，主功名清貴、步步高升。',
    formula: '以日干或年干查四柱地支：甲未、乙辰、丙巳、丁酉、戊戌、己卯、庚亥、辛申、壬寅、癸午。',
    spiritId: 'tianguan',
  },
  太極貴人: {
    category: '神煞 · 貴人護佑',
    summary: '象徵陰陽調和與深層悟性。對哲學、心理、傳統文化與自然規律有天然直覺，遇轉折能沉住氣、善始善終。',
    source: '《三命通會·論太極貴人》',
    quote: '傳統口訣意旨：太極者，太初也，始也，物造於初為太極，成也，收也，物有歸曰極。',
    formula: '甲乙生人子午中，丙丁雞兔定亨通，戊己兩干臨四季，庚辛寅亥祿豐隆，壬癸巳申偏喜美。',
    spiritId: 'taiji',
  },
  十干學堂: {
    category: '神煞 · 才華學堂',
    summary: '取天干五行長生之地，主聰明好學、領悟力快、科考進修順遂，一生擅長把知識轉化為個人專業壁壘。',
    source: '《三命通會·論學堂詞館》',
    quote: '傳統口訣意旨：夫學堂者，如人讀書之在學堂，故稱文星，主登科及第、學業精深。',
    formula: '以天干長生位查地支：甲亥、乙午、丙寅、丁酉、戊寅、己酉、庚巳、辛子、壬申、癸卯。',
    spiritId: 'xuetang',
  },
  福星貴人: {
    category: '神煞 · 貴人護佑',
    summary: '福星象徵日常生活中的安穩與滿足，可留意身邊已有的支持。',
    source: '《三命通會·論福星貴人》',
    quote: '傳統口訣意旨：福星取衣食安穩、知足惜福之象。',
    formula: '甲丙相邀入虎鄉（寅），更遊鼠穴（子）最高強；乙癸逢牛（丑）卯祿昌；丁亥戊申己未、庚午辛巳壬辰。',
    spiritId: 'fuxing',
  },
  三奇貴人: {
    category: '神煞 · 貴人護佑',
    summary: '分天上、地下、人中三奇，為極罕見之靈氣貴格。代表思維超前、原創才華出眾、胸襟開闊不流俗。',
    source: '《三命通會·論三奇貴人》',
    quote: '傳統口訣意旨：凡命遇三奇，主人精神異常，襟懷卓越，好奇尚大，博學多能。',
    formula: '天干見「甲戊庚」（天上三奇）、「乙丙丁」（地下三奇）或「壬癸辛」（人中三奇）。',
    spiritId: 'sanqi',
  },
  帝座: {
    category: '神煞 · 官祿帝座',
    summary: '合參八字日主帝旺位與紫微北斗帝星格局。象徵雍容氣度、獨立主見與定鼎全場的核心氣場，適合掌舵或創立自有品牌。',
    source: '《三命通會》·《紫微斗數全書》',
    quote: '傳統口訣意旨：帝座居尊，氣宇軒昂，能鎮大局而自成氣象。',
    formula: '八字見日干帝旺支（甲卯、乙寅、丙戊午、丁己巳、庚酉、辛申、壬子、癸亥）或紫微坐命。',
    spiritId: 'dizuo',
  },
  華蓋: {
    category: '神煞 · 才華學堂',
    summary: '原指古代帝王車蓋，象徵高雅審美、藝術直覺與獨立精神世界。並非孤僻，而是喜歡留一點安靜獨處的充電空間。',
    source: '《三命通會·論華蓋》',
    quote: '傳統口訣意旨：華蓋者，喻如寶蓋，天有此星其形如蓋，多主才藝清高、見解超群。',
    formula: '寅午戌見戌，亥卯未見未，申子辰見辰，巳酉丑見丑。',
    spiritId: 'huagai',
  },
  文昌貴人: {
    category: '神煞 · 才華學堂',
    summary: '主文思敏捷、條理清晰、表達有溫度，極利寫作、策劃、設計、教學、考證與一切知識型創作。',
    source: '《協紀辨方書》·《三命通會》',
    quote: '傳統口訣意旨：文昌入命，聰明過人，氣質雅秀，遇阻有轉圜。',
    formula: '甲乙巳午報君知，丙戊申宮丁己雞，庚豬辛鼠壬逢虎，癸人見卯入雲梯。',
    spiritId: 'wenchang',
  },
  天德貴人: {
    category: '神煞 · 貴人護佑',
    summary: '日月會照之福澤吉神，主心性寬厚仁慈，遇紛爭或危機常能自然化解、遇阻有轉圜。',
    source: '《三命通會·論天月德》',
    quote: '傳統口訣意旨：天德者，五行福德之辰，若人遇之，主登台輔之位，更有福壽。',
    formula: '依出生月支查四柱干支：正月丁、二月申、三月壬、四月辛、五月亥、六月甲、七月癸、八月寅、九月丙、十月乙、十一月巳、十二月庚。',
    spiritId: 'tiande',
  },
  月德貴人: {
    category: '神煞 · 貴人護佑',
    summary: '與天德並稱「天月二德」，主溫厚善良、人際和順、遇事少阻礙，自帶柔和守護氣場。',
    source: '《子平真詮》·《三命通會》',
    quote: '傳統口訣意旨：天月二德臨身，主一生安泰，少災少病，仁慈得眾。',
    formula: '寅午戌月見丙，申子辰月見壬，亥卯未月見甲，巳酉丑月見庚。',
    spiritId: 'tiande',
  },
  國印貴人: {
    category: '神煞 · 才華學堂',
    summary: '象徵印信、憑證與長久信譽。處事扎實守信、重制度細節，適合考取專業證照、管理職或建立長期信任品牌。',
    source: '《三命通會·論國印貴人》',
    quote: '傳統口訣意旨：國印者，國家掌權之印信也，入命主誠實可靠、處事公允有成。',
    formula: '甲見戌，乙見亥，丙見丑，丁見寅，戊見丑，己見寅，庚見辰，辛見巳，壬見未，癸見申。',
    spiritId: 'guoyin',
  },
  祿神: {
    category: '神煞 · 官祿帝座',
    summary: '又稱爵祿，代表衣食無憂與自身的生財根基。靠一技之長與穩健現金流累積底氣，重視生活質感。',
    source: '《淵海子平·論祿》',
    quote: '傳統口訣意旨：祿者，養命之源也，得之主豐衣足食、自力建業。',
    formula: '甲祿在寅，乙祿在卯，丙戊祿在巳，丁己祿在午，庚祿在申，辛祿在酉，壬祿在亥，癸祿在子。',
    spiritId: 'lushen',
  },
  將星: {
    category: '神煞 · 官祿帝座',
    summary: '如軍中帥旗，主組織統籌力、臨危不亂的定力與領袖氣場，關鍵時刻能穩住大局並凝聚團隊。',
    source: '《三命通會·論將星》',
    quote: '傳統口訣意旨：將星文武兩相宜，祿重權高足可知。',
    formula: '寅午戌見午，巳酉丑見酉，申子辰見子，亥卯未見卯。',
    spiritId: 'jiangxing',
  },
  桃花: {
    category: '神煞 · 桃花機緣',
    summary: '又稱「咸池」，除異性緣外，更代表極佳的審美親和力、觀眾緣與表現力，適合美學、傳媒、品牌與人際溝通領域。',
    source: '《三命通會·論咸池》',
    quote: '傳統口訣意旨：咸池主風流雅緻、多才多藝，得正官食印相輔更顯清貴魅力。',
    formula: '申子辰見酉，寅午戌見卯，巳酉丑見午，亥卯未見子。',
    spiritId: 'taohua',
  },
  咸池: {
    category: '神煞 · 桃花機緣',
    summary: '即「桃花星」，象徵優雅魅力、藝術天分與人際感染力。',
    source: '《三命通會·論咸池》',
    quote: '傳統口訣意旨：咸池為日入之處，主靈動感性與迷人氣質。',
    spiritId: 'taohua',
  },
  紅鸞: {
    category: '神煞 · 桃花機緣',
    summary: '傳統命理中最具喜慶感之吉星，主良緣佳偶、婚戀喜訊與溫馨人際互動，氣質真摯明亮。',
    source: '《協紀辨方書》·《星平會海》',
    quote: '傳統口訣意旨：紅鸞星動，主佳偶良緣、喜氣臨門。',
    formula: '以年支起卯逆數：子見卯、丑見寅、寅見丑…依序逆推。',
    spiritId: 'hongluan',
  },
  天喜: {
    category: '神煞 · 桃花機緣',
    summary: '常居紅鸞對宮，主歡欣喜事、添丁慶典、貴人好消息與開朗親和的人格魅力。',
    source: '《協紀辨方書》',
    quote: '傳統口訣意旨：天喜臨命，性格朗爽，多主家宅歡慶與順心機緣。',
    formula: '居紅鸞之對沖宮位（六沖位），如年支子見酉即為天喜。',
    spiritId: 'hongluan',
  },
  驛馬: {
    category: '神煞 · 桃花機緣',
    summary: '主遠行、異地發展、跨境合作與快速適應力。命帶驛馬者「動中生財」，越走出去看世界、跨界交流越容易遇大機會。',
    source: '《三命通會·論驛馬》',
    quote: '傳統口訣意旨：馬奔財鄉，發如猛虎；驛馬主動中求進、遠方得機。',
    formula: '申子辰馬在寅，寅午戌馬在申，巳酉丑馬在亥，亥卯未馬在巳。',
    spiritId: 'yima',
  },
  羊刃: {
    category: '神煞 · 官祿帝座',
    summary: '陽干帝旺之剛烈之氣，並非凶名，而是極強的爆發力、抗壓膽識與開拓銳氣，有官殺制化時常具傑出領導與實幹能力。',
    source: '《子平真詮·論陽刃》',
    quote: '傳統口訣意旨：陽刃駕殺，威震邊疆；剛強果決，宜以規矩導引。',
    formula: '甲刃在卯，丙戊刃在午，庚刃在酉，壬刃在子。',
  },
  金輿: {
    category: '神煞 · 貴人護佑',
    summary: '古指黃金華貴車駕，象徵出入安順、配偶得力、生活品質佳，以及事業上容易有體面交通或資源相托。',
    source: '《三命通會·論金輿》',
    quote: '傳統口訣意旨：金輿者，君子居官得祿，須坐車以載之，主福祿溫厚、得賢內助。',
    formula: '居祿神前二位：甲辰、乙巳、丙戊未、丁己申、庚戌、辛亥、壬丑、癸寅。',
  },

  // ========================
  // 干支留意（刑沖合害破・歲運）
  // ========================
  天干五合: { category: '干支留意', summary: '十天干陰陽相合（甲己合土、乙庚合金、丙辛合水、丁壬合木、戊癸合火），象徵合作結盟、資源整合或情緒牽絆。實務上須同時滿足月令得氣、無沖剋等嚴格條件才成真「合化」，多數情形屬於「合而不化（合絆）」的互相牽動。', source: '《滴天髓·天干合》', quote: '傳統口訣意旨：五合者，陰陽相得之情，合喜則增福，合忌則解憂。' },
  天干相沖: { category: '干支留意', summary: '同性天干方位對立相剋（甲庚、乙辛、丙壬、丁癸），主觀念碰撞、主動破局或外在事務加速變動。', source: '《滴天髓》', quote: '傳統口訣意旨：天干相沖，氣勢直擊，主動變與決斷。' },
  三會局: { category: '干支留意', summary: '同季三支齊聚（寅卯辰木、巳午未火、申酉戌金、亥子丑水），為地支最強凝聚力，代表某一行能量高度集中。', source: '《子平真詮》', quote: '傳統口訣意旨：三會一方之氣，勢力最專且厚。' },
  三合局: { category: '干支留意', summary: '長生、帝旺、墓庫三支合局（申子辰水、寅午戌火、亥卯未木、巳酉丑金），主跨界合作、團隊匯聚與資源成勢。', source: '《淵海子平》', quote: '傳統口訣意旨：三合者，合局成勢，能化散為聚。' },
  半合: { category: '干支留意', summary: '三合局中見其中兩支（含中神子午卯酉），已有合作與能量匯聚傾向，待歲運補齊第三支即成大局。', source: '《子平真詮》', quote: '傳統口訣意旨：半合雖力次於全合，然情意已通。' },
  六合: { category: '干支留意', summary: '地支兩兩相合（子丑、寅亥、卯戌、辰酉、巳申、午未），主默契相投、人際牽手、簽約合作或化解衝突。', source: '《三命通會·論地支六合》', quote: '傳統口訣意旨：六合者，日月相會之辰，主情意相投、化沖解煞。' },
  六沖: { category: '干支留意', summary: '地支對宮相沖（子午、丑未、寅申、卯酉、辰戌、巳亥），代表變動、遷徙、突破停滯或立場分歧，沖忌神也可理解為既有阻力的變化。', source: '《滴天髓·地支沖》', quote: '傳統口訣意旨：沖者動也，未必皆凶；沖去忌神反為發越之機。' },
  相刑: { category: '干支留意', summary: '地支間的磨合與壓力關係（寅巳申三刑、丑戌未三刑、子卯相刑等），提醒在人際、法務細節或自我要求上多留緩衝與耐心。', source: '《三命通會·論三刑》', quote: '傳統口訣意旨：刑者磨礪也，宜慎言謹行、以和為貴。' },
  自刑: { category: '干支留意', summary: '辰辰、午午、酉酉、亥亥同支重複相見，常對應內心反覆思量、自我較勁，放寬標準即可化繁為簡。', source: '《三命通會·論自刑》', quote: '傳統口訣意旨：自刑者，多由己心執念而生，寬心則解。' },
  相害: { category: '干支留意', summary: '又稱「六穿」（子未、丑午、寅巳、卯辰、申亥、酉戌），主細微摩擦、溝通誤會或暗中消耗，貴在把話講開、明確邊界。', source: '《淵海子平·論六害》', quote: '傳統口訣意旨：六害者，相穿相妨，防細微嫌隙積小成大。' },
  相破: { category: '干支留意', summary: '地支輕度干擾關係（子酉、午卯、寅亥、巳申、辰丑、戌未），常表現為計劃臨時小微調或細節返工，預留餘量即可從容應對。', source: '《協紀辨方書》', quote: '傳統口訣意旨：破者小損微動，力輕於沖，留有備案則無礙。' },
  歲運並臨: { category: '歲運重點', summary: '大運與流年干支完全相同，能量加倍放大。逢喜用神之歲常有跨越式喜事與突破；逢忌神則宜保守求穩、重視健康與財務風險控管。', source: '《三命通會·論歲運並臨》', quote: '傳統口訣意旨：歲運並臨，氣專力重，喜則大發，忌則宜靜守。' },
  天克地沖: { category: '歲運重點', summary: '歲運與原局某柱天干相剋且地支相沖，是當年最具變動張力的訊號——常對應轉職、搬遷、重組或重大決定，主動求變勝過被動應對。', source: '《滴天髓》', quote: '傳統口訣意旨：天剋地沖，主外象與根基同動，順勢革新可轉危為機。' },
  伏吟: { category: '歲運重點', summary: '歲運干支與原局某柱完全相同，如同舊課題重演或事件反覆確認。宜冷靜盤點既有資源，避免因猶豫反覆內耗。', source: '《三命通會·論伏吟》', quote: '傳統口訣意旨：伏吟者，重見原柱之象，宜定心守常、切忌焦躁。' },
};

const NAYIN_DESC: Record<string, string> = {
  海中金: '深藏不露的珍寶之金，內斂有底蘊，大器晚成、重內涵勝過浮華。',
  爐中火: '熔煉成器的專注之火，有理想與執行韌性，越歷練越見真章。',
  大林木: '枝繁葉茂的群體之木，格局開闊、善於凝聚人心與搭建平台。',
  路旁土: '承載萬物的務實之土，親和接地氣、擅長服務與連結多方資源。',
  劍鋒金: '百煉鋒銳的果決之金，思維犀利有魄力，擅長攻堅與專業突破。',
  山頭火: '居高臨下的明朗之火，熱情有遠見、天生具渲染力與表現舞台。',
  澗下水: '清澈靈動的細流之水，聰慧細膩、善於在安靜中積累長遠口碑。',
  城頭土: '穩固守護的棟樑之土，重責任與邊界感，能扛大任並守住成果。',
  白蠟金: '溫潤細緻的珠玉之金，審美出眾、講究質感與精緻工藝。',
  楊柳木: '柔韌隨風的變通之木，適應力極佳、善於溝通協調與創意表達。',
  泉中水: '源源不絕的靈感之水，思緒活絡、有持續學習與自我更新的能力。',
  屋上土: '遮風擋雨的庇護之土，有建築與系統規劃感，重視家庭與歸屬。',
  霹靂火: '瞬間破局的迅猛之火，反應極快、敢想敢做，關鍵時刻爆發力強。',
  松柏木: '經冬不凋的定力之木，原則堅定、耐力十足，時間越久越顯價值。',
  長流水: '綿延不斷的遠行之水，思維長遠、善於布局跨界與持續經營。',
  砂中金: '淘洗見光的精細之金，重視細節打磨，適合精耕高門檻專業領域。',
  山下火: '溫煦照人的暖光之火，待人真誠有溫度，擅長以柔克剛凝聚信任。',
  平地木: '扎根厚土的成材之木，務實踏實、重視長期複利與穩步成長。',
  壁上土: '修飾承托的雅緻之土，有審美與結構意識，擅長把細節做到位。',
  金箔金: '流光溢彩的展示之金，自帶美感與鏡頭感，擅長品牌與形象塑造。',
  覆燈火: '靜夜照明的智慧之火，思考深刻、適合研究、顧問與療癒陪伴。',
  天河水: '高潔寬廣的星漢之水，格局超脫、富有想像力與人文關懷。',
  大驛土: '四通八達的樞紐之土，視野廣闊、善於跨區協作與資源調度。',
  钗钏金: '精巧典雅的飾玉之金，品味敏銳、人際圓融且注重生活儀式感。',
  桑柘木: '滋養眾生的實用之木，低調務實、專注於能真正幫到別人的事。',
  大溪水: '奔騰向前的開拓之水，行動力充沛、勇於迎接新環境與新挑戰。',
  沙中土: '細密包容的融合之土，彈性大、善於調和不同立場與整合意見。',
  天上火: '光明普照的坦蕩之火，心胸開闊、有理想抱負且容易成為焦點。',
  石榴木: '逆境開花結果的韌性之木，外柔內剛、目標感清晰且成果豐實。',
  大海水: '海納百川的寬廣之水，器量宏大、能容百態，適合宏觀布局與遠航。',
};

const T2S_KEY_NORM: Record<string, string> = {
  年柱: '年柱', 月柱: '月柱', 日柱: '日柱', 时柱: '時柱',
  胎元: '胎元', 命宫: '命宮', 身宫: '身宮', 大运: '大運', 流年: '流年', 年運: '流年', 流月: '流月', 月運: '流月',
  主星: '主星', 天干: '天干', 地支: '地支', 藏干副星: '藏干副星', '蔵干・副星': '藏干副星', '蔵干副星': '藏干副星',
  星运: '星運', 星運: '星運', 自坐: '自坐', 空亡: '空亡', 纳音: '納音', 納音: '納音', 神煞: '神煞',
  劫财: '劫財', 伤官: '傷官', 偏财: '偏財', 正财: '正財', 七杀: '七殺',
  长生: '長生', 冠带: '冠帶', 冠帯: '冠帶', 临官: '臨官', 建禄: '建祿', 绝: '絕', 絶: '絕', 养: '養',
  天乙贵人: '天乙貴人', 天官贵人: '天官貴人', 太极贵人: '太極貴人', 十干学堂: '十干學堂',
  福星贵人: '福星貴人', 三奇贵人: '三奇貴人', 文昌贵人: '文昌貴人', 驿马: '驛馬', 駅馬: '驛馬',
  华盖: '華蓋', 将星: '將星', 禄神: '祿神', 红鸾: '紅鸞', 天德贵人: '天德貴人', 天徳貴人: '天德貴人',
  月德贵人: '月德貴人', 月徳貴人: '月德貴人', 国印贵人: '國印貴人', 国印貴人: '國印貴人', 金舆: '金輿',
  '元男(日干)': '元男', '元女(日干)': '元女', 日主: '元男', 日干: '元男',
  頭: '頭',
};

function normalizeLookupKey(raw: string): string {
  const trimmed = raw.trim();
  if (CORE_GLOSSARY[trimmed]) return trimmed;
  if (T2S_KEY_NORM[trimmed]) return T2S_KEY_NORM[trimmed];
  return trimmed;
}

function buildCoreTermExplanation(
  rawTerm: string,
  canonicalKey: string,
  entry: RawEntry,
  lang: Lang,
  contextNote?: string
): TermExplanation {
  if (lang === 'ja-JP') {
    const ja = japanese().BAZI_GLOSSARY_JA[canonicalKey];
    if (ja) {
      return {
        title: rawTerm,
        category: ja.category,
        summary: ja.summary,
        classicalSource: ja.source,
        classicalQuote: ja.quote,
        formula: ja.formula,
        contextNote,
        spiritId: entry.spiritId,
      };
    }
  }
  return {
    title: rawTerm,
    category: adaptZh(entry.category, lang),
    summary: adaptZh(entry.summary, lang),
    classicalSource: adaptZh(entry.source, lang),
    classicalQuote: entry.quote ? adaptZh(entry.quote, lang) : undefined,
    formula: entry.formula ? adaptZh(entry.formula, lang) : undefined,
    contextNote,
    spiritId: entry.spiritId,
  };
}

/**
 * Look up any BaZi term (pillar, Ten God, 12 life stage, ShenSha, GanZhi relation, or NaYin)
 * and return structured plain-language explanation + classical source citation.
 */
export function lookupBaziTerm(rawTerm: string, lang: Lang, contextNote?: string): TermExplanation {
  const key = normalizeLookupKey(rawTerm);
  const exact = CORE_GLOSSARY[key];

  if (exact) {
    return buildCoreTermExplanation(rawTerm, key, exact, lang, contextNote);
  }

  // Dynamic match for GanZhi Notice phrases (e.g., "子午六沖", "甲己合化土", "歲運並臨（...）")
  const relationMatchers: [RegExp, string][] = [
    [/歲運並臨|岁运并临|歳運並臨/, '歲運並臨'],
    [/天克地沖|天克地冲|天剋地冲/, '天克地沖'],
    [/伏吟/, '伏吟'],
    [/三會|三会/, '三會局'],
    [/三合/, '三合局'],
    [/半合/, '半合'],
    [/六合|支合/, '六合'],
    [/六沖|六冲/, '六沖'],
    [/自刑/, '自刑'],
    [/刑/, '相刑'],
    [/害/, '相害'],
    [/破/, '相破'],
    [/相合|合化|干合/, '天干五合'],
    [/相沖|相冲|相剋/, '天干相沖'],
  ];
  for (const [re, targetKey] of relationMatchers) {
    if (re.test(rawTerm)) {
      const entry = CORE_GLOSSARY[targetKey];
      return buildCoreTermExplanation(rawTerm, targetKey, entry, lang, contextNote);
    }
  }

  // Dynamic match for 30 NaYin (convert TW/JP chars back to normalized key lookup)
  const normNaYin = (s: string) =>
    s
      .replace(/頭/g, '头')
      .replace(/劍|剣/g, '剑')
      .replace(/鋒/g, '锋')
      .replace(/澗/g, '涧')
      .replace(/長/g, '长')
      .replace(/楊/g, '杨')
      .replace(/爐|炉/g, '炉')
      .replace(/燈|灯/g, '灯')
      .replace(/靂/g, '雳')
      .replace(/驛|駅/g, '驿')
      .replace(/蠟|蝋/g, '蜡')
      .replace(/釵/g, '钗')
      .replace(/釧/g, '钏')
      .replace(/溪|渓/g, '溪');

  const naYinKey = normNaYin(rawTerm);

  // Match against NAYIN_DESC (keys are traditional except 钗钏金)
  const naYinFoundKey = Object.keys(NAYIN_DESC).find(
    (k) => k === rawTerm || normNaYin(k) === naYinKey
  );

  if (naYinFoundKey) {
    if (lang === 'ja-JP') {
      return {
        title: rawTerm,
        category: '六十甲子納音',
        summary: japanese().NAYIN_DESC_JA[naYinFoundKey] || NAYIN_DESC[naYinFoundKey],
        classicalSource: '『三命通会・論六十甲子納音』',
        classicalQuote: '「納音は自然万象に象を取り、気質の趣と五行の性情を補助的に観る。」',
        contextNote,
      };
    }
    return {
      title: rawTerm,
      category: adaptZh('六十甲子納音', lang),
      summary: adaptZh(NAYIN_DESC[naYinFoundKey], lang),
      classicalSource: adaptZh('《三命通會·論六十甲子納音》', lang),
      classicalQuote: adaptZh('「納音取象於自然萬物，以輔助觀察氣質韻味與五行性情。」', lang),
      contextNote,
    };
  }

  // Graceful fallback for XunKong values (e.g. "申酉", "午未")
  if (/^[子丑寅卯辰巳午未申酉戌亥]{2}$/.test(rawTerm)) {
    const entry = CORE_GLOSSARY['空亡'];
    if (lang === 'ja-JP') {
      return {
        title: `${rawTerm}（空亡）`,
        category: '旬空（空亡）詳解',
        summary: `この柱が属する甲子旬では「${rawTerm}」の二支が空亡となります。命式や大運・年運に「${rawTerm[0]}」または「${rawTerm[1]}」が現れる領域は、物質面より精神性・直感の働きが強まりやすく、六冲や合の巡る年に空が解けて現実化します。`,
        classicalSource: japanese().BAZI_GLOSSARY_JA['空亡'].source,
        classicalQuote: japanese().BAZI_GLOSSARY_JA['空亡'].quote,
        contextNote,
      };
    }
    return {
      title: `${rawTerm}（${adaptZh('空亡', lang)}）`,
      category: adaptZh('旬空詳解', lang),
      summary: adaptZh(
        `此柱所屬甲子旬中「${rawTerm}」二支落空。若四柱地支或歲運見「${rawTerm[0]}」或「${rawTerm[1]}」，代表該處能量偏重內心與精神層面，遇六沖或逢合之年則會出空顯化。`,
        lang
      ),
      classicalSource: adaptZh(entry.source, lang),
      classicalQuote: entry.quote ? adaptZh(entry.quote, lang) : undefined,
      contextNote,
    };
  }

  // Match against our full 120-star classical ShenSha encyclopedia (strip optional ×N stack badge)
  const strippedShenSha = rawTerm.replace(/×\d+$/, '').trim();
  const ssMeta = SHENSHA_BY_NAME[strippedShenSha];
  if (ssMeta) {
    const loc = getShenShaLocalizedDesc(ssMeta, lang);
    const catName =
      ssMeta.category === 'noble'
        ? '貴人吉神'
        : ssMeta.category === 'talent'
          ? '才華官祿'
          : ssMeta.category === 'charm'
            ? '桃花情緣'
            : ssMeta.category === 'special'
              ? '特殊干支神煞'
              : '歲運制化煞曜';
    const spiritLinkMap: Partial<Record<string, SpiritId>> = {
      tianyi: 'tianyi',
      fuxing: 'fuxing',
      sanqi_tian: 'sanqi',
      sanqi_di: 'sanqi',
      sanqi_ren: 'sanqi',
      tiande: 'tiande',
      yuede: 'yuede',
      tiandehe: 'tiandehe',
      yuedehe: 'yuedehe',
      taiji: 'taiji',
      tianyi_doc: 'tianyi_doc',
      tianchu: 'tianchu',
      dexiu: 'dexiu',
      tianfu: 'tianfu',
      longde: 'longde',
      tianluo_jie: 'tianluo_jie',
      huagai: 'huagai',
      xuetang: 'xuetang',
      wenchang: 'wenchang',
      guoyin: 'guoyin',
      ciguan: 'ciguan',
      wenqu: 'wenqu',
      jinyu: 'jinyu',
      fengge: 'fengge',
      mochi: 'mochi',
      longchi: 'longchi',
      shiling: 'shiling',
      dizuo: 'dizuo',
      tianguan: 'tianguan',
      lushen: 'lushen',
      jiangxing: 'jiangxing',
      yangren: 'yangren',
      kuigang: 'kuigang',
      jinshen_ji: 'jinshen_ji',
      anlu: 'anlu',
      jiedu: 'jiedu',
      santai: 'santai',
      jin_feng: 'jin_feng',
      taohua: 'taohua',
      hongluan: 'hongluan',
      tianxi: 'tianxi',
      yima: 'yima',
      hongyan: 'hongyan',
      qiangwai_taohua: 'qiangwai_taohua',
      liuxia: 'liuxia',
      liuxiu: 'liuxiu',
      tianshe: 'tianshe',
      jinshen: 'jinshen',
      gonglu: 'gonglu',
      jialu: 'jialu',
      luma_jiaochi: 'luma_jiaochi',
      luma_tongxiang: 'luma_tongxiang',
      yutang: 'yutang',
      yuede_tiande: 'yuede_tiande',
      rilu_guishi: 'rilu_guishi',
      bianye_taohua: 'bianye_taohua',
      jiang_yin: 'jiang_yin',
    };
    return {
      title: loc.name,
      category:
        lang === 'ja-JP'
          ? `120 神煞 · ${japanese().SHENSHA_CAT_JA[ssMeta.category] || '伝統神煞'}`
          : adaptZh(`120 神煞 · ${catName}`, lang),
      summary: loc.summary,
      classicalSource: loc.source,
      formula: loc.formula,
      contextNote,
      spiritId: spiritLinkMap[ssMeta.id],
    };
  }

  if (lang === 'ja-JP') {
    return {
      title: rawTerm,
      category: '四柱推命用語',
      summary:
        '伝統的な四柱推命（子平八字）の専門用語です。命式全体の五行バランスや大運・年運の流れと併せて総合的に読み解くのが基本です。',
      classicalSource: '『三命通会』・『子平真詮』',
      contextNote,
    };
  }

  return {
    title: rawTerm,
    category: adaptZh('命理詞條', lang),
    summary: adaptZh('傳統子平八字排盤術語，建議結合整盤五行生剋與大運流年綜合參看。', lang),
    classicalSource: adaptZh('《三命通會》·《子平真詮》', lang),
    contextNote,
  };
}
