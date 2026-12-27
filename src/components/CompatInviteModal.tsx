import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Gift,
  HeartHandshake,
  Image as ImageIcon,
  Link2,
  Loader2,
  Share2,
  Sparkles,
  X,
} from 'lucide-react';
import type { FullChartResult, RelationType } from '../lib/astroEngine';
import type { Lang } from '../lib/i18n';
import { resolveChartPersona } from '../lib/spiritPersonas';
import {
  authErrorMessage,
  createCompatInvite,
  pick,
  type MemberProfile,
} from '../lib/memberClient';

interface CompatInviteModalProps {
  open: boolean;
  preview?: boolean;
  onClose: () => void;
  chart: FullChartResult;
  lang: Lang;
  member: MemberProfile | null;
  onRequireAuth: () => void;
  onCreated: () => void;
  onOpenPosterWithInviteUrl?: (inviteUrl: string) => void;
}

const RELATION_OPTIONS: {
  id: RelationType;
  label: { cn: string; tw: string; ja: string };
}[] = [
  { id: 'friendship', label: { cn: '挚友 · 朋友默契', tw: '摯友 · 朋友默契', ja: '親友・友だち相性' } },
  { id: 'romantic', label: { cn: '恋人 · 伴侣', tw: '戀人 · 伴侶', ja: '恋人・パートナー' } },
  { id: 'family', label: { cn: '父母 · 亲属家人', tw: '父母 · 親屬家人', ja: '親子・家族親族' } },
  { id: 'situationship', label: { cn: '暧昧 · 暗恋', tw: '曖昧 · 暗戀', ja: '片想い・曖昧な関係' } },
  { id: 'marriage', label: { cn: '结婚 · 长期', tw: '結婚 · 長期', ja: '結婚・長期相性' } },
  { id: 'business', label: { cn: '事业 · 合伙', tw: '事業 · 合夥', ja: '仕事・共同経営' } },
];

