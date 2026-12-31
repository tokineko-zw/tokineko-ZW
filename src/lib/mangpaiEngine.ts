import type { Lang } from './i18n';
import type { DaYunItem, LiuNianItem, LiuYueItem, PillarItem } from './astroEngine';

export interface MangpaiNatalInput {
  dayMaster: string;
  pillars: readonly (PillarItem | null | undefined)[];
  unknownTime?: boolean;
  daYun?: DaYunItem[];
  currentYear?: number;
}
export interface MangpaiTransit {
  daYun?: DaYunItem;
  liuNian?: LiuNianItem;
  liuYue?: LiuYueItem;
}
const positions = ['year', 'month', 'day', 'hour'] as const;
type Position = typeof positions[number];
type Point = Pick<PillarItem, 'gan' | 'zhi'> & {
  position: Position | keyof MangpaiTransit;
  side: 'host' | 'guest' | 'transit';
};
const local = (lang: Lang) => (cn: string, tw: string, ja: string) =>
  lang === 'ja-JP' ? ja : lang === 'zh-TW' ? tw : cn;

const stems = '甲乙丙丁戊己庚辛壬癸';
const branches = '子丑寅卯辰巳午未申酉戌亥';
// First hidden stem represents the branch in counts. All stems participate in rooting.
const hidden = ['癸','己癸辛','甲丙戊','乙','戊乙癸','丙戊庚','丁己','己丁乙','庚壬戊','辛','戊辛丁','壬甲'];
const element = (gan: string) => Math.floor(stems.indexOf(gan) / 2);
const gods = ['peer','robWealth','food','output','indirectWealth','wealth','sevenKillings','officer','indirectSeal','seal'] as const;
export type TiYong = 'ti' | 'yong';
function classify(dm: string, gan: string) {
  const offset = (element(gan) - element(dm) + 5) % 5;
  const index = offset * 2 + ((stems.indexOf(dm) ^ stems.indexOf(gan)) & 1);
  const role: TiYong = index <= 2 || index >= 8 ? 'ti' : 'yong';
  return { gan, god: gods[index], role };
}
function natalPoints(input: MangpaiNatalInput) {
  if (![...stems].includes(input.dayMaster)) throw new RangeError('Invalid dayMaster');
  const count = input.unknownTime || !input.pillars[3]?.zhi ? 3 : 4;
  return positions.slice(0, count).map((position, i) => {
    const p = input.pillars[i];
    if (!p || ![...stems].includes(p.gan) || ![...branches].includes(p.zhi))
      throw new RangeError('Invalid pillar ' + position);
    const side = i < 2 ? 'guest' as const : 'host' as const;
    return { position, side, gan: p.gan, zhi: p.zhi,
      tiYong: [classify(input.dayMaster, p.gan), classify(input.dayMaster, hidden[branches.indexOf(p.zhi)][0])] };
  });
}
export type MangpaiPillar = ReturnType<typeof natalPoints>[number];
const stores: Record<string, string> = { 辰:'水土', 戌:'火土', 丑:'金土', 未:'木土' };
const clashes = ['子午','丑未','寅申','卯酉','辰戌','巳亥'];
const triples = ['申子辰','亥卯未','寅午戌','巳酉丑'];
const pair = (groups: string[], a: string, b: string) =>
  groups.includes(a+b) || groups.includes(b+a);
const complete = (group: string, points: Point[]) =>
  [...group].every(z => points.some(p => p.zhi === z));

export interface VaultItem extends Point {
  elements: string[];
  status: 'closed' | 'opened_by_clash' | 'opened_by_punish';
  summary: string;
}
function vaults(points: Point[], lang: Lang): VaultItem[] {
  const t = local(lang);
  return points.filter(p => stores[p.zhi]).map(({ position, side, gan, zhi }) => {
    const status = points.some(p => pair(clashes, zhi, p.zhi)) ? 'opened_by_clash'
      : '丑戌未'.includes(zhi) && complete('丑戌未', points) ? 'opened_by_punish' : 'closed';
    const note = status === 'closed' ? t('库静闭','庫靜閉','の庫は静かな状態')
      : status === 'opened_by_clash' ? t('库受冲而开','庫受沖而開','の庫は冲で開く配置')
      : t('库遇三刑而开','庫遇三刑而開','の庫は三刑で開く配置');
    return { position, side, gan, zhi, elements: [...stores[zhi]], status, summary: zhi + note };
  });
}

