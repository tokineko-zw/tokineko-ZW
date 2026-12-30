import { placeLabel } from '../lib/locations';
import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CalendarCheck2,
  ChevronDown,
  ChevronUp,
  Compass,
  HeartHandshake,
  ShieldCheck,
} from 'lucide-react';
import type { BirthInput, FullChartResult, ZiweiPalaceData } from '../lib/astroEngine';
import type { Lang, UIStrings } from '../lib/i18n';
import { SynthesisReadingCard } from './SynthesisReadingCard';
import type { BookingServiceType } from '../lib/cmsTypes';
import { lookupZiweiTerm, type ZiweiTermExplanation } from '../lib/ziweiGlossary';
import { needsBirthReview } from '../lib/astroEngine';
import { BirthInputFields, BirthReviewNote, UnknownTimeNote, RememberBirth } from './BirthInputForm';
import { mutagenColor, ZiweiGridSection, ZiweiTermModal } from './ZiweiGridSection';

interface ZiweiPageViewProps {
  memberId?: string;
  isSampleChart?: boolean;
  onLogin?: () => void;
  chart: FullChartResult | null;
  draft: BirthInput;
  onDraftChange: (next: BirthInput) => void;
  hasGeneratedChart: boolean;
  onSubmitBirth: (e: React.FormEvent) => void;
  onResetToForm: () => void;
  onLoadSample: () => void;
  onGoBazi: () => void;
  onGoCompat: () => void;
  onOpenBooking: (serviceType?: BookingServiceType) => void;
  onOpenCompatInvite?: () => void;
  onOpenPrivacy: () => void;
  lang: Lang;
  t: UIStrings;
}

function findPalaceByPattern(palaces: ZiweiPalaceData[], pattern: RegExp): ZiweiPalaceData | undefined {
  return palaces.find((p) => pattern.test(p.name));
}

