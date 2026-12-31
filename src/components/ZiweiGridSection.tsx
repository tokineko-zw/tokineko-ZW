import { palaceFocus, sameTopicIndex } from '../lib/ziweiFocus';
import { natalPairDetails } from '../lib/chartReadings';
import React, { useEffect, useState } from 'react';
import { BookOpen, Sparkles, X } from 'lucide-react';
import type { FullChartResult, ZiweiPalaceData, ZiweiStar } from '../lib/astroEngine';
import type { Lang, UIStrings } from '../lib/i18n';
import { lookupZiweiTerm, type ZiweiTermExplanation } from '../lib/ziweiGlossary';

// Standard Ziwei Dou Shu 4x4 grid placement by Earthly Branch
const BRANCH_GRID_POS: Record<
  string,
  { col: number; row: number; anchorX: number; anchorY: number }
> = {
  巳: { col: 1, row: 1, anchorX: 0, anchorY: 0 },
  午: { col: 2, row: 1, anchorX: 25, anchorY: 0 },
  未: { col: 3, row: 1, anchorX: 75, anchorY: 0 },
  申: { col: 4, row: 1, anchorX: 100, anchorY: 0 },
  辰: { col: 1, row: 2, anchorX: 0, anchorY: 25 },
  酉: { col: 4, row: 2, anchorX: 100, anchorY: 25 },
  卯: { col: 1, row: 3, anchorX: 0, anchorY: 75 },
  戌: { col: 4, row: 3, anchorX: 100, anchorY: 75 },
  寅: { col: 1, row: 4, anchorX: 0, anchorY: 100 },
  丑: { col: 2, row: 4, anchorX: 25, anchorY: 100 },
  子: { col: 3, row: 4, anchorX: 75, anchorY: 100 },
  亥: { col: 4, row: 4, anchorX: 100, anchorY: 100 },
};

export function mutagenColor(m?: string): string {
  if (!m) return '';
  if (m.includes('祿') || m.includes('禄')) return 'bg-[#2D7A58] text-white';
  if (m.includes('權') || m.includes('权')) return 'bg-[#B07828] text-white';
  if (m.includes('科')) return 'bg-[#2B6CB0] text-white';
  if (m.includes('忌')) return 'bg-[#D9483B] text-white';
  return 'bg-[#7C6A96] text-white';
}

function minorStarColor(star: ZiweiStar): string {
  if (star.type === 'tough') return 'text-[#D9483B] hover:text-[#B9382C]';
  if (star.type === 'soft' || star.type === 'lucun' || star.type === 'tianma') {
    return 'text-[#2D7A58] hover:text-[#1F5A40]';
  }
  return 'text-[#635682] hover:text-[#3B1973]';
}

