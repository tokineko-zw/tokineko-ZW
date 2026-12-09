import { Solar } from 'lunar-javascript';
import type { Lang } from './i18n';

export type StickRankKey = 'top' | 'high' | 'mid' | 'calm';

export interface LocalizedStickCopy {
  rankLabel: string;
  title: string;
  poem: [string, string, string, string];
  overall: string;
  career: string;
  love: string;
  luckyColorName: string;
  luckyDirection: string;
  actionTip: string;
}

export interface FortuneStick {
  id: number;
  code: string;
  rank: StickRankKey;
  luckyColorHex: string;
  copy: Record<Lang, LocalizedStickCopy>;
}

export interface TodayAlmanac {
  dateKey: string; // YYYY-MM-DD
  solarLabel: string;
  lunarLabel: string;
  ganZhiLine: string;
  dayGanZhi: string;
  dayNaYin: string;
  jieQi: string;
  yi: string[];
  ji: string[];
}

export interface DailyDrawRecord {
  dateKey: string;
  stickId: number;
  streak: number;
  extraDrawsToday: number;
}

const STORAGE_KEY = 'tokineko_daily_fortune_v1';

export const FORTUNE_STICKS: FortuneStick[] = [
  {
    id: 1,
    code: '第一籤',
    rank: 'top',
    luckyColorHex: '#6B8874',
    copy: {
      'zh-TW': {
        rankLabel: '上上籤',
        title: '春風拂柳 · 萬象更新',
        poem: ['久蟄青雲今始開', '東風送暖入蓬萊', '莫嫌前路山重疊', '自有貴人攜手來'],
        overall: '今日氣場清朗通達，過去停滯的計畫開始鬆動，適合主動破冰與啟動新局。',
        career: '提案與合作易得長輩或決策者點頭，把重點放在最具價值的第一件事。',
        love: '相處節奏溫潤自然，主動發出一句關心或邀約，能迅速拉近彼此距離。',
        luckyColorName: '竹青',
        luckyDirection: '正東',
        actionTip: '上午完成一件拖延已久的關鍵回覆。',
      },
      'zh-CN': {
        rankLabel: '上上签',
        title: '春风拂柳 · 万象更新',
        poem: ['久蛰青云今始开', '东风送暖入蓬莱', '莫嫌前路山重叠', '自有贵人携手来'],
        overall: '今日气场清朗通达，过去停滞的计划开始松动，适合主动破冰与启动新局。',
        career: '提案与合作易得前辈或决策者点头，把精力聚焦在最具价值的第一件事。',
        love: '相处节奏温润自然，主动发出一句关心或邀约，能迅速拉近彼此距离。',
        luckyColorName: '竹青',
        luckyDirection: '正东',
        actionTip: '上午完成一件拖延已久的关键回复。',
      },
      'ja-JP': {
        rankLabel: '大吉',
        title: '春風払柳・万象更新',
        poem: ['久しく閉ざせし青雲いま開く', '東風あたたかく蓬莱へ吹く', '山重なる前路を憂うなかれ', '貴人おのずと手を携え来らん'],
        overall: '停滞していた流れが軽やかに動き出す日。新しい一歩や連絡の再開に追い風が吹きます。',
        career: '提案や相談が通りやすい好機。一番大切な案件から着手すると成果が拡大します。',
        love: '柔らかな空気感が味方に。短い一言でも自分から声をかけると距離が縮まります。',
        luckyColorName: '竹青（グリーン）',
        luckyDirection: '東',
        actionTip: '午前中に後回しにしていた大切な連絡を1件済ませる。',
      },
    },
  },
  {
    id: 2,
    code: '第二籤',
    rank: 'high',
    luckyColorHex: '#4E6174',
    copy: {
      'zh-TW': {
        rankLabel: '上吉籤',
        title: '秋水長天 · 澄明見底',
        poem: ['一江秋水碧於天', '月映寒潭意自閒', '靜裡觀機方得妙', '不爭先處反居先'],
        overall: '今日宜靜觀其變，心越穩越能看穿表象背後的真實邏輯，避免被他人情緒牽動。',
        career: '適合整理數據、核對條款與策略推演，低調深耕反而能搶占先機。',
        love: '留一點呼吸空間給彼此，不急著追問答案，對方反而會主動向你靠近。',
        luckyColorName: '黛藍',
        luckyDirection: '正北',
        actionTip: '泡一杯熱茶，用 15 分鐘整理本週優先清單。',
      },
      'zh-CN': {
        rankLabel: '上吉签',
        title: '秋水长天 · 澄明见底',
        poem: ['一江秋水碧于天', '月映寒潭意自闲', '静里观机方得妙', '不争先处反居先'],
        overall: '今日宜静观其变，心越稳越能看穿表象背后的真实逻辑，避免被他人情绪牵动。',
        career: '适合整理数据、核对条款与策略推演，低调深耕反而能抢占先机。',
        love: '留一点呼吸空间给彼此，不急着追问答案，对方反而会主动向你靠近。',
        luckyColorName: '黛蓝',
        luckyDirection: '正北',
        actionTip: '泡一杯热茶，用 15 分钟整理本周优先清单。',
      },
      'ja-JP': {
        rankLabel: '中吉',
        title: '秋水長天・澄明見底',
        poem: ['一江の秋水、天より碧し', '月、寒潭に映りて心おのずと閑なり', '静かに機を観てこそ妙を得ん', '先を争わぬ処に却って先んず'],
        overall: '静けさの中に本質が見える日。焦って動くより一歩引いて俯瞰する方が好結果に繋がります。',
        career: '資料の見直しや戦略設計に最適。丁寧な裏付けが周囲からの信頼を高めます。',
        love: '答えを急がず余白を残すことで、相手の自然な優しさが引き出されます。',
        luckyColorName: '黛藍（ネイビー）',
        luckyDirection: '北',
        actionTip: '温かいお茶を飲みながら15分だけ今週の優先順位を整える。',
      },
    },
  },
  {
    id: 3,
    code: '第三籤',
    rank: 'top',
    luckyColorHex: '#B26255',
    copy: {
      'zh-TW': {
        rankLabel: '上上籤',
        title: '丹桂飄香 · 名利雙收',
        poem: ['十里金風桂子香', '十年磨劍露鋒芒', '此時莫負良辰景', '一步登高氣象昌'],
        overall: '能見度與說服力俱佳的一日，你的專業與審美容易被看見，適合公開發表或展示成果。',
        career: '作品曝光、面試談判或業績成交機率高，大方呈現你的亮點不必過度謙遜。',
        love: '個人魅力值走高，單身者易在社交或社群互動中吸引同頻對象。',
        luckyColorName: '絳紅',
        luckyDirection: '正南',
        actionTip: '發布一則有個人觀點的內容，或主動展示近期成果。',
      },
      'zh-CN': {
        rankLabel: '上上签',
        title: '丹桂飘香 · 名利双收',
        poem: ['十里金风桂子香', '十年磨剑露锋芒', '此时莫负良辰景', '一步登高气象昌'],
        overall: '能见度与说服力俱佳的一日，你的专业与审美容易被看见，适合公开发表或展示成果。',
        career: '作品曝光、面试谈判或业绩成交几率高，大方呈现你的亮点不必过度谦逊。',
        love: '个人魅力值走高，单身者易在社交或社媒互动中吸引同频对象。',
        luckyColorName: '绛红',
        luckyDirection: '正南',
        actionTip: '发布一则有个人观点的内容，或主动展示近期成果。',
      },
      'ja-JP': {
        rankLabel: '大吉',
        title: '丹桂飄香・名利双収',
        poem: ['十里の金風、桂の香り満つ', '十年磨きし剣いま鋒を現す', 'この良辰を逃すことなかれ', '一歩高く登れば気運さかんなり'],
        overall: '存在感と説得力が輝く日。これまで積み上げてきた実力やセンスが評価されやすいタイミングです。',
        career: '発表・商談・発信に大きな追い風。遠慮せず自分の強みを言葉にして吉。',
        love: '華やかな魅力が高まり、SNSや日常の会話から嬉しい反応が届きやすい日。',
        luckyColorName: '絳紅（えんじ）',
        luckyDirection: '南',
        actionTip: '自分の視点や成果をひとつ外に向けて発信してみる。',
      },
    },
  },
  {
    id: 4,
    code: '第四籤',
    rank: 'mid',
    luckyColorHex: '#A17D57',
    copy: {
      'zh-TW': {
        rankLabel: '中吉籤',
        title: '松間聽雨 · 蓄勢待發',
        poem: ['細雨微風入翠松', '山雲未散莫匆匆', '且將舊事細思量', '待到晴明路自通'],
        overall: '節奏稍緩並非壞事，今日是補齊細節、修正方向的好時機，切忌盲目衝刺。',
        career: '適合收尾舊任務與盤點資源，別在資訊不足時倉促簽約或承諾時程。',
        love: '留意語氣細節，把「你怎麼都不……」換成「我其實很希望……」，立刻化冰。',
        luckyColorName: '赭石',
        luckyDirection: '西南',
        actionTip: '整理桌面或手機待辦，刪掉 3 件不必要的消耗。',
      },
      'zh-CN': {
        rankLabel: '中吉签',
        title: '松间听雨 · 蓄势待发',
        poem: ['细雨微风入翠松', '山云未散莫匆匆', '且将旧事细思量', '待到晴明路自通'],
        overall: '节奏稍缓并非坏事，今日是补齐细节、修正方向的好时机，切忌盲目冲刺。',
        career: '适合收尾旧任务与盘点资源，别在信息不足时仓促签约或承诺排期。',
        love: '留意语气细节，把「你怎么都不……」换成「我其实很希望……」，立刻化冰。',
        luckyColorName: '赭石',
        luckyDirection: '西南',
        actionTip: '整理桌面或手机待办，删掉 3 件不必要的消耗。',
      },
      'ja-JP': {
        rankLabel: '吉',
        title: '松間聴雨・蓄勢待発',
        poem: ['細雨微風、翠松に入る', '山雲いまだ晴れず、急ぐことなかれ', 'しばし旧事を静かに整えよ', '晴れ渡れば道おのずと通ず'],
        overall: 'ペースを少し落とすことで運気が整う日。無理に拡大せず、足元の見直しを優先しましょう。',
        career: '未完了タスクの整理や契約条件の再確認に吉。即決より一晩寝かせる判断が堅実。',
        love: '言葉のトーンを柔らかく。責める表現より素直な希望を伝えると誤解が解けます。',
        luckyColorName: '赭石（オーカー）',
        luckyDirection: '南西',
        actionTip: 'デスクやスマホの不要な予定を3つ手放す。',
      },
    },
  },
  {
    id: 5,
    code: '第五籤',
    rank: 'high',
    luckyColorHex: '#B5A78F',
    copy: {
      'zh-TW': {
        rankLabel: '上吉籤',
        title: '白露生玉 · 財源漸聚',
        poem: ['白露清霜潤玉階', '良辰好景自然來', '精打細算非拘謹', '小水長流亦聚財'],
        overall: '務實而有收穫的一天，關於財務規劃、報價調整或副業思路會冒出清晰靈感。',
        career: '重新檢視定價或合作分潤，今日容易談出對雙方都舒服且長久的條件。',
        love: '一起吃頓好飯或分享生活小物，務實的陪伴比華麗承諾更打動人心。',
        luckyColorName: '月金',
        luckyDirection: '正西',
        actionTip: '記一筆帳，或為接下來 30 天設一個明確的收入目標。',
      },
      'zh-CN': {
        rankLabel: '上吉签',
        title: '白露生玉 · 财源渐聚',
        poem: ['白露清霜润玉阶', '良辰好景自然来', '精打细算非拘谨', '小水长流亦聚财'],
        overall: '务实而有收获的一天，关于财务规划、报价调整或副业思路会冒出清晰灵感。',
        career: '重新检视定价或合作分润，今日容易谈出对双方都舒服且长久的条件。',
        love: '一起吃顿好饭或分享生活小物，务实的陪伴比华丽承诺更打动人心。',
        luckyColorName: '月金',
        luckyDirection: '正西',
        actionTip: '记一笔账，或为接下来 30 天设一个明确的收入目标。',
      },
      'ja-JP': {
        rankLabel: '中吉',
        title: '白露生玉・財源漸聚',
        poem: ['白露清霜、玉階を潤す', '良辰好景おのずと来たる', '細やかに計るは吝嗇にあらず', '細き水も長く流れば財を成す'],
        overall: '堅実な実りが集まる日。お金の流れや価格設計、副業の仕組みを見直すと良い発見があります。',
        career: '条件交渉や予算整理がスムーズ。長期的に続く仕組みづくりにツキがあります。',
        love: '美味しい食事や日常の気遣いが絆を深めます。飾らない優しさが吉。',
        luckyColorName: '月金（シャンパンゴールド）',
        luckyDirection: '西',
        actionTip: '収支を見直し、30日後の小さな目標をひとつ書き出す。',
      },
    },
  },
  {
    id: 6,
    code: '第六籤',
    rank: 'calm',
    luckyColorHex: '#4E6174',
    copy: {
      'zh-TW': {
        rankLabel: '平籤',
        title: '孤舟泊岸 · 守心為上',
        poem: ['暮色蒼茫水拍舟', '暫收帆影避風頭', '心寬莫問明朝雨', '養得精神好遠遊'],
        overall: '外界雜音偏多，今日核心功課是「保護能量」。少滑無效資訊、早點休息勝過硬撐。',
        career: '防範溝通誤會，重要事項盡量留文字紀錄；不參與無關的派系或八卦。',
        love: '情緒敏感度略高，先照顧好自己的感受，別在疲累時做重大關係決定。',
        luckyColorName: '煙青',
        luckyDirection: '西北',
        actionTip: '今晚提早 30 分鐘放下手機，讓思緒安靜沉澱。',
      },
      'zh-CN': {
        rankLabel: '平签',
        title: '孤舟泊岸 · 守心为上',
        poem: ['暮色苍茫水拍舟', '暂收帆影避风头', '心宽莫问明朝雨', '养得精神好远游'],
        overall: '外界杂音偏多，今日核心功课是「保护能量」。少刷无效信息、早点休息胜过硬撑。',
        career: '防范沟通误会，重要事项尽量留文字记录；不参与无关的争执或八卦。',
        love: '情绪敏感度略高，先照顾好自己的感受，别在疲累时做重大关系决定。',
        luckyColorName: '烟青',
        luckyDirection: '西北',
        actionTip: '今晚提早 30 分钟放下手机，让思绪安静沉淀。',
      },
      'ja-JP': {
        rankLabel: '小吉',
        title: '孤舟泊岸・守心為上',
        poem: ['暮色ひろがり水、舟を打つ', 'しばし帆を下ろして風を避けよ', '明朝の雨を思い煩わず', '気力を養い遠き旅に備えよ'],
        overall: '周囲のノイズから距離を置き、心身を整える日。無理に結論を出さず充電を優先しましょう。',
        career: '連絡の行き違いを防ぐため、大切な合意はテキストで残しておくと安心です。',
        love: '疲れが出ると深読みしがち。大切な話し合いは元気な時間帯に回して吉。',
        luckyColorName: '煙青（スレートブルー）',
        luckyDirection: '北西',
        actionTip: '今夜はいつもより30分早くスマホを置いて休む。',
      },
    },
  },
  {
    id: 7,
    code: '第七籤',
    rank: 'high',
    luckyColorHex: '#6B8874',
    copy: {
      'zh-TW': {
        rankLabel: '上吉籤',
        title: '竹影掃階 · 靈感泉湧',
        poem: ['竹影輕搖掃石階', '清風徐來豁胸懷', '忽聞窗外新鶯語', '妙手文章自此開'],
        overall: '思維敏銳且創意十足，非常適合寫作、策劃、學習新工具或重新構思品牌方向。',
        career: '換個角度看卡關問題，靈光一閃的點子很可能是接下來半年的破口。',
        love: '聊天容易擦出思想火花，分享一本書、一首歌或一段觀點能讓彼此更懂對方。',
        luckyColorName: '翠竹',
        luckyDirection: '東南',
        actionTip: '隨手記下今天冒出的第一個靈感，並在 24 小時內做個小實驗。',
      },
      'zh-CN': {
        rankLabel: '上吉签',
        title: '竹影扫阶 · 灵感泉涌',
        poem: ['竹影轻摇扫石阶', '清风徐来豁胸怀', '忽闻窗外新莺语', '妙手文章自此开'],
        overall: '思维敏锐且创意十足，非常适合写作、策划、学习新工具或重新构思品牌方向。',
        career: '换个角度看卡关问题，灵光一闪的点子很可能是接下来半年的破口。',
        love: '聊天容易擦出思想火花，分享一本书、一首歌或一段观点能让彼此更懂对方。',
        luckyColorName: '翠竹',
        luckyDirection: '东南',
        actionTip: '随手记下今天冒出的第一个灵感，并在 24 小时内做个小实验。',
      },
      'ja-JP': {
        rankLabel: '中吉',
        title: '竹影掃階・霊感泉湧',
        poem: ['竹影ゆるやかに石階を払う', '清風わたりて胸のうち晴れやか', 'ふと窓外に初鶯の声を聞き', '妙なる着想ここより開く'],
        overall: 'ひらめきと知的好奇心が冴えわたる日。企画・執筆・学び直しに最高のコンディションです。',
        career: '行き詰まっていた課題に別角度から光が差します。小さな試作をすぐ形にして吉。',
        love: '会話が弾む日。好きな本や音楽の話題が二人の世界を自然に広げてくれます。',
        luckyColorName: '翠竹（セージグリーン）',
        luckyDirection: '南東',
        actionTip: '浮かんだアイデアをメモし、今日中に小さく試してみる。',
      },
    },
  },
  {
    id: 8,
    code: '第八籤',
    rank: 'top',
    luckyColorHex: '#B25749',
    copy: {
      'zh-TW': {
        rankLabel: '上上籤',
        title: '紅梅報喜 · 緣分來臨',
        poem: ['雪霽枝頭一點紅', '暗香浮動月明中', '有緣千里終須遇', '笑語相逢意氣同'],
        overall: '人緣與桃花氣場溫柔綻放，久未聯絡的舊友或意外結識的新夥伴會帶來好消息。',
        career: '跨界合作與口碑轉介紹運勢佳，主動維護一位關鍵客戶或合作夥伴會有驚喜。',
        love: '曖昧關係迎來明朗契機，有伴侶者適合安排一場有儀式感的晚餐約會。',
        luckyColorName: '朱砂',
        luckyDirection: '正南',
        actionTip: '主動問候一位許久未見但你很欣賞的朋友。',
      },
      'zh-CN': {
        rankLabel: '上上签',
        title: '红梅报喜 · 缘分来临',
        poem: ['雪霁枝头一点红', '暗香浮动月明中', '有缘千里终须遇', '笑语相逢意气同'],
        overall: '人缘与桃花气场温柔绽放，久未联络的旧友或意外结识的新伙伴会带来好消息。',
        career: '跨界合作与口碑转介绍运势佳，主动维护一位关键客户或合作伙伴会有惊喜。',
        love: '暧昧关系迎来明朗契机，有伴侣者适合安排一场有仪式感的晚餐约会。',
        luckyColorName: '朱砂',
        luckyDirection: '正南',
        actionTip: '主动问候一位许久未见但你很欣赏的朋友。',
      },
      'ja-JP': {
        rankLabel: '大吉',
        title: '紅梅報喜・良縁到来',
        poem: ['雪晴れの枝先に紅一点', '暗香、月明かりに漂う', '縁ある者は千里を隔てても遇う', '笑顔で交われば心おのずと通う'],
        overall: 'ご縁と人の温もりに恵まれる日。懐かしい人からの連絡や嬉しい紹介が舞い込みやすい運気です。',
        career: '紹介や口コミから新しいチャンスが生まれます。感謝の一言を添えるとさらに吉。',
        love: '関係が一歩前進しやすい好機。素直な好意や感謝を言葉にして伝えてみて。',
        luckyColorName: '朱砂（バーミリオン）',
        luckyDirection: '南',
        actionTip: 'しばらく連絡していなかった大切な友人に短い挨拶を送る。',
      },
    },
  },
  {
    id: 9,
    code: '第九籤',
    rank: 'mid',
    luckyColorHex: '#A17D57',
    copy: {
      'zh-TW': {
        rankLabel: '中吉籤',
        title: '厚土載物 · 穩步生根',
        poem: ['山嶽無言自巍然', '深耕厚土種福田', '莫羨浮雲飛去快', '根深葉茂勝千年'],
        overall: '看似平淡的一天，實則是打地基的黃金時刻。按部就班完成例行工作，會帶來意外踏實感。',
        career: '建立標準流程、整理作品集或累積長尾內容，今日付出的每一分都會在未來複利發酵。',
        love: '穩定與信任是今日關鍵詞，履行一個小小的承諾就能讓對方心安。',
        luckyColorName: '陶土',
        luckyDirection: '東北',
        actionTip: '把一件天天要做的小事固定成習慣模板。',
      },
      'zh-CN': {
        rankLabel: '中吉签',
        title: '厚土载物 · 稳步生根',
        poem: ['山岳无言自巍然', '深耕厚土种福田', '莫羡浮云飞去快', '根深叶茂胜千年'],
        overall: '看似平淡的一天，实则是打地基的黄金时刻。按部就班完成例行工作，会带来意外踏实感。',
        career: '建立标准流程、整理作品集或累积长尾内容，今日付出的每一分都会在未来复利发酵。',
        love: '稳定与信任是今日关键词，履行一个小小的承诺就能让对方心安。',
        luckyColorName: '陶土',
        luckyDirection: '东北',
        actionTip: '把一件天天要做的小事固定成习惯模板。',
      },
      'ja-JP': {
        rankLabel: '吉',
        title: '厚土載物・穏歩生根',
        poem: ['山岳は語らずしておのずと巍然たり', '厚き土を耕し福田を育む', '浮雲の速さを羨むなかれ', '根深ければ葉は千年茂らん'],
        overall: '派手さはなくても土台がしっかり固まる日。地道な積み重ねが後々大きな安心に変わります。',
        career: 'ルーチン化やドキュメント整備、長期資産になる記事づくりに最適。',
        love: '小さな約束を守ることが深い信頼につながります。落ち着いた対話を心がけて。',
        luckyColorName: '陶土（テラコッタ）',
        luckyDirection: '北東',
        actionTip: '毎日続ける作業をひとつテンプレート化して楽にする。',
      },
    },
  },
  {
    id: 10,
    code: '第十籤',
    rank: 'high',
    luckyColorHex: '#B5A78F',
    copy: {
      'zh-TW': {
        rankLabel: '上吉籤',
        title: '雲開見月 · 疑慮冰釋',
        poem: ['浮雲散盡月如鉤', '幾許心結一旦休', '莫道前塵多曲折', '回頭處處是清秋'],
        overall: '懸在心頭的小問號今日有望得到答案，適合把話說開、做減法與果斷斷捨離。',
        career: '先前卡住的審批或合作回應開始明朗，果斷放下低效專案，專注核心主線。',
        love: '誤會容易冰釋前嫌，真誠說出內心想法比猜測對方心思有效十倍。',
        luckyColorName: '月白',
        luckyDirection: '正西',
        actionTip: '果斷結束一件耗時卻沒產出的事，把時間還給自己。',
      },
      'zh-CN': {
        rankLabel: '上吉签',
        title: '云开见月 · 疑虑冰释',
        poem: ['浮云散尽月如钩', '几许心结一旦休', '莫道前尘多曲折', '回头处处是清秋'],
        overall: '悬在心头的小问号今日有望得到答案，适合把话说开、做减法与果断断舍离。',
        career: '先前卡住的审批或合作回应开始明朗，果断放下低效项目，专注核心主线。',
        love: '误会容易冰释前嫌，真诚说出内心想法比猜测对方心思有效十倍。',
        luckyColorName: '月白',
        luckyDirection: '正西',
        actionTip: '果断结束一件耗时却没产出的事，把时间还给自己。',
      },
      'ja-JP': {
        rankLabel: '中吉',
        title: '雲開見月・疑慮氷釈',
        poem: ['浮雲晴れ尽くし月、鉤のごとし', '胸のわだかまり一度にほどく', '過ぎし曲がり道を嘆くなかれ', '振り返れば処々に清き秋あり'],
        overall: 'モヤモヤしていた件に区切りがつく日。手放すべきものを見極めると心がすっと軽くなります。',
        career: '保留になっていた返事が動き出す兆し。優先度の低い業務を整理して吉。',
        love: 'すれ違いが自然と解けるタイミング。深読みをやめて率直に話すと吉。',
        luckyColorName: '月白（オフホワイト）',
        luckyDirection: '西',
        actionTip: '気乗りしない習慣や予定をひとつ思い切って手放す。',
      },
    },
  },
  {
    id: 11,
    code: '第十一籤',
    rank: 'mid',
    luckyColorHex: '#6B8874',
    copy: {
      'zh-TW': {
        rankLabel: '中吉籤',
        title: '林深見鹿 · 意外之喜',
        poem: ['曲徑通幽碧草長', '林深忽見鹿銜芳', '無心插柳成陰處', '半日閒情勝百忙'],
        overall: '驚喜往往藏在「計劃之外」。給日程留一點彈性空隙，反而容易遇到有趣的人事物。',
        career: '別把自己逼得太緊，散步或換個咖啡廳辦公，會突然想到更省力的解法。',
        love: '輕鬆幽默的互動最加分，不用刻意營造完美形象，做自己最迷人。',
        luckyColorName: '苔綠',
        luckyDirection: '正東',
        actionTip: '換一條沒走過的路線散步 10 分鐘，觀察路上風景。',
      },
      'zh-CN': {
        rankLabel: '中吉签',
        title: '林深见鹿 · 意外之喜',
        poem: ['曲径通幽碧草长', '林深忽见鹿衔芳', '无心插柳成阴处', '半日闲情胜百忙'],
        overall: '惊喜往往藏在「计划之外」。给日程留一点弹性空隙，反而容易遇到有趣的人事物。',
        career: '别把自己逼得太紧，散步或换个咖啡厅办公，会突然想到更省力的解法。',
        love: '轻松幽默的互动最加分，不用刻意营造完美形象，做自己最迷人。',
        luckyColorName: '苔绿',
        luckyDirection: '正东',
        actionTip: '换一条没走过的路线散步 10 分钟，观察路上风景。',
      },
      'ja-JP': {
        rankLabel: '吉',
        title: '林深見鹿・意外の喜び',
        poem: ['小径は幽けく碧草のびる', '林の奥にふと鹿の花を銜うを見る', '無心に挿せし柳、やがて木陰を成す', '半日のゆとりは百の忙しさに勝る'],
        overall: '予定外の寄り道に小さな幸運が隠れている日。余白を楽しむことで運気が巡ります。',
        career: '作業場所を変えるだけで発想が切り替わります。肩の力を抜いて取り組んで吉。',
        love: '飾らない笑顔とユーモアが魅力を引き立てます。自然体で過ごしましょう。',
        luckyColorName: '苔緑（モスグリーン）',
        luckyDirection: '東',
        actionTip: 'いつもと違う道で10分だけ散歩してみる。',
      },
    },
  },
  {
    id: 12,
    code: '第十二籤',
    rank: 'calm',
    luckyColorHex: '#B26255',
    copy: {
      'zh-TW': {
        rankLabel: '平籤',
        title: '爐火溫茶 · 以柔克剛',
        poem: ['寒夜圍爐細煮茶', '急風過嶺莫驚嗟', '柔能制剛千古理', '靜待春溫綻百花'],
        overall: '今日遇到意見不合時，硬碰硬只會耗損福氣；用溫和而堅定的語氣反而能掌握主動權。',
        career: '先聽懂對方真正的顧慮再給方案，避免衝動消費或臨時更改重要排程。',
        love: '多一點傾聽、少一點說教，對方此刻需要的只是你的同理與擁抱。',
        luckyColorName: '暖栗',
        luckyDirection: '東南',
        actionTip: '做決定前深呼吸三次，等 10 分鐘再按下送出。',
      },
      'zh-CN': {
        rankLabel: '平签',
        title: '炉火温茶 · 以柔克刚',
        poem: ['寒夜围炉细煮茶', '急风过岭莫惊嗟', '柔能制刚千古理', '静待春温绽百花'],
        overall: '今日遇到意见不合时，硬碰硬只会耗损福气；用温和而坚定的语气反而能掌握主动权。',
        career: '先听懂对方真正的顾虑再给方案，避免冲动消费或临时更改重要排程。',
        love: '多一点倾听、少一点说教，对方此刻需要的只是你的同理与拥抱。',
        luckyColorName: '暖栗',
        luckyDirection: '东南',
        actionTip: '做决定前深呼吸三次，等 10 分钟再按下发送。',
      },
      'ja-JP': {
        rankLabel: '小吉',
        title: '炉火温茶・以柔克剛',
        poem: ['寒夜、炉を囲みて静かに茶を煮る', '急風、嶺を越ゆれど驚くことなかれ', '柔よく剛を制すは千古の理', '春めく温もりを待ちて花は開く'],
        overall: '柔らかい対応が最大の守りになる日。意見がぶつかっても真正面から争わず、一歩譲って吉。',
        career: '相手の懸念を先に丁寧に聞き出すと交渉が穏やかにまとまります。衝動買いには注意。',
        love: 'アドバイスより共感が響く日。相手の話にじっくり耳を傾けると心が近づきます。',
        luckyColorName: '暖栗（ウォームブラウン）',
        luckyDirection: '南東',
        actionTip: '大切な返信は深呼吸してから10分後に送る。',
      },
    },
  },
];

