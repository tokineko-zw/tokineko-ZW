import { Solar } from 'lunar-javascript';
import {
  computeDualChart,
  type BirthInput,
  type ElementKey,
  type FullChartResult,
} from './astroEngine';
import type { Lang } from './i18n';

export type TenGodKey =
  | 'bijian'
  | 'jiecai'
  | 'shishen'
  | 'shangguan'
  | 'piancai'
  | 'zhengcai'
  | 'qisha'
  | 'zhengguan'
  | 'pianyin'
  | 'zhengyin';

export type BranchRelationKey = 'liuhe' | 'sanhe' | 'chong' | 'xing' | 'hai' | 'neutral';

export interface PersonalDailyFortuneResult {
  dateKey: string;
  solarLabel: string;
  lunarLabel: string;
  todayGanZhi: string;
  todayGan: string;
  todayZhi: string;
  todayElement: ElementKey;
  ownerName: string;
  dayMaster: string;
  dayMasterElement: ElementKey;
  natalDayPillar: string;
  favorableElements: ElementKey[];
  hitsFavorable: boolean;
  tenGodKey: TenGodKey;
  tenGodLabel: string;
  branchRelation: BranchRelationKey;
  branchRelationLabel: string;
  overallScore: number;
  careerScore: number;
  wealthScore: number;
  moodScore: number;
  gradeLabel: string;
  headline: string;
  dailyTip: string;
  dos: [string, string];
  donts: string;
  luckyColor: string;
  luckyHour: string;
}

const STEM_META: Record<string, { el: ElementKey; yinYang: 'yang' | 'yin' }> = {
  甲: { el: 'wood', yinYang: 'yang' },
  乙: { el: 'wood', yinYang: 'yin' },
  丙: { el: 'fire', yinYang: 'yang' },
  丁: { el: 'fire', yinYang: 'yin' },
  戊: { el: 'earth', yinYang: 'yang' },
  己: { el: 'earth', yinYang: 'yin' },
  庚: { el: 'metal', yinYang: 'yang' },
  辛: { el: 'metal', yinYang: 'yin' },
  壬: { el: 'water', yinYang: 'yang' },
  癸: { el: 'water', yinYang: 'yin' },
};

const BRANCH_ELEMENT: Record<string, ElementKey> = {
  子: 'water',
  丑: 'earth',
  寅: 'wood',
  卯: 'wood',
  辰: 'earth',
  巳: 'fire',
  午: 'fire',
  未: 'earth',
  申: 'metal',
  酉: 'metal',
  戌: 'earth',
  亥: 'water',
};

const GENERATES: Record<ElementKey, ElementKey> = {
  wood: 'fire',
  fire: 'earth',
  earth: 'metal',
  metal: 'water',
  water: 'wood',
};

const CONTROLS: Record<ElementKey, ElementKey> = {
  wood: 'earth',
  fire: 'metal',
  earth: 'water',
  metal: 'wood',
  water: 'fire',
};

const LIU_HE = new Set(['子丑', '丑子', '寅亥', '亥寅', '卯戌', '戌卯', '辰酉', '酉辰', '巳申', '申巳', '午未', '未午']);
const SAN_HE_PAIRS = new Set([
  '申子', '子申', '子辰', '辰子', '申辰', '辰申',
  '亥卯', '卯亥', '卯未', '未卯', '亥未', '未亥',
  '寅午', '午寅', '午戌', '戌午', '寅戌', '戌寅',
  '巳酉', '酉巳', '酉丑', '丑酉', '巳丑', '丑巳',
]);
const CHONG = new Set(['子午', '午子', '丑未', '未丑', '寅申', '申寅', '卯酉', '酉卯', '辰戌', '戌辰', '巳亥', '亥巳']);
const HAI = new Set(['子未', '未子', '丑午', '午丑', '寅巳', '巳寅', '卯辰', '辰卯', '申亥', '亥申', '酉戌', '戌酉']);
const XING = new Set(['子卯', '卯子', '寅巳', '巳寅', '巳申', '申巳', '丑戌', '戌丑', '戌未', '未戌', '辰辰', '午午', '酉酉', '亥亥']);

