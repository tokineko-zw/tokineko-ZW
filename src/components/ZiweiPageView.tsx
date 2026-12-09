import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CalendarCheck2,
  ChevronDown,
  ChevronUp,
  Compass,
  ShieldCheck,
} from 'lucide-react';
import type { BirthInput, FullChartResult, ZiweiPalaceData } from '../lib/astroEngine';
import type { Lang, UIStrings } from '../lib/i18n';
import type { BookingServiceType } from '../lib/cmsTypes';
import { BirthInputFields } from './BirthInputForm';
import { ZiweiGridSection } from './ZiweiGridSection';

interface ZiweiPageViewProps {
  chart: FullChartResult;
  draft: BirthInput;
  onDraftChange: (next: BirthInput) => void;
  hasGeneratedChart: boolean;
  onSubmitBirth: (e: React.FormEvent) => void;
  onResetToForm: () => void;
  onLoadSample: () => void;
  onGoBazi: () => void;
  onGoCompat: () => void;
  onOpenBooking: (serviceType?: BookingServiceType) => void;
  onOpenPrivacy: () => void;
  lang: Lang;
  t: UIStrings;
}

function findPalaceByPattern(palaces: ZiweiPalaceData[], pattern: RegExp): ZiweiPalaceData | undefined {
  return palaces.find((p) => pattern.test(p.name));
}

function formatStarsLine(palace: ZiweiPalaceData | undefined, emptyLabel: string): string {
  if (!palace) return emptyLabel;
  if (palace.majorStars.length === 0) return emptyLabel;
  return palace.majorStars
    .map((s) => `${s.name}${s.brightness ? `(${s.brightness})` : ''}${s.mutagen ? `·化${s.mutagen}` : ''}`)
    .join(' · ');
}