const T2S_CHAR_MAP: Record<string, string> = {
  餘: '余',
  馀: '余',
  籤: '签',
  臘: '腊',
  諸: '诸',
  開: '开',
  動: '动',
  納: '纳',
  訂: '订',
  齋: '斋',
  經: '经',
  絡: '络',
  財: '财',
  繪: '绘',
  會: '会',
  親: '亲',
  進: '进',
  掛: '挂',
  養: '养',
  獵: '猎',
  網: '网',
  漁: '渔',
  豎: '竖',
  倉: '仓',
  醫: '医',
  詞: '词',
  訟: '讼',
  門: '门',
  掃: '扫',
  飾: '饰',
  築: '筑',
  壞: '坏',
  歸: '归',
  鑽: '钻',
  謝: '谢',
  遷: '迁',
  啟: '启',
  攢: '攒',
  斂: '敛',
  殯: '殡',
  橋: '桥',
  爐: '炉',
  燈: '灯',
  劍: '剑',
  鋒: '锋',
  澗: '涧',
  長: '长',
  楊: '杨',
  靂: '雳',
  驛: '驿',
  蠟: '蜡',
  釵: '钗',
  釧: '钏',
  頭: '头',
  驚: '惊',
  蟄: '蛰',
  種: '种',
  處: '处',
  穀: '谷',
  滿: '满',
  閏: '闰',
  針: '针',
  塗: '涂',
  牆: '墙',
  蟻: '蚁',
  馬: '马',
  磑: '硙',
  無: '无',
  雜: '杂',
  蓋: '盖',
  斷: '断',
  發: '发',
  樹: '树',
  織: '织',
  釀: '酿',
  醞: '酝',
  藥: '药',
  設: '设',
  帳: '帐',
  買: '买',
  賣: '卖',
  運: '运',
  車: '车',
  墳: '坟',
  龍: '龙',
  陰: '阴',
  陽: '阳',
  書: '书',
  畫: '画',
  禮: '礼',
  靈: '灵',
  寶: '宝',
  華: '华',
  觀: '观',
  鋪: '铺',
  補: '补',
  習: '习',
  學: '学',
  問: '问',
  師: '师',
  從: '从',
  業: '业',
  儀: '仪',
  慶: '庆',
  壽: '寿',
  喪: '丧',
  禱: '祷',
  祀: '祀',
};

