import type { SiteSettings } from '../src/lib/cmsTypes';
/**
 * Localized server-side SEO for tool pages (/ziwei, /palm, /compatibility, /daily, /about)
 * and the home page, in zh-CN / zh-TW / ja-JP.
 *
 * Each locale gets its own indexable URL (e.g. /ziwei, /zh-TW/ziwei, /ja/ziwei) with
 * self-referencing canonical, full hreflang cluster, localized keywords, crawler-visible
 * body copy (H1 + intro + sections + FAQ) and FAQPage / WebApplication JSON-LD.
 */
import { Solar } from 'lunar-javascript';

export type SeoLang = 'zh-CN' | 'zh-TW' | 'ja-JP';

const birthPrivacy = {
  'zh-CN': '本地记住生辰需主动勾选。登录后服务器保留 7 天排盘记录，手动保存的档案另行保留。新合盘邀请链接自创建起 7 天内有效，旧链接可手动撤销。持有邀请链接的人可以获取生辰资料。',
  'zh-TW': '本機記住生辰需主動勾選。登入後伺服器保留 7 天排盤紀錄，手動儲存的檔案另行保留。新合盤邀請連結自建立起 7 天內有效，舊連結可手動撤銷。持有邀請連結的人可取得生辰資料。',
  'ja-JP': '端末への保存は選択制です。ログイン中は履歴をサーバーに7日間保存します。保存したプロフィールは別に保持します。新しい招待リンクの有効期間は作成から7日間です。以前のリンクは手動で取り消せます。招待リンクを知る人は出生情報を取得できます。',
};

export interface LocalizedSeoResult {
  title: string;
  description: string;
  keywords?: string;
  canonicalUrl: string;
  htmlLang?: string;
  ogLocale?: string;
  ogSiteName?: string;
  hreflangs?: { lang: string; href: string }[];
  rssFeed?: { title: string; href: string };
  ogType?: 'website' | 'article' | 'profile';
  ogImage?: string;
  robots?: string;
  jsonLd?: Record<string, unknown>;
  rootHtml?: string;
}

export const SEO_LANGS: SeoLang[] = ['zh-CN', 'zh-TW', 'ja-JP'];

export const LOCALE_META: Record<
  SeoLang,
  {
    prefix: string;
    htmlLang: string;
    contentLang: string;
    ogLocale: string;
    hreflangCodes: string[];
    homeLabel: string;
    brand: string;
    siteName: string;
    currency: string;
    rssPath: string;
    rssTitle: string;
  }
> = {
  'zh-CN': {
    prefix: '',
    htmlLang: 'zh-Hans',
    contentLang: 'zh-CN',
    ogLocale: 'zh_CN',
    hreflangCodes: ['zh-Hans', 'zh-CN'],
    homeLabel: '首页',
    brand: '时猫观象',
    siteName: '时猫观象 TOKINEKO',
    currency: 'CNY',
    rssPath: '/rss-cn.xml',
    rssTitle: '时猫观象 TOKINEKO — 每日干支与命理科普专栏 (RSS)',
  },
  'zh-TW': {
    prefix: '/zh-TW',
    htmlLang: 'zh-Hant',
    contentLang: 'zh-TW',
    ogLocale: 'zh_TW',
    hreflangCodes: ['zh-Hant', 'zh-TW', 'zh-HK'],
    homeLabel: '首頁',
    brand: '時猫觀象',
    siteName: '時猫觀象 TOKINEKO',
    currency: 'TWD',
    rssPath: '/rss-tw.xml',
    rssTitle: '時猫觀象 TOKINEKO — 每日干支與八字紫微專欄 (RSS)',
  },
  'ja-JP': {
    prefix: '/ja',
    htmlLang: 'ja',
    contentLang: 'ja-JP',
    ogLocale: 'ja_JP',
    hreflangCodes: ['ja', 'ja-JP'],
    homeLabel: 'ホーム',
    brand: '時猫観象',
    siteName: '時猫観象 TOKINEKO',
    currency: 'JPY',
    rssPath: '/rss-jp.xml',
    rssTitle: '時猫観象 TOKINEKO — 四柱推命 × 紫微斗数コラム (RSS)',
  },
};

export const TOOL_PATHS = ['/ziwei', '/palm', '/compatibility', '/liuyao', '/explore', '/floor-plan', '/daily', '/about'] as const;
export type ToolPath = (typeof TOOL_PATHS)[number];

function esc(str: string): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Localized path: '/ziwei' -> '/zh-TW/ziwei'; home '/' -> '/zh-TW' */
export function localizedPath(lang: SeoLang, p: string): string {
  const prefix = LOCALE_META[lang].prefix;
  if (p === '/') return prefix || '/';
  return `${prefix}${p}`;
}

/**
 * Full cross-region hreflang cluster for Google (incl. Yahoo! JAPAN) and Bing (incl. Yahoo! Taiwan).
 * Includes both script-level (zh-Hans, zh-Hant, ja) and region-level (zh-CN, zh-TW, zh-HK, ja-JP) tags.
 */
export function hreflangCluster(baseUrl: string, p: string): { lang: string; href: string }[] {
  const entries: { lang: string; href: string }[] = [];
  for (const l of SEO_LANGS) {
    const href = `${baseUrl}${localizedPath(l, p)}`;
    for (const code of LOCALE_META[l].hreflangCodes) {
      entries.push({ lang: code, href });
    }
  }
  entries.push({ lang: 'x-default', href: `${baseUrl}${localizedPath('zh-CN', p)}` });
  return entries;
}

/** Self-referencing hreflang tags for single-language articles */
export function singleLangHreflangs(lang: SeoLang, canonicalUrl: string): { lang: string; href: string }[] {
  return [
    ...LOCALE_META[lang].hreflangCodes.map((code) => ({ lang: code, href: canonicalUrl })),
    { lang: 'x-default', href: canonicalUrl },
  ];
}

/** Localized RSS feed auto-discovery metadata */
export function rssAlternateLink(baseUrl: string, lang: SeoLang): { title: string; href: string } {
  const meta = LOCALE_META[lang];
  return { title: meta.rssTitle, href: `${baseUrl}${meta.rssPath}` };
}

interface Faq {
  q: string;
  a: string;
}

interface DailyCtx {
  ganZhi: string;
  lunar: string;
  yi: string;
  ji: string;
}

interface PageCopy {
  title: string;
  description: string;
  keywords: string;
  crumb: string;
  h1: string;
  lead: string;
  sections: { h2: string; p: string }[];
  faqs: Faq[];
  links: [string, string][];
}