function deriveTenGod(natalStem: string, targetStem: string): TenGodKey {
  const dm = STEM_META[natalStem] || STEM_META['甲'];
  const tg = STEM_META[targetStem] || STEM_META['甲'];
  const samePolarity = dm.yinYang === tg.yinYang;

  if (dm.el === tg.el) return samePolarity ? 'bijian' : 'jiecai';
  if (GENERATES[dm.el] === tg.el) return samePolarity ? 'shishen' : 'shangguan';
  if (CONTROLS[dm.el] === tg.el) return samePolarity ? 'piancai' : 'zhengcai';
  if (CONTROLS[tg.el] === dm.el) return samePolarity ? 'qisha' : 'zhengguan';
  return samePolarity ? 'pianyin' : 'zhengyin';
}

function deriveBranchRelation(natalBranch: string, todayBranch: string): BranchRelationKey {
  const pair = `${natalBranch}${todayBranch}`;
  if (LIU_HE.has(pair)) return 'liuhe';
  if (SAN_HE_PAIRS.has(pair)) return 'sanhe';
  if (CHONG.has(pair)) return 'chong';
  if (HAI.has(pair)) return 'hai';
  if (XING.has(pair)) return 'xing';
  return 'neutral';
}

interface TenGodCopy {
  label: string;
  headline: string;
  tip: string;
  dos: [string, string];
  donts: string;
  careerDelta: number;
  wealthDelta: number;
  moodDelta: number;
}

