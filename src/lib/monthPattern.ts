import { getTenGod, HIDDEN_STEMS_MAP, STEMS } from './baziProCalc';
import type { Lang } from './i18n';

// Month classification only. Source and scope: docs/openfate-audit.md.
const lu: Record<string,string> = {甲:'寅',乙:'卯',丙:'巳',丁:'午',戊:'巳',己:'午',庚:'申',辛:'酉',壬:'亥',癸:'子'};
const blade: Record<string,string> = {甲:'卯',丙:'午',戊:'午',庚:'酉',壬:'子'};

export function monthPattern(pillars: readonly {gan:string; zhi:string}[], lang:Lang) {
  if (pillars.length !== 4 || pillars.some(p=>!STEMS.some(g=>g===p.gan))) return null;
  const day = pillars[2].gan;
  const month = pillars[1].zhi;
  const hidden = HIDDEN_STEMS_MAP[month];
  if (!hidden?.length) return null;
  const visible = [pillars[0].gan, pillars[1].gan, pillars[3].gan];
  const exposed = hidden.filter(g=>visible.includes(g));
  const main = hidden[0];
  const rule = lu[day]===month ? 'lu' : blade[day]===month ? 'blade'
    : exposed.length===1 && exposed[0]!==main ? 'secondary' : 'main';
  const chosen = rule==='secondary' ? exposed[0] : main;
  const name = rule==='lu' ? (lang==='zh-TW'?'建祿':'建禄') : rule==='blade' ? '月刃' : getTenGod(day, chosen, lang);
  return { day, month, main, hidden, exposed, chosen, name, rule };
}
