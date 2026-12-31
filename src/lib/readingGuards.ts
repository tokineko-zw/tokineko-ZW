import type { FullChartResult } from './astroEngine';
import type { Lang } from './i18n';

const translate = (lang: Lang) => (cn: string, tw: string, ja: string) =>
  lang === 'zh-CN' ? cn : lang === 'zh-TW' ? tw : ja;

export function buildProvenanceCard(chart: FullChartResult, lang: Lang) {
  const t = translate(lang);
  const { ruleMeta: rules, trueSolar: solar, bazi: { solarTerms } } = chart;
  const reference = rules.unknownTime ? t('参考值', '參考值', '参考値') + ' ' : '';
  const dst = rules.dstDeducted
    ? t(' · 已扣减历史夏令时', ' · 已扣除歷史夏令時間', ' · 当時の夏時間を補正済み') + ' (-60m)'
    : '';
  return {
    title: t('技法依据卡', '技法依據卡', '命盤の算出基準'),
    subtitle: t('核对本次排盘口径', '核對本次排盤規則', '今回の計算条件を確認'),
    items: [
      {
        key: 'calendar', label: t('历法与节气', '曆法與節氣', '暦と節気'),
        value: `${chart.solarDateText} / ${chart.lunarDateText} · ${solarTerms.prevJie} ～ ${solarTerms.nextJie}`,
      },
      {
        key: 'solar', label: t('真太阳时与经度', '真太陽時與經度', '真太陽時と経度'),
        value: `${solar.lon}° · ${reference}${solar.formatted}${dst}`,
      },
      {
        key: 'hour', label: t('时辰与子时口径', '時辰與子時規則', '出生時刻と子の刻の扱い'),
        value: rules.unknownTime ? t(
          '时辰未知（三柱排盘，不含时柱与精确紫微命宫）',
          '時辰未知（三柱排盤，不含時柱與精確紫微命宮）',
          '出生時刻不明（三柱で算出。時柱と紫微斗数の正確な命宮は含みません）',
        ) : rules.lateZiLabel,
      },
      {
        key: 'ziwei', label: t('紫微四化与闰月', '紫微四化與閏月', '紫微斗数の四化と閏月'),
        value: `${rules.ziweiSchoolLabel} · ${rules.leapMonthLabel}`,
      },
      { key: 'age', label: t('岁数口径', '歲數計法', '年齢の数え方'), value: rules.ageSystemLabel },
    ],
    note: t(
      '不同工具对真太阳时、晚子时或闰月的处理可能不同，盘面也会随之变化。可按以上规则逐项核对。',
      '不同工具對真太陽時、晚子時或閏月的處理可能不同，盤面也會隨之變化。可依上述規則逐項核對。',
      '真太陽時・晩子時・閏月の扱いがツールによって異なると、命盤に差が出ることがあります。上記の条件をご確認ください。',
    ),
  };
}

export interface ClarificationPrompt {
  kind: 'too_broad' | 'unknown_time_scope';
  title: string;
  reason: string;
  suggestions: string[];
  continueLabel: string;
}

const timeScope = /时辰|時辰|时柱|時柱|命宫|命宮|紫微|子女|晚年|晩年|流月|時刻|出生時間|出生时间/;
const domain = /事业|事業|工作|职|職|财|財|钱|錢|合作|感情|婚|恋|戀|伴侣|伴侶|关系|關係|健康|学业|學業|考试|考試|搬家|出行|流年|大运|大運|今年|明年|近期|仕事|金運|学業|来年/;
const generic = /^(?:请|請|帮我|幫我|给我|給我|看一看|看看|看下|看一下|我的|整体|整體|运势|運勢|运气|運氣|怎么样|怎麼樣|如何|好不好|好吗|好嗎|呢|啊|吧|私の|全体|は|どうですか|どうでしょうか|[？?！!。，、…])+$/;

export function checkQuestionClarification(question: string, opts: {
  unknownTime: boolean;
  lang: Lang;
}): ClarificationPrompt | null {
  const q = question.replace(/\s/g, '');
  const t = translate(opts.lang);
  const continueLabel = t('按原问题继续发送', '依原問題繼續送出', '元の質問のまま送信');
  if (opts.unknownTime && timeScope.test(q)) {
    return {
      kind: 'unknown_time_scope',
      title: t('这部分解读需要出生时辰', '這部分解讀需要出生時辰', '出生時刻が関わる質問です'),
      reason: t(
        '出生时辰未知，当前只排年、月、日三柱。可以先结合今年流年，看看这三柱能提示什么。',
        '出生時辰未知，目前只排年、月、日三柱。可以先結合今年流年，看看這三柱能提示什麼。',
        '出生時刻が不明のため、年柱・月柱・日柱の三柱で見ています。今年の流年と合わせて、三柱から読み取れる傾向を確認できます。',
      ),
      suggestions: [
        t('从三柱和今年流年看，工作上要注意什么？', '從三柱和今年流年看，工作上要注意什麼？', '三柱と今年の流年から、仕事で気をつけたい点は何ですか？'),
        t('从年、月、日三柱和今年流年看，人际交往和感情上该如何把握节奏？', '從年、月、日三柱和今年流年看，人際交往和感情上該如何把握節奏？', '年柱・月柱・日柱と今年の流年から見ると、人付き合いや恋愛はどんなペースで進めるとよいですか？'),
      ],
      continueLabel,
    };
  }
  if ((q.length < 6 && !domain.test(q)) || (q.length < 12 && generic.test(q))) {
    return {
      kind: 'too_broad',
      title: t('想先了解哪一方面？', '想先了解哪一方面？', '何から見てみますか？'),
      reason: t('加上时间或具体情境，解读会更有针对性。', '加上時間或具體情境，解讀會更貼近你的問題。', '時期や状況を添えると、より具体的に読み解けます。'),
      suggestions: [
        t('今年换工作要注意什么？', '今年換工作要注意什麼？', '今年転職するなら何に注意すべきですか？'),
        t('近期如何改善与伴侣的沟通？', '近期如何改善與伴侶的溝通？', '今、パートナーとどう話し合うとよいですか？'),
        t('近期合作时，财务上有哪些风险？', '近期合作時，財務上有哪些風險？', '近々始める共同事業で、資金面の注意点は何ですか？'),
      ],
      continueLabel,
    };
  }
  return null;
}

