import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, BookOpen, Eye, HeartHandshake, Sparkles, X } from 'lucide-react';
import {
  computeCompatibility,
  computeDualChart,
  type BirthInput,
} from '../lib/astroEngine';
import type { BookingServiceType, SiteSettings } from '../lib/cmsTypes';
import type { Lang, UIStrings } from '../lib/i18n';
import { MasterPaywallCard } from './MasterPaywallCard';
import { CompatPaywallCard } from './CompatPaywallCard';

export type SampleReportTab = 'master' | 'compat';

interface SampleReportModalProps {
  open: boolean;
  initialTab?: SampleReportTab;
  lang: Lang;
  t: UIStrings;
  settings?: SiteSettings | null;
  onClose: () => void;
  onStartOwnChart: () => void;
  onOpenBooking?: (serviceType?: BookingServiceType) => void;
  onOpenConcierge: (prompt?: string) => void;
}

const SAMPLE_PERSON_A: Record<Lang, BirthInput> = {
  'zh-TW': {
    name: '林清晏（示範命例）',
    gender: 'female',
    calendar: 'solar',
    date: '1994-10-18',
    hour: 10,
    minute: 20,
    regionId: 'tw',
    city: '台北市',
  },
  'zh-CN': {
    name: '林清晏（示范命例）',
    gender: 'female',
    calendar: 'solar',
    date: '1994-10-18',
    hour: 10,
    minute: 20,
    regionId: 'cn',
    city: '上海市',
  },
  'ja-JP': {
    name: '林 清晏（サンプル命盤）',
    gender: 'female',
    calendar: 'solar',
    date: '1994-10-18',
    hour: 10,
    minute: 20,
    regionId: 'jp',
    city: '東京都',
  },
};

const SAMPLE_PERSON_B: Record<Lang, BirthInput> = {
  'zh-TW': {
    name: '沈知行（示範命例）',
    gender: 'male',
    calendar: 'solar',
    date: '1992-05-06',
    hour: 19,
    minute: 35,
    regionId: 'tw',
    city: '台北市',
  },
  'zh-CN': {
    name: '沈知行（示范命例）',
    gender: 'male',
    calendar: 'solar',
    date: '1992-05-06',
    hour: 19,
    minute: 35,
    regionId: 'cn',
    city: '北京市',
  },
  'ja-JP': {
    name: '沈 知行（サンプル命盤）',
    gender: 'male',
    calendar: 'solar',
    date: '1992-05-06',
    hour: 19,
    minute: 35,
    regionId: 'jp',
    city: '大阪市',
  },
};

