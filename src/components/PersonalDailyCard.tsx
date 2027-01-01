import { ElementMark } from './ElementMark';
import { MemberRhythm } from './MemberRhythm';
import { localDay } from '../lib/memberReturn';
import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Check, Compass, ShieldAlert, Sparkles, Star } from 'lucide-react';
import type { BirthInput } from '../lib/astroEngine';
import type { Lang } from '../lib/i18n';
import type { SavedProfileItem } from '../lib/memberClient';
import { computePersonalDailyFortune } from '../lib/personalDailyFortune';

interface PersonalDailyCardProps {
  lang: Lang;
  primaryInput: BirthInput | null;
  primaryLabel?: string;
  profiles?: SavedProfileItem[];
  selectedProfileId?: string | null;
  onSelectProfile?: (profile: SavedProfileItem) => void;
  onBindChart?: () => void;
  onOpenFullChart?: (input: BirthInput) => void;
  storageKey?: string;
  onDaily?: () => void;
  variant?: 'full' | 'compact';
}

export function PersonalDailyCard({
  lang,
  primaryInput,
  primaryLabel,
  profiles = [],
  selectedProfileId,
  onSelectProfile,
  onBindChart,
  onOpenFullChart,
  storageKey,
  onDaily,
  variant = 'full',
}: PersonalDailyCardProps) {
  const [today, setToday] = useState(() => localDay(new Date()));
  useEffect(() => {
    const refresh = () => setToday(localDay(new Date()));
    const tomorrow = new Date();
    tomorrow.setHours(24, 0, 0, 100);
    const timer = window.setTimeout(refresh, Math.max(0, tomorrow.getTime() - Date.now()));
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, [today]);
  const fortune = useMemo(() => {
    if (!primaryInput) return null;
    try {
      return computePersonalDailyFortune(
        primaryLabel ? { ...primaryInput, name: primaryLabel } : primaryInput,
        lang,
        new Date(today + 'T12:00:00')
      );
    } catch {
      return null;
    }
  }, [primaryInput, primaryLabel, lang, today]);

  const ui =
    lang === 'ja-JP'
      ? {
          eyebrow: 'PERSONAL TRANSIT · 本日の個人流日運勢',
          emptyTitle: 'あなたの命盤に連動する「今日の個人運勢」を有効にする',
          emptyDesc:
            '一度命盤を作成するか会員の「命盤ファイル庫」に自分の生辰を保存すると、毎日の干支と日主（日干・日支）から専用の吉凶スコアと一言アドバイスが自動表示されます。',
          emptyCta: '生辰を入力して個人運勢を開く',
          favHit: '喜用五行と共鳴中',
          career: '行動・仕事',
          wealth: '財気・人脈',
          mood: '心境・恋愛',
          doLabel: '今日のおすすめ',
          dontLabel: '今日の注意点',
          colorLabel: '開運色',
          hourLabel: '吉時',
          openChart: '本命盤を見る',
          switchProfile: '表示する命盤を切替',
          scoreUnit: '点',
        }
      : lang === 'zh-CN'
        ? {
            eyebrow: 'PERSONAL TRANSIT · 专属今日流日运势',
            emptyTitle: '绑定您的本命盘，每日自动推演专属流日吉凶',
            emptyDesc:
              '只要排过一次个人命盘，或在会员「命盘档案库」设为本命主档，每天打开本站即可按您的真实日主与喜用五行，自动查看今日流日十神、顺逆分数与一句贴心提醒。',
            emptyCta: '立刻起盘开启专属日运',
            favHit: '喜用五行共振',
            career: '事业行动',
            wealth: '财气人脉',
            mood: '心境感情',
            doLabel: '今日宜做',
            dontLabel: '今日避开',
            colorLabel: '今日幸运色',
            hourLabel: '黄金吉时',
            openChart: '展开完整命盘',
            switchProfile: '切换档案看日运',
            scoreUnit: '分',
          }
        : {
            eyebrow: 'PERSONAL TRANSIT · 專屬今日流日運勢',
            emptyTitle: '綁定您的本命盤，每日自動推演專屬流日吉凶',
            emptyDesc:
              '只要排過一次個人命盤，或在會員「命盤檔案庫」設為本命主檔，每天打開本站即可依您的真實日主與喜用五行，自動查看今日流日十神、順逆分數與一句貼心提醒。',
            emptyCta: '立刻起盤開啟專屬日運',
            favHit: '喜用五行共振',
            career: '事業行動',
            wealth: '財氣人脈',
            mood: '心境感情',
            doLabel: '今日宜做',
            dontLabel: '今日避開',
            colorLabel: '今日幸運色',
            hourLabel: '黃金吉時',
            openChart: '展開完整命盤',
            switchProfile: '切換檔案看日運',
            scoreUnit: '分',
          };

  if (!fortune) {
    if (variant === 'compact') return null;
    return (
      <section className="velvet-card rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-display tracking-[0.2em] text-[#F5C96B] font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{ui.eyebrow}</span>
          </div>
          <h2 className="text-lg sm:text-xl font-serif font-semibold text-[#FAF7F2]">
            {ui.emptyTitle}
          </h2>
          <p className="text-xs sm:text-sm text-[#CFC5EC] leading-relaxed">{ui.emptyDesc}</p>
        </div>
        {onBindChart && (
          <button
            type="button"
            onClick={onBindChart}
            className="btn-imperial-gold h-11 px-5 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{ui.emptyCta}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </section>
    );
  }

  const rhythm = storageKey && (
    <MemberRhythm key={storageKey + today + lang} storageKey={storageKey} today={fortune.dateKey}
      lang={lang} dayMaster={fortune.dayMaster} compact={variant === 'compact'} onDaily={onDaily} />
  );

  // Compact strip for Home / return-visit greeting
  if (variant === 'compact') {
    return (
      <section className="velvet-card rounded-2xl px-4 sm:px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 border-[#E5C17B]/35">
        <div className="flex items-start sm:items-center gap-3.5 min-w-0">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#F5C96B] to-[#E5A737] text-[#140828] flex flex-col items-center justify-center shrink-0 shadow-[0_6px_18px_-4px_rgba(240,185,75,0.45)]">
            <span className="text-base font-mono font-bold leading-none tabular-nums">
              {fortune.overallScore}
            </span>
            <span className="text-[9px] font-semibold mt-0.5">{fortune.gradeLabel.slice(0, 2)}</span>
          </div>
          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <span className="font-mono text-[#F5C96B] font-semibold">
                {fortune.todayGanZhi}日 · {fortune.tenGodLabel}
              </span>
              <span className="text-[#B8ACD8]">·</span>
              <span className="text-[#FAF7F2] font-serif font-semibold">
                {fortune.ownerName}（{fortune.natalDayPillar}）
              </span>
              {fortune.hitsFavorable && (
                <span className="px-1.5 py-0.5 rounded bg-[#2D7A58]/30 border border-[#6EE7B7]/40 text-[#6EE7B7] text-[10px] font-medium">
                  {ui.favHit}
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-[#DDD4F6] leading-snug line-clamp-2">
              {fortune.headline} — {fortune.dailyTip}
            </p>
            {rhythm}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onDaily && (
            <button type="button" onClick={onDaily} className="rounded-lg text-[#F5C96B] text-xs px-3 min-h-10 border border-[#E5C17B]/45">
              {lang === 'ja-JP' ? '今日の詳細' : lang === 'zh-CN' ? '查看今日' : '查看今日'}
            </button>
          )}
          {onOpenFullChart && primaryInput && (
            <button
              type="button"
              onClick={() => onOpenFullChart(primaryInput)}
              className="h-9 px-4 rounded-lg border border-[#E5C17B]/45 bg-[#24114E]/80 hover:bg-[#3B1973] text-[#F5C96B] text-xs font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>{ui.openChart}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </section>
    );
  }

  // Full Personal Daily Fortune Card (Moonlit Warm Jade Focal Scroll)
  return (
    <section className="jade-scroll-card rounded-2xl p-5 sm:p-6 space-y-5">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-[#E3D8C2] pb-4">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-display tracking-[0.18em] text-[#D9483B] font-semibold">
            <Compass className="w-3.5 h-3.5" />
            <span>{ui.eyebrow}</span>
          </div>
          <div className="flex flex-wrap items-baseline gap-2.5">
            <h2 className="text-xl sm:text-2xl font-serif font-semibold text-[#1A0F33]">
              {fortune.ownerName} · {fortune.tenGodLabel}
            </h2>
            <span className="px-2.5 py-0.5 rounded-md bg-[#3B1973] text-[#FAF7F2] text-[11px] font-semibold">
              {fortune.gradeLabel}
            </span>
            {fortune.hitsFavorable && (
              <span className="px-2 py-0.5 rounded-md bg-[#EAF4EE] border border-[#B5D6C3] text-[#24684B] text-[11px] font-semibold">
                ✦ {ui.favHit}
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#4A3E66] font-mono tabular-nums">
            <span>{fortune.solarLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{fortune.lunarLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="font-semibold text-[#3B1973]">
              今日 {fortune.todayGanZhi} × 本命日柱 {fortune.natalDayPillar}
            </span>
            {fortune.favorableElements.length > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-2 flex-wrap">
                  喜用
                  {fortune.favorableElements.map(el => <ElementMark key={el} element={el} />)}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Overall Score Seal */}
        <div className="flex items-center gap-3 shrink-0 self-start">
          <div className="px-4 py-2.5 rounded-xl bg-[#3B1973] text-[#FAF7F2] text-center min-w-[84px] shadow-xs">
            <div className="text-2xl font-serif font-bold tabular-nums leading-none text-[#F5C96B]">
              {fortune.overallScore}
            </div>
            <div className="text-[10px] text-[#DDD4F6] mt-1">{fortune.branchRelationLabel.split(' · ')[0]}</div>
          </div>
        </div>
      </div>

      {/* Optional Saved Profile Quick Switcher */}
      {(profiles.length > 1 || (profiles.length === 1 && !selectedProfileId)) && onSelectProfile && (
        <div className="flex flex-wrap items-center gap-1.5 text-xs sm:max-h-40 sm:overflow-y-auto">
          <span className="text-[11px] text-[#635682] mr-1">{ui.switchProfile}：</span>
          {profiles.map((pf) => {
            const active = selectedProfileId ? pf.id === selectedProfileId : pf.isSelf;
            return (
              <button
                key={pf.id}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectProfile(pf)}
                className={`min-h-10 px-2.5 rounded-lg text-xs font-medium transition-colors inline-flex items-center gap-1 cursor-pointer ${
                  active
                    ? 'bg-[#3B1973] text-[#FAF7F2]'
                    : 'bg-[#F1ECE1] border border-[#DFD4BE] text-[#4A3E66] hover:border-[#3B1973]'
                }`}
              >
                {pf.isSelf && <Star className="w-3 h-3 text-[#F5C96B]" />}
                <span>{pf.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Headline & Personalized One-Line Guidance */}
      <div className="rounded-xl bg-[#F1ECE1] border border-[#DFD4BE] p-4 space-y-1.5">
        <div className="text-sm sm:text-base font-serif font-semibold text-[#1A0F33]">
          {fortune.headline}
        </div>
        <p className="text-xs sm:text-[13px] text-[#4A3E66] leading-[1.85]">{fortune.dailyTip}</p>
      </div>

      {/* 3-Axis Scores + Dos / Don'ts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left 5 Cols: 3-Axis Mini Bars + Lucky Color & Hour */}
        <div className="lg:col-span-5 rounded-xl bg-white/80 border border-[#E3D8C2] p-4 space-y-3">
          {[
            { label: ui.career, val: fortune.careerScore, bar: 'bg-[#3B1973]' },
            { label: ui.wealth, val: fortune.wealthScore, bar: 'bg-[#D99B26]' },
            { label: ui.mood, val: fortune.moodScore, bar: 'bg-[#2D7A58]' },
          ].map((m) => (
            <div key={m.label} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#4A3E66] font-medium">{m.label}</span>
                <span className="font-mono font-semibold text-[#1A0F33] tabular-nums">
                  {m.val} {ui.scoreUnit}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-[#ECE5D8] overflow-hidden">
                <div className={`h-full rounded-full ${m.bar}`} style={{ width: `${m.val}%` }} />
              </div>
            </div>
          ))}

          <div className="pt-2 border-t border-[#ECE5D8] grid grid-cols-2 gap-2 text-[11px]">
            <div>
              <div className="text-[#635682]">{ui.colorLabel}</div>
              <div className="font-medium text-[#1A0F33] mt-0.5">{fortune.luckyColor}</div>
            </div>
            <div>
              <div className="text-[#635682]">{ui.hourLabel}</div>
              <div className="font-medium text-[#1A0F33] mt-0.5">{fortune.luckyHour}</div>
            </div>
          </div>
        </div>

        {/* Right 7 Cols: Actionable Dos & Caution */}
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-xl bg-[#F3F8F5] border border-[#CFE0D5] p-3.5 space-y-2">
            <div className="text-xs font-semibold text-[#24684B] flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5" />
              <span>{ui.doLabel}</span>
            </div>
            <ul className="space-y-1.5 text-xs text-[#2F463A] leading-relaxed">
              {fortune.dos.map((d, idx) => (
                <li key={idx} className="flex items-start gap-1.5">
                  <span className="font-mono text-[10.5px] text-[#24684B] shrink-0 mt-0.5">
                    0{idx + 1}.
                  </span>
                  <span>{d}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl bg-[#FDF5F3] border border-[#E7CBC5] p-3.5 flex flex-col justify-between space-y-2">
            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#B25749] flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>{ui.dontLabel}</span>
              </div>
              <p className="text-xs text-[#59352F] leading-relaxed">{fortune.donts}</p>
            </div>
            <div className="text-[11px] font-medium text-[#7A5D3A] pt-2 border-t border-[#EED7D2]">
              {fortune.branchRelationLabel}
            </div>
          </div>
        </div>
      </div>
      {rhythm}
      {!storageKey && onOpenFullChart && (
        <p className="text-xs leading-relaxed text-[#635682]">
          {lang === 'ja-JP' ? '命盤を開いて保存すると、マイページで直近7日間の記録と節入りの通知が使えます。'
            : lang === 'zh-CN' ? '打开命盘，选择「存入档案库」，就能在会员中心记录近七天的小事、开启节气月提醒。'
              : '打開命盤，選擇「存入檔案庫」，就能在會員中心記錄近七天的小事、開啟節氣月提醒。'}
        </p>
      )}
      {onOpenFullChart && primaryInput && (
        <button type="button" onClick={() => onOpenFullChart(primaryInput)}
          className="inline-flex items-center justify-center gap-2 min-h-10 rounded-lg border border-[#D5CDDF] px-4 text-sm">
          {ui.openChart} · {fortune.ownerName} <ArrowRight className="size-4" />
        </button>
      )}
    </section>
  );
}
