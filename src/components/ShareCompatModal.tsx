import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  Loader2,
  Share2,
  X,
} from 'lucide-react';
import type { CompatibilityResult } from '../lib/astroEngine';
import type { Lang } from '../lib/i18n';
import { renderCompatPoster, type PosterTheme } from '../lib/posterRenderer';
import { resolveChartPersona } from '../lib/spiritPersonas';

interface ShareCompatModalProps {
  open: boolean;
  onClose: () => void;
  result: CompatibilityResult;
  lang: Lang;
  relationLabel: string;
  shareUrl?: string;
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

export function ShareCompatModal({
  open,
  onClose,
  result,
  lang,
  relationLabel,
  shareUrl,
}: ShareCompatModalProps) {
  const [ratio, setRatio] = useState<'9:16' | '3:4'>('9:16');
  const [theme, setTheme] = useState<PosterTheme>('cosmic');
  const [hidePrivacy, setHidePrivacy] = useState<boolean>(true);
  const [posterUrl, setPosterUrl] = useState<string>('');
  const [isRendering, setIsRendering] = useState<boolean>(false);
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

  const targetQrUrl = shareUrl || `${siteUrl}/compatibility`;

  const spiritA = useMemo(() => resolveChartPersona(result.chartA, lang).primarySpirit.copy[lang].name, [result.chartA, lang]);
  const spiritB = useMemo(() => resolveChartPersona(result.chartB, lang).primarySpirit.copy[lang].name, [result.chartB, lang]);

  const defaultCaption = useMemo(() => {
    const dmA = result.chartA.bazi.dayMaster;
    const dmB = result.chartB.bazi.dayMaster;
    if (lang === 'ja-JP') {
      return `【時猫観象 TOKINEKO】${relationLabel}の四柱推命 × 紫微斗数 相性合盤スコアは ${result.score}% でした✨\n日主：${dmA} × ${dmB}｜星霊：${spiritA} × ${spiritB}\n\n大切な人との相性を無料で診断：\n${targetQrUrl}\n#時猫観象 #四柱推命 #紫微斗数 #相性診断`;
    }
    if (lang === 'zh-TW') {
      return `剛在「時猫觀象」測了【${relationLabel}】八字 × 紫微雙人合盤，契合度 ${result.score}% ✨\n\n▫️ 雙方日主：${dmA} × ${dmB}\n▫️ 核心星靈：${spiritA} × ${spiritB}\n\n掃海報右下角 QR Code 或點連結，一起測測你和朋友／伴侶的命盤默契：\n${targetQrUrl}\n\n#時猫觀象 #雙人合盤 #八字合婚 #紫微斗數 #命理配對`;
    }
    return `刚在「时猫观象」测了【${relationLabel}】八字 × 紫微双人合盘，契合度 ${result.score}% ✨\n\n▫️ 双方日主：${dmA} × ${dmB}\n▫️ 核心星灵：${spiritA} × ${spiritB}\n\n扫海报右下角二维码或点链接，一起测测你和朋友／伴侣的命盘默契：\n${targetQrUrl}\n\n#时猫观象 #双人合盘 #八字合婚 #紫微斗数 #命理配对`;
  }, [lang, relationLabel, result.score, result.chartA.bazi.dayMaster, result.chartB.bazi.dayMaster, spiritA, spiritB, targetQrUrl]);

  const [caption, setCaption] = useState<string>(defaultCaption);

  useEffect(() => {
    setCaption(defaultCaption);
  }, [defaultCaption]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setIsRendering(true);
    renderCompatPoster({
      result,
      lang,
      ratio,
      theme,
      hidePrivacy,
      siteUrl,
      qrUrl: targetQrUrl,
      relationLabel,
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
  }, [open, result, lang, ratio, theme, hidePrivacy, siteUrl, targetQrUrl, relationLabel]);

  if (!open) return null;

  const ui =
    lang === 'ja-JP'
      ? {
          kicker: 'COMPATIBILITY POSTER STUDIO',
          title: '二人相性合盤シェアポスター（QRコード付き）',
          subtitle: 'IG Story・小紅書・抖音・LINEでそのまま送れる高画質相性カードを生成します',
          ratioLabel: 'ポスター比率',
          themeLabel: 'デザイン',
          ratios: [
            { id: '9:16' as const, label: '9:16 Story / 抖音' },
            { id: '3:4' as const, label: '3:4 フィード / 小紅書' },
          ],
          themes: [
            { id: 'cosmic' as const, label: '星夜紫金' },
            { id: 'xuanzhi' as const, label: '宋式宣紙' },
          ],
          privacyOn: 'プライバシー保護中（双方の名前・生年月日を非表示）',
          privacyOff: '名前を表示中（タップで匿名化）',
          captionTitle: 'シェア用キャプション（編集可）',
          copyBtn: 'コピー',
          copiedBtn: 'コピー済',
          downloadBtn: '高画質PNGを保存',
          nativeShareBtn: '端末の共有メニューで送る',
          rendering: '相性ポスターを描画中…',
          savedToast: '高画質ポスターを保存し、キャプションをコピーしました！',
          qrTip: '右下のQRコードを読み取ると、お相手もすぐに無料合盤ページへアクセスできます。',
        }
      : lang === 'zh-TW'
        ? {
            kicker: 'COMPATIBILITY POSTER STUDIO',
            title: '雙人合盤社群分享海報（附實掃 QR Code）',
            subtitle: '一鍵匯出 9:16 限動／抖音或 3:4 小紅書高畫質合盤長圖，掃碼即可來測默契',
            ratioLabel: '海報比例',
            themeLabel: '畫布風格',
            ratios: [
              { id: '9:16' as const, label: '9:16 限動 / 抖音' },
              { id: '3:4' as const, label: '3:4 小紅書 / IG' },
            ],
            themes: [
              { id: 'cosmic' as const, label: '星夜紫金' },
              { id: 'xuanzhi' as const, label: '宋式宣紙' },
            ],
            privacyOn: '已開啟隱私保護（隱藏雙方姓名與出生日期）',
            privacyOff: '已顯示雙方姓名（點擊可匿名脫敏）',
            captionTitle: '社群發佈配文與話題標籤（可編輯）',
            copyBtn: '複製文案',
            copiedBtn: '已複製',
            downloadBtn: '下載高清合盤海報 PNG',
            nativeShareBtn: '喚起系統分享（直發好友）',
            rendering: '正在繪製高清雙人合盤海報…',
            savedToast: '已下載高清合盤海報並複製配文，直接分享給好友或發限動即可！',
            qrTip: '海報右下角已自動嵌入專屬掃碼入口，好友掃描即可立即開啟合盤測算。',
          }
        : {
            kicker: 'COMPATIBILITY POSTER STUDIO',
            title: '双人合盘社群分享海报（附实扫二维码）',
            subtitle: '一键导出 9:16 抖音／Story 或 3:4 小红书高清合盘图，扫码即可来测默契',
            ratioLabel: '海报比例',
            themeLabel: '画布风格',
            ratios: [
              { id: '9:16' as const, label: '9:16 抖音 / Story' },
              { id: '3:4' as const, label: '3:4 小红书 / IG' },
            ],
            themes: [
              { id: 'cosmic' as const, label: '星夜紫金' },
              { id: 'xuanzhi' as const, label: '宋式宣纸' },
            ],
            privacyOn: '已开启隐私保护（隐藏双方姓名与具体生日）',
            privacyOff: '已显示双方姓名（点击可匿名脱敏）',
            captionTitle: '社群发布配文与话题标签（可编辑）',
            copyBtn: '复制文案',
            copiedBtn: '已复制',
            downloadBtn: '保存高清合盘海报 PNG',
            nativeShareBtn: '调用系统分享（直发好友）',
            rendering: '正在绘制高清双人合盘海报…',
            savedToast: '已保存高清合盘海报并复制配文，直接发朋友圈或小红书即可！',
            qrTip: '海报右下角已自动嵌入专属扫码入口，好友扫码即可直接开启合盘测算。',
          };

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((cur) => (cur === msg ? '' : cur));
    }, 3800);
  };

  const copyCaption = async () => {
    try {
      await navigator.clipboard.writeText(caption);
      setCopiedCaption(true);
      window.setTimeout(() => setCopiedCaption(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleDownload = () => {
    if (!posterUrl) return;
    const a = document.createElement('a');
    a.href = posterUrl;
    a.download = `tokineko-compat-${result.score}-${ratio.replace(':', 'x')}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    void copyCaption();
    showToast(ui.savedToast);
  };

  const handleNativeShare = async () => {
    if (!posterUrl || typeof navigator === 'undefined' || !navigator.share) return;
    const file = await dataUrlToFile(posterUrl, `tokineko-compat-${result.score}.png`);
    try {
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `TOKINEKO · ${relationLabel} ${result.score}%`,
          text: caption,
          files: [file],
        });
      } else {
        await navigator.share({
          title: `TOKINEKO · ${relationLabel} ${result.score}%`,
          text: caption,
          url: targetQrUrl,
        });
      }
    } catch {
      // User dismissed share sheet
    }
  };

  const supportsNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-compat-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#120729]/65 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[92vh] rounded-2xl bg-[#FCFBF8] border border-[#DDD5C7] shadow-[0_28px_70px_-20px_rgba(14,5,34,0.55)] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-[#EDE8DF] flex items-start justify-between gap-4 shrink-0">
          <div className="space-y-0.5">
            <div className="text-[10px] font-mono tracking-[0.2em] text-[#B25749] uppercase">
              {ui.kicker}
            </div>
            <h2
              id="share-compat-modal-title"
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

        {/* Body */}
        <div className="overflow-y-auto p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Live Poster Preview */}
          <div className="lg:col-span-6 space-y-3.5">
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

            <div
              className={`relative rounded-2xl border p-4 flex items-center justify-center min-h-[360px] max-h-[520px] overflow-hidden transition-colors ${
                theme === 'cosmic'
                  ? 'bg-[#120729] border-[#382268]'
                  : 'bg-[#EFEAE0] border-[#DFD9CE]'
              }`}
            >
              {posterUrl ? (
                <img
                  src={posterUrl}
                  alt={`${relationLabel} ${result.score}%`}
                  className="max-h-[470px] w-auto max-w-full rounded-xl shadow-[0_14px_34px_-12px_rgba(14,5,34,0.45)] object-contain"
                />
              ) : (
                <div className="flex items-center gap-2 text-xs text-[#CFC5EC]">
                  <Loader2 className="w-4 h-4 animate-spin text-[#F5C96B]" />
                  <span>{ui.rendering}</span>
                </div>
              )}

              {isRendering && posterUrl && (
                <div className="absolute inset-0 bg-[#120729]/45 backdrop-blur-[1px] flex items-center justify-center">
                  <div className="px-3.5 py-2 rounded-lg bg-[#FCFBF8] border border-[#DFD9CE] text-xs text-[#1E1D1B] flex items-center gap-2 shadow-sm">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#B25749]" />
                    <span>{ui.rendering}</span>
                  </div>
                </div>
              )}
            </div>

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
          </div>

          {/* Right: Caption + Actions */}
          <div className="lg:col-span-6 flex flex-col justify-between space-y-5">
            <div className="space-y-4">
              <div className="rounded-xl bg-[#F6F3EC] border border-[#E5DFD5] p-3.5 text-xs text-[#4A463F] leading-relaxed">
                {ui.qrTip}
              </div>

              {toastMsg && (
                <div className="rounded-xl bg-[#E3F3EB] border border-[#2E7D5B]/40 px-3.5 py-2.5 text-xs text-[#1F6547] flex items-center gap-2">
                  <Check className="w-4 h-4 shrink-0" />
                  <span>{toastMsg}</span>
                </div>
              )}

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="compat-share-caption" className="text-xs font-medium text-[#1E1D1B]">
                    {ui.captionTitle}
                  </label>
                  <button
                    type="button"
                    onClick={copyCaption}
                    className="inline-flex items-center gap-1 text-xs text-[#B25749] hover:text-[#8C3B2F] font-medium cursor-pointer"
                  >
                    {copiedCaption ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedCaption ? ui.copiedBtn : ui.copyBtn}</span>
                  </button>
                </div>

                <textarea
                  id="compat-share-caption"
                  rows={8}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  className="w-full rounded-xl bg-[#F6F3EC]/70 border border-[#DFD9CE] p-3 text-xs leading-relaxed text-[#2F2D29] focus:outline-none focus:border-[#1E1D1B] resize-none"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-[#EDE8DF] flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                disabled={!posterUrl || isRendering}
                onClick={handleDownload}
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
