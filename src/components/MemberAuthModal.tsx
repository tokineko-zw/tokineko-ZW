import { PolicyLinks } from './PolicyLinks';
import React, { useEffect, useState } from 'react';
import { Check, Gift, HeartHandshake, Loader2, Lock, Mail, Sparkles, User, X } from 'lucide-react';
import type { Lang } from '../lib/i18n';
import {
  authErrorMessage,
  getStoredRef,
  startMemberOAuth, requestRegistrationCode, type ChartResultDraft,
  pick,
  type AuthProviders,
  type MemberProfile,
} from '../lib/memberClient';

const oauthButton = 'group inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-4 text-xs font-medium transition-[background-color,box-shadow,translate] duration-200 ease-out enabled:hover:shadow-md motion-safe:enabled:hover:-translate-y-0.5 motion-safe:enabled:active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 disabled:cursor-wait motion-reduce:transition-none';
const oauthMark = 'motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-out motion-safe:group-hover:group-enabled:scale-110';

export type AuthPromptReason = 'general' | 'palm_referral' | 'compat_invite';

interface MemberAuthModalProps {
  open: boolean;
  initialMode?: 'login' | 'register';
  reason?: AuthPromptReason;
  lang: Lang;
  providers: AuthProviders;
  onClose: () => void;
  result?: ChartResultDraft;
  onLogin: (email: string, password: string, result?: ChartResultDraft) => Promise<MemberProfile>;
  onRegister: (email: string, password: string, displayName: string, code: string, result?: ChartResultDraft) => Promise<MemberProfile>;
  onAuthenticated?: (user: MemberProfile, saved: boolean) => void;
}

