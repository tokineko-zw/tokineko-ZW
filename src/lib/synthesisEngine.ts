import { analyzeMangpaiChart, analyzeMangpaiTransit } from './mangpaiEngine';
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
  const unknown = chart.ruleMeta.unknownTime || !!chart.input.unknownTime;
  const { dayMaster, strength: model } = chart.bazi;
  const { favorableElements } = model;
  const { pillars, dayMasterElement } = chart.bazi;
  const [, month, day] = pillars;
  const palaces = unknown ? [] : chart.ziwei.palaces;
  const lifePalaceIndex = unknown ? -1 : chart.ziwei.lifePalaceIndex;
  const ja = lang === 'ja-JP';
  const comma = ja ? '、' : '，';
  const year = unknown ? undefined : chart.ziwei.curYear ?? new Date().getFullYear();
  const cycles = unknown ? [] : chart.bazi.daYun;
  const cycle = cycles.find(d => year != null && d.startYear <= year && year <= d.endYear);
  const natal = { dayMaster, pillars: pillars.slice(0, unknown ? 3 : 4), unknownTime: unknown, daYun: cycles, currentYear: year };
  const analysis = analyzeMangpaiChart(natal, lang);
  const primary = analysis.primaryWork;
  const segment = analysis.fiveYearDaYun.find(s => s.isCurrent);
  const replay = unknown ? undefined : analyzeMangpaiTransit(natal, {
    daYun: cycle, liuNian: cycle?.liuNian.find(y => y.year === year),
  }, lang);
  const nature = {
    wood: t('开拓新方向','開拓新方向','新しい道を開く'),
    fire: t('表达热情','表達熱情','熱意を伝える'),
    earth: t('稳住局面','穩住局面','場を落ち着かせる'),
    metal: t('划清界限','劃清界線','境界を明確にする'),
    water: t('灵活应变','靈活應變','柔軟に対応する'),
  }[dayMasterElement];

  function describe(p: ZiweiPalaceData | undefined, label: string, detail = t('理清事情的来龙去脉','理清事情的來龍去脈','物事の経緯を整理する')) {
    const borrowed = p && !p.majorStars.length ? palaces[(palaces.indexOf(p)+6)%12] : undefined;
    const sources = borrowed?.majorStars ?? p?.majorStars ?? [];
    const dim = sources.some(s => s.brightness === '陷');
    const bright = sources.some(s => /[廟庙旺]/.test(s.brightness ?? ''));
    const names = sources.map(s => s.name + (s.brightness ? '（'+s.brightness+'）' : '')).join('、');
    const empty = t('无主星','無主星','主星なし');
    const stars = borrowed && names ? empty + t('，借对宫','，借對宮','、対宮から借りる') + names : names || empty;
    const focus = /紫微|天府|天相/.test(stars) ? t('协调分工','協調分工','役割を調整する')
      : /七[杀殺]|破[军軍]|[贪貪]狼/.test(stars) ? t('尝试新办法','嘗試新方法','新しい方法を試す')
      : /天[机機]|巨[门門]|太[阴陰]/.test(stars) ? detail
      : /武曲|廉[贞貞]/.test(stars) ? t('明确规则','明確規則','決まりを明確にする')
      : names ? t('照顾他人的需要','照顧他人的需要','周囲に気を配る')
      : t('观察环境变化','觀察環境變化','環境の変化を見る');
    const marks = p ? changes(p) : [];
    const suffix = marks.map(m => t('本命','本命','本命の') + m.star + '化' + (lang === 'zh-TW' ? m.type.replace('禄','祿').replace('权','權') : m.type.replace('祿','禄').replace('權',lang === 'ja-JP' ? '権' : '权')));
    return { label, focus, names, marks, borrowed, dim, bright, active: /七[杀殺]|破[军軍]|[贪貪]狼/.test(stars), caution: marks.some(m => m.type === '忌'),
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
  const visible = natal.pillars;
  const wealth = visible.filter(p => /[正偏][财財]/.test(p.tenGod)).length;
  const output = visible.filter(p => /食神|[伤傷]官/.test(p.tenGod)).length;
  const fav = favorableElements.map(e => elementNames[e]).join('、');
  const strength = model.levelLabel;
  const strong = model.level.endsWith('strong');
  const weak = model.level.endsWith('weak');
  const tension = life.caution || inner.caution || (life.active || inner.active) !== (strong || !!(output && wealth))
    || (/印|正官|七[杀殺]/.test(month.tenGod) && (life.active || inner.active));
  const direct = ['fire','wood'].includes(day.zhiElement) || /食神|[伤傷]官/.test(day.hiddenStems[0]?.tenGod ?? '');
  const master = '日主 ' + dayMaster;
  const monthFact = '月柱 ' + month.gan + month.zhi;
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
  type Cue = { weight: number; fact: string; advice: string; exercise: string };
  // Stable ordering resolves ties in chapter order, including the weekly exercise.
  const rank = (...items: (Cue | undefined)[]) => items.filter((x): x is Cue => !!x)
    .sort((a,b) => b.weight - a.weight);
  const starCue = (p: typeof life, exercise: string): Cue | undefined => {
    if (unknown) return;
    const advice = p.caution && p.dim ? t('先把顾虑拆成小问题，逐项复盘','先把顧慮拆成小問題，逐項回顧','懸念を小さく分けて振り返りましょう')
      : p.caution ? t('容易反复确认，先说清顾虑','容易反覆確認，先說清顧慮','迷う点を先に伝えましょう')
      : p.dim ? t('先拆小步，每步结束后复盘','先拆小步，每步結束後回顧','小さく分けて一歩ずつ振り返りましょう')
      : p.bright ? t('适合主动出面承担责任','適合主動出面承擔責任','自分から責任を引き受けてみましょう')
      : p.borrowed ? t('先看周围给了哪些条件','先看周圍給了哪些條件','周囲の条件を確かめましょう')
      : p.active ? t('留出试错空间','留出試錯空間','試す余地を残しましょう')
      : t('从熟悉的步骤入手','從熟悉的步驟入手','慣れた手順から始めましょう');
    return { weight: p.caution ? (p === pair || p === work ? 100 : 94) : p.dim ? 84 : p.bright ? 68 : 45,
      fact: p.label + (p.borrowed ? t('借对宫','借對宮','は対宮の') : '') + (p.names || t('无主星','無主星','主星なし'))
        + (p.caution ? (' · ' + p.marks.find(m => m.type === '忌')!.star + '化忌') : ''),
      advice, exercise };
  };
  const stage = day.selfSeat || day.lifeStage;
  const seat = t('日坐','日坐','日支の十二運は') + stage;
  const charge = /[长長]生|[临臨]官|帝旺|建禄/.test(stage);
  const rest = /墓|[绝絶絕]|胎|[养養]/.test(stage);
  const energy: Cue = {
    weight: strong || weak ? 78 : 54, fact: master + '（' + strength + '）' + comma + seat,
    advice: charge && weak ? t('有冲劲时也只接一项急事','有衝勁時也只接一項急事','勢いがある日も急ぎの用は一つに絞りましょう')
      : rest && strong ? t('能扛事也要在两轮任务间留白','能扛事也要在兩輪任務間留白','余力があっても作業の合間を空けましょう')
      : charge ? t('压力来时先做最费力的一步','壓力來時先做最費力的一步','負荷が高い日は難しい作業を先に')
      : rest ? t('忙完一段后宜独处蓄力','忙完一段後宜獨處蓄力','忙しい時期の後は一人で力を蓄えましょう')
      : t('在忙闲交替中找到自己的步调','在忙閒交替中找到自己的步調','緩急をつけて自分のペースを探しましょう'),
    exercise: strong ? t('把一项次要任务交给同伴，约好只在收尾时检查','把一項次要任務交給夥伴，約好只在收尾時檢查','小さな仕事を仲間に任せ、最後だけ確認する')
      : weak ? t('删掉一项非必要安排，留半小时缓冲','刪掉一項非必要安排，留半小時緩衝','予定を一つ減らして三十分の余裕を作る')
      : t('记录一天里最专注的半小时','記錄一天裡最專注的半小時','一番集中できた三十分を記録する'),
  };
  const body = palaces.find(p => p.isBodyPalace);
  const pull = body && (/官/.test(body.name) ? t('职业分工','職業分工','仕事の分担')
    : /帛/.test(body.name) ? t('资源积累','資源累積','資源の蓄積')
    : /夫妻/.test(body.name) ? t('伴侣间的约定','伴侶間的約定','二人の約束')
    : /移/.test(body.name) ? t('外出交流','外出交流','外での交流')
    : /福/.test(body.name) ? t('独处品质','獨處品質','一人の時間')
    : t('自主选择','自主選擇','自分で選ぶこと'));
  const bodyNote = body && body === palaces[lifePalaceIndex]
    ? t('命身同宫，中后期更看重自主选择。','命身同宮，中後期更看重自主選擇。','命宮と身宮が重なり、後半生は自分で選ぶことがテーマです。')
    : body ? t(`身宫在${body.name}，中后期可多留意${pull}。`,`身宮在${body.name}，中後期可多留意${pull}。`,`身宮は${body.name}。後半生は${pull}に注目です。`) : '';
  const workCue = primary && {
    weight: ['chong','zhi','chuan'].includes(primary.kind) ? 88 : 65,
    fact: t('主功','主功','主な作用') + primary.title + comma + {
      host_to_guest: t('主位作用于宾位','主位作用於賓位','主位から客位へ'),
      guest_to_host: t('宾位牵动主位','賓位牽動主位','客位から主位へ'),
      internal: t('同位联动','同位聯動','同じ側の連動'),
    }[primary.direction],
    advice: {
      host_to_guest: t('先提出方案，再问对方能接哪一步','先提出方案，再問對方能接哪一步','先に案を出し、相手に任せる部分を相談しましょう'),
      guest_to_host: t('外部要求有变时先重谈期限','外部要求有變時先重談期限','依頼が変われば期限も相談し直しましょう'),
      internal: t('先对齐组内进度，再向外承诺','先對齊組內進度，再向外承諾','内部の進捗を合わせてから約束しましょう'),
    }[primary.direction],
    exercise: t('把一处分歧写成两个选项，请合作方标出能接受的条件','把一處分歧寫成兩個選項，請合作方標出能接受的條件','意見の違いを二案にまとめ、相手に受け入れられる条件を聞く'),
  };
  const vaults = analysis.vaults.map(v => ({
    weight: v.status === 'opened_by_clash' ? 93 : v.status === 'opened_by_punish' ? 87 : 50,
    fact: v.summary,
    advice: v.status === 'closed' ? t('把暂时不能动用的款项单列','把暫時不能動用的款項單列','動かせない資金を分けましょう')
      : v.status === 'opened_by_clash' ? t('先核实临时调款的缺口','先核實臨時調款的缺口','急な出費で不足する額を確認しましょう')
      : t('多人分账时逐笔确认归属','多人分帳時逐筆確認歸屬','共同の支出は一件ずつ負担者を確認しましょう'),
    exercise: t('找出一笔待结款项，向经手人确认金额和日期','找出一筆待結款項，向經手人確認金額和日期','未精算の一件について担当者に金額と日付を確認する'),
  }));
  const persona = rank(energy,
    starCue(life,t('挑一个拖延的决定，写下最小可行的一步','挑一個拖延的決定，寫下最小可行的一步','先延ばしにした決断の最初の一歩を書き出す')),
    starCue(inner,t('每天留十分钟，记下让心情转变的那件事','每天留十分鐘，記下讓心情轉變的那件事','毎日十分、気持ちが変わったきっかけを記す')));
  const job: Cue = { weight: 40, fact: monthFact, advice: t('先确定合作的起点','先確定合作的起點','協力の出発点を決めましょう'),
    exercise: t('用一页纸列出交接清单','用一頁紙列出交接清單','引き継ぎ事項を一枚にまとめる') };
  const career = rank(workCue ?? undefined, job,
    starCue(work,t('选一份交付物，请接手人用自己的话复述验收标准','選一份交付物，請接手人用自己的話複述驗收標準','成果物を一つ選び、受け手に完成条件を自分の言葉で説明してもらう')));
  const budget = output ? t('把投入的工时也记下来','把投入的工時也記下來','作業時間も記録しましょう')
    : t('列出每月固定支出','列出每月固定支出','毎月の固定費を並べましょう');
  const money: Cue = { weight: 35, fact: t('天干财星','天干財星','天干の財星') + wealth + ' · ' + t('食伤','食傷','食傷') + output,
    advice: budget, exercise: t('核对一笔到账记录','核對一筆入帳紀錄','入金を一件確認する') };
  const funds = rank(rank(...vaults)[0], money,
    starCue(cash,t('翻出最近三笔临时支出，给下周同类开销设上限','翻出最近三筆臨時支出，給下週同類開銷設上限','直近の臨時支出三件を見て来週の上限を決める')));
  const talk = direct ? t('先说出期待','先說出期待','先に希望を伝える') : t('先听完再回应','先聽完再回應','最後まで聞いてから答える');
  const couple = rank(starCue(pair,t('把一句「都可以」换成两个具体时间，请对方选一个','把一句「都可以」換成兩個具體時間，請對方選一個','「いつでもいい」の代わりに二つの時間を示して選んでもらう')),
    { weight: 38, fact: '日支 ' + day.zhi + ' · ' + (day.hiddenStems[0]?.tenGod || day.gan), advice: talk, exercise: talk });
  const forecast = !unknown ? chart.forecasts.find(f => f.year === year) : undefined;
  const annual = (forecast?.ganZhi) || (year ? chart.ziwei.yearlyStemBranch : '');
  const marks = year ? chart.ziwei.yearlyMutagens : [];
  const lu = (forecast?.mutagens.find(m => m.type === '祿')?.star) || marks[0];
  const ji = (forecast?.mutagens.find(m => m.type === '忌')?.star) || marks[3];
  const yearly = [lu && lu + t('化禄','化祿','化禄'), ji && ji + '化忌'].filter(Boolean).join('、');
  const phase = cycle && segment ? cycle.ganZhi + t('大运','大運','大運') + segment.label + segment.symbol : '';
  const timing: Cue[] = [];
  if (replay) {
    const { rootDelta, primaryWorkStatus, vaultChanges } = replay;
    const gained = rootDelta.status === 'gained';
    timing.push({
      weight: gained ? 72 : rootDelta.status === 'weakened' ? 89 : 32,
      fact: rootDelta.summary.slice(0,-1),
      advice: gained ? t('可试着多承担一道工序','可試著多承擔一道工序','作業を一段階増やしてみましょう')
        : rootDelta.status === 'weakened' ? t('为关键环节找好替补','為關鍵環節找好替補','重要な工程に代役を立てましょう')
        : t('沿用已验证的节奏','沿用已驗證的節奏','実績のあるペースを保ちましょう'),
      exercise: gained ? job.exercise : t('找一位能临时接手的人，和他演练一次交接','找一位能臨時接手的人，和他演練一次交接','代役を一人決めて引き継ぎを練習する'),
    });
    for (const v of vaultChanges) {
      if (v.status !== 'closed') timing.push({ weight: 86, fact: t('运岁','運歲','歳運の') + v.summary,
        advice: t('重查可调动的余额','重查可調動的餘額','使える残高を再確認しましょう'), exercise: money.exercise });
    }
    if (primary && primaryWorkStatus.status !== 'quiet') {
      const shifted = primaryWorkStatus.status === 'shifted';
      timing.push({ weight: shifted ? 90 : 70, fact: primary.title + ' · ' + primaryWorkStatus.summary.slice(0,-1),
        advice: shifted ? t('调整原定分工','調整原定分工','分担を見直しましょう') : t('重启搁置的合作','重啟擱置的合作','保留中の協力を再開しましょう'),
        exercise: shifted ? job.exercise : t('联系一位老搭档，约一次短会','聯絡一位老搭檔，約一次短會','以前の仲間と短い打ち合わせをする') });
    }
  }
  const times = rank(...timing).filter((item,i,all) => all.findIndex(x => x.fact === item.fact) === i);
  const top = rank(persona[0],career[0],funds[0],couple[0],times[0])[0];
  const lead = (items: Cue[]) => items.slice(0,2).map(x => x.fact + comma + x.advice + '。').join('');
  const facts = (items: Cue[]) => items.map(x => x.fact);
  const mode = (flag: boolean) => unknown ? 'action' : flag ? 'tension' : 'resonance';
  const handoff = {
    wood: t('先拿一个新方案做小范围试验，问同伴哪一步值得推广','先拿一個新方案做小範圍試驗，問夥伴哪一步值得推廣','新しい案を少人数で試し、広げたい手順を仲間に聞きましょう'),
    fire: t('当面演示成果，请接手人现场操作一次','當面示範成果，請接手人現場操作一次','成果を実演し、その場で次の担当者にも試してもらいましょう'),
    earth: t('把进度拆成三个节点，标明每次交接的负责人','把進度拆成三個節點，標明每次交接的負責人','工程を三段階に分け、それぞれの担当者を決めましょう'),
    metal: t('用正反两个样例说明验收标准，减少返工','用正反兩個範例說明驗收標準，減少返工','合格例と修正例を並べて完成の基準を共有しましょう'),
    water: t('收集使用者的反馈，按影响范围安排修改顺序','蒐集使用者的回饋，按影響範圍安排修改順序','利用者の声を基に修正の順を決めましょう'),
  }[dayMasterElement];
  const location = ji && palaces.find(p => [...p.majorStars,...p.minorStars].some(s => s.name === ji))?.name;
  const check = /官/.test(location || '') ? t('交付前复核责任边界','交付前覆核責任界線','納品前に責任の範囲を確認しましょう')
    : /帛|田宅/.test(location || '') ? t('先核对长期支出的明细','先核對長期支出的明細','長期の支出明細を調べましょう')
    : /夫妻|友|仆|僕|兄弟|父母|子女/.test(location || '') ? t('给重要约定留出协商时间','給重要約定留出協商時間','大切な約束には話し合う時間を取りましょう')
    : /移/.test(location || '') ? t('出行前准备一条备用路线','出行前準備一條備用路線','移動の前に別の経路も調べましょう')
    : t('为自己保留不被打扰的时段','為自己保留不被打擾的時段','一人で過ごせる時間を確保しましょう');

  const outlook = unknown ? t(`从${monthFact}的${month.tenGod}看，今年可围绕「${task}」做一次短期尝试。先用一个月观察反馈，再把实际用时与原计划对照，决定下一轮要留出多少余量。`,
    `從${monthFact}的${month.tenGod}看，今年可圍繞「${task}」做一次短期嘗試。先用一個月觀察回饋，再把實際用時與原計畫對照，決定下一輪要留出多少餘裕。`,
    `${monthFact}の${month.tenGod}から、今年は「${task}」ことを一か月試しましょう。実際にかかった時間と計画を比べ、次の予定に余裕を持たせましょう。`)
    : [year+'年'+annual, phase, yearly + (location ? '（'+location+'）' : '')].filter(Boolean).join(' · ') + '。' + lead(times) + check + '。'
      + (segment?.focus === 'gan' ? t('先谈职责。','先談職責。','役割を相談します。')
      : t('先盘点人手。','先盤點人手。','人手を見積もります。'));
  return {
    timeNotice: unknown ? t('出生时间不详，仅参考年、月、日三柱。','出生時間不詳，僅參考年、月、日三柱。','出生時刻が不明のため、年・月・日の三柱で読みます。') : undefined,
    boundaryCheck: review ? {
      title: t('定盘自检','定盤自檢','出生時刻の確認'),
      summary: t('请优先核对出生记录。对照相邻时辰时，可回想两件旧事，习惯本身不能确定时辰。','請優先核對出生紀錄。對照相鄰時辰時，可回想兩件往事，習慣本身無法確定時辰。','まず出生記録を確認しましょう。前後の時辰を比べる際の問いです。習慣だけで時刻は確定できません。'),
      checks: [
        t(`上次临时改计划，你更倾向于${nature}，还是沿用旧办法？`,`上次臨時改計畫，你更傾向於${nature}，還是沿用舊方法？`,`急な予定変更のとき、${nature}ことを選びましたか。それとも従来の方法を守りましたか。`),
        t('刚加入团队时，你会主动询问分工，还是等别人提出需求？','剛加入團隊時，你會主動詢問分工，還是等別人提出需求？','新しいチームでは、自分から役割を尋ねましたか。それとも依頼を待ちましたか。'),
      ],
    } : undefined,
    sections: [

      section('persona', mode(tension), t('内外节奏','內外節奏','内面と行動'),
        lead(persona) + (persona.slice(0,2).includes(energy) ? '' : energy.fact + '。') + bodyNote +
        (unknown ? t(`你可能习惯${nature}。遇到新任务时，先记录自己在哪个环节最费力，再调整下一次的投入。`,`你可能習慣${nature}。遇到新任務時，先記錄自己在哪個環節最費力，再調整下一次的投入。`,`${nature}のが持ち味です。新しい仕事で一番力を使った場面を記録しましょう。`)
        : t(`对外可先${life.focus}，独处时再${inner.focus}。`,`對外可先${life.focus}，獨處時再${inner.focus}。`,`人前では「${life.focus}」、一人では「${inner.focus}」を意識しましょう。`)),
        [master, strength, preference, seat, ...unknown ? [] : [life.label + ' ' + palaces[lifePalaceIndex].earthlyBranch, inner.fact, bodyNote].filter(Boolean)], '日主', life),
      section('career', mode(work.caution || career[0].weight >= 84), t('事业与协作','事業與協作','仕事と連携'),
        lead(career) + t(`月干${month.tenGod}提示你留意如何${task}。分工时先${unknown ? nature : work.focus}，再${handoff}。`,
          `月干${month.tenGod}提示你留意如何${task}。分工時先${unknown ? nature : work.focus}，再${handoff}。`,
          `月干の${month.tenGod}は「${task}」視点です。まずは${unknown ? nature : work.focus}。${handoff}。`),
        [monthFact, '月干 ' + month.tenGod, ...facts(career.filter(c => c !== job)), preference, ...body && /官/.test(body.name) ? [bodyNote] : []], '月柱', work),
      section('wealth', mode(cash.caution || inner.caution || funds[0].weight >= 84), t('收支与留白','收支與留白','収支と余裕'),
        lead(funds) + (cash.caution || inner.caution || cash.active
          ? t('预算里留一笔机动额度，临时添购前隔一晚再决定。月底核对这笔钱实际用在了哪里。','預算裡留一筆彈性額度，臨時添購前隔一晚再決定。月底核對這筆錢實際用在了哪裡。','予算に余裕を持たせ、予定外の買い物は一晩考えましょう。月末にその使い道を確認しましょう。')
          : t('整理上月收支时，把经常低估的开销单列，按实际余额安排预算，下月再看差额。','整理上月收支時，把經常低估的開銷單列，按實際餘額安排預算，下月再看差額。','先月の収支から見積もりが甘かった項目を分け、残高に合わせて予算を組み、来月また比べましょう。')),
        [money.fact, ...facts(vaults)], 'cash', cash),
      section('relationship', mode(pair.caution || direct !== pair.active), t('亲密关系','親密關係','二人の対話'),
        lead(couple) + (pair.caution || direct !== pair.active
          ? t('商量周末安排时，一句「都可以」可能被听成已经答应。敲定前再问一句，时间和地点哪个更重要？','商量週末安排時，一句「都可以」可能被聽成已經答應。敲定前再問一句，時間和地點哪個更重要？','週末の相談で「どこでもいい」は同意に聞こえることがあります。時間と場所のどちらを優先したいか確認しましょう。')
          : t('不妨各自说一个想去的地方，看看彼此喜欢的理由有什么相似之处，再一起决定周末怎么过。','不妨各自說一個想去的地方，看看彼此喜歡的理由有什麼相似之處，再一起決定週末怎麼過。','行きたい場所を一つずつ挙げて、好きな理由の共通点を探し、一緒に週末の過ごし方を決めましょう。')),
        [unknown ? master : '日支 ' + day.zhi + elementNames[day.zhiElement], ...facts(couple)], unknown ? '日主' : '日支', pair),
      section('timing', 'timing', t('今年的着力点','今年的著力點','今年の重点'), outlook,
        unknown ? [monthFact,month.tenGod] : ['流年 ' + annual, year + '年', phase, ...facts(times)].filter(Boolean),
        unknown ? '月柱' : 'cycles', { label:'四化', fact:'流年 ' + yearly }),
      section('actions', 'action', t('本周小练习','本週小練習','今週の試み'), t(
        `本周先看「${top.fact}」。${top.exercise}。在需要${task}的场合试一次，周末回看哪一步最省力，记下下次要保留的做法。`,
        `本週先看「${top.fact}」。${top.exercise}。在需要${task}的場合試一次，週末回看哪一步最省力，記下下次要保留的做法。`,
        `今週は「${top.fact}」に注目。「${top.exercise}」ことを、${task}場面で試しましょう。週末に一番楽だった手順を記録しましょう。`),
        [monthFact, top.fact], '月柱', top === couple[0] ? pair : top === funds[0] ? cash : top === times[0] ? { label:'四化', fact:'流年 ' + yearly } : top === persona[0] ? (top.fact.startsWith(inner.label) ? inner : life) : work),
    ],
  };
}
