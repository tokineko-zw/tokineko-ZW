import type { Line } from './liuyao';
import type { Lang } from './i18n';

export const topics = [
  [
    '感情关系',
    '感情關係',
    '恋愛・関係',
    '我和对方下一次谈话，适合先说清什么？',
    '我和對方下一次談話，適合先說清什麼？',
    '次に話し合う時、まず何を確かめるとよいですか。',
  ],
  [
    '事业求职',
    '事業求職',
    '仕事・転職',
    '未来三个月，这份新工作有哪些机会和难处？',
    '未來三個月，這份新工作有哪些機會和難處？',
    '今後三か月、新しい職場でどんな機会と課題がありそうですか。',
  ],
  [
    '财运投资',
    '財運投資',
    'お金・投資',
    '评估这笔投入时，我可能忽略了哪些风险？',
    '評估這筆投入時，我可能忽略了哪些風險？',
    'この投資で見落としがちなリスクは何ですか。',
  ],
  [
    '重要抉择',
    '重要抉擇',
    '大切な選択',
    '决定是否搬家前，还需要确认哪些条件？',
    '決定是否搬家前，還需要確認哪些條件？',
    '引っ越しを決める前に確認すべき条件は何ですか。',
  ],
  [
    '合作谈判',
    '合作談判',
    '協業・交渉',
    '这次合作，双方在哪些地方需要提前约定？',
    '這次合作，雙方在哪些地方需要提前約定？',
    '今回の協業で、事前に合意すべき点は何ですか。',
  ],
  [
    '学业考试',
    '學業考試',
    '学業・試験',
    '离考试还有一个月，复习时应留意什么？',
    '離考試還有一個月，複習時應留意什麼？',
    '試験までの一か月、復習で何に気をつけるとよいですか。',
  ],
  [
    '健康调理',
    '健康調理',
    '暮らし・健康',
    '最近作息不稳，哪些生活习惯值得先记录？',
    '最近作息不穩，哪些生活習慣值得先記錄？',
    '生活リズムを整えるために何を記録するとよいですか。',
  ],
  [
    '寻人寻物',
    '尋人尋物',
    '人探し・探し物',
    '寻找遗失物品时，还有哪些线索可以核实？',
    '尋找遺失物品時，還有哪些線索可以核實？',
    '落とし物を探すとき、どんな手がかりを確認できますか。',
  ],
] as const;
export const localeIndex = (lang: Lang) => (lang === 'zh-CN' ? 0 : lang === 'zh-TW' ? 1 : 2);
export type ReadingInput = { values: Line[]; stamp: string; question: string; topic: number; lang: Lang };
export function validReading(v: unknown): v is ReadingInput {
  const x = v as ReadingInput;
  if (
    !x ||
    !Array.isArray(x.values) ||
    x.values.length !== 6 ||
    !x.values.every((n) => [6, 7, 8, 9].includes(n)) ||
    !Number.isInteger(x.topic) ||
    x.topic < -1 ||
    x.topic >= topics.length ||
    typeof x.question !== 'string' ||
    x.question.length > 100 ||
    !['zh-CN', 'zh-TW', 'ja-JP'].includes(x.lang) ||
    typeof x.stamp !== 'string' ||
    !/^(19\d\d|20\d\d)-\d\d-\d\dT\d\d:\d\d(:\d\d)?$/.test(x.stamp) ||
    x.stamp < '1901'
  )
    return false;
  const date = new Date(x.stamp + 'Z');
  return Number.isFinite(+date) && date.toISOString().startsWith(x.stamp);
}
export interface Evidence {
  candidates: string[];
  rows: { pos: number; target: string; month: string; day: string; change: string }[];
  available: boolean;
}
export const sections = ['focus', 'changes', 'timing', 'actions'] as const;
export type Report = Record<(typeof sections)[number], string>;

export type FollowupTurn = { role: 'user' | 'assistant'; text: string };
export type FollowupResult = { answer: string; verified: boolean };

export function validFollowup(question: unknown, history?: unknown): boolean {
  if (typeof question !== 'string' || !question.trim() || question.trim().length > 120) return false;
  if (history === undefined) return true;
  return Array.isArray(history) && history.length < 12 && history.length % 2 === 0 && Array.from(history).every(turn =>
    turn && typeof turn === 'object' && Object.keys(turn).length === 2 &&
    (turn.role === 'user' || turn.role === 'assistant') &&
    typeof turn.text === 'string' && !!turn.text.trim() && turn.text.length <= 800
  );
}
