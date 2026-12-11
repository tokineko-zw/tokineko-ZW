import React, { useState } from 'react';
import { Check, Copy, Gift, RefreshCw, Share2, Sparkles, Unlock } from 'lucide-react';
import type { Lang } from '../lib/i18n';
import { pick, type MemberProfile } from '../lib/memberClient';
import type { AuthPromptReason } from './MemberAuthModal';

interface PalmReferralCardProps {
  lang: Lang;
  member: MemberProfile | null;
  threshold?: number;
  onOpenAuth: (reason?: AuthPromptReason) => void;
  onRefreshMember?: () => Promise<MemberProfile | null>;
  onApplyRewardCode: (code: string) => void;
}

export function PalmReferralCard({
  lang,
  member,
  threshold = 2,
  onOpenAuth,
  onRefreshMember,
  onApplyRewardCode,
}: PalmReferralCardProps) {
  const [copied, setCopied] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  if (!member) {
    return (
      <section className="rounded-2xl bg-gradient-to-br from-[#FAF2EE] via-[#FCFBF8] to-[#F6F1E7] border border-[#DFC5BD] p-4 sm:p-5 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#B25749]">
              <Gift className="w-3.5 h-3.5" />
              <span>
                {pick(lang, {
                  cn: `好友裂变免单 · 邀请 ${threshold} 人免费解锁 1 次`,
                  tw: `好友裂變免單 · 邀請 ${threshold} 人免費解鎖 1 次`,
                  ja: `招待特典 · 友だち ${threshold} 名招待で 1 回無料`,
                })}
              </span>
            </div>
            <div className="text-sm font-serif font-semibold text-[#1E1D1B]">
              {pick(lang, {
                cn: `不想付费？邀 ${threshold} 位好友体验排盘即可免费看手相`,
                tw: `不想付費？邀 ${threshold} 位好友體驗排盤即可免費看手相`,
                ja: `友だち ${threshold} 名の無料登録＆命盤作成で手相初診が 1 回無料`,
              })}
            </div>
          </div>
        </div>

        <p className="text-xs text-[#5C544B] leading-relaxed">
          {pick(lang, {
            cn: `登录会员领取专属邀请链接，每满 ${threshold} 位好友通过您的链接注册并完成 1 次免费八字/紫微/合盘，系统自动发放 1 次《手相精批初诊书》免费解锁码。`,
            tw: `登入會員領取專屬邀請連結，每滿 ${threshold} 位好友透過您的連結註冊並完成 1 次免費八字／紫微／合盤，系統自動發放 1 次《手相精批初診書》免費解鎖碼。`,
            ja: `会員ログインして専用リンクをシェア。友だち ${threshold} 名が登録して1回無料命盤を作成すると、《手相精批初診書》の無料コードが自動発行されます。`,
          })}
        </p>

        <button
          type="button"
          onClick={() => onOpenAuth('palm_referral')}
          className="w-full h-10 px-4 rounded-xl bg-[#1E1D1B] hover:bg-[#32302C] text-[#FCFBF8] text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5 text-[#E7B5AC]" />
          <span>
            {pick(lang, {
              cn: '免费登录 / 注册，领取我的邀请链接',
              tw: '免費登入／註冊，領取我的邀請連結',
              ja: '無料ログイン・登録して招待リンクを取得',
            })}
          </span>
        </button>
      </section>
    );
  }

  const { referral } = member;
  const maxReached = referral.maxRewards > 0 && referral.rewards.length >= referral.maxRewards;
  const remaining = Math.max(0, referral.threshold - referral.progress);

  const shareMessage = pick(lang, {
    cn: `我在「时猫观象」测真太阳时八字 × 紫微命盘与宋式手相，质感超赞！点我的专属链接注册并免费排一次盘，帮我助力解锁免费看手相：\n${referral.link}`,
    tw: `我在「時猫觀象」測真太陽時八字 × 紫微命盤與宋式手相，質感超讚！點我的專屬連結註冊並免費排一次盤，幫我助力解鎖免費看手相：\n${referral.link}`,
    ja: `「時猫観象」の四柱推命×紫微斗数と宋式AI手相がすごく精密です！この招待リンクから無料登録＆命盤作成で応援してください：\n${referral.link}`,
  });

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareMessage);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const lineHref = `https://social-plugins.line.me/lineit/share?url=${encodeURIComponent(referral.link)}&text=${encodeURIComponent(shareMessage)}`;
  const threadsHref = `https://www.threads.net/intent/post?text=${encodeURIComponent(shareMessage)}`;
  const xHref = `https://x.com/intent/tweet?text=${encodeURIComponent(shareMessage)}`;

  return (
    <section className="rounded-2xl bg-gradient-to-br from-[#FAF2EE] via-[#FCFBF8] to-[#F6F1E7] border border-[#DFC5BD] p-4 sm:p-5 space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 text-xs font-serif font-semibold text-[#9A3327]">
          <Gift className="w-3.5 h-3.5 text-[#B25749]" />
          <span>
            {pick(lang, {
              cn: `邀请 ${referral.threshold} 人免费解锁 1 次手相`,
              tw: `邀請 ${referral.threshold} 人免費解鎖 1 次手相`,
              ja: `友だち ${referral.threshold} 名招待で手相 1 回無料`,
            })}
          </span>
        </div>

        {onRefreshMember && (
          <button
            type="button"
            onClick={async () => {
              setRefreshing(true);
              await onRefreshMember();
              setRefreshing(false);
            }}
            className="text-[11px] text-[#7A6A55] hover:text-[#1E1D1B] inline-flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw className={`w-3 h-3 ${refreshing ? 'animate-spin' : ''}`} />
            <span>{pick(lang, { cn: '刷新助力', tw: '更新進度', ja: '進捗更新' })}</span>
          </button>
        )}
      </div>

      {/* Stamp Slots Progress */}
      <div className="rounded-xl bg-[#FCFBF8]/90 border border-[#E5DDD0] p-3 space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="text-[#4A463F]">
            {maxReached
              ? pick(lang, { cn: '已达免费奖励上限', tw: '已達免費獎勵上限', ja: '無料特典の上限に到達' })
              : pick(lang, {
                  cn: `本轮进度 ${referral.progress}/${referral.threshold} · 还差 ${remaining} 位好友完成排盘`,
                  tw: `本輪進度 ${referral.progress}/${referral.threshold} · 還差 ${remaining} 位好友完成排盤`,
                  ja: `進捗 ${referral.progress}/${referral.threshold} · あと ${remaining} 名の命盤作成で解放`,
                })}
          </span>
          {referral.pending > 0 && (
            <span className="text-[10.5px] text-[#8C6A32]">
              {pick(lang, {
                cn: `${referral.pending} 人待排盘`,
                tw: `${referral.pending} 人待排盤`,
                ja: `${referral.pending} 名作成待ち`,
              })}
            </span>
          )}
        </div>
        <div className="grid grid-cols-2 gap-2">
          {Array.from({ length: referral.threshold }, (_, idx) => {
            const filled = maxReached || idx < referral.progress;
            return (
              <div
                key={idx}
                className={`h-8 rounded-lg border text-[11px] font-medium flex items-center justify-center gap-1.5 ${
                  filled
                    ? 'bg-[#EEF6F1] border-[#9CC8AE] text-[#1E5638]'
                    : 'bg-[#F6F3EC] border-dashed border-[#D6CEC0] text-[#8C847A]'
                }`}
              >
                {filled ? <Check className="w-3.5 h-3.5" /> : <span className="font-mono">#{idx + 1}</span>}
                <span>
                  {filled
                    ? pick(lang, { cn: '好友已助力', tw: '好友已助力', ja: '招待達成' })
                    : pick(lang, { cn: '待邀请好友', tw: '待邀請好友', ja: '招待枠' })}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Available Free Reward Codes (1-Click Unlock) */}
      {referral.rewards.length > 0 && (
        <div className="space-y-1.5">
          {referral.rewards.map((rw) => (
            <div
              key={rw.code}
              className="rounded-xl bg-[#EEF6F1] border border-[#9CC8AE] px-3 py-2 flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="text-[10.5px] text-[#2E6B49] font-medium">
                  {pick(lang, { cn: '已获免费手相解锁码', tw: '已獲免費手相解鎖碼', ja: '獲得済み無料コード' })}
                </div>
                <div className="font-mono text-xs font-semibold text-[#1E4631] truncate">{rw.code}</div>
              </div>
              <button
                type="button"
                onClick={() => onApplyRewardCode(rw.code)}
                className="h-8 px-3 rounded-lg bg-[#2E6B49] hover:bg-[#235338] text-white text-[11px] font-medium inline-flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <Unlock className="w-3 h-3" />
                <span>{pick(lang, { cn: '立即免费解锁', tw: '立即免費解鎖', ja: '無料で解禁' })}</span>
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Copy + Social Share Buttons */}
      <div className="space-y-2">
        <button
          type="button"
          onClick={handleCopy}
          className="w-full h-9 px-3.5 rounded-xl bg-[#1E1D1B] hover:bg-[#32302C] text-[#FCFBF8] text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-[#8BE0AE]" /> : <Copy className="w-3.5 h-3.5" />}
          <span>
            {copied
              ? pick(lang, { cn: '已复制邀请文案与专属链接', tw: '已複製邀請文案與專屬連結', ja: '招待リンクをコピーしました' })
              : pick(lang, { cn: '一键复制专属邀请链接', tw: '一鍵複製專屬邀請連結', ja: '専用招待リンクをコピー' })}
          </span>
        </button>

        <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px]">
          <span className="text-[#7A7367]">
            {pick(lang, { cn: '快捷分享至：', tw: '快速分享至：', ja: 'SNSで招待：' })}
          </span>
          <div className="flex items-center gap-1.5">
            <a
              href={lineHref}
              target="_blank"
              rel="noopener noreferrer"
              className="h-7 px-2.5 rounded-lg bg-[#06C755] text-white font-medium inline-flex items-center gap-1"
            >
              <Share2 className="w-3 h-3" />
              <span>LINE</span>
            </a>
            <a
              href={threadsHref}
              target="_blank"
              rel="noopener noreferrer"
              className="h-7 px-2.5 rounded-lg bg-[#1E1D1B] text-[#FCFBF8] font-medium inline-flex items-center"
            >
              Threads
            </a>
            <a
              href={xHref}
              target="_blank"
              rel="noopener noreferrer"
              className="h-7 px-2.5 rounded-lg border border-[#CFC7BA] bg-[#FCFBF8] text-[#1E1D1B] font-medium inline-flex items-center"
            >
              X
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