export function CompatInviteModal({
  open,
  preview,
  onClose,
  chart,
  lang,
  member,
  onRequireAuth,
  onCreated,
  onOpenPosterWithInviteUrl,
}: CompatInviteModalProps) {
  const persona = useMemo(() => resolveChartPersona(chart, lang), [chart, lang]);
  const [relationType, setRelationType] = useState<RelationType>('friendship');
  const [nickname, setNickname] = useState<string>('');
  const [expiresAt, setExpiresAt] = useState('');
  const [inviteUrl, setInviteUrl] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState<'link' | 'caption' | null>(null);

  useEffect(() => {
    if (!open) return;
    setNickname(chart.input.name?.trim() || member?.displayName || '');
    setInviteUrl('');
    setError('');
  }, [open, chart.input.name, member?.displayName]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const spiritName = persona.primarySpirit.copy[lang].name;
  const relLabel = pick(
    lang,
    RELATION_OPTIONS.find((r) => r.id === relationType)?.label || RELATION_OPTIONS[0].label
  );
  const displayNick =
    nickname.trim() || member?.displayName || pick(lang, { cn: '你的好友', tw: '你的好友', ja: '友だち' });

  const shareCaption = inviteUrl
    ? pick(lang, {
        cn: `我在「时猫观象」排好了八字 × 紫微命盘（核心神煞：【${spiritName}】），给你发了一封【${relLabel}】双人合盘邀请函！\n不用告诉我你的密码，点开链接输入出生日期就能立刻看我们两人的五行互补与契合度：\n${inviteUrl}\n#时猫观象 #双人合盘 #八字合盘 #紫微斗数`,
        tw: `我在「時猫觀象」排好了八字 × 紫微命盤（核心神煞：【${spiritName}】），給你發了一封【${relLabel}】雙人合盤邀請函！\n點開連結輸入你的出生日期，立刻揭曉我們兩人的五行互補與契合度：\n${inviteUrl}\n#時猫觀象 #雙人合盤 #八字合盤 #紫微斗數`,
        ja: `「時猫観象」で四柱推命×紫微斗数の命盤（守護星霊：【${spiritName}】）を作成しました！【${relLabel}】の相性合盤への招待リンクを送ります。\nリンクを開いて生年月日を入力するだけで二人の相性スコアがすぐ分かります：\n${inviteUrl}\n#時猫観象 #相性診断 #四柱推命 #紫微斗数`,
      })
    : '';

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!member) {
      onRequireAuth();
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await createCompatInvite(chart.input, relationType, displayNick);
      setExpiresAt(res.expiresAt);
      setInviteUrl(res.url);
      onCreated();
    } catch (err) {
      const code = err instanceof Error ? err.message : 'UNKNOWN';
      if (code === 'LOGIN_REQUIRED') {
        onRequireAuth();
        return;
      }
      setError(authErrorMessage(code, lang));
    } finally {
      setLoading(false);
    }
  };

  const copyText = async (which: 'link' | 'caption', val: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopied(which);
      window.setTimeout(() => setCopied((prev) => (prev === which ? null : prev)), 1800);
    } catch {
      // ignore
    }
  };

  const supportsNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  const handleNativeShare = async () => {
    if (!inviteUrl || !supportsNativeShare) return;
    try {
      await navigator.share({
        title: pick(lang, {
          cn: `${displayNick} 邀请你测双人合盘｜时猫观象`,
          tw: `${displayNick} 邀請你測雙人合盤｜時猫觀象`,
          ja: `${displayNick}さんから相性合盤の招待｜時猫観象`,
        }),
        text: shareCaption,
        url: inviteUrl,
      });
    } catch {
      // dismissed
    }
  };

  const lineHref = inviteUrl
    ? `https://social-plugins.line.me/lineit/share?url=${encodeURIComponent(inviteUrl)}&text=${encodeURIComponent(shareCaption)}`
    : '#';
  const confirmPublicShare = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (!window.confirm(pick(lang, {
      cn: '公开发布后，任何看到链接的人都能获取生辰资料。仍要继续吗？',
      tw: '公開發佈後，任何看到連結的人都能取得生辰資料。仍要繼續嗎？',
      ja: '公開するとリンクを見た人が出生情報を取得できます。続けますか？',
    }))) event.preventDefault();
  };
  const threadsHref = inviteUrl
    ? `https://www.threads.net/intent/post?text=${encodeURIComponent(shareCaption)}`
    : '#';
  const xHref = inviteUrl
    ? `https://x.com/intent/tweet?text=${encodeURIComponent(shareCaption)}`
    : '#';

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#1E1D1B]/50 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[92vh] rounded-2xl bg-[#FCFBF8] border border-[#DDD5C7] shadow-[0_28px_70px_-20px_rgba(30,29,27,0.45)] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#EDE8DF] flex items-start justify-between gap-3 shrink-0">
          <div className="space-y-0.5">
            <div className="text-[10px] font-mono tracking-[0.2em] text-[#B25749] uppercase">
              COMPATIBILITY INVITE
            </div>
            <h2 className="text-lg font-serif font-semibold text-[#1E1D1B]">
              {pick(lang, {
                cn: '生成双人合盘邀请函 · 分享邀好友合盘',
                tw: '產生雙人合盤邀請函 · 分享邀好友合盤',
                ja: '相性合盤の招待リンクを作成・SNSシェア',
              })}
            </h2>
            <p className="text-xs text-[#6A655D]">
              {pick(lang, {
                cn: '生成邀请会在服务器保存生辰资料。任何持有链接的人均可获取你的出生日期、时间和城市，请仅私下分享给信任的人。',
                tw: '產生邀請會在伺服器儲存生辰資料。任何持有連結的人均可取得你的出生日期、時間與城市，請僅私下分享給信任的人。',
                ja: '招待を作成すると出生情報がサーバーに保存されます。リンクを知る人は生年月日・出生時刻・都市を取得できます。信頼できる相手にだけ共有してください。',
              })}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-lg text-[#6A655D] hover:text-[#1E1D1B] hover:bg-[#F2ECE2] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto p-5 space-y-4">
          {/* Current Chart Summary Strip */}
          <div className="rounded-xl bg-[#F6F3EC] border border-[#E5DFD5] px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <Sparkles className="w-3.5 h-3.5 text-[#B25749] shrink-0" />
              <span className="font-serif font-medium text-[#1E1D1B] truncate">
                {pick(lang, { cn: '我的代表星灵', tw: '我的代表星靈', ja: 'あなたの星霊' })}：{spiritName}
              </span>
            </div>
            <span className="text-[11px] text-[#8C7A62] shrink-0">
              {pick(lang, { cn: '日主', tw: '日主', ja: '日干' })} {chart.bazi.dayMaster}
            </span>
          </div>

          <form onSubmit={handleGenerate} className="space-y-3.5">
            {/* Nickname */}
            <div className="space-y-1">
              <label className="text-xs font-medium text-[#1E1D1B] block">
                {pick(lang, {
                  cn: '向对方展示的称呼',
                  tw: '向對方展示的稱呼',
                  ja: '相手に表示するニックネーム',
                })}
              </label>
              <input
                type="text"
                value={nickname}
                onChange={(e) => {
                  setNickname(e.target.value);
                  setInviteUrl('');
                }}
                maxLength={24}
                placeholder={pick(lang, { cn: '输入您的昵称…', tw: '輸入您的暱稱…', ja: 'ニックネームを入力…' })}
                className="w-full h-10 px-3.5 rounded-xl bg-[#F6F3EC] border border-[#DFD9CE] text-xs text-[#1E1D1B] focus:outline-none focus:border-[#1E1D1B]"
              />
            </div>

            {/* Relationship Type */}
            <div className="space-y-1.5">
              <span className="text-xs font-medium text-[#1E1D1B] block">
                {pick(lang, { cn: '选择想测的合盘关系', tw: '選擇想測的合盤關係', ja: '診断したい関係性' })}
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {RELATION_OPTIONS.map((opt) => {
                  const active = relationType === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setRelationType(opt.id);
                        setInviteUrl('');
                      }}
                      className={`h-9 px-3 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#1E1D1B] text-[#FCFBF8] border-[#1E1D1B]'
                          : 'bg-[#F6F3EC] text-[#4A463F] border-[#DFD9CE] hover:border-[#B25749]'
                      }`}
                    >
                      {pick(lang, opt.label)}
                    </button>
                  );
                })}
              </div>
            </div>

            {error && (
              <div className="rounded-xl bg-[#FDECE9] border border-[#E5B8B0] px-3 py-2 text-xs text-[#9A3327]">
                {error}
              </div>
            )}

            {!inviteUrl && member && (
              <label className="flex items-center gap-2 text-xs text-[#1E1D1B]">
                <input required type="checkbox" />
                {pick(lang, { cn: '同意共享生辰资料。新链接 7 天内有效，可在会员中心撤销。', tw: '同意分享生辰資料。新連結 7 天內有效，可在會員中心撤銷。', ja: '出生情報の共有に同意します。新規リンクは7日間有効で、会員ページから取り消せます。' })}
              </label>
            )}
            {!inviteUrl && (
              <button
                type="submit"
                disabled={loading}
                className="w-full h-11 rounded-xl bg-[#B25749] hover:bg-[#9B483B] disabled:opacity-60 text-[#FCFBF8] text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <HeartHandshake className="w-4 h-4" />
                )}
                <span>
                  {member
                    ? pick(lang, { cn: '一键生成专属合盘邀请链接', tw: '一鍵產生專屬合盤邀請連結', ja: '専用招待リンクを発行する' })
                    : pick(lang, { cn: '登录会员并生成合盘邀请链接', tw: '登入會員並產生合盤邀請連結', ja: 'ログインして招待リンクを発行' })}
                </span>
              </button>
            )}
          </form>

          {/* Generated Share Link & Social Actions */}
          {inviteUrl && (
            <div className="space-y-3.5 pt-2 border-t border-[#EDE8DF]">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#2E5E44] inline-flex items-center gap-1">
                    <Link2 className="w-3.5 h-3.5" />
                    <span>
                      {pick(lang, { cn: '专属合盘邀请链接已就绪', tw: '專屬合盤邀請連結已就緒', ja: '招待リンクが発行されました' })}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText('link', inviteUrl)}
                    className="text-[#B25749] hover:underline font-medium inline-flex items-center gap-1 cursor-pointer"
                  >
                    {copied === 'link' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>
                      {copied === 'link'
                        ? pick(lang, { cn: '已复制链接', tw: '已複製連結', ja: 'コピー済' })
                        : pick(lang, { cn: '仅复制链接', tw: '僅複製連結', ja: 'URLのみコピー' })}
                    </span>
                  </button>
                </div>
                <input
                  type="text"
                  readOnly
                  value={inviteUrl}
                  className="w-full h-9 px-3 rounded-xl bg-[#EEF6F1] border border-[#BBD9C6] font-mono text-[11px] text-[#1E4631]"
                />
              </div>

              {expiresAt && (
                <p className="text-xs text-[#4A3E66]">
                  {pick(lang, { cn: '有效至', tw: '有效至', ja: '有効期限' })}{' '}
                  <time dateTime={expiresAt}>{new Date(expiresAt).toLocaleString(lang, { timeZoneName: 'short' })}</time>
                </p>
              )}

              {!preview && <>
              {/* Editable Caption */}
              <div className="space-y-1.5">
                <span className="text-xs font-medium text-[#1E1D1B] block">
                  {pick(lang, { cn: '社交媒体邀请文案', tw: '社群媒體邀請文案', ja: 'SNSシェア用メッセージ' })}
                </span>
                <textarea
                  rows={4}
                  readOnly
                  value={shareCaption}
                  className="w-full rounded-xl bg-[#F6F3EC] border border-[#DFD9CE] p-3 text-xs leading-relaxed text-[#2F2D29] resize-none"
                />
              </div>

              {/* Primary Copy + Native Share */}
              <div className="flex flex-col sm:flex-row gap-2">
                <button
                  type="button"
                  onClick={() => copyText('caption', shareCaption)}
                  className="flex-1 h-10 px-4 rounded-xl bg-[#1E1D1B] hover:bg-[#32302C] text-[#FCFBF8] text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {copied === 'caption' ? <Check className="w-3.5 h-3.5 text-[#8BE0AE]" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>
                    {copied === 'caption'
                      ? pick(lang, { cn: '已复制邀请文案 + 链接', tw: '已複製邀請文案＋連結', ja: '招待文＋URLをコピー済' })
                      : pick(lang, { cn: '复制邀请文案 + 链接（发微信/IG/小红书）', tw: '複製邀請文案＋連結（發 LINE / IG / 微信）', ja: '招待文＋リンクを一括コピー' })}
                  </span>
                </button>
                {supportsNativeShare && (
                  <button
                    type="button"
                    onClick={handleNativeShare}
                    className="h-10 px-4 rounded-xl border border-[#CFC7BA] bg-[#FCFBF8] hover:bg-[#F6F3EC] text-[#1E1D1B] text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Share2 className="w-3.5 h-3.5 text-[#B25749]" />
                    <span>{pick(lang, { cn: '系统分享', tw: '系統分享', ja: '共有シート' })}</span>
                  </button>
                )}
              </div>

              {/* Social Direct Intents + Poster Bridge */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <a
                    href={lineHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-8 px-3 rounded-lg bg-[#06C755] hover:bg-[#05B34C] text-white text-xs font-medium inline-flex items-center gap-1"
                  >
                    <Share2 className="w-3 h-3" />
                    <span>LINE</span>
                  </a>
                  <a
                    href={threadsHref}
                    onClick={confirmPublicShare}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-8 px-3 rounded-lg bg-[#1E1D1B] text-[#FCFBF8] text-xs font-medium inline-flex items-center"
                  >
                    Threads
                  </a>
                  <a
                    href={xHref}
                    onClick={confirmPublicShare}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-8 px-3 rounded-lg border border-[#CFC7BA] bg-[#FCFBF8] text-[#1E1D1B] text-xs font-medium inline-flex items-center"
                  >
                    X (Twitter)
                  </a>
                </div>

                {onOpenPosterWithInviteUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenPosterWithInviteUrl(inviteUrl);
                      onClose();
                    }}
                    className="h-8 px-3 rounded-lg border border-[#B25749] bg-[#FAF2EE] text-[#9A3327] hover:bg-[#B25749] hover:text-[#FCFBF8] text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                    <span>
                      {pick(lang, { cn: '配星灵海报一起发', tw: '配星靈海報一起發', ja: '星霊ポスターと一緒に共有' })}
                    </span>
                  </button>
                )}
              </div>
              </>}
            </div>
          )}

          {preview ? (
            <p className="text-xs text-[#6A655D]">{pick(lang, {
              cn:'预览链接仅限有权访问本站的人使用，不发放奖励。请勿公开生辰。',
              tw:'預覽連結僅限有權存取本站的人使用，不發放獎勵。請勿公開生辰。',
              ja:'閲覧権限のある方のみ利用できます。特典はありません。出生情報を公開しないでください。'
            })}</p>
          ) : (
          <div className="rounded-xl bg-[#FAF2EE]/80 border border-[#E5CFC9] px-3.5 py-2.5 text-[11px] text-[#6E342B] leading-relaxed flex items-start gap-2">
            <Gift className="w-3.5 h-3.5 text-[#B25749] shrink-0 mt-0.5" />
            <span>
              {pick(lang, {
                cn: '邀请奖励：好友通过您的合盘链接完成合盘并免费注册会员，同样自动计入您的「邀请 2 人免费看手相」进度！',
                tw: '邀請獎勵：好友透過您的合盤連結完成合盤並免費註冊會員，同樣自動計入您的「邀請 2 人免費看手相」進度！',
                ja: 'W特典：この相性リンクから友だちが合盤＆無料登録すると、「2名招待で手相1回無料」のカウントにも自動加算されます！',
              })}
            </span>
          </div>)}
        </div>
      </div>
    </div>
  );
}
