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
        '出生时辰未知，当前只排年、月、日三柱。可以先结合大运和流年，看看这三柱能提示什么。',
        '出生時辰未知，目前只排年、月、日三柱。可以先結合大運和流年，看看這三柱能提示什麼。',
        '出生時刻が不明のため、年柱・月柱・日柱の三柱で見ています。大運や流年と合わせて、三柱から読み取れる傾向を確認できます。',
      ),
      suggestions: [
        t('从三柱和今年流年看，工作上要注意什么？', '從三柱和今年流年看，工作上要注意什麼？', '三柱と今年の流年から、仕事で気をつけたい点は何ですか？'),
        t('结合三柱和当前大运，如何改善人际关系？', '結合三柱和目前大運，如何改善人際關係？', '三柱と今の大運から、人間関係を改善するヒントはありますか？'),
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
