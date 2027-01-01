import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  Clock,
  Coins,
  Copy,
  Gift,
  Hand,
  HeartHandshake,
  LogOut,
  RefreshCw,
  Share2,
  Sparkles,
  Trash2,
  UserCheck,
  Wallet,
} from 'lucide-react';
import type { SiteSettings } from '../lib/cmsTypes';
import type { BirthInput, RelationType } from '../lib/astroEngine';
import type { Lang, UIStrings } from '../lib/i18n';
import {
  authErrorMessage, startMemberOAuth,
  pick,
  type AuthProviders,
  type MemberProfile,
  type ProfileRelationTag,
  type SavedChartItem,
  type SavedProfileItem,
} from '../lib/memberClient';
import type { AuthPromptReason } from './MemberAuthModal';
import { visitKey, type memberReturnSource } from '../lib/memberReturn';
import { PersonalDailyCard } from './PersonalDailyCard';
import { SavedProfilesVault } from './SavedProfilesVault';

interface MemberCenterViewProps {
  lang: Lang;
  t: UIStrings;
  user: MemberProfile | null;
  dailySource: ReturnType<typeof memberReturnSource> | null;
  onSelectDailyProfile: (id: string) => void;
  onOpenFullChart: (input: BirthInput) => void;
  providers: AuthProviders;
  settings: SiteSettings | null;
  defaultNewInput: BirthInput;
  onOpenAuth: (reason?: AuthPromptReason, mode?: 'login' | 'register') => void;
  onLogout: () => Promise<void>;
  onRefresh: () => Promise<MemberProfile | null>;
  onUsePalmCode: (code: string) => void;
  onGoPalm: () => void;
  onGoSingle: () => void;
  onGoCompat: () => void;
  onOpenCompatInvite?: () => void;
  onRestoreChart: (item: SavedChartItem) => void;
  onDeleteChart: (id: string) => Promise<void>;
  onRevokeInvite: (token: string) => Promise<void>;
  onSavePayout: (method: string, account: string, requestWithdraw?: boolean) => Promise<MemberProfile>;
  onSaveProfile: (payload: {
    label: string;
    relationTag: ProfileRelationTag;
    isSelf?: boolean;
    note?: string;
    input: BirthInput;
  }) => Promise<MemberProfile>;
  onUpdateProfile: (
    id: string,
    payload: {
      label?: string;
      relationTag?: ProfileRelationTag;
      isSelf?: boolean;
      note?: string;
      input?: BirthInput;
    }
  ) => Promise<MemberProfile>;
  onDeleteProfile: (id: string) => Promise<MemberProfile>;
  onRunSingleProfile: (profile: SavedProfileItem) => void;
  onRunCompatPair: (a: SavedProfileItem, b: SavedProfileItem, relationType: RelationType) => void;
}

const REL_TAG: Record<RelationType, { cn: string; tw: string; ja: string }> = {
  friendship: { cn: '挚友默契', tw: '摯友默契', ja: '親友相性' },
  romantic: { cn: '恋人伴侣', tw: '戀人伴侶', ja: '恋人相性' },
  family: { cn: '父母亲属', tw: '父母親屬', ja: '家族・親族' },
  situationship: { cn: '暧昧推进', tw: '曖昧推進', ja: '片想い・曖昧' },
  marriage: { cn: '婚姻长久', tw: '婚姻長久', ja: '結婚相性' },
  business: { cn: '事业合伙', tw: '事業合夥', ja: 'ビジネス相性' },
};