const S2T_CHAR_MAP: Record<string, string> = {
  馀: '餘',
  余: '餘',
  签: '籤',
  腊: '臘',
  诸: '諸',
  开: '開',
  动: '動',
  纳: '納',
  订: '訂',
  斋: '齋',
  经: '經',
  络: '絡',
  财: '財',
  绘: '繪',
  会: '會',
  亲: '親',
  进: '進',
  挂: '掛',
  养: '養',
  猎: '獵',
  网: '網',
  渔: '漁',
  竖: '豎',
  仓: '倉',
  医: '醫',
  词: '詞',
  讼: '訟',
  门: '門',
  扫: '掃',
  饰: '飾',
  筑: '築',
  坏: '壞',
  归: '歸',
  钻: '鑽',
  谢: '謝',
  迁: '遷',
  启: '啟',
  攒: '攢',
  敛: '斂',
  殡: '殯',
  桥: '橋',
  炉: '爐',
  灯: '燈',
  剑: '劍',
  锋: '鋒',
  涧: '澗',
  长: '長',
  杨: '楊',
  雳: '靂',
  驿: '驛',
  蜡: '蠟',
  钗: '釵',
  钏: '釧',
  头: '頭',
  惊: '驚',
  蛰: '蟄',
  种: '種',
  处: '處',
  谷: '穀',
  满: '滿',
  闰: '閏',
  针: '針',
  涂: '塗',
  墙: '牆',
  蚁: '蟻',
  马: '馬',
  硙: '磑',
  无: '無',
  杂: '雜',
  盖: '蓋',
  断: '斷',
  发: '發',
  树: '樹',
  织: '織',
  酿: '釀',
  酝: '醞',
  药: '藥',
  设: '設',
  帐: '帳',
  买: '買',
  卖: '賣',
  运: '運',
  车: '車',
  坟: '墳',
  龙: '龍',
  阴: '陰',
  阳: '陽',
  书: '書',
  画: '畫',
  礼: '禮',
  灵: '靈',
  宝: '寶',
  华: '華',
  观: '觀',
  铺: '鋪',
  补: '補',
  习: '習',
  学: '學',
  问: '問',
  师: '師',
  从: '從',
  业: '業',
  仪: '儀',
  庆: '慶',
  寿: '壽',
  丧: '喪',
  祷: '禱',
};

