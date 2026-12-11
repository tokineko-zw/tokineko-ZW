import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, HeartHandshake, Loader2, ShieldCheck, Sparkles } from 'lucide-react';
import {
  computeDualChart,
  type BirthInput,
  type RelationType,
} from '../lib/astroEngine';
import type { Lang, UIStrings } from '../lib/i18n';
import { resolveChartPersona } from '../lib/spiritPersonas';
import {
  authErrorMessage,
  completeInvite,
  fetchInvite,
  pick,
  type InvitePayload,
} from '../lib/memberClient';
import { BirthInputFields } from './BirthInputForm';
import { SpiritCardArtwork } from './SpiritCardArtwork';

interface CompatInviteLandingViewProps {
  token: string;
  lang: Lang;
  t: UIStrings;
  defaultGuestInput: BirthInput;
  onComplete: (
    inviterInput: BirthInput,
    guestInput: BirthInput,
    relationType: RelationType,
    inviterName: string
  ) => void;
  onGoHome: () => void;
}

const RELATION_LABELS: Record<RelationType, { cn: string; tw: string; ja: string }> = {
  friendship: { cn: '挚友 · 朋友默契', tw: '摯友 · 朋友默契', ja: '親友・友だち相性' },
  romantic: { cn: '恋人 · 伴侣契合', tw: '戀人 · 伴侶契合', ja: '恋人・パートナー相性' },
  family: { cn: '父母 · 亲属家人', tw: '父母 · 親屬家人', ja: '親子・家族親族' },
  situationship: { cn: '暧昧 · 暗恋默契', tw: '曖昧 · 暗戀默契', ja: '片想い・曖昧な関係' },
  marriage: { cn: '婚姻 · 长期相处', tw: '婚姻 · 長期相處', ja: '結婚・長期パートナー' },
  business: { cn: '事业 · 合伙互补', tw: '事業 · 合夥互補', ja: 'ビジネス・共同経営' },
};