export function buildLiuyaoProvenanceCard({ stamp, lang, candidates }: {
  stamp: string; lang: Lang; candidates: string[];
}) {
  const t = translate(lang);
  return {
    title: t('装卦口径依据', '裝卦口徑依據', '立卦と配当の根拠'),
    subtitle: t('核对起卦时间与爻位', '核對起卦時間與爻位', '立卦の日時と爻の位置を確認'),
    items: [
      { key: 'stamp', label: t('起卦时间', '起卦時間', '立卦日時'),
        value: stamp + t('（UTC+8 东八区）', '（UTC+8 東八區）', '（UTC+8 中国標準時）') },
      { key: 'method', label: t('装卦口径', '裝卦口徑', '配当法'), value: t(
        '传统京房纳甲法，初爻在下、上爻在上，标出世应、六亲、动变与伏神。',
        '傳統京房納甲法，初爻在下、上爻在上，標出世應、六親、動變與伏神。',
        '伝統的な京房納甲法で、初爻を下、上爻を上に置き、世爻・応爻、六親、動爻と変爻、伏神を示します。') },
      { key: 'monthDay', label: t('月日扶抑', '月日扶抑', '月日による強弱'), value: t(
        '依当月月建与当日日辰核对生克、旺衰、旬空与月破。',
        '依當月月建與當日日辰核對生剋、旺衰、旬空與月破。',
        '立卦した月の月建とその日の日辰から、生剋・旺衰・旬空・月破を確認します。') },
      { key: 'candidates', label: t('候选用神', '候選用神', '用神候補'),
        value: candidates.join(' / ') || t('世 / 应', '世 / 應', '世 / 応') },
    ],
    note: t('用神需结合所问的人或事来选。', '用神需結合所問的人或事來選。', '用神は質問の対象に合わせて選びます。'),
  };
}

const liuyaoSubject = /对方|對方|他|她|相手|彼|世爻|应爻|應爻|応爻|世应|世應|世応|动爻|動爻|变爻|變爻|変爻|用神|伏神|月破|旬空|面试|面試|面接|合同|契約|签约|簽約|复合|復合|復縁|回款|入金|失物|联系|聯絡|連絡|沟通|溝通|回复|回覆|返信|阻力|时机|時機|時期/;
const vagueCast = /^(?:这事|這事|这件事|這件事|到底|能成吗|能成嗎|会成吗|會成嗎|能不能成|行不行|どうなる|うまくいきますか|怎么样|怎麼樣|好不好|[？?！!。…])+$/;

export function checkLiuyaoClarification(question: string, lang: Lang): ClarificationPrompt | null {
  const q = question.replace(/\s/g, '');
  const short = q.length < 6 && !domain.test(q) && !liuyaoSubject.test(q);
  if (!short && !(q.length < 12 && (generic.test(q) || vagueCast.test(q)))) return null;
  const t = translate(lang);
  return {
    kind: 'too_broad',
    title: t('想从原卦里再看哪一点？', '想從原卦裡再看哪一點？', '同じ卦でもう少し知りたいことは？'),
    reason: t('可以补上时间、对象或打算采取的行动。', '可以補上時間、對象或打算採取的行動。', '時期や相手、考えている行動を添えてみてください。'),
    suggestions: [
      t('从动爻与变爻看，未来一两个月推进的阻力在哪？', '從動爻與變爻看，未來一兩個月推進的阻力在哪？', '動爻と変爻から見ると、今後1〜2か月は何が障害になりそうですか？'),
      t('世应关系如何反映对方目前的态度？', '世應關係如何反映對方目前的態度？', '世爻と応爻の関係から、相手の今の姿勢をどう読み取れますか？'),
      t('如果我现在主动沟通，哪一步最稳妥？', '如果我現在主動溝通，哪一步最穩妥？', '今こちらから連絡するなら、まず何から始めるのが無難ですか？'),
    ],
    continueLabel: t('按原问题继续发送', '依原問題繼續送出', '元の質問のまま送信'),
  };
}