type CopyBuilder = (ctx: DailyCtx) => PageCopy;

const NAV_LABELS: Record<SeoLang, Record<string, string>> = {
  'zh-CN': {
    '/': '免费真太阳时八字排盘',
    '/ziwei': '紫微斗数十二宫命盘',
    '/palm': 'AI 手相初诊',
    '/compatibility': '双人合盘测算',
    '/floor-plan': '户型风水',
    '/explore': '其他工具',
    '/liuyao': '六爻起卦',
    '/daily': '今日干支灵签',
    '/articles': '观象专栏',
    '/about': '关于时猫观象',
  },
  'zh-TW': {
    '/': '免費真太陽時八字排盤',
    '/ziwei': '紫微斗數十二宮命盤',
    '/palm': 'AI 手相初診',
    '/compatibility': '雙人合盤測算',
    '/floor-plan': '戶型風水',
    '/explore': '其他工具',
    '/liuyao': '六爻起卦',
    '/daily': '今日干支靈籤',
    '/articles': '觀象專欄',
    '/about': '關於時猫觀象',
  },
  'ja-JP': {
    '/': '無料・真太陽時 四柱推命命盤',
    '/ziwei': '紫微斗数 十二宮命盤',
    '/palm': 'AI 手相鑑定',
    '/compatibility': '二人の相性診断',
    '/floor-plan': '間取り風水',
    '/explore': 'その他のツール',
    '/liuyao': '六爻占い',
    '/daily': '今日の干支おみくじ',
    '/articles': '観象コラム',
    '/about': '時猫観象について',
  },
};

function navLinks(lang: SeoLang, paths: string[]): [string, string][] {
  return paths.map((p) => [p, NAV_LABELS[lang][p]] as [string, string]);
}

