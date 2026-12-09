import React, { useState } from 'react';
import type { FullChartResult, ZiweiPalaceData } from '../lib/astroEngine';
import type { Lang, UIStrings } from '../lib/i18n';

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

function mutagenColor(m?: string): string {
  if (!m) return '';
  if (m.includes('祿') || m.includes('禄')) return 'bg-[#6B8874] text-[#FCFBF8]';
  if (m.includes('權') || m.includes('权')) return 'bg-[#A17D57] text-[#FCFBF8]';
  if (m.includes('科')) return 'bg-[#4E6174] text-[#FCFBF8]';
  if (m.includes('忌')) return 'bg-[#B25749] text-[#FCFBF8]';
  return 'bg-[#6A655D] text-[#FCFBF8]';
}

export function ZiweiGridSection({ chart, t, lang }: { chart: FullChartResult; t: UIStrings; lang?: Lang }) {
  const { ziwei, trueSolar, ruleMeta } = chart;
  const resolvedLang: Lang = lang || (t.bazi.ageUnit === '歳' ? 'ja-JP' : t.bazi.sectionTitle.includes('盘') ? 'zh-CN' : 'zh-TW');
  const [selectedIdx, setSelectedIdx] = useState<number>(ziwei.lifePalaceIndex);
  const [layer, setLayer] = useState<'natal' | 'decadal' | 'yearly'>('natal');

  // Ensure selectedIdx stays valid if chart recalculates
  const safeIdx = selectedIdx >= 0 && selectedIdx < ziwei.palaces.length ? selectedIdx : ziwei.lifePalaceIndex;
  const activePalace: ZiweiPalaceData = ziwei.palaces[safeIdx];
  const oppIdx = (safeIdx + 6) % 12;
  const tri1Idx = (safeIdx + 4) % 12;
  const tri2Idx = (safeIdx + 8) % 12;

  const isSanFang = (idx: number) => idx === oppIdx || idx === tri1Idx || idx === tri2Idx;

  const getAnchor = (idx: number) => {
    const branch = ziwei.palaces[idx]?.earthlyBranch;
    return BRANCH_GRID_POS[branch] || { anchorX: 50, anchorY: 50 };
  };

  const pSelf = getAnchor(safeIdx);
  const pOpp = getAnchor(oppIdx);
  const pTri1 = getAnchor(tri1Idx);
  const pTri2 = getAnchor(tri2Idx);

  return (
    <section className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-4 sm:p-6 space-y-5 print-card">
      {/* Header + Time Layer Segmented Toggle (inspired by ccziwei.com) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EDE8DF] pb-4">
        <div className="space-y-1">
          <h2 className="text-xl font-serif font-semibold text-[#1E1D1B] tracking-wide">
            {t.ziwei.sectionTitle}
          </h2>
          <p className="text-xs text-[#6A655D]">{t.ziwei.subtitle}</p>
          {ruleMeta && (
            <div className="text-[11px] text-[#8C7A62] flex flex-wrap items-center gap-x-2 gap-y-0.5 pt-0.5">
              <span>{ruleMeta.ziweiSchoolLabel}</span>
              <span aria-hidden="true" className="text-[#CFC7BA]">·</span>
              <span>{ruleMeta.leapMonthLabel}</span>
              <span aria-hidden="true" className="text-[#CFC7BA]">·</span>
              <span>{ruleMeta.lateZiLabel}</span>
            </div>
          )}
        </div>

        <div className="inline-flex gap-1 p-1 rounded-lg bg-[#ECE7DE] border border-[#DDD6CA] self-start sm:self-auto">
          {(['natal', 'decadal', 'yearly'] as const).map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => setLayer(l)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all whitespace-nowrap cursor-pointer ${
                layer === l
                  ? 'bg-[#6B645B] text-[#FCFBF8] shadow-2xs'
                  : 'text-[#6E685F] hover:text-[#3A3631] hover:bg-[#FCFBF8]/55'
              }`}
            >
              {t.ziwei.layers[l]}
            </button>
          ))}
        </div>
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

      {/* Classic 4x4 Ziwei Twelve-Palace Square Grid */}
      <div className="grid grid-cols-4 grid-rows-4 border border-[#CFC7BA] rounded-xl overflow-hidden bg-[#FCFBF8]">
        {ziwei.palaces.map((palace) => {
          const pos = BRANCH_GRID_POS[palace.earthlyBranch];
          if (!pos) return null;
          const isActive = palace.index === safeIdx;
          const isRelated = isSanFang(palace.index);

          const layerOverlayName =
            layer === 'decadal'
              ? palace.decadalName
              : layer === 'yearly'
                ? palace.yearlyName
                : undefined;

          return (
            <button
              key={palace.index}
              type="button"
              onClick={() => setSelectedIdx(palace.index)}
              style={{ gridColumn: pos.col, gridRow: pos.row }}
              className={`relative text-left p-1.5 sm:p-2.5 min-h-[104px] sm:min-h-[126px] border border-[#E5DFD5] flex flex-col justify-between transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#B25749] ${
                isActive
                  ? 'bg-[#B25749]/10 border-[#B25749]/70 z-10'
                  : isRelated
                    ? 'bg-[#6B8874]/8'
                    : 'bg-[#FCFBF8] hover:bg-[#F6F3EC]'
              }`}
            >
              {/* Stars Top Section */}
              <div className="space-y-0.5 overflow-hidden">
                {palace.majorStars.length > 0 ? (
                  <div className="flex flex-wrap gap-x-1 gap-y-0.5 leading-tight">
                    {palace.majorStars.map((s, si) => (
                      <span key={si} className="inline-flex items-center gap-0.5 text-[11px] sm:text-xs font-serif font-semibold text-[#1E1D1B]">
                        <span>{s.name}</span>
                        {s.brightness && (
                          <span className="text-[9px] font-sans font-normal text-[#9A9389]">{s.brightness}</span>
                        )}
                        {s.mutagen && (
                          <span className={`text-[9px] font-sans px-1 rounded-[3px] leading-tight ${mutagenColor(s.mutagen)}`}>
                            {s.mutagen}
                          </span>
                        )}
                      </span>
                    ))}
                  </div>
                ) : (
                  <div className="text-[10px] text-[#9A9389] italic">—</div>
                )}

                {/* Minor Stars (compact) */}
                {palace.minorStars.length > 0 && (
                  <div className="flex flex-wrap gap-x-1 leading-tight pt-0.5">
                    {palace.minorStars.slice(0, 4).map((s, si) => (
                      <span key={si} className="text-[9px] sm:text-[10px] text-[#526478]">
                        {s.name}
                        {s.mutagen ? `(${s.mutagen})` : ''}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Bottom Palace Footer: Decadal Range + Palace Name + StemBranch */}
              <div className="pt-1.5 mt-1 border-t border-[#EDE8DF]/80 flex items-end justify-between gap-1">
                <div className="min-w-0">
                  <div className="flex items-center gap-1">
                    <span className={`text-[11px] sm:text-xs font-medium truncate ${isActive ? 'text-[#B25749]' : 'text-[#1E1D1B]'}`}>
                      {palace.name}
                    </span>
                    {palace.isBodyPalace && (
                      <span className="text-[9px] text-[#B25749] font-serif">身</span>
                    )}
                  </div>
                  {layerOverlayName && (
                    <div className="text-[9px] text-[#4E6174] font-medium truncate">
                      {layer === 'decadal' ? '限·' : '年·'}
                      {layerOverlayName}
                    </div>
                  )}
                </div>

                <div className="text-right shrink-0">
                  <div className="text-[9px] sm:text-[10px] font-mono tabular-nums text-[#9A9389] leading-none">
                    {palace.decadalRange}
                  </div>
                  <div className="text-[10px] sm:text-[11px] font-serif text-[#6A655D] leading-tight mt-0.5">
                    {palace.heavenlyStem}
                    {palace.earthlyBranch}
                  </div>
                </div>
              </div>
            </button>
          );
        })}

        {/* Center 2x2 Courtyard: Dynamic San Fang Si Zheng SVG + Core Chart Summary */}
        <div
          style={{ gridColumn: '2 / span 2', gridRow: '2 / span 2' }}
          className="relative border border-[#D8D0C4] bg-[#F6F3EC]/75 flex flex-col items-center justify-center p-3 sm:p-5 text-center overflow-hidden"
        >
          {/* SVG San Fang Si Zheng Lines */}
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full pointer-events-none"
            aria-hidden="true"
          >
            {/* Opposite line (solid cinnabar) */}
            <line
              x1={pSelf.anchorX}
              y1={pSelf.anchorY}
              x2={pOpp.anchorX}
              y2={pOpp.anchorY}
              stroke="#B25749"
              strokeWidth="0.85"
              strokeOpacity="0.45"
            />
            {/* Trine triangle lines (dashed) */}
            <line
              x1={pSelf.anchorX}
              y1={pSelf.anchorY}
              x2={pTri1.anchorX}
              y2={pTri1.anchorY}
              stroke="#B25749"
              strokeWidth="0.7"
              strokeDasharray="2.5 2"
              strokeOpacity="0.4"
            />
            <line
              x1={pSelf.anchorX}
              y1={pSelf.anchorY}
              x2={pTri2.anchorX}
              y2={pTri2.anchorY}
              stroke="#B25749"
              strokeWidth="0.7"
              strokeDasharray="2.5 2"
              strokeOpacity="0.4"
            />
            <line
              x1={pTri1.anchorX}
              y1={pTri1.anchorY}
              x2={pTri2.anchorX}
              y2={pTri2.anchorY}
              stroke="#6B8874"
              strokeWidth="0.65"
              strokeDasharray="2 2"
              strokeOpacity="0.35"
            />
          </svg>

          {/* Center Editorial Plaque */}
          <div className="relative z-10 bg-[#FCFBF8]/92 border border-[#DFD9CE] rounded-lg px-3 py-2.5 sm:px-4 sm:py-3.5 max-w-[92%] space-y-1.5">
            <div className="text-[11px] sm:text-xs font-serif font-semibold text-[#1E1D1B]">
              {ziwei.fiveElementsClass}
            </div>
            <div className="text-[10px] sm:text-xs text-[#6A655D]">
              {t.ziwei.soulMaster} {ziwei.soul} · {t.ziwei.bodyMaster} {ziwei.body}
            </div>
            <div className="text-[10px] font-mono tabular-nums text-[#9A9389] hidden sm:block">
              {trueSolar.cityLabel} · {trueSolar.formatted}
            </div>
            <div className="text-[10px] text-[#B25749] font-medium pt-0.5">
              {t.ziwei.sanFangHint}：{activePalace.name}
            </div>
          </div>
        </div>
      </div>

      {/* Selected Palace Detail Strip (thumb-friendly mobile inspection) */}
      <div className="rounded-xl bg-[#F6F3EC] border border-[#E5DFD5] p-3.5 sm:p-4 space-y-2 text-xs">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="font-serif text-sm font-semibold text-[#1E1D1B]">
            {activePalace.name}（{activePalace.heavenlyStem}
            {activePalace.earthlyBranch}）
            {activePalace.isBodyPalace ? ` · ${t.ziwei.bodyPalace}` : ''}
          </div>
          <div className="text-[#6A655D] font-mono tabular-nums">
            {t.ziwei.sanFangHint}：{ziwei.palaces[oppIdx].name} · {ziwei.palaces[tri1Idx].name} · {ziwei.palaces[tri2Idx].name}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-[#6A655D]">
          <div>
            <span className="text-[#9A9389] mr-1.5">{t.ziwei.majorStars}</span>
            <span className="text-[#1E1D1B] font-medium">
              {activePalace.majorStars.length > 0
                ? activePalace.majorStars.map((s) => `${s.name}${s.brightness ? `[${s.brightness}]` : ''}${s.mutagen ? `化${s.mutagen}` : ''}`).join('、')
                : t.ziwei.emptyPalace}
            </span>
          </div>
          <div>
            <span className="text-[#9A9389] mr-1.5">{t.ziwei.minorStars}</span>
            <span className="text-[#1E1D1B]">
              {activePalace.minorStars.length > 0 ? activePalace.minorStars.map((s) => s.name).join('、') : '—'}
            </span>
          </div>
          <div>
            <span className="text-[#9A9389] mr-1.5">{t.ziwei.adjStars}</span>
            <span className="text-[#1E1D1B]">
              {activePalace.keyAdjStars.length > 0 ? activePalace.keyAdjStars.join('、') : '—'}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