export function ZiweiPageView({
  chart,
  draft,
  onDraftChange,
  hasGeneratedChart,
  onSubmitBirth,
  onResetToForm,
  onLoadSample,
  onGoBazi,
  onGoCompat,
  onOpenBooking,
  onOpenPrivacy,
  lang,
  t,
}: ZiweiPageViewProps) {
  const [editDrawerOpen, setEditDrawerOpen] = useState(false);

  const ui =
    lang === 'ja-JP'
      ? {
          kicker: 'ZIWEI DOU SHU · 紫微斗数専頁',
          intakeTitle: '紫微斗数・十二宮命盤',
          intakeSubtitle:
            '真太陽時で補正した出生時刻に基づき、十二宮方盤・三方四正・四化飛星（禄・権・科・忌）と本命／大限／流年の三層を静かに展開します。',
          submitBtn: '紫微十二宮を展開する',
          sampleBtn: 'サンプル紫微命盤を見る →',
          privacyNote: 'ブラウザ内で即時演算し、個人生辰データは一切保存しません · 伝統文化参考',
          privacyLink: 'プライバシー・免責',
          backForm: '生年月日を再入力する',
          resultTitle: '紫微斗数・十二宮命盤',
          resultSubtitle: '任意の宮位をクリックすると三方四正の飛星ラインと星曜詳細が表示されます',
          bookingBtn: '命盤付き個別予約',
          switchBazi: '同じ生辰で八字四柱を見る',
          fourPalacesKicker: '核心四宮 · 星曜速覧',
          fourPalacesTitle: '命宮・官禄・財帛・夫妻の四要宮まとめ',
          fourPalacesSub:
            '紫微斗数では「命宮・官禄・財帛」の三方四正で一生の骨格と仕事・財の流れを観て、「夫妻宮」で感情とパートナー縁を読み解きます。',
          auxLabel: '輔星・吉煞',
          sihuaLabel: '生年四化飛星',
          crossTitle: '同じ生辰の「八字四柱・120 神煞」も併せて確認しませんか？',
          crossSub: 'すでに生年月日が同期されているため、再入力なしで八字細盤・大運流年・稀世格局をそのまま閲覧できます。',
          goBaziBtn: '八字四柱細盤へ切替',
          goCompatBtn: '二人合盤へ',
        }
      : lang === 'zh-CN'
        ? {
            kicker: 'ZIWEI DOU SHU · 紫微斗数专页',
            intakeTitle: '静心起紫微十二宫命盘',
            intakeSubtitle:
              '依真太阳时精准定盘，呈现传统四乘四十二宫方盘、三方四正交互飞线、生年四化（禄权科忌）以及本命 / 大限 / 流年三层切换。',
            submitBtn: '展开紫微十二宫命盘',
            sampleBtn: '先看示例紫微命盘 →',
            privacyNote: '纯本地实时演算，不储存您的个人生辰资料 · 仅供参考与自我探索',
            privacyLink: '隐私与理性声明',
            backForm: '重新输入生辰',
            resultTitle: '紫微斗数 · 十二宫互动命盘',
            resultSubtitle: '点击任意宫位即可联动高亮三方四正（对宫与三合宫），并查看本命 / 大限 / 流年宫职切换',
            bookingBtn: '带盘预约详批',
            switchBazi: '切换查看八字四柱',
            fourPalacesKicker: '核心四宫 · 星曜速览',
            fourPalacesTitle: '命宫 · 官禄 · 财帛 · 夫妻四要宫提要',
            fourPalacesSub:
              '紫微看盘先立「命、财、官」三方四正定一生主轴，再参「夫妻宫」观亲密关系与情绪共振。',
            auxLabel: '同宫辅星',
            sihuaLabel: '生年四化落宫',
            crossTitle: '想同步查看同组生辰的「八字四柱与 120 神煞」？',
            crossSub: '系统已为您自动同步当前生辰，无需重复填写即可直达八字专业细盘、流年大运与稀有命格评估。',
            goBaziBtn: '前往八字排盘专页',
            goCompatBtn: '去测双人合盘',
          }
        : {
            kicker: 'ZIWEI DOU SHU · 紫微斗數專頁',
            intakeTitle: '靜心起紫微十二宮命盤',
            intakeSubtitle:
              '依真太陽時精準定盤，呈現傳統四乘四十二宮方盤、三方四正互動飛線、生年四化（祿權科忌）以及本命／大限／流年三層切換。',
            submitBtn: '展開紫微十二宮命盤',
            sampleBtn: '先看範例紫微命盤 →',
            privacyNote: '純本地即時演算，不儲存您的個人生辰資料 · 僅供傳統文化參考',
            privacyLink: '隱私與理性聲明',
            backForm: '重新輸入生辰',
            resultTitle: '紫微斗數 · 十二宮互動命盤',
            resultSubtitle: '點擊任意宮位即可連動高亮三方四正（對宮與三合宮），並查看本命／大限／流年宮職切換',
            bookingBtn: '帶盤預約詳批',
            switchBazi: '切換查看八字四柱',
            fourPalacesKicker: '核心四宮 · 星曜速覽',
            fourPalacesTitle: '命宮 · 官祿 · 財帛 · 夫妻四要宮提要',
            fourPalacesSub:
              '紫微看盤先立「命、財、官」三方四正定一生主軸，再參「夫妻宮」觀親密關係與情緒共振。',
            auxLabel: '同宮輔星',
            sihuaLabel: '生年四化落宮',
            crossTitle: '想同步查看同組生辰的「八字四柱與 120 神煞」？',
            crossSub: '系統已為您自動同步當前生辰，無需重複填寫即可直達八字專業細盤、流年大運與稀有命格評估。',
            goBaziBtn: '前往八字排盤專頁',
            goCompatBtn: '去測雙人合盤',
          };

  const coreFourPalaces = useMemo(() => {
    const palaces = chart.ziwei.palaces;
    const life = palaces[chart.ziwei.lifePalaceIndex] || findPalaceByPattern(palaces, /命宮|命宫/);
    const career = findPalaceByPattern(palaces, /官祿|官禄|事業|事业/);
    const wealth = findPalaceByPattern(palaces, /財帛|财帛/);
    const spouse = findPalaceByPattern(palaces, /夫妻/);
    return [
      {
        num: '壹',
        role: lang === 'ja-JP' ? '命宮 · 気質と人生の主軸' : lang === 'zh-CN' ? '命宫 · 本我气质与人生主轴' : '命宮 · 本我氣質與人生主軸',
        palace: life,
      },
      {
        num: '貳',
        role: lang === 'ja-JP' ? '官禄宮 · 仕事運と社会的舞台' : lang === 'zh-CN' ? '官禄宫 · 事业轨道与成就方式' : '官祿宮 · 事業軌道與成就方式',
        palace: career,
      },
      {
        num: '參',
        role: lang === 'ja-JP' ? '財帛宮 · 財の巡りと稼ぎ方' : lang === 'zh-CN' ? '财帛宫 · 求财节奏与资源配置' : '財帛宮 · 求財節奏與資源配置',
        palace: wealth,
      },
      {
        num: '肆',
        role: lang === 'ja-JP' ? '夫妻宮 · 恋愛観と良縁の傾向' : lang === 'zh-CN' ? '夫妻宫 · 感情模式与伴侣磁场' : '夫妻宮 · 感情模式與伴侶磁場',
        palace: spouse,
      },
    ];
  }, [chart.ziwei.palaces, chart.ziwei.lifePalaceIndex, lang]);

  // Extract natal SiHua (祿權科忌) palace distribution across all 12 palaces
  const siHuaEntries = useMemo(() => {
    const found: { mutagen: string; star: string; palaceName: string; branch: string }[] = [];
    chart.ziwei.palaces.forEach((p) => {
      [...p.majorStars, ...p.minorStars].forEach((s) => {
        if (s.mutagen) {
          found.push({
            mutagen: s.mutagen,
            star: s.name,
            palaceName: p.name,
            branch: `${p.heavenlyStem}${p.earthlyBranch}`,
          });
        }
      });
    });
    const order = ['祿', '禄', '權', '权', '科', '忌'];
    return found.sort(
      (a, b) =>
        order.findIndex((k) => a.mutagen.includes(k)) -
        order.findIndex((k) => b.mutagen.includes(k))
    );
  }, [chart.ziwei.palaces]);

  if (!hasGeneratedChart) {
    return (
      <div className="space-y-8 pt-2 max-w-4xl mx-auto">
        <header className="space-y-2 border-b border-[#DFD9CE] pb-5">
          <div className="text-xs font-mono tracking-[0.18em] text-[#8C7A62]">{ui.kicker}</div>
          <h1 className="text-2xl sm:text-3xl font-serif font-semibold tracking-wide text-[#1E1D1B]">
            {ui.intakeTitle}
          </h1>
          <p className="text-xs sm:text-sm text-[#6A655D] leading-relaxed max-w-2xl">
            {ui.intakeSubtitle}
          </p>
        </header>

        <form
          onSubmit={onSubmitBirth}
          className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 sm:p-7 space-y-6 shadow-[0_12px_34px_-24px_rgba(30,29,27,0.1)]"
        >
          <BirthInputFields
            value={draft}
            onChange={onDraftChange}
            lang={lang}
            t={t}
            idPrefix="ziwei-intake"
          />

          <div className="pt-3 border-t border-[#EDE8DF] space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <button
                type="button"
                onClick={onLoadSample}
                className="text-xs text-[#7A6A55] hover:text-[#B25749] underline underline-offset-4 transition-colors text-left cursor-pointer"
              >
                {ui.sampleBtn}
              </button>

              <button
                type="submit"
                className="w-full sm:w-auto h-12 px-8 rounded-xl bg-[#1E1D1B] text-[#FCFBF8] text-sm font-medium hover:bg-[#32302C] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <span>{ui.submitBtn}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#8C847A]">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#6B8874] shrink-0" />
                <span>{ui.privacyNote}</span>
              </span>
              <button
                type="button"
                onClick={onOpenPrivacy}
                className="underline underline-offset-2 hover:text-[#1E1D1B] transition-colors cursor-pointer"
              >
                {ui.privacyLink}
              </button>
            </div>
          </div>
        </form>

        {/* Quiet Link to BaZi Page */}
        <div className="rounded-2xl bg-[#F6F3EC]/70 border border-[#E5DFD5] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <span className="text-[#5C564E]">
            {lang === 'ja-JP'
              ? '四柱推命（八字細盤・120 神煞・稀世格局ランキング）をご覧になりたい場合は八字専頁へ。'
              : lang === 'zh-CN'
                ? '想排四柱八字专业细盘、查看 120 传统神煞与稀有命格排名？'
                : '想排四柱八字專業細盤、查看 120 傳統神煞與稀有命格排名？'}
          </span>
          <button
            type="button"
            onClick={onGoBazi}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#CFC7BA] bg-[#FCFBF8] text-[#1E1D1B] hover:border-[#B25749] hover:text-[#B25749] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Compass className="w-3.5 h-3.5 text-[#B25749]" />
            <span>{ui.goBaziBtn}</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pt-1">
      {/* Standalone Ziwei Results Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#DFD9CE] pb-5">
        <div className="space-y-2">
          <button
            type="button"
            onClick={onResetToForm}
            className="inline-flex items-center gap-1.5 text-xs text-[#6A655D] hover:text-[#B25749] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{ui.backForm}</span>
          </button>
          <h1 className="text-2xl sm:text-3xl font-serif font-semibold tracking-wide text-[#1E1D1B]">
            {ui.resultTitle}
          </h1>
          <p className="text-xs sm:text-sm text-[#6A655D]">{ui.resultSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center justify-between md:justify-end gap-2.5">
          <div className="text-xs text-[#6A655D] font-mono tabular-nums">
            {chart.input.name || '命主'} · {chart.ziwei.fiveElementsClass} · {chart.trueSolar.cityLabel}
          </div>

          <button
            type="button"
            onClick={onGoBazi}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#CFC7BA] bg-[#FCFBF8] text-[#1E1D1B] text-xs font-medium hover:border-[#B25749] hover:text-[#B25749] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Compass className="w-3.5 h-3.5 text-[#B25749]" />
            <span>{ui.switchBazi}</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenBooking('master_report')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#B25749] text-[#FCFBF8] text-xs font-medium hover:bg-[#9B483B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <CalendarCheck2 className="w-3.5 h-3.5" />
            <span>{ui.bookingBtn}</span>
          </button>

          <button
            type="button"
            onClick={() => setEditDrawerOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1E1D1B] text-[#FCFBF8] text-xs font-medium hover:bg-[#32302C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{editDrawerOpen ? t.form.collapseToggle : t.form.editToggle}</span>
            {editDrawerOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Collapsible Re-Calculate Birth Drawer */}
      {editDrawerOpen && (
        <form
          onSubmit={(e) => {
            onSubmitBirth(e);
            setEditDrawerOpen(false);
          }}
          className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 sm:p-6 space-y-5"
        >
          <BirthInputFields
            value={draft}
            onChange={onDraftChange}
            lang={lang}
            t={t}
            idPrefix="ziwei-edit"
          />
          <div className="flex justify-end pt-1">
            <button
              type="submit"
              className="w-full sm:w-auto px-7 py-2.5 rounded-lg bg-[#1E1D1B] text-[#FCFBF8] text-sm font-medium hover:bg-[#32302C] transition-colors cursor-pointer"
            >
              {ui.submitBtn}
            </button>
          </div>
        </form>
      )}

      {/* Primary Interactive 4x4 Ziwei Twelve-Palace Chart */}
      <ZiweiGridSection chart={chart} t={t} lang={lang} />

      {/* Dedicated Ziwei Core Four Palaces & Natal SiHua Digest */}
      <section className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-[#EDE8DF] pb-4">
          <div className="space-y-1">
            <div className="text-[11px] font-medium tracking-[0.14em] text-[#B25749]">
              {ui.fourPalacesKicker}
            </div>
            <h2 className="text-lg sm:text-xl font-serif font-semibold text-[#1E1D1B]">
              {ui.fourPalacesTitle}
            </h2>
            <p className="text-xs text-[#6A655D] leading-relaxed">{ui.fourPalacesSub}</p>
          </div>

          <div className="text-[11px] font-mono tabular-nums text-[#7C756A] whitespace-nowrap">
            {t.ziwei.soulMaster} {chart.ziwei.soul} · {t.ziwei.bodyMaster} {chart.ziwei.body}
          </div>
        </div>

        {/* Natal SiHua Strip */}
        {siHuaEntries.length > 0 && (
          <div className="rounded-xl bg-[#F6F3EC]/75 border border-[#E6DFD3] px-4 py-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
            <span className="font-serif font-semibold text-[#1E1D1B]">{ui.sihuaLabel}</span>
            {siHuaEntries.map((item, idx) => {
              const color =
                item.mutagen.includes('祿') || item.mutagen.includes('禄')
                  ? 'text-[#2E7D5B]'
                  : item.mutagen.includes('權') || item.mutagen.includes('权')
                    ? 'text-[#9E6A32]'
                    : item.mutagen.includes('科')
                      ? 'text-[#2A6496]'
                      : 'text-[#B25749]';
              return (
                <span key={`${item.star}-${idx}`} className="inline-flex items-center gap-1.5">
                  <span className={`font-serif font-semibold ${color}`}>
                    化{item.mutagen}
                  </span>
                  <span className="text-[#1E1D1B] font-medium">{item.star}</span>
                  <span className="text-[#8C847A] font-mono text-[11px]">
                    ({item.palaceName} · {item.branch})
                  </span>
                </span>
              );
            })}
          </div>
        )}

        {/* 4 Core Palaces Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {coreFourPalaces.map((item) => {
            const p = item.palace;
            const starsText = formatStarsLine(p, t.ziwei.emptyPalace);
            const auxText =
              p && (p.minorStars.length > 0 || p.keyAdjStars.length > 0)
                ? [
                    ...p.minorStars.map((s) => `${s.name}${s.mutagen ? `·化${s.mutagen}` : ''}`),
                    ...p.keyAdjStars.slice(0, 4),
                  ].join(' · ')
                : '—';

            return (
              <article
                key={item.num}
                className="rounded-xl bg-[#F7F4ED]/65 border border-[#E8E2D7] p-4 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-serif text-sm font-semibold text-[#B25749]">
                      {item.num}
                    </span>
                    <span className="w-3 h-px bg-[#CFC7BA]" aria-hidden="true" />
                    <h3 className="text-xs sm:text-sm font-serif font-semibold text-[#1E1D1B]">
                      {item.role}
                    </h3>
                  </div>
                  {p && (
                    <span className="text-[11px] font-mono tabular-nums text-[#8C7A62]">
                      {p.heavenlyStem}
                      {p.earthlyBranch}
                      {p.isBodyPalace ? ` · ${t.ziwei.bodyPalace}` : ''}
                    </span>
                  )}
                </div>

                <div className="text-xs font-medium text-[#1E1D1B] leading-relaxed">
                  {starsText}
                </div>

                <div className="text-[11px] text-[#6A655D] leading-relaxed">
                  <span className="text-[#8C7A62] mr-1.5">{ui.auxLabel}：</span>
                  <span>{auxText}</span>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Calm Cross-Link Card to BaZi Page & Compatibility */}
      <div className="rounded-2xl bg-[#FCFBF8] border border-[#DFD9CE] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="font-serif text-base font-semibold text-[#1E1D1B]">{ui.crossTitle}</div>
          <div className="text-xs text-[#6A655D] leading-relaxed">{ui.crossSub}</div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onGoBazi}
            className="h-10 px-5 rounded-xl bg-[#1E1D1B] text-[#FCFBF8] text-xs font-medium hover:bg-[#32302C] transition-colors whitespace-nowrap cursor-pointer"
          >
            {ui.goBaziBtn}
          </button>
          <button
            type="button"
            onClick={onGoCompat}
            className="h-10 px-5 rounded-xl border border-[#CFC7BA] bg-[#FCFBF8] text-[#1E1D1B] text-xs font-medium hover:bg-[#F6F3EC] transition-colors whitespace-nowrap cursor-pointer"
          >
            {ui.goCompatBtn}
          </button>
        </div>
      </div>
    </div>
  );
}
