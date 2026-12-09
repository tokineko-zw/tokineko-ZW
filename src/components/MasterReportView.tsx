import React, { useState } from 'react';
import { Printer, MessageCircle } from 'lucide-react';
import type { FullChartResult } from '../lib/astroEngine';
import type { UIStrings } from '../lib/i18n';
import { CatCircleEmblem, CatSealSquare, InstagramIcon, ThreadsIcon, XSocialIcon } from './BrandMarks';

interface MasterReportViewProps {
  chart: FullChartResult;
  onOpenConcierge: (prompt?: string) => void;
  t: UIStrings;
}

const SIHUA_DOT_COLORS: Record<string, string> = {
  祿: 'bg-[#6B8874]',
  權: 'bg-[#A17D57]',
  科: 'bg-[#4E6174]',
  忌: 'bg-[#B25749]',
};

export function MasterReportView({ chart, onOpenConcierge, t }: MasterReportViewProps) {
  const [activeYear, setActiveYear] = useState<number>(
    () => chart.forecasts[0]?.year ?? new Date().getFullYear()
  );
  const forecast = chart.forecasts.find((f) => f.year === activeYear) || chart.forecasts[0];

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Main Editorial Report Sheet (Matching Mobile Reference) */}
      <article className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-6 sm:p-9 space-y-7 print-card">
        {/* Centered Emblem Header */}
        <header className="text-center space-y-2.5 border-b border-[#EDE8DF] pb-6">
          <div className="inline-flex items-center justify-center gap-2.5">
            <CatCircleEmblem className="w-9 h-9" />
            <span className="font-serif text-lg tracking-[0.14em] text-[#B25749] font-medium">
              {t.brandName}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif font-semibold text-[#1E1D1B] tracking-wide">
            {t.masterHero.title}
          </h1>
          <div className="text-xs text-[#6A655D] flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
            <span>{chart.input.name || '命主'}</span>
            <span aria-hidden="true">·</span>
            <span>{t.masterHero.subtitle}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{chart.trueSolar.cityLabel}</span>
          </div>
        </header>

        {/* Three-Year Interactive Timeline Selector (2026 / 2027 / 2028) */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-serif font-semibold text-[#1E1D1B] tracking-wide">
              {t.master.timelineTitle}
            </h2>
            <span className="text-xs font-mono tabular-nums text-[#6A655D]">
              {forecast.year} · {forecast.ganZhi}年 · 紫微{forecast.ziweiBranch}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            {chart.forecasts.map((item) => {
              const isSelected = item.year === activeYear;
              return (
                <button
                  key={item.year}
                  type="button"
                  onClick={() => setActiveYear(item.year)}
                  className={`py-2.5 px-3 rounded-full text-sm font-mono tabular-nums transition-colors border ${
                    isSelected
                      ? 'bg-[#B26255] text-[#FCFBF8] border-[#B26255]'
                      : 'bg-[#EDE8DF]/75 text-[#6A655D] border-transparent hover:border-[#CFC7BA] hover:text-[#1E1D1B]'
                  }`}
                >
                  {item.year}
                </button>
              );
            })}
          </div>
        </section>

        {/* Editorial Chapters (Clean Whitespace & Hairline Rhythm) */}
        <div className="space-y-7 pt-1">
          {/* Chapter 1 */}
          <section className="space-y-2 pb-6 border-b border-[#EDE8DF]">
            <h3 className="text-lg sm:text-xl font-serif font-semibold text-[#1E1D1B]">
              {t.master.chapters.fortune}
            </h3>
            <p className="text-sm sm:text-[15px] text-[#3B3833] leading-[1.85]">
              {forecast.fortuneText}
            </p>
          </section>

          {/* Chapter 2 with Si Hua Mineral Markers */}
          <section className="space-y-2.5 pb-6 border-b border-[#EDE8DF]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg sm:text-xl font-serif font-semibold text-[#1E1D1B]">
                {t.master.chapters.career}
              </h3>
              <div className="flex items-center gap-1.5">
                {forecast.mutagens.map((m) => (
                  <span
                    key={m.type}
                    title={`${m.star}化${m.type}`}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] text-[#FCFBF8] ${SIHUA_DOT_COLORS[m.type] || 'bg-[#6A655D]'}`}
                  >
                    <span>{m.type}</span>
                    <span className="opacity-90">{m.star}</span>
                  </span>
                ))}
              </div>
            </div>
            <p className="text-sm sm:text-[15px] text-[#3B3833] leading-[1.85]">
              {forecast.careerText}
            </p>
          </section>

          {/* Chapter 3 */}
          <section className="space-y-2 pb-6 border-b border-[#EDE8DF]">
            <h3 className="text-lg sm:text-xl font-serif font-semibold text-[#1E1D1B]">
              {t.master.chapters.love}
            </h3>
            <p className="text-sm sm:text-[15px] text-[#3B3833] leading-[1.85]">
              {forecast.loveText}
            </p>
          </section>

          {/* Chapter 4 */}
          <section className="space-y-2">
            <h3 className="text-lg sm:text-xl font-serif font-semibold text-[#1E1D1B]">
              {t.master.chapters.advice}
            </h3>
            <p className="text-sm sm:text-[15px] text-[#3B3833] leading-[1.85]">
              {forecast.adviceText}
            </p>
          </section>
        </div>

        {/* Bottom Action Buttons (PDF + Ask AI) */}
        <div className="grid grid-cols-2 gap-3 pt-4 border-t border-[#EDE8DF] no-print">
          <button
            type="button"
            onClick={() => window.print()}
            className="h-11 px-4 rounded-xl border border-[#CFC7BA] bg-[#FCFBF8] text-xs sm:text-sm font-medium text-[#1E1D1B] hover:bg-[#F6F3EC] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <Printer className="w-4 h-4 text-[#6A655D]" />
            <span>{t.master.savePdf}</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenConcierge()}
            className="h-11 px-4 rounded-xl bg-[#1E1D1B] text-[#FCFBF8] text-xs sm:text-sm font-medium hover:bg-[#33312D] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <MessageCircle className="w-4 h-4 text-[#D6B884]" />
            <span>{t.master.askMaster}</span>
          </button>
        </div>

        {/* Quiet Social Follow & Cinnabar Seal Footer */}
        <footer className="pt-4 flex flex-col items-center gap-3 text-[#6A655D] no-print">
          <div className="flex items-center gap-4 text-xs">
            <a href="#social-threads" onClick={(e) => e.preventDefault()} className="inline-flex items-center gap-1.5 hover:text-[#1E1D1B] transition-colors">
              <ThreadsIcon className="w-4 h-4" />
              <span>Threads</span>
            </a>
            <span aria-hidden="true">/</span>
            <a href="#social-ig" onClick={(e) => e.preventDefault()} className="inline-flex items-center gap-1.5 hover:text-[#1E1D1B] transition-colors">
              <InstagramIcon className="w-4 h-4" />
              <span>IG</span>
            </a>
            <span aria-hidden="true">/</span>
            <a href="#social-x" onClick={(e) => e.preventDefault()} className="inline-flex items-center gap-1.5 hover:text-[#1E1D1B] transition-colors">
              <XSocialIcon className="w-3.5 h-3.5" />
              <span>X</span>
            </a>
          </div>
          <CatSealSquare className="w-7 h-7 opacity-90" />
        </footer>
      </article>
    </div>
  );
}