export function SampleReportModal({
  open,
  initialTab = 'master',
  lang,
  t,
  settings,
  onClose,
  onStartOwnChart,
  onOpenBooking,
  onOpenConcierge,
}: SampleReportModalProps) {
  const [tab, setTab] = useState<SampleReportTab>(initialTab);

  useEffect(() => {
    if (open) {
      setTab(initialTab);
    }
  }, [open, initialTab]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const sample = useMemo(() => {
    if (!open) return null;
    if (tab === 'master') return { chart: computeDualChart(SAMPLE_PERSON_A[lang], lang) };
    const result = computeCompatibility(SAMPLE_PERSON_A[lang], SAMPLE_PERSON_B[lang], 'romantic', lang);
    return result.score === null ? null : { result };
  }, [open, tab, lang]);

  if (!sample) return null;

  const ui =
    lang === 'ja-JP'
      ? {
          badge: '公開サンプル鑑定書 · 全章試読',
          title: '解鎖後の《大師精批》＆《完全合盤》実物サンプル',
          banner:
            'こちらは架空の匿名データで算出した完全版サンプルです。実際にご自身の生辰で解鎖すると、すべての数値・六角形レーダー・四化・36ヶ月カレンダーがあなた専用に推演されます。',
          tabMaster: '個人《八巻本・大師精批》サンプル',
          tabCompat: '二人《六巻本・完全合盤》サンプル',
          ownChartBtn: '自分の生辰で無料排盤へ',
          bookBtn: '自分の命盤で予約・解鎖する',
          close: '閉じる',
        }
      : lang === 'zh-CN'
        ? {
            badge: '公开去识别化样本 · 全卷实景试阅',
            title: '付费解锁后长什么样？完整报告实景样本',
            banner:
              '以下为匿名示范生辰生成的真实完整卷宗。使用您自己的生辰解锁后，六维战力图、喜用药方、30 年大运与三年流年红黑榜皆会按您的真实命盘逐字推演。',
            tabMaster: '个人《八卷本大师精批》完整样本',
            tabCompat: '双人《六卷本完整合盘》完整样本',
            ownChartBtn: '用我的生辰免费起盘',
            bookBtn: '预约解锁我的专属报告',
            close: '关闭',
          }
        : {
            badge: '公開去識別化樣本 · 全卷實景試閱',
            title: '付費解鎖後長什麼樣？完整報告實景樣本',
            banner:
              '以下為匿名示範生辰生成的真實完整卷宗。使用您自己的生辰解鎖後，六維戰力圖、喜用藥方、30 年大運與三年流年紅黑榜皆會依您的真實命盤逐字推演。',
            tabMaster: '個人《八卷本大師精批》完整樣本',
            tabCompat: '雙人《六卷本完整合盤》完整樣本',
            ownChartBtn: '用我的生辰免費起盤',
            bookBtn: '預約解鎖我的專屬報告',
            close: '關閉',
          };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#090416]/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={ui.title}
    >
      <div
        className="w-full max-w-5xl max-h-[94dvh] bg-[#13082B] border border-[#E5C17B]/40 rounded-2xl shadow-[0_24px_80px_rgba(4,1,12,0.85)] flex flex-col overflow-y-auto overscroll-contain sm:overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky Top Header */}
        <div className="sticky top-0 z-10 px-4 sm:px-6 py-2 sm:pt-4 bg-[#190B36] flex items-center justify-between gap-3 shrink-0">
          <div className="space-y-1 min-w-0">
            <div className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#F5C96B] tracking-wider">
              <Eye className="w-3.5 h-3.5" />
              <span>{ui.badge}</span>
            </div>
            <h2 className="text-base sm:text-xl font-serif font-semibold text-[#FAF7F2]">
              {ui.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 min-w-11 grid place-items-center rounded-lg text-[#CFC5EC] hover:text-[#FAF7F2] hover:bg-[#2B165C] transition-colors cursor-pointer shrink-0"
            aria-label={ui.close}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-4 sm:px-6 pb-4 bg-[#190B36] border-b border-[#A78BFA]/25 flex flex-col gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-pressed={tab === 'master'}
              onClick={() => setTab('master')}
              className={`h-11 sm:h-9 px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                tab === 'master'
                  ? 'bg-gradient-to-b from-[#F5C767] to-[#E5A737] text-[#140828]'
                  : 'bg-[#24114E]/80 border border-[#A78BFA]/30 text-[#DDD4F6] hover:text-[#FAF7F2]'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>{ui.tabMaster}</span>
            </button>
            <button
              type="button"
              aria-pressed={tab === 'compat'}
              onClick={() => setTab('compat')}
              className={`h-11 sm:h-9 px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                tab === 'compat'
                  ? 'bg-gradient-to-b from-[#F5C767] to-[#E5A737] text-[#140828]'
                  : 'bg-[#24114E]/80 border border-[#A78BFA]/30 text-[#DDD4F6] hover:text-[#FAF7F2]'
              }`}
            >
              <HeartHandshake className="w-3.5 h-3.5" />
              <span>{ui.tabCompat}</span>
            </button>
          </div>

          <div className="rounded-xl bg-[#271254]/85 border border-[#E5C17B]/30 px-3.5 py-2 text-[11px] sm:text-xs text-[#F5E6C4] leading-relaxed flex items-start gap-2">
            <Sparkles className="w-3.5 h-3.5 text-[#F5C96B] shrink-0 mt-0.5" />
            <span>{ui.banner}</span>
          </div>
        </div>

        {/* Scrollable Real Unlocked Dossier Body */}
        <div key={tab} className="shrink-0 sm:flex-1 sm:min-h-0 sm:overflow-y-auto p-2 sm:p-5 bg-[#0D0520]">
          {sample.chart ? (
            <MasterPaywallCard
              chart={sample.chart}
              lang={lang}
              t={t}
              settings={settings}
              unlocked={true}
              isSampleMode={true}
              onOpenConcierge={(prompt) => {
                onClose();
                onOpenConcierge(prompt);
              }}
              onOpenBooking={(svc) => {
                onClose();
                onOpenBooking?.(svc);
              }}
            />
          ) : (
            <CompatPaywallCard
              result={sample.result}
              relationType="romantic"
              lang={lang}
              t={t}
              settings={settings}
              unlocked={true}
              isSampleMode={true}
              onOpenConcierge={(prompt) => {
                onClose();
                onOpenConcierge(prompt);
              }}
              onOpenBooking={(svc) => {
                onClose();
                onOpenBooking?.(svc);
              }}
            />
          )}
        </div>

        {/* Sticky Bottom Conversion CTA Bar */}
        <div className="px-4 sm:px-6 py-3.5 bg-[#190B36] border-t border-[#A78BFA]/25 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              onClose();
              onStartOwnChart();
            }}
            className="h-10 px-4 rounded-xl border border-[#A78BFA]/40 bg-[#24114E]/80 hover:bg-[#3B1973] text-[#FAF7F2] text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <span>{ui.ownChartBtn}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              if (onOpenBooking) {
                onOpenBooking(tab === 'compat' ? 'compat_deep' : 'master_report');
              } else {
                onOpenConcierge();
              }
            }}
            className="btn-imperial-gold h-10 px-5 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span>{ui.bookBtn}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
