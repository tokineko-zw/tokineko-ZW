import { needsBirthReview, type FullChartResult, type ZiweiPalaceData } from './astroEngine';
import type { Lang } from './i18n';
import { buildReadingTrace, type ReadingTraceItem } from './classicalSources';

export interface SynthesisSection {
  id: 'persona' | 'career' | 'wealth' | 'relationship' | 'timing' | 'actions';
  signal?: 'resonance' | 'tension' | 'timing' | 'action';
  title: string;
  summary: string;
  facts: string[];
  trace: ReadingTraceItem[];
}
export interface SynthesisReading {
  sections: SynthesisSection[];
  timeNotice?: string;
  boundaryCheck?: { title: string; summary: string; checks: string[] };
}

const elementNames = { wood: '木', fire: '火', earth: '土', metal: '金', water: '水' };
function changes(p: ZiweiPalaceData) {
  return [...p.majorStars, ...p.minorStars].flatMap(s => {
    const type = s.mutagen?.replace(/^化/, '').replace('権','权');
    return type === '禄' || type === '祿' || type === '权' || type === '權' || type === '科' || type === '忌'
      ? [{ star: s.name, type } as const] : [];
  });
}

export function extractSynthesisFactSnapshot(chart: FullChartResult) {
  const { pillars, dayMaster, strength } = chart.bazi;
  const strengthLabel: 'strong'|'weak'|'balanced' = strength.level.endsWith('strong') ? 'strong'
    : strength.level.endsWith('weak') ? 'weak' : 'balanced';
  const favorableElements = strength.favorableElements;
  // Opposite side of the strength model only. Balanced charts have no explicit exclusions.
  const unfavorableElements = strengthLabel === 'balanced' ? [] :
    (Object.keys(elementNames) as (keyof typeof elementNames)[]).filter(el => !favorableElements.includes(el));
  const [yearPillar, monthPillar, dayPillar, hourPillar] = pillars.map(p => p.gan + p.zhi);
  const palaces = chart.ziwei.palaces.map(p => ({
    mutagens: changes(p), name: p.name, branch: p.earthlyBranch, mainStars: p.majorStars.map(s => s.name),
  }));
  const life = palaces[chart.ziwei.lifePalaceIndex];
  return {
    bazi: { yearPillar, monthPillar, dayPillar, hourPillar, dayMaster, strengthLabel, favorableElements, unfavorableElements },
    ziwei: { palaces, natalMutagens: palaces.flatMap(p => p.mutagens), mingPalaceBranch: life?.branch, mingMainStars: life?.mainStars,
      bodyPalaceName: chart.ziwei.palaces.find(p => p.isBodyPalace)?.name },
  };
}