const TOOL_COPY: Record<ToolPath, Record<SeoLang, CopyBuilder>> = {
  '/ziwei': {
    'zh-CN': () => ({
      title: '免费紫微斗数排盘 · 十二宫三方四正与生年四化｜时猫观象',
      description:
        '按真太阳时排出紫微斗数十二宫命盘，点击宫位查看三方四正与生年四化，切换本命、大限和流年。登录后保留 7 天排盘记录。',
      keywords: '紫微斗数排盘,免费紫微斗数,紫微命盘,紫微十二宫,三方四正,生年四化,大限流年,真太阳时紫微,时猫观象',
      crumb: '紫微命盘',
      h1: '免费紫微斗数排盘 · 十二宫三方四正与生年四化',
      lead: '依真太阳时精准定盘，呈现传统四乘四十二宫方盘、三方四正飞线联动、生年四化落宫以及本命 / 大限 / 流年三层切换。在浏览器中计算，登录后保留 7 天排盘记录。',
      sections: [
        {
          h2: '为什么紫微斗数要用真太阳时定盘？',
          p: '紫微斗数以出生时辰安命宫，时辰一旦偏移，整张十二宫会整体移动一格。时猫观象依出生城市经度与均时差自动换算真太阳时，并处理 1986–1991 年夏令时，避免命宫错位。',
        },
        {
          h2: '命盘可以看到哪些内容？',
          p: '十四主星与辅星落宫、命宫身宫、三方四正互动、生年四化（化禄、化权、化科、化忌），以及大限与流年的宫位切换，点击任意宫位即可查看白话释义与古籍出处。',
        },
      ],
      faqs: [
        {
          q: '紫微斗数排盘是免费的吗？',
          a: '是的，紫微斗数十二宫排盘、三方四正联动与生年四化均可免费使用，无须注册。',
        },
        {
          q: '不知道准确出生时辰可以排紫微吗？',
          a: '紫微斗数高度依赖时辰。若不确定，可先用八字三柱了解五行底色，再透过预约「反推定盘」，以人生重要事件校准真实时辰。',
        },
        {
          q: '我的生辰资料会被保存吗？',
          a: birthPrivacy['zh-CN'],
        },
      ],
      links: navLinks('zh-CN', ['/', '/compatibility', '/daily', '/articles']),
    }),
    'zh-TW': () => ({
      title: '免費紫微斗數排盤 · 十二宮三方四正與生年四化｜時猫觀象',
      description:
        '依真太陽時排出紫微斗數十二宮命盤，點選宮位查看三方四正與生年四化，切換本命、大限和流年。登入後保留 7 天排盤紀錄。',
      keywords: '紫微斗數排盤,免費紫微斗數,紫微命盤,紫微斗數線上排盤,紫微十二宮,三方四正,生年四化,大限流年,真太陽時,時猫觀象',
      crumb: '紫微命盤',
      h1: '免費紫微斗數排盤 · 十二宮三方四正與生年四化',
      lead: '依真太陽時精準定盤，呈現傳統四乘四十二宮方盤、三方四正飛線連動、生年四化落宮以及本命 / 大限 / 流年三層切換。在瀏覽器中計算，登入後保留 7 天排盤紀錄。',
      sections: [
        {
          h2: '為什麼紫微斗數要用真太陽時定盤？',
          p: '紫微斗數以出生時辰安命宮，時辰一旦偏移，整張十二宮會整體移動一格。時猫觀象依出生城市經度與均時差自動換算真太陽時，台灣、港澳、大陸與日本城市皆可精準校準。',
        },
        {
          h2: '命盤可以看到哪些內容？',
          p: '十四主星與輔星落宮、命宮身宮、三方四正互動、生年四化（化祿、化權、化科、化忌），以及大限與流年的宮位切換，點選任一宮位即可查看白話釋義與古籍出處。',
        },
      ],
      faqs: [
        {
          q: '紫微斗數排盤是免費的嗎？',
          a: '是的，紫微斗數十二宮排盤、三方四正連動與生年四化皆可免費使用，無須註冊。',
        },
        {
          q: '不知道準確出生時辰可以排紫微嗎？',
          a: '紫微斗數高度依賴時辰。若不確定，可先用八字三柱了解五行底色，再透過預約「反推定盤」，以人生重要事件校準真實時辰。',
        },
        {
          q: '我的生辰資料會被保存嗎？',
          a: birthPrivacy['zh-TW'],
        },
      ],
      links: navLinks('zh-TW', ['/', '/compatibility', '/daily', '/articles']),
    }),
    'ja-JP': () => ({
      title: '紫微斗数 無料命盤作成 · 十二宮・三方四正・生年四化｜時猫観象',
      description:
        '真太陽時で紫微斗数の十二宮を作成。三方四正と生年四化を確認し、大限・流年を切り替えられます。ログイン時の履歴は7日間保存されます。',
      keywords: '紫微斗数,紫微斗数 無料,紫微斗数 命盤,紫微斗数 占い,十二宮,三方四正,四化,真太陽時,時猫観象',
      crumb: '紫微斗数命盤',
      h1: '紫微斗数 無料命盤 · 十二宮・三方四正・生年四化',
      lead: '真太陽時で正確に命盤を作成し、伝統的な四×四の十二宮盤、三方四正の連動表示、生年四化、本命・大限・流年の三層切り替えに対応。ブラウザで計算し、ログイン中は履歴を7日間保存します。',
      sections: [
        {
          h2: 'なぜ紫微斗数に真太陽時が必要なのか',
          p: '紫微斗数は出生時刻で命宮を決めるため、時刻がずれると十二宮全体が一つずれてしまいます。時猫観象は出生地の経度と均時差から真太陽時を自動補正します（日本の主要都市にも対応）。',
        },
        {
          h2: '命盤でわかること',
          p: '十四主星と補星の配置、命宮・身宮、三方四正の関係、生年四化（化禄・化権・化科・化忌）、大限・流年の切り替え。各宮をタップすると、やさしい解説と古典の出典を表示します。',
        },
      ],
      faqs: [
        {
          q: '紫微斗数の命盤作成は無料ですか？',
          a: 'はい。十二宮命盤、三方四正の連動表示、生年四化はすべて無料・登録不要でご利用いただけます。',
        },
        {
          q: '出生時刻がわからなくても使えますか？',
          a: '紫微斗数は時刻の影響が大きいため、まずは四柱推命の三柱（年・月・日）で五行バランスを確認し、必要に応じて人生の出来事から時刻を推定する鑑定をご予約ください。',
        },
        {
          q: '入力した生年月日は保存されますか？',
          a: birthPrivacy['ja-JP'],
        },
      ],
      links: navLinks('ja-JP', ['/', '/compatibility', '/daily', '/articles']),
    }),
  },

  '/palm': {
    'zh-CN': () => ({
      title: 'AI 手相初诊 · 宋式宣纸《手相初诊报告》与掌纹解析｜时猫观象',
      description:
        '预览真实宋式宣纸《手相初诊报告》示例，凭解锁码自助上传左右手掌照片，即时辨识五行掌形、生命线、智慧线、感情线、事业线与特色吉纹。',
      keywords: '手相分析,AI看手相,在线看手相,手相初诊报告,生命线感情线事业线,五行掌形,麻衣相法,时猫观象',
      crumb: '手相初诊',
      h1: 'AI 手相初诊 · 宋式宣纸《手相初诊报告》',
      lead: '先浏览真实宋式宣纸手相初诊报告示例，取得解锁码后即可自助上传手掌照片，即时解析五行掌形、四大主线与掌丘吉纹。',
      sections: [
        {
          h2: '手相报告会分析哪些内容？',
          p: '五行掌形（金木水火土）、生命线、智慧线、感情线、事业线四大主线，以及掌丘与特色吉纹，并以宋式宣纸版式生成可保存的报告。',
        },
      ],
      faqs: [
        {
          q: '上传的掌照如何处理？',
          a: '分析时掌照会发送给通义千问（Qwen），供应商留存说明见隐私政策。',
        },
        {
          q: '手相初诊报告多少钱？',
          a: '手相初诊报告需凭解锁码使用，单次购买，不含人工咨询。',
        },
        {
          q: '要拍左手还是右手？',
          a: '建议左右手各拍一张，光线均匀、掌心完全展开，可同时参照先天与后天掌纹。',
        },
      ],
      links: navLinks('zh-CN', ['/', '/ziwei', '/compatibility', '/articles']),
    }),
    'zh-TW': () => ({
      title: 'AI 手相初診 · 宋式宣紙《手相初診報告》與掌紋解析｜時猫觀象',
      description:
        '預覽真實宋式宣紙《手相初診報告》範例，憑解鎖碼自助上傳左右手掌照片，即時辨識五行掌形、生命線、智慧線、感情線、事業線與特色吉紋。',
      keywords: '手相分析,AI看手相,線上看手相,手相初診報告,生命線感情線事業線,五行掌形,麻衣相法,時猫觀象',
      crumb: '手相初診',
      h1: 'AI 手相初診 · 宋式宣紙《手相初診報告》',
      lead: '先瀏覽真實宋式宣紙手相初診報告範例，取得解鎖碼後即可自助上傳手掌照片，即時解析五行掌形、四大主線與掌丘吉紋。',
      sections: [
        {
          h2: '手相報告會分析哪些內容？',
          p: '五行掌形（金木水火土）、生命線、智慧線、感情線、事業線四大主線，以及掌丘與特色吉紋，並以宋式宣紙版式產生可保存的報告。',
        },
      ],
      faqs: [
        {
          q: '上傳的掌照如何處理？',
          a: '分析時掌照會傳送給通義千問（Qwen），供應商留存說明見隱私政策。',
        },
        {
          q: '手相初診報告如何收費？',
          a: '手相初診報告需憑解鎖碼使用，單次購買，不含人工諮詢。',
        },
        {
          q: '要拍左手還是右手？',
          a: '建議左右手各拍一張，光線均勻、掌心完全展開，可同時參照先天與後天掌紋。',
        },
      ],
      links: navLinks('zh-TW', ['/', '/ziwei', '/compatibility', '/articles']),
    }),
    'ja-JP': () => ({
      title: 'AI 手相鑑定 · 宋式和紙風《手相初診レポート》｜時猫観象',
      description:
        '宋式和紙風《手相初診レポート》のサンプルを公開。解除コードで左右の手のひら写真をアップロードすると、五行の手型・生命線・頭脳線・感情線・運命線と吉紋を即時に解析します。',
      keywords: '手相,手相占い,AI 手相,手相 鑑定,生命線,感情線,運命線,五行 手型,時猫観象',
      crumb: '手相鑑定',
      h1: 'AI 手相鑑定 · 宋式《手相初診レポート》',
      lead: 'まずはレポートのサンプルをご覧ください。解除コード取得後、手のひらの写真をアップロードするだけで五行の手型と四大主線、丘や吉紋を解析します。',
      sections: [
        {
          h2: 'レポートでわかること',
          p: '五行の手型（金・木・水・火・土）、生命線・頭脳線・感情線・運命線の四大主線、各丘と特徴的な吉紋を、宋式の和紙風デザインで保存できるレポートにまとめます。',
        },
      ],
      faqs: [
        {
          q: '写真はどのように処理されますか？',
          a: '解析時に Qwen に送信します。詳細はプライバシーポリシーをご覧ください。',
        },
        {
          q: '料金はかかりますか？',
          a: '手相初診レポートは解除コードでご利用いただけます。単発購入で、個別相談は含みません。',
        },
        {
          q: '左右どちらの手を撮ればよいですか？',
          a: '左右それぞれ1枚ずつ、明るい場所で手のひらをしっかり開いて撮影することをおすすめします。',
        },
      ],
      links: navLinks('ja-JP', ['/', '/ziwei', '/compatibility', '/articles']),
    }),
  },

  '/compatibility': {
    'zh-CN': () => ({
      title: '双人合盘 · 八字合婚与紫微斗数情侣契合度测算｜时猫观象',
      description:
        '双人合盘支持情侣、暧昧、夫妻、朋友、家人和事业合伙六种关系。速览免费，完整报告需付费解锁。输入双方出生日期与城市，查看五行互补、日主生克与紫微夫妻宫互动。',
      keywords: '双人合盘,八字合婚,紫微斗数合盘,情侣契合度,合盘速览,姻缘配对,五行互补,时猫观象',
      crumb: '双人合盘',
      h1: '双人合盘 · 八字 × 紫微斗数契合度测算',
      lead: '支持情侣恋爱、暧昧观察、婚姻伴侣、朋友、家人与商业合伙关系，结合真太阳时五行互补、日主生克与紫微夫妻宫能量给出温柔解析。在浏览器中计算，登录后保留 7 天排盘记录。',
      sections: [
        {
          h2: '合盘从哪些角度分析？',
          p: '双方五行是否互补、日主之间的生克关系、紫微斗数夫妻宫的星曜互动，以及相处节奏与沟通方式，最后给出具体可行的相处建议。',
        },
      ],
      faqs: [
        {
          q: '双人合盘可以测哪些关系？',
          a: '支持情侣恋爱、暧昧观察、婚姻伴侣、朋友、家人以及商业合伙六种关系维度。',
        },
        {
          q: '合盘分数低代表不适合吗？',
          a: '不代表。合盘呈现的是能量互动与磨合重点，帮助双方理解差异、找到舒服的相处方式，而非判定好坏。',
        },
        {
          q: '需要双方的准确出生时辰吗？',
          a: '有准确时辰最佳；若不确定，仍可依年月日三柱分析五行互补与日主关系。',
        },
      ],
      links: navLinks('zh-CN', ['/', '/ziwei', '/daily', '/articles']),
    }),
    'zh-TW': () => ({
      title: '雙人合盤 · 八字合婚與紫微斗數情侶契合度測算｜時猫觀象',
      description:
        '雙人合盤支援情侶、曖昧、夫妻、朋友、家人與事業合夥六種關係。速覽免費，完整報告需付費解鎖。輸入雙方出生日期與城市，查看五行互補、日主生剋與紫微夫妻宮互動。',
      keywords: '雙人合盤,八字合婚,紫微斗數合盤,情侶契合度,合盤速覽,姻緣配對,五行互補,時猫觀象',
      crumb: '雙人合盤',
      h1: '雙人合盤 · 八字 × 紫微斗數契合度測算',
      lead: '支援情侶戀愛、曖昧觀察、婚姻伴侶、朋友、家人與事業合夥關係，結合真太陽時五行互補、日主生剋與紫微夫妻宮能量給出溫柔解析。在瀏覽器中計算，登入後保留 7 天排盤紀錄。',
      sections: [
        {
          h2: '合盤從哪些角度分析？',
          p: '雙方五行是否互補、日主之間的生剋關係、紫微斗數夫妻宮的星曜互動，以及相處節奏與溝通方式，最後給出具體可行的相處建議。',
        },
      ],
      faqs: [
        {
          q: '雙人合盤可以測哪些關係？',
          a: '支援情侶戀愛、曖昧觀察、婚姻伴侶、朋友、家人以及事業合夥六種關係面向。',
        },
        {
          q: '合盤分數低代表不適合嗎？',
          a: '不代表。合盤呈現的是能量互動與磨合重點，幫助雙方理解差異、找到舒服的相處方式，而非判定好壞。',
        },
        {
          q: '需要雙方的準確出生時辰嗎？',
          a: '有準確時辰最佳；若不確定，仍可依年月日三柱分析五行互補與日主關係。',
        },
      ],
      links: navLinks('zh-TW', ['/', '/ziwei', '/daily', '/articles']),
    }),
    'ja-JP': () => ({
      title: '相性診断 · 四柱推命 × 紫微斗数で二人の相性を占う｜時猫観象',
      description:
        '二人の生年月日と出生地を入力するだけで、真太陽時に基づく四柱推命の五行バランス・日干の相生相剋と、紫微斗数の夫妻宮から相性を診断。概要は無料、詳細レポートは有料です。恋人・片思い・夫婦・友人・家族・ビジネスパートナーに対応。',
      keywords: '相性診断,相性占い,四柱推命 相性,紫微斗数 相性,生年月日 相性,恋愛 相性,時猫観象',
      crumb: '相性診断',
      h1: '相性診断 · 四柱推命 × 紫微斗数',
      lead: '恋人・片思い・夫婦・友人・家族・ビジネスパートナーの6つの関係に対応。真太陽時に基づく五行の補い合い、日干の相生相剋、紫微斗数の夫妻宮から、二人の関係をやさしく読み解きます。ブラウザで計算し、ログイン中は履歴を7日間保存します。',
      sections: [
        {
          h2: '相性診断でわかること',
          p: '五行の補完関係、日干どうしの相生・相剋、紫微斗数の夫妻宮の星の組み合わせ、コミュニケーションのリズムなどから、二人が心地よく過ごすための具体的なヒントをお届けします。',
        },
      ],
      faqs: [
        {
          q: 'どんな関係の相性を診断できますか？',
          a: '恋人、片思い・気になる相手、夫婦、友人、家族、ビジネスパートナーの6種類に対応しています。',
        },
        {
          q: 'スコアが低いと相性が悪いということですか？',
          a: 'いいえ。診断はお互いの違いや歩み寄りのポイントを示すもので、良し悪しを決めつけるものではありません。',
        },
        {
          q: '二人とも出生時刻が必要ですか？',
          a: '時刻がわかると精度が上がりますが、不明な場合でも年・月・日の三柱で五行と日干の関係を診断できます。',
        },
      ],
      links: navLinks('ja-JP', ['/', '/ziwei', '/daily', '/articles']),
    }),
  },

  '/floor-plan': {
    'zh-CN': () => ({
      title: '户型风水 · 九宫｜时猫观象', crumb: '户型风水', h1: '户型风水',
      description: '查看户型拍摄示例，沿住宅外墙描点，核对九宫方位和各格覆盖率。', lead: '查看户型拍摄示例，沿住宅外墙描点，核对九宫方位和各格覆盖率。', keywords: '户型风水,九宮',
      sections: [], faqs: [], links: navLinks('zh-CN', ['/explore', '/palm', '/liuyao']),
    }),
    'zh-TW': () => ({
      title: '戶型風水 · 九宮｜時猫觀象', crumb: '戶型風水', h1: '戶型風水',
      description: '查看戶型拍攝示例，沿住宅外牆描點，核對九宮方位和各格覆蓋率。', lead: '查看戶型拍攝示例，沿住宅外牆描點，核對九宮方位和各格覆蓋率。', keywords: '戶型風水,九宮',
      sections: [], faqs: [], links: navLinks('zh-TW', ['/explore', '/palm', '/liuyao']),
    }),
    'ja-JP': () => ({
      title: '間取り風水 · 九宮｜時猫観象', crumb: '間取り風水', h1: '間取り風水',
      description: '撮影例を見て、間取りの輪郭を指定し、九宮ごとの方位と面積比を確認できます。', lead: '撮影例を見て、間取りの輪郭を指定し、九宮ごとの方位と面積比を確認できます。', keywords: '間取り風水,九宮',
      sections: [], faqs: [], links: navLinks('ja-JP', ['/explore', '/palm', '/liuyao']),
    }),
  },
  '/explore': {
    'zh-CN': () => ({
      title: '其他工具 · 手相、六爻与命理百科查询｜时猫观象', crumb: '其他工具', h1: '其他工具',
      description: '查找手相、六爻和每日抽签，查询五行、十神与地支藏干，搜索命理百科。', lead: '查找手相、六爻和每日抽签，查询五行、十神与地支藏干，搜索命理百科。', keywords: '手相,六爻,五行',
      sections: [], faqs: [], links: navLinks('zh-CN', ['/floor-plan', '/palm', '/liuyao', '/daily', '/articles']),
    }),
    'zh-TW': () => ({
      title: '其他工具 · 手相、六爻與命理百科查詢｜時猫觀象', crumb: '其他工具', h1: '其他工具',
      description: '查找手相、六爻和每日抽籤，查詢五行、十神與地支藏干，搜尋命理百科。', lead: '查找手相、六爻和每日抽籤，查詢五行、十神與地支藏干，搜尋命理百科。', keywords: '手相,六爻,五行',
      sections: [], faqs: [], links: navLinks('zh-TW', ['/floor-plan', '/palm', '/liuyao', '/daily', '/articles']),
    }),
    'ja-JP': () => ({
      title: 'その他のツール · 手相・六爻と用語検索｜時猫観象', crumb: 'その他のツール', h1: 'その他のツール',
      description: '手相・六爻・おみくじを選び、五行・通変星・蔵干や命理用語を調べられます。', lead: '手相・六爻・おみくじを選び、五行・通変星・蔵干や命理用語を調べられます。', keywords: '手相,六爻,五行',
      sections: [], faqs: [], links: navLinks('ja-JP', ['/floor-plan', '/palm', '/liuyao', '/daily', '/articles']),
    }),
  },
  '/liuyao': {
    'zh-CN': () => ({
      title: '六爻起卦 · 纳甲｜时猫观象', crumb: '六爻起卦', h1: '六爻起卦',
      description: '掷三枚铜钱或手动录入六爻，查看本卦、动爻、变卦与纳甲详盘。', lead: '掷三枚铜钱或手动录入六爻，查看本卦、动爻、变卦与纳甲详盘。', keywords: '六爻起卦,六爻,本卦',
      sections: [{ h2: '如何记录铜钱？', p: '字面为三，月面为二。每次相加得六至九，从初爻往上记，六和九为动爻。' }], faqs: [],
      links: navLinks('zh-CN', ['/', '/daily', '/articles']),
    }),
    'zh-TW': () => ({
      title: '六爻起卦 · 納甲｜時猫觀象', crumb: '六爻起卦', h1: '六爻起卦',
      description: '擲三枚銅錢或手動錄入六爻，查看本卦、動爻、變卦與納甲詳盤。', lead: '擲三枚銅錢或手動錄入六爻，查看本卦、動爻、變卦與納甲詳盤。', keywords: '六爻起卦,六爻,本卦',
      sections: [{ h2: '如何記錄銅錢？', p: '字面為三，月面為二。每次相加得六至九，從初爻往上記，六和九為動爻。' }], faqs: [],
      links: navLinks('zh-TW', ['/', '/daily', '/articles']),
    }),
    'ja-JP': () => ({
      title: '六爻占い · 納甲｜時猫観象', crumb: '六爻占い', h1: '六爻占い',
      description: '三枚の銭を投げるか、六爻を手入力して、本卦・変爻・之卦と納甲を確認できます。', lead: '三枚の銭を投げるか、六爻を手入力して、本卦・変爻・之卦と納甲を確認できます。', keywords: '六爻占い,六爻,本卦',
      sections: [{ h2: '銭の数え方は？', p: '文字を3、月を2として合計し、下から順に記録します。6と9が変爻です。' }], faqs: [],
      links: navLinks('ja-JP', ['/', '/daily', '/articles']),
    }),
  },
  '/daily': {
    'zh-CN': (d) => ({
      title: '每日观象灵签 · 今日干支运势抽签与黄历宜忌｜时猫观象',
      description: `今日${d.ganZhi}（${d.lunar}），宜${d.yi}。静心摇一支宋式观象灵签，查看今日真实天干地支、五行纳音与温柔行动指引。`,
      keywords: '每日抽签,观象灵签,今日运势,今日干支,黄历宜忌,每日一签,在线抽签,时猫观象',
      crumb: '每日抽签',
      h1: '每日观象灵签 · 今日干支运势',
      lead: `今日干支：${d.ganZhi}（${d.lunar}）。今日宜：${d.yi}｜今日忌：${d.ji}。`,
      sections: [
        {
          h2: '观象灵签怎么用？',
          p: '静心想一件今天最在意的事，摇出一支宋式灵签，结合当日真实干支与五行纳音，给出简短的行动指引。签图可一键生成海报分享。',
        },
      ],
      faqs: [
        {
          q: '每天可以抽几次？',
          a: '建议每天就一件事抽一支签，以当天第一支签为准，心诚则灵。',
        },
        {
          q: '今日宜忌从哪里来？',
          a: '依传统黄历与当日真实天干地支推算，每天自动更新。',
        },
      ],
      links: navLinks('zh-CN', ['/', '/ziwei', '/compatibility', '/articles']),
    }),
    'zh-TW': (d) => ({
      title: '每日觀象靈籤 · 今日干支運勢抽籤與黃曆宜忌｜時猫觀象',
      description: `今日${d.ganZhi}（${d.lunar}），宜${d.yi}。靜心搖一支宋式觀象靈籤，查看今日真實天干地支、五行納音與溫柔行動指引。`,
      keywords: '每日抽籤,線上抽籤,觀象靈籤,今日運勢,今日干支,黃曆宜忌,農民曆,每日一籤,時猫觀象',
      crumb: '每日抽籤',
      h1: '每日觀象靈籤 · 今日干支運勢',
      lead: `今日干支：${d.ganZhi}（${d.lunar}）。今日宜：${d.yi}｜今日忌：${d.ji}。`,
      sections: [
        {
          h2: '觀象靈籤怎麼用？',
          p: '靜心想一件今天最在意的事，搖出一支宋式靈籤，結合當日真實干支與五行納音，給出簡短的行動指引。籤圖可一鍵產生海報分享。',
        },
      ],
      faqs: [
        {
          q: '每天可以抽幾次？',
          a: '建議每天就一件事抽一支籤，以當天第一支籤為準。',
        },
        {
          q: '今日宜忌從哪裡來？',
          a: '依傳統黃曆（農民曆）與當日真實天干地支推算，每天自動更新。',
        },
      ],
      links: navLinks('zh-TW', ['/', '/ziwei', '/compatibility', '/articles']),
    }),
    'ja-JP': (d) => ({
      title: '今日の運勢おみくじ · 干支と暦の吉凶（宜忌）｜時猫観象',
      description: `今日は${d.ganZhi}（旧暦${d.lunar.replace(/^农历/, '')}）。宋式の観象おみくじを一本引いて、今日の干支・五行納音とやさしい行動のヒントを確認しましょう。`,
      keywords: '今日の運勢,おみくじ,無料 おみくじ,今日の干支,暦 吉凶,毎日占い,時猫観象',
      crumb: '今日のおみくじ',
      h1: '今日の観象おみくじ · 干支で読む毎日の運勢',
      lead: `今日の干支：${d.ganZhi}（旧暦${d.lunar.replace(/^农历/, '')}）。`,
      sections: [
        {
          h2: '観象おみくじの使い方',
          p: '今日いちばん気になることを一つ思い浮かべて、宋式のおみくじを一本引きます。当日の干支と五行納音から短い行動のヒントをお届けし、結果は画像として保存・シェアできます。',
        },
      ],
      faqs: [
        {
          q: '一日に何回引けますか？',
          a: '一つの願いごとにつき一日一本、最初に引いたおみくじを大切にすることをおすすめします。',
        },
        {
          q: '宜忌（吉凶）は何をもとにしていますか？',
          a: '伝統的な暦と当日の干支から算出しており、毎日自動で更新されます。',
        },
      ],
      links: navLinks('ja-JP', ['/', '/ziwei', '/compatibility', '/articles']),
    }),
  },

  '/about': {
    'zh-CN': () => ({
      title: '关于时猫观象 · 真太阳时八字与紫微斗数排盘说明｜TOKINEKO',
      description:
        '了解时猫观象（TOKINEKO）的真太阳时经度校准原理、八字 × 紫微双系统合参方法论、隐私保护与一对一定盘咨询服务。',
      keywords: '时猫观象,TOKINEKO,真太阳时,八字紫微合参,命理排盘',
      crumb: '关于我们',
      h1: '关于时猫观象 TOKINEKO',
      lead: '融合子平八字与紫微斗数双系统合参，内置全球城市经度真太阳时校准。排盘在浏览器中完成，登录后保留 7 天排盘记录。',
      sections: [
        {
          h2: '我们的理念',
          p: '命理是认识自己的工具，而非宿命的判决。时猫观象以白话、温柔与理性的方式解读命盘，帮助你看清自己的节奏与选择。',
        },
      ],
      faqs: [],
      links: navLinks('zh-CN', ['/', '/ziwei', '/compatibility', '/articles']),
    }),
    'zh-TW': () => ({
      title: '關於時猫觀象 · 真太陽時八字與紫微斗數排盤說明｜TOKINEKO',
      description:
        '了解時猫觀象（TOKINEKO）的真太陽時經度校準原理、八字 × 紫微雙系統合參方法論、隱私保護與一對一定盤諮詢服務。',
      keywords: '時猫觀象,TOKINEKO,真太陽時,八字紫微合參,命理排盤',
      crumb: '關於我們',
      h1: '關於時猫觀象 TOKINEKO',
      lead: '融合子平八字與紫微斗數雙系統合參，內建全球城市經度真太陽時校準。排盤在瀏覽器中完成，登入後保留 7 天排盤紀錄。',
      sections: [
        {
          h2: '我們的理念',
          p: '命理是認識自己的工具，而非宿命的判決。時猫觀象以白話、溫柔與理性的方式解讀命盤，幫助你看清自己的節奏與選擇。',
        },
      ],
      faqs: [],
      links: navLinks('zh-TW', ['/', '/ziwei', '/compatibility', '/articles']),
    }),
    'ja-JP': () => ({
      title: '時猫観象について · 真太陽時による四柱推命と紫微斗数｜TOKINEKO',
      description:
        '時猫観象（TOKINEKO）の真太陽時補正の仕組み、四柱推命 × 紫微斗数の併用による読み解き方、プライバシー保護と個別鑑定サービスについてご紹介します。',
      keywords: '時猫観象,TOKINEKO,真太陽時,四柱推命,紫微斗数',
      crumb: '時猫観象について',
      h1: '時猫観象 TOKINEKO について',
      lead: '子平四柱推命と紫微斗数を組み合わせ、世界の都市の経度から真太陽時を補正。ブラウザで計算し、ログイン中は履歴を7日間保存します。',
      sections: [
        {
          h2: '私たちの考え方',
          p: '命理は運命を決めつけるものではなく、自分を知るための道具です。時猫観象はやさしく理性的な言葉で命盤を読み解き、あなた自身のリズムと選択を照らします。',
        },
      ],
      faqs: [],
      links: navLinks('ja-JP', ['/', '/ziwei', '/compatibility', '/articles']),
    }),
  },
};