const TEN_GOD_COPY: Record<Lang, Record<TenGodKey, TenGodCopy>> = {
  'zh-TW': {
    bijian: {
      label: '比肩日',
      headline: '自主節奏感強，適合獨立收尾與推進手邊主線',
      tip: '今天做事照自己的節奏最順，重要決定不必過度看他人臉色，先把自己能掌控的進度收斂落地。',
      dos: ['專注完成拖延已久的單人任務', '與同頻夥伴平起平坐交換想法'],
      donts: '避免為面子硬扛或跟人暗中較勁',
      careerDelta: 6,
      wealthDelta: 0,
      moodDelta: 4,
    },
    jiecai: {
      label: '劫財日',
      headline: '人際熱鬧、點子多，但花錢與承諾都要留三分餘地',
      tip: '今天容易遇到邀約、揪團或臨時開銷，把精力用在社交破冰與腦力激盪很不錯，但刷卡前先停 10 秒。',
      dos: ['主動聯繫人脈、擴展合作話題', '把預算設好上限再出門消費'],
      donts: '避免衝動購物、借貸或替人背書',
      careerDelta: 3,
      wealthDelta: -8,
      moodDelta: 5,
    },
    shishen: {
      label: '食神日',
      headline: '靈感溫潤、心境舒展，最宜創作、美食與輕鬆會友',
      tip: '今天是難得的回血吉日！適合慢下來整理作品、約喜歡的人吃頓好料，好點子往往在放鬆時冒出來。',
      dos: ['產出內容、規劃長期作品或複盤', '犒賞自己一頓好餐或散步放空'],
      donts: '避免過度安逸而忘記重要的截稿時間',
      careerDelta: 5,
      wealthDelta: 6,
      moodDelta: 12,
    },
    shangguan: {
      label: '傷官日',
      headline: '表達欲與洞察力爆棚，適合破局提案，說話記得加柔光',
      tip: '你今天一眼就能看穿問題盲點，把鋒利留給解題與創作，面對主管或親密對象時多加一句緩衝語氣。',
      dos: ['提出跳脫框架的新方案或改版', '把憋著的靈感寫成文字或筆記'],
      donts: '避免一時嘴快吐槽或正面硬槓權威',
      careerDelta: 8,
      wealthDelta: 4,
      moodDelta: -3,
    },
    piancai: {
      label: '偏財日',
      headline: '機會嗅覺靈敏，利洽談資源、副業靈感與靈活變現',
      tip: '今天對市場與人情脈動特別敏銳，主動釋放合作訊號或盤點副業渠道，容易收穫意外的小驚喜。',
      dos: ['推進報價、商務洽談或整理客戶清單', '檢視投資配置與額外收入靈感'],
      donts: '避免貪快追高或同時開太多戰線',
      careerDelta: 6,
      wealthDelta: 12,
      moodDelta: 5,
    },
    zhengcai: {
      label: '正財日',
      headline: '踏實耕耘見真章，適合簽約、理財記帳與推進正職成果',
      tip: '今天一分耕耘換一分收穫，把心思放在務實交付、核對帳目與穩定進度上，安全感與成果都會同步上升。',
      dos: ['處理合約、帳務、專案交付與報表', '給伴侶或家人一份務實的小照顧'],
      donts: '避免為了省小錢而忽略長期品質',
      careerDelta: 9,
      wealthDelta: 10,
      moodDelta: 6,
    },
    qisha: {
      label: '七殺日',
      headline: '決斷與抗壓拉滿，適合攻堅難題，留意別讓神經繃太緊',
      tip: '今天適合啃下最難纏的硬骨頭或果斷斷捨離，事情一件一件拆解就能贏；晚上務必留半小時靜心降壓。',
      dos: ['直接處理最關鍵、最難拖的待辦事項', '以高強度運動或早睡釋放壓力'],
      donts: '避免情緒上頭做不可逆的激烈決定',
      careerDelta: 10,
      wealthDelta: 2,
      moodDelta: -7,
    },
    zhengguan: {
      label: '正官日',
      headline: '秩序與貴人運佳，適合對接高層、建立規範與樹立口碑',
      tip: '今天特別容易獲得信賴與正面評價，保持準時、條理分明的專業狀態，該爭取的資源大方開口。',
      dos: ['回報關鍵進度、面試或對接重要對象', '整理行程表與文件，建立清晰秩序'],
      donts: '避免過度自我苛求而給自己太大壓力',
      careerDelta: 11,
      wealthDelta: 5,
      moodDelta: 4,
    },
    pianyin: {
      label: '偏印日',
      headline: '直覺敏銳、思緒深沉，適合獨立研究與玄學／策略複盤',
      tip: '今天不適合硬撐無效社交，給自己一段安靜獨處時間，許多卡關許久的想法會在安靜中突然通透。',
      dos: ['深度閱讀、複盤策略或研究冷門技能', '遠離雜訊，早點關掉不必要通知'],
      donts: '避免胡思亂想、過度解讀別人的沉默',
      careerDelta: 4,
      wealthDelta: -2,
      moodDelta: -2,
    },
    zhengyin: {
      label: '正印日',
      headline: '貴人護持、氣場安穩，最適合學習進修、求助前輩與養生',
      tip: '今天自帶溫和的貴人氣場，遇到不確定的事不妨向信賴的前輩或師友請益，也能好好補眠調養元氣。',
      dos: ['向貴人／導師請教或整理重要知識筆記', '早睡、泡熱茶或整理居家書桌'],
      donts: '避免光想不動，記得挑一件小事立刻開工',
      careerDelta: 7,
      wealthDelta: 3,
      moodDelta: 10,
    },
  },
  'zh-CN': {
    bijian: {
      label: '比肩日',
      headline: '自主节奏感强，适合独立收尾与推进手头主线',
      tip: '今天按自己的节奏做事最顺手，重要决定不必过度迁就他人，先把自己能掌控的进度稳稳落地。',
      dos: ['专注完成拖延已久的单人任务', '与同频伙伴平等交流新想法'],
      donts: '避免为面子硬扛或暗中较劲',
      careerDelta: 6,
      wealthDelta: 0,
      moodDelta: 4,
    },
    jiecai: {
      label: '劫财日',
      headline: '人际热闹、点子多，但花钱与承诺都要留三分余地',
      tip: '今天容易遇到邀约或临时开销，把精力用在社交破冰与头脑风暴很合适，但下单前先停 10 秒。',
      dos: ['主动联系关键人脉、扩展合作话题', '给今日消费设好预算上限'],
      donts: '避免冲动消费、借贷或轻易替人担保',
      careerDelta: 3,
      wealthDelta: -8,
      moodDelta: 5,
    },
    shishen: {
      label: '食神日',
      headline: '灵感温润、心境舒展，最宜创作、美食与轻松会友',
      tip: '今天是难得的回血吉日！适合慢下来打磨作品、约喜欢的人吃顿好饭，好灵感往往在放松时浮现。',
      dos: ['输出内容、打磨长期作品或复盘', '犒赏自己一顿美食或散步放空'],
      donts: '避免过于放松而错过重要截止节点',
      careerDelta: 5,
      wealthDelta: 6,
      moodDelta: 12,
    },
    shangguan: {
      label: '伤官日',
      headline: '表达欲与洞察力爆棚，适合破局提案，沟通记得加柔光',
      tip: '你今天一眼就能看穿问题盲点，把锋利留给解题与创意，面对上司或亲近之人时多加一句缓冲。',
      dos: ['提出跳脱常规的新方案或优化思路', '把积攒的灵感整理成文章或笔记'],
      donts: '避免一时嘴快吐槽或正面硬顶权威',
      careerDelta: 8,
      wealthDelta: 4,
      moodDelta: -3,
    },
    piancai: {
      label: '偏财日',
      headline: '机会嗅觉灵敏，利洽谈资源、副业灵感与灵活变现',
      tip: '今天对市场与人情脉动特别敏锐，主动释放合作信号或盘点副业渠道，容易收获意外的小惊喜。',
      dos: ['推进报价、商务洽谈或盘点客户清单', '复盘理财配置与额外增收渠道'],
      donts: '避免贪快追高或同时铺开太多战线',
      careerDelta: 6,
      wealthDelta: 12,
      moodDelta: 5,
    },
    zhengcai: {
      label: '正财日',
      headline: '踏实耕耘见真章，适合签约、理财记账与推进正职成果',
      tip: '今天一分耕耘换一分收获，把精力放在务实交付、核对账目与稳定进度上，安全感与成果都会同步提升。',
      dos: ['处理合同、账务、项目交付与报表', '给伴侣或家人一份务实的小关心'],
      donts: '避免为了省小钱而忽视长期品质',
      careerDelta: 9,
      wealthDelta: 10,
      moodDelta: 6,
    },
    qisha: {
      label: '七杀日',
      headline: '决断与抗压拉满，适合攻坚难题，留意别让神经绷太紧',
      tip: '今天适合啃下最难缠的硬骨头或果断断舍离，逐个拆解就能赢；晚上务必留半小时静心降压。',
      dos: ['优先攻克最关键、最难拖的待办事项', '用运动或早睡释放紧绷压力'],
      donts: '避免情绪上头做不可逆的激烈决定',
      careerDelta: 10,
      wealthDelta: 2,
      moodDelta: -7,
    },
    zhengguan: {
      label: '正官日',
      headline: '秩序与贵人运佳，适合对接高层、建立规范与树立口碑',
      tip: '今天很容易获得信赖与正面评价，保持准时、条理分明的专业状态，该争取的资源大方开口。',
      dos: ['汇报关键进度、面试或对接重要对象', '梳理日程与文档，建立清晰秩序'],
      donts: '避免过度自我苛求而徒增焦虑',
      careerDelta: 11,
      wealthDelta: 5,
      moodDelta: 4,
    },
    pianyin: {
      label: '偏印日',
      headline: '直觉敏锐、思绪深沉，适合独立研究与深度复盘',
      tip: '今天不必硬撑无效社交，给自己一段安静独处的时间，许多卡关许久的思路会在静谧中突然通透。',
      dos: ['深度阅读、策略复盘或钻研专长技能', '屏蔽杂音，减少无意义的刷屏'],
      donts: '避免胡思乱想、过度解读他人的沉默',
      careerDelta: 4,
      wealthDelta: -2,
      moodDelta: -2,
    },
    zhengyin: {
      label: '正印日',
      headline: '贵人护持、气场安稳，最适合学习进修、请教前辈与养身',
      tip: '今天自带温和的贵人气场，拿不准的事不妨向信赖的前辈或朋友请教，也能好好补觉调养元气。',
      dos: ['向贵人／导师请教或整理知识笔记', '早睡、喝热茶或整理书桌空间'],
      donts: '避免想得多动得少，挑一件小事立刻开工',
      careerDelta: 7,
      wealthDelta: 3,
      moodDelta: 10,
    },
  },
  'ja-JP': {
    bijian: {
      label: '比肩の日',
      headline: 'マイペースに主軸を進めやすい日。単独作業の仕上げに最適',
      tip: '周囲に合わせすぎず、自分のリズムで進めるほど成果が出ます。今抱えている重要タスクを一つ着実に終わらせましょう。',
      dos: ['後回しにしていた個人タスクを仕上げる', '気の合う仲間と対等に意見交換する'],
      donts: '意地を張って無理な競争をしない',
      careerDelta: 6,
      wealthDelta: 0,
      moodDelta: 4,
    },
    jiecai: {
      label: '劫財の日',
      headline: '人付き合いが活発になる日。交流は吉、出費だけは慎重に',
      tip: '誘いや思わぬ出費が増えやすい流れ。人脈づくりや企画会議には好調ですが、買い物や約束は一呼吸おいて決めると安心です。',
      dos: ['新しいつながりや情報交換を楽しむ', '今日の予算上限を先に決めておく'],
      donts: '衝動買いや安易な金銭の貸し借りを避ける',
      careerDelta: 3,
      wealthDelta: -8,
      moodDelta: 5,
    },
    shishen: {
      label: '食神の日',
      headline: '心がほどけ発想が豊かになる充電日。創作と美食が運気を底上げ',
      tip: '肩の力を抜くほど良いアイデアが降りてくる穏やかな吉日。好きな食事や散歩で気分を整えると運勢が自然に上向きます。',
      dos: ['創作・発信・じっくりした振り返り', '美味しい食事やリラックス時間を確保する'],
      donts: '気が緩みすぎて締切を忘れないように注意',
      careerDelta: 5,
      wealthDelta: 6,
      moodDelta: 12,
    },
    shangguan: {
      label: '傷官の日',
      headline: '洞察力と表現力が冴える日。提案に好機、言葉遣いだけ柔らかに',
      tip: '本質を見抜く力が鋭くなります。その鋭さは課題解決やクリエイティブに活かし、対人ではひと言クッションを添えると円満です。',
      dos: ['枠を超えた企画提案や改善案をまとめる', '浮かんだ着想を文章やメモに残す'],
      donts: '強い言い回しや感情的な反論を避ける',
      careerDelta: 8,
      wealthDelta: 4,
      moodDelta: -3,
    },
    piancai: {
      label: '偏財の日',
      headline: 'チャンスへの嗅覚が冴える日。商談・副業・人脈活用に追い風',
      tip: '流れを読む力が冴え渡る日。軽やかに連絡を入れたり新しい収入源を棚卸しすると、嬉しい広がりが生まれます。',
      dos: ['見積・商談・顧客フォローを進める', '副業や資産配分の見直しを行う'],
      donts: '焦って短期勝負に賭けすぎない',
      careerDelta: 6,
      wealthDelta: 12,
      moodDelta: 5,
    },
    zhengcai: {
      label: '正財の日',
      headline: '地道な積み上げが実を結ぶ日。契約・家計管理・堅実な前進に吉',
      tip: 'コツコツした実務がそのまま信頼と成果につながる日。数字の確認や丁寧な納品が心の安定にも直結します。',
      dos: ['契約・経理・プロジェクト納品を丁寧に進める', '身近な人へ実務的な気配りをする'],
      donts: '目先の節約に偏って長期の質を落とさない',
      careerDelta: 9,
      wealthDelta: 10,
      moodDelta: 6,
    },
    qisha: {
      label: '七殺の日',
      headline: '決断力と突破力が高まる日。難題攻略に吉、夜は意識して脱力を',
      tip: '手強い課題を一気に片づける力が出る日。優先順位を1つに絞って突破し、夜はスマホを置いて心身を休めましょう。',
      dos: ['最も重い重要課題から先に取り組む', '軽い運動や早めの就寝で緊張をほぐす'],
      donts: '勢いだけで取り返しのつかない決断をしない',
      careerDelta: 10,
      wealthDelta: 2,
      moodDelta: -7,
    },
    zhengguan: {
      label: '正官の日',
      headline: '信頼と評価が集まりやすい日。報告・交渉・規律づくりに最適',
      tip: '丁寧な姿勢がそのまま高評価につながる日。時間厳守と分かりやすい報告を心がけると、必要な支援が集まります。',
      dos: ['上司・取引先への報告や大切な面談', 'スケジュールと資料を整えて見通しを良くする'],
      donts: '完璧を求めすぎて自分を追い込みすぎない',
      careerDelta: 11,
      wealthDelta: 5,
      moodDelta: 4,
    },
    pianyin: {
      label: '偏印の日',
      headline: '直感と探究心が深まる日。静かな独学・戦略の練り直しに好適',
      tip: '無理に人に合わせるより、静かな一人時間を大切にすると滞っていた思考がすっと繋がります。',
      dos: ['深い読書・戦略の見直し・専門研究', '通知を減らして頭を静かに整える'],
      donts: '相手の反応を深読みしすぎて不安にならない',
      careerDelta: 4,
      wealthDelta: -2,
      moodDelta: -2,
    },
    zhengyin: {
      label: '正印の日',
      headline: '温かな支えに恵まれる安定日。学び・相談・心身の養生に最適',
      tip: '穏やかな引き立て運がある日。迷うことは信頼できる先輩や師に相談し、睡眠と休息も丁寧にとりましょう。',
      dos: ['信頼できる人への相談や学びの整理', '温かいお茶や早寝でエネルギーを補う'],
      donts: '考えるだけで終わらず、小さな一歩を踏み出す',
      careerDelta: 7,
      wealthDelta: 3,
      moodDelta: 10,
    },
  },
};

