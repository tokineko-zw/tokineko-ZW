import type { DateOccasion } from './culturalTools';
import type { Lang } from './i18n';

export type RoutedTarget = 'liuyao' | 'compatibility' | 'single' | 'ziwei' | 'cultural-date' | 'cultural-dream' | 'cultural-name' | 'floor-plan' | 'palm';
export interface RouteRecommendation {
  target: RoutedTarget;
  title: string;
  badge: string;
  reason: string;
  cta: string;
  prefillQuestion?: string;
  prefillDream?: string;
  prefillOccasion?: DateOccasion;
}

const index = (lang: Lang) => lang === 'zh-CN' ? 0 : lang === 'zh-TW' ? 1 : 2;
export function ROUTER_EXAMPLES(lang: Lang): string[] {
  return [
    ['要不要接受这份 offer？','我和他合不合？','哪天适合搬家？','梦见在海边散步','今年运势如何？'],
    ['要不要接受這份 offer？','我和他合不合？','哪天適合搬家？','夢見在海邊散步','今年運勢如何？'],
    ['内定を受けるか迷う','彼との相性は？','引っ越しの吉日は？','海辺を歩く夢を見た','今年の運勢は？'],
  ][index(lang)];
}

const copy: Record<RoutedTarget, [string,string,string][]> = {
  liuyao: [['六爻问事','近期抉择','围绕一件具体的事，梳理进展和下一步。'],['六爻問事','近期抉擇','圍繞一件具體的事，梳理進展和下一步。'],['六爻占い','目先の選択','一つの出来事に絞り、状況と次の一歩を整理します。']],
  compatibility: [['双人合盘','关系','对照两人的相处节奏，找出沟通切入点。'],['雙人合盤','關係','對照兩人的相處節奏，找出溝通切入點。'],['相性診断','二人の関係','二人のペースを比べ、対話のヒントを探します。']],
  single: [['八字与紫微合参','长期方向','从性格和流年节奏看适合自己的方向。'],['八字與紫微合參','長期方向','從性格和流年節奏看適合自己的方向。'],['四柱推命と紫微斗数','長期の展望','性格や年ごとの流れから、自分に合う方向を探ります。']],
  ziwei: [['紫微斗数','星曜宫位','查看主星在十二宫的分布与含义。'],['紫微斗數','星曜宮位','查看主星在十二宮的分布與含義。'],['紫微斗数','星と宮','十二宮の主星の配置と意味を確認できます。']],
  'cultural-date': [['择日参考','日程安排','按事项比较传统历法中的候选日期。'],['擇日參考','日程安排','按事項比較傳統曆法中的候選日期。'],['日選び','日程','目的に合わせて暦の候補日を比べます。']],
  'cultural-dream': [['梦境解析','梦中意象','从梦里的场景回顾最近的心情。'],['夢境解析','夢中意象','從夢裡的場景回顧最近的心情。'],['夢の解釈','夢の象徴','夢の場面から最近の気持ちを振り返ります。']],
  'cultural-name': [['姓名解析','取名','查看姓名笔画和五格的传统解释。'],['姓名解析','取名','查看姓名筆畫和五格的傳統解釋。'],['姓名解析','名付け','画数と五格の伝統的な解釈を確認できます。']],
  'floor-plan': [['户型分析','住宅','结合平面图查看房间布局和方位。'],['戶型分析','住宅','結合平面圖查看房間配置和方位。'],['間取り分析','住まい','平面図で部屋の配置と方角を確認できます。']],
  palm: [['手相解读','掌纹','查看掌心主要纹路的传统含义。'],['手相解讀','掌紋','查看掌心主要紋路的傳統含義。'],['手相占い','手のひら','主な線の伝統的な意味を読み解きます。']],
};

const occasions: [DateOccasion, RegExp][] = [
  ['wedding', /结婚|結婚|婚[礼禮]|嫁娶|[领領][证證]|入籍|挙式/],
  ['move', /搬家|入宅|移徙|引っ?越|転居/],
  ['sign', /[签簽][约約]|合同|立券|契[约約]/],
  ['open', /[开開][业業张張店]|開幕|オープン/],
  ['travel', /出行|旅[游遊行]|出差|出張/],
  ['study', /入[学學]|考[试試]|[学學][习習]|試験|勉強/],
];

export function routeUserQuestion(rawText: string, lang: Lang): { primary: RouteRecommendation; secondary?: RouteRecommendation } | null {
  const text = rawText.trim().slice(0,120);
  if (!text) return null;
  const q = text.normalize('NFKC').replace(/\s/g,'');
  const occasion = occasions.find(([, pattern]) => pattern.test(q))?.[0];
  function recommend(target: RoutedTarget): RouteRecommendation {
    const i = index(lang);
    const [title, badge, reason] = copy[target][i];
    const result: RouteRecommendation = { target, title, badge, reason, cta: ['前往','前往',''][i] + title + (i === 2 ? 'へ' : '') };
    if (target === 'liuyao') result.prefillQuestion = text.slice(0,100);
    if (target === 'cultural-dream') result.prefillDream = text;
    if (target === 'cultural-date' && occasion) result.prefillOccasion = occasion;
    return result;
  }
  const pair = (a: RoutedTarget, b: RoutedTarget) => ({ primary: recommend(a), secondary: recommend(b) });
  if (/[梦夢][见見到里裡境中占のを]|做[梦夢]|[悪惡噩][梦夢]|解[梦夢]|夢だった|夢で|の夢|夢に|梦到|夢占い/.test(q)) return { primary: recommend('cultural-dream') };
  if (/哪天|哪一天|哪一日|哪[几幾]天|哪日|[选選]擇?吉|挑日|看日|[择擇]日|吉日|[黄黃][历曆]|日選び|良い日|日取り|好日子|[选選]日|[选選]个日/.test(q)
    || occasion && /几号|幾號|何日|いつ|日期|日子|何時|何时|什么[时時]候|什麼時候|宜忌/.test(q)) return pair('cultural-date','liuyao');
  if (/起名|取名|改名|名字|五格|[笔筆][画畫]|名付け|名づけ|姓名|画数|名前/.test(q)) return { primary: recommend('cultural-name') };
  if (/[户戶]型|間取り|缺角|九[宫宮]|[卧臥]室|客[厅廳]|風水|风水|寝室|リビング/.test(q)) return { primary: recommend('floor-plan') };
  if (/手相|掌[纹紋]|(生命|感情|事[业業]|智慧|知能|運命)[线線]/.test(q)) return { primary: recommend('palm') };
  if (/我[和跟与與][他她]|合不合|合[盘盤婚]|相性|[复復複]合|[暧曖]昧|合伙人|合夥人|恋人|戀人|夫妻相[处處]|夫婦|復縁|两个人|兩個人/.test(q)) return pair('compatibility','liuyao');
  if (/要不要|能不能|能否|[还還]是|[选選]A或B|offer|面[试試]|考[试試][结結]果|[谈談]判|[丢丟]了|找不到|[寻尋]物|下[周週]|近期[这這]件事|起卦|占卜|迷う|迷って|どちら|どっち|失くした|なくした|落とした|紛失|見つからない|探し物|来週|交渉|内定|合否|試験結果|すべき|成不成/i.test(q)) return pair('liuyao','single');
  if (/紫微|十二[宫宮]|四化|[杀殺]破狼|主星|[命夫妻官禄祿帛移德宅疾厄嗣女母弟身][宫宮]|天機|天机|破軍|破军|貪狼|贪狼/.test(q)) return pair('ziwei','single');
  return pair('single','ziwei');
}