export function normalizeAlmanacText(text: string, lang: Lang): string {
  if (!text) return '';
  if (lang === 'zh-CN') {
    return Array.from(text)
      .map((ch) => T2S_CHAR_MAP[ch] ?? ch)
      .join('');
  }
  if (lang === 'zh-TW') {
    return Array.from(text)
      .map((ch) => S2T_CHAR_MAP[ch] ?? ch)
      .join('');
  }
  return text;
}

export function getLocalizedStickCode(stick: FortuneStick, lang: Lang): string {
  return lang === 'zh-CN' ? stick.code.replace(/籤/g, '签') : stick.code;
}

export function getTodayAlmanac(lang: Lang): TodayAlmanac {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth() + 1;
  const d = now.getDate();
  const dateKey = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

  const solar = Solar.fromYmd(y, m, d);
  const lunar = solar.getLunar();

  const yearGz = lunar.getYearInGanZhi();
  const monthGz = lunar.getMonthInGanZhi();
  const dayGz = lunar.getDayInGanZhi();
  const dayNaYin = normalizeAlmanacText(lunar.getDayNaYin(), lang);
  const jieQi = normalizeAlmanacText(lunar.getJieQi() || '', lang);
  const yi = (lunar.getDayYi() || [])
    .slice(0, 4)
    .map((item) => normalizeAlmanacText(item, lang));
  const ji = (lunar.getDayJi() || [])
    .slice(0, 4)
    .map((item) => normalizeAlmanacText(item, lang));

  const solarLabel =
    lang === 'ja-JP'
      ? `${y}年${m}月${d}日`
      : `${y} 年 ${m} 月 ${d} 日`;

  const lunarMonthDay = normalizeAlmanacText(
    `${lunar.getMonthInChinese()}月${lunar.getDayInChinese()}`,
    lang
  );

  const lunarLabel =
    lang === 'ja-JP'
      ? `旧暦 ${lunarMonthDay}`
      : lang === 'zh-CN'
        ? `农历 ${lunarMonthDay}`
        : `農曆 ${lunarMonthDay}`;

  const ganZhiLine =
    lang === 'ja-JP'
      ? `${yearGz}年 ${monthGz}月 ${dayGz}日`
      : `${yearGz}年 · ${monthGz}月 · ${dayGz}日`;

  return {
    dateKey,
    solarLabel,
    lunarLabel,
    ganZhiLine,
    dayGanZhi: dayGz,
    dayNaYin,
    jieQi,
    yi,
    ji,
  };
}

