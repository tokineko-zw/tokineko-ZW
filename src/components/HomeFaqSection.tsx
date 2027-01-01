import { HOME_FAQ_ITEMS } from '../lib/homeFaqData';
import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { Lang } from '../lib/i18n';

interface HomeFaqSectionProps {
  lang: Lang;
}

const FAQ_DATA: Record<Lang, { eyebrow: string; title: string; subtitle: string }> = {
  'zh-CN': {
    eyebrow: '04 · 观象解惑',
    title: '排盘与合参常见问题',
    subtitle: '关于真太阳时校准、八字 × 紫微合参方法与不确定时辰的常见说明。',
  },
  'zh-TW': {
    eyebrow: '04 · 觀象解惑',
    title: '排盤與合參常見問題',
    subtitle: '關於真太陽時校準、八字 × 紫微合參方法與不確定時辰的常見說明。',
  },
  'ja-JP': {
    eyebrow: '04 · よくある質問',
    title: '真太陽時・命盤作成のQ&A',
    subtitle: '真太陽時補正、四柱推命×紫微斗数の合参、出生時刻が不明な場合のご案内。',
  },
};

export function HomeFaqSection({ lang }: HomeFaqSectionProps) {
  const data = FAQ_DATA[lang];
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section aria-labelledby="home-faq-heading" className="cv-auto-section space-y-5 pt-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#A78BFA]/22 pb-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-3 text-xs text-[#E5C17B] font-medium">
            <span className="font-mono tracking-widest text-[#F5C96B] font-semibold">04</span>
            <span className="w-8 h-px bg-[#E5C17B]/45" aria-hidden="true" />
            <span>{data.eyebrow.replace(/^04\s*·\s*/, '')}</span>
          </div>
          <h2 id="home-faq-heading" className="text-2xl sm:text-3xl font-serif font-semibold text-[#FAF7F2]">
            {data.title}
          </h2>
        </div>
        <p className="text-xs sm:text-sm text-[#CFC5EC] max-w-md leading-relaxed">
          {data.subtitle}
        </p>
      </div>

      <div className="velvet-card divide-y divide-[#A78BFA]/20 rounded-2xl overflow-hidden">
        {HOME_FAQ_ITEMS[lang].map((item, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div key={idx} className={`px-5 sm:px-6 py-4 transition-colors ${isOpen ? 'bg-[#24114E]/60' : 'bg-transparent'}`}>
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                className="w-full flex items-center justify-between gap-4 text-left cursor-pointer"
              >
                <h3 className={`text-sm sm:text-base font-serif font-semibold transition-colors ${isOpen ? 'text-[#F5C96B]' : 'text-[#FAF7F2]'}`}>
                  {item.q}
                </h3>
                <ChevronDown
                  className={`w-4 h-4 text-[#B8ACD8] shrink-0 transition-transform duration-200 ${
                    isOpen ? 'rotate-180 text-[#F5C96B]' : ''
                  }`}
                />
              </button>
              <div
                className={`overflow-hidden transition-all duration-200 ${
                  isOpen ? 'max-h-96 pt-3 opacity-100' : 'max-h-0 opacity-0'
                }`}
              >
                <p className="text-xs sm:text-sm text-[#DDD4F6] leading-[1.85]">{item.a}</p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
