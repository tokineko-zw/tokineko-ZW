import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Copy,
  Gift,
  Hand,
  Loader2,
  LogOut,
  RefreshCw,
  Share2,
  Sparkles,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import type { PublicUserProfile } from '../lib/cmsTypes';
import type { Lang } from '../lib/i18n';

interface UserAuthModalProps {
  open: boolean;
  onClose: () => void;
  lang: Lang;
  user: PublicUserProfile | null;
  authToken: string | null;
  initialMode?: 'login' | 'register';
  incomingRefCode?: string;
  incomingReferrerName?: string | null;
  onAuthSuccess: (token: string, profile: PublicUserProfile) => void;
  onRefreshUser: () => Promise<void>;
  onLogout: () => void;
  onGoPalmWithCredit: () => void;
}

export function UserAuthModal({
  open,
  onClose,
  lang,
  user,
  initialMode = 'register',
  incomingRefCode = '',
  incomingReferrerName = null,
  onAuthSuccess,
  onRefreshUser,
  onLogout,
  onGoPalmWithCredit,
}: UserAuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nickname, setNickname] = useState('');
  const [refInput, setRefInput] = useState(incomingRefCode);
  const [submitting, setSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [copiedType, setCopiedType] = useState<'link' | 'copy' | null>(null);

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setErrorMsg('');
      if (incomingRefCode) {
        setRefInput(incomingRefCode);
      }
    }
  }, [open, initialMode, incomingRefCode]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const ui = useMemo(() => {
    if (lang === 'ja-JP') {
      return {
        guestKicker: 'MEMBER · 観象アカウント＆招待特典',
        guestTitle: '会員登録で「2名招待 → AI手相鑑定1回無料」',
        tabRegister: '新規登録',
        tabLogin: 'ログイン',
        emailLabel: 'メールアドレス',
        emailPlaceholder: 'you@example.com',
        passwordLabel: 'パスワード（6文字以上）',
        passwordPlaceholder: '6文字以上で入力してください',
        nicknameLabel: 'ニックネーム',
        nicknamePlaceholder: '例：星月・ひなた',
        refLabel: '招待コード（任意）',
        refPlaceholder: '招待リンクから来た場合は自動入力されます',
        submitRegister: '登録して専用招待リンクを取得',
        submitLogin: 'ログインする',
        invitedBanner: (name: string) =>
          `ご友人「${name}」からの招待リンクです。登録するとご友人の無料手相解放にカウントされます。`,
        ruleFootnote: '専用リンクをSNSでシェアし、2名以上の新規登録が完了するたびに「AI手相初診」1回無料が付与されます（最大5回）。',
        memberKicker: 'MEMBER HUB · 招待シェア特典',
        memberTitle: 'SNSシェアで手相鑑定を無料解放',
        creditsReady: (n: number) => `無料手相クレジット：${n} 回利用可能`,
        creditsEmpty: (rem: number) => `あと ${rem} 名の登録で「AI手相初診 1回無料」を解放`,
        useFreePalmBtn: '無料クレジットで今すぐ手相を観る',
        progressTitle: '招待シェア進捗',
        registeredCount: '招待登録済み',
        visitCount: 'リンク閲覧数',
        earnedCount: '獲得済み無料回数',
        linkLabel: 'あなたの専用SNSシェアリンク',
        copyLink: 'リンクをコピー',
        copyCaption: 'SNS投稿文をコピー',
        copied: 'コピー済み',
        nativeShare: 'SNSへシェア',
        refreshBtn: '進捗を更新',
        recentInvitees: '最近の招待履歴',
        noInvitees: 'まだ招待登録がありません。SNSやLINEで専用リンクを2名以上にシェアしてみましょう。',
        logoutBtn: 'ログアウト',
      };
    }
    if (lang === 'zh-CN') {
      return {
        guestKicker: 'MEMBER · 观象账号与分享福利',
        guestTitle: '注册登录 · 分享 2 位好友免费测一次手相',
        tabRegister: '免费注册',
        tabLogin: '账号登录',
        emailLabel: '电子邮箱',
        emailPlaceholder: 'name@example.com',
        passwordLabel: '登录密码（至少 6 位）',
        passwordPlaceholder: '请输入 6 位以上密码',
        nicknameLabel: '称呼 / 昵称',
        nicknamePlaceholder: '如：清风、小猫（用于展示给好友）',
        refLabel: '好友邀请码（选填）',
        refPlaceholder: '通过好友链接打开将自动填入',
        submitRegister: '立即注册并领取专属分享链接',
        submitLogin: '登录账号',
        invitedBanner: (name: string) =>
          `受好友「${name}」邀请来到时猫观象！完成注册即可为对方助力解锁免费 AI 手相精批。`,
        ruleFootnote: '每分享给 2 位及以上新好友通过你的专属链接注册，即可免费获赠 1 次《宋式 AI 手相精批》（最高累计 5 次）。',
        memberKicker: 'MEMBER HUB · 社媒分享福利中心',
        memberTitle: '分享 2 位好友 · 免费测一次宋式 AI 手相',
        creditsReady: (n: number) => `当前可用免费手相额度：${n} 次`,
        creditsEmpty: (rem: number) => `还差 ${rem} 位新好友注册，即可解锁 1 次免费手相精批`,
        useFreePalmBtn: '立即使用免费额度测手相',
        progressTitle: '社媒分享邀请进度',
        registeredCount: '已成功邀请',
        visitCount: '链接打开人数',
        earnedCount: '累计获赠次数',
        linkLabel: '你的专属社媒分享链接（朋友圈 / 小红书 / Threads / LINE）',
        copyLink: '复制专属链接',
        copyCaption: '一键复制分享文案',
        copied: '已复制',
        nativeShare: '系统分享',
        refreshBtn: '刷新进度',
        recentInvitees: '已助力好友记录',
        noInvitees: '暂未有好友通过链接完成注册，把专属链接或文案发给 2 位朋友试试吧。',
        logoutBtn: '退出登录',
      };
    }
    return {
      guestKicker: 'MEMBER · 觀象帳號與分享福利',
      guestTitle: '註冊登入 · 分享 2 位好友免費測一次手相',
      tabRegister: '免費註冊',
      tabLogin: '帳號登入',
      emailLabel: '電子信箱',
      emailPlaceholder: 'name@example.com',
      passwordLabel: '登入密碼（至少 6 位）',
      passwordPlaceholder: '請輸入 6 位以上密碼',
      nicknameLabel: '稱呼 / 暱稱',
      nicknamePlaceholder: '如：清風、小猫（用於顯示給好友）',
      refLabel: '好友邀請碼（選填）',
      refPlaceholder: '透過好友分享連結打開會自動帶入',
      submitRegister: '立即註冊並領取專屬分享連結',
      submitLogin: '登入帳號',
      invitedBanner: (name: string) =>
        `受好友「${name}」邀請來到時猫觀象！完成註冊即可為對方助力解鎖免費 AI 手相精批。`,
      ruleFootnote: '每分享給 2 位以上新好友透過你的專屬連結註冊，即可免費獲贈 1 次《宋式 AI 手相精批》（最高累計 5 次）。',
      memberKicker: 'MEMBER HUB · 社群分享福利中心',
      memberTitle: '分享 2 位好友 · 免費測一次宋式 AI 手相',
      creditsReady: (n: number) => `目前可用免費手相額度：${n} 次`,
      creditsEmpty: (rem: number) => `尚差 ${rem} 位新好友註冊，即可解鎖 1 次免費手相精批`,
      useFreePalmBtn: '立即使用免費額度測手相',
      progressTitle: '社群分享邀請進度',
      registeredCount: '已成功邀請',
      visitCount: '連結點開人數',
      earnedCount: '累計獲贈次數',
      linkLabel: '你的專屬社群分享連結（Threads / IG / LINE / 小紅書 / 朋友圈）',
      copyLink: '複製專屬連結',
      copyCaption: '一鍵複製分享文案',
      copied: '已複製',
      nativeShare: '系統分享',
      refreshBtn: '刷新進度',
      recentInvitees: '已助力好友紀錄',
      noInvitees: '尚無好友透過連結完成註冊，把專屬連結或文案分享給 2 位朋友試試吧。',
      logoutBtn: '退出登入',
    };
  }, [lang]);

  if (!open) return null;

  const shareOrigin = typeof window !== 'undefined' ? window.location.origin : 'https://shimaolab.com';
  const shareUrl = user ? `${shareOrigin}/palm?ref=${encodeURIComponent(user.referralCode)}` : '';
  const shareCaption = user
    ? lang === 'ja-JP'
      ? `最近見つけた宋代ミニマル風の四柱推命×紫微斗数×AI手相サイト「時猫観象」がすごく繊細で当たります！こちらから登録すると私の無料手相の応援になります：${shareUrl}`
      : lang === 'zh-CN'
        ? `刚发现一个超雅致的宋式极简八字×紫微×AI手相网站「时猫观象」，免费真太阳时排盘很准！点我专属链接注册就能帮我解锁一次免费宋式手相精批，你也快来看看：${shareUrl}`
        : `剛發現一個超雅致的宋式極簡八字×紫微×AI手相網站「時猫觀象」，免費真太陽時排盤很準！點我專屬連結註冊就能幫我解鎖一次免費宋式手相精批，你也快來看看：${shareUrl}`
    : '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      const endpoint = mode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const payload =
        mode === 'register'
          ? {
              email: email.trim(),
              password,
              nickname: nickname.trim(),
              referralCode: refInput.trim().toUpperCase(),
            }
          : {
              email: email.trim(),
              password,
            };
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        token?: string;
        user?: PublicUserProfile;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.token || !data.user) {
        setErrorMsg(
          data.error ||
            (lang === 'ja-JP'
              ? '処理に失敗しました。入力内容をご確認ください。'
              : lang === 'zh-CN'
                ? '提交失败，请检查输入信息后重试。'
                : '提交失敗，請檢查輸入資訊後重試。')
        );
        return;
      }
      setPassword('');
      onAuthSuccess(data.token, data.user);
    } catch {
      setErrorMsg(
        lang === 'ja-JP'
          ? 'ネットワークエラーが発生しました。'
          : lang === 'zh-CN'
            ? '网络连接异常，请稍后重试。'
            : '網路連線異常，請稍後重試。'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopy = async (text: string, type: 'link' | 'copy') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(type);
      window.setTimeout(() => setCopiedType(null), 1800);
    } catch {
      // Ignore clipboard restriction
    }
  };

  const handleNativeShare = async () => {
    if (!shareUrl || typeof navigator === 'undefined' || !navigator.share) return;
    try {
      await navigator.share({
        title: lang === 'ja-JP' ? '時猫観象 · 宋式AI手相＆四柱推命' : '時猫觀象 · 宋式 AI 手相與真太陽時排盤',
        text: shareCaption,
        url: shareUrl,
      });
    } catch {
      // User dismissed share sheet
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await onRefreshUser();
    } finally {
      setRefreshing(false);
    }
  };

  const currentCycleCount = user
    ? user.referralCreditsEarned >= user.maxReferralCredits
      ? user.referralsPerReward
      : user.qualifiedReferrals % user.referralsPerReward
    : 0;
  const progressPct = user
    ? user.freePalmCredits > 0 && currentCycleCount === 0
      ? 100
      : Math.min(100, Math.round((currentCycleCount / user.referralsPerReward) * 100))
    : 0;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1E1D1B]/55 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={user ? ui.memberTitle : ui.guestTitle}
    >
      <div
        className="w-full max-w-lg bg-[#FCFBF8] border border-[#DDD4E3] rounded-2xl shadow-2xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Header */}
        <div className="flex items-start justify-between gap-3 px-6 pt-5 pb-4 border-b border-[#EAE3EF]">
          <div className="space-y-1">
            <div className="text-[11px] font-mono tracking-[0.16em] text-[#6B5A78]">
              {user ? ui.memberKicker : ui.guestKicker}
            </div>
            <h2 className="text-lg sm:text-xl font-serif font-semibold text-[#1E1D1B]">
              {user ? ui.memberTitle : ui.guestTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#6A655D] hover:text-[#1E1D1B] hover:bg-[#F3EFF6] transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* BODY: Guest Login / Register Form */}
        {!user ? (
          <div className="p-6 space-y-5">
            {/* Mode Switcher */}
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#F3EFF6] border border-[#E2DAE8]">
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setErrorMsg('');
                }}
                className={`h-9 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  mode === 'register'
                    ? 'bg-[#463753] text-[#FCFBF8] shadow-2xs'
                    : 'text-[#5C5563] hover:text-[#1E1D1B]'
                }`}
              >
                {ui.tabRegister}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setErrorMsg('');
                }}
                className={`h-9 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  mode === 'login'
                    ? 'bg-[#463753] text-[#FCFBF8] shadow-2xs'
                    : 'text-[#5C5563] hover:text-[#1E1D1B]'
                }`}
              >
                {ui.tabLogin}
              </button>
            </div>

            {mode === 'register' && incomingReferrerName && (
              <div className="rounded-xl bg-[#F3EFF6] border border-[#C9B9D6] px-4 py-3 text-xs text-[#463753] flex items-start gap-2.5 leading-relaxed">
                <Gift className="w-4 h-4 text-[#5E4C6C] shrink-0 mt-0.5" />
                <span>{ui.invitedBanner(incomingReferrerName)}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              {mode === 'register' && (
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#4A463F]">
                    {ui.nicknameLabel}
                  </label>
                  <input
                    type="text"
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    placeholder={ui.nicknamePlaceholder}
                    maxLength={24}
                    className="w-full h-10 px-3.5 rounded-xl bg-[#F6F3EC] border border-[#DDD4E3] text-sm text-[#1E1D1B] placeholder:text-[#9A9389] focus:outline-none focus:border-[#5E4C6C]"
                  />
                </div>
              )}

              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#4A463F]">
                  {ui.emailLabel}
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={ui.emailPlaceholder}
                  autoComplete="email"
                  className="w-full h-10 px-3.5 rounded-xl bg-[#F6F3EC] border border-[#DDD4E3] text-sm text-[#1E1D1B] placeholder:text-[#9A9389] focus:outline-none focus:border-[#5E4C6C]"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#4A463F]">
                  {ui.passwordLabel}
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  maxLength={128}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={ui.passwordPlaceholder}
                  autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                  className="w-full h-10 px-3.5 rounded-xl bg-[#F6F3EC] border border-[#DDD4E3] text-sm text-[#1E1D1B] placeholder:text-[#9A9389] focus:outline-none focus:border-[#5E4C6C]"
                />
              </div>

              {mode === 'register' && (
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#4A463F]">
                    {ui.refLabel}
                  </label>
                  <input
                    type="text"
                    value={refInput}
                    onChange={(e) => setRefInput(e.target.value.toUpperCase())}
                    placeholder={ui.refPlaceholder}
                    maxLength={16}
                    className="w-full h-10 px-3.5 rounded-xl bg-[#F6F3EC] border border-[#DDD4E3] font-mono text-sm tracking-wider text-[#1E1D1B] placeholder:font-sans placeholder:tracking-normal placeholder:text-[#9A9389] focus:outline-none focus:border-[#5E4C6C]"
                  />
                </div>
              )}

              {errorMsg && (
                <div className="rounded-xl bg-[#FDECE9] border border-[#E5B8B0] px-3.5 py-2.5 text-xs text-[#9E3C2F] flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-11 px-5 rounded-xl bg-[#463753] hover:bg-[#5E4C6C] disabled:opacity-60 text-[#FCFBF8] text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <span>{mode === 'register' ? ui.submitRegister : ui.submitLogin}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            <div className="rounded-xl bg-[#F6F3EC]/85 border border-[#E5DFD5] px-4 py-3 text-[11px] text-[#5C5563] leading-relaxed flex items-start gap-2">
              <Sparkles className="w-3.5 h-3.5 text-[#5E4C6C] shrink-0 mt-0.5" />
              <span>{ui.ruleFootnote}</span>
            </div>
          </div>
        ) : (
          /* BODY: Logged-In Member Referral & Free Palm Hub */
          <div className="p-6 space-y-5">
            {/* User Identity & Free Credit Callout */}
            <div className="rounded-2xl bg-gradient-to-br from-[#F4F0F7] to-[#FCFBF8] border border-[#D4C7DE] p-4 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-[#463753] text-[#FCFBF8] flex items-center justify-center font-serif text-sm font-semibold shrink-0">
                    {user.nickname.slice(0, 1)}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-serif font-semibold text-[#1E1D1B] truncate">
                      {user.nickname}
                    </div>
                    <div className="text-[11px] text-[#6B5A78] truncate font-mono">{user.email}</div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleRefresh}
                  disabled={refreshing}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#D4CADB] bg-[#FCFBF8] text-[11px] text-[#5E4C6C] hover:bg-[#F3EFF6] transition-colors cursor-pointer shrink-0"
                >
                  <RefreshCw className={`w-3 h-3 ${refreshing ? 'animate-spin' : ''}`} />
                  <span>{ui.refreshBtn}</span>
                </button>
              </div>

              <div className="border-t border-[#E5DCEB] pt-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-[#463753] inline-flex items-center gap-1.5">
                    <Gift className="w-4 h-4 text-[#5E4C6C]" />
                    <span>
                      {user.freePalmCredits > 0
                        ? ui.creditsReady(user.freePalmCredits)
                        : ui.creditsEmpty(Math.max(1, user.nextRewardRemaining))}
                    </span>
                  </span>
                  <span className="font-mono tabular-nums text-[11px] text-[#6B5A78]">
                    {currentCycleCount} / {user.referralsPerReward}
                  </span>
                </div>

                <div className="h-2 rounded-full bg-[#E6DFEC] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#5E4C6C] transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>

                {user.freePalmCredits > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onGoPalmWithCredit();
                    }}
                    className="w-full h-10 px-4 rounded-xl bg-[#B25749] hover:bg-[#9B483B] text-[#FCFBF8] text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Hand className="w-4 h-4" />
                    <span>{ui.useFreePalmBtn}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* 3 Numeric Referral Stats */}
            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-xl bg-[#F6F3EC] border border-[#E5DFD5] p-3">
                <div className="font-mono tabular-nums text-lg font-semibold text-[#463753]">
                  {user.qualifiedReferrals}
                </div>
                <div className="text-[11px] text-[#6A655D] mt-0.5">{ui.registeredCount}</div>
              </div>
              <div className="rounded-xl bg-[#F6F3EC] border border-[#E5DFD5] p-3">
                <div className="font-mono tabular-nums text-lg font-semibold text-[#1E1D1B]">
                  {user.referralVisits}
                </div>
                <div className="text-[11px] text-[#6A655D] mt-0.5">{ui.visitCount}</div>
              </div>
              <div className="rounded-xl bg-[#F6F3EC] border border-[#E5DFD5] p-3">
                <div className="font-mono tabular-nums text-lg font-semibold text-[#B25749]">
                  {user.referralCreditsEarned} / {user.maxReferralCredits}
                </div>
                <div className="text-[11px] text-[#6A655D] mt-0.5">{ui.earnedCount}</div>
              </div>
            </div>

            {/* Dedicated Social Share Link & One-Click Social Buttons */}
            <div className="space-y-2.5">
              <div className="text-xs font-medium text-[#4A463F]">{ui.linkLabel}</div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={shareUrl}
                  onFocus={(e) => e.currentTarget.select()}
                  className="flex-1 min-w-0 h-10 px-3 rounded-xl bg-[#F6F3EC] border border-[#DDD4E3] font-mono text-xs text-[#463753] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleCopy(shareUrl, 'link')}
                  className="h-10 px-3.5 rounded-xl bg-[#463753] hover:bg-[#5E4C6C] text-[#FCFBF8] text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                >
                  {copiedType === 'link' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedType === 'link' ? ui.copied : ui.copyLink}</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => handleCopy(shareCaption, 'copy')}
                  className="h-9 px-3.5 rounded-lg border border-[#D4CADB] bg-[#F3EFF6]/75 hover:bg-[#F3EFF6] text-[#463753] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  {copiedType === 'copy' ? <Check className="w-3.5 h-3.5 text-[#2E7D5B]" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedType === 'copy' ? ui.copied : ui.copyCaption}</span>
                </button>

                <a
                  href={`https://www.threads.net/intent/post?text=${encodeURIComponent(shareCaption)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-9 px-3 rounded-lg border border-[#DFD9CE] bg-[#FCFBF8] hover:border-[#5E4C6C] text-xs text-[#3F3C36] inline-flex items-center gap-1.5 transition-colors"
                >
                  <span>Threads</span>
                </a>

                <a
                  href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareCaption)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-9 px-3 rounded-lg border border-[#DFD9CE] bg-[#FCFBF8] hover:border-[#5E4C6C] text-xs text-[#3F3C36] inline-flex items-center gap-1.5 transition-colors"
                >
                  <span>X</span>
                </a>

                <a
                  href={`https://social-plugins.line.me/lineit/share?url=${encodeURIComponent(shareUrl)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-9 px-3 rounded-lg border border-[#DFD9CE] bg-[#FCFBF8] hover:border-[#5E4C6C] text-xs text-[#3F3C36] inline-flex items-center gap-1.5 transition-colors"
                >
                  <span>LINE</span>
                </a>

                {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
                  <button
                    type="button"
                    onClick={handleNativeShare}
                    className="h-9 px-3 rounded-lg border border-[#DFD9CE] bg-[#FCFBF8] hover:border-[#5E4C6C] text-xs text-[#3F3C36] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Share2 className="w-3.5 h-3.5 text-[#5E4C6C]" />
                    <span>{ui.nativeShare}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Recent Invitees History */}
            <div className="space-y-2 border-t border-[#EAE3EF] pt-4">
              <div className="flex items-center gap-1.5 text-xs font-medium text-[#4A463F]">
                <Users className="w-3.5 h-3.5 text-[#5E4C6C]" />
                <span>{ui.recentInvitees}</span>
              </div>
              {user.invitees.length === 0 ? (
                <p className="text-xs text-[#7A7280] leading-relaxed">{ui.noInvitees}</p>
              ) : (
                <div className="divide-y divide-[#EFEAF2] rounded-xl border border-[#E5DFEB] bg-[#FAF8FC]/60 px-3.5">
                  {user.invitees.map((inv, idx) => (
                    <div key={`${inv.nickname}-${idx}`} className="py-2 flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 text-[#1E1D1B]">
                        <UserCheck className="w-3.5 h-3.5 text-[#2E7D5B]" />
                        <span>{inv.nickname}</span>
                      </span>
                      <span className="font-mono text-[11px] text-[#847A8C] tabular-nums">
                        {inv.joinedAt.slice(0, 10)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer Actions */}
            <div className="pt-2 border-t border-[#EAE3EF] flex items-center justify-between gap-3">
              <span className="text-[11px] text-[#7A7280]">
                {lang === 'ja-JP'
                  ? `招待コード：${user.referralCode}`
                  : lang === 'zh-CN'
                    ? `我的邀请码：${user.referralCode}`
                    : `我的邀請碼：${user.referralCode}`}
              </span>
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-1.5 text-xs text-[#7A7280] hover:text-[#B25749] transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{ui.logoutBtn}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