function getYesterdayKey(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function loadDailyRecord(todayKey: string): DailyDrawRecord | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<DailyDrawRecord>;
    if (
      typeof parsed.dateKey !== 'string' ||
      typeof parsed.stickId !== 'number' ||
      typeof parsed.streak !== 'number'
    ) {
      return null;
    }
    if (parsed.dateKey === todayKey) {
      return {
        dateKey: parsed.dateKey,
        stickId: parsed.stickId,
        streak: parsed.streak,
        extraDrawsToday: typeof parsed.extraDrawsToday === 'number' ? parsed.extraDrawsToday : 0,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function getPreviousStreak(todayKey: string): number {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as Partial<DailyDrawRecord>;
    if (parsed.dateKey === todayKey && typeof parsed.streak === 'number') {
      return parsed.streak;
    }
    if (parsed.dateKey === getYesterdayKey() && typeof parsed.streak === 'number') {
      return parsed.streak;
    }
    return 0;
  } catch {
    return 0;
  }
}

export function drawDailyStick(todayKey: string, excludeId?: number): DailyDrawRecord {
  const existing = loadDailyRecord(todayKey);
  const pool = excludeId
    ? FORTUNE_STICKS.filter((s) => s.id !== excludeId)
    : FORTUNE_STICKS;
  const picked = pool[Math.floor(Math.random() * pool.length)] || FORTUNE_STICKS[0];

  const streak = existing ? existing.streak : getPreviousStreak(todayKey) + 1;
  const record: DailyDrawRecord = {
    dateKey: todayKey,
    stickId: picked.id,
    streak,
    extraDrawsToday: existing ? existing.extraDrawsToday + 1 : 0,
  };

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(record));
  } catch {
    // Ignore storage quota / privacy mode errors
  }

  return record;
}

export function getStickById(id: number): FortuneStick {
  return FORTUNE_STICKS.find((s) => s.id === id) || FORTUNE_STICKS[0];
}