const BRANCH_LABELS: Record<Lang, Record<BranchRelationKey, { label: string; scoreDelta: number; note: string }>> = {
  'zh-TW': {
    liuhe: { label: '日支六合 · 貴人相助', scoreDelta: 10, note: '今日地支與你的日支相合，談事與情感溝通特別容易達成默契。' },
    sanhe: { label: '日支三合 · 氣場協同', scoreDelta: 7, note: '今日氣場與本命合拍，適合組隊合作或推進重要約會。' },
    chong: { label: '日支相沖 · 宜靜制動', scoreDelta: -9, note: '今日地支引動變動氣場，行程與溝通多留緩衝，少硬碰硬即可化險為夷。' },
    xing: { label: '日支微刑 · 留意細節', scoreDelta: -5, note: '細節與條款務必再核對一次，避免因小疏忽心煩。' },
    hai: { label: '日支相害 · 守好邊界', scoreDelta: -5, note: '少管閒事、守住自己的專注邊界，即可穩穩度過。' },
    neutral: { label: '日支平穩 · 節奏可控', scoreDelta: 2, note: '地支氣場平和無大波瀾，適合按計畫穩步前進。' },
  },
  'zh-CN': {
    liuhe: { label: '日支六合 · 贵人相助', scoreDelta: 10, note: '今日地支与你的日支相合，谈事与情感沟通特别容易达成默契。' },
    sanhe: { label: '日支三合 · 气场协同', scoreDelta: 7, note: '今日气场与本命合拍，适合组队协作或推进重要约会。' },
    chong: { label: '日支相冲 · 宜静制动', scoreDelta: -9, note: '今日地支引动变动气场，行程与沟通多留缓冲，不硬碰硬即可平稳化解。' },
    xing: { label: '日支微刑 · 留意细节', scoreDelta: -5, note: '细节与条款务必多核对一遍，避免因小疏忽心烦。' },
    hai: { label: '日支相害 · 守好边界', scoreDelta: -5, note: '少卷入无关是非、守住自己的专注边界，就能稳稳推进。' },
    neutral: { label: '日支平稳 · 节奏可控', scoreDelta: 2, note: '地支气场平和无大波澜，适合按计划稳步推进。' },
  },
  'ja-JP': {
    liuhe: { label: '日支六合 · 良縁調和', scoreDelta: 10, note: '今日の日支とあなたの本命が調和し、対話や交渉がまとまりやすい日です。' },
    sanhe: { label: '日支三合 · 協力追い風', scoreDelta: 7, note: '周囲と呼吸が合いやすく、協業や約束ごとが順調に進みます。' },
    chong: { label: '日支相冲 · 変化に柔軟', scoreDelta: -9, note: '予定の変更や揺れが起きやすい日。余白を持って柔軟に対応すれば吉に転じます。' },
    xing: { label: '日支微刑 · 細部確認', scoreDelta: -5, note: '契約や連絡の細部をもう一度見直すことで小さな行き違いを防げます。' },
    hai: { label: '日支相害 · 境界を保つ', scoreDelta: -5, note: '無理に巻き込まれず自分のペースを守ることで穏やかに過ごせます。' },
    neutral: { label: '日支平穏 · 安定進行', scoreDelta: 2, note: '大きな波乱のない穏やかな日。計画どおり一歩ずつ進められます。' },
  },
};