export function ZiweiPageView({
  memberId, isSampleChart, onLogin,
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
  onOpenCompatInvite,
  onOpenPrivacy,
  lang,
  t,
}: ZiweiPageViewProps) {
  const [editDrawerOpen, setEditDrawerOpen] = useState(false);
  const [activeTerm, setActiveTerm] = useState<ZiweiTermExplanation | null>(null);

  const openTerm = (rawTerm: string, contextNote?: string) => {
    setActiveTerm(lookupZiweiTerm(rawTerm, lang, contextNote));
  };

  const ui =
    lang === 'ja-JP'
      ? {
          kicker: 'ZIWEI DOU SHU · 紫微斗数専頁',
          intakeTitle: '紫微斗数・十二宮命盤',
          intakeSubtitle:
            '真太陽時で補正した出生時刻に基づき、十二宮方盤・三方四正・四化飛星（禄・権・科・忌）と本命／大限／流年の三層を静かに展開します。',
          submitBtn: '紫微十二宮を展開する',
          sampleBtn: 'サンプル紫微命盤を見る →',
          privacyNote: 'ブラウザで計算し、ログイン中は履歴を7日間保存します · 伝統文化参考',
          privacyLink: 'プライバシー・免責',
          backForm: '生年月日を再入力する',
          resultTitle: '紫微斗数・十二宮命盤',
          resultSubtitle: '任意の宮位で三方四正を連動表示し、星曜・四化・宮名をクリックすると典拠と詳解が開きます',
          bookingBtn: '命盤付き個別予約',
          switchBazi: '同じ生辰で八字四柱を見る',
          fourPalacesKicker: '核心四宮 · 星曜速覧',
          fourPalacesTitle: '命宮・官禄・財帛・夫妻の四要宮まとめ',
          fourPalacesSub:
            '紫微斗数では「命宮・官禄・財帛」の三方四正で一生の骨格と仕事・財の流れを観て、「夫妻宮」で感情とパートナー縁を読み解きます。星名をクリックして典拠を確認できます。',
          auxLabel: '輔星・吉煞',
          sihuaLabel: '生年四化飛星',
          crossTitle: '同じ生辰の「八字四柱・120 神煞」も併せて確認しませんか？',
          crossSub: 'すでに生年月日が同期されているため、再入力なしで八字細盤・大運流年・稀世格局をそのまま閲覧できます。',
          goBaziBtn: '八字四柱細盤へ切替',
          goCompatBtn: '二人合盤へ',
          originLabel: '来因宮',
        }
      : lang === 'zh-CN'
        ? {
            kicker: 'ZIWEI DOU SHU · 紫微斗数专页',
            intakeTitle: '静心起紫微十二宫命盘',
            intakeSubtitle:
              '依真太阳时精准定盘，呈现传统四乘四十二宫方盘、三方四正交互飞线、生年四化（禄权科忌）以及本命 / 大限 / 流年三层切换。',
            submitBtn: '展开紫微十二宫命盘',
            sampleBtn: '先看示例紫微命盘 →',
            privacyNote: '浏览器内计算，登录后保留 7 天记录 · 仅供参考与自我探索',
            privacyLink: '隐私与理性声明',
            backForm: '重新输入生辰',
            resultTitle: '紫微斗数 · 十二宫互动命盘',
            resultSubtitle: '点击宫位联动高亮三方四正，点击任意星曜、四化或宫名即可查看古籍出处与白话详解',
            bookingBtn: '带盘预约详批',
            switchBazi: '切换查看八字四柱',
            fourPalacesKicker: '核心四宫 · 星曜速览',
            fourPalacesTitle: '命宫 · 官禄 · 财帛 · 夫妻四要宫提要',
            fourPalacesSub:
              '紫微看盘先立「命、财、官」三方四正定一生主轴，再参「夫妻宫」观亲密关系与情绪共振。点击下方任意星曜或四化均可弹出典籍释义。',
            auxLabel: '同宫辅星',
            sihuaLabel: '生年四化落宫',
            crossTitle: '想同步查看同组生辰的「八字四柱与 120 神煞」？',
            crossSub: '系统已为您自动同步当前生辰，无需重复填写即可直达八字专业细盘、流年大运与稀有命格评估。',
            goBaziBtn: '前往八字排盘专页',
            goCompatBtn: '去测双人合盘',
            originLabel: '来因宫',
          }
        : {
            kicker: 'ZIWEI DOU SHU · 紫微斗數專頁',
            intakeTitle: '靜心起紫微十二宮命盤',
            intakeSubtitle:
              '依真太陽時精準定盤，呈現傳統四乘四十二宮方盤、三方四正互動飛線、生年四化（祿權科忌）以及本命／大限／流年三層切換。',
            submitBtn: '展開紫微十二宮命盤',
            sampleBtn: '先看範例紫微命盤 →',
            privacyNote: '瀏覽器內計算，登入後保留 7 天紀錄 · 僅供傳統文化參考',
            privacyLink: '隱私與理性聲明',
            backForm: '重新輸入生辰',
            resultTitle: '紫微斗數 · 十二宮互動命盤',
            resultSubtitle: '點擊宮位連動高亮三方四正，點擊任意星曜、四化或宮名即可查看古籍出處與白話詳解',
            bookingBtn: '帶盤預約詳批',
            switchBazi: '切換查看八字四柱',
            fourPalacesKicker: '核心四宮 · 星曜速覽',
            fourPalacesTitle: '命宮 · 官祿 · 財帛 · 夫妻四要宮提要',
            fourPalacesSub:
              '紫微看盤先立「命、財、官」三方四正定一生主軸，再參「夫妻宮」觀親密關係與情緒共振。點擊下方任意星曜或四化均可彈出典籍釋義。',
            auxLabel: '同宮輔星',
            sihuaLabel: '生年四化落宮',
            crossTitle: '想同步查看同組生辰的「八字四柱與 120 神煞」？',
            crossSub: '系統已為您自動同步當前生辰，無需重複填寫即可直達八字專業細盤、流年大運與稀有命格評估。',
            goBaziBtn: '前往八字排盤專頁',
            goCompatBtn: '去測雙人合盤',
            originLabel: '來因宮',
          };

  const coreFourPalaces = useMemo(() => {
    if (!chart) return [];
    const palaces = chart.ziwei.palaces;
    const life = palaces[chart.ziwei.lifePalaceIndex] || findPalaceByPattern(palaces, /命宮|命宫/);
    const career = findPalaceByPattern(palaces, /官祿|官禄|事業|事业/);
    const wealth = findPalaceByPattern(palaces, /財帛|财帛/);
    const spouse = findPalaceByPattern(palaces, /夫妻/);
    return [
      {
        num: '壹',
        termKey: '命宮',
        role: lang === 'ja-JP' ? '命宮 · 気質と人生の主軸' : lang === 'zh-CN' ? '命宫 · 本我气质与人生主轴' : '命宮 · 本我氣質與人生主軸',
        palace: life,
      },
      {
        num: '貳',
        termKey: '官祿',
        role: lang === 'ja-JP' ? '官禄宮 · 仕事運と社会的舞台' : lang === 'zh-CN' ? '官禄宫 · 事业轨道与成就方式' : '官祿宮 · 事業軌道與成就方式',
        palace: career,
      },
      {
        num: '參',
        termKey: '財帛',
        role: lang === 'ja-JP' ? '財帛宮 · 財の巡りと稼ぎ方' : lang === 'zh-CN' ? '财帛宫 · 求财节奏与资源配置' : '財帛宮 · 求財節奏與資源配置',
        palace: wealth,
      },
      {
        num: '肆',
        termKey: '夫妻',
        role: lang === 'ja-JP' ? '夫妻宮 · 恋愛観と良縁の傾向' : lang === 'zh-CN' ? '夫妻宫 · 感情模式与伴侣磁场' : '夫妻宮 · 感情模式與伴侶磁場',
        palace: spouse,
      },
    ];
  }, [chart, lang]);

  // Extract natal SiHua (祿權科忌) palace distribution across all 12 palaces
  const siHuaEntries = useMemo(() => {
    const found: { mutagen: string; star: string; palaceName: string; branch: string }[] = [];
    chart?.ziwei.palaces.forEach((p) => {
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
  }, [chart]);

  if (!chart || !hasGeneratedChart || chart.input.unknownTime || needsBirthReview(chart)) {
    return (
      <div className="space-y-8 pt-2 max-w-4xl mx-auto">
        <header className="space-y-2 border-b border-[#A78BFA]/22 pb-5">
          <div className="text-xs font-mono tracking-[0.18em] text-[#F5C96B] font-semibold">{ui.kicker}</div>
          <h1 className="text-2xl sm:text-3xl font-serif font-semibold tracking-wide text-[#FAF7F2]">
            {ui.intakeTitle}
          </h1>
          <p className="text-xs sm:text-sm text-[#DDD4F6] leading-relaxed max-w-2xl">
            {ui.intakeSubtitle}
          </p>
        </header>

        {chart && hasGeneratedChart && (needsBirthReview(chart) ? <BirthReviewNote lang={lang} /> : <UnknownTimeNote lang={lang} />)}
        <form
          onSubmit={onSubmitBirth}
          className="jade-scroll-card rounded-2xl p-5 sm:p-7 space-y-6"
        >
          <BirthInputFields
            value={draft}
            onChange={onDraftChange}
            lang={lang}
            t={t}
            idPrefix="ziwei-intake"
          />
          <RememberBirth lang={lang} />

          <div className="pt-4 border-t border-[#E3D8C2] space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <button
                type="button"
                onClick={onLoadSample}
                className="text-xs font-medium text-[#3B1973] hover:text-[#D9483B] underline decoration-[#D9B468] underline-offset-4 transition-colors text-left cursor-pointer"
              >
                {ui.sampleBtn}
              </button>

              <button
                type="submit"
                className="btn-imperial-gold w-full sm:w-auto h-12 px-8 rounded-xl text-sm active:scale-[0.99] transition-all inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <span>{draft.unknownTime ? (lang === 'ja-JP' ? '三柱を見る' : lang === 'zh-TW' ? '查看八字三柱' : '查看八字三柱') : ui.submitBtn}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#635682]">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#2D7A58] shrink-0" />
                <span>{ui.privacyNote}</span>
              </span>
              <button
                type="button"
                onClick={onOpenPrivacy}
                className="underline underline-offset-2 text-[#3B1973] hover:text-[#D9483B] transition-colors cursor-pointer"
              >
                {ui.privacyLink}
              </button>
            </div>
          </div>
        </form>

        {/* Quiet Link to BaZi Page */}
        <div className="velvet-card rounded-2xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <span className="text-[#DDD4F6]">
            {lang === 'ja-JP'
              ? '四柱推命（八字細盤・120 神煞・稀世格局ランキング）をご覧になりたい場合は八字専頁へ。'
              : lang === 'zh-CN'
                ? '想排四柱八字专业细盘、查看 120 传统神煞与稀有命格排名？'
                : '想排四柱八字專業細盤、查看 120 傳統神煞與稀有命格排名？'}
          </span>
          <button
            type="button"
            onClick={onGoBazi}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#A78BFA]/38 bg-[#24114E]/75 text-[#FAF7F2] hover:bg-[#3B1973] hover:border-[#E5C17B]/55 font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Compass className="w-3.5 h-3.5 text-[#F5C96B]" />
            <span>{ui.goBaziBtn}</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pt-1">
      {/* Standalone Ziwei Results Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#A78BFA]/22 pb-5">
        <div className="space-y-2">
          <button
            type="button"
            onClick={onResetToForm}
            className="inline-flex items-center gap-1.5 text-xs text-[#DDD4F6] hover:text-[#F5C96B] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{ui.backForm}</span>
          </button>
          <h1 className="text-2xl sm:text-3xl font-serif font-semibold tracking-wide text-[#FAF7F2]">
            {ui.resultTitle}
          </h1>
          <p className="text-xs sm:text-sm text-[#CFC5EC]">{ui.resultSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center justify-between md:justify-end gap-2.5">
          <div className="text-xs text-[#B8ACD8] font-mono tabular-nums">
            {chart.input.name || '命主'} ·{' '}
            <button
              type="button"
              onClick={() => openTerm(chart.ziwei.fiveElementsClass)}
              className="text-[#F5C96B] font-semibold hover:text-[#F9D685] underline decoration-dotted underline-offset-2 cursor-pointer"
            >
              {chart.ziwei.fiveElementsClass}
            </button>{' '}
            · {placeLabel(chart.trueSolar.cityLabel, lang)}
          </div>

          <button
            type="button"
            onClick={onGoBazi}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#A78BFA]/35 bg-[#1D0E3D]/70 text-[#FAF7F2] text-xs font-medium hover:border-[#E5C17B]/60 hover:bg-[#2B165C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Compass className="w-3.5 h-3.5 text-[#F5C96B]" />
            <span>{ui.switchBazi}</span>
          </button>

          {onOpenCompatInvite && (
            <button
              type="button"
              onClick={onOpenCompatInvite}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#A78BFA]/35 bg-[#1D0E3D]/70 text-[#FAF7F2] text-xs font-medium hover:border-[#E5C17B]/60 hover:bg-[#2B165C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <HeartHandshake className="w-3.5 h-3.5 text-[#F5C96B]" />
              <span>
                {lang === 'ja-JP' ? '友だちと相性合盤' : lang === 'zh-TW' ? '邀好友合盤' : '邀好友合盘'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onOpenBooking('master_report')}
            className="btn-imperial-gold inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <CalendarCheck2 className="w-3.5 h-3.5" />
            <span>{ui.bookingBtn}</span>
          </button>

          <button
            type="button"
            onClick={() => setEditDrawerOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#3B1973] border border-[#E5C17B]/45 text-[#FAF7F2] text-xs font-medium hover:bg-[#4B2391] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
          className="jade-scroll-card rounded-2xl p-5 sm:p-6 space-y-5"
        >
          <BirthInputFields
            value={draft}
            onChange={onDraftChange}
            lang={lang}
            t={t}
            idPrefix="ziwei-edit"
          />
          <RememberBirth lang={lang} />
          <div className="flex justify-end pt-1">
            <button
              type="submit"
              className="btn-imperial-gold w-full sm:w-auto px-7 py-2.5 rounded-xl text-sm transition-all cursor-pointer"
            >
              {ui.submitBtn}
            </button>
          </div>
        </form>
      )}

      {/* Primary Interactive 4x4 Ziwei Twelve-Palace Chart */}
      <ZiweiGridSection key={JSON.stringify(chart.input)} chart={chart} t={t} lang={lang} onInspectTerm={setActiveTerm} />
      <SynthesisReadingCard memberId={memberId} isSample={isSampleChart} onLogin={onLogin} chart={chart} lang={lang} />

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

          <div className="text-[11px] font-mono tabular-nums text-[#7C756A] whitespace-nowrap flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => openTerm('命主', lang === 'ja-JP' ? `本盤の命主星：${chart.ziwei.soul}` : `本盤命主星：${chart.ziwei.soul}`)}
              className="hover:text-[#B25749] cursor-pointer"
            >
              {t.ziwei.soulMaster}
            </button>
            <button
              type="button"
              onClick={() => openTerm(chart.ziwei.soul, lang === 'ja-JP' ? '本盤の命主星' : '本盤命主星')}
              className="text-[#1E1D1B] font-medium hover:text-[#B25749] underline decoration-dotted underline-offset-2 cursor-pointer"
            >
              {chart.ziwei.soul}
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => openTerm('身主', lang === 'ja-JP' ? `本盤の身主星：${chart.ziwei.body}` : `本盤身主星：${chart.ziwei.body}`)}
              className="hover:text-[#B25749] cursor-pointer"
            >
              {t.ziwei.bodyMaster}
            </button>
            <button
              type="button"
              onClick={() => openTerm(chart.ziwei.body, lang === 'ja-JP' ? '本盤の身主星' : '本盤身主星')}
              className="text-[#1E1D1B] font-medium hover:text-[#B25749] underline decoration-dotted underline-offset-2 cursor-pointer"
            >
              {chart.ziwei.body}
            </button>
          </div>
        </div>

        {/* Interactive Natal SiHua Strip */}
        {siHuaEntries.length > 0 && (
          <div className="rounded-xl bg-[#F6F3EC]/75 border border-[#E6DFD3] px-4 py-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
            <span className="font-serif font-semibold text-[#1E1D1B]">{ui.sihuaLabel}</span>
            {siHuaEntries.map((item, idx) => {
              const color =
                item.mutagen.includes('祿') || item.mutagen.includes('禄')
                  ? 'text-[#2E7D5B]'
                  : item.mutagen.includes('權') || item.mutagen.includes('权') || item.mutagen.includes('権')
                    ? 'text-[#9E6A32]'
                    : item.mutagen.includes('科')
                      ? 'text-[#2A6496]'
                      : 'text-[#B25749]';
              return (
                <span key={`${item.star}-${idx}`} className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      openTerm(
                        `化${item.mutagen}`,
                        lang === 'ja-JP'
                          ? `生年 ${item.star}化${item.mutagen} · ${item.palaceName}（${item.branch}）`
                          : `生年${item.star}化${item.mutagen} · 落${item.palaceName}（${item.branch}）`
                      )
                    }
                    className={`font-serif font-semibold hover:underline decoration-dotted underline-offset-2 cursor-pointer ${color}`}
                  >
                    化{item.mutagen}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      openTerm(
                        item.star,
                        lang === 'ja-JP'
                          ? `生年 化${item.mutagen} · ${item.palaceName}（${item.branch}）`
                          : `生年化${item.mutagen} · 落${item.palaceName}（${item.branch}）`
                      )
                    }
                    className="text-[#1E1D1B] font-medium hover:text-[#B25749] underline decoration-dotted underline-offset-2 cursor-pointer"
                  >
                    {item.star}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      openTerm(
                        item.palaceName,
                        lang === 'ja-JP'
                          ? `${item.palaceName}（${item.branch}） · ${item.star}化${item.mutagen}`
                          : `${item.palaceName}（${item.branch}）見${item.star}化${item.mutagen}`
                      )
                    }
                    className="text-[#8C847A] hover:text-[#B25749] font-mono text-[11px] cursor-pointer"
                  >
                    ({item.palaceName} · {item.branch})
                  </button>
                </span>
              );
            })}
          </div>
        )}

        {/* 4 Core Palaces Grid (Every Star & Palace Clickable) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {coreFourPalaces.map((item) => {
            const p = item.palace;
            const oppPalace = p ? chart.ziwei.palaces[(p.index + 6) % 12] : undefined;
            const auxStars = p
              ? [
                  ...p.minorStars.map((s) => ({
                    name: s.name,
                    mutagen: s.mutagen,
                  })),
                  ...p.keyAdjStars.slice(0, 5).map((name) => ({ name, mutagen: undefined })),
                ]
              : [];

            return (
              <article
                key={item.num}
                className="rounded-xl bg-[#F7F4ED]/65 border border-[#E8E2D7] p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-serif text-sm font-semibold text-[#B25749]">
                      {item.num}
                    </span>
                    <span className="w-3 h-px bg-[#CFC7BA] shrink-0" aria-hidden="true" />
                    <button
                      type="button"
                      onClick={() =>
                        openTerm(
                          item.termKey,
                          p ? `${p.name}（${p.heavenlyStem}${p.earthlyBranch}）` : undefined
                        )
                      }
                      className="text-xs sm:text-sm font-serif font-semibold text-[#1E1D1B] hover:text-[#B25749] underline decoration-dotted underline-offset-4 truncate cursor-pointer text-left"
                    >
                      {item.role}
                    </button>
                  </div>
                  {p && (
                    <div className="flex items-center gap-1.5 text-[11px] font-mono tabular-nums text-[#8C7A62] shrink-0">
                      <span>
                        {p.heavenlyStem}
                        {p.earthlyBranch}
                      </span>
                      {p.isBodyPalace && (
                        <button
                          type="button"
                          onClick={() => openTerm('身宮', lang === 'ja-JP' ? `本盤の身宮は${p.name}` : `本盤身宮落於${p.name}`)}
                          className="text-[#B25749] hover:underline cursor-pointer"
                        >
                          · {t.ziwei.bodyPalace}
                        </button>
                      )}
                      {p.isOriginalPalace && (
                        <button
                          type="button"
                          onClick={() => openTerm('來因宮', lang === 'ja-JP' ? `本盤の生年来因宮は${p.name}` : `本盤生年來因宮落於${p.name}`)}
                          className="text-[#7A6244] hover:underline cursor-pointer"
                        >
                          · {ui.originLabel}
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Clickable Major Stars */}
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  {p && p.majorStars.length > 0 ? (
                    p.majorStars.map((s, si) => (
                      <span
                        key={si}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#FCFBF8] border border-[#DFD9CE]"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            openTerm(
                              s.name,
                              [
                                `${p.name}（${p.heavenlyStem}${p.earthlyBranch}）`,
                                s.brightness || '',
                                s.mutagen ? `化${s.mutagen}` : '',
                              ]
                                .filter(Boolean)
                                .join(' · ')
                            )
                          }
                          className="font-serif font-semibold text-[#1E1D1B] hover:text-[#B25749] cursor-pointer"
                        >
                          {s.name}
                        </button>
                        {s.brightness && (
                          <button
                            type="button"
                            onClick={() =>
                              openTerm(
                                s.brightness!,
                                lang === 'ja-JP'
                                  ? `${s.name}（${p.name}） · 輝度「${s.brightness}」`
                                  : `${s.name}落${p.name} · ${s.brightness}`
                              )
                            }
                            className="text-[10px] text-[#8C847A] hover:text-[#B25749] cursor-pointer"
                          >
                            ({s.brightness})
                          </button>
                        )}
                        {s.mutagen && (
                          <button
                            type="button"
                            onClick={() =>
                              openTerm(
                                `化${s.mutagen}`,
                                lang === 'ja-JP'
                                  ? `${s.name}化${s.mutagen} · ${p.name}`
                                  : `${s.name}化${s.mutagen} · 落${p.name}`
                              )
                            }
                            className={`text-[10px] px-1 rounded-[3px] leading-tight cursor-pointer ${mutagenColor(s.mutagen)}`}
                          >
                            化{s.mutagen}
                          </button>
                        )}
                      </span>
                    ))
                  ) : (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          openTerm(
                            '空宮借星',
                            p && oppPalace
                              ? lang === 'ja-JP'
                                ? `${p.name}は対宮の${oppPalace.name}の主星を借星`
                                : `${p.name}借對宮${oppPalace.name}主星`
                              : undefined
                          )
                        }
                        className="px-2 py-0.5 rounded-md bg-[#FCFBF8] border border-dashed border-[#CFC7BA] text-[#7A6A55] hover:border-[#B25749] hover:text-[#B25749] cursor-pointer"
                      >
                        {t.ziwei.emptyPalace}
                      </button>
                      {oppPalace?.majorStars.map((s, si) => (
                        <button
                          key={si}
                          type="button"
                          onClick={() =>
                            openTerm(
                              s.name,
                              lang === 'ja-JP'
                                ? `対宮の${oppPalace.name}より${p?.name || ''}へ借星合参`
                                : `對宮${oppPalace.name}借入${p?.name || ''}合參`
                            )
                          }
                          className="px-2 py-0.5 rounded-md bg-[#FCFBF8]/70 border border-[#E5DFD5] text-[#5C564E] hover:text-[#B25749] cursor-pointer"
                        >
                          {s.name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Clickable Aux & Adj Stars */}
                <div className="text-[11px] text-[#6A655D] leading-relaxed flex flex-wrap items-center gap-1.5">
                  <span className="text-[#8C7A62]">{ui.auxLabel}：</span>
                  {auxStars.length > 0 ? (
                    auxStars.map((s, ai) => (
                      <button
                        key={`${s.name}-${ai}`}
                        type="button"
                        onClick={() =>
                          openTerm(
                            s.name,
                            `${p?.name || ''}${s.mutagen ? ` · 化${s.mutagen}` : ''}`
                          )
                        }
                        className="text-[#4A463F] hover:text-[#B25749] underline decoration-dotted underline-offset-2 cursor-pointer"
                      >
                        {s.name}
                        {s.mutagen ? `·化${s.mutagen}` : ''}
                      </button>
                    ))
                  ) : (
                    <span>—</span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Calm Cross-Link Card to BaZi Page & Compatibility */}
      <div className="velvet-card rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="font-serif text-base font-semibold text-[#FAF7F2]">{ui.crossTitle}</div>
          <div className="text-xs text-[#CFC5EC] leading-relaxed">{ui.crossSub}</div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onGoBazi}
            className="btn-imperial-gold h-10 px-5 rounded-xl text-xs transition-all whitespace-nowrap cursor-pointer"
          >
            {ui.goBaziBtn}
          </button>
          <button
            type="button"
            onClick={onGoCompat}
            className="h-10 px-5 rounded-xl border border-[#A78BFA]/38 bg-[#24114E]/75 text-[#FAF7F2] text-xs font-medium hover:bg-[#3B1973] hover:border-[#E5C17B]/55 transition-colors whitespace-nowrap cursor-pointer"
          >
            {ui.goCompatBtn}
          </button>
        </div>
      </div>

      {/* Shared Song-Aesthetic Classical Citation Modal */}
      <ZiweiTermModal
        term={activeTerm}
        lang={lang}
        onClose={() => setActiveTerm(null)}
      />
    </div>
  );
}
