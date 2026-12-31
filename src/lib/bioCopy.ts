import type { BioLinkItem } from './cmsTypes';
import type { Lang } from './i18n';

type LocalizedLinkCopy = { title: string; subtitle: string; badge?: string };

const STANDARD_BIO_LINKS_I18N: Record<string, Record<Lang, LocalizedLinkCopy>> = {
  'bio-compat': {
    'zh-TW': {
      title: '雙人合盤 · 免費速覽，完整報告付費',
      subtitle: '情侶 · 曖昧 · 夫妻 · 朋友 · 家人 · 事業合夥五行互補與契合度',
      badge: '人氣必測',
    },
    'zh-CN': {
      title: '双人合盘 · 免费速览，完整报告付费',
      subtitle: '情侣 · 暧昧 · 夫妻 · 朋友 · 家人 · 事业合伙五行互补与契合度',
      badge: '人气必测',
    },
    'ja-JP': {
      title: '相性診断 · 概要は無料、詳細は有料',
      subtitle: '恋人・片思い・夫婦・友人・家族・ビジネス相性を五行×紫微で精密鑑定',
      badge: '人気 No.1',
    },
  },
  'bio-single': {
    'zh-TW': {
      title: '免費個人命盤排盤 · 八字 × 紫微十二宮',
      subtitle: '內建台灣 / 港澳 / 大陸 / 日本真太陽時與三方四正互動盤',
      badge: '免費',
    },
    'zh-CN': {
      title: '免费个人命盘排盘 · 八字 × 紫微十二宫',
      subtitle: '内置大陆 / 港澳 / 台湾 / 日本真太阳时与三方四正互动盘',
      badge: '免费',
    },
    'ja-JP': {
      title: '無料命式作成 · 四柱推命 × 紫微斗数十二宮',
      subtitle: '日本・台湾・香港・中国の真太陽時対応｜三方四正インタラクティブ命盤',
      badge: '無料',
    },
  },
  'bio-master': {
    'zh-TW': {
      title: '2026–2028 三年流年大師詳批報告',
      subtitle: '事業財富 · 感情關鍵節點 · 可存 PDF 並附 5 個延伸問題清單',
      badge: '深度詳批',
    },
    'zh-CN': {
      title: '2026–2028 三年流年大师详批报告',
      subtitle: '事业财富 · 感情关键节点 · 可存 PDF 并附 5 个延伸问题清单',
      badge: '深度详批',
    },
    'ja-JP': {
      title: '2026–2028 三年間流年・本格鑑定書',
      subtitle: '仕事・財運・恋愛の転機を詳解｜PDF保存＆理解を深める5つの質問リスト付き',
      badge: '本格鑑定',
    },
  },
  'bio-articles': {
    'zh-TW': {
      title: '觀象專欄 · 八字與紫微實戰心法',
      subtitle: '真太陽時原理、流年避坑與合盤攻略長文精選',
    },
    'zh-CN': {
      title: '观象专栏 · 八字与紫微实战心法',
      subtitle: '真太阳时原理、流年避坑与合盘攻略长文精选',
    },
    'ja-JP': {
      title: '観象コラム · 四柱推命と紫微斗数の読み解き',
      subtitle: '真太陽時の原理・流年の乗り切り方・相性鑑定の解説記事',
    },
  },
  'bio-qr': {
    'zh-TW': {
      title: '掃碼加 LINE / 微信 · 預約一對一定盤',
      subtitle: '不確定出生時辰反推定盤、私人諮詢與詳批下單協助',
      badge: '專屬顧問',
    },
    'zh-CN': {
      title: '扫码加微信 / LINE · 预约一对一定盘',
      subtitle: '不确定出生时辰反推定盘、私人咨询与详批下单协助',
      badge: '专属顾问',
    },
    'ja-JP': {
      title: 'LINE・WeChat で予約 · 1対1 個別定盤',
      subtitle: '出生時刻の推算・個別鑑定・鑑定書のお申し込みサポート',
      badge: '個別相談',
    },
  },
};

const TRAD_TO_SIMP_PAIRS: [string, string][] = [
  ['時', '时'], ['觀', '观'], ['數', '数'], ['參', '参'], ['太陽', '太阳'],
  ['準', '准'], ['繁', '繁'], ['簡', '简'], ['語', '语'], ['免費', '免费'],
  ['盤', '盘'], ['測', '测'], ['雙', '双'], ['處', '处'], ['溫', '温'],
  ['情侶', '情侣'], ['曖', '暧'], ['業', '业'], ['夥', '伙'], ['補', '补'],
  ['與', '与'], ['氣', '气'], ['個', '个'], ['宮', '宫'], ['內', '内'],
  ['台灣', '台湾'], ['陸', '陆'], ['動', '动'], ['師', '师'], ['詳', '详'],
  ['報', '报'], ['財', '财'], ['關', '关'], ['鍵', '键'], ['節', '节'],
  ['點', '点'], ['並', '并'], ['問', '问'], ['專', '专'], ['欄', '栏'],
  ['實', '实'], ['戰', '战'], ['長', '长'], ['精選', '精选'], ['掃', '扫'],
  ['碼', '码'], ['預', '预'], ['約', '约'], ['對', '对'], ['確', '确'],
  ['辰', '辰'], ['諮', '咨'], ['詢', '询'], ['單', '单'], ['協', '协'],
  ['屬', '属'], ['顧', '顾'], ['紅', '红'], ['書', '书'], ['網', '网'],
  ['連', '连'], ['結', '结'], ['開', '开'], ['運', '运'], ['籤', '签'],
];

export function quickToSimplified(text: string): string {
  let out = text;
  for (const [trad, simp] of TRAD_TO_SIMP_PAIRS) {
    if (out.includes(trad)) out = out.split(trad).join(simp);
  }
  return out;
}

export function localizeBioLink(item: BioLinkItem, lang: Lang): LocalizedLinkCopy {
  const preset = STANDARD_BIO_LINKS_I18N[item.id];
  if (preset) {
    const knownDefaultTitles = Object.values(preset).map((p) => p.title);
    // Recognise older CMS defaults without changing custom titles or stored records.
    if (item.id === 'bio-compat') {
      knownDefaultTitles.push('免費測雙人合盤 · 觀二人相處溫度', '免费测双人合盘 · 观二人相处温度', '無料相性診断 · 二人のご縁と温度差を読む');
    }
    if (knownDefaultTitles.includes(item.title.trim())) {
      return {
        title: preset[lang].title,
        subtitle: preset[lang].subtitle,
        badge: item.badge ? (preset[lang].badge ?? item.badge) : undefined,
      };
    }
  }
  if (lang === 'zh-CN') {
    return {
      title: quickToSimplified(item.title),
      subtitle: quickToSimplified(item.subtitle),
      badge: item.badge ? quickToSimplified(item.badge) : undefined,
    };
  }
  return {
    title: item.title,
    subtitle: item.subtitle,
    badge: item.badge,
  };
}