const LUCKY_META_BY_ELEMENT: Record<ElementKey, Record<Lang, { color: string; hour: string }>> = {
  wood: {
    'zh-TW': { color: '松石青 / 嫩竹綠', hour: '07:00–09:00（辰時）' },
    'zh-CN': { color: '松石青 / 嫩竹绿', hour: '07:00–09:00（辰时）' },
    'ja-JP': { color: '若竹グリーン・青磁色', hour: '07:00–09:00（辰の刻）' },
  },
  fire: {
    'zh-TW': { color: '硃砂紅 / 琥珀金', hour: '09:00–11:00（巳時）' },
    'zh-CN': { color: '朱砂红 / 琥珀金', hour: '09:00–11:00（巳时）' },
    'ja-JP': { color: '朱色・アンバーゴールド', hour: '09:00–11:00（巳の刻）' },
  },
  earth: {
    'zh-TW': { color: '暖玉杏 / 麥穗金', hour: '13:00–15:00（未時）' },
    'zh-CN': { color: '暖玉杏 / 麦穗金', hour: '13:00–15:00（未时）' },
    'ja-JP': { color: '生成り・サンドベージュ', hour: '13:00–15:00（未の刻）' },
  },
  metal: {
    'zh-TW': { color: '月光銀 / 象牙白', hour: '15:00–17:00（申時）' },
    'zh-CN': { color: '月光银 / 象牙白', hour: '15:00–17:00（申时）' },
    'ja-JP': { color: '月白・シルバーアイボリー', hour: '15:00–17:00（申の刻）' },
  },
  water: {
    'zh-TW': { color: '星空靛 / 紫晶藍', hour: '17:00–19:00（酉時）' },
    'zh-CN': { color: '星空靛 / 紫晶蓝', hour: '17:00–19:00（酉时）' },
    'ja-JP': { color: '夜空インディゴ・紫水晶', hour: '17:00–19:00（酉の刻）' },
  },
};