export interface WorkLink {
  kind: 'he' | 'chong' | 'chuan' | 'zhi' | 'hua' | 'mu';
  direction: 'host_to_guest' | 'guest_to_host' | 'internal';
  positions: Position[];
  focus: 'gan' | 'zhi';
  title: string;
  summary: string;
}
const priority = { chong: 6, chuan: 5, he: 4, hua: 3, zhi: 2, mu: 1 };
const rank = (w: WorkLink) => ({host_to_guest:20, guest_to_host:10, internal:0}[w.direction] + priority[w.kind]);
function scan(points: MangpaiPillar[], lang: Lang) {
  const t = local(lang);
  const links: WorkLink[] = [];
  // For symmetric ties, read combinations from host and disruptive contacts from guest.
  function add(kind: WorkLink['kind'], name: string, members: MangpaiPillar[], focus: WorkLink['focus'] = 'zhi') {
    const internal = members.every(p => p.side === members[0].side);
    const direction = internal ? 'internal' : kind === 'mu' ? (members[0].side === 'host' ? 'host_to_guest' : 'guest_to_host') : ['chong','chuan','zhi'].includes(kind) ? 'guest_to_host' : 'host_to_guest';
    const first = direction === 'host_to_guest' ? 'host' : 'guest';
    const ordered = [...members].sort((a,b) => Number(b.side === first) - Number(a.side === first));
    const summary = internal ? t('可留意同侧柱位的联动。','可留意同側柱位的聯動。','同じ側の柱の連動に注目します。')
      : direction === 'host_to_guest' ? t('从主位观察与宾位的联系。','從主位觀察與賓位的聯繫。','主位から客位とのつながりを見ます。')
      : t('可留意宾位对主位的牵动。','可留意賓位對主位的牽動。','客位が主位に及ぼす作用に注目します。');
    links.push({ kind, direction, focus, positions: ordered.map(p => p.position),
      title: ordered.map(p => p[focus]).join('') + name, summary });
  }
  for (const group of triples) {
    if (complete(group, points)) add('hua', '三合', points.filter(p => group.includes(p.zhi)));
  }
  points.forEach((a,i) => {
    for (const b of points.slice(i+1)) {
      const both = [a,b];
      const x = a.zhi, y = b.zhi;
      if (pair(['甲己','乙庚','丙辛','丁壬','戊癸'],a.gan,b.gan))
        add('he', t('天干五合','天干五合','干合'), both, 'gan');
      if (pair(['子丑','寅亥','卯戌','辰酉','巳申','午未'],x,y)) add('he','六合',both);
      if (pair(clashes,x,y)) add('chong',t('六冲','六沖','六冲'),both);
      if (pair(['子未','丑午','寅巳','卯辰','申亥','酉戌'],x,y)) add('chuan','六害',both);
      if (pair(['子卯','寅巳','巳申','申寅','丑戌','戌未','未丑','辰辰','午午','酉酉','亥亥'],x,y))
        add('zhi',x === y ? '自刑' : '相刑',both);
      if (pair(['子酉','丑辰','寅亥','卯午','巳申','未戌'],x,y)) add('zhi','相破',both);
      for (const group of triples) {
        if (x !== y && group.includes(x) && group.includes(y) && !complete(group,points)
          && [x,y].includes(group[1])) add('he','半合',both);
      }
      for (const [source, target] of [both, [b,a]]) {
        if (stores[target.zhi]?.[0] === '木火土金水'[element(hidden[branches.indexOf(source.zhi)][0])])
          add('mu','入墓',[source,target]);
      }
    }
  });
  return links.sort((a,b) => rank(b) - rank(a));
}

export interface FiveYearSegment {
  half: 'first' | 'second';
  focus: 'gan' | 'zhi';
  symbol: string;
  startYear: number;
  endYear: number;
  startAge: number;
  endAge: number;
  isCurrent: boolean;
  label: string;
}
export function splitDaYunFiveYear(daYun: DaYunItem[], lang: Lang, currentYear?: number): FiveYearSegment[] {
  const t = local(lang);
  const result: FiveYearSegment[] = [];
  for (const d of daYun) {
    for (const offset of [0,5]) {
      const startYear = d.startYear + offset;
      const endYear = offset ? d.endYear : Math.min(d.endYear, startYear + 4);
      if (startYear > endYear) continue;
      result.push({
        half: offset ? 'second' : 'first', focus: offset ? 'zhi' : 'gan',
        symbol: offset ? d.zhi : d.gan, startYear, endYear,
        startAge: d.startAge + offset, endAge: d.startAge + offset + 4,
        isCurrent: currentYear != null && startYear <= currentYear && currentYear <= endYear,
        label: offset ? t('后五年看地支','後五年看地支','後半は地支を重視')
          : t('前五年看天干','前五年看天干','前半は天干を重視'),
      });
    }
  }
  return result;
}