export function buildSynthesisReading(chart: FullChartResult, lang: Lang): SynthesisReading {
  const t = (sc: string, tc: string, ja: string) => lang === 'ja-JP' ? ja : lang === 'zh-TW' ? tc : sc;
  const { bazi } = extractSynthesisFactSnapshot(chart);
  const { pillars, dayMasterElement } = chart.bazi;
  const { palaces, lifePalaceIndex } = chart.ziwei;
  const [, month, day] = pillars;
  const nature = {
    wood: t('开拓新方向','開拓新方向','新しい道を開く'),
    fire: t('表达热情','表達熱情','熱意を伝える'),
    earth: t('稳住局面','穩住局面','場を落ち着かせる'),
    metal: t('划清界限','劃清界線','境界を明確にする'),
    water: t('灵活应变','靈活應變','柔軟に対応する'),
  }[dayMasterElement];

  const unknown = chart.ruleMeta.unknownTime;
  function describe(p: ZiweiPalaceData | undefined, label: string, detail = t('理清事情的来龙去脉','理清事情的來龍去脈','物事の経緯を整理する')) {
    const names = p?.majorStars.map(s => s.name).join('、');
    const stars = names || (p ? t('无主星','無主星','主星なし') : t('未列出','未列出','記載なし'));
    const focus = /紫微|天府|天相/.test(stars) ? t('协调分工','協調分工','役割を調整する')
      : /七[杀殺]|破[军軍]|[贪貪]狼/.test(stars) ? t('尝试新办法','嘗試新方法','新しい方法を試す')
      : /天[机機]|巨[门門]|太[阴陰]/.test(stars) ? detail
      : /武曲|廉[贞貞]/.test(stars) ? t('明确规则','明確規則','決まりを明確にする')
      : names ? t('照顾他人的需要','照顧他人的需要','周囲に気を配る')
      : t('观察环境变化','觀察環境變化','環境の変化を見る');
    const marks = p ? changes(p) : [];
    const suffix = marks.map(m => t('本命','本命','本命の') + m.star + '化' + (lang === 'zh-TW' ? m.type.replace('禄','祿').replace('权','權') : m.type.replace('祿','禄').replace('權',lang === 'ja-JP' ? '権' : '权')));
    return { label, focus, active: /七[杀殺]|破[军軍]|[贪貪]狼/.test(stars), caution: marks.some(m => m.type === '忌'),
      fact: [label + t('主星 ','主星 ','の主星 ') + stars, ...suffix].join(' · ') };
  }
  const inner = describe(palaces.find(p => /^福[德徳]/.test(p.name)), t('福德宫','福德宮','福徳宮'), t('辨认情绪的起因','辨認情緒的起因','気持ちの変化の理由を探る'));
  const life = describe(palaces[lifePalaceIndex], t('命宫','命宮','命宮'));
  const work = describe(palaces.find(p => /^官[禄祿]/.test(p.name)), t('官禄宫','官祿宮','官禄宮'), t('核对交付要求','核對交付要求','納品条件を確認する'));
  const cash = describe(palaces.find(p => /^[财財]帛/.test(p.name)), t('财帛宫','財帛宮','財帛宮'));
  const pair = describe(palaces.find(p => p.name.startsWith('夫妻')), t('夫妻宫','夫妻宮','夫妻宮'));
  const task = /官|殺|杀/.test(month.tenGod) && !/[伤傷]官/.test(month.tenGod)
    ? t('承担责任','承擔責任','責任を引き受ける')
    : /印/.test(month.tenGod) ? t('整理知识','整理知識','知識を整理する')
    : /食|伤|傷/.test(month.tenGod) ? t('呈现成果','呈現成果','成果を形にする')
    : /财|財/.test(month.tenGod) ? t('调配资源','調配資源','資源を配分する')
    : t('与同伴合作','與同伴合作','仲間と協力する');
  const visible = pillars.slice(0, unknown ? 3 : 4);
  const wealth = visible.filter(p => /[正偏][财財]/.test(p.tenGod)).length;
  const output = visible.filter(p => /食神|[伤傷]官/.test(p.tenGod)).length;
  const fav = bazi.favorableElements.map(e => elementNames[e]).join('、');
  const avoid = bazi.unfavorableElements.map(e => elementNames[e]).join('、');
  const strength = chart.bazi.strength.levelLabel;
  const outward = bazi.strengthLabel === 'strong' || !!(output && wealth);
  const restless = life.active || inner.active;
  const structured = /印|正官|七[杀殺]/.test(month.tenGod);
  const tension = !unknown && (life.caution || inner.caution || restless !== outward || (structured && restless));
  const clash = !unknown && chart.bazi.interactions.find(x => /冲|沖/.test(x));
  const link = clash || (!unknown && chart.bazi.interactions.find(x => /合/.test(x)));
  const reserve = !unknown && (cash.caution || inner.caution);
  const direct = ['fire','wood'].includes(day.zhiElement) || /食神|[伤傷]官/.test(day.hiddenStems[0]?.tenGod ?? '');
  const misread = !unknown && (pair.caution || direct !== pair.active);
  const year = chart.ziwei.curYear ?? new Date().getFullYear();
  const cycle = chart.bazi.daYun.find(d => d.startYear <= year && year <= d.endYear);
  const forecast = chart.forecasts.find(f => f.year === year);
  const annual = forecast?.ganZhi || chart.ziwei.yearlyStemBranch;
  const lu = forecast?.mutagens.find(m => m.type === '祿')?.star || chart.ziwei.yearlyMutagens[0];
  const ji = forecast?.mutagens.find(m => m.type === '忌')?.star || chart.ziwei.yearlyMutagens[3];
  const phase = cycle && !unknown ? t(`在${cycle.ganZhi}大运中，`,`在${cycle.ganZhi}大運中，`,`${cycle.ganZhi}の大運にあたる`) : '';
  const focus = !unknown && /天机|天機|文昌|文曲|巨[门門]/.test(lu || '') ? t('把经验写成一页指南','把經驗寫成一頁指南','経験を一枚の手引きにまとめる')
    : !unknown && /[财財]/.test(cycle?.tenGod || '') ? t('梳理长期项目的成本','梳理長期專案的成本','長期計画の費用を整理する')
    : t('找一位伙伴试做一个小项目','找一位夥伴試做一個小計畫','仲間と小さな企画を試す');
  const slow = !unknown && /武曲|天府|太[阴陰]/.test(ji || '') ? t('费用分摊','費用分攤','費用の分担') : t('交付期限','交付期限','納期');
  const master = '日主 ' + bazi.dayMaster;
  const monthFact = '月柱 ' + bazi.monthPillar;
  const preference = t('喜用参考 ','喜用參考 ','喜用の目安 ') + fav;
  function section(id: SynthesisSection['id'], signal: SynthesisSection['signal'], title: string, summary: string,
    facts: string[], term: string, palace: { label: string; fact: string }): SynthesisSection {
    const trace = buildReadingTrace([{ domain: 'bazi', term, factLabel: facts[0] },
      ...unknown ? [] : [{ domain: 'ziwei' as const, term: palace.label, factLabel: palace.fact }]], lang);
    return { id, signal, title, summary, facts: unknown ? facts : [...facts, palace.fact], trace };
  }
  const boundary = chart.bazi.solarTerms.boundary;
  const slot = (h: number) => Math.floor((h + 1) / 2) % 12;
  const review = unknown || boundary?.hour || boundary?.jie || needsBirthReview(chart)
    || slot(chart.trueSolar.hour) === 0 || slot(chart.trueSolar.hour) !== slot(chart.input.hour);
  const approach = unknown ? task : life.active ? t('做一次小尝试','做一次小嘗試','小さく試す') : t('列出最重要的一步','列出最重要的一步','最初の一歩を書き出す');
  const pace = tension ? t('想试新路，又怕遗漏细节','想試新路，又怕遺漏細節','新しいことに挑みたい一方で、細部が気になる')
    : outward ? t('边做边调整','邊做邊調整','試しながら調整する') : t('先理清条件再动手','先釐清條件再動手','条件を整理してから動く');
  const contrast = unknown ? '' : tension && life.focus === inner.focus
    ? t('即使方向明确，落实前也可能反复推敲。','即使方向明確，落實前也可能反覆推敲。','方針が決まっても、実行の前に何度も考え直すことがあります。')
    : tension
    ? t(`对外倾向于${life.focus}，独处时却更想${inner.focus}。`,`對外傾向於${life.focus}，獨處時卻更想${inner.focus}。`,`人前では${life.focus}一方、一人になると${inner.focus}傾向もあります。`)
    : outward ? t('命宫和福德宫中也有求变的线索。','命宮和福德宮中也有求變的線索。','命宮と福徳宮にも変化を求める兆しがあります。')
    : t('命宫与福德宫可一起看你如何蓄力。','命宮與福德宮可一起看你如何蓄力。','命宮と福徳宮からも準備の仕方を考えられます。');
  const workFocus = unknown ? nature : work.focus;
  const handoff = {
    wood: t('试做新方案','試做新方案','新しい案を試す'),
    fire: t('演示成果','示範成果','成果を実演する'),
    earth: t('整理进度表','整理進度表','工程表を整える'),
    metal: t('写清验收标准','寫清驗收標準','完了条件を明記する'),
    water: t('收集反馈','蒐集回饋','感想を集める'),
  }[bazi.favorableElements[0]] || task;
  const verify = clash || (!unknown && work.caution);
  const cost = !unknown && cash.active ? t('临时尝试新事物的花费','臨時嘗試新事物的花費','新しい試みにかけた費用')
    : wealth ? t('实际到账日期','實際入帳日期','入金日') : t('零散开销','零星開銷','細かな出費');
  const budget = output ? t('把投入的工时也记下来','把投入的工時也記下來','作業時間も記録する') : t('列出固定支出','列出固定支出','固定費を書き出す');
  const talk = direct ? t('先说出期待','先說出期待','先に希望を伝える') : t('先听完再回应','先聽完再回應','最後まで聞いてから答える');
  const mode = (flag: boolean) => unknown ? 'action' : flag ? 'tension' : 'resonance';
  return {
    timeNotice: unknown ? t('尚未填写确切出生时辰，紫微十二宫与时柱仅作排盘示意。以下以年、月、日三柱为主。','尚未填寫確切出生時辰，紫微十二宮與時柱僅作排盤示意。以下以年、月、日三柱為主。','出生時刻が不明のため、紫微斗数の十二宮と時柱は仮の表示です。以下は年柱・月柱・日柱を中心に読みます。') : undefined,
    boundaryCheck: review ? {
      title: t('定盘自检','定盤自檢','出生時刻の確認'),
      summary: t('请优先核对出生记录。对照相邻时辰时，可回想两件旧事，习惯本身不能确定时辰。','請優先核對出生紀錄。對照相鄰時辰時，可回想兩件往事，習慣本身無法確定時辰。','まず出生記録を確認しましょう。前後の時辰を比べる際の問いです。習慣だけで時刻は確定できません。'),
      checks: [
        t(`上次临时改计划，你更倾向于${nature}，还是沿用旧办法？`,`上次臨時改計畫，你更傾向於${nature}，還是沿用舊方法？`,`急な予定変更のとき、${nature}ことを選びましたか。それとも従来の方法を守りましたか。`),
        t('刚加入团队时，你会主动询问分工，还是等别人提出需求？','剛加入團隊時，你會主動詢問分工，還是等別人提出需求？','新しいチームでは、自分から役割を尋ねましたか。それとも依頼を待ちましたか。'),
      ],
    } : undefined,
    sections: [

      section('persona', mode(tension), t('内外节奏','內外節奏','内面と行動'), t(
        `日主${bazi.dayMaster}，${strength}，喜用参考${fav}。你可能习惯${nature}。${contrast}遇到新任务时，${pace}。不妨先${approach}，再给自己留一个回看细节的晚上，观察哪一步让你更安心。`,
        `日主${bazi.dayMaster}，${strength}，喜用參考${fav}。你可能習慣${nature}。${contrast}遇到新任務時，${pace}。不妨先${approach}，再給自己留一個回看細節的晚上，觀察哪一步讓你更安心。`,
        `日主は${bazi.dayMaster}で、${strength}。喜用の目安は${fav}です。${nature}のが持ち味です。${contrast}「${pace}」と感じた日は、夜に一度振り返りましょう。`),
        [master, strength, preference, ...unknown ? [] : [life.label + ' ' + palaces[lifePalaceIndex].earthlyBranch, inner.fact]], '日主', life),
      section('career', mode(!!verify), t('事业与协作','事業與協作','仕事と連携'), t(
        `月干的${month.tenGod}提示你留意如何${task}。和同伴分工时，先${workFocus}。${verify ? '交接时容易各有理解，先请双方复述验收条件。' : '可以把擅长的步骤示范一次，让同伴接着试做。'}这次可由你负责${handoff}。`,
        `月干的${month.tenGod}提示你留意如何${task}。和夥伴分工時，先${workFocus}。${verify ? '交接時容易各有理解，先請雙方複述驗收條件。' : '可以把擅長的步驟示範一次，讓夥伴接著試做。'}這次可由你負責${handoff}。`,
        `月干の${month.tenGod}から、${task}場面に注目します。まずは${workFocus}ことを意識しましょう。${verify ? '引き継ぎでは完成の条件を互いの言葉で確かめましょう。' : '得意な手順を一度見せ、続きを仲間に任せてみましょう。'}今回は「${handoff}」役を試しましょう。`),
        [monthFact, '月干 ' + month.tenGod, preference, ...link ? [link] : []], '月柱', work),
      section('wealth', mode(reserve), t('收支与留白','收支與留白','収支と余裕'), t(
        `梳理上月收支时，先${budget}，再核对${cost}。${reserve ? '预算里留一笔机动额度，临时添购前隔一晚再决定。' : '把经常低估的开销单列，下月再看差额。'}五行只作提醒，安排支出以实际余额为准。`,
        `整理上月收支時，先${budget}，再核對${cost}。${reserve ? '預算裡留一筆彈性額度，臨時添購前隔一晚再決定。' : '把經常低估的開銷單列，下月再看差額。'}五行僅作提醒，安排支出以實際餘額為準。`,
        `先月の収支を振り返り、まずは${budget}ことから始めます。次に${cost}を確認します。${reserve ? '予算に余裕を持たせ、予定外の買い物は一晩考えましょう。' : '見積もりが甘かった項目を分け、来月また比べましょう。'}支出は実際の残高を基準にしましょう。`),
        [t('天干财星 ','天干財星 ','天干の財星 ') + wealth, t('食伤 ','食傷 ','食傷 ') + output, ...avoid ? [t('忌神参考 ','忌神參考 ','忌神の目安 ') + avoid] : []], 'cash', cash),
      section('relationship', mode(misread), t('亲密关系','親密關係','二人の対話'), t(
        `从日支${day.zhi}看，商量周末安排时，可以试着${talk}。${misread ? '一句「都可以」可能被听成已经答应，其实对方还在考虑。' : '先各自说一个想去的地方，往往更容易找到共同兴趣。'}敲定前再问一句，时间和地点哪个更重要？`,
        `從日支${day.zhi}看，商量週末安排時，可以試著${talk}。${misread ? '一句「都可以」可能被聽成已經答應，其實對方還在考慮。' : '先各自說一個想去的地方，往往更容易找到共同興趣。'}敲定前再問一句，時間和地點哪個更重要？`,
        `日支の${day.zhi}を手がかりに、週末の相談では${talk}ことを試しましょう。${misread ? '「どこでもいい」は、まだ迷っていても同意に聞こえることがあります。' : '行きたい場所を一つずつ挙げると、共通の楽しみが見つかりそうです。'}決める前に、時間と場所のどちらを優先したいか確認しましょう。`),
        ['日支 ' + day.zhi + elementNames[day.zhiElement], day.hiddenStems[0]?.tenGod || '日柱 ' + bazi.dayPillar], '日支', pair),
      section('timing', 'timing', t('今年的着力点','今年的著力點','今年の重点'), t(
        `${phase}${year}年（${annual}），可以把精力放在一件事上，${focus}。先用一个月观察反馈。涉及${slow}时放慢一点，等双方把条件写清楚，再决定下一步。`,
        `${phase}${year}年（${annual}），可以把心力放在一件事上，${focus}。先用一個月觀察回饋。涉及${slow}時放慢一點，等雙方把條件寫清楚，再決定下一步。`,
        `${phase}${year}年（${annual}）は、${focus}ことに集中してみましょう。まず一か月、反応を見ます。${slow}については急がず、双方が条件を書き出してから次の一歩を決めましょう。`),
        ['流年 ' + annual, year + '年', ...cycle && !unknown ? [t('大运 ','大運 ','大運 ') + cycle.ganZhi + ' ' + cycle.tenGod] : []], 'cycles',
        { label: '四化', fact: ['流年', lu && lu !== '—' && lu + t('化禄','化祿','化禄'), ji && ji !== '—' && ji + '化忌'].filter(Boolean).join(' · ') }),
      section('actions', 'action', t('本周小练习','本週小練習','今週の試み'), t(
        `这周选一次需要${task}的机会，花十分钟写下希望同伴给你哪些反馈。结束后请同伴说出最有帮助的一步。周末对照原来的设想，圈出下次还想保留的做法。`,
        `這週選一次需要${task}的機會，花十分鐘寫下希望夥伴給你哪些回饋。結束後請夥伴說出最有幫助的一步。週末對照原來的設想，圈出下次還想保留的做法。`,
        `今週は${task}機会を一つ選び、仲間に感想を聞きたい点を十分ほどで書き出しましょう。終了後、何が一番助かったか仲間に聞き、週末に次も続けたいことに丸を付けてください。`),
        [monthFact, '月干 ' + month.tenGod], '月柱', work),
    ],
  };
}