export function CompatInviteLandingView({
  token,
  lang,
  t,
  defaultGuestInput,
  onComplete,
  onGoHome,
}: CompatInviteLandingViewProps) {
  const [invite, setInvite] = useState<InvitePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [guestDraft, setGuestDraft] = useState<BirthInput>(defaultGuestInput);
  const [relationType, setRelationType] = useState<RelationType>('romantic');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    fetchInvite(token)
      .then((data) => {
        if (cancelled) return;
        setInvite(data);
        setRelationType(data.relationType);
        // Ensure referral attribution is captured even if query param was stripped by chat apps
        if (data.referralCode) {
          try {
            window.localStorage.setItem(
              'tk_ref',
              JSON.stringify({ ref: data.referralCode, at: Date.now() })
            );
          } catch {
            // ignore
          }
        }
      })
      .catch((err) => {
        if (cancelled) return;
        const code = err instanceof Error ? err.message : 'INVITE_NOT_FOUND';
        setError(authErrorMessage(code, lang));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token, lang]);

  const inviterPreview = useMemo(() => {
    if (!invite) return null;
    const chart = computeDualChart(invite.input, lang);
    const persona = resolveChartPersona(chart, lang);
    return { chart, persona };
  }, [invite, lang]);

  if (loading) {
    return (
      <div className="max-w-xl mx-auto py-16 text-center space-y-3">
        <Loader2 className="w-6 h-6 animate-spin text-[#B25749] mx-auto" />
        <div className="text-xs text-[#6A655D]">
          {pick(lang, {
            cn: '正在开启好友的双人合盘邀请函…',
            tw: '正在開啟好友的雙人合盤邀請函…',
            ja: '相性合盤の招待状を読み込んでいます…',
          })}
        </div>
      </div>
    );
  }

  if (error || !invite || !inviterPreview) {
    return (
      <div className="max-w-xl mx-auto pt-8">
        <div className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-6 sm:p-8 text-center space-y-4">
          <div className="text-lg font-serif font-semibold text-[#1E1D1B]">
            {error || pick(lang, { cn: '邀请链接不存在或已失效', tw: '邀請連結不存在或已失效', ja: '招待リンクが見つかりません' })}
          </div>
          <button
            type="button"
            onClick={onGoHome}
            className="h-10 px-6 rounded-xl bg-[#1E1D1B] text-[#FCFBF8] text-xs font-medium cursor-pointer"
          >
            {pick(lang, { cn: '返回时猫观象首页免费排盘', tw: '返回時猫觀象首頁免費排盤', ja: 'トップページで無料命盤を作成' })}
          </button>
        </div>
      </div>
    );
  }

  const spirit = inviterPreview.persona.primarySpirit;
  const spiritCopy = spirit.copy[lang];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void completeInvite(token).catch(() => undefined);
    onComplete(
      { ...invite.input, name: invite.inviterName },
      guestDraft,
      relationType,
      invite.inviterName
    );
  };

  return (
    <div className="max-w-4xl mx-auto pt-2 space-y-6">
      {/* Inviter Spirit Card Preview Banner (Privacy-Protected: No birth date/hour exposed) */}
      <section className="rounded-2xl bg-gradient-to-br from-[#FAF2EE] via-[#FCFBF8] to-[#F4EFE4] border border-[#DFC5BD] p-5 sm:p-7">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
          <div className="md:col-span-4 flex justify-center">
            <div className="w-40 sm:w-44 rounded-2xl overflow-hidden border border-[#DFD5C5] bg-[#FCFBF8] shadow-sm">
              <SpiritCardArtwork spirit={spirit} alt={spiritCopy.name} className="w-full h-auto" />
            </div>
          </div>

          <div className="md:col-span-8 space-y-3">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FCFBF8] border border-[#E5CFC9] text-[11px] font-medium text-[#B25749]">
              <HeartHandshake className="w-3.5 h-3.5" />
              <span>{pick(lang, RELATION_LABELS[relationType])}</span>
            </div>

            <h1 className="text-2xl sm:text-[26px] font-serif font-semibold text-[#1E1D1B] leading-snug">
              {pick(lang, {
                cn: `【${invite.inviterName}】邀请你一起测八字 × 紫微双人合盘`,
                tw: `【${invite.inviterName}】邀請你一起測八字 × 紫微雙人合盤`,
                ja: `【${invite.inviterName}】さんから二人の相性合盤への招待状が届いています`,
              })}
            </h1>

            <p className="text-xs sm:text-sm text-[#5C544B] leading-relaxed">
              {pick(lang, {
                cn: `${invite.inviterName} 已排好命盘（本命星灵：【${spiritCopy.name}】·「${spiritCopy.tagline}」）。在下方输入您的出生信息，即可免费揭晓你们的五行互补度、四柱合冲与紫微相处温度。`,
                tw: `${invite.inviterName} 已排好命盤（本命星靈：【${spiritCopy.name}】·「${spiritCopy.tagline}」）。在下方輸入您的出生資訊，即可免費揭曉你們的五行互補度、四柱合沖與紫微相處溫度。`,
                ja: `${invite.inviterName}さんの守護星霊は【${spiritCopy.name}】（「${spiritCopy.tagline}」）。下にあなたの生年月日を入力すると、二人の五行補完と相性スコアが無料で開きます。`,
              })}
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] text-[#7A6A55]">
              <Sparkles className="w-3.5 h-3.5 text-[#B25749]" />
              <span>
                {pick(lang, {
                  cn: '隐私保护：双方具体出生时刻已受保护，无需注册即可立刻查看合盘结果',
                  tw: '隱私保護：雙方具體出生時刻已受保護，無需註冊即可立刻查看合盤結果',
                  ja: 'プライバシー保護：お互いの詳しい出生時刻は伏せられたまま、登録不要ですぐ診断できます',
                })}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Guest Birth Input Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 sm:p-7 space-y-6 shadow-[0_12px_34px_-24px_rgba(30,29,27,0.1)]"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EDE8DF] pb-4">
          <div>
            <h2 className="text-lg font-serif font-semibold text-[#1E1D1B]">
              {pick(lang, {
                cn: '填写您的出生信息（乙方）',
                tw: '填寫您的出生資訊（乙方）',
                ja: 'あなたの生年月日を入力',
              })}
            </h2>
            <p className="text-xs text-[#6A655D]">
              {pick(lang, {
                cn: `系统将自动结合真太阳时，与【${invite.inviterName}】的命盘进行八字 × 紫微双轨合参`,
                tw: `系統將自動結合真太陽時，與【${invite.inviterName}】的命盤進行八字 × 紫微雙軌合參`,
                ja: `真太陽時で補正し、【${invite.inviterName}】さんの命盤と四柱推命×紫微斗数で精密合盤します`,
              })}
            </p>
          </div>

          {/* Relationship Switcher */}
          <div className="flex flex-wrap gap-1.5">
            {(['friendship', 'romantic', 'family', 'situationship', 'marriage', 'business'] as RelationType[]).map((rel) => (
              <button
                key={rel}
                type="button"
                onClick={() => setRelationType(rel)}
                className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer ${
                  relationType === rel
                    ? 'bg-[#1E1D1B] text-[#FCFBF8] border-[#1E1D1B]'
                    : 'bg-[#F6F3EC] text-[#5C564E] border-[#DFD9CE]'
                }`}
              >
                {pick(lang, RELATION_LABELS[rel])}
              </button>
            ))}
          </div>
        </div>

        <BirthInputFields
          value={guestDraft}
          onChange={setGuestDraft}
          lang={lang}
          t={t}
          idPrefix="invite-guest"
        />

        <div className="pt-3 border-t border-[#EDE8DF] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 text-[11px] text-[#8C847A]">
            <ShieldCheck className="w-3.5 h-3.5 text-[#6B8874] shrink-0" />
            <span>
              {pick(lang, {
                cn: '您的生辰仅用于本次即时合盘演算，不会对外公开',
                tw: '您的生辰僅用於本次即時合盤演算，不會對外公開',
                ja: '入力された生年月日は今回の相性演算のみに使用され、公開されません',
              })}
            </span>
          </span>

          <button
            type="submit"
            className="w-full sm:w-auto h-12 px-8 rounded-xl bg-[#B25749] hover:bg-[#9B483B] text-[#FCFBF8] text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <HeartHandshake className="w-4 h-4" />
            <span>
              {pick(lang, {
                cn: `立即揭晓我与 ${invite.inviterName} 的合盘契合度`,
                tw: `立即揭曉我與 ${invite.inviterName} 的合盤契合度`,
                ja: `${invite.inviterName}さんとの相性結果を見る`,
              })}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
