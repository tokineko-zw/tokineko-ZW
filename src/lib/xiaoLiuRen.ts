import { Solar } from 'lunar-javascript';
import { culturalText } from './culturalTools';
import type { Lang } from './i18n';

type Inputs = [number, number, number];

function cast(inputs: Inputs, lang: Lang, time?: { solar: string; lunar: string }) {
  const t = culturalText(lang);
  const houses = [
    {
      id: 'da_an', name: '大安', element: '木', image: t('东方青龙','東方青龍','東の青龍'),
      rhythm: t('守稳','守穩','安定'),
      reminder: t('先看看哪些安排已经奏效。','先看看哪些安排已經奏效。','今うまくいっていることを振り返りましょう。'),
      action: t('沿用熟悉的步骤，先完成手头这一项。','沿用熟悉的步驟，先完成手頭這一項。','慣れた手順で目の前の一件を仕上げましょう。'),
      boundary: t('若要改期，先问对方是否方便。','若要改期，先問對方是否方便。','日程を変える前に相手の都合を聞きましょう。'),
    },
    {
      id: 'liu_lian', name: t('留连','留連','留連'), element: '水/土', image: t('南方玄武','南方玄武','南の玄武'),
      rhythm: t('稍候','稍候','ひと休み'),
      reminder: t('想催进度时，先找出卡在哪一步。','想催進度時，先找出卡在哪一步。','先を急ぐときこそ、どこで止まったか確かめましょう。'),
      action: t('列出还缺的资料，先补一项。','列出還缺的資料，先補一項。','足りない資料を書き出し、一つそろえましょう。'),
      boundary: t('约好下次联系时间，留出回复的余地。','約好下次聯絡時間，留出回覆的餘地。','次の連絡日時を決め、返事を待つ余裕を持ちましょう。'),
    },
    {
      id: 'su_xi', name: '速喜', element: '火', image: t('南方朱雀','南方朱雀','南の朱雀'),
      rhythm: t('快应','快應','早めの返事'),
      reminder: t('有了新消息，可以先回应最清楚的部分。','有了新消息，可以先回應最清楚的部分。','新しい知らせには、分かる範囲で先に返事をしましょう。'),
      action: t('用一句话说明下一步由谁来做。','用一句話說明下一步由誰來做。','次に誰が動くかを短く伝えましょう。'),
      boundary: t('答应期限前，先核对日程。','答應期限前，先核對行程。','期限を約束する前に予定を確認しましょう。'),
    },
    {
      id: 'chi_kou', name: '赤口', element: '金', image: t('西方白虎','西方白虎','西の白虎'),
      rhythm: t('缓言','緩言','一呼吸'),
      reminder: t('同一句话，双方听到的重点可能不同。','同一句話，雙方聽到的重點可能不同。','同じ言葉でも、受け取り方は人それぞれです。'),
      action: t('用自己的话复述对方的请求，请对方确认。','用自己的話複述對方的請求，請對方確認。','相手の希望を自分の言葉で言い直し、確認しましょう。'),
      boundary: t('语气急了就暂停，约个时间再谈。','語氣急了就暫停，約個時間再談。','口調が強くなったら、時間を置いて話しましょう。'),
    },
    {
      id: 'xiao_ji', name: '小吉', element: '木/水', image: t('东方六合','東方六合','東の六合'),
      rhythm: t('协作','協作','協力'),
      reminder: t('小事也可以找人一起做。','小事也可以找人一起做。','小さな作業でも協力を頼んでみましょう。'),
      action: t('挑一件容易分工的事，说明需要什么帮助。','挑一件容易分工的事，說明需要什麼協助。','分担しやすい作業を選び、頼みたい内容を伝えましょう。'),
      boundary: t('先问对方能留出多少时间。','先問對方能留出多少時間。','まず相手が割ける時間を聞きましょう。'),
    },
    {
      id: 'kong_wang', name: '空亡', element: '土', image: t('中央勾陈','中央勾陳','中央の勾陳'),
      rhythm: t('留白','留白','保留'),
      reminder: t('信息有空缺时，可以暂时保留判断。','資訊有缺漏時，可以暫時保留判斷。','情報が足りないときは、判断を保留しても大丈夫です。'),
      action: t('把猜测写成一个能核实的问题。','把猜測寫成一個能核實的問題。','推測を、確認できる質問に書き換えましょう。'),
      boundary: t('未收到回复前，别把沉默当作同意。','未收到回覆前，別把沉默當作同意。','返事が届くまで、沈黙を同意と受け取らないようにしましょう。'),
    },
  ];
  const [a,b,c] = inputs;
  const first = (a - 1) % 6;
  const second = (first + b - 1) % 6;
  const last = (second + c - 1) % 6;
  const stages = time ? ['月','日',t('时','時','時')] : ['初','中',t('终','終','終')];
  const steps = [first, second, last].map((index, i) => ({
    ...houses[index], index, stage: stages[i], count: inputs[i],
  }));
  return {
    steps, final: steps[2],
    provenance: {
      method: time ? t('农历月日时','農曆月日時','旧暦の月・日・時辰') : t('自选三数','自選三數','選んだ三つの数'),
      inputs, ...time,
      path: steps.map(s => s.stage + t('落','落','は') + s.name).join(' → '),
      rule: houses.map(h => h.name).join(' → ') + '。' + t(
        '从大安起一，依次循环顺数。每轮以上一落宫为一，闰月按同名月计。',
        '從大安起一，依次循環順數。每輪以上一落宮為一，閏月按同名月計。',
        '大安を一として順に巡り、次は止まった宮を一と数えます。閏月は同じ月番号を使います。'),
    },
    disclaimer: t('仅供传统民俗文化参考，请结合实际情况判断。','僅供傳統民俗文化參考，請結合實際情況判斷。','伝統的な民俗文化としてお楽しみください。実際の状況に合わせてご判断ください。'),
  };
}

export function castXiaoLiuRenByNumbers(n1: number, n2: number, n3: number, lang: Lang) {
  const inputs: Inputs = [n1,n2,n3];
  return inputs.every(n => Number.isInteger(n) && n >= 1 && n <= 999) ? cast(inputs, lang) : null;
}

// The project's calendar declarations cover only a subset of the date API.
type LocalSolar = { fromDate(date: Date): { getLunar(): {
  getYear(): number; getMonth(): number; getDay(): number;
} } };

export function castXiaoLiuRenByTime(date: Date, lang: Lang) {
  const lunar = (Solar as typeof Solar & LocalSolar).fromDate(date).getLunar();
  const month = Math.abs(lunar.getMonth());
  const day = lunar.getDay();
  const hour = date.getHours();
  const period = Math.floor(((hour + 1) % 24) / 2) + 1;
  const leap = lunar.getMonth() < 0 ? culturalText(lang)('闰','閏','閏') : '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return cast([month, day, period], lang, {
    solar: `${date.getFullYear()}-${pad(date.getMonth()+1)}-${pad(date.getDate())} ${pad(hour)}:${pad(date.getMinutes())}`,
    lunar: `${lunar.getYear()}年${leap}${month}月${day}日 ${'子丑寅卯辰巳午未申酉戌亥'[period-1]}${culturalText(lang)('时','時','の刻')}`,
  });
}
