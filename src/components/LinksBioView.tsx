import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpenText,
  Check,
  Compass,
  Copy,
  ExternalLink,
  FileText,
  HeartHandshake,
  QrCode,
  Share2,
  Sparkles,
  X,
} from 'lucide-react';
import type { BioLinkItem, BioLinkTarget, BioPageConfig, SiteSettings } from '../lib/cmsTypes';
import type { Lang, UIStrings } from '../lib/i18n';
import {
  drawDailyStick,
  getStickById,
  getTodayAlmanac,
  loadDailyRecord,
  type DailyDrawRecord,
} from '../lib/fortuneSticks';
import {
  CatSealSquare,
  DouyinIcon,
  InstagramIcon,
  ThreadsIcon,
  XiaohongshuIcon,
  XSocialIcon,
} from './BrandMarks';
import { CelestialBioBackdrop } from './CelestialBioBackdrop';
import { useQrCodeSrc } from '../lib/qrGenerator';

const BIO_CREATOR_AVATAR_URL = '/assets/aistudio/image_87706088.png';

interface LinksBioViewProps {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
  t: UIStrings;
  bioPage: BioPageConfig;
  settings: SiteSettings | null;
  onEnterMainSite: (tab: 'single' | 'compatibility' | 'master' | 'articles') => void;
}

function getDetectedSourceParam(): string {
  try {
    const params = new URLSearchParams(window.location.search);
    return (params.get('src') || params.get('utm_source') || '').trim().toLowerCase();
  } catch {
    return '';
  }
}

function sendTrackEvent(payload: {
  event: 'page_view' | 'link_click' | 'social_click' | 'fortune_draw';
  linkId?: string;
  social?: string;
}) {
  try {
    const body = JSON.stringify({
      ...payload,
      source: getDetectedSourceParam(),
      referrer: document.referrer || '',
    });
    fetch('/api/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
    }).catch(() => {
      // Ignore analytics network errors silently
    });
  } catch {
    // Ignore
  }
}

const BIO_UI: Record<
  Lang,
  {
    pageTitleSuffix: string;
    backMain: string;
    copyBioUrl: string;
    copiedBioUrl: string;
    defaultDisplayName: string;
    defaultTagline: string;
    socialHeading: string;
    socialVisit: string;
    xiaohongshuName: string;
    douyinName: string;
    dailyPrompt: string;
    dailySub: string;
    drawNow: string;
    shaking: string;
    shareStick: string;
    sharedStick: string;
    qrModalTitle: string;
    qrModalSub: string;
    lineTab: string;
    wechatTab: string;
    openDirectLink: string;
    copyId: string;
    copied: string;
    enterFullSite: string;
  }
> = {
  'zh-TW': {
    pageTitleSuffix: '官方社群傳送門',
    backMain: '進入主站',
    copyBioUrl: '分享傳送門',
    copiedBioUrl: '已複製網址',
    defaultDisplayName: '時猫觀象 TOKINEKO',
    defaultTagline: '八字 × 紫微斗數合參｜真太陽時校準 · 繁／簡／日三語免費排盤',
    socialHeading: '官方社群平台 · 點擊追蹤',
    socialVisit: '前往主頁',
    xiaohongshuName: '小紅書',
    douyinName: '抖音',
    dailyPrompt: '今日免費搖一籤 · 測今日運勢與開運色',
    dailySub: '結合當日干支曆法，3 秒抽取你的今日靈籤',
    drawNow: '立即搖籤',
    shaking: '搖籤中…',
    shareStick: '複製簽文',
    sharedStick: '已複製',
    qrModalTitle: '掃碼添加專屬顧問',
    qrModalSub: '切換下方滑塊選擇 LINE 或微信，快速預約一對一定盤與詳批',
    lineTab: 'LINE 官方帳號',
    wechatTab: '微信 WeChat',
    openDirectLink: '直接開啟加好友連結',
    copyId: '複製 ID',
    copied: '已複製',
    enterFullSite: '進入時猫觀象完整排盤網站',
  },
  'zh-CN': {
    pageTitleSuffix: '官方社媒传送门',
    backMain: '进入主站',
    copyBioUrl: '分享传送门',
    copiedBioUrl: '已复制网址',
    defaultDisplayName: '时猫观象 TOKINEKO',
    defaultTagline: '八字 × 紫微斗数合参｜真太阳时校准 · 简／繁／日三语免费排盘',
    socialHeading: '官方社交媒体 · 点击直达',
    socialVisit: '前往主页',
    xiaohongshuName: '小红书',
    douyinName: '抖音',
    dailyPrompt: '今日免费摇一签 · 测今日运势与开运色',
    dailySub: '结合当日干支历法，3 秒抽取你的今日灵签',
    drawNow: '立即摇签',
    shaking: '摇签中…',
    shareStick: '复制签文',
    sharedStick: '已复制',
    qrModalTitle: '扫码添加专属顾问',
    qrModalSub: '切换下方滑块选择微信或 LINE，快速预约一对一定盘与详批',
    lineTab: 'LINE 官方账号',
    wechatTab: '微信 WeChat',
    openDirectLink: '直接打开加好友链接',
    copyId: '复制 ID',
    copied: '已复制',
    enterFullSite: '进入时猫观象完整排盘网站',
  },
  'ja-JP': {
    pageTitleSuffix: '公式リンク集',
    backMain: '公式サイトへ',
    copyBioUrl: 'URLコピー',
    copiedBioUrl: 'コピー済',
    defaultDisplayName: '時猫観象 TOKINEKO',
    defaultTagline: '四柱推命 × 紫微斗数｜真太陽時補正 · 日／繁／簡 三言語無料鑑定',
    socialHeading: '公式 SNS · フォローする',
    socialVisit: '公式ページ',
    xiaohongshuName: '小紅書 RED',
    douyinName: 'Douyin',
    dailyPrompt: '今日の無料おみくじ・運勢と開運カラー',
    dailySub: '今日の干支暦と連動、タップして本日の霊籤を引く',
    drawNow: '籤を引く',
    shaking: '振っています…',
    shareStick: '結果をコピー',
    sharedStick: 'コピー済',
    qrModalTitle: 'LINE・WeChat で個別相談',
    qrModalSub: '下のスイッチで連絡先を切り替え、定盤や本格鑑定をご予約いただけます',
    lineTab: 'LINE 公式',
    wechatTab: 'WeChat (微信)',
    openDirectLink: '友だち追加リンクを開く',
    copyId: 'IDコピー',
    copied: 'コピー済',
    enterFullSite: '時猫観象 精密命盤サイトを開く',
  },
};