function clampScore(v: number): number {
  return Math.max(58, Math.min(96, Math.round(v)));
}

export function computePersonalDailyFortune(
  inputOrChart: BirthInput | FullChartResult,
  lang: Lang,
  nowDate = new Date()
): PersonalDailyFortuneResult {
  const chart: FullChartResult =
    'bazi' in inputOrChart ? inputOrChart : computeDualChart(inputOrChart, lang);

  const solar = Solar.fromYmd(nowDate.getFullYear(), nowDate.getMonth() + 1, nowDate.getDate());
  const lunar = solar.getLunar();
  const dateKey = `${solar.getYear()}-${String(solar.getMonth()).padStart(2, '0')}-${String(solar.getDay()).padStart(2, '0')}`;
  const todayGanZhi = lunar.getDayInGanZhi();
  const todayGan = todayGanZhi.slice(0, 1);
  const todayZhi = todayGanZhi.slice(1, 2);
  const todayElement: ElementKey = STEM_META[todayGan]?.el || 'earth';
  const todayZhiElement: ElementKey = BRANCH_ELEMENT[todayZhi] || 'earth';

  const dayPillar = chart.bazi.pillars[2];
  const natalStem = dayPillar.gan;
  const natalBranch = dayPillar.zhi;
  const favorableElements = chart.bazi.strength.favorableElements || [];
  const hitsFavorable =
    favorableElements.includes(todayElement) || favorableElements.includes(todayZhiElement);

  const tenGodKey = deriveTenGod(natalStem, todayGan);
  const branchRelation = deriveBranchRelation(natalBranch, todayZhi);

  const tgCopy = TEN_GOD_COPY[lang][tenGodKey];
  const brInfo = BRANCH_LABELS[lang][branchRelation];
  const favBonus = hitsFavorable ? 9 : 0;

  const careerScore = clampScore(74 + tgCopy.careerDelta + brInfo.scoreDelta * 0.4 + favBonus * 0.7);
  const wealthScore = clampScore(72 + tgCopy.wealthDelta + brInfo.scoreDelta * 0.4 + favBonus * 0.8);
  const moodScore = clampScore(75 + tgCopy.moodDelta + brInfo.scoreDelta * 0.6 + favBonus * 0.5);
  const overallScore = clampScore((careerScore * 0.38 + wealthScore * 0.32 + moodScore * 0.3) + (hitsFavorable ? 3 : 0));

  const gradeLabel =
    overallScore >= 86
      ? lang === 'ja-JP'
        ? '大吉・追い風'
        : lang === 'zh-CN'
          ? '顺风上吉'
          : '順風上吉'
      : overallScore >= 76
        ? lang === 'ja-JP'
          ? '好調・前進吉'
          : lang === 'zh-CN'
            ? '平顺向好'
            : '平順向好'
        : overallScore >= 68
          ? lang === 'ja-JP'
            ? '穏健・着実'
            : lang === 'zh-CN'
              ? '稳中求进'
              : '穩中求進'
          : lang === 'ja-JP'
            ? '静養・慎重'
            : lang === 'zh-CN'
              ? '宜静待时'
              : '宜靜待時';

  const luckyEl = favorableElements[0] || chart.bazi.lackingElement || todayElement;
  const luckyMeta = LUCKY_META_BY_ELEMENT[luckyEl][lang];

  const solarLabel =
    lang === 'ja-JP'
      ? `${solar.getYear()}年${solar.getMonth()}月${solar.getDay()}日`
      : `${solar.getYear()} 年 ${solar.getMonth()} 月 ${solar.getDay()} 日`;
  const lunarLabel =
    lang === 'ja-JP'
      ? `旧暦 ${lunar.getMonthInChinese()}月${lunar.getDayInChinese()}`
      : lang === 'zh-CN'
        ? `农历${lunar.getMonthInChinese()}月${lunar.getDayInChinese()}`
        : `農曆${lunar.getMonthInChinese()}月${lunar.getDayInChinese()}`;

  const ownerFallback = lang === 'ja-JP' ? 'あなた' : lang === 'zh-CN' ? '命主' : '命主';
  const dailyTip = `${tgCopy.tip} ${brInfo.note}`;

  return {
    dateKey,
    solarLabel,
    lunarLabel,
    todayGanZhi,
    todayGan,
    todayZhi,
    todayElement,
    ownerName: chart.input.name?.trim() || ownerFallback,
    dayMaster: chart.bazi.dayMaster,
    dayMasterElement: chart.bazi.dayMasterElement,
    natalDayPillar: `${natalStem}${natalBranch}`,
    favorableElements,
    hitsFavorable,
    tenGodKey,
    tenGodLabel: tgCopy.label,
    branchRelation,
    branchRelationLabel: brInfo.label,
    overallScore,
    careerScore,
    wealthScore,
    moodScore,
    gradeLabel,
    headline: tgCopy.headline,
    dailyTip,
    dos: tgCopy.dos,
    donts: tgCopy.donts,
    luckyColor: luckyMeta.color,
    luckyHour: luckyMeta.hour,
  };
}