function getDailyCtx(): DailyCtx {
  const now = new Date();
  // Use Asia/Shanghai calendar date so the server's timezone does not shift the day
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const y = Number(parts.find((p) => p.type === 'year')?.value) || now.getFullYear();
  const m = Number(parts.find((p) => p.type === 'month')?.value) || now.getMonth() + 1;
  const d = Number(parts.find((p) => p.type === 'day')?.value) || now.getDate();
  const lunar = Solar.fromYmd(y, m, d).getLunar();
  return {
    ganZhi: `${lunar.getYearInGanZhi()}年 ${lunar.getMonthInGanZhi()}月 ${lunar.getDayInGanZhi()}日`,
    lunar: `农历${lunar.getMonthInChinese()}月${lunar.getDayInChinese()}`,
    yi: (lunar.getDayYi() || []).slice(0, 5).join('、') || '静心修身',
    ji: (lunar.getDayJi() || []).slice(0, 5).join('、') || '急躁冲动',
  };
}

function renderBody(baseUrl: string, lang: SeoLang, copy: PageCopy, crumbs: [string, string][]): string {
  const faqHeading = lang === 'ja-JP' ? 'よくある質問' : lang === 'zh-TW' ? '常見問題' : '常见问题';
  const crumbHtml = crumbs
    .map(([href, label]) => (href ? `<a href="${esc(baseUrl + href)}">${esc(label)}</a>` : esc(label)))
    .join(' / ');
  const sectionsHtml = copy.sections.map((s) => `<section><h2>${esc(s.h2)}</h2><p>${esc(s.p)}</p></section>`).join('');
  const faqHtml = copy.faqs.length
    ? `<section><h2>${faqHeading}</h2>${copy.faqs
        .map((f) => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`)
        .join('')}</section>`
    : '';
  const linksHtml = copy.links
    .map(([p, label]) => `<a href="${esc(baseUrl + localizedPath(lang, p))}">${esc(label)}</a>`)
    .join(' · ');
  return `<main style="max-width:760px;margin:0 auto;padding:32px 20px;color:#1E1D1B"><nav>${crumbHtml}</nav><h1>${esc(copy.h1)}</h1><p>${esc(copy.lead)}</p>${sectionsHtml}${faqHtml}<p>${linksHtml}</p></main>`;
}

function faqJsonLd(faqs: Faq[]): Record<string, unknown> | null {
  if (!faqs.length) return null;
  return {
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };
}

/** Returns localized SEO for a tool page, or null if path is not a tool page. */
export function buildToolPageSeo(cleanPath: string, lang: SeoLang, baseUrl: string, settings?: Partial<SiteSettings>): LocalizedSeoResult | null {
  if (!(TOOL_PATHS as readonly string[]).includes(cleanPath)) return null;
  const toolPath = cleanPath as ToolPath;
  const meta = LOCALE_META[lang];
  const copy = TOOL_COPY[toolPath][lang](toolPath === '/daily' ? getDailyCtx() : ({} as DailyCtx));
  const canonicalUrl = `${baseUrl}${localizedPath(lang, toolPath)}`;
  const homeUrl = `${baseUrl}${localizedPath(lang, '/')}`;

  let mainEntity: Record<string, unknown>;
  if (toolPath === '/palm') {
    // A price is public only when the same approved checkout is visible in the UI.
    const priceLabel = lang === 'zh-CN' ? settings?.pricePalmCn
      : lang === 'zh-TW' ? settings?.pricePalmTw : settings?.pricePalmJp;
    const prefix = lang === 'zh-TW' ? /^(?:NT\$|TWD)\s*/i
      : lang === 'ja-JP' ? /^(?:[¥￥]|JPY)\s*/i : /^(?:[¥￥]|CNY|RMB)\s*/i;
    const price = priceLabel?.trim().replace(prefix, '');
    const canBuy = Boolean(settings?.palmCheckoutUrl && settings.supportEmail);
    if (!canBuy) {
      copy.faqs[1].a = {
        'zh-CN': '可免费查看示例。个人报告需解锁码，当前未开放在线购买。',
        'zh-TW': '可免費查看範例。個人報告需解鎖碼，目前未開放線上購買。',
        'ja-JP': '見本は無料です。個人レポートには解除コードが必要です。現在オンライン購入はできません。',
      }[lang];
    }
    const validPrice = price && /^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(price)
      ? price.replaceAll(',', '') : '';
    mainEntity = {
      '@type': 'Service',
      name: copy.h1,
      url: canonicalUrl,
      description: copy.description,
      inLanguage: lang,
      provider: { '@type': 'Organization', name: meta.siteName, url: `${baseUrl}/` },
      ...(canBuy && Number(validPrice) > 0 ? {
        offers: { '@type': 'Offer', price: validPrice, priceCurrency: meta.currency },
      } : {}),
    };
  } else if (toolPath === '/about') {
    mainEntity = { '@type': 'AboutPage', name: copy.h1, url: canonicalUrl, inLanguage: lang };
  } else if (toolPath === '/daily') {
    mainEntity = { '@type': 'WebPage', name: copy.h1, url: canonicalUrl, description: copy.description, inLanguage: lang };
  } else {
    mainEntity = {
      '@type': 'WebApplication',
      name: copy.h1,
      url: canonicalUrl,
      description: copy.description,
      inLanguage: lang,
      applicationCategory: 'LifestyleApplication',
      operatingSystem: 'All',
      ...(toolPath === '/compatibility' ? {} : {
        offers: { '@type': 'Offer', price: '0', priceCurrency: meta.currency },
      }),
    };
  }

  const graph: Record<string, unknown>[] = [
    mainEntity,
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: meta.homeLabel, item: homeUrl },
        { '@type': 'ListItem', position: 2, name: copy.crumb, item: canonicalUrl },
      ],
    },
  ];
  const faq = faqJsonLd(copy.faqs);
  if (faq) graph.push(faq);

  return {
    title: copy.title,
    description: copy.description,
    keywords: copy.keywords,
    canonicalUrl,
    htmlLang: meta.htmlLang,
    ogLocale: meta.ogLocale,
    ogSiteName: meta.siteName,
    hreflangs: hreflangCluster(baseUrl, toolPath),
    rssFeed: rssAlternateLink(baseUrl, lang),
    jsonLd: { '@context': 'https://schema.org', '@graph': graph },
    rootHtml: renderBody(baseUrl, lang, copy, [
      [localizedPath(lang, '/'), meta.homeLabel],
      ['', copy.crumb],
    ]),
  };
}

/* ------------------------------------------------------------------ */
/* Home page localized keywords + JSON-LD                              */
/* ------------------------------------------------------------------ */

export const HOME_KEYWORDS: Record<SeoLang, string> = {
  'zh-CN': '八字排盘,免费八字排盘,在线八字排盘,紫微斗数排盘,真太阳时排盘,双人合盘,八字合婚,神煞查询,每日抽签,时猫观象,TOKINEKO',
  'zh-TW': '八字排盤,免費八字排盤,線上八字排盤,紫微斗數排盤,免費紫微斗數,真太陽時,雙人合盤,八字合婚,神煞查詢,每日抽籤,時猫觀象,TOKINEKO',
  'ja-JP': '四柱推命,四柱推命 無料,紫微斗数,紫微斗数 無料,命式 作成,真太陽時,相性診断,おみくじ,時猫観象,TOKINEKO',
};

const HOME_FAQ: Record<SeoLang, Faq[]> = {
  'zh-CN': [
    {
      q: '第一次用时猫观象免费八字排盘，要准备什么？',
      a: '先确认生日是公历还是农历，再填写出生地和当地钟表时间。在线八字排盘后，先核对日期和时辰，再从日柱上方的天干（日主）读起。',
    },
    {
      q: '什么是真太阳时排盘？为什么需要填写出生城市？',
      a: '真太阳时排盘会按出生地经度和当天的均时差校正时间。请选出生城市，填原始记录的时间，避免重复校正。若临近时辰交界，留意换算后时柱是否变化。',
    },
    {
      q: '如果不确定准确的出生时辰，还可以排盘吗？',
      a: '可以。使用免费八字排盘时选择时辰不确定，先看年、月、日三柱。紫微斗数排盘需要用时辰安命宫，建议查到出生记录后再看十二宫。',
    },
    {
      q: '八字排盘和紫微斗数有什么区别？为什么推荐合参？',
      a: '八字从干支和五行关系看整体，紫微斗数排盘则把生活主题分在十二宫。比如想了解工作习惯，可以对照八字中的十神与紫微官禄宫，再用实际经历核对。',
    },
    {
      q: '想了解八字合婚，双人合盘从哪里看起？',
      a: '征得对方同意后，在双人合盘中分别核对两人的生辰。读八字合婚结果时，可以从日支关系与五行互补谈起，聊聊遇到分歧时各自需要什么。单凭一处六合或相冲，无法判断婚姻好坏。',
    },
    {
      q: '神煞查询和每日抽签有什么区别？',
      a: '神煞查询看出生干支对应的传统意象，例如文昌常与读写相联。每日抽签看今日干支灵签，可以把签意写成一件今天能做的小事，晚上再回看感受。',
    },
    {
      q: '我的生辰资料会被保存吗？',
      a: birthPrivacy['zh-CN'],
    },
  ],
  'zh-TW': [
    {
      q: '什麼是真太陽時排盤？為什麼需要填寫出生城市？',
      a: '標準時間與各地實際太陽位置存在經度時差，再加上均時差，偏差可達數十分鐘甚至跨時辰。時猫觀象內建台灣、港澳、大陸、日本及海外主要城市經緯度，自動換算真太陽時，確保八字時柱與紫微命宮準確。',
    },
    {
      q: '八字排盤和紫微斗數有什麼不同？為什麼推薦合參？',
      a: '子平八字擅長看五行旺衰與十年大運的宏觀節奏；紫微斗數透過十二宮與十四主星、四化細膩呈現性格動機、人際關係與具體事件。兩者合參可以互相印證，既看大勢也看細節。',
    },
    {
      q: '如果不確定準確的出生時辰，還可以排盤嗎？',
      a: '可以先以年月日三柱了解五行底色；若需要精準紫微十二宮與流年四化，可預約「反推定盤」，結合過往重要人生節點核對真實時辰。',
    },
    {
      q: '我的生辰資料會被保存嗎？',
      a: birthPrivacy['zh-TW'],
    },
  ],
  'ja-JP': [
    {
      q: '真太陽時とは？なぜ出生地の入力が必要なのですか？',
      a: '日本標準時（東経135度）と各地の実際の太陽の位置には経度による時差があり、さらに均時差が加わるため、場所によっては数十分ずれて時柱が変わることもあります。時猫観象は日本・台湾・中国・海外主要都市の経度から真太陽時を自動補正します。',
    },
    {
      q: '四柱推命と紫微斗数の違いは？なぜ併用するのですか？',
      a: '四柱推命は五行のバランスや十年ごとの大運など大きな流れを読むのが得意で、紫微斗数は十二宮と十四主星・四化で性格や人間関係、具体的な出来事を細やかに描きます。併用することで大局と細部の両方を確認できます。',
    },
    {
      q: '出生時刻がわからなくても占えますか？',
      a: 'はい。年・月・日の三柱で五行バランスを確認できます。紫微斗数の精密な命盤が必要な場合は、人生の出来事から時刻を推定する鑑定をご予約ください。',
    },
    {
      q: '入力した生年月日は保存されますか？',
      a: birthPrivacy['ja-JP'],
    },
  ],
};

export function buildHomeJsonLd(lang: SeoLang, baseUrl: string, name: string, description: string): Record<string, unknown> {
  const meta = LOCALE_META[lang];
  const url = `${baseUrl}${localizedPath(lang, '/')}`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        name: meta.siteName,
        alternateName: ['時猫觀象', '時猫観象', '时猫观象', 'TOKINEKO', 'shimaolab'],
        url: `${baseUrl}/`,
        inLanguage: ['zh-Hans', 'zh-Hant', 'zh-TW', 'ja', 'ja-JP'],
      },
      {
        '@type': 'Organization',
        name: meta.siteName,
        url: `${baseUrl}/`,
        logo: `${baseUrl}/favicon.svg`,
      },
      {
        '@type': 'WebApplication',
        name,
        url,
        description,
        inLanguage: meta.contentLang,
        applicationCategory: 'LifestyleApplication',
        operatingSystem: 'All',
        offers: { '@type': 'Offer', price: '0', priceCurrency: meta.currency },
      },
      faqJsonLd(HOME_FAQ[lang]) as Record<string, unknown>,
    ],
  };
}

export function renderHomeFaqHtml(lang: SeoLang): string {
  const heading = lang === 'ja-JP' ? 'よくある質問' : lang === 'zh-TW' ? '常見問題' : '常见问题';
  return `<section><h2>${heading}</h2>${HOME_FAQ[lang]
    .map((f) => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`)
    .join('')}</section>`;
}