export interface MangpaiAnalysis {
  binZhu: { host: MangpaiPillar[]; guest: MangpaiPillar[] };
  tiYong: { ti: number; yong: number; summary: string };
  vaults: VaultItem[];
  workLinks: WorkLink[];
  primaryWork: WorkLink | null;
  secondaryWorks: WorkLink[];
  fiveYearDaYun: FiveYearSegment[];
  unknownTime: boolean;
  disclaimer: string;
}
export function analyzeMangpaiChart(input: MangpaiNatalInput, lang: Lang): MangpaiAnalysis {
  const points = natalPoints(input);
  const t = local(lang);
  const roles = points.flatMap(p => p.tiYong);
  const ti = roles.filter(r => r.role === 'ti').length;
  const yong = roles.length - ti;
  const workLinks = scan(points,lang);
  return {
    binZhu: { host: points.filter(p => p.side === 'host'), guest: points.filter(p => p.side === 'guest') },
    tiYong: { ti, yong, summary: t(`体神${ti}，用神${yong}。`,`體神${ti}，用神${yong}。`,`体は${ti}、用は${yong}です。`) },
    vaults: vaults(points,lang), workLinks, primaryWork: workLinks[0] ?? null,
    secondaryWorks: workLinks.slice(1,5),
    fiveYearDaYun: splitDaYunFiveYear(input.daYun ?? [], lang, input.currentYear),
    unknownTime: points.length === 3,
    disclaimer: t('传统盲派参考视角，仅供文化参考，不作吉凶定论。','傳統盲派參考視角，僅供文化參考，不作吉凶定論。',
      '伝統的な盲派の見方を文化的な参考として示します。吉凶を断定するものではありません。'),
  };
}

export interface MangpaiTransitReplay {
  rootDelta: { status: 'gained' | 'weakened' | 'steady'; summary: string };
  vaultChanges: VaultItem[];
  primaryWorkStatus: { status: 'activated' | 'shifted' | 'quiet'; summary: string };
}
export function analyzeMangpaiTransit(natal: MangpaiNatalInput, transit: MangpaiTransit, lang: Lang): MangpaiTransitReplay {
  const t = local(lang);
  const base = natalPoints(natal);
  const extra: Point[] = [];
  for (const position of ['daYun','liuNian','liuYue'] as const) {
    const p = transit[position];
    if (p?.zhi) extra.push({ position, side:'transit', gan:p.gan, zhi:p.zhi });
  }
  const original = vaults(base,lang);
  const vaultChanges = vaults([...base,...extra],lang).filter(v =>
    v.side === 'transit' || original.some(o => o.position === v.position && o.status !== v.status));
  const rooted = (p: Point) => [...hidden[branches.indexOf(p.zhi)]].some(g => element(g) === element(natal.dayMaster));
  const struck = (p: Point) => extra.some(q => pair(clashes,p.zhi,q.zhi));
  // One new root per transit branch, one loss per distinct natal root under clash.
  const delta = extra.filter(rooted).length - base.filter(p => rooted(p) && struck(p)).length;
  const primary = scan(base,lang)[0];
  const involved = base.filter(p => primary?.positions.includes(p.position));
  const shifted = involved.some(struck);
  const activated = involved.some(p => extra.some(q =>
    p[primary.focus] === q[primary.focus] || (primary.focus === 'zhi'
      ? pair(['子丑','寅亥','卯戌','辰酉','巳申','午未'],p.zhi,q.zhi)
      : pair(['甲己','乙庚','丙辛','丁壬','戊癸'],p.gan,q.gan))));
  return {
    vaultChanges,
    rootDelta: delta > 0 ? { status:'gained', summary:t('日主通根增加。','日主通根增加。','日主の根が増えます。') }
      : delta < 0 ? { status:'weakened', summary:t('原局根支受冲，通根减弱。','原局根支受沖，通根減弱。','冲により日主の根が弱まります。') }
      : { status:'steady', summary:t('通根数量持平。','通根數量持平。','根の数に変化はありません。') },
    primaryWorkStatus: shifted ? { status:'shifted', summary:t('主功所在支受冲，可留意转折。','主功所在支受沖，可留意轉折。','主な作用に冲が重なり、変化に注目します。') }
      : activated ? { status:'activated', summary:t('运岁月与主功呼应。','運歲月與主功呼應。','運の干支が主な作用と呼応します。') }
      : { status:'quiet', summary:t('未见明显引动。','未見明顯引動。','目立った連動はありません。') },
  };
}