const DEFAULT_BIO_DISPLAY_NAMES = new Set([
  '時猫觀象 TOKINEKO',
  '时猫观象 TOKINEKO',
  '時猫観象 TOKINEKO',
  '時猫觀象',
  '时猫观象',
  '時猫観象',
]);

const DEFAULT_BIO_TAGLINES = new Set([
  '八字 × 紫微斗數合參｜真太陽時校準 · 繁／簡／日三語免費排盤',
  '八字 × 紫微斗数合参｜真太阳时校准 · 简／繁／日三语免费排盘',
  '四柱推命 × 紫微斗数｜真太陽時補正 · 日／繁／簡 三言語無料鑑定',
]);

type LocalizedLinkCopy = { title: string; subtitle: string; badge?: string };

const STANDARD_BIO_LINKS_I18N: Record<string, Record<Lang, LocalizedLinkCopy>> = {
  'bio-compat': {
    'zh-TW': {
      title: '免費測雙人合盤 · 觀二人相處溫度',
      subtitle: '情侶 · 曖昧 · 夫妻 · 事業合夥五行互補與契合度',
      badge: '人氣必測',
    },
    'zh-CN': {
      title: '免费测双人合盘 · 观二人相处温度',
      subtitle: '情侣 · 暧昧 · 夫妻 · 事业合伙五行互补与契合度',
      badge: '人气必测',
    },
    'ja-JP': {
      title: '無料相性診断 · 二人のご縁と温度差を読む',
      subtitle: '恋人・片思い・夫婦・ビジネス相性を五行×紫微で精密鑑定',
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
      subtitle: '事業財富 · 感情關鍵節點 · 可存 PDF 並附 5 次追問',
      badge: '深度詳批',
    },
    'zh-CN': {
      title: '2026–2028 三年流年大师详批报告',
      subtitle: '事业财富 · 感情关键节点 · 可存 PDF 并附 5 次追问',
      badge: '深度详批',
    },
    'ja-JP': {
      title: '2026–2028 三年間流年・本格鑑定書',
      subtitle: '仕事・財運・恋愛の転機を詳解｜PDF保存＆5回の追加質問付き',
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

function quickToSimplified(text: string): string {
  let out = text;
  for (const [trad, simp] of TRAD_TO_SIMP_PAIRS) {
    if (out.includes(trad)) out = out.split(trad).join(simp);
  }
  return out;
}

function localizeBioLink(item: BioLinkItem, lang: Lang): LocalizedLinkCopy {
  const preset = STANDARD_BIO_LINKS_I18N[item.id];
  if (preset) {
    const knownDefaultTitles = Object.values(preset).map((p) => p.title);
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

function isSafeExternalUrl(url: string | undefined): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  return trimmed.startsWith('https://') || trimmed.startsWith('http://');
}

function isLikelyImageUrl(url: string | undefined): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/assets/') || trimmed.startsWith('/uploads/') || trimmed.startsWith('data:image/')) {
    return true;
  }
  return /\.(png|jpe?g|webp|gif|svg)(\?.*)?$/i.test(trimmed);
}

function extractSocialHandle(url: string, fallback: string): string {
  try {
    const parsed = new URL(url);
    const seg = parsed.pathname.replace(/^\/+|\/+$/g, '').split('/')[0] || '';
    if (!seg || seg === 'user' || seg === 'profile' || seg.length > 24) {
      return fallback;
    }
    return seg.startsWith('@') ? seg : `@${seg}`;
  } catch {
    return fallback;
  }
}

function MiniQrMatrix({ accent }: { accent: string }) {
  const pattern = [
    '111110101011111',
    '100010010010001',
    '101010111010101',
    '100010100010001',
    '111110101011111',
    '000000010100000',
    '101101000110101',
    '010010000001010',
    '110101000101101',
    '000000101010010',
    '111110011011011',
    '100010100100100',
    '101010110011010',
    '100010001101001',
    '111110110100111',
  ];
  return (
    <div className="relative w-36 h-36 p-2.5 bg-[#FCFBF8] border border-[#DFD9CE] rounded-xl flex items-center justify-center mx-auto">
      <svg viewBox="0 0 150 150" className="w-full h-full" aria-hidden="true">
        {pattern.map((row, r) =>
          row.split('').map((cell, c) => {
            if (r >= 6 && r <= 8 && c >= 6 && c <= 8) return null;
            if (cell !== '1') return null;
            const isCorner = (r < 5 && c < 5) || (r < 5 && c > 9) || (r > 9 && c < 5);
            return (
              <rect
                key={`${r}-${c}`}
                x={c * 10 + 1}
                y={r * 10 + 1}
                width={8}
                height={8}
                rx={1.5}
                fill={isCorner ? accent : '#1E1D1B'}
              />
            );
          })
        )}
      </svg>
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="p-0.5 bg-[#FCFBF8] rounded">
          <CatSealSquare className="w-5 h-5" />
        </div>
      </div>
    </div>
  );
}

function getTargetIcon(target: BioLinkTarget) {
  switch (target) {
    case 'compatibility':
      return HeartHandshake;
    case 'single':
      return Compass;
    case 'master':
      return BookOpenText;
    case 'articles':
      return FileText;
    case 'qr':
      return QrCode;
    default:
      return ArrowUpRight;
  }
}

interface SocialButtonItem {
  id: string;
  label: string;
  sublabel: string;
  url: string;
  badgeBg: string;
  icon: React.ReactNode;
}

export function LinksBioView({
  lang,
  onChangeLang,
  t,
  bioPage,
  settings,
  onEnterMainSite,
}: LinksBioViewProps) {
  const ui = BIO_UI[lang];
  const almanac = useMemo(() => getTodayAlmanac(lang), [lang]);
  const trackedViewRef = useRef(false);

  const [record, setRecord] = useState<DailyDrawRecord | null>(() => loadDailyRecord(almanac.dateKey));
  const [shaking, setShaking] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedStick, setCopiedStick] = useState(false);

  const [qrOpen, setQrOpen] = useState(false);
  const [qrChannel, setQrChannel] = useState<'line' | 'wechat'>(lang === 'zh-CN' ? 'wechat' : 'line');
  const [copiedId, setCopiedId] = useState(false);
  const [imgFailed, setImgFailed] = useState<Record<string, boolean>>({});
  const [avatarFailed, setAvatarFailed] = useState(false);

  const localizedDisplayName = useMemo(() => {
    const raw = (bioPage.displayName || '').trim();
    if (!raw || DEFAULT_BIO_DISPLAY_NAMES.has(raw)) {
      return ui.defaultDisplayName;
    }
    return lang === 'zh-CN' ? quickToSimplified(raw) : raw;
  }, [bioPage.displayName, lang, ui.defaultDisplayName]);

  const localizedTagline = useMemo(() => {
    const raw = (bioPage.tagline || '').trim();
    if (!raw || DEFAULT_BIO_TAGLINES.has(raw)) {
      return ui.defaultTagline;
    }
    return lang === 'zh-CN' ? quickToSimplified(raw) : raw;
  }, [bioPage.tagline, lang, ui.defaultTagline]);

  useEffect(() => {
    document.title = `${localizedDisplayName}｜${ui.pageTitleSuffix}`;
  }, [localizedDisplayName, ui.pageTitleSuffix]);

  useEffect(() => {
    setQrChannel(lang === 'zh-CN' ? 'wechat' : 'line');
  }, [lang]);

  // Record 1 genuine page view per visit
  useEffect(() => {
    if (trackedViewRef.current) return;
    trackedViewRef.current = true;
    sendTrackEvent({ event: 'page_view' });
  }, []);

  const activeStick = record ? getStickById(record.stickId) : null;
  const activeCopy = activeStick ? activeStick.copy[lang] : null;
  const visibleLinks = bioPage.links.filter((l) => l.enabled);

  const socialButtons = useMemo<SocialButtonItem[]>(() => {
    const list: SocialButtonItem[] = [];
    if (isSafeExternalUrl(settings?.threadsUrl) && settings?.threadsUrl) {
      list.push({
        id: 'threads',
        label: 'Threads',
        sublabel: extractSocialHandle(settings.threadsUrl, ui.socialVisit),
        url: settings.threadsUrl,
        badgeBg: 'bg-[#1E1D1B] text-[#FCFBF8]',
        icon: <ThreadsIcon className="w-[18px] h-[18px]" />,
      });
    }
    if (isSafeExternalUrl(settings?.instagramUrl) && settings?.instagramUrl) {
      list.push({
        id: 'instagram',
        label: 'Instagram',
        sublabel: extractSocialHandle(settings.instagramUrl, ui.socialVisit),
        url: settings.instagramUrl,
        badgeBg: 'bg-[#B84A62] text-[#FCFBF8]',
        icon: <InstagramIcon className="w-[18px] h-[18px]" />,
      });
    }
    if (isSafeExternalUrl(settings?.xiaohongshuUrl) && settings?.xiaohongshuUrl) {
      list.push({
        id: 'xiaohongshu',
        label: ui.xiaohongshuName,
        sublabel: ui.socialVisit,
        url: settings.xiaohongshuUrl,
        badgeBg: 'bg-[#C93B3B] text-[#FCFBF8]',
        icon: <XiaohongshuIcon className="w-[18px] h-[18px]" />,
      });
    }
    if (isSafeExternalUrl(settings?.douyinUrl) && settings?.douyinUrl) {
      list.push({
        id: 'douyin',
        label: ui.douyinName,
        sublabel: ui.socialVisit,
        url: settings.douyinUrl,
        badgeBg: 'bg-[#2A2927] text-[#FCFBF8]',
        icon: <DouyinIcon className="w-[18px] h-[18px]" />,
      });
    }
    if (isSafeExternalUrl(settings?.xUrl) && settings?.xUrl) {
      list.push({
        id: 'x',
        label: 'X (Twitter)',
        sublabel: extractSocialHandle(settings.xUrl, ui.socialVisit),
        url: settings.xUrl,
        badgeBg: 'bg-[#262523] text-[#FCFBF8]',
        icon: <XSocialIcon className="w-4 h-4" />,
      });
    }
    return list;
  }, [settings, ui.douyinName, ui.socialVisit, ui.xiaohongshuName]);

  const activeHandle = (
    qrChannel === 'line'
      ? settings?.lineHandle || t.contactQr.lineInfo.handle
      : settings?.wechatHandle || t.contactQr.wechatInfo.handle
  ).trim();
  const rawQrConfig =
    qrChannel === 'line'
      ? settings?.lineQrUrl || '/assets/qr-line-song.png'
      : settings?.wechatQrUrl || '/assets/qr-wechat-song.png';
  const fallbackQr =
    qrChannel === 'line' ? '/assets/qr-line-song.png' : '/assets/qr-wechat-song.png';
  const { imgSrc: activeQrImgUrl, directLinkUrl: generatedDirectUrl } = useQrCodeSrc(
    rawQrConfig,
    fallbackQr,
    '#1A0F33'
  );
  const directInviteUrl =
    generatedDirectUrl ||
    (isSafeExternalUrl(rawQrConfig) && !isLikelyImageUrl(rawQrConfig) ? rawQrConfig : null);
  const showRealQr = Boolean(activeQrImgUrl) && !imgFailed[activeQrImgUrl || ''];

  const handleCopyBioUrl = async () => {
    const slug = bioPage.slug || 'tokineko';
    const shareUrl = `${window.location.origin}/${slug}`;
    sendTrackEvent({ event: 'social_click', social: 'share_url' });
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      // Ignore in restricted iframe
    }
    setCopiedUrl(true);
    window.setTimeout(() => setCopiedUrl(false), 1800);
  };

  const handleDrawStick = () => {
    if (shaking) return;
    setShaking(true);
    sendTrackEvent({ event: 'fortune_draw' });
    window.setTimeout(() => {
      const next = drawDailyStick(almanac.dateKey);
      setRecord(next);
      setShaking(false);
    }, 520);
  };

  const handleCopyStick = async () => {
    if (!activeStick || !activeCopy) return;
    const text =
      lang === 'ja-JP'
        ? `【時猫観象｜今日のおみくじ】${activeStick.code} ${activeCopy.rankLabel}《${activeCopy.title}》\n「${activeCopy.poem.join('、')}」\n開運カラー：${activeCopy.luckyColorName}｜吉方位：${activeCopy.luckyDirection}\n#時猫観象`
        : lang === 'zh-CN'
          ? `【时猫观象｜今日灵签】${activeStick.code} ${activeCopy.rankLabel}《${activeCopy.title}》\n「${activeCopy.poem.join('，')}」\n开运色：${activeCopy.luckyColorName}｜吉方：${activeCopy.luckyDirection}\n#时猫观象`
          : `【時猫觀象｜今日靈籤】${activeStick.code} ${activeCopy.rankLabel}《${activeCopy.title}》\n「${activeCopy.poem.join('，')}」\n開運色：${activeCopy.luckyColorName}｜吉方：${activeCopy.luckyDirection}\n#時猫觀象`;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Ignore
    }
    setCopiedStick(true);
    window.setTimeout(() => setCopiedStick(false), 1800);
  };

  const handleCopyContactId = async () => {
    sendTrackEvent({
      event: 'social_click',
      social: qrChannel === 'line' ? 'line_copy' : 'wechat_copy',
    });
    try {
      await navigator.clipboard.writeText(activeHandle);
    } catch {
      // Ignore
    }
    setCopiedId(true);
    window.setTimeout(() => setCopiedId(false), 1600);
  };

  const handleLinkClick = (item: BioLinkItem) => {
    sendTrackEvent({ event: 'link_click', linkId: item.id });
    if (item.target === 'qr') {
      setQrOpen(true);
      return;
    }
    if (item.target === 'external') {
      return;
    }
    onEnterMainSite(item.target);
  };

  return (
    <div className="relative min-h-screen ziwei-cosmic-canvas ziwei-theme text-[#FAF7F2] flex flex-col overflow-x-hidden">
      {/* Shimmering Purple Cosmic Starfield & Ziwei Astrolabe Backdrop */}
      <CelestialBioBackdrop />

      {/* Minimal Bio-Page Top Utility Bar */}
      <header className="relative z-10 w-full max-w-[480px] mx-auto px-4 pt-4 pb-2 flex items-center justify-between gap-2 text-xs">
        <button
          type="button"
          onClick={() => onEnterMainSite('single')}
          className="min-h-[36px] text-[#DDD4F6] hover:text-[#F5C96B] font-medium transition-colors inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>← {ui.backMain}</span>
        </button>

        <div className="flex items-center gap-2 shrink-0">
          <div
            role="group"
            aria-label="Language"
            className="inline-flex items-center p-0.5 rounded-lg bg-[#180B36]/82 border border-[#A78BFA]/28 backdrop-blur-md"
          >
            {(
              [
                { code: 'zh-CN', label: '简' },
                { code: 'zh-TW', label: '繁' },
                { code: 'ja-JP', label: '日' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.code}
                type="button"
                aria-pressed={lang === opt.code}
                onClick={() => onChangeLang(opt.code)}
                className={`h-7 px-2.5 rounded-md text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  lang === opt.code
                    ? 'bg-[#F0B94B] text-[#140828] font-semibold shadow-2xs'
                    : 'text-[#CFC5EC] hover:text-[#FAF7F2]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleCopyBioUrl}
            className="h-8 px-2.5 rounded-lg border border-[#A78BFA]/35 bg-[#1D0E3D]/72 hover:border-[#E5C17B]/60 text-[11px] font-medium text-[#FAF7F2] inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedUrl ? <Check className="w-3 h-3 text-[#6EE7B7]" /> : <Share2 className="w-3 h-3 text-[#F5C96B]" />}
            <span>{copiedUrl ? ui.copiedBioUrl : ui.copyBioUrl}</span>
          </button>
        </div>
      </header>

      {/* Centered Mobile-First Linksgood / Linktree Column */}
      <main className="relative z-10 flex-1 w-full max-w-[460px] mx-auto px-4 pt-3 pb-12 space-y-5">
        {/* Translucent Velvet Purple Creator Identity Stage with Orbiting Gold Celestial Halo */}
        <section className="velvet-card-elevated rounded-3xl text-[#FAF7F2] px-5 py-7 text-center space-y-3">
          <div className="relative w-36 h-36 sm:w-40 sm:h-40 mx-auto flex items-center justify-center">
            {/* Orbiting Pure-SVG Celestial Halo around Avatar */}
            <svg
              viewBox="-76 -76 152 152"
              fill="none"
              className="absolute inset-0 w-full h-full celestial-spin-halo pointer-events-none"
              aria-hidden="true"
            >
              <circle cx="0" cy="0" r="71" stroke="#E5C17B" strokeWidth="0.95" strokeDasharray="3 5" strokeOpacity="0.86" />
              <circle cx="0" cy="0" r="65" stroke="#A78BFA" strokeWidth="0.75" strokeOpacity="0.48" />
              {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
                <line
                  key={`halo-tick-${deg}`}
                  x1="0"
                  y1="-65"
                  x2="0"
                  y2={deg % 90 === 0 ? '-74' : '-70'}
                  stroke={deg % 90 === 0 ? '#F5C96B' : '#A78BFA'}
                  strokeWidth={deg % 90 === 0 ? 1.15 : 0.8}
                  strokeOpacity={deg % 90 === 0 ? 0.92 : 0.58}
                  transform={`rotate(${deg})`}
                />
              ))}
              {/* Orbiting Four-Pointed Star & Vermilion Moon Node */}
              <path
                d="M0 -75 L1.8 -71.8 L5 -70 L1.8 -68.2 L0 -65 L-1.8 -68.2 L-5 -70 L-1.8 -71.8 Z"
                fill="#F5C96B"
                fillOpacity="0.96"
              />
              <circle cx="0" cy="71" r="2.4" fill="#D9483B" />
            </svg>

            {/* Circular Scholar Portrait Avatar */}
            <div className="keep-light-media relative w-28 h-28 sm:w-32 sm:h-32 rounded-full overflow-hidden bg-[#FAF6EE] border-2 border-[#E5C17B] ring-4 ring-[#2A1359]/80 shadow-[0_14px_30px_rgba(8,3,20,0.65)] flex items-center justify-center">
              {!avatarFailed ? (
                <img
                  src={BIO_CREATOR_AVATAR_URL}
                  alt={localizedDisplayName}
                  referrerPolicy="no-referrer"
                  loading="eager"
                  decoding="async"
                  draggable={false}
                  onError={() => setAvatarFailed(true)}
                  className="w-full h-full object-cover object-top scale-[1.09]"
                />
              ) : (
                <CatSealSquare className="w-full h-full" />
              )}
            </div>
          </div>

          <div className="space-y-1">
            <h1 className="text-2xl font-serif font-semibold tracking-[0.12em] text-[#FAF7F2]">
              {localizedDisplayName}
            </h1>
            <div className="text-xs font-mono text-[#F5C96B]">{bioPage.handle}</div>
          </div>

          <p className="text-xs sm:text-sm text-[#DDD4F6] leading-relaxed max-w-sm mx-auto">
            {localizedTagline}
          </p>

          {/* Subtle Live Daily GanZhi Line */}
          <div className="pt-0.5 text-[11px] font-mono tabular-nums text-[#B8ACD8]">
            {almanac.ganZhiLine} · {almanac.lunarLabel}
          </div>
        </section>

        {/* Prominent Official Social Media Grid (Above-the-Fold High-Visibility Bar) */}
        {socialButtons.length > 0 && (
          <section className="space-y-2.5" aria-label={ui.socialHeading}>
            <div className="flex items-center justify-center gap-2.5 text-[11px] text-[#F5C96B]">
              <span className="h-px w-8 bg-[#A78BFA]/30" aria-hidden="true" />
              <span className="tracking-wider font-semibold">{ui.socialHeading}</span>
              <span className="h-px w-8 bg-[#A78BFA]/30" aria-hidden="true" />
            </div>

            <div
              className={`grid gap-2.5 ${
                socialButtons.length === 1
                  ? 'grid-cols-1'
                  : socialButtons.length === 3
                    ? 'grid-cols-3'
                    : 'grid-cols-2'
              }`}
            >
              {socialButtons.map((item, idx) => {
                const spanFull =
                  socialButtons.length > 3 &&
                  socialButtons.length % 2 === 1 &&
                  idx === socialButtons.length - 1;
                const isCompactThree = socialButtons.length === 3;
                return (
                  <a
                    key={item.id}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => sendTrackEvent({ event: 'social_click', social: item.id })}
                    className={`group min-h-[54px] rounded-2xl velvet-card hover:border-[#E5C17B]/55 hover:-translate-y-0.5 transition-all duration-150 px-3 py-2.5 flex items-center gap-2.5 ${
                      spanFull ? 'col-span-2 justify-center' : ''
                    } ${isCompactThree ? 'flex-col justify-center text-center py-3 gap-1.5' : ''}`}
                  >
                    <span
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-2xs transition-transform duration-150 group-hover:scale-105 ${item.badgeBg}`}
                    >
                      {item.icon}
                    </span>

                    <span className={`min-w-0 ${isCompactThree ? '' : 'flex-1 text-left'}`}>
                      <span className="block text-[13px] font-semibold text-[#FAF7F2] leading-tight truncate">
                        {item.label}
                      </span>
                      <span className="block text-[11px] text-[#B8ACD8] leading-tight truncate mt-0.5">
                        {item.sublabel}
                      </span>
                    </span>

                    {!isCompactThree && (
                      <ArrowUpRight className="w-4 h-4 text-[#B8ACD8] group-hover:text-[#F5C96B] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform shrink-0" />
                    )}
                  </a>
                );
              })}
            </div>
          </section>
        )}

        {/* Mini Daily Fortune Draw Hook (High-Retention Bio Teaser) */}
        {bioPage.showDailyFortune && (
          <section className="velvet-card rounded-2xl p-4">
            {!activeStick || !activeCopy ? (
              <div className="flex items-center justify-between gap-3">
                <div className="space-y-0.5 min-w-0">
                  <div className="text-xs font-serif font-semibold text-[#FAF7F2] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#F5C96B] shrink-0" />
                    <span className="truncate">{ui.dailyPrompt}</span>
                  </div>
                  <p className="text-[11px] text-[#CFC5EC] truncate">{ui.dailySub}</p>
                </div>
                <button
                  type="button"
                  onClick={handleDrawStick}
                  disabled={shaking}
                  className="btn-imperial-gold h-9 px-3.5 rounded-xl text-xs disabled:opacity-70 transition-all whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {shaking ? ui.shaking : ui.drawNow}
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="px-2 py-0.5 rounded bg-[#3B1973] border border-[#E5C17B]/45 text-[#F5C96B] font-serif text-[11px] font-semibold shrink-0">
                      {activeCopy.rankLabel}
                    </span>
                    <span className="text-sm font-serif font-semibold text-[#FAF7F2] truncate">
                      {activeCopy.title}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyStick}
                    className="text-[11px] text-[#CFC5EC] hover:text-[#F5C96B] inline-flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    {copiedStick ? <Check className="w-3 h-3 text-[#6EE7B7]" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedStick ? ui.sharedStick : ui.shareStick}</span>
                  </button>
                </div>
                <p className="text-xs text-[#DDD4F6] leading-relaxed">{activeCopy.overall}</p>
                <div className="flex items-center justify-between text-[11px] text-[#B8ACD8] pt-1.5 border-t border-[#A78BFA]/22">
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="w-2 h-2 rounded-full inline-block ring-1 ring-white/25"
                      style={{ backgroundColor: activeStick.luckyColorHex }}
                    />
                    <span>{activeCopy.luckyColorName}</span>
                    <span>·</span>
                    <span>{activeCopy.luckyDirection}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => onEnterMainSite('single')}
                    className="text-[#F5C96B] font-medium hover:underline cursor-pointer"
                  >
                    {ui.backMain} →
                  </button>
                </div>
              </div>
            )}
          </section>
        )}

        {/* Stacked Linksgood / Linktree Action Cards */}
        <section className="space-y-3" aria-label="Bio Links">
          {visibleLinks.map((item) => {
            const Icon = getTargetIcon(item.target);
            const isFeatured = Boolean(item.featured);
            const isExternal = item.target === 'external' && isSafeExternalUrl(item.url);
            const copy = localizeBioLink(item, lang);

            const cardClass = `w-full text-left rounded-2xl px-4 py-4 flex items-center gap-3.5 transition-all duration-150 group cursor-pointer ${
              isFeatured
                ? 'jade-scroll-card hover:-translate-y-0.5'
                : 'velvet-card text-[#FAF7F2] hover:border-[#E5C17B]/55 hover:-translate-y-[1px]'
            }`;

            const innerContent = (
              <>
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                    isFeatured
                      ? 'bg-[#3B1973] text-[#F5C96B] shadow-xs'
                      : 'bg-[#24114E]/80 border border-[#A78BFA]/30 text-[#F5C96B] group-hover:bg-[#F0B94B] group-hover:text-[#140828]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>

                <div className="flex-1 min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className={`text-sm font-serif font-semibold truncate ${isFeatured ? 'text-[#1A0F33]' : 'text-[#FAF7F2]'}`}>
                      {copy.title}
                    </span>
                    {copy.badge && (
                      <span
                        className={`text-[10px] font-semibold shrink-0 ${
                          isFeatured ? 'text-[#D9483B]' : 'text-[#F5C96B]'
                        }`}
                      >
                        {copy.badge}
                      </span>
                    )}
                  </div>
                  {copy.subtitle && (
                    <p
                      className={`text-xs truncate ${
                        isFeatured ? 'text-[#4A3E66]' : 'text-[#CFC5EC]'
                      }`}
                    >
                      {copy.subtitle}
                    </p>
                  )}
                </div>

                <ArrowRight
                  className={`w-4 h-4 shrink-0 transition-transform group-hover:translate-x-0.5 ${
                    isFeatured ? 'text-[#3B1973]' : 'text-[#B8ACD8] group-hover:text-[#F5C96B]'
                  }`}
                />
              </>
            );

            if (isExternal && item.url) {
              return (
                <a
                  key={item.id}
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => sendTrackEvent({ event: 'link_click', linkId: item.id })}
                  className={cardClass}
                >
                  {innerContent}
                </a>
              );
            }

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleLinkClick(item)}
                className={cardClass}
              >
                {innerContent}
              </button>
            );
          })}
        </section>

        {/* Inline LINE / WeChat QR Drawer Card (when user taps QR link) */}
        {qrOpen && bioPage.showQrCard && (
          <section className="velvet-card rounded-2xl border-[#E5C17B]/40 p-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-0.5">
                <h2 className="text-base font-serif font-semibold text-[#FAF7F2]">
                  {ui.qrModalTitle}
                </h2>
                <p className="text-xs text-[#CFC5EC]">{ui.qrModalSub}</p>
              </div>
              <button
                type="button"
                onClick={() => setQrOpen(false)}
                aria-label="Close"
                className="p-1 text-[#B8ACD8] hover:text-[#F5C96B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Sliding Toggle: LINE ⇄ WeChat */}
            <div className="relative grid grid-cols-2 p-1 rounded-full bg-[#12072B]/85 border border-[#A78BFA]/28">
              <span
                aria-hidden="true"
                className={`absolute top-1 bottom-1 w-[calc(50%-4px)] rounded-full bg-[#F0B94B] shadow-xs transition-transform duration-200 ease-out ${
                  qrChannel === 'line' ? 'translate-x-0' : 'translate-x-full'
                }`}
              />
              <button
                type="button"
                onClick={() => setQrChannel('line')}
                className={`relative z-10 h-9 text-xs font-semibold rounded-full transition-colors cursor-pointer ${
                  qrChannel === 'line' ? 'text-[#140828]' : 'text-[#CFC5EC]'
                }`}
              >
                {ui.lineTab}
              </button>
              <button
                type="button"
                onClick={() => setQrChannel('wechat')}
                className={`relative z-10 h-9 text-xs font-semibold rounded-full transition-colors cursor-pointer ${
                  qrChannel === 'wechat' ? 'text-[#140828]' : 'text-[#CFC5EC]'
                }`}
              >
                {ui.wechatTab}
              </button>
            </div>

            <div className="text-center space-y-3 pt-1">
              {showRealQr && activeQrImgUrl ? (
                <div className="keep-light-media jade-scroll-card w-44 h-44 mx-auto rounded-2xl p-2.5 overflow-hidden">
                  <img
                    src={activeQrImgUrl}
                    alt={qrChannel === 'line' ? 'LINE QR' : 'WeChat QR'}
                    referrerPolicy="no-referrer"
                    onError={() => setImgFailed((prev) => ({ ...prev, [activeQrImgUrl]: true }))}
                    className="w-full h-full object-contain rounded-xl bg-white"
                  />
                </div>
              ) : (
                <div className="keep-light-media jade-scroll-card inline-block rounded-2xl p-2">
                  <MiniQrMatrix accent={qrChannel === 'line' ? '#2D7A58' : '#3B1973'} />
                </div>
              )}

              <div className="flex flex-wrap items-center justify-center gap-2">
                {directInviteUrl && (
                  <a
                    href={directInviteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() =>
                      sendTrackEvent({
                        event: 'social_click',
                        social: qrChannel === 'line' ? 'line_direct' : 'wechat_direct',
                      })
                    }
                    className="btn-imperial-gold h-9 px-4 rounded-lg text-xs inline-flex items-center gap-1.5 transition-all"
                  >
                    <span>{ui.openDirectLink}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}

                {activeHandle && (
                  <button
                    type="button"
                    onClick={handleCopyContactId}
                    className="h-9 px-4 rounded-lg border border-[#A78BFA]/35 bg-[#1D0E3D]/80 hover:border-[#E5C17B]/55 text-xs font-mono text-[#FAF7F2] inline-flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <span>{activeHandle}</span>
                    <Copy className="w-3.5 h-3.5 text-[#B8ACD8]" />
                    <span className="font-sans font-semibold text-[#F5C96B]">
                      {copiedId ? ui.copied : ui.copyId}
                    </span>
                  </button>
                )}
              </div>
            </div>
          </section>
        )}

        {/* Quiet Signature Footer */}
        <footer className="pt-4 text-center space-y-1.5">
          <button
            type="button"
            onClick={() => onEnterMainSite('single')}
            className="text-xs font-medium text-[#F5C96B] hover:text-[#F9D685] underline underline-offset-4 transition-colors cursor-pointer"
          >
            {ui.enterFullSite}
          </button>
          <div className="text-[11px] text-[#B8ACD8] font-serif">
            {t.brandName} TOKINEKO · {t.brandSub}
          </div>
        </footer>
      </main>
    </div>
  );
}