export function ZiweiTermModal({
  term,
  lang,
  onClose,
}: {
  term: ZiweiTermExplanation | null;
  lang: Lang;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!term) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [term, onClose]);

  if (!term) return null;

  const labels =
    lang === 'ja-JP'
      ? {
          close: '閉じる',
          source: '典拠・出典',
          rule: '看盤の要訣',
        }
      : lang === 'zh-CN'
        ? {
            close: '关闭解释弹窗',
            source: '典籍出处',
            rule: '论盘要诀',
          }
        : {
            close: '關閉解釋彈窗',
            source: '典籍出處',
            rule: '論盤要訣',
          };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ziwei-term-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E1D1B]/42 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-[#FCFBF8] border border-[#DDD5C7] shadow-[0_24px_60px_-20px_rgba(30,29,27,0.35)] overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 pt-5 pb-4 border-b border-[#EDE8DF] flex items-start justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="text-[11px] font-medium tracking-[0.14em] text-[#B25749]">
              {term.category}
            </div>
            <h3
              id="ziwei-term-modal-title"
              className="text-xl sm:text-2xl font-serif font-semibold text-[#1E1D1B] leading-snug"
            >
              {term.title}
            </h3>
            {term.elementBadge && (
              <div className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-[#F4EFE6] border border-[#E6DFD3] text-[11px] text-[#6E5F4B]">
                {term.elementBadge}
              </div>
            )}
            {term.contextNote && (
              <div className="text-xs text-[#7C756A] pt-0.5 leading-relaxed">{term.contextNote}</div>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={labels.close}
            className="p-1.5 rounded-lg text-[#7C756A] hover:text-[#1E1D1B] hover:bg-[#F2ECE2] transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-5 space-y-4 max-h-[75vh] overflow-y-auto">
          <p className="text-sm leading-relaxed text-[#383530]">{term.summary}</p>

          {/* Classical Source Citation */}
          <div className="rounded-xl bg-[#F6F3EC]/90 border border-[#E6DFD3] p-4 space-y-1.5">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#8C7A62]">
              <BookOpen className="w-3.5 h-3.5 text-[#B25749] shrink-0" />
              <span>{labels.source}</span>
              <span aria-hidden="true" className="text-[#CFC7BA]">·</span>
              <span className="text-[#4A463F] font-serif">{term.classicalSource}</span>
            </div>
            {term.classicalQuote && (
              <blockquote className="text-[13px] font-serif italic text-[#3F3B35] leading-relaxed pt-0.5">
                {term.classicalQuote}
              </blockquote>
            )}
          </div>

          {/* Practical Reading Rule */}
          {term.readingRule && (
            <div className="text-xs leading-relaxed text-[#5C564E] border-t border-[#EDE8DF] pt-3">
              <span className="font-medium text-[#1E1D1B] mr-1.5">{labels.rule}：</span>
              <span>{term.readingRule}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function ZiweiGridSection({
  chart,
  t,
  lang,
  onInspectTerm,
}: {
  chart: FullChartResult;
  t: UIStrings;
  lang?: Lang;
  onInspectTerm?: (term: ZiweiTermExplanation) => void;
}) {
  const { ziwei, trueSolar, ruleMeta } = chart;
  const resolvedLang: Lang =
    lang || (t.bazi.ageUnit === '歳' ? 'ja-JP' : t.bazi.sectionTitle.includes('盘') ? 'zh-CN' : 'zh-TW');
  const [selectedIdx, setSelectedIdx] = useState<number>(ziwei.lifePalaceIndex);
  const [layer, setLayer] = useState<'natal' | 'decadal' | 'yearly'>('natal');
  const [localTerm, setLocalTerm] = useState<ZiweiTermExplanation | null>(null);

  const openTerm = (rawTerm: string, contextNote?: string) => {
    const entry = lookupZiweiTerm(rawTerm, resolvedLang, contextNote);
    if (onInspectTerm) {
      onInspectTerm(entry);
    } else {
      setLocalTerm(entry);
    }
  };

  // Ensure selectedIdx stays valid if chart recalculates
  const safeIdx = selectedIdx >= 0 && selectedIdx < ziwei.palaces.length ? selectedIdx : ziwei.lifePalaceIndex;
  const activePalace: ZiweiPalaceData = ziwei.palaces[safeIdx];
  const pair = layer === 'natal' && !chart.input.unknownTime ? natalPairDetails(activePalace, resolvedLang) : null;
  const oppIdx = (safeIdx + 6) % 12;
  const tri1Idx = (safeIdx + 4) % 12;
  const tri2Idx = (safeIdx + 8) % 12;
  const oppPalace = ziwei.palaces[oppIdx];

  const layerName = (index:number) => palaceFocus(ziwei.palaces[index],layer,resolvedLang)?.name ?? ziwei.palaces[index].name;
  const selectedName = layerName(safeIdx);
  const oppositeName = layerName(oppIdx);
  const focus = palaceFocus(activePalace, layer, resolvedLang);
  const opposite = palaceFocus(oppPalace, layer, resolvedLang);
  const labels = (tw:string, cn:string, ja:string) => resolvedLang==='ja-JP'?ja:resolvedLang==='zh-CN'?cn:tw;
  const isSanFang = (idx: number) => idx === oppIdx || idx === tri1Idx || idx === tri2Idx;

  const getAnchor = (idx: number) => {
    const branch = ziwei.palaces[idx]?.earthlyBranch;
    return BRANCH_GRID_POS[branch] || { anchorX: 50, anchorY: 50 };
  };

  const pSelf = getAnchor(safeIdx);
  const pOpp = getAnchor(oppIdx);
  const pTri1 = getAnchor(tri1Idx);
  const pTri2 = getAnchor(tri2Idx);

  const siHuaLabels =
    resolvedLang === 'ja-JP'
      ? ['禄', '権', '科', '忌']
      : resolvedLang === 'zh-CN'
        ? ['禄', '权', '科', '忌']
        : ['祿', '權', '科', '忌'];
  const activeLayerMutagens =
    layer === 'decadal'
      ? ziwei.decadalMutagens
      : layer === 'yearly'
        ? ziwei.yearlyMutagens
        : [];

  const ui =
    resolvedLang === 'ja-JP'
      ? {
          clickHint: '盤内の任意の星曜・四化・亮度・宮名・五行局・長生十二神をクリックすると、典拠と詳しい解説が開きます',
          originTag: '来因',
          originFull: '来因宮',
          bodyShort: '身',
          emptyShort: '空宮',
          borrowedPrefix: '空宮・対宮（',
          borrowedSuffix: '）より借星',
          changshengLabel: '長生十二神',
          boshiLabel: '博士十二神',
          agesLabel: '小限虚歳',
          decadalRangeLabel: '大限',
          flowStarsLabel: layer === 'decadal' ? '大限流曜' : '流年流曜',
          layerMutagenTitle: layer === 'decadal' ? `大限四化（${ziwei.decadalStemBranch}）` : `${ziwei.curYear || new Date().getFullYear()} 流年四化（${ziwei.yearlyStemBranch}）`,
          oppTag: '対宮',
          triTag: '三合',
          inspectPalaceBtn: '本宮の典籍解説を見る',
          lunarLabel: '農暦',
        }
      : resolvedLang === 'zh-CN'
        ? {
            clickHint: '点击盘中任意星曜、四化、庙旺、宫名、五行局或长生十二神，即可弹窗查看典籍出处与白话详解',
            originTag: '来因',
            originFull: '来因宫',
            bodyShort: '身',
            emptyShort: '空宫',
            borrowedPrefix: '空宫 · 借对宫（',
            borrowedSuffix: '）主星',
            changshengLabel: '长生十二神',
            boshiLabel: '博士十二神',
            agesLabel: '小限虚岁',
            decadalRangeLabel: '大限',
            flowStarsLabel: layer === 'decadal' ? '大限流曜' : '流年流曜',
            layerMutagenTitle: layer === 'decadal' ? `大限四化（${ziwei.decadalStemBranch}）` : `${ziwei.curYear || new Date().getFullYear()} 流年四化（${ziwei.yearlyStemBranch}）`,
            oppTag: '对宫',
            triTag: '三合',
            inspectPalaceBtn: '查看本宫典籍详解',
            lunarLabel: '农历',
          }
        : {
            clickHint: '點擊盤中任意星曜、四化、廟旺、宮名、五行局或長生十二神，即可彈窗查看典籍出處與白話詳解',
            originTag: '來因',
            originFull: labels('來因宮', '来因宫', '來因宮'),
            bodyShort: '身',
            emptyShort: '空宮',
            borrowedPrefix: '空宮 · 借對宮（',
            borrowedSuffix: '）主星',
            changshengLabel: '長生十二神',
            boshiLabel: '博士十二神',
            agesLabel: '小限虛歲',
            decadalRangeLabel: '大限',
            flowStarsLabel: layer === 'decadal' ? '大限流曜' : '流年流曜',
            layerMutagenTitle: layer === 'decadal' ? `大限四化（${ziwei.decadalStemBranch}）` : `${ziwei.curYear || new Date().getFullYear()} 流年四化（${ziwei.yearlyStemBranch}）`,
            oppTag: '對宮',
            triTag: '三合',
            inspectPalaceBtn: '查看本宮典籍詳解',
            lunarLabel: '農曆',
          };

  const activeAdjStars =
    activePalace.allAdjStars && activePalace.allAdjStars.length > 0
      ? activePalace.allAdjStars
      : activePalace.keyAdjStars;

  const activeFlowStars =
    layer === 'decadal'
      ? activePalace.decadalStars || []
      : layer === 'yearly'
        ? activePalace.yearlyStars || []
        : [];

  return (
    <section className="jade-scroll-card rounded-2xl p-4 sm:p-6 space-y-5 print-card">
      {/* Header + Time Layer Segmented Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E3D8C2] pb-4">
        <div className="space-y-1">
          <h2 className="text-xl font-serif font-semibold text-[#1A0F33] tracking-wide">
            {t.ziwei.sectionTitle}
          </h2>
          <p className="text-xs text-[#4A3E66]">{t.ziwei.subtitle}</p>
          {ruleMeta && (
            <div className="text-[11px] text-[#635682] flex flex-wrap items-center gap-x-2 gap-y-0.5 pt-0.5">
              <span>{ruleMeta.ziweiSchoolLabel}</span>
              <span aria-hidden="true" className="text-[#CFC2AA]">·</span>
              <span>{ruleMeta.leapMonthLabel}</span>
              <span aria-hidden="true" className="text-[#CFC2AA]">·</span>
              <span>{ruleMeta.lateZiLabel}</span>
            </div>
          )}
        </div>

        <div className="inline-flex gap-1 p-1 rounded-lg bg-[#F1ECE1] border border-[#DFD4BE] self-start sm:self-auto">
          {(['natal', 'decadal', 'yearly'] as const).map((l) => (
            <button
              key={l}
              type="button"
              aria-pressed={layer === l}
              onClick={() => {
                setSelectedIdx(sameTopicIndex(ziwei.palaces, safeIdx, layer, l, resolvedLang));
                setLayer(l);
              }}
              className={`min-h-11 px-3 py-1.5 text-xs font-semibold rounded-md transition-all whitespace-nowrap cursor-pointer ${
                layer === l
                  ? 'bg-[#3B1973] text-[#FAF7F2] shadow-2xs'
                  : 'text-[#4A3E66] hover:text-[#1A0F33] hover:bg-white/65'
              }`}
            >
              {t.ziwei.layers[l]}
            </button>
          ))}
        </div>
      </div>

      {/* Subtle Interactive Hint Bar */}
      <div className="flex items-center gap-2 text-[11px] text-[#7A6B57] bg-[#F7F4ED]/80 border border-[#EAE3D7] rounded-xl px-3.5 py-2">
        <Sparkles className="w-3.5 h-3.5 text-[#B25749] shrink-0" />
        <span>{ui.clickHint}</span>
      </div>

      {ruleMeta?.unknownTime && (
        <div className="rounded-xl bg-[#FAF4EA] border border-[#E5D4BA] px-4 py-2.5 text-xs text-[#7A542A] leading-relaxed">
          {resolvedLang === 'ja-JP'
            ? '※ 出生時刻が未定のため、下図は参考表示（正午 12:00 仮定）です。紫微斗数の十二宮と命宮主星は出生時辰で大きく変わるため、正確な鑑定は時刻確認後（反推定盤）をおすすめします。'
            : resolvedLang === 'zh-CN'
              ? '提示：当前选择了「不确定出生时辰」，下方紫微方盘暂按午时（12:00）生成作为结构示意。因紫微十二宫与主星排布高度依赖准确时辰，如需精准合参可点击页面上方「带盘预约详批」进行时辰反推定盘。'
              : '提示：目前已勾選「不確定出生時辰」，下方紫微方盤暫按午時（12:00）生成作為結構示意。因紫微十二宮與主星排布高度依賴準確時辰，如需精準合參可點擊頁面上方「帶盤預約詳批」進行時辰反推定盤。'}
        </div>
      )}

      {focus && opposite && !chart.input.unknownTime && (
        <div className="rounded-xl border border-[#D8D2E4] bg-[#F2EFF7] px-4 py-3 text-[#302841]">
          <label className="flex flex-wrap items-center justify-between gap-2 text-sm font-semibold">
            {labels('想先看哪一面？','想先看哪一面？','どのテーマを見ますか？')}
            <select className="min-h-11 max-w-full rounded-lg border border-[#BAB0CE] bg-white px-3 text-base"
              value={safeIdx} onChange={e=>setSelectedIdx(Number(e.target.value))}>
              {ziwei.palaces.map(p=>{
                const item = palaceFocus(p, layer, resolvedLang);
                return item && <option key={p.index} value={p.index}>{item.label}</option>;
              })}
            </select>
          </label>
          <div aria-live="polite" aria-atomic="true" className="mt-2 space-y-1 leading-relaxed">
            <p className="font-serif font-semibold">{t.ziwei.layers[layer]} · {focus.title}（{activePalace.earthlyBranch}）</p>
            <p className="text-sm">{activePalace.majorStars.length
              ? labels('主星','主星','主星')+' · '+activePalace.majorStars.map(s=>s.name).join('、')
              : labels('本宮無主星','本宫无主星','主星なし')}
              {'　'}{labels('對宮','对宫','対宮')} · {opposite.title} {oppPalace.majorStars.map(s=>s.name).join('、') || labels('無主星','无主星','主星なし')}</p>
            {focus.question && <p className="text-sm text-[#594C70]">{focus.question}</p>}
          </div>
        </div>
      )}

      {/* Active Layer Four-Mutagens Ribbon (when viewing Decadal or Yearly layer) */}
      {layer !== 'natal' && activeLayerMutagens.length > 0 && (
        <div className="rounded-xl bg-[#F4F0E8] border border-[#E3DBCE] px-3.5 py-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
          <span className="font-serif font-semibold text-[#1E1D1B]">{ui.layerMutagenTitle}</span>
          {activeLayerMutagens.slice(0, 4).map((starName, idx) => {
            const mChar = siHuaLabels[idx] || '';
            return (
              <span key={`${starName}-${idx}`} className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => openTerm(starName, `${ui.layerMutagenTitle} · 化${mChar}`)}
                  className="font-medium text-[#1E1D1B] hover:text-[#B25749] underline decoration-dotted underline-offset-2 cursor-pointer"
                >
                  {starName}
                </button>
                <button
                  type="button"
                  onClick={() => openTerm(`化${mChar}`, `${ui.layerMutagenTitle} · ${starName}化${mChar}`)}
                  className={`text-[11px] px-1.5 py-0.5 rounded-[3px] leading-none cursor-pointer hover:opacity-85 ${mutagenColor(mChar)}`}
                >
                  {mChar}
                </button>
              </span>
            );
          })}
        </div>
      )}

      {/* Classic 4x4 Ziwei Twelve-Palace Square Grid */}
      <div className="grid grid-cols-4 grid-rows-4 border border-[#CFC7BA] rounded-xl overflow-hidden bg-[#FCFBF8]">
        {ziwei.palaces.map((palace) => {
          const pos = BRANCH_GRID_POS[palace.earthlyBranch];
          if (!pos) return null;
          const isActive = palace.index === safeIdx;
          const isRelated = isSanFang(palace.index);
          const isCurrentLayerLife =
            (layer === 'decadal' && ziwei.decadalIndex === palace.index) ||
            (layer === 'yearly' && ziwei.yearlyIndex === palace.index);

          const layerOverlayName =
            layer === 'decadal'
              ? palace.decadalName
              : layer === 'yearly'
                ? palace.yearlyName
                : undefined;

          const cellFlowStars =
            layer === 'decadal'
              ? palace.decadalStars || []
              : layer === 'yearly'
                ? palace.yearlyStars || []
                : [];

          const palaceContext = `${palace.name}（${palace.heavenlyStem}${palace.earthlyBranch}）`;

          return (
            <div
              key={palace.index}
              role="button"
              aria-pressed={isActive}
              tabIndex={0}
              onClick={() => setSelectedIdx(palace.index)}
              onKeyDown={(e) => {
                if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault();
                  setSelectedIdx(palace.index);
                }
              }}
              style={{ gridColumn: pos.col, gridRow: pos.row }}
              className={`relative min-w-0 text-left p-1 sm:p-2.5 min-h-[116px] sm:min-h-[144px] border border-[#DFD4BE] flex flex-col justify-between transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D9483B] ${
                isActive
                  ? 'bg-[#FDF1EC] border-[#D9483B] ring-1 ring-inset ring-[#D9483B]/70 z-10'
                  : isRelated
                    ? 'bg-[#EFF5F1]'
                    : isCurrentLayerLife
                      ? 'bg-[#EEF2F7]'
                      : 'bg-[#FAF6EE] hover:bg-[#F3EDE0]'
              }`}
            >
              {/* Stars Top Section */}
              <div className="space-y-1 overflow-hidden">
                {palace.majorStars.length > 0 ? (
                  <div className="flex flex-wrap gap-x-1.5 gap-y-0.5 leading-tight">
                    {palace.majorStars.map((s, si) => (
                      <span key={si} className="inline-flex max-w-full flex-wrap items-center gap-0.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedIdx(palace.index);
                            const parts = [
                              palaceContext,
                              s.brightness ? `${s.brightness}` : '',
                              s.mutagen ? `化${s.mutagen}` : '',
                            ].filter(Boolean);
                            openTerm(s.name, parts.join(' · '));
                          }}
                          className="text-[11px] sm:text-xs font-serif font-semibold text-[#1E1D1B] hover:text-[#B25749] hover:underline decoration-dotted underline-offset-2 cursor-pointer"
                        >
                          {s.name}
                        </button>
                        {s.brightness && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedIdx(palace.index);
                              openTerm(s.brightness!, `${s.name}落${palaceContext} · ${s.brightness}`);
                            }}
                            className="text-[11px] font-sans font-normal text-[#8E867B] hover:text-[#B25749] cursor-pointer"
                          >
                            {s.brightness}
                          </button>
                        )}
                        {s.mutagen && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedIdx(palace.index);
                              openTerm(`化${s.mutagen}`, `${s.name}化${s.mutagen} · 落${palaceContext}`);
                            }}
                            className={`text-[11px] font-sans px-1 rounded-[3px] leading-tight cursor-pointer hover:opacity-85 ${mutagenColor(s.mutagen)}`}
                          >
                            {s.mutagen}
                          </button>
                        )}
                      </span>
                    ))}
                  </div>
                ) : (
                  <div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedIdx(palace.index);
                        openTerm(labels('空宮借星', '空宫借星', '空宮借星'), `${palaceContext}${labels('無主星，借對宮星曜合參', '无主星，借对宫星曜合参', 'は主星がないため、対宮の星を参照')}`);
                      }}
                      className="text-[11px] text-[#9A9389] hover:text-[#B25749] italic cursor-pointer"
                    >
                      {ui.emptyShort}
                    </button>
                  </div>
                )}

                {/* Minor Stars (Six Lucky / Six Sha / Lucun / Tianma) */}
                {palace.minorStars.length > 0 && (
                  <div className="flex flex-wrap gap-x-1 gap-y-0.5 leading-tight">
                    {palace.minorStars.slice(0, 5).map((s, si) => (
                      <span key={si} className="inline-flex max-w-full flex-wrap items-center gap-0.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedIdx(palace.index);
                            const parts = [
                              palaceContext,
                              s.brightness ? `${s.brightness}` : '',
                              s.mutagen ? `化${s.mutagen}` : '',
                            ].filter(Boolean);
                            openTerm(s.name, parts.join(' · '));
                          }}
                          className={`text-[11px] hover:underline decoration-dotted underline-offset-2 cursor-pointer ${minorStarColor(s)}`}
                        >
                          {s.name}
                        </button>
                        {s.mutagen && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedIdx(palace.index);
                              openTerm(`化${s.mutagen}`, `${s.name}化${s.mutagen} · 落${palaceContext}`);
                            }}
                            className={`text-[11px] px-0.5 rounded-[2px] leading-tight cursor-pointer ${mutagenColor(s.mutagen)}`}
                          >
                            {s.mutagen}
                          </button>
                        )}
                      </span>
                    ))}
                  </div>
                )}

                {/* Key Adjective Stars (compact on desktop) */}
                {palace.keyAdjStars.length > 0 && (
                  <div className="hidden sm:flex flex-wrap gap-x-1 gap-y-0.5 leading-tight">
                    {palace.keyAdjStars.slice(0, 3).map((starName, ai) => (
                      <button
                        key={ai}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedIdx(palace.index);
                          openTerm(starName, `${palaceContext} · ${labels('雜曜', '杂曜', '雑曜')}`);
                        }}
                        className="text-[11px] text-[#8E867B] hover:text-[#B25749] cursor-pointer"
                      >
                        {starName}
                      </button>
                    ))}
                  </div>
                )}

                {/* Flowing Decadal/Yearly Stars when in Decadal/Yearly layer */}
                {cellFlowStars.length > 0 && (
                  <div className="flex flex-wrap gap-x-1 leading-tight">
                    {cellFlowStars.slice(0, 3).map((fStar, fi) => (
                      <button
                        key={fi}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedIdx(palace.index);
                          openTerm(fStar, `${palaceContext} · ${ui.flowStarsLabel}`);
                        }}
                        className="text-[11px] font-medium text-[#4E6174] hover:text-[#B25749] cursor-pointer"
                      >
                        {fStar}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Bottom Palace Footer: Palace Name + Origin/Body + ChangSheng + Decadal Range + StemBranch */}
              <div className="pt-1.5 mt-1 border-t border-[#EDE8DF]/80 flex flex-wrap items-end justify-between gap-1">
                <div className="min-w-0">
                  <div className="flex items-center flex-wrap gap-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedIdx(palace.index);
                        openTerm(palace.name, `${palaceContext} · ${ui.decadalRangeLabel} ${palace.decadalRange}`);
                      }}
                      className={`text-[11px] sm:text-xs font-medium truncate hover:underline decoration-dotted underline-offset-2 cursor-pointer ${
                        isActive ? 'text-[#B25749]' : 'text-[#1E1D1B] hover:text-[#B25749]'
                      }`}
                    >
                      {palace.name}
                    </button>
                    {palace.isBodyPalace && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedIdx(palace.index);
                          openTerm(
                            labels('身宮', '身宫', '身宮'),
                            labels(`${palaceContext}為後天身宮`, `${palaceContext}为后天身宫`, `${palaceContext}は後天の身宮`)
                          );
                        }}
                        className="text-[11px] px-1 py-0.2 rounded-[3px] bg-[#B25749]/12 text-[#B25749] font-serif leading-tight hover:bg-[#B25749]/20 cursor-pointer"
                      >
                        {ui.bodyShort}
                      </button>
                    )}
                    {palace.isOriginalPalace && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedIdx(palace.index);
                          openTerm(
                            labels('來因宮', '来因宫', '來因宮'),
                            labels(`${palaceContext}為生年來因宮`, `${palaceContext}为生年来因宫`, `${palaceContext}は生年来因宮`)
                          );
                        }}
                        className="text-[11px] px-1 py-0.2 rounded-[3px] bg-[#8C7A62]/14 text-[#7A6244] font-serif leading-tight hover:bg-[#8C7A62]/25 cursor-pointer"
                      >
                        {ui.originTag}
                      </button>
                    )}
                  </div>

                  {layerOverlayName ? (
                    <div className="text-[11px] text-[#4E6174] font-medium truncate">
                      {layer === 'decadal' ? '限·' : '年·'}
                      {layerOverlayName}
                    </div>
                  ) : palace.changsheng12 ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedIdx(palace.index);
                        openTerm(palace.changsheng12!, `${palaceContext} · ${ui.changshengLabel}`);
                      }}
                      className="hidden sm:inline-block text-[11px] text-[#9A9389] hover:text-[#B25749] cursor-pointer"
                    >
                      {palace.changsheng12}
                    </button>
                  ) : null}
                </div>

                <div className="text-right shrink-0">
                  <div className="text-[11px] font-mono tabular-nums text-[#9A9389] leading-none">
                    {palace.decadalRange}
                  </div>
                  <div className="text-[11px] font-serif text-[#6A655D] leading-tight mt-0.5">
                    {palace.heavenlyStem}
                    {palace.earthlyBranch}
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {/* Center 2x2 Courtyard: Dynamic San Fang Si Zheng SVG + Interactive Core Chart Summary */}
        <div
          style={{ gridColumn: '2 / span 2', gridRow: '2 / span 2' }}
          className="relative border border-[#DFD4BE] bg-[#F1ECE1]/78 flex flex-col items-center justify-center p-2.5 sm:p-5 text-center overflow-hidden"
        >
          {/* SVG San Fang Si Zheng Lines */}
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full pointer-events-none"
            aria-hidden="true"
          >
            {/* Opposite line (solid vermilion) */}
            <line
              x1={pSelf.anchorX}
              y1={pSelf.anchorY}
              x2={pOpp.anchorX}
              y2={pOpp.anchorY}
              stroke="#D9483B"
              strokeWidth="0.95"
              strokeOpacity="0.58"
            />
            {/* Trine triangle lines (dashed royal purple) */}
            <line
              x1={pSelf.anchorX}
              y1={pSelf.anchorY}
              x2={pTri1.anchorX}
              y2={pTri1.anchorY}
              stroke="#3B1973"
              strokeWidth="0.75"
              strokeDasharray="2.5 2"
              strokeOpacity="0.48"
            />
            <line
              x1={pSelf.anchorX}
              y1={pSelf.anchorY}
              x2={pTri2.anchorX}
              y2={pTri2.anchorY}
              stroke="#3B1973"
              strokeWidth="0.75"
              strokeDasharray="2.5 2"
              strokeOpacity="0.48"
            />
            <line
              x1={pTri1.anchorX}
              y1={pTri1.anchorY}
              x2={pTri2.anchorX}
              y2={pTri2.anchorY}
              stroke="#2D7A58"
              strokeWidth="0.65"
              strokeDasharray="2 2"
              strokeOpacity="0.46"
            />
          </svg>

          {/* Center Editorial Plaque */}
          <div className="relative z-10 bg-[#FAF6EE]/96 border border-[#D9B468] border-t-[3px] border-t-[#3B1973] rounded-xl px-3 py-2.5 sm:px-5 sm:py-4 max-w-[94%] space-y-1.5 shadow-[0_10px_26px_-16px_rgba(26,15,51,0.22)]">
            <button
              type="button"
              onClick={() => openTerm(ziwei.fiveElementsClass, `${chart.input.name || '命主'} · ${ziwei.fiveElementsClass}`)}
              className="text-xs sm:text-sm font-serif font-semibold text-[#3B1973] hover:text-[#D9483B] underline decoration-dotted underline-offset-4 cursor-pointer"
            >
              {ziwei.fiveElementsClass}
            </button>

            <div className="text-[11px] sm:text-xs text-[#6A655D] flex flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5">
              <span>
                <button
                  type="button"
                  onClick={() =>
                    openTerm(
                      '命主',
                      labels(`本盤命主星為「${ziwei.soul}」`, `本盘命主星为「${ziwei.soul}」`, `本盤の命主星は「${ziwei.soul}」`)
                    )
                  }
                  className="hover:text-[#B25749] cursor-pointer"
                >
                  {t.ziwei.soulMaster}
                </button>{' '}
                <button
                  type="button"
                  onClick={() =>
                    openTerm(
                      ziwei.soul,
                      labels(`本盤命主星 · 依命宮地支起星`, `本盘命主星 · 依命宫地支起星`, '本盤の命主星 · 命宮の地支より起星')
                    )
                  }
                  className="font-medium text-[#1E1D1B] hover:text-[#B25749] underline decoration-dotted underline-offset-2 cursor-pointer"
                >
                  {ziwei.soul}
                </button>
              </span>
              <span aria-hidden="true" className="text-[#CFC7BA]">·</span>
              <span>
                <button
                  type="button"
                  onClick={() =>
                    openTerm(
                      '身主',
                      labels(`本盤身主星為「${ziwei.body}」`, `本盘身主星为「${ziwei.body}」`, `本盤の身主星は「${ziwei.body}」`)
                    )
                  }
                  className="hover:text-[#B25749] cursor-pointer"
                >
                  {t.ziwei.bodyMaster}
                </button>{' '}
                <button
                  type="button"
                  onClick={() =>
                    openTerm(
                      ziwei.body,
                      labels(`本盤身主星 · 依生年地支起星`, `本盘身主星 · 依生年地支起星`, '本盤の身主星 · 生年の地支より起星')
                    )
                  }
                  className="font-medium text-[#1E1D1B] hover:text-[#B25749] underline decoration-dotted underline-offset-2 cursor-pointer"
                >
                  {ziwei.body}
                </button>
              </span>
            </div>

            <div className="text-[11px] font-mono tabular-nums text-[#8E867B] hidden sm:block">
              {trueSolar.cityLabel} · {trueSolar.formatted}
            </div>
            <div className="text-[11px] text-[#8E867B] hidden sm:block truncate max-w-[230px] mx-auto">
              {ui.lunarLabel}：{chart.lunarDateText}
            </div>

            <div className="pt-0.5">
              <button
                type="button"
                onClick={() =>
                  openTerm(
                    '三方四正',
                    labels(`當前立極：${selectedName} · 對宮${oppositeName} · 三合${layerName(tri1Idx)}/${layerName(tri2Idx)}`, `当前立极：${selectedName} · 对宫${oppositeName} · 三合${layerName(tri1Idx)}/${layerName(tri2Idx)}`, `現在の基準宮：${selectedName} · 対宮 ${oppositeName} · 三合 ${layerName(tri1Idx)}/${layerName(tri2Idx)}`)
                  )
                }
                className="text-[11px] text-[#B25749] hover:text-[#8E3F33] font-medium underline decoration-dotted underline-offset-2 cursor-pointer"
              >
                {t.ziwei.sanFangHint}：{selectedName}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Selected Palace Full Interactive Inspection Panel */}
      <div className="rounded-xl bg-[#F6F3EC] border border-[#E5DFD5] p-4 sm:p-5 space-y-3.5 text-xs">
        {/* Top Row: Active Palace + San Fang Quick Jump */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#E7E0D4] pb-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                openTerm(
                  selectedName,
                  `${selectedName}（${activePalace.heavenlyStem}${activePalace.earthlyBranch}）· ${ui.decadalRangeLabel} ${activePalace.decadalRange}`
                )
              }
              className="font-serif text-base font-semibold text-[#1E1D1B] hover:text-[#B25749] underline decoration-dotted underline-offset-4 cursor-pointer"
            >
              {layer !== 'natal' && t.ziwei.layers[layer]+' · '}{selectedName}（{activePalace.heavenlyStem}
              {activePalace.earthlyBranch}）
            </button>

            {activePalace.isBodyPalace && (
              <button
                type="button"
                onClick={() =>
                  openTerm(
                    labels('身宮', '身宫', '身宮'),
                    labels(`本盤身宮落於${activePalace.name}（${activePalace.heavenlyStem}${activePalace.earthlyBranch}）`, `本盘身宫落于${activePalace.name}（${activePalace.heavenlyStem}${activePalace.earthlyBranch}）`, `本盤の身宮は${activePalace.name}（${activePalace.heavenlyStem}${activePalace.earthlyBranch}）`)
                  )
                }
                className="px-2 py-0.5 rounded-md bg-[#B25749]/12 border border-[#B25749]/30 text-[#B25749] text-[11px] font-medium hover:bg-[#B25749]/20 cursor-pointer"
              >
                {t.ziwei.bodyPalace}
              </button>
            )}

            {activePalace.isOriginalPalace && (
              <button
                type="button"
                onClick={() =>
                  openTerm(
                    labels('來因宮', '来因宫', '來因宮'),
                    labels(`本盤生年來因宮落於${activePalace.name}（${activePalace.heavenlyStem}${activePalace.earthlyBranch}）`, `本盘生年来因宫落于${activePalace.name}（${activePalace.heavenlyStem}${activePalace.earthlyBranch}）`, `本盤の生年来因宮は${activePalace.name}（${activePalace.heavenlyStem}${activePalace.earthlyBranch}）`)
                  )
                }
                className="px-2 py-0.5 rounded-md bg-[#8C7A62]/14 border border-[#8C7A62]/30 text-[#6F583D] text-[11px] font-medium hover:bg-[#8C7A62]/24 cursor-pointer"
              >
                {ui.originFull}
              </button>
            )}

            <span className="text-[11px] font-mono tabular-nums text-[#7C756A]">
              {ui.decadalRangeLabel} {activePalace.decadalRange}
            </span>

            <button
              type="button"
              onClick={() =>
                openTerm(
                  selectedName,
                  `${selectedName}（${activePalace.heavenlyStem}${activePalace.earthlyBranch}）`
                )
              }
              className="inline-flex items-center gap-1 text-[11px] text-[#8C7A62] hover:text-[#B25749] cursor-pointer"
            >
              <BookOpen className="w-3 h-3" />
              <span>{ui.inspectPalaceBtn}</span>
            </button>
          </div>

          {/* Interactive San Fang Si Zheng Quick-Jump Buttons */}
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <button
              type="button"
              onClick={() =>
                openTerm(
                  '三方四正',
                  labels(`以${selectedName}立極之三方四正`, `以${selectedName}立极之三方四正`, `${selectedName}を基準とした三方四正`)
                )
              }
              className="text-[#8C7A62] hover:text-[#B25749] cursor-pointer"
            >
              {t.ziwei.sanFangHint}：
            </button>
            {[
              { idx: oppIdx, tag: ui.oppTag },
              { idx: tri1Idx, tag: ui.triTag },
              { idx: tri2Idx, tag: ui.triTag },
            ].map(({ idx, tag }) => (
              <button
                key={idx}
                type="button"
                onClick={() => setSelectedIdx(idx)}
                className="min-h-11 px-2 py-0.5 rounded-md bg-[#FCFBF8] border border-[#DDD5C7] text-[#4A463F] hover:border-[#B25749] hover:text-[#B25749] transition-colors cursor-pointer"
              >
                <span className="text-[11px] text-[#9A9389] mr-1">{tag}</span>
                {layerName(idx)}
              </button>
            ))}
          </div>
        </div>

        {pair && (
          <div className="rounded-xl border border-[#DED9E9] bg-white/45 p-3 space-y-2 text-sm leading-relaxed">
            <strong>{pair.factors.map(f => f.name).join(' × ')}</strong>
            <p>{pair.combined}</p>
            <details key={safeIdx} className="text-xs leading-relaxed">
              <summary className="cursor-pointer py-1 font-medium">
                {resolvedLang === 'ja-JP' ? '二つの主星を個別に見る'
                  : resolvedLang === 'zh-CN' ? '分别看两颗主星的含义' : '分別看兩顆主星的含義'}
              </summary>
              {pair.factors.map(f => (
                <p key={f.name} className="mt-1"><strong>{f.name} · {f.theme}</strong>　{f.example}</p>
              ))}
            </details>
          </div>
        )}

        {/* Clickable Star Rows */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Major Stars (or Borrowed Opposite Major Stars if Empty Palace) */}
          <div className="space-y-1.5">
            <div className="text-[11px] text-[#8C7A62] font-medium">{t.ziwei.majorStars}</div>
            {activePalace.majorStars.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {activePalace.majorStars.map((s, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#FCFBF8] border border-[#DFD9CE]"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        openTerm(
                          s.name,
                          [
                            `${selectedName}（${activePalace.heavenlyStem}${activePalace.earthlyBranch}）`,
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
                            resolvedLang === 'ja-JP'
                              ? `${s.name}（${selectedName}） · 輝度「${s.brightness}」`
                              : `${s.name}落${selectedName} · ${s.brightness}`
                          )
                        }
                        className="text-[11px] text-[#8C847A] hover:text-[#B25749] cursor-pointer"
                      >
                        [{s.brightness}]
                      </button>
                    )}
                    {s.mutagen && (
                      <button
                        type="button"
                        onClick={() =>
                          openTerm(
                            `化${s.mutagen}`,
                            resolvedLang === 'ja-JP'
                              ? `${s.name}化${s.mutagen} · ${selectedName}`
                              : `${s.name}化${s.mutagen} · 落${selectedName}`
                          )
                        }
                        className={`text-[11px] px-1 rounded-[3px] leading-tight cursor-pointer ${mutagenColor(s.mutagen)}`}
                      >
                        化{s.mutagen}
                      </button>
                    )}
                  </span>
                ))}
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    openTerm(
                      labels('空宮借星', '空宫借星', '空宮借星'),
                      labels(`${selectedName}無主星，借對宮${oppositeName}主星合參`, `${selectedName}无主星，借对宫${oppositeName}主星合参`, `${selectedName}は空宮のため、対宮の${oppositeName}の主星を借りて合参`)
                    )
                  }
                  className="px-2 py-1 rounded-lg bg-[#FCFBF8] border border-dashed border-[#CFC7BA] text-[#7A6A55] hover:border-[#B25749] hover:text-[#B25749] cursor-pointer"
                >
                  {ui.borrowedPrefix}
                  {oppositeName}
                  {ui.borrowedSuffix}
                </button>
                {oppPalace.majorStars.map((s, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() =>
                      openTerm(
                        s.name,
                        labels(`對宮${oppositeName}借入${selectedName}合參`, `对宫${oppositeName}借入${selectedName}合参`, `対宮の${oppositeName}より${selectedName}へ借星合参`)
                      )
                    }
                    className="px-2 py-1 rounded-lg bg-[#FCFBF8]/70 border border-[#E5DFD5] font-serif text-[#4A463F] hover:border-[#B25749] hover:text-[#B25749] cursor-pointer"
                  >
                    {s.name}
                    {s.brightness ? `[${s.brightness}]` : ''}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Minor Stars (Six Lucky / Six Sha / Lucun / Tianma) */}
          <div className="space-y-1.5">
            <div className="text-[11px] text-[#8C7A62] font-medium">{t.ziwei.minorStars}</div>
            {activePalace.minorStars.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {activePalace.minorStars.map((s, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#FCFBF8] border border-[#E5DFD5]"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        openTerm(
                          s.name,
                          [
                            `${selectedName}（${activePalace.heavenlyStem}${activePalace.earthlyBranch}）`,
                            s.brightness || '',
                            s.mutagen ? `化${s.mutagen}` : '',
                          ]
                            .filter(Boolean)
                            .join(' · ')
                        )
                      }
                      className={`font-medium cursor-pointer ${minorStarColor(s)}`}
                    >
                      {s.name}
                    </button>
                    {s.brightness && (
                      <button
                        type="button"
                        onClick={() =>
                          openTerm(
                            s.brightness!,
                            resolvedLang === 'ja-JP'
                              ? `${s.name}（${selectedName}） · 輝度「${s.brightness}」`
                              : `${s.name}落${selectedName} · ${s.brightness}`
                          )
                        }
                        className="text-[11px] text-[#9A9389] hover:text-[#B25749] cursor-pointer"
                      >
                        [{s.brightness}]
                      </button>
                    )}
                    {s.mutagen && (
                      <button
                        type="button"
                        onClick={() =>
                          openTerm(
                            `化${s.mutagen}`,
                            resolvedLang === 'ja-JP'
                              ? `${s.name}化${s.mutagen} · ${selectedName}`
                              : `${s.name}化${s.mutagen} · 落${selectedName}`
                          )
                        }
                        className={`text-[11px] px-1 rounded-[3px] leading-tight cursor-pointer ${mutagenColor(s.mutagen)}`}
                      >
                        化{s.mutagen}
                      </button>
                    )}
                  </span>
                ))}
              </div>
            ) : (
              <div className="text-[#9A9389]">—</div>
            )}
          </div>

          {/* All Adjective & Secondary Stars */}
          <div className="space-y-1.5">
            <div className="text-[11px] text-[#8C7A62] font-medium">{t.ziwei.adjStars}</div>
            {activeAdjStars.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {activeAdjStars.map((starName, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => openTerm(starName, `${selectedName}（${activePalace.heavenlyStem}${activePalace.earthlyBranch}）`)}
                    className="px-2 py-0.5 rounded-md bg-[#FCFBF8] border border-[#E6DFD3] text-[#4A463F] hover:border-[#B25749] hover:text-[#B25749] transition-colors cursor-pointer"
                  >
                    {starName}
                  </button>
                ))}
              </div>
            ) : (
              <div className="text-[#9A9389]">—</div>
            )}
          </div>

          {/* ChangSheng 12 + Boshi 12 + Xiaoxian Ages + Active Layer Flowing Stars */}
          <div className="space-y-1.5">
            <div className="text-[11px] text-[#8C7A62] font-medium">
              {ui.changshengLabel} · {ui.boshiLabel}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {activePalace.changsheng12 && (
                <button
                  type="button"
                  onClick={() => openTerm(activePalace.changsheng12!, `${selectedName} · ${ui.changshengLabel}`)}
                  className="px-2 py-0.5 rounded-md bg-[#FCFBF8] border border-[#E6DFD3] text-[#4A463F] hover:border-[#B25749] hover:text-[#B25749] cursor-pointer"
                >
                  {activePalace.changsheng12}
                </button>
              )}
              {activePalace.boshi12 && (
                <button
                  type="button"
                  onClick={() => openTerm(activePalace.boshi12!, `${selectedName} · ${ui.boshiLabel}`)}
                  className="px-2 py-0.5 rounded-md bg-[#FCFBF8] border border-[#E6DFD3] text-[#4A463F] hover:border-[#B25749] hover:text-[#B25749] cursor-pointer"
                >
                  {activePalace.boshi12}
                </button>
              )}
              {activeFlowStars.map((fStar, fi) => (
                <button
                  key={fi}
                  type="button"
                  onClick={() => openTerm(fStar, `${selectedName} · ${ui.flowStarsLabel}`)}
                  className="px-2 py-0.5 rounded-md bg-[#4E6174]/10 border border-[#4E6174]/25 text-[#3B4E62] hover:border-[#B25749] hover:text-[#B25749] cursor-pointer"
                >
                  {fStar}
                </button>
              ))}
              {activePalace.ages && activePalace.ages.length > 0 && (
                <span className="text-[11px] font-mono tabular-nums text-[#8C847A] pl-1">
                  {ui.agesLabel}：{activePalace.ages.join('·')}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Standalone Modal when used outside ZiweiPageView */}
      {!onInspectTerm && (
        <ZiweiTermModal
          term={localTerm}
          lang={resolvedLang}
          onClose={() => setLocalTerm(null)}
        />
      )}
    </section>
  );
}