export function MemberAuthModal({
  open,
  initialMode = 'register',
  reason = 'general',
  lang,
  providers,
  onClose,
  onLogin,
  onRegister,
  result,
  onAuthenticated,
}: MemberAuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [typedEmail, setEmail] = useState('');
  const email = providers.testMailbox ? 'preview@tokineko.invalid' : typedEmail;
  const [testCode, setTestCode] = useState('');
  const useCode = mode === 'register' || providers.preview;
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [save, setSave] = useState(Boolean(result?.vault));
  const selected = save ? result : undefined;
  const [code, setCode] = useState('');
  const [sending, setSending] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [sent, setSent] = useState(false);
  useEffect(() => {
    if (!seconds) return;
    const timer = window.setTimeout(() => setSeconds(seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);
  const send = async () => {
    setError('');
    setSending(true);
    try {
      const sent = await requestRegistrationCode(email.trim(), lang);
      setTestCode(providers.testMailbox ? sent.testCode || '' : '');
      setSeconds(60);
      setSent(true);
      setCode('');
    } catch (e) {
      setError(authErrorMessage(e instanceof Error ? e.message : '', lang));
    } finally {
      setSending(false);
    }
  };
  const oauth = async (provider: 'google' | 'line') => {
    setSubmitting(true);
    try {
      await startMemberOAuth(provider, selected);
    } catch (e) {
      setSubmitting(false);
      setError(authErrorMessage(e instanceof Error ? e.message : '', lang));
    }
  };
  const storedRef = open ? getStoredRef() : '';

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, initialMode, onClose]);

  if (!open) return null;

  const reasonBanner =
    reason === 'palm_referral'
      ? pick(lang, {
          cn: `注册 / 登录后即可领取专属邀请链接：每邀请 ${providers.threshold} 位好友注册并完成 1 次排盘，免费解锁 1 次《手相精批初诊书》。`,
          tw: `註冊／登入後即可領取專屬邀請連結：每邀請 ${providers.threshold} 位好友註冊並完成 1 次排盤，免費解鎖 1 次《手相精批初診書》。`,
          ja: `登録・ログインすると招待リンクを発行できます。友だち ${providers.threshold} 名が登録＆命盤作成すると《手相精批初診書》が 1 回無料になります。`,
        })
      : reason === 'compat_invite'
        ? pick(lang, {
            cn: '注册 / 登录后即可将当前命盘生成「专属合盘邀请函」，一键分享到社交平台邀请好友合盘（同时计入免费看手相邀请人数）。',
            tw: '註冊／登入後即可將當前命盤產生「專屬合盤邀請函」，一鍵分享到社群平台邀請好友合盤（同時計入免費看手相邀請人數）。',
            ja: '登録・ログインすると現在の命盤から「相性合盤の招待リンク」を作成し、SNSで友だちを招待できます（手相無料招待カウントにも加算）。',
          })
        : storedRef
          ? pick(lang, {
              cn: `已识别好友邀请码（${storedRef}）：注册并完成 1 次免费排盘即可为好友助力！`,
              tw: `已識別好友邀請碼（${storedRef}）：註冊並完成 1 次免費排盤即可為好友助力！`,
              ja: `招待コード（${storedRef}）を確認しました。登録して1回命盤を作成すると招待が成立します！`,
            })
          : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || sending || (mode === 'register' && !providers.emailRegistration)) return;
    setError('');
    setSubmitting(true);
    try {
      const user =
        useCode
          ? await onRegister(email.trim(), providers.preview ? '' : password, displayName.trim(), code, selected)
          : await onLogin(email.trim(), password, selected);
      onAuthenticated?.(user, Boolean(selected));
      onClose();
    } catch (err) {
      const code = err instanceof Error ? err.message : 'UNKNOWN';
      setError(authErrorMessage(code, lang));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E1D1B]/50 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-[#FCFBF8] border border-[#DDD5C7] shadow-[0_28px_70px_-20px_rgba(30,29,27,0.45)] max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#EDE8DF] flex items-start justify-between gap-3">
          <div className="space-y-0.5">
            <div className="text-[10px] font-mono tracking-[0.2em] text-[#B25749] uppercase">
              TOKINEKO MEMBER
            </div>
            <h2 className="text-lg font-serif font-semibold text-[#1E1D1B]">
              {providers.preview ? pick(lang,{tw:'登入或註冊',cn:'登录或注册',ja:'ログイン・新規登録'}) : mode === 'register'
                ? pick(lang, { cn: '加入时猫观象会员', tw: '加入時猫觀象會員', ja: '時猫観象 会員登録' })
                : pick(lang, { cn: '会员登录', tw: '會員登入', ja: '会員ログイン' })}
            </h2>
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

        <div className="p-5 space-y-4">
          {/* Context Banner */}
          {!providers.preview && reasonBanner && (
            <div className="rounded-xl bg-[#FAF2EE] border border-[#E5CFC9] px-3.5 py-2.5 text-xs text-[#6E342B] leading-relaxed flex items-start gap-2">
              {reason === 'compat_invite' ? (
                <HeartHandshake className="w-4 h-4 text-[#B25749] shrink-0 mt-0.5" />
              ) : (
                <Gift className="w-4 h-4 text-[#B25749] shrink-0 mt-0.5" />
              )}
              <span>{reasonBanner}</span>
            </div>
          )}

          {!providers.preview && (
          <div className="grid grid-cols-2 p-1 rounded-xl bg-[#ECE9F2] border border-[#DBD5E6] text-xs font-medium">
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`h-8 rounded-lg transition-colors cursor-pointer ${
                mode === 'register' ? 'bg-[#FCFBF8] text-[#1E1D1B] shadow-2xs' : 'text-[#6A655D] hover:text-[#1E1D1B]'
              }`}
            >
              {pick(lang, { cn: '免费注册', tw: '免費註冊', ja: '新規登録（無料）' })}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`h-8 rounded-lg transition-colors cursor-pointer ${
                mode === 'login' ? 'bg-[#FCFBF8] text-[#1E1D1B] shadow-2xs' : 'text-[#6A655D] hover:text-[#1E1D1B]'
              }`}
            >
              {pick(lang, { cn: '已有账号登录', tw: '已有帳號登入', ja: 'ログイン' })}
            </button>
          </div>)}

          {providers.preview && <div className="rounded-xl p-3 text-sm leading-relaxed bg-[#EEEAF5] text-[#46385F]">
            {providers.testMailbox ? pick(lang, {
              tw: '私密測試信箱 · 驗證碼會顯示在這裡，不會寄出郵件。僅限此瀏覽器，測試資料最多保留 7 天，請用虛構生辰。',
              cn: '私密测试邮箱 · 验证码会显示在这里，不会发送邮件。仅限此浏览器，测试数据最多保留 7 天，请用虚构生辰。',
              ja: 'テスト用メール。コードは画面に表示され、メール送信はありません。このブラウザ専用です。架空の生年月日をお使いください。保存は最長7日間です。'
            }) : pick(lang, {tw:'測試站 · 信箱驗證後註冊或登入，資料最多保留 7 天。',cn:'测试站 · 邮箱验证后注册或登录，资料最多保留 7 天。',ja:'テスト用。メールで登録・ログイン。保存は最長7日間です。'})}
            {!providers.google && <p>{pick(lang,{tw:'Google 登入尚未設定。',cn:'Google 登录尚未配置。',ja:'Google ログインは未設定です。'})}</p>}
          </div>}

          {result && (mode === 'login' || providers.emailRegistration || providers.google || providers.line) && (
            <label className="flex gap-2 items-start bg-[#EEEAF5] rounded-xl p-3 text-xs leading-relaxed text-[#46385F]">
              <input type="checkbox" className="mt-0.5 accent-[#51416E]" checked={save} onChange={e => setSave(e.target.checked)} />
              {providers.preview ? (result.kind === 'compat'
                ? pick(lang,{tw:'已取得對方同意，保存雙方出生資料與合盤摘要（最多 7 天）',cn:'已取得对方同意，保存双方出生资料与合盘摘要（最多 7 天）',ja:'相手の同意を得て、二人の出生情報と相性結果を最長7日間保存します'})
                : pick(lang,{tw:'保存本次出生資料與命盤摘要（最多 7 天）',cn:'保存本次出生资料与命盘摘要（最多 7 天）',ja:'出生情報と命盤の概要を最長7日間保存します'}))
                : result.vault
                ? pick(lang, { tw: '將本次出生資料長期存入命盤檔案庫，並保留七天紀錄', cn: '将本次出生资料长期存入命盘档案库，并保留七天记录', ja: '出生情報を命盤庫に保存し、履歴にも7日間残す' })
                : result.kind === 'compat'
                  ? pick(lang, { tw: '已取得對方同意，將雙方出生資料及合盤摘要保存七天', cn: '已取得对方同意，将双方出生资料及合盘摘要保存七天', ja: '相手の同意を得て、二人の出生情報と相性の概要を7日間保存する' })
                  : pick(lang, { tw: '將本次出生資料及命盤摘要保存七天', cn: '将本次出生资料及命盘摘要保存七天', ja: '出生情報と命盤の概要を7日間保存する' })}
            </label>
          )}

          <PolicyLinks lang={lang} />

          {/* Optional Social OAuth Buttons (LINE & Google) */}
          {(providers.line || providers.google) && (
            <div className="space-y-2">
              {providers.line && (
                <button type="button" disabled={submitting}
                  onClick={() => void oauth('line')}
                  className={`${oauthButton} bg-[#06C755] enabled:hover:bg-[#05B34C] text-white`}
                >
                  <span className={`${oauthMark} font-bold tracking-wide`}>LINE</span>
                  <span>
                    {pick(lang, { cn: '使用 LINE 一键继续', tw: '使用 LINE 一鍵繼續', ja: 'LINEアカウントで続行' })}
                  </span>
                </button>
              )}
              {providers.google && (
                <button type="button" disabled={submitting}
                  onClick={() => void oauth('google')}
                  className={`${oauthButton} bg-[#FCFBF8] enabled:hover:bg-[#F6F3EC] border border-[#DFD9CE] text-[#1E1D1B]`}
                >
                  <span className={`${oauthMark} font-serif font-bold text-[#B25749]`}>G</span>
                  <span>
                    {pick(lang, { cn: '使用 Google 账号继续', tw: '使用 Google 帳號繼續', ja: 'Googleアカウントで続行' })}
                  </span>
                </button>
              )}
              <div className="flex items-center gap-2 text-[11px] text-[#9A9389] pt-1">
                <span className="flex-1 h-px bg-[#E8E2D7]" />
                <span>{pick(lang, { cn: '或使用邮箱', tw: '或使用電子郵件', ja: 'またはメールアドレス' })}</span>
                <span className="flex-1 h-px bg-[#E8E2D7]" />
              </div>
            </div>
          )}

          {/* Email Form */}
          {mode === 'register' && !providers.emailRegistration ? (
            <div role="status" className="text-xs text-[#51416E] leading-relaxed">
              {pick(lang,{tw:'電子郵件註冊暫未開放，已有帳號可直接登入。',cn:'邮箱注册暂未开放，已有账号可直接登录。',ja:'メール登録は現在停止中です。既存のアカウントでログインできます。'})}
              {error && <p role="alert">{error}</p>}
            </div>
          ) : <form onSubmit={handleSubmit} className="space-y-3">
            {mode === 'register' && (
              <div className="space-y-1">
                <label className="text-xs text-[#51416E] block">
                  {pick(lang, { cn: '您的称呼 / 昵称（合盘邀请时展示）', tw: '您的稱呼／暱稱（合盤邀請時展示）', ja: 'ニックネーム（相性招待時に表示）' })}
                </label>
                <div className="relative">
                  <User className="w-3.5 h-3.5 text-[#8C7A62] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    maxLength={24}
                    placeholder={pick(lang, { cn: '例如：小猫 / Luna', tw: '例如：小貓 / Luna', ja: '例：ルナ / ねこ' })}
                    className="w-full h-10 pl-9 pr-3.5 rounded-xl bg-[#F6F3EC] border border-[#DFD9CE] text-xs text-[#1E1D1B] focus:outline-none focus:border-[#1E1D1B]"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1">
              <label htmlFor="member-email" className="text-xs text-[#51416E] block">
                {pick(lang, { cn: '电子邮箱', tw: '電子郵件', ja: 'メールアドレス' })}
              </label>
              <div className="relative">
                <Mail className="w-3.5 h-3.5 text-[#8C7A62] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="member-email" type="email"
                  required
                  autoComplete="email"
                  value={email} readOnly={providers.testMailbox}
                  disabled={sending} onChange={(e) => { setEmail(e.target.value); setSent(false); setCode(''); }}
                  placeholder="you@example.com"
                  className="w-full h-10 pl-9 pr-3.5 rounded-xl bg-[#F6F3EC] border border-[#DFD9CE] text-xs text-[#1E1D1B] focus:outline-none focus:border-[#1E1D1B]"
                />
              </div>
            </div>

            {useCode && (
              <div className="space-y-1">
                <label htmlFor="member-code" className="text-xs text-[#51416E]">{pick(lang, {tw:'電子郵件驗證碼', cn:'邮箱验证码', ja:'メール確認コード'})}</label>
                <div className="flex gap-2">
                  <input id="member-code" inputMode="numeric" autoComplete="one-time-code" required pattern="[0-9]{6}" placeholder="000000"
                    value={code} onChange={e => setCode(e.target.value.normalize('NFKC').replace(/\D/g,'').slice(0,6))}
                    className="min-w-0 flex-1 h-10 px-3 rounded-xl border border-[#CFC7DD] text-sm tracking-widest" />
                  <button type="button" disabled={sending || submitting || !!seconds || !email.trim()} onClick={send}
                    className="rounded-xl bg-[#51416E] px-3 text-white text-xs disabled:opacity-60">
                    {sending ? '…' : seconds ? seconds + ' s' : providers.testMailbox ? pick(lang,{tw:'取得測試碼',cn:'获取测试码',ja:'コードを取得'}) : pick(lang, {tw:'寄送驗證碼', cn:'发送验证码', ja:'コードを送信'})}
                  </button>
                </div>
                {testCode && providers.testMailbox && <p role="status" className="text-sm text-[#46385F]">
                  {pick(lang,{tw:'測試碼（10 分鐘有效）',cn:'测试码（10 分钟有效）',ja:'テストコード（10分間有効）'})}
                  <strong className="ml-2 font-mono tracking-widest">{testCode}</strong>
                </p>}
                {sent && !providers.testMailbox && <p role="status" className="text-xs text-[#51416E]">{pick(lang, {tw:'已寄出，10 分鐘內有效。請一併檢查垃圾郵件。', cn:'已发送，10 分钟内有效。请同时检查垃圾邮件。', ja:'送信しました。有効期限は10分です。迷惑メールもご確認ください。'})}</p>}
              </div>
            )}

            {!providers.preview && <div className="space-y-1">
              <label htmlFor="member-password" className="text-xs text-[#51416E] block">
                {pick(lang, { cn: '密码（至少 8 位）', tw: '密碼（至少 8 位）', ja: 'パスワード（8文字以上）' })}
              </label>
              <div className="relative">
                <Lock className="w-3.5 h-3.5 text-[#8C7A62] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="member-password" type="password" maxLength={128}
                  required
                  minLength={8}
                  autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-10 pl-9 pr-3.5 rounded-xl bg-[#F6F3EC] border border-[#DFD9CE] text-xs text-[#1E1D1B] focus:outline-none focus:border-[#1E1D1B]"
                />
              </div>
            </div>}

            {error && (
              <div role="alert" className="rounded-xl bg-[#FDECE9] border border-[#E5B8B0] px-3 py-2 text-xs text-[#9A3327]">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || sending || !providers.email || (useCode && (!providers.emailRegistration || code.length !== 6))}
              className="w-full h-11 rounded-xl bg-[#51416E] hover:bg-[#403359] disabled:opacity-60 text-[#FCFBF8] text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              <span>
                {providers.preview ? pick(lang,{tw:'驗證並進入會員中心',cn:'验证并进入会员中心',ja:'確認してマイページへ'}) : mode === 'register'
                  ? pick(lang, { cn: '立即注册并开启专属权益', tw: '立即註冊並開啟專屬權益', ja: '登録して特典を受け取る' })
                  : pick(lang, { cn: '登录会员', tw: '登入會員', ja: 'ログインする' })}
              </span>
            </button>
          </form>}

          {!providers.preview && (
          <div className="pt-2 border-t border-[#EDE8DF] grid grid-cols-1 gap-1.5 text-[11px] text-[#6A655D]">
            <div className="flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 text-[#2E7D5B] shrink-0" />
              <span>
                {pick(lang, {
                  cn: `邀请 ${providers.threshold} 位好友注册并排盘，免费领 1 次 AI 手相精批`,
                  tw: `邀請 ${providers.threshold} 位好友註冊並排盤，免費領 1 次 AI 手相精批`,
                  ja: `友だち ${providers.threshold} 名の登録＆命盤作成で AI 手相鑑定 1 回無料`,
                })}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 text-[#2E7D5B] shrink-0" />
              <span>
                {pick(lang, {
                  cn: '自动保留近 7 天排盘结果，挚友/恋人/亲属合盘随时回看',
                  tw: '自動保留近 7 天排盤結果，摯友／戀人／親屬合盤隨時回看',
                  ja: '過去7日間の命盤・相性診断履歴を自動保存していつでも再閲覧',
                })}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 text-[#2E7D5B] shrink-0" />
              <span>
                {pick(lang, {
                  cn: `邀请好友解锁《三年大师详批》，享 ${providers.rebateRatePct}% 推广现金返利`,
                  tw: `邀請好友解鎖《三年大師詳批》，享 ${providers.rebateRatePct}% 推廣現金返利`,
                  ja: `招待した友だちが《三年大師詳批》を解禁すると ${providers.rebateRatePct}% 還元`,
                })}
              </span>
            </div>
          </div>)}
        </div>
      </div>
    </div>
  );
}
