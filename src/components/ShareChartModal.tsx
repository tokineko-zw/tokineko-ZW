import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  Loader2,
  Share2,
  Sparkles,
  X,
} from 'lucide-react';
import type { FullChartResult } from '../lib/astroEngine';
import type { Lang } from '../lib/i18n';
import {
  resolveChartPersona,
  SPIRIT_PROFILES,
  type SpiritId,
  type SpiritProfile,
} from '../lib/spiritPersonas';
import {
  renderSharePoster,
  type PosterRatio,
  type PosterTheme,
} from '../lib/posterRenderer';
import { evaluateChartRarity } from '../lib/rarePatterns';
import { InstagramIcon, ThreadsIcon, XSocialIcon } from './BrandMarks';

type SocialPlatform = 'xiaohongshu' | 'instagram' | 'threads' | 'x' | 'douyin';

interface ShareChartModalProps {
  open: boolean;
  onClose: () => void;
  chart: FullChartResult;
  lang: Lang;
  initialSpiritId?: SpiritId;
  overrideShareUrl?: string;
  onOpenCompatInvite?: () => void;
}

function XiaohongshuMark({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <rect x="2.5" y="3.5" width="19" height="17" rx="4.5" stroke="currentColor" strokeWidth="1.7" />
      <path
        d="M7 9.5h2.2m-1.1-1.3v5.4M11.6 10.2h4.2m-2.1-2v5.6m-2.3-1.4h4.6"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function DouyinMark({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <path
        d="M14.5 4v10.2a3.7 3.7 0 1 1-3.1-3.65v2.35a1.5 1.5 0 1 0 1.05 1.43V4h2.05c.28 1.98 1.66 3.55 3.6 4v2.1a6.2 6.2 0 0 1-3.6-1.35Z"
        fill="currentColor"
      />
    </svg>
  );
}

function buildPlatformCaption(
  platform: SocialPlatform,
  chart: FullChartResult,
  spirit: SpiritProfile,
  unlockedNames: string[],
  lang: Lang,
  siteUrl: string
): string {
  const copy = spirit.copy[lang];
  const dm = chart.bazi.dayMaster;
  const level = chart.bazi.strength.levelLabel;
  const ming = chart.ziwei.palaces[chart.ziwei.lifePalaceIndex] || chart.ziwei.palaces[0];
  const mingStars = ming?.majorStars.length
    ? ming.majorStars.map((st) => st.name).join('·')
    : lang === 'zh-CN'
      ? '命无正曜'
      : '命無正曜';
  const spiritList = unlockedNames.slice(0, 4).join(' · ');

  if (lang === 'ja-JP') {
    const base = `【時猫観象 TOKINEKO】私の命盤・核心星霊は「${copy.name}（${copy.archetype}）」でした。\n「${copy.tagline}」\n日主：${dm}（${level}）｜紫微命宮：${mingStars}\n覚醒神煞：${spiritList}`;
    if (platform === 'x' || platform === 'threads') {
      return `${base}\n${siteUrl}\n#時猫観象 #四柱推命 #紫微斗数 #神煞カード`;
    }
    return `${base}\n\n#時猫観象 #TOKINEKO #四柱推命 #紫微斗数 #東洋占星術 #神煞図鑑`;
  }

  if (lang === 'zh-TW') {
    if (platform === 'xiaohongshu') {
      return `測出我的命盤核心神煞卡：【${copy.name}】✨\n\n「${copy.tagline}」\n\n▫️ 命盤底色：日主 ${dm}（${level}）｜紫微命宮 ${mingStars}\n▫️ 原局同步覺醒：${spiritList}\n▫️ 關鍵詞：${copy.traits.join(' · ')}\n\n這套宋式宣紙八字 × 紫微合參排盤也太好看了，還能看每個神煞的古籍出處～\n\n#時猫觀象 #八字排盤 #紫微斗數 #神煞卡片 #新中式美學 #命理圖鑑`;
    }
    if (platform === 'douyin') {
      return `原來我的八字原局藏著「${copy.name}」✨ ${copy.tagline}｜日主${dm} × 紫微${mingStars} #時猫觀象 #八字排盤 #神煞圖鑑 #紫微斗數 #新中式美學`;
    }
    if (platform === 'x' || platform === 'threads') {
      return `剛在時猫觀象排了八字 × 紫微合參盤，抽到核心神煞【${copy.name}】——「${copy.tagline}」\n原局神煞：${spiritList}\n${siteUrl}\n#時猫觀象 #八字 #紫微斗數`;
    }
    return `借星辰一盞燈，緩步讀懂歲月的章法。\n\n本盤核心星靈：【${copy.name}】· ${copy.archetype}\n「${copy.tagline}」\n日主 ${dm}（${level}）｜紫微命宮 ${mingStars}\n原局神煞：${spiritList}\n\n#時猫觀象 #TOKINEKO #八字排盤 #紫微斗數 #新中式美學`;
  }

  // Default zh-CN
  if (platform === 'xiaohongshu') {
    return `测出我的命盘核心神煞卡：【${copy.name}】✨\n\n「${copy.tagline}」\n\n▫️ 命盘底色：日主 ${dm}（${level}）｜紫微命宫 ${mingStars}\n▫️ 原局同步觉醒：${spiritList}\n▫️ 气质关键词：${copy.traits.join(' · ')}\n\n这套宋式宣纸八字 × 紫微合参排盘也太好看了，还能点开看每个神煞的古籍出处～\n\n#时猫观象 #八字排盘 #紫微斗数 #神煞卡片 #新中式美学 #命理图鉴`;
  }
  if (platform === 'douyin') {
    return `原来我的八字原局藏着「${copy.name}」✨ ${copy.tagline}｜日主${dm} × 紫微${mingStars} #时猫观象 #八字排盘 #神煞图鉴 #紫微斗数 #新中式美学`;
  }
  if (platform === 'x' || platform === 'threads') {
    return `刚在时猫观象排了八字 × 紫微合参盘，解锁核心神煞【${copy.name}】——「${copy.tagline}」\n原局觉醒：${spiritList}\n${siteUrl}\n#时猫观象 #八字排盘 #紫微斗数`;
  }
  return `借星辰一盏灯，缓步读懂岁月的章法。\n\n本盘核心星灵：【${copy.name}】· ${copy.archetype}\n「${copy.tagline}」\n日主 ${dm}（${level}）｜紫微命宫 ${mingStars}\n原局神煞：${spiritList}\n\n#时猫观象 #TOKINEKO #八字排盘 #紫微斗数 #新中式美学`;
}

async function dataUrlToFile(dataUrl: string, filename: string): Promise<File | null> {
  try {
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    return new File([blob], filename, { type: 'image/png' });
  } catch {
    return null;
  }
}

export function ShareChartModal({
  open,
  onClose,
  chart,
  lang,
  initialSpiritId,
  overrideShareUrl,
  onOpenCompatInvite,
}: ShareChartModalProps) {
  const persona = useMemo(() => resolveChartPersona(chart, lang), [chart, lang]);
  const [selectedSpiritId, setSelectedSpiritId] = useState<SpiritId>(
    initialSpiritId || persona.primarySpirit.id
  );
  const [ratio, setRatio] = useState<PosterRatio>('9:16');
  const [theme, setTheme] = useState<PosterTheme>('cosmic');
  const [hidePrivacy, setHidePrivacy] = useState<boolean>(true);
  const [selectedPlatform, setSelectedPlatform] = useState<SocialPlatform>('xiaohongshu');
  const [posterUrl, setPosterUrl] = useState<string>('');
  const [isRendering, setIsRendering] = useState<boolean>(false);
  const [customCaption, setCustomCaption] = useState<string>('');
  const [copiedCaption, setCopiedCaption] = useState<boolean>(false);
  const [toastMsg, setToastMsg] = useState<string>('');

  const siteUrl = useMemo(() => {
    if (typeof window === 'undefined') return 'https://shimaolab.com';
    const host = window.location.hostname || '';
    if (
      !host ||
      /localhost|127\.0\.0\.1|0\.0\.0\.0|\.run\.app$|\.web\.app$|\.firebaseapp\.com$/i.test(host) ||
      /^\d{1,3}(?:\.\d{1,3}){3}$/.test(host)
    ) {
      return 'https://shimaolab.com';
    }
    return window.location.origin;
  }, []);

  useEffect(() => {
    if (open) {
      setSelectedSpiritId(initialSpiritId || persona.primarySpirit.id);
    }
  }, [open, initialSpiritId, persona.primarySpirit.id]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const activeSpirit: SpiritProfile = useMemo(
    () =>
      SPIRIT_PROFILES.find((s) => s.id === selectedSpiritId) ||
      persona.primarySpirit,
    [selectedSpiritId, persona.primarySpirit]
  );

  const unlockedNames = useMemo(
    () => persona.unlockedSpirits.map((s) => s.copy[lang].name),
    [persona.unlockedSpirits, lang]
  );

  const shareTargetUrl = overrideShareUrl || siteUrl;

  const rarityTag = useMemo(() => {
    try {
      const rarity = evaluateChartRarity(chart, chart.bazi.shenShaFull || [], lang);
      if (rarity.overallPercentileTop <= 15) {
        return lang === 'ja-JP'
          ? `希少度 TOP ${rarity.overallPercentileTop}%`
          : `稀有度 TOP ${rarity.overallPercentileTop}%`;
      }
    } catch {
      // Ignore rarity tag if unavailable
    }
    return undefined;
  }, [chart, lang]);

  const qrCaption = overrideShareUrl
    ? lang === 'ja-JP'
      ? 'QR読取で相性合盤に参加'
      : lang === 'zh-TW'
        ? '掃碼接受雙人合盤邀請'
        : '扫码接受双人合盘邀请'
    : undefined;

  // Sync curated caption when platform, spirit, or lang changes
  useEffect(() => {
    setCustomCaption(
      buildPlatformCaption(selectedPlatform, chart, activeSpirit, unlockedNames, lang, shareTargetUrl)
    );
  }, [selectedPlatform, chart, activeSpirit, unlockedNames, lang, shareTargetUrl]);

  // Render HD Song-Editorial / Cosmic Starfield Poster whenever inputs change
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setIsRendering(true);
    renderSharePoster({
      chart,
      persona,
      spirit: activeSpirit,
      lang,
      ratio,
      theme,
      hidePrivacy,
      siteUrl,
      qrUrl: shareTargetUrl,
      qrCaption,
      rarityTag,
    })
      .then((url) => {
        if (!cancelled) {
          setPosterUrl(url);
          setIsRendering(false);
        }
      })
      .catch(() => {
        if (!cancelled) setIsRendering(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, chart, persona, activeSpirit, lang, ratio, theme, hidePrivacy, siteUrl, shareTargetUrl, qrCaption, rarityTag]);

  if (!open) return null;

  const ui =
    lang === 'ja-JP'
      ? {
          kicker: 'SHARE POSTER STUDIO',
          title: '命盤 × 核心星霊シェアポスター',
          subtitle: 'IG・Threads・X・小紅書・抖音向けのQRコード付き高画質ポスターを自動生成します',
          ratioLabel: 'ポスター比率',
          themeLabel: 'デザイン',
          themes: [
            { id: 'cosmic' as const, label: '星夜紫金' },
            { id: 'xuanzhi' as const, label: '宋式宣紙' },
          ],
          ratios: [
            { id: '9:16' as const, label: '9:16 Story / 抖音' },
            { id: '3:4' as const, label: '3:4 フィード / 小紅書' },
            { id: '1:1' as const, label: '1:1 Threads / X' },
          ],
          spiritLabel: 'ポスターに載せる核心神煞カード',
          privacyOn: 'プライバシー保護中（生年月日・都市を非表示）',
          privacyOff: '生年月日を表示中（タップで非表示）',
          platformTitle: 'SNS別ワンタップ出力',
          captionTitle: '自動生成キャプション＆タグ（編集可）',
          copyBtn: 'コピー',
          copiedBtn: 'コピー済',
          downloadBtn: '高画質PNGを保存',
          nativeShareBtn: '端末の共有メニューで送る',
          rendering: '高画質ポスターを生成中…',
          savedToast: (p: string) => `高画質ポスターを保存し、${p}用キャプションをコピーしました！`,
          xIntentLabel: 'X で投稿を開く',
          threadsIntentLabel: 'Threads で投稿を開く',
        }
      : lang === 'zh-TW'
        ? {
            kicker: 'SHARE POSTER STUDIO',
            title: '一鍵生成命盤 × 核心神煞分享海報',
            subtitle: '內建實掃 QR Code 與雙風格畫布，適配 IG 限動、小紅書、Threads、X 與抖音',
            ratioLabel: '海報比例',
            themeLabel: '畫布風格',
            themes: [
              { id: 'cosmic' as const, label: '星夜紫金' },
              { id: 'xuanzhi' as const, label: '宋式宣紙' },
            ],
            ratios: [
              { id: '9:16' as const, label: '9:16 限動 / 抖音' },
              { id: '3:4' as const, label: '3:4 小紅書 / IG' },
              { id: '1:1' as const, label: '1:1 Threads / X' },
            ],
            spiritLabel: '海報主推核心神煞卡片',
            privacyOn: '已開啟隱私脫敏（隱藏出生日期與城市）',
            privacyOff: '已顯示出生日期（點擊可隱藏保護隱私）',
            platformTitle: '選擇要分享的社群平台',
            captionTitle: '專屬配文與話題標籤（可自由微調）',
            copyBtn: '複製文案',
            copiedBtn: '已複製',
            downloadBtn: '下載高清海報 PNG',
            nativeShareBtn: '喚起系統分享（直接發給 App）',
            rendering: '正在繪製高清分享海報…',
            savedToast: (p: string) => `已下載高清海報並複製「${p}」專屬文案，直接貼上發布即可！`,
            xIntentLabel: '前往 X 發文並貼圖',
            threadsIntentLabel: '前往 Threads 發文並貼圖',
          }
        : {
            kicker: 'SHARE POSTER STUDIO',
            title: '一键生成命盘 × 核心神煞分享海报',
            subtitle: '内置实扫二维码与双风格画布，适配小红书、IG Story、Threads、X 与抖音',
            ratioLabel: '海报比例',
            themeLabel: '画布风格',
            themes: [
              { id: 'cosmic' as const, label: '星夜紫金' },
              { id: 'xuanzhi' as const, label: '宋式宣纸' },
            ],
            ratios: [
              { id: '9:16' as const, label: '9:16 抖音 / Story' },
              { id: '3:4' as const, label: '3:4 小红书 / IG' },
              { id: '1:1' as const, label: '1:1 Threads / X' },
            ],
            spiritLabel: '海报主推核心神煞卡片',
            privacyOn: '已开启隐私脱敏（隐藏具体生日与城市）',
            privacyOff: '已显示出生日期（点击可隐藏保护隐私）',
            platformTitle: '一键适配分享平台',
            captionTitle: '自动生成配文与话题标签（可编辑）',
            copyBtn: '复制文案',
            copiedBtn: '已复制',
            downloadBtn: '保存高清海报 PNG',
            nativeShareBtn: '调用系统分享（手机直发）',
            rendering: '正在绘制高清分享海报…',
            savedToast: (p: string) => `已保存高清海报并复制「${p}」专属文案，打开 App 直接选图粘贴发布！`,
            xIntentLabel: '打开 X 发帖（已备好文案）',
            threadsIntentLabel: '打开 Threads 发帖（已备好文案）',
          };

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((cur) => (cur === msg ? '' : cur));
    }, 4000);
  };

  const copyTextSafe = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedCaption(true);
      window.setTimeout(() => setCopiedCaption(false), 2000);
    } catch {
      // Fallback ignored gracefully
    }
  };

  const triggerDownload = (url = posterUrl, suffix = ratio.replace(':', 'x')) => {
    if (!url) return;
    const a = document.createElement('a');
    a.href = url;
    a.download = `tokineko-${activeSpirit.id}-${suffix}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handlePlatformQuickAction = async (
    platform: SocialPlatform,
    platformName: string,
    recommendedRatio: PosterRatio
  ) => {
    setSelectedPlatform(platform);
    const caption = buildPlatformCaption(platform, chart, activeSpirit, unlockedNames, lang, shareTargetUrl);
    setCustomCaption(caption);
    await copyTextSafe(caption);

    let finalUrl = posterUrl;
    if (ratio !== recommendedRatio) {
      setRatio(recommendedRatio);
      setIsRendering(true);
      try {
        finalUrl = await renderSharePoster({
          chart,
          persona,
          spirit: activeSpirit,
          lang,
          ratio: recommendedRatio,
          theme,
          hidePrivacy,
          siteUrl,
          qrUrl: shareTargetUrl,
          qrCaption,
          rarityTag,
        });
        setPosterUrl(finalUrl);
      } finally {
        setIsRendering(false);
      }
    }

    triggerDownload(finalUrl, `${platform}-${recommendedRatio.replace(':', 'x')}`);
    showToast(ui.savedToast(platformName));
  };

  const handleNativeShare = async () => {
    if (!posterUrl || typeof navigator === 'undefined' || !navigator.share) return;
    const file = await dataUrlToFile(posterUrl, `tokineko-${activeSpirit.id}.png`);
    try {
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `TOKINEKO · ${activeSpirit.copy[lang].name}`,
          text: customCaption,
          files: [file],
        });
      } else {
        await navigator.share({
          title: `TOKINEKO · ${activeSpirit.copy[lang].name}`,
          text: customCaption,
          url: shareTargetUrl,
        });
      }
    } catch {
      // User dismissed system sheet
    }
  };

  const supportsNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  const xIntentHref = `https://x.com/intent/tweet?text=${encodeURIComponent(customCaption)}`;
  const threadsIntentHref = `https://www.threads.net/intent/post?text=${encodeURIComponent(customCaption)}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-poster-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#1E1D1B]/50 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[92vh] rounded-2xl bg-[#FCFBF8] border border-[#DDD5C7] shadow-[0_28px_70px_-20px_rgba(30,29,27,0.45)] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-[#EDE8DF] flex items-start justify-between gap-4 shrink-0">
          <div className="space-y-0.5">
            <div className="text-[10px] font-mono tracking-[0.2em] text-[#B25749] uppercase">
              {ui.kicker}
            </div>
            <h2
              id="share-poster-modal-title"
              className="text-lg sm:text-xl font-serif font-semibold text-[#1E1D1B]"
            >
              {ui.title}
            </h2>
            <p className="text-xs text-[#6A655D]">{ui.subtitle}</p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-2 rounded-lg text-[#6A655D] hover:text-[#1E1D1B] hover:bg-[#F2ECE2] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body: Left Live Poster Preview + Right Multi-Platform Share Studio */}
        <div className="overflow-y-auto p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* LEFT 6 COLS: Live High-DPI Poster Canvas Preview */}
          <div className="lg:col-span-6 space-y-4">
            {/* Aspect Ratio & Theme Switchers */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#5C564E]">{ui.ratioLabel}</span>
                <div className="inline-flex p-0.5 rounded-lg bg-[#F1ECE2] border border-[#E2DACD]">
                  {ui.ratios.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setRatio(r.id)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        ratio === r.id
                          ? 'bg-[#FCFBF8] text-[#1E1D1B] shadow-2xs'
                          : 'text-[#6A655D] hover:text-[#1E1D1B]'
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#5C564E]">{ui.themeLabel}</span>
                <div className="inline-flex p-0.5 rounded-lg bg-[#F1ECE2] border border-[#E2DACD]">
                  {ui.themes.map((th) => (
                    <button
                      key={th.id}
                      type="button"
                      onClick={() => setTheme(th.id)}
                      className={`px-3 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        theme === th.id
                          ? th.id === 'cosmic'
                            ? 'bg-[#25104A] text-[#F5C96B] shadow-2xs'
                            : 'bg-[#FCFBF8] text-[#1E1D1B] shadow-2xs'
                          : 'text-[#6A655D] hover:text-[#1E1D1B]'
                      }`}
                    >
                      {th.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Rendered Poster Stage */}
            <div
              className={`relative rounded-2xl border p-4 flex items-center justify-center min-h-[360px] max-h-[540px] overflow-hidden transition-colors ${
                theme === 'cosmic'
                  ? 'bg-[#120729] border-[#382268]'
                  : 'bg-[#EFEAE0] border-[#DFD9CE]'
              }`}
            >
              {posterUrl ? (
                <img
                  src={posterUrl}
                  alt={activeSpirit.copy[lang].name}
                  className="max-h-[490px] w-auto max-w-full rounded-xl shadow-[0_14px_34px_-12px_rgba(30,29,27,0.3)] object-contain"
                />
              ) : (
                <div className="flex items-center gap-2 text-xs text-[#6A655D]">
                  <Loader2 className="w-4 h-4 animate-spin text-[#B25749]" />
                  <span>{ui.rendering}</span>
                </div>
              )}

              {isRendering && posterUrl && (
                <div className="absolute inset-0 bg-[#FCFBF8]/55 backdrop-blur-[1px] flex items-center justify-center">
                  <div className="px-3.5 py-2 rounded-lg bg-[#FCFBF8] border border-[#DFD9CE] text-xs text-[#1E1D1B] flex items-center gap-2 shadow-sm">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#B25749]" />
                    <span>{ui.rendering}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Privacy Toggle + Unlocked Core ShenSha Switcher */}
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => setHidePrivacy((v) => !v)}
                className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#F6F3EC] border border-[#E5DFD5] text-xs text-[#4A463F] hover:border-[#C7B9A5] transition-colors cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  {hidePrivacy ? (
                    <EyeOff className="w-3.5 h-3.5 text-[#2E7D5B]" />
                  ) : (
                    <Eye className="w-3.5 h-3.5 text-[#B25749]" />
                  )}
                  <span>{hidePrivacy ? ui.privacyOn : ui.privacyOff}</span>
                </span>
                <span className="text-[11px] font-medium text-[#8C7A62]">
                  {hidePrivacy ? 'ON' : 'OFF'}
                </span>
              </button>

              {persona.unlockedSpirits.length > 1 && (
                <div className="space-y-1.5">
                  <div className="text-[11px] text-[#7C756A] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#B25749]" />
                    <span>{ui.spiritLabel}</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {persona.unlockedSpirits.map((sp) => {
                      const active = sp.id === activeSpirit.id;
                      return (
                        <button
                          key={sp.id}
                          type="button"
                          onClick={() => setSelectedSpiritId(sp.id)}
                          className={`px-2.5 py-1.5 rounded-lg border text-xs transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#1E1D1B] text-[#FCFBF8] border-[#1E1D1B]'
                              : 'bg-[#FCFBF8] text-[#4A463F] border-[#DFD9CE] hover:border-[#B25749]'
                          }`}
                        >
                          {sp.copy[lang].name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT 6 COLS: 5-Platform Quick Share + Curated Copy + Download */}
          <div className="lg:col-span-6 flex flex-col justify-between space-y-5">
            <div className="space-y-5">
              {/* 5 Social Platforms Grid */}
              <div className="space-y-2.5">
                <div className="text-xs font-medium text-[#1E1D1B]">{ui.platformTitle}</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {/* Xiaohongshu */}
                  <button
                    type="button"
                    onClick={() =>
                      handlePlatformQuickAction(
                        'xiaohongshu',
                        lang === 'zh-CN' ? '小红书' : '小紅書',
                        '3:4'
                      )
                    }
                    className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      selectedPlatform === 'xiaohongshu'
                        ? 'border-[#C83E32] bg-[#FDECE9]/55 text-[#1E1D1B]'
                        : 'border-[#E2DACD] bg-[#F6F3EC]/60 text-[#3F3C36] hover:border-[#C83E32]/60'
                    }`}
                  >
                    <span className="w-7 h-7 rounded-lg bg-[#D6362F] text-white flex items-center justify-center shrink-0">
                      <XiaohongshuMark className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">
                        {lang === 'zh-CN' ? '小红书' : '小紅書'}
                      </div>
                      <div className="text-[10px] text-[#7C756A]">
                        {lang === 'ja-JP' ? '3:4 投稿画像' : lang === 'zh-TW' ? '3:4 筆記圖' : '3:4 笔记图'}
                      </div>
                    </div>
                  </button>

                  {/* Instagram */}
                  <button
                    type="button"
                    onClick={() => handlePlatformQuickAction('instagram', 'Instagram', '3:4')}
                    className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      selectedPlatform === 'instagram'
                        ? 'border-[#B25749] bg-[#FDECE9]/45 text-[#1E1D1B]'
                        : 'border-[#E2DACD] bg-[#F6F3EC]/60 text-[#3F3C36] hover:border-[#B25749]/60'
                    }`}
                  >
                    <span className="w-7 h-7 rounded-lg bg-[#1E1D1B] text-[#FCFBF8] flex items-center justify-center shrink-0">
                      <InstagramIcon className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">Instagram</div>
                      <div className="text-[10px] text-[#7C756A]">3:4 / Story</div>
                    </div>
                  </button>

                  {/* Threads */}
                  <button
                    type="button"
                    onClick={() => handlePlatformQuickAction('threads', 'Threads', '1:1')}
                    className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      selectedPlatform === 'threads'
                        ? 'border-[#1E1D1B] bg-[#EFECE5] text-[#1E1D1B]'
                        : 'border-[#E2DACD] bg-[#F6F3EC]/60 text-[#3F3C36] hover:border-[#1E1D1B]/60'
                    }`}
                  >
                    <span className="w-7 h-7 rounded-lg bg-[#1E1D1B] text-[#FCFBF8] flex items-center justify-center shrink-0">
                      <ThreadsIcon className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">Threads</div>
                      <div className="text-[10px] text-[#7C756A]">
                        {lang === 'ja-JP' ? '1:1 スクエア' : lang === 'zh-TW' ? '1:1 方圖' : '1:1 方图'}
                      </div>
                    </div>
                  </button>

                  {/* X (Twitter) */}
                  <button
                    type="button"
                    onClick={() => handlePlatformQuickAction('x', 'X', '1:1')}
                    className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      selectedPlatform === 'x'
                        ? 'border-[#1E1D1B] bg-[#EFECE5] text-[#1E1D1B]'
                        : 'border-[#E2DACD] bg-[#F6F3EC]/60 text-[#3F3C36] hover:border-[#1E1D1B]/60'
                    }`}
                  >
                    <span className="w-7 h-7 rounded-lg bg-[#1E1D1B] text-[#FCFBF8] flex items-center justify-center shrink-0">
                      <XSocialIcon className="w-3.5 h-3.5" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">X (Twitter)</div>
                      <div className="text-[10px] text-[#7C756A]">
                        {lang === 'ja-JP' ? '1:1 スクエア' : lang === 'zh-TW' ? '1:1 方圖' : '1:1 方图'}
                      </div>
                    </div>
                  </button>

                  {/* Douyin */}
                  <button
                    type="button"
                    onClick={() => handlePlatformQuickAction('douyin', '抖音', '9:16')}
                    className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-left transition-all cursor-pointer col-span-2 sm:col-span-2 ${
                      selectedPlatform === 'douyin'
                        ? 'border-[#1E1D1B] bg-[#EFECE5] text-[#1E1D1B]'
                        : 'border-[#E2DACD] bg-[#F6F3EC]/60 text-[#3F3C36] hover:border-[#1E1D1B]/60'
                    }`}
                  >
                    <span className="w-7 h-7 rounded-lg bg-[#1E1D1B] text-[#FCFBF8] flex items-center justify-center shrink-0">
                      <DouyinMark className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">
                        {lang === 'ja-JP'
                          ? 'TikTok / 抖音 縦型カバー'
                          : lang === 'zh-TW'
                            ? '抖音圖文 / 短影音封面'
                            : '抖音图文 / 短视频封面'}
                      </div>
                      <div className="text-[10px] text-[#7C756A]">
                        {lang === 'ja-JP'
                          ? '9:16 縦型高画質ポスター＋タグ'
                          : lang === 'zh-TW'
                            ? '9:16 豎屏高畫質海報 + 熱門標籤'
                            : '9:16 竖屏高清海报 + 热门标签'}
                      </div>
                    </div>
                  </button>
                </div>

                {/* Direct Web Compose Links for Threads & X */}
                {(selectedPlatform === 'x' || selectedPlatform === 'threads') && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <a
                      href={selectedPlatform === 'x' ? xIntentHref : threadsIntentHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#1E1D1B] text-xs font-medium text-[#1E1D1B] hover:bg-[#1E1D1B] hover:text-[#FCFBF8] transition-colors"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      <span>
                        {selectedPlatform === 'x' ? ui.xIntentLabel : ui.threadsIntentLabel}
                      </span>
                    </a>
                  </div>
                )}
              </div>

              {/* Toast Feedback */}
              {toastMsg && (
                <div className="rounded-xl bg-[#E3F3EB] border border-[#2E7D5B]/40 px-3.5 py-2.5 text-xs text-[#1F6547] flex items-center gap-2">
                  <Check className="w-4 h-4 shrink-0" />
                  <span>{toastMsg}</span>
                </div>
              )}

              {/* Compatibility Invite Bridge inside Share Studio */}
              {onOpenCompatInvite && (
                <div className="rounded-xl bg-[#FAF2EE] border border-[#E5CFC9] px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                  <span className="text-[#6E342B]">
                    {overrideShareUrl
                      ? lang === 'ja-JP'
                        ? '相性合盤の専用招待URLがキャプションに反映されています'
                        : lang === 'zh-TW'
                          ? '配文已附帶您的雙人合盤專屬邀請連結'
                          : '配文已附带您的双人合盘专属邀请链接'
                      : lang === 'ja-JP'
                        ? '友だち・恋人を二人の相性合盤に招待しませんか？'
                        : lang === 'zh-TW'
                          ? '想邀請好友一起測雙人合盤契合度？'
                          : '想邀请好友一起测双人合盘契合度？'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenCompatInvite();
                    }}
                    className="px-2.5 py-1 rounded-lg bg-[#B25749] hover:bg-[#9B483B] text-[#FCFBF8] text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {lang === 'ja-JP' ? '合盤招待リンク →' : lang === 'zh-TW' ? '產生合盤連結 →' : '生成合盘链接 →'}
                  </button>
                </div>
              )}

              {/* Curated Platform Caption Editor */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="share-caption-box" className="text-xs font-medium text-[#1E1D1B]">
                    {ui.captionTitle}
                  </label>
                  <button
                    type="button"
                    onClick={() => copyTextSafe(customCaption)}
                    className="inline-flex items-center gap-1 text-xs text-[#B25749] hover:text-[#8C3B2F] font-medium cursor-pointer"
                  >
                    {copiedCaption ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedCaption ? ui.copiedBtn : ui.copyBtn}</span>
                  </button>
                </div>

                <textarea
                  id="share-caption-box"
                  rows={6}
                  value={customCaption}
                  onChange={(e) => setCustomCaption(e.target.value)}
                  className="w-full rounded-xl bg-[#F6F3EC]/70 border border-[#DFD9CE] p-3 text-xs leading-relaxed text-[#2F2D29] focus:outline-none focus:border-[#1E1D1B] resize-none"
                />
              </div>
            </div>

            {/* Bottom Primary Save & Native Share Actions */}
            <div className="pt-3 border-t border-[#EDE8DF] flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                disabled={!posterUrl || isRendering}
                onClick={() => {
                  triggerDownload();
                  copyTextSafe(customCaption);
                  showToast(ui.savedToast('PNG'));
                }}
                className="flex-1 h-11 px-5 rounded-xl bg-[#1E1D1B] text-[#FCFBF8] text-xs font-medium hover:bg-[#32302C] disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>{ui.downloadBtn}</span>
              </button>

              {supportsNativeShare && (
                <button
                  type="button"
                  disabled={!posterUrl || isRendering}
                  onClick={handleNativeShare}
                  className="h-11 px-4 rounded-xl border border-[#CFC7BA] bg-[#FCFBF8] text-[#1E1D1B] text-xs font-medium hover:bg-[#F6F3EC] disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Share2 className="w-3.5 h-3.5 text-[#B25749]" />
                  <span>{ui.nativeShareBtn}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