export function MemberCenterView({
  lang,
  t,
  user,
  dailySource,
  onSelectDailyProfile,
  onOpenFullChart,
  providers,
  settings,
  defaultNewInput,
  onOpenAuth,
  onLogout,
  onRefresh,
  onUsePalmCode,
  onGoPalm,
  onGoSingle,
  onGoCompat,
  onOpenCompatInvite,
  onRestoreChart,
  onDeleteChart,
  onRevokeInvite,
  onSavePayout,
  onSaveProfile,
  onUpdateProfile,
  onDeleteProfile,
  onRunSingleProfile,
  onRunCompatPair,
}: MemberCenterViewProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [revoking, setRevoking] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [linkError, setLinkError] = useState('');
  const [payoutMethod, setPayoutMethod] = useState<string>(user?.payoutMethod || 'line');
  const [payoutAccount, setPayoutAccount] = useState<string>(user?.payoutAccount || '');
  const [savingPayout, setSavingPayout] = useState(false);
  const [payoutMsg, setPayoutMsg] = useState<string>('');
  const [payoutErr, setPayoutErr] = useState<string>('');


  useEffect(() => {
    setPayoutMethod(user?.payoutMethod || (lang === 'zh-CN' ? 'wechat' : 'line'));
    setPayoutAccount(user?.payoutAccount || '');
  }, [user?.payoutMethod, user?.payoutAccount, lang]);

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
    } catch {
      // ignore
    }
  };

  if (!user) {
    return (
      <div className="max-w-2xl mx-auto pt-4 space-y-6">
        <section className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-6 sm:p-8 text-center space-y-5 shadow-[0_12px_34px_-24px_rgba(30,29,27,0.1)]">
          <div className="w-12 h-12 rounded-2xl bg-[#FAF2EE] border border-[#E5CFC9] text-[#B25749] mx-auto flex items-center justify-center">
            <Sparkles className="w-5 h-5" />
          </div>
          <div className="space-y-2">
            <div className="text-[11px] font-mono tracking-[0.2em] text-[#B25749]">
              TOKINEKO MEMBER
            </div>
            <h1 className="text-2xl font-serif font-semibold text-[#1E1D1B]">
              {pick(lang, {
                cn: '我的命盘', tw: '我的命盤', ja: 'マイ命盤',
              })}
            </h1>
            <p className="text-xs sm:text-sm text-[#6A655D] max-w-lg mx-auto leading-relaxed">
              {pick(lang, {
                cn: '登录后可以查看最近的排盘、管理生辰档案，或从上次的命盘继续阅读。',
                tw: '登入後可以查看最近的排盤、管理生辰檔案，或從上次的命盤繼續閱讀。',
                ja: 'ログインすると、最近の命盤や保存した出生情報を確認できます。',
              })}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onOpenAuth('general', 'register')}
              className="h-11 px-7 rounded-xl bg-[#B25749] hover:bg-[#9B483B] text-[#FCFBF8] text-xs sm:text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <span>{providers.preview ? pick(lang, {tw:'登入或註冊',cn:'登录或注册',ja:'ログイン・新規登録'}) : pick(lang, { cn: '免费注册会员', tw: '免費註冊會員', ja: '無料会員登録' })}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            {!providers.preview && (<button
              type="button"
              onClick={() => onOpenAuth('general', 'login')}
              className="h-11 px-6 rounded-xl border border-[#1E1D1B] bg-[#FCFBF8] hover:bg-[#1E1D1B] hover:text-[#FCFBF8] text-[#1E1D1B] text-xs sm:text-sm font-medium transition-colors cursor-pointer"
            >
              {pick(lang, { cn: '已有账号登录', tw: '已有帳號登入', ja: 'ログイン' })}
            </button>)}
          </div>
        </section>
      </div>
    );
  }

  const { referral, rebates } = user;
  const savedProfiles = user.savedProfiles || [];
  const recentCharts = dailySource?.recent || [];
  const activeDailyProfile = dailySource?.profile;
  const latest = recentCharts[0];
  const maxReached = referral.maxRewards > 0 && referral.rewards.length >= referral.maxRewards;
  const remainingToNext = Math.max(0, referral.threshold - referral.progress);
  const progressPct = Math.min(100, Math.round((referral.progress / referral.threshold) * 100));

  const masterPriceDisplay =
    lang === 'ja-JP'
      ? settings?.priceMasterJp || '¥ 4,280'
      : lang === 'zh-CN'
        ? settings?.priceMasterCn || '¥ 199'
        : settings?.priceMasterTw || 'NT$ 890';

  const shareText = pick(lang, {
    cn: `我在「时猫观象」排了真太阳时八字 × 紫微命盘（还能测朋友默契/亲属/恋人合盘），质感超棒！用我的专属链接免费排盘：\n${referral.link}`,
    tw: `我在「時猫觀象」排了真太陽時八字 × 紫微命盤（還能測摯友默契／親屬／戀人合盤），質感超棒！用我的專屬連結免費排盤：\n${referral.link}`,
    ja: `「時猫観象」の真太陽時・四柱推命×紫微斗数（親友・家族・恋人の相性診断も対応）がすごく精密でした！招待リンクはこちら：\n${referral.link}`,
  });

  const masterShareText = pick(lang, {
    cn: `推荐你试试「时猫观象」的真太阳时八字 × 紫微合参盘！免费排完六维速览后，如果想看 3 年流年《大师详批》也很准：\n${referral.masterShareLink}`,
    tw: `推薦你試試「時猫觀象」的真太陽時八字 × 紫微合參盤！免費排完六維速覽後，如果想看 3 年流年《大師詳批》也很細緻：\n${referral.masterShareLink}`,
    ja: `「時猫観象」の四柱推命×紫微斗数がとても丁寧でおすすめです！無料命盤から3年流年《大師詳批》まで見られます：\n${referral.masterShareLink}`,
  });

  const lineShareHref = `https://social-plugins.line.me/lineit/share?url=${encodeURIComponent(referral.link)}&text=${encodeURIComponent(shareText)}`;
  const xShareHref = `https://x.com/intent/tweet?text=${encodeURIComponent(shareText)}`;
  const threadsShareHref = `https://www.threads.net/intent/post?text=${encodeURIComponent(shareText)}`;

  const handleSavePayoutSubmit = async (requestWithdraw: boolean) => {
    setSavingPayout(true);
    setPayoutMsg('');
    setPayoutErr('');
    try {
      await onSavePayout(payoutMethod, payoutAccount.trim(), requestWithdraw);
      setPayoutMsg(
        requestWithdraw
          ? pick(lang, {
              cn: '已提交提现申请！站长核实后将按您的收款账号发放返利。',
              tw: '已送出提領申請！站長核實後將依您的收款帳號發放返利。',
              ja: '振込申請を受け付けました。確認後ご指定のアカウントへ還元いたします。',
            })
          : pick(lang, {
              cn: '收款账号已保存',
              tw: '收款帳號已儲存',
              ja: '受取アカウントを保存しました',
            })
      );
    } catch (err) {
      const code = err instanceof Error ? err.message : 'UNKNOWN';
      setPayoutErr(authErrorMessage(code, lang));
    } finally {
      setSavingPayout(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto pt-2 space-y-6">
      {/* Member Header Card */}
      <section className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-[#1E1D1B] text-[#FCFBF8] font-serif text-lg font-semibold flex items-center justify-center shrink-0">
            {user.displayName.slice(0, 1).toUpperCase()}
          </div>
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg sm:text-xl font-serif font-semibold text-[#1E1D1B]">
                {user.displayName}
              </h1>
              <span className="px-2 py-0.5 rounded-full bg-[#F6F3EC] border border-[#DFD9CE] text-[10px] font-mono text-[#8C7A62] uppercase">
                {user.provider}
              </span>
            </div>
            <div className="text-xs text-[#6A655D]">
              {user.email || pick(lang, { cn: '已绑定社群账号', tw: '已綁定社群帳號', ja: 'SNS連携済み' })}
              {!providers.preview && <> · {pick(lang, { cn: '专属推广邀请码', tw: '專屬推廣邀請碼', ja: '招待コード' })}：
              <span className="font-mono font-semibold text-[#B25749]">{referral.code}</span></>}
            </div>
            {providers.google && user.email && !user.email.endsWith('.invalid') && (
              user.googleLinked
                ? <p className="text-xs text-[#235E50]">{pick(lang,{tw:'Google 已綁定', cn:'Google 已绑定', ja:'Google 連携済み'})}</p>
                : <button type="button" className="text-xs text-[#51416E] underline underline-offset-4 py-2"
                    onClick={async () => {
                      try { await startMemberOAuth('google', undefined, true); }
                      catch { setLinkError(authErrorMessage('NETWORK', lang)); }
                    }}>
                    {pick(lang,{tw:'綁定相同信箱的 Google 帳號', cn:'绑定相同邮箱的 Google 账号', ja:'同じメールの Google アカウントを連携'})}
                  </button>
            )}
            {providers.line && (
              user.lineLinked
                ? <p className="text-xs text-[#235E50]">{pick(lang,{tw:'LINE 已綁定', cn:'LINE 已绑定', ja:'LINE 連携済み'})}</p>
                : <button type="button" className="block text-xs text-[#51416E] underline underline-offset-4 py-2"
                    onClick={async () => {
                      try { await startMemberOAuth('line', undefined, true); }
                      catch { setLinkError(authErrorMessage('NETWORK', lang)); }
                    }}>
                    {pick(lang,{tw:'綁定 LINE 帳號', cn:'绑定 LINE 账号', ja:'LINE アカウントを連携'})}
                  </button>
            )}
            {linkError && <p role="alert" className="text-xs text-[#9A3327]">{linkError}</p>}
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          <button
            type="button"
            onClick={async () => {
              setRefreshing(true);
              await onRefresh();
              setRefreshing(false);
            }}
            className="h-9 px-3 rounded-xl border border-[#DFD9CE] bg-[#FCFBF8] hover:bg-[#F6F3EC] text-xs text-[#4A463F] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>{pick(lang, { cn: '刷新数据', tw: '重新整理', ja: '更新' })}</span>
          </button>
          <button
            type="button"
            onClick={() => void onLogout()}
            className="h-9 px-3 rounded-xl border border-[#DFD9CE] bg-[#FCFBF8] hover:border-[#B25749] hover:text-[#B25749] text-xs text-[#6A655D] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{pick(lang, { cn: '退出', tw: '登出', ja: 'ログアウト' })}</span>
          </button>
        </div>
      </section>

      {providers.preview && (
        <p className="rounded-xl border border-[#D6CBE5] bg-[#EEEAF5] px-4 py-3 text-sm leading-relaxed text-[#46385F]">
          {pick(lang, {tw:'私密測試 · 命盤及檔案最多保留 7 天。帳號與資料到期日',cn:'私密测试 · 命盘及档案最多保留 7 天。账号与数据到期日',ja:'テスト用の命盤と登録情報は最長7日間保存されます。利用期限'})}
          {' '}<time>{new Date(Date.parse(user.createdAt) + 7 * 86400000).toLocaleDateString(lang)}</time>
        </p>
      )}
      {latest && (
        <section className="jade-scroll-card rounded-2xl px-5 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <h2 className="text-xs text-[#605176] font-semibold">
              {pick(lang, {cn:'上次排盘',tw:'上次排盤',ja:'前回の命盤'})} · {new Date(latest.createdAt).toLocaleDateString(lang)}
            </h2>
            <p className="font-semibold text-sm break-words">{latest.title}</p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <a href="#member-history" className="underline underline-offset-4 py-2">
              {pick(lang, {cn:'全部记录',tw:'全部紀錄',ja:'履歴一覧'})} ({recentCharts.length})
            </a>
            <button type="button" className="bg-[#453560] text-white rounded-xl px-4 min-h-10"
              onClick={() => { if (Date.parse(latest.expiresAt) > Date.now()) onRestoreChart(latest); else void onRefresh(); }}>
              {latest.kind === 'compat' ? pick(lang,{cn:'继续看合盘',tw:'繼續看合盤',ja:'相性を見る'})
                : pick(lang,{cn:'继续看命盘',tw:'繼續看命盤',ja:'命盤を見る'})}
            </button>
          </div>
        </section>
      )}

      {/* 0. Personal Daily Transit Fortune tied to Saved Primary Self Profile */}
      <PersonalDailyCard
        lang={lang}
        primaryInput={dailySource?.input ?? null}
        storageKey={activeDailyProfile ? visitKey(user.id, activeDailyProfile.id) : undefined}
        onOpenFullChart={onOpenFullChart}
        primaryLabel={dailySource?.label}
        profiles={savedProfiles}
        selectedProfileId={activeDailyProfile?.id || null}
        onSelectProfile={(pf) => onSelectDailyProfile(pf.id)}
        onBindChart={onGoSingle}
      />

      {/* 0.5 Permanent Multi-Person Saved Chart Vault + 1-Click Dual Compatibility */}
      <SavedProfilesVault
        lang={lang}
        t={t}
        profiles={savedProfiles}
        defaultNewInput={defaultNewInput}
        onSaveProfile={onSaveProfile}
        onUpdateProfile={onUpdateProfile}
        onDeleteProfile={onDeleteProfile}
        onRunSingleProfile={onRunSingleProfile}
        onRunCompatPair={onRunCompatPair}
      />

      {/* 1. 7-Day Saved Chart History Section */}
      <section id="member-history" className="scroll-mt-24 bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#EDE8DF] pb-3.5">
          <div className="space-y-0.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8C7A62]">
              <Clock className="w-3.5 h-3.5 text-[#B25749]" />
              <span>
                {pick(lang, {
                  cn: '排盘记录 · 最多保留 7 天',
                  tw: '排盤紀錄 · 最多保留 7 天',
                  ja: '命盤履歴 · 最長7日間保存',
                })}
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-serif font-semibold text-[#1E1D1B]">
              {pick(lang, {
                cn: '我最近 7 天的排盘与双人合盘结果',
                tw: '我最近 7 天的排盤與雙人合盤結果',
                ja: '最近7日間の命盤・相性合盤リスト',
              })}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onGoSingle}
              className="h-8 px-3 rounded-lg border border-[#DFD9CE] bg-[#F6F3EC] hover:border-[#1E1D1B] text-xs text-[#1E1D1B] font-medium cursor-pointer"
            >
              {pick(lang, { cn: '+ 新排个人盘', tw: '+ 新排個人盤', ja: '+ 個人命盤を作成' })}
            </button>
            <button
              type="button"
              onClick={onGoCompat}
              className="h-8 px-3 rounded-lg border border-[#DFD9CE] bg-[#F6F3EC] hover:border-[#B25749] text-xs text-[#9A3327] font-medium cursor-pointer"
            >
              {pick(lang, { cn: '+ 新测双人合盘', tw: '+ 新測雙人合盤', ja: '+ 二人合盤を作成' })}
            </button>
          </div>
        </div>

        {recentCharts.length === 0 ? (
          <div className="rounded-xl bg-[#F6F3EC]/70 border border-dashed border-[#D8D0C3] py-8 px-4 text-center space-y-2">
            <p className="text-xs text-[#6A655D]">
              {pick(lang, {
                cn: '还没有排盘记录。登录后完成排盘，就能在这里重新查看。',
                tw: '還沒有排盤紀錄。登入後完成排盤，就能在這裡重新查看。',
                ja: 'まだ履歴がありません。ログイン後に作成した命盤をここで確認できます。',
              })}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {recentCharts.map((item) => {
              const daysLeft = Math.max(
                1,
                Math.ceil((Date.parse(item.expiresAt) - Date.now()) / 86_400_000)
              );
              const relText =
                item.kind === 'compat' && item.relationType
                  ? pick(lang, REL_TAG[item.relationType] || REL_TAG.romantic)
                  : null;
              return (
                <div
                  key={item.id}
                  className="rounded-xl bg-[#F6F3EC]/80 border border-[#E5DFD5] p-3.5 flex flex-col justify-between gap-3 hover:border-[#C9B9A3] transition-colors"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10.5px] font-medium ${
                            item.kind === 'compat'
                              ? 'bg-[#FAF2EE] text-[#B25749] border border-[#E5CFC9]'
                              : 'bg-[#ECE7DE] text-[#4A463F]'
                          }`}
                        >
                          {item.kind === 'compat'
                            ? `${pick(lang, { cn: '双人合盘', tw: '雙人合盤', ja: '相性合盤' })}${relText ? ` · ${relText}` : ''}`
                            : pick(lang, { cn: '个人命盘', tw: '個人命盤', ja: '個人命盤' })}
                        </span>
                        {typeof item.score === 'number' && !item.inputA.unknownTime && !item.inputB?.unknownTime && (
                          <span className="font-mono text-xs font-semibold text-[#B25749]">
                            {item.score}%
                          </span>
                        )}
                      </div>
                      <span className="text-[10.5px] text-[#8C847A] font-mono">
                        {pick(lang, {
                          cn: `剩 ${daysLeft} 天`,
                          tw: `剩 ${daysLeft} 天`,
                          ja: `残り${daysLeft}日`,
                        })}
                      </span>
                    </div>

                    <div className="font-serif text-sm font-semibold text-[#1E1D1B] truncate">
                      {item.title}
                    </div>
                    <div className="text-[11px] text-[#6A655D] truncate">{item.subtitle}</div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E6DFD3]">
                    <button
                      type="button"
                      onClick={() => void onDeleteChart(item.id)}
                      className="p-1.5 rounded-lg text-[#9A9389] hover:text-[#B25749] hover:bg-[#FCFBF8] transition-colors cursor-pointer"
                      title={pick(lang, { cn: '删除此记录', tw: '刪除此紀錄', ja: '履歴を削除' })}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onRestoreChart(item)}
                      className="h-8 px-3.5 rounded-lg bg-[#1E1D1B] hover:bg-[#B25749] text-[#FCFBF8] text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <span>{pick(lang, { cn: '一键展开回看', tw: '一鍵展開回看', ja: '命盤をもう一度開く' })}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 2. Grid: Left Palm Referral Unlock | Right Multi-Relation Compatibility Invites */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Palm Referral Card (7 cols) */}
        {!providers.preview && (
        <section className="lg:col-span-7 bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B25749]">
              <Gift className="w-3.5 h-3.5" />
              <span>
                {pick(lang, {
                  cn: `手相邀请福利 · 每满 ${referral.threshold} 人免费解锁 1 次`,
                  tw: `手相邀請福利 · 每滿 ${referral.threshold} 人免費解鎖 1 次`,
                  ja: `手相招待特典 · ${referral.threshold}名ごとに1回無料解放`,
                })}
              </span>
            </div>
            <h2 className="text-xl font-serif font-semibold text-[#1E1D1B]">
              {pick(lang, {
                cn: '邀请好友体验排盘，免费领宋式《手相精批初诊书》',
                tw: '邀請好友體驗排盤，免費領宋式《手相精批初診書》',
                ja: '友だちを招待して《手相精批初診書》を無料でアンロック',
              })}
            </h2>
            <p className="text-xs text-[#6A655D] leading-relaxed">
              {pick(lang, {
                cn: '好友通过您的专属链接（或合盘邀请链接）注册会员并完成任意 1 次排盘，系统即自动发放手相免费解锁码。',
                tw: '好友透過您的專屬連結（或合盤邀請連結）註冊會員並完成任意 1 次排盤，系統即自動發放手相免費解鎖碼。',
                ja: 'あなたの招待リンク（または相性合盤リンク）から友だちが会員登録し、1回命盤を作成すると無料コードが自動発行されます。',
              })}
            </p>
          </div>

          <div className="rounded-xl bg-[#F6F3EC] border border-[#E5DFD5] p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#1E1D1B]">
                {maxReached
                  ? pick(lang, { cn: '已领满全部免费手相额度', tw: '已領滿全部免費手相額度', ja: '無料枠の上限に達しました' })
                  : pick(lang, {
                      cn: `当前进度：${referral.progress} / ${referral.threshold}（再邀 ${remainingToNext} 人即领 1 次免费手相）`,
                      tw: `目前進度：${referral.progress} / ${referral.threshold}（再邀 ${remainingToNext} 人即領 1 次免費手相）`,
                      ja: `現在の進捗：${referral.progress} / ${referral.threshold}（あと ${remainingToNext} 名で1回無料）`,
                    })}
              </span>
              <span className="font-mono text-[#B25749] font-semibold">
                {referral.progress}/{referral.threshold}
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-[#E5DFD3] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#B25749] transition-all duration-500"
                style={{ width: `${maxReached ? 100 : progressPct}%` }}
              />
            </div>
            <div className="grid grid-cols-3 gap-2 pt-1 text-center">
              <div className="rounded-lg bg-[#FCFBF8] border border-[#E8E2D7] py-2 px-2">
                <div className="font-mono text-base font-semibold text-[#1E1D1B]">{referral.qualified}</div>
                <div className="text-[11px] text-[#6A655D]">
                  {pick(lang, { cn: '已达标好友', tw: '已達標好友', ja: '達成した友だち' })}
                </div>
              </div>
              <div className="rounded-lg bg-[#FCFBF8] border border-[#E8E2D7] py-2 px-2">
                <div className="font-mono text-base font-semibold text-[#8C6A32]">{referral.pending}</div>
                <div className="text-[11px] text-[#6A655D]">
                  {pick(lang, { cn: '待排盘激活', tw: '待排盤啟用', ja: '命盤作成待ち' })}
                </div>
              </div>
              <div className="rounded-lg bg-[#FCFBF8] border border-[#E8E2D7] py-2 px-2">
                <div className="font-mono text-base font-semibold text-[#2E7D5B]">{referral.rewards.length}</div>
                <div className="text-[11px] text-[#6A655D]">
                  {pick(lang, { cn: '已获免费手相', tw: '已獲免費手相', ja: '獲得した無料枠' })}
                </div>
              </div>
            </div>
          </div>

          {referral.rewards.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-serif font-semibold text-[#2E5E44] flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5" />
                <span>
                  {pick(lang, {
                    cn: '您已解锁的免费手相卡密',
                    tw: '您已解鎖的免費手相卡密',
                    ja: '獲得済みの無料手相アンロックコード',
                  })}
                </span>
              </div>
              <div className="space-y-2">
                {referral.rewards.map((rw) => (
                  <div
                    key={rw.code}
                    className="rounded-xl bg-[#EEF6F1] border border-[#BBD9C6] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2"
                  >
                    <div>
                      <div className="font-mono text-xs sm:text-sm font-semibold text-[#1E4631]">{rw.code}</div>
                      <div className="text-[10px] text-[#4E745E]">{rw.issuedAt.slice(0, 10)}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => copyText(rw.code, rw.code)}
                        className="h-8 px-2.5 rounded-lg bg-[#FCFBF8] border border-[#BBD9C6] text-[11px] text-[#1E4631] inline-flex items-center gap-1 cursor-pointer"
                      >
                        {copiedKey === rw.code ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedKey === rw.code ? pick(lang, { cn: '已复制', tw: '已複製', ja: 'コピー済' }) : pick(lang, { cn: '复制', tw: '複製', ja: 'コピー' })}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onUsePalmCode(rw.code)}
                        className="h-8 px-3 rounded-lg bg-[#2E6B49] hover:bg-[#24563A] text-white text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Hand className="w-3 h-3" />
                        <span>{pick(lang, { cn: '一键免费看手相', tw: '一鍵免費看手相', ja: 'このコードで手相を見る' })}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-2.5">
            <div className="text-xs font-medium text-[#1E1D1B]">
              {pick(lang, { cn: '您的专属邀请链接', tw: '您的專屬邀請連結', ja: 'あなたの専用招待リンク' })}
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={referral.link}
                className="flex-1 h-10 px-3 rounded-xl bg-[#F6F3EC] border border-[#DFD9CE] font-mono text-xs text-[#1E1D1B]"
              />
              <button
                type="button"
                onClick={() => copyText('ref-link', shareText)}
                className="h-10 px-4 rounded-xl bg-[#1E1D1B] hover:bg-[#32302C] text-[#FCFBF8] text-xs font-medium inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                {copiedKey === 'ref-link' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>
                  {copiedKey === 'ref-link'
                    ? pick(lang, { cn: '已复制文案', tw: '已複製文案', ja: 'コピー完了' })
                    : pick(lang, { cn: '复制邀请文案', tw: '複製邀請文案', ja: '招待文をコピー' })}
                </span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <a
                href={lineShareHref}
                target="_blank"
                rel="noopener noreferrer"
                className="h-8 px-3 rounded-lg bg-[#06C755] hover:bg-[#05B34C] text-white text-xs font-medium inline-flex items-center gap-1.5"
              >
                <Share2 className="w-3 h-3" />
                <span>LINE</span>
              </a>
              <a
                href={threadsShareHref}
                target="_blank"
                rel="noopener noreferrer"
                className="h-8 px-3 rounded-lg bg-[#1E1D1B] hover:bg-[#32302C] text-[#FCFBF8] text-xs font-medium inline-flex items-center gap-1.5"
              >
                <span>Threads</span>
              </a>
              <a
                href={xShareHref}
                target="_blank"
                rel="noopener noreferrer"
                className="h-8 px-3 rounded-lg border border-[#CFC7BA] bg-[#FCFBF8] hover:bg-[#F6F3EC] text-[#1E1D1B] text-xs font-medium inline-flex items-center gap-1.5"
              >
                <span>X (Twitter)</span>
              </a>
            </div>
          </div>
        </section>)}

        {/* Compatibility Invite Hub Card (5 cols) */}
        <section className={`${providers.preview ? 'lg:col-span-12' : 'lg:col-span-5'} bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 sm:p-6 flex flex-col justify-between space-y-5`}>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8C7A62]">
                <HeartHandshake className="w-3.5 h-3.5 text-[#B25749]" />
                <span>
                  {pick(lang, {
                    cn: '全关系双人合盘 · 挚友 / 亲属 / 恋人 / 合伙',
                    tw: '全關係雙人合盤 · 摯友／親屬／戀人／合夥',
                    ja: '全関係対応の相性合盤 · 親友・家族・恋人・仕事',
                  })}
                </span>
              </div>
              <h2 className="text-lg font-serif font-semibold text-[#1E1D1B]">
                {pick(lang, {
                  cn: '不止测恋人！邀闺蜜好友、父母家人或伴侣一起合盘',
                  tw: '不止測戀人！邀閨蜜摯友、父母家人或伴侶一起合盤',
                  ja: '恋人だけでなく親友・家族・ビジネス相性も専用リンクで招待',
                })}
              </h2>
              <p className="text-xs text-[#6A655D] leading-relaxed">
                {pick(lang, {
                  cn: '系统会按「友情默契（交友宫×福德宫）」、「父母亲属（父母宫×田宅宫）」、「恋人婚姻」或「事业合伙」自动定制专属合盘算法与报告。持有链接的人可获取生辰资料，请仅私下分享。',
                  tw: '系統會依「友情默契（交友宮×福德宮）」、「父母親屬（父母宮×田宅宮）」、「戀人婚姻」或「事業合夥」自動定制專屬合盤演算法與報告。持有連結的人可取得生辰資料，請僅私下分享。',
                  ja: '「親友相性（交友宮×福徳宮）」「家族・親子（父母宮×田宅宮）」「恋愛・結婚」「共同経営」ごとに専用アルゴリズムで解析。リンクを知る人は出生情報を取得できます。個別に共有してください。',
                })}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl bg-[#F6F3EC] border border-[#E5DFD5] p-3.5">
                <div className="font-mono text-lg font-semibold text-[#1E1D1B]">{user.invites.total}</div>
                <div className="text-[11px] text-[#6A655D]">
                  {pick(lang, { cn: '已创建合盘邀请', tw: '已建立合盤邀請', ja: '作成した招待リンク' })}
                </div>
              </div>
              <div className="rounded-xl bg-[#F6F3EC] border border-[#E5DFD5] p-3.5">
                <div className="font-mono text-lg font-semibold text-[#B25749]">{user.invites.completions}</div>
                <div className="text-[11px] text-[#6A655D]">
                  {pick(lang, { cn: '好友完成合盘次数', tw: '好友完成合盤次數', ja: '合盤が成立した回数' })}
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-2.5 pt-2 border-t border-[#EDE8DF]">
            {!!user.invites.items?.length && (
              <details className="text-xs text-[#4A3E66]">
                <summary className="cursor-pointer">
                  {pick(lang, { cn: '管理合盘邀请链接', tw: '管理合盤邀請連結', ja: '招待リンクの管理' })}
                </summary>
                {user.invites.items.map((item) => (
                  <div key={item.token} className="flex items-center justify-between gap-2 py-2">
                    <span>
                      {item.displayName} · {pick(lang, REL_TAG[item.relationType])} · {new Date(item.createdAt).toLocaleString(lang)} · …{item.token.slice(-4)}
                      <span className="block text-[#6A655D]">
                        {item.expiresAt
                          ? pick(lang, { cn: '有效至 ', tw: '有效至 ', ja: '有効期限 ' }) + new Date(item.expiresAt).toLocaleString(lang)
                          : pick(lang, { cn: '旧链接，需手动撤销', tw: '舊連結，需手動撤銷', ja: '旧リンクは手動で取り消してください' })}
                      </span>
                    </span>
                    <button type="button" disabled={revoking} className="shrink-0 underline"
                      onClick={async () => {
                        if (!window.confirm(pick(lang, {
                          cn: '撤销此邀请并清除对应统计？链接将失效，已保存的副本无法收回。',
                          tw: '撤銷此邀請並清除對應統計？連結將失效，已儲存的副本無法收回。',
                          ja: 'この招待を取り消し、対応する統計を削除しますか？保存済みのコピーは回収できません。',
                        }))) return;
                        setRevoking(true);
                        try {
                          await onRevokeInvite(item.token);
                        } catch {
                          window.alert(pick(lang, { cn: '撤销失败，请重试', tw: '撤銷失敗，請重試', ja: '取り消せませんでした。再試行してください' }));
                        } finally {
                          setRevoking(false);
                        }
                      }}>
                      {pick(lang, { cn: '撤销', tw: '撤銷', ja: '取り消す' })}
                    </button>
                  </div>
                ))}
              </details>
            )}
            <button
              type="button"
              onClick={onOpenCompatInvite ?? onGoSingle}
              className="w-full h-11 px-4 rounded-xl bg-[#B25749] hover:bg-[#9B483B] text-[#FCFBF8] text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <HeartHandshake className="w-4 h-4" />
              <span>
                {!onOpenCompatInvite ? pick(lang, {
                  cn: '先排自己的完整命盘，再邀请好友合盘',
                  tw: '先排自己的完整命盤，再邀請好友合盤',
                  ja: '自分の命盤を作成してから相手を招待',
                }) : pick(lang, {
                  cn: '生成合盘邀请函（朋友/亲属/恋人）',
                  tw: '產生合盤邀請函（朋友／親屬／戀人）',
                  ja: '相性合盤の招待リンクを作成',
                })}
              </span>
            </button>
            <button
              type="button"
              onClick={onGoPalm}
              className="w-full h-10 px-4 rounded-xl border border-[#CFC7BA] bg-[#FCFBF8] hover:bg-[#F6F3EC] text-[#1E1D1B] text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Hand className="w-3.5 h-3.5 text-[#8C7A62]" />
              <span>{pick(lang, { cn: '前往手相初诊专页', tw: '前往手相初診專頁', ja: '手相初診ページへ' })}</span>
            </button>
          </div>
        </section>
      </div>

      {!providers.preview && <>
      {/* 3. Master Detailed Report Affiliate Rebate Program (邀請好友解鎖大師詳批返利) */}
      <section className="rounded-2xl bg-gradient-to-br from-[#FAF4EA] via-[#FCFBF8] to-[#FAF2EE] border border-[#DFCCA8] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 border-b border-[#EAE0CE] pb-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9A5B25]">
              <Coins className="w-3.5 h-3.5 text-[#B25749]" />
              <span>
                {pick(lang, {
                  cn: `大师详批推广返利计划 · 每单享 ${rebates.ratePct}% 现金返利`,
                  tw: `大師詳批推廣返利計畫 · 每單享 ${rebates.ratePct}% 現金返利`,
                  ja: `《大師詳批》紹介プログラム · 成約ごとに ${rebates.ratePct}% 現金還元`,
                })}
              </span>
            </div>
            <h2 className="text-xl font-serif font-semibold text-[#1E1D1B]">
              {pick(lang, {
                cn: `受邀好友解锁《三年大师详批》，每单返利 ${rebates.ratePct}%`,
                tw: `受邀好友解鎖《三年大師詳批》，每單返利 ${rebates.ratePct}%`,
                ja: `招待した友だちが《三年大師詳批》をアンロックすると ${rebates.ratePct}% 還元`,
              })}
            </h2>
            <p className="text-xs text-[#5C5346] leading-relaxed">
              {pick(lang, {
                cn: `您的邀请码与所有分享链接一码双享：好友通过您的链接访问本站，后续无论是使用解锁码开启《三年大师详批》（当前定价 ${masterPriceDisplay}）或提交带盘预约成单，系统都会自动为您记入 ${rebates.ratePct}% 推广返利！`,
                tw: `您的邀請碼與所有分享連結一碼雙享：好友透過您的連結造訪本站，後續無論是使用解鎖碼開啟《三年大師詳批》（目前定價 ${masterPriceDisplay}）或送出帶盤預約成單，系統都會自動為您記入 ${rebates.ratePct}% 推廣返利！`,
                ja: `あなたの招待リンク経由で訪れた友だちが《三年大師詳批》（現在価格 ${masterPriceDisplay}）をコード解禁または個別予約成約すると、自動的に ${rebates.ratePct}% の紹介報酬が記録されます！`,
              })}
            </p>
          </div>

          <button
            type="button"
            onClick={() => copyText('master-link', masterShareText)}
            className="h-10 px-4 rounded-xl bg-[#1E1D1B] hover:bg-[#B25749] text-[#FCFBF8] text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer self-start"
          >
            {copiedKey === 'master-link' ? <Check className="w-3.5 h-3.5 text-[#8BE0AE]" /> : <Copy className="w-3.5 h-3.5" />}
            <span>
              {copiedKey === 'master-link'
                ? pick(lang, { cn: '已复制返利推广链接', tw: '已複製返利推廣連結', ja: '紹介リンクをコピー済' })
                : pick(lang, { cn: '复制首页返利推广链接', tw: '複製首頁返利推廣連結', ja: '紹介用リンクをコピー' })}
            </span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: Rebate KPIs + Recent Rebate Ledger */}
          <div className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-xl bg-[#FCFBF8] border border-[#E6DCCB] p-3">
                <div className="font-mono text-lg font-semibold text-[#1E1D1B]">{rebates.totalCount}</div>
                <div className="text-[11px] text-[#6A655D]">
                  {pick(lang, { cn: '累计解锁单数', tw: '累計解鎖單數', ja: '累計対象件数' })}
                </div>
              </div>
              <div className="rounded-xl bg-[#FCFBF8] border border-[#E6DCCB] p-3">
                <div className="font-mono text-lg font-semibold text-[#B25749]">{rebates.pendingCount}</div>
                <div className="text-[11px] text-[#6A655D]">
                  {pick(lang, { cn: '待结算 / 提现中', tw: '待結算／提領中', ja: '未精算・申請中' })}
                </div>
              </div>
              <div className="rounded-xl bg-[#FCFBF8] border border-[#E6DCCB] p-3">
                <div className="font-mono text-lg font-semibold text-[#2E6B49]">{rebates.settledCount}</div>
                <div className="text-[11px] text-[#6A655D]">
                  {pick(lang, { cn: '已发放笔数', tw: '已發放筆數', ja: '還元完了件数' })}
                </div>
              </div>
            </div>

            {rebates.items.length === 0 ? (
              <div className="rounded-xl bg-[#FCFBF8]/85 border border-[#E6DCCB] p-4 text-xs text-[#6A655D] leading-relaxed">
                {pick(lang, {
                  cn: '目前尚无好友解锁大师详批记录。把您的专属推广链接分享到小红书、LINE、Threads，好友付费解锁后将自动显示在此处！',
                  tw: '目前尚無好友解鎖大師詳批紀錄。把您的專屬推廣連結分享到 LINE、Threads、IG，好友付費解鎖後將自動顯示於此處！',
                  ja: 'まだ紹介実績はありません。紹介用URLをLINE・Threads・Xでシェアし、友だちが《大師詳批》を解禁するとここに記録されます！',
                })}
              </div>
            ) : (
              <div className="space-y-2 sm:max-h-56 sm:overflow-y-auto pr-1">
                {rebates.items.map((rb) => (
                  <div
                    key={rb.id}
                    className="rounded-xl bg-[#FCFBF8] border border-[#E6DCCB] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="font-medium text-[#1E1D1B] truncate">
                        {rb.inviteeLabel} · <span className="font-mono text-[#7A5D3A]">{rb.maskedRef}</span>
                      </div>
                      <div className="text-[11px] text-[#6A655D] truncate">
                        {rb.rewardNote} · {rb.createdAt.slice(0, 10)}
                      </div>
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium shrink-0 ${
                        rb.status === 'settled'
                          ? 'bg-[#EEF6F1] text-[#1E5638] border border-[#9CC8AE]'
                          : rb.status === 'withdraw_requested'
                            ? 'bg-[#FAF2EE] text-[#B25749] border border-[#E5CFC9]'
                            : rb.status === 'cancelled'
                              ? 'bg-[#EFECE6] text-[#8C847A]'
                              : 'bg-[#FAF4EA] text-[#8C6432] border border-[#E5D3B3]'
                      }`}
                    >
                      {rb.status === 'settled'
                        ? pick(lang, { cn: '已发放', tw: '已發放', ja: '還元済' })
                        : rb.status === 'withdraw_requested'
                          ? pick(lang, { cn: '提现审核中', tw: '提領審核中', ja: '振込申請中' })
                          : rb.status === 'cancelled'
                            ? pick(lang, { cn: '已取消', tw: '已取消', ja: '無効' })
                            : pick(lang, { cn: '待申请提现', tw: '待申請提領', ja: '申請可能' })}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right: Payout Account & Withdrawal Request */}
          <div className="lg:col-span-5 rounded-xl bg-[#FCFBF8] border border-[#E6DCCB] p-4 space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-serif font-semibold text-[#1E1D1B]">
              <Wallet className="w-3.5 h-3.5 text-[#B25749]" />
              <span>
                {pick(lang, {
                  cn: '返利收款方式与提现申请',
                  tw: '返利收款方式與提領申請',
                  ja: '還元金の受取方法・振込申請',
                })}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'line', label: 'LINE' },
                  { id: 'wechat', label: pick(lang, { cn: '微信', tw: '微信', ja: 'WeChat' }) },
                  { id: 'alipay', label: pick(lang, { cn: '支付宝', tw: '支付寶', ja: 'Alipay' }) },
                  { id: 'paypay', label: 'PayPay' },
                  { id: 'bank', label: pick(lang, { cn: '银行卡', tw: '銀行轉帳', ja: '銀行振込' }) },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPayoutMethod(m.id)}
                  className={`h-8 px-2 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer ${
                    payoutMethod === m.id
                      ? 'bg-[#1E1D1B] text-[#FCFBF8] border-[#1E1D1B]'
                      : 'bg-[#F6F3EC] text-[#5C564E] border-[#DFD9CE]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <input
              type="text"
              value={payoutAccount}
              onChange={(e) => setPayoutAccount(e.target.value)}
              maxLength={80}
              placeholder={pick(lang, {
                cn: '输入您的收款账号或联络 ID（方便站长发红包/转账）',
                tw: '輸入您的收款帳號或 LINE ID（方便站長結算轉帳）',
                ja: 'PayPay ID / LINE ID / 振込先メモを入力',
              })}
              className="w-full h-9 px-3 rounded-xl bg-[#F6F3EC] border border-[#DFD9CE] text-xs text-[#1E1D1B] focus:outline-none focus:border-[#1E1D1B]"
            />

            {payoutMsg && <div className="text-[11px] text-[#2E6B49]">{payoutMsg}</div>}
            {payoutErr && <div className="text-[11px] text-[#B25749]">{payoutErr}</div>}

            <div className="flex flex-wrap gap-2 pt-0.5">
              <button
                type="button"
                disabled={savingPayout}
                onClick={() => void handleSavePayoutSubmit(false)}
                className="flex-1 h-9 px-3 rounded-lg border border-[#CFC7BA] bg-[#F6F3EC] hover:border-[#1E1D1B] text-[#1E1D1B] text-xs font-medium cursor-pointer"
              >
                {pick(lang, { cn: '保存收款信息', tw: '儲存收款資訊', ja: '受取情報を保存' })}
              </button>
              <button
                type="button"
                disabled={savingPayout || rebates.pendingCount === 0}
                onClick={() => void handleSavePayoutSubmit(true)}
                className="flex-1 h-9 px-3 rounded-lg bg-[#B25749] hover:bg-[#9B483B] disabled:opacity-45 text-[#FCFBF8] text-xs font-medium cursor-pointer"
              >
                {pick(lang, { cn: '申请提现返利', tw: '申請提領返利', ja: '還元を申請する' })}
              </button>
            </div>
          </div>
        </div>
      </section>
      </>}
    </div>
  );
}
