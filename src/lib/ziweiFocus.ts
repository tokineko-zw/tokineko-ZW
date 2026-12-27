import type { ZiweiPalaceData } from './astroEngine';
import type { Lang } from './i18n';

type Layer = 'natal' | 'decadal' | 'yearly';
const topics = [
  ['命宮','自己','自己','自分','碰到陌生的事，你習慣先觀察，還是先試一次？','碰到陌生的事，你习惯先观察，还是先试一次？','初めてのことは観察から始めますか、まず試しますか。'],
  ['兄弟','手足','手足','きょうだい','遇到分歧時，家裡通常由誰先開口？','遇到分歧时，家里通常由谁先开口？','意見が割れたとき、家族の誰が先に話しますか。'],
  ['夫妻','感情','感情','パートナー','意見不同時，你希望對方先聽你說，還是一起想辦法？','意见不同时，你希望对方先听你说，还是一起想办法？','意見が違うとき、まず聞いてほしいですか、一緒に解決したいですか。'],
  ['子女','親子','亲子','子育て','陪伴晚輩時，哪些事可以留給對方自己決定？','陪伴晚辈时，哪些事可以留给对方自己决定？','年下の人に、どんな判断を任せていますか。'],
  ['財帛','用錢','用钱','お金','最近哪一筆支出，過了一個月仍覺得值得？','最近哪一笔支出，过了一个月仍觉得值得？','ひと月たっても満足している買い物は何ですか。'],
  ['疾厄','作息','作息','生活リズム','忙起來時，你最先犧牲的是哪一段休息？','忙起来时，你最先牺牲的是哪一段休息？','忙しいときに削りがちな休憩はいつですか。'],
  ['遷移','外出','外出','環境の変化','換了環境，哪些能力反而更容易發揮？','换了环境，哪些能力反而更容易发挥？','環境が変わると発揮しやすい強みは何ですか。'],
  ['僕役','合作','合作','協力','最近一次合作順利，是因為分工明確，還是彼此能補位？','最近一次合作顺利，是因为分工明确，还是彼此能补位？','最近の協力で役立ったのは分担ですか、助け合いですか。'],
  ['官祿','工作','工作','仕事','工作中，哪些任務大家習慣交給你處理？','工作中，哪些任务大家习惯交给你处理？','職場でよく任される役割は何ですか。'],
  ['田宅','居住','居住','住まい','家裡哪個角落最讓你放鬆？','家里哪个角落最让你放松？','家の中で一番落ち着く場所はどこですか。'],
  ['福德','放鬆','放松','くつろぎ','空出半天，你做什麼最能恢復精神？','空出半天，你做什么最能恢复精神？','半日空いたら何をすると気分が整いますか。'],
  ['父母','長輩','长辈','親との関係','長輩給過的建議，哪些仍適合現在的你？','长辈给过的建议，哪些仍适合现在的你？','目上の人からの助言で今も役立つものは何ですか。'],
];
const aliases: Record<string,string> = {命宫:'命宮',财帛:'財帛',迁移:'遷移',仆役:'僕役',奴僕:'僕役',官禄:'官祿',福徳:'福德'};

export function palaceFocus(p: ZiweiPalaceData, layer: Layer, lang: Lang) {
  const name = layer==='natal' ? p.name : layer==='decadal' ? p.decadalName : p.yearlyName;
  if (!name) return null;
  const row = topics.find(t=>t[0]===(aliases[name] || name));
  const i = lang==='zh-TW'?1:lang==='zh-CN'?2:3;
  const title = name.replace(/[宮宫]$/, '') + (lang==='zh-CN'?'宫':'宮');
  return { name, label:row ? row[i]+' · '+title : title, question:row?.[i+3], title };
}

export function sameTopicIndex(palaces: ZiweiPalaceData[], index:number, from:Layer, to:Layer, lang:Lang) {
  const current = palaceFocus(palaces[index], from, lang);
  const target = current && palaces.find(p => palaceFocus(p,to,lang)?.title === current.title);
  return target?.index ?? index;
}
