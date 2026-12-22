import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, HelpCircle, Search, Sparkles, X } from 'lucide-react';
import type { ElementKey, FullChartResult } from '../lib/astroEngine';
import type { Lang, UIStrings } from '../lib/i18n';
import {
  analyzeGanZhiNotices,
  BRANCH_ELEMENT,
  STEM_ELEMENT,
  type GanZhiColRef,
} from '../lib/baziProCalc';
import { lookupBaziTerm, type TermExplanation } from '../lib/baziGlossary';
import { SPIRIT_MAP } from '../lib/spiritPersonas';
import { SpiritCardArtwork } from './SpiritCardArtwork';
import {
  SHENSHA_CATALOG,
  getShenShaLocalizedDesc,
  type ShenShaCategory,
} from '../lib/shenShaEngine';

export const ELEMENT_STYLE: Record<
  ElementKey,
  {
    bg: string;
    softBg: string;
    border: string;
    text: string;
    bar: string;
    char: string;
  }
> = {
  wood: {
    bg: 'bg-[#2D7A58]',
    softBg: 'bg-[#E6F4ED]',
    border: 'border-[#2D7A58]/50',
    text: 'text-[#2D7A58]',
    bar: '#2D7A58',
    char: '木',
  },
  fire: {
    bg: 'bg-[#D9483B]',
    softBg: 'bg-[#FDEEEC]',
    border: 'border-[#D9483B]/50',
    text: 'text-[#D9483B]',
    bar: '#D9483B',
    char: '火',
  },
  earth: {
    bg: 'bg-[#B07828]',
    softBg: 'bg-[#F8F0E0]',
    border: 'border-[#B07828]/50',
    text: 'text-[#B07828]',
    bar: '#B07828',
    char: '土',
  },
  metal: {
    bg: 'bg-[#7C6A96]',
    softBg: 'bg-[#F1EDF7]',
    border: 'border-[#7C6A96]/50',
    text: 'text-[#7C6A96]',
    bar: '#7C6A96',
    char: '金',
  },
  water: {
    bg: 'bg-[#2B6CB0]',
    softBg: 'bg-[#E8F1FA]',
    border: 'border-[#2B6CB0]/50',
    text: 'text-[#2B6CB0]',
    bar: '#2B6CB0',
    char: '水',
  },
};

const ELEMENT_ORDER: ElementKey[] = ['wood', 'fire', 'earth', 'metal', 'water'];

interface MatrixColumn {
  key: string;
  title: string;
  subLabel?: string;
  tenGod: string;
  gan: string;
  zhi: string;
  ganElement: ElementKey;
  zhiElement: ElementKey;
  hiddenStems: { gan: string; tenGod: string }[];
  lifeStage: string;
  selfSeat: string;
  xunKong: string;
  naYin: string;
  shenSha: string[];
  kind: 'natal' | 'day' | 'sanhuan' | 'transit';
}

function inferLangFromStrings(t: UIStrings): Lang {
  if (t.bazi.ageUnit === '歳') return 'ja-JP';
  if (t.bazi.sectionTitle.includes('盘')) return 'zh-CN';
  return 'zh-TW';
}

export function BaziChartSection({
  chart,
  t,
  lang: langProp,
}: {
  chart: FullChartResult;
  t: UIStrings;
  lang?: Lang;
}) {
  const lang = langProp || inferLangFromStrings(t);
  const { bazi, trueSolar, lunarDateText } = chart;

  const [viewMode, setViewMode] = useState<'pro' | 'compact'>('pro');
  const [showSanHuan, setShowSanHuan] = useState(false);

  const currentYear = useMemo(() => new Date().getFullYear(), []);

  // Default to the DaYun & LiuNian containing the current year so the fine chart starts live right away
  const defaultDaYunIdx = useMemo(() => {
    const found = bazi.daYun.findIndex((dy) => currentYear >= dy.startYear && currentYear <= dy.endYear);
    return found >= 0 ? found : 0;
  }, [bazi.daYun, currentYear]);

  const [selectedDaYunIdx, setSelectedDaYunIdx] = useState<number>(defaultDaYunIdx);
  const [selectedLiuNianYear, setSelectedLiuNianYear] = useState<number | null>(currentYear);
  const [selectedLiuYueIdx, setSelectedLiuYueIdx] = useState<number | null>(null);
  const [activeTerm, setActiveTerm] = useState<TermExplanation | null>(null);
  const [showStrengthScope, setShowStrengthScope] = useState<boolean>(false);
  const [expandedShenShaCols, setExpandedShenShaCols] = useState<Record<string, boolean>>({});
  const [shenShaFilter, setShenShaFilter] = useState<'all' | ShenShaCategory>('all');
  const [showFullShenShaCatalog, setShowFullShenShaCatalog] = useState<boolean>(false);
  const [catalogSearch, setCatalogSearch] = useState<string>('');
  const [catalogFilter, setCatalogFilter] = useState<'all' | ShenShaCategory>('all');
  const unknownTime = Boolean(chart.ruleMeta?.unknownTime);

  const openTerm = (rawTerm: string, contextNote?: string) => {
    setActiveTerm(lookupBaziTerm(rawTerm, lang, contextNote));
  };

  useEffect(() => {
    if (!activeTerm && !showFullShenShaCatalog) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (activeTerm) setActiveTerm(null);
        else if (showFullShenShaCatalog) setShowFullShenShaCatalog(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTerm, showFullShenShaCatalog]);

  useEffect(() => {
    setSelectedDaYunIdx(defaultDaYunIdx);
    const dy = bazi.daYun[defaultDaYunIdx];
    const hasCurrentYear = dy?.liuNian?.some((ln) => ln.year === currentYear);
    setSelectedLiuNianYear(hasCurrentYear ? currentYear : dy?.liuNian?.[0]?.year ?? null);
    setSelectedLiuYueIdx(null);
    setExpandedShenShaCols({});
  }, [chart.solarDateText, chart.input.gender, defaultDaYunIdx, bazi.daYun, currentYear]);

  const shenShaFull = bazi.shenShaFull || [];
  const shenShaCatalogTotal = bazi.shenShaCatalogTotal || SHENSHA_CATALOG.length;

  const matchedShenShaById = useMemo(() => {
    const map = new Map<string, (typeof shenShaFull)[number]>();
    shenShaFull.forEach((item) => map.set(item.id, item));
    return map;
  }, [shenShaFull]);

  const shenShaCategoryLabels = useMemo<Record<'all' | ShenShaCategory, string>>(() => {
    if (lang === 'ja-JP') {
      return {
        all: 'すべて',
        noble: '貴人・吉神',
        talent: '才華・官禄',
        charm: '桃花・縁起',
        special: '特殊干支',
        trial: '歳運・煞曜',
      };
    }
    if (lang === 'zh-CN') {
      return {
        all: '全部',
        noble: '贵人吉神',
        talent: '才华官禄',
        charm: '桃花情缘',
        special: '特殊干支',
        trial: '岁运煞曜',
      };
    }
    return {
      all: '全部',
      noble: '貴人吉神',
      talent: '才華官祿',
      charm: '桃花情緣',
      special: '特殊干支',
      trial: '歲運煞曜',
    };
  }, [lang]);

  const filteredChartShenSha = useMemo(() => {
    if (shenShaFilter === 'all') return shenShaFull;
    return shenShaFull.filter((item) => item.category === shenShaFilter);
  }, [shenShaFull, shenShaFilter]);

  const stackedShenShaCount = useMemo(
    () => shenShaFull.filter((s) => s.count >= 2).length,
    [shenShaFull]
  );

  const catalogEntries = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    return SHENSHA_CATALOG.filter((meta) => {
      if (catalogFilter !== 'all' && meta.category !== catalogFilter) return false;
      if (!q) return true;
      const loc = getShenShaLocalizedDesc(meta, lang);
      return (
        loc.name.toLowerCase().includes(q) ||
        meta.cn.toLowerCase().includes(q) ||
        meta.tw.toLowerCase().includes(q) ||
        loc.summary.toLowerCase().includes(q) ||
        loc.formula.toLowerCase().includes(q)
      );
    }).map((meta) => ({
      meta,
      loc: getShenShaLocalizedDesc(meta, lang),
      hit: matchedShenShaById.get(meta.id) || null,
    }));
  }, [catalogSearch, catalogFilter, lang, matchedShenShaById]);

  const activeDaYun = bazi.daYun[selectedDaYunIdx] || null;
  const activeLiuNian = useMemo(() => {
    if (!activeDaYun || selectedLiuNianYear === null) return null;
    return activeDaYun.liuNian.find((ln) => ln.year === selectedLiuNianYear) || null;
  }, [activeDaYun, selectedLiuNianYear]);

  const activeLiuYue = useMemo(() => {
    if (!activeLiuNian || selectedLiuYueIdx === null) return null;
    return activeLiuNian.liuYue[selectedLiuYueIdx] || null;
  }, [activeLiuNian, selectedLiuYueIdx]);

  const ui =
    lang === 'ja-JP'
      ? {
          proMode: '詳細細盤',
          compactMode: '簡潔盤',
          sanHuanToggle: '胎・命・身',
          rows: {
            pillar: '柱名',
            mainStar: '主星',
            stem: '天干',
            branch: '地支',
            hidden: '蔵干・副星',
            starLuck: '星運',
            selfSeat: '自坐',
            xunKong: '空亡',
            naYin: '納音',
            shenSha: '神煞',
          },
          transitLabels: { daYun: '大運', liuNian: '流年', liuYue: '流月' },
          noticeTitle: '干支留意（原局 × 選択中の歳運リアルタイム演算）',
          stemRel: '天干留意',
          branchHarm: '地支合局',
          branchClash: '地支刑冲破害',
          transitAlert: '歳運特別シグナル',
          noNotice: '目立った沖合なし（平和）',
          strengthTitle: '日主旺衰・五行エネルギー配分',
          sameParty: '同党（印・比）',
          otherParty: '異党（食傷・財・官）',
          favorableLabel: '扶抑喜用参考',
          liuNianTitle: '流年（クリックで細盤に代入）',
          liuYueTitle: '流月（クリックで細盤に代入・再クリックで解除）',
          prevJie: '前節気',
          nextJie: '後節気',
          clickHint: '盤内の柱名・十神・星運・納音・神煞・干支留意をタップすると白話解説と古典出典を表示します',
          modalSourceLabel: '古典出典・原典',
          modalFormulaLabel: '伝統查法・口訣',
          modalClose: '閉じる',
          contextPillar: (colTitle: string, gz: string, naYin: string) => `本盤【${colTitle}】：${gz} · ${naYin}`,
          contextInPillar: (colTitle: string, gz: string) => `本盤【${colTitle} ${gz}】に配置`,
        }
      : lang === 'zh-CN'
        ? {
            proMode: '专业细盘',
            compactMode: '简洁盘',
            sanHuanToggle: '胎命身',
            rows: {
              pillar: '日期',
              mainStar: '主星',
              stem: '天干',
              branch: '地支',
              hidden: '藏干副星',
              starLuck: '星运',
              selfSeat: '自坐',
              xunKong: '空亡',
              naYin: '纳音',
              shenSha: '神煞',
            },
            transitLabels: { daYun: '大运', liuNian: '流年', liuYue: '流月' },
            noticeTitle: '干支留意（原局 × 当前所选岁运实时联动）',
            stemRel: '天干留意',
            branchHarm: '地支合局',
            branchClash: '地支刑冲破害',
            transitAlert: '岁运重点引动',
            noNotice: '原局及所选岁运平稳，无明显刑冲',
            strengthTitle: '日主旺衰与五行加权能量',
            sameParty: '同党（印比）',
            otherParty: '异党（食伤财官）',
            favorableLabel: '扶抑喜用参考',
            liuNianTitle: '流年（点选代入细盘对比）',
            liuYueTitle: '流月（点选代入细盘，再次点击取消）',
            prevJie: '前节气',
            nextJie: '后节气',
            clickHint: '点击盘中任意柱位、十神、星运、纳音、神煞或干支留意词条，可弹窗查看白话详解与古籍出处',
            modalSourceLabel: '古籍出处与原典',
            modalFormulaLabel: '传统查法 / 口诀',
            modalClose: '关闭',
            contextPillar: (colTitle: string, gz: string, naYin: string) => `本盘【${colTitle}】：${gz} · ${naYin}`,
            contextInPillar: (colTitle: string, gz: string) => `落于本盘【${colTitle} ${gz}】`,
          }
        : {
            proMode: '專業細盤',
            compactMode: '簡潔盤',
            sanHuanToggle: '胎命身',
            rows: {
              pillar: '柱位',
              mainStar: '主星',
              stem: '天干',
              branch: '地支',
              hidden: '藏干副星',
              starLuck: '星運',
              selfSeat: '自坐',
              xunKong: '空亡',
              naYin: '納音',
              shenSha: '神煞',
            },
            transitLabels: { daYun: '大運', liuNian: '流年', liuYue: '流月' },
            noticeTitle: '干支留意（原局 × 當前所選歲運實時連動）',
            stemRel: '天干留意',
            branchHarm: '地支合局',
            branchClash: '地支刑沖破害',
            transitAlert: '歲運重點引動',
            noNotice: '原局與所選歲運平穩，無明顯刑沖',
            strengthTitle: '日主旺衰與五行加權能量',
            sameParty: '同黨（印比）',
            otherParty: '異黨（食傷財官）',
            favorableLabel: '扶抑喜用參考',
            liuNianTitle: '流年（點選代入細盤對照）',
            liuYueTitle: '流月（點選代入細盤，再點一次取消）',
            prevJie: '前節氣',
            nextJie: '後節氣',
            clickHint: '點擊盤中任意柱位、十神、星運、納音、神煞或干支留意詞條，可彈窗查看白話詳解與古籍出處',
            modalSourceLabel: '古籍出處與原典',
            modalFormulaLabel: '傳統查法／口訣',
          modalClose: '關閉',
          contextPillar: (colTitle: string, gz: string, naYin: string) => `本盤【${colTitle}】：${gz} · ${naYin}`,
          contextInPillar: (colTitle: string, gz: string) => `落於本盤【${colTitle} ${gz}】`,
        };

  const quickCardUi =
    lang === 'ja-JP'
      ? {
          kicker: '30秒・白話命格サマリー',
          dmLabel: '日干・旺衰',
          favLabel: 'バランス喜用',
          luckLabel: '現在の大運・流年',
          unknownCol: '時刻未定',
          dstTag: '中国夏時間(-60m)補正済',
          scopeBtn: '算出基準',
        }
      : lang === 'zh-CN'
        ? {
            kicker: '30 秒白话命格速览',
            dmLabel: '日主与旺衰',
            favLabel: '扶抑喜用参考',
            luckLabel: '当下大运与流年',
            unknownCol: '时辰未知',
            dstTag: '已扣减历史夏令时 -60m',
            scopeBtn: '计算口径',
          }
        : {
            kicker: '30 秒白話命格速覽',
            dmLabel: '日主與旺衰',
            favLabel: '扶抑喜用參考',
            luckLabel: '當下大運與流年',
            unknownCol: '時辰未知',
            dstTag: '已扣減歷史夏令時 -60m',
            scopeBtn: '計算口徑',
          };

  const termBtnClass =
    'cursor-pointer underline decoration-dotted decoration-[#CFC7BA] underline-offset-4 hover:text-[#B25749] hover:decoration-[#B25749] transition-colors focus:outline-none focus-visible:text-[#B25749]';

  // Assemble live matrix columns: 4 Natal + optional 3 SanHuan + live DaYun / LiuNian / LiuYue
  const matrixColumns = useMemo<MatrixColumn[]>(() => {
    const cols: MatrixColumn[] = bazi.pillars.map((p, idx) => {
      if (unknownTime && idx === 3) {
        return {
          key: 'natal-3-unknown',
          title: t.bazi.pillars[idx],
          subLabel: quickCardUi.unknownCol,
          tenGod: '—',
          gan: '？',
          zhi: '？',
          ganElement: 'earth',
          zhiElement: 'earth',
          hiddenStems: [],
          lifeStage: '—',
          selfSeat: '—',
          xunKong: '—',
          naYin: '—',
          shenSha: [],
          kind: 'natal',
        };
      }
      return {
        key: `natal-${idx}`,
        title: t.bazi.pillars[idx],
        tenGod: p.tenGod,
        gan: p.gan,
        zhi: p.zhi,
        ganElement: p.ganElement,
        zhiElement: p.zhiElement,
        hiddenStems: p.hiddenStems,
        lifeStage: p.lifeStage,
        selfSeat: p.selfSeat,
        xunKong: p.xunKong,
        naYin: p.naYin,
        shenSha: p.pillarShenSha,
        kind: idx === 2 ? 'day' : 'natal',
      };
    });

    if (showSanHuan && bazi.sanHuan?.length && !unknownTime) {
      bazi.sanHuan.forEach((sh) => {
        cols.push({
          key: `sh-${sh.key}`,
          title: sh.label,
          tenGod: sh.tenGod,
          gan: sh.gan,
          zhi: sh.zhi,
          ganElement: sh.ganElement,
          zhiElement: sh.zhiElement,
          hiddenStems: sh.hiddenStems,
          lifeStage: sh.lifeStage,
          selfSeat: sh.selfSeat,
          xunKong: sh.xunKong,
          naYin: sh.naYin,
          shenSha: sh.pillarShenSha,
          kind: 'sanhuan',
        });
      });
    }

    if (activeDaYun) {
      cols.push({
        key: `dy-${activeDaYun.startYear}`,
        title: ui.transitLabels.daYun,
        subLabel: `${activeDaYun.startAge}–${activeDaYun.startAge + 9}${t.bazi.ageUnit}`,
        tenGod: activeDaYun.tenGod,
        gan: activeDaYun.gan,
        zhi: activeDaYun.zhi,
        ganElement: STEM_ELEMENT[activeDaYun.gan] || 'earth',
        zhiElement: BRANCH_ELEMENT[activeDaYun.zhi] || 'earth',
        hiddenStems: activeDaYun.hiddenStems,
        lifeStage: activeDaYun.lifeStage,
        selfSeat: activeDaYun.selfSeat,
        xunKong: activeDaYun.xunKong,
        naYin: activeDaYun.naYin,
        shenSha: activeDaYun.shenSha,
        kind: 'transit',
      });
    }

    if (activeLiuNian) {
      cols.push({
        key: `ln-${activeLiuNian.year}`,
        title: ui.transitLabels.liuNian,
        subLabel: `${activeLiuNian.year} · ${activeLiuNian.age}${t.bazi.ageUnit}`,
        tenGod: activeLiuNian.tenGod,
        gan: activeLiuNian.gan,
        zhi: activeLiuNian.zhi,
        ganElement: STEM_ELEMENT[activeLiuNian.gan] || 'earth',
        zhiElement: BRANCH_ELEMENT[activeLiuNian.zhi] || 'earth',
        hiddenStems: activeLiuNian.hiddenStems,
        lifeStage: activeLiuNian.lifeStage,
        selfSeat: activeLiuNian.selfSeat,
        xunKong: activeLiuNian.xunKong,
        naYin: activeLiuNian.naYin,
        shenSha: activeLiuNian.shenSha,
        kind: 'transit',
      });
    }

    if (activeLiuYue) {
      cols.push({
        key: `lm-${activeLiuYue.monthLabel}`,
        title: ui.transitLabels.liuYue,
        subLabel: activeLiuYue.monthLabel,
        tenGod: activeLiuYue.tenGod,
        gan: activeLiuYue.gan,
        zhi: activeLiuYue.zhi,
        ganElement: STEM_ELEMENT[activeLiuYue.gan] || 'earth',
        zhiElement: BRANCH_ELEMENT[activeLiuYue.zhi] || 'earth',
        hiddenStems: activeLiuYue.hiddenStems,
        lifeStage: activeLiuYue.lifeStage,
        selfSeat: activeLiuYue.selfSeat,
        xunKong: activeLiuYue.xunKong,
        naYin: activeLiuYue.naYin,
        shenSha: activeLiuYue.shenSha,
        kind: 'transit',
      });
    }

    return cols;
  }, [bazi.pillars, bazi.sanHuan, showSanHuan, unknownTime, quickCardUi.unknownCol, activeDaYun, activeLiuNian, activeLiuYue, t.bazi.pillars, t.bazi.ageUnit, ui.transitLabels]);

  // Real-time 干支留意 across Natal 4 (or 3 if unknownTime) pillars + active DaYun/LiuNian/LiuYue
  const liveNotices = useMemo(() => {
    const refs: GanZhiColRef[] = bazi.pillars
      .filter((_, idx) => !(unknownTime && idx === 3))
      .map((p, idx) => ({
        label: t.bazi.pillars[idx],
        gan: p.gan,
        zhi: p.zhi,
        isTransit: false,
      }));
    if (activeDaYun) {
      refs.push({ label: ui.transitLabels.daYun, gan: activeDaYun.gan, zhi: activeDaYun.zhi, isTransit: true });
    }
    if (activeLiuNian) {
      refs.push({
        label: `${activeLiuNian.year}${ui.transitLabels.liuNian}`,
        gan: activeLiuNian.gan,
        zhi: activeLiuNian.zhi,
        isTransit: true,
      });
    }
    if (activeLiuYue) {
      refs.push({
        label: `${activeLiuYue.monthLabel}${ui.transitLabels.liuYue}`,
        gan: activeLiuYue.gan,
        zhi: activeLiuYue.zhi,
        isTransit: true,
      });
    }
    return analyzeGanZhiNotices(refs, lang);
  }, [bazi.pillars, activeDaYun, activeLiuNian, activeLiuYue, t.bazi.pillars, ui.transitLabels, lang]);

  return (
    <section className="jade-scroll-card rounded-2xl p-5 sm:p-6 space-y-5 print-card">
      {/* Header Row + View Mode Switcher */}
      <div className="flex flex-col gap-3 border-b border-[#E3D8C2] pb-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-baseline gap-2.5">
            <h2 className="text-xl font-serif font-semibold text-[#1A0F33] tracking-wide">
              {t.bazi.sectionTitle}
            </h2>
            <span className="text-xs font-serif font-semibold text-[#D9483B]">
              {bazi.solarTerms.genderLabel}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {viewMode === 'pro' && (
              <button
                type="button"
                onClick={() => setShowSanHuan((v) => !v)}
                className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  showSanHuan
                    ? 'bg-[#3B1973] text-[#FAF7F2] border-[#3B1973]'
                    : 'bg-[#F1ECE1] text-[#4A3E66] border-[#DFD4BE] hover:border-[#3B1973] hover:text-[#3B1973]'
                }`}
              >
                {showSanHuan ? '✓ ' : '+ '}
                {ui.sanHuanToggle}
              </button>
            )}

            <div className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-[#F1ECE1] border border-[#DFD4BE]">
              <button
                type="button"
                onClick={() => setViewMode('pro')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === 'pro'
                    ? 'bg-[#3B1973] text-[#FAF7F2] shadow-2xs'
                    : 'text-[#4A3E66] hover:text-[#1A0F33]'
                }`}
              >
                {ui.proMode}
              </button>
              <button
                type="button"
                onClick={() => setViewMode('compact')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === 'compact'
                    ? 'bg-[#3B1973] text-[#FAF7F2] shadow-2xs'
                    : 'text-[#4A3E66] hover:text-[#1A0F33]'
                }`}
              >
                {ui.compactMode}
              </button>
            </div>
          </div>
        </div>

        {/* Unboxed Astronomical Metadata Strip (Lunar · True Solar · Start Yun · Solar Terms · Rules) */}
        <div className="text-[11px] text-[#6A655D] font-mono tabular-nums flex flex-wrap items-center gap-x-2.5 gap-y-1 leading-relaxed">
          <span className="font-sans text-[#4A463F]">{lunarDateText}</span>
          <span aria-hidden="true" className="text-[#CFC7BA]">·</span>
          <span>
            {unknownTime
              ? quickCardUi.unknownCol
              : `${t.form.trueSolarLabel} ${trueSolar.formatted} (${trueSolar.offsetMinutes >= 0 ? '+' : ''}${trueSolar.offsetMinutes}m)`}
          </span>
          {chart.ruleMeta?.dstDeducted && !unknownTime && (
            <>
              <span aria-hidden="true" className="text-[#CFC7BA]">·</span>
              <span className="font-sans text-[#B25749]">{quickCardUi.dstTag}</span>
            </>
          )}
          <span aria-hidden="true" className="text-[#CFC7BA]">·</span>
          {!unknownTime && <span className="font-sans text-[#4A463F]">{bazi.solarTerms.startYunText}</span>}
          {chart.ruleMeta?.lateZiLabel && !unknownTime && (
            <>
              <span aria-hidden="true" className="text-[#CFC7BA]">·</span>
              <span className="font-sans text-[#8C7A62]">{chart.ruleMeta.lateZiLabel}</span>
            </>
          )}
          {viewMode === 'pro' && (
            <>
              <span aria-hidden="true" className="text-[#CFC7BA]">·</span>
              <span>
                {ui.prevJie} {bazi.solarTerms.prevJie}
              </span>
              <span aria-hidden="true" className="text-[#CFC7BA]">/</span>
              <span>
                {ui.nextJie} {bazi.solarTerms.nextJie}
              </span>
            </>
          )}
        </div>

        {/* 30-Second Plain-Language Overview Card (friendly entry before the dense fine matrix) */}
        <div className="rounded-xl bg-[#F6F3EC]/85 border border-[#E5DFD5] p-3.5 sm:p-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#B25749]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{quickCardUi.kicker}</span>
            </div>
            <span className="text-[10px] text-[#8C847A]">{chart.ruleMeta?.ageSystemLabel}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
            <div className="rounded-lg bg-[#FCFBF8] border border-[#EAE4D9] px-3 py-2">
              <div className="text-[10px] text-[#8C847A]">{quickCardUi.dmLabel}</div>
              <div className="font-serif font-semibold text-[#1E1D1B] mt-0.5">
                <span className={ELEMENT_STYLE[bazi.dayMasterElement].text}>
                  {bazi.dayMaster}{ELEMENT_STYLE[bazi.dayMasterElement].char}
                </span>
                {' · '}
                {bazi.strength.levelLabel}
              </div>
            </div>
            <div className="rounded-lg bg-[#FCFBF8] border border-[#EAE4D9] px-3 py-2">
              <div className="text-[10px] text-[#8C847A]">{quickCardUi.favLabel}</div>
              <div className="font-serif font-semibold text-[#1E1D1B] mt-0.5">
                {bazi.strength.favorableElements.map((el) => ELEMENT_STYLE[el].char).join(' · ')}
                <span className="font-sans font-normal text-[11px] text-[#7C756A] ml-1.5">
                  ({bazi.pillars[2].naYin})
                </span>
              </div>
            </div>
            <div className="rounded-lg bg-[#FCFBF8] border border-[#EAE4D9] px-3 py-2">
              <div className="text-[10px] text-[#8C847A]">{quickCardUi.luckLabel}</div>
              <div className="font-serif font-semibold text-[#1E1D1B] mt-0.5">
                {activeDaYun
                  ? `${activeDaYun.ganZhi} (${activeDaYun.startAge}–${activeDaYun.startAge + 9}${t.bazi.ageUnit})`
                  : '—'}
                {activeLiuNian ? ` · ${activeLiuNian.year} ${activeLiuNian.ganZhi}` : ''}
              </div>
            </div>
          </div>
          <p className="text-xs text-[#4A463F] leading-relaxed pt-0.5">
            {chart.juniorReading.yearlyHint}
          </p>
        </div>

        {/* Quiet 1-line Glossary Affordance Tip */}
        <div className="flex items-center gap-1.5 text-[11px] text-[#8C847A]">
          <BookOpen className="w-3.5 h-3.5 text-[#B25749] shrink-0" />
          <span>{ui.clickHint}</span>
        </div>
      </div>

      {/* ======================== */}
      {/* MODE A: WENZHEN-GRADE PRO FINE CHART IN SONG RICE-PAPER AESTHETIC */}
      {/* ======================== */}
      {viewMode === 'pro' ? (
        <div className="space-y-5">
          {/* Pro Fine Chart Matrix Table */}
          <div className="overflow-x-auto -mx-2 px-2">
            <table className="w-full min-w-[540px] border-collapse text-center">
              <thead>
                <tr className="border-b border-[#E5DFD5]">
                  <th className="py-2 pr-2 text-left text-[11px] font-medium text-[#9A9389] w-[66px] sm:w-[76px]">
                    {ui.rows.pillar}
                  </th>
                  {matrixColumns.map((col) => (
                    <th
                      key={col.key}
                      className={`py-2 px-1.5 text-center font-medium ${
                        col.kind === 'day'
                          ? 'bg-[#FDECE9]/45 text-[#B03126] rounded-t-lg'
                          : col.kind === 'transit'
                            ? 'bg-[#F6F3EC]/80 text-[#7A5B36]'
                            : col.kind === 'sanhuan'
                              ? 'bg-[#F2EFE8]/60 text-[#5C6B73]'
                              : 'text-[#6A655D]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          openTerm(col.title, ui.contextPillar(col.title, `${col.gan}${col.zhi}`, col.naYin))
                        }
                        className={`text-xs font-serif font-semibold ${termBtnClass}`}
                      >
                        {col.title}
                      </button>
                      {col.subLabel && (
                        <div className="text-[10px] font-mono tabular-nums opacity-75 mt-0.5">
                          {col.subLabel}
                        </div>
                      )}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-[#EFEAE1] text-xs">
                {/* 1. Main Star (主星 / 十神) */}
                <tr>
                  <td className="py-2 pr-2 text-left text-[11px] text-[#9A9389] font-medium">
                    <button type="button" onClick={() => openTerm(ui.rows.mainStar)} className={termBtnClass}>
                      {ui.rows.mainStar}
                    </button>
                  </td>
                  {matrixColumns.map((col) => (
                    <td
                      key={col.key}
                      className={`py-2 px-1 font-medium whitespace-nowrap ${
                        col.kind === 'day'
                          ? 'bg-[#FAF5EE] text-[#B03126] font-semibold'
                          : col.kind === 'transit'
                            ? 'bg-[#F9F6F0]/70 text-[#4A463F]'
                            : 'text-[#1E1D1B]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          openTerm(col.tenGod, ui.contextInPillar(col.title, `${col.gan}${col.zhi}`))
                        }
                        className={termBtnClass}
                      >
                        {col.tenGod}
                      </button>
                    </td>
                  ))}
                </tr>

                {/* 2. Heavenly Stem (天干 — Vivid Solid Mineral Color Block) */}
                <tr>
                  <td className="py-2.5 pr-2 text-left text-[11px] text-[#9A9389] font-medium">
                    <button type="button" onClick={() => openTerm(ui.rows.stem)} className={termBtnClass}>
                      {ui.rows.stem}
                    </button>
                  </td>
                  {matrixColumns.map((col) => {
                    const st = ELEMENT_STYLE[col.ganElement];
                    return (
                      <td
                        key={col.key}
                        className={`py-2.5 px-1 ${
                          col.kind === 'day'
                            ? 'bg-[#FAF5EE]'
                            : col.kind === 'transit'
                              ? 'bg-[#F9F6F0]/70'
                              : ''
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            openTerm(ui.rows.stem, `${ui.contextInPillar(col.title, `${col.gan}${col.zhi}`)} · ${col.gan}（${t.bazi.elements[col.ganElement]}）`)
                          }
                          className={`relative mx-auto w-11 h-11 sm:w-12 sm:h-12 rounded-xl ${st.bg} text-[#FCFBF8] shadow-xs flex items-center justify-center font-serif text-xl sm:text-2xl font-semibold cursor-pointer hover:brightness-105 transition`}
                          title={`${col.gan} · ${t.bazi.elements[col.ganElement]}`}
                        >
                          <span>{col.gan}</span>
                          <span className="absolute top-1 right-1 text-[8px] font-sans opacity-85 leading-none">
                            {st.char}
                          </span>
                        </button>
                      </td>
                    );
                  })}
                </tr>

                {/* 3. Earthly Branch (地支 — Soft Tinted Mineral Color Block) */}
                <tr>
                  <td className="py-2.5 pr-2 text-left text-[11px] text-[#9A9389] font-medium">
                    <button type="button" onClick={() => openTerm(ui.rows.branch)} className={termBtnClass}>
                      {ui.rows.branch}
                    </button>
                  </td>
                  {matrixColumns.map((col) => {
                    const st = ELEMENT_STYLE[col.zhiElement];
                    return (
                      <td
                        key={col.key}
                        className={`py-2.5 px-1 ${
                          col.kind === 'day'
                            ? 'bg-[#FAF5EE]'
                            : col.kind === 'transit'
                              ? 'bg-[#F9F6F0]/70'
                              : ''
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            openTerm(ui.rows.branch, `${ui.contextInPillar(col.title, `${col.gan}${col.zhi}`)} · ${col.zhi}（${t.bazi.elements[col.zhiElement]}）`)
                          }
                          className={`relative mx-auto w-11 h-11 sm:w-12 sm:h-12 rounded-xl ${st.softBg} ${st.text} border-[1.5px] ${st.border} flex items-center justify-center font-serif text-xl sm:text-2xl font-semibold cursor-pointer hover:brightness-95 transition`}
                          title={`${col.zhi} · ${t.bazi.elements[col.zhiElement]}`}
                        >
                          <span>{col.zhi}</span>
                          <span className="absolute top-1 right-1 text-[8px] font-sans font-semibold opacity-80 leading-none">
                            {st.char}
                          </span>
                        </button>
                      </td>
                    );
                  })}
                </tr>

                {/* 4. Hidden Stems + Sub-Stars (藏干 · 副星) */}
                <tr>
                  <td className="py-2.5 pr-2 text-left text-[11px] text-[#9A9389] font-medium align-top">
                    <button type="button" onClick={() => openTerm(ui.rows.hidden)} className={termBtnClass}>
                      {ui.rows.hidden}
                    </button>
                  </td>
                  {matrixColumns.map((col) => (
                    <td
                      key={col.key}
                      className={`py-2 px-1 align-top ${
                        col.kind === 'day'
                          ? 'bg-[#FAF5EE]'
                          : col.kind === 'transit'
                            ? 'bg-[#F9F6F0]/70'
                            : ''
                      }`}
                    >
                      <div className="flex flex-col items-center gap-0.5 leading-tight">
                        {col.hiddenStems.map((h, i) => {
                          const el = STEM_ELEMENT[h.gan] || 'earth';
                          return (
                            <button
                              key={i}
                              type="button"
                              onClick={() =>
                                openTerm(
                                  h.tenGod,
                                  `${ui.contextInPillar(col.title, `${col.gan}${col.zhi}`)} · ${lang === 'ja-JP' ? '蔵干' : lang === 'zh-CN' ? '藏干' : '藏干'} ${h.gan}（${h.tenGod}）`
                                )
                              }
                              className="text-[11px] whitespace-nowrap cursor-pointer hover:text-[#B25749] transition-colors"
                            >
                              <span className={`font-semibold ${ELEMENT_STYLE[el].text}`}>{h.gan}</span>{' '}
                              <span className="text-[#6A655D] text-[10px] underline decoration-dotted decoration-[#D5CEC2] underline-offset-2 hover:text-[#B25749]">
                                {h.tenGod}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </td>
                  ))}
                </tr>

                {/* 5. Star Luck (星運 — Day Master 12 Life Stages) */}
                <tr>
                  <td className="py-1.5 pr-2 text-left text-[11px] text-[#9A9389] font-medium">
                    <button type="button" onClick={() => openTerm(ui.rows.starLuck)} className={termBtnClass}>
                      {ui.rows.starLuck}
                    </button>
                  </td>
                  {matrixColumns.map((col) => (
                    <td
                      key={col.key}
                      className={`py-1.5 px-1 text-[11px] text-[#3F3C36] ${
                        col.kind === 'day'
                          ? 'bg-[#FAF5EE] font-medium'
                          : col.kind === 'transit'
                            ? 'bg-[#F9F6F0]/70'
                            : ''
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          openTerm(col.lifeStage, `${ui.contextInPillar(col.title, `${col.gan}${col.zhi}`)} · ${ui.rows.starLuck}`)
                        }
                        className={termBtnClass}
                      >
                        {col.lifeStage}
                      </button>
                    </td>
                  ))}
                </tr>

                {/* 6. Self Seat (自坐 — Pillar Stem on Pillar Branch) */}
                <tr>
                  <td className="py-1.5 pr-2 text-left text-[11px] text-[#9A9389] font-medium">
                    <button type="button" onClick={() => openTerm(ui.rows.selfSeat)} className={termBtnClass}>
                      {ui.rows.selfSeat}
                    </button>
                  </td>
                  {matrixColumns.map((col) => (
                    <td
                      key={col.key}
                      className={`py-1.5 px-1 text-[11px] text-[#6A655D] ${
                        col.kind === 'day'
                          ? 'bg-[#FAF5EE]'
                          : col.kind === 'transit'
                            ? 'bg-[#F9F6F0]/70'
                            : ''
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          openTerm(col.selfSeat, `${ui.contextInPillar(col.title, `${col.gan}${col.zhi}`)} · ${ui.rows.selfSeat}`)
                        }
                        className={termBtnClass}
                      >
                        {col.selfSeat}
                      </button>
                    </td>
                  ))}
                </tr>

                {/* 7. XunKong (空亡) */}
                <tr>
                  <td className="py-1.5 pr-2 text-left text-[11px] text-[#9A9389] font-medium">
                    <button type="button" onClick={() => openTerm(ui.rows.xunKong)} className={termBtnClass}>
                      {ui.rows.xunKong}
                    </button>
                  </td>
                  {matrixColumns.map((col) => (
                    <td
                      key={col.key}
                      className={`py-1.5 px-1 text-[11px] font-mono text-[#7C756A] ${
                        col.kind === 'day'
                          ? 'bg-[#FAF5EE]'
                          : col.kind === 'transit'
                            ? 'bg-[#F9F6F0]/70'
                            : ''
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          openTerm(col.xunKong, ui.contextInPillar(col.title, `${col.gan}${col.zhi}`))
                        }
                        className={termBtnClass}
                      >
                        {col.xunKong}
                      </button>
                    </td>
                  ))}
                </tr>

                {/* 8. NaYin (納音) */}
                <tr>
                  <td className="py-1.5 pr-2 text-left text-[11px] text-[#9A9389] font-medium">
                    <button type="button" onClick={() => openTerm(ui.rows.naYin)} className={termBtnClass}>
                      {ui.rows.naYin}
                    </button>
                  </td>
                  {matrixColumns.map((col) => (
                    <td
                      key={col.key}
                      className={`py-1.5 px-1 text-[11px] text-[#5C564E] whitespace-nowrap ${
                        col.kind === 'day'
                          ? 'bg-[#FAF5EE]'
                          : col.kind === 'transit'
                            ? 'bg-[#F9F6F0]/70'
                            : ''
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          openTerm(col.naYin, ui.contextInPillar(col.title, `${col.gan}${col.zhi}`))
                        }
                        className={termBtnClass}
                      >
                        {col.naYin}
                      </button>
                    </td>
                  ))}
                </tr>

                {/* 9. Per-Pillar ShenSha (逐柱神煞) */}
                <tr>
                  <td className="py-2 pr-2 text-left text-[11px] text-[#9A9389] font-medium align-top">
                    <button type="button" onClick={() => openTerm(ui.rows.shenSha)} className={termBtnClass}>
                      {ui.rows.shenSha}
                    </button>
                  </td>
                  {matrixColumns.map((col) => {
                    const isExpanded = Boolean(expandedShenShaCols[col.key]);
                    const visibleStars = isExpanded ? col.shenSha : col.shenSha.slice(0, 5);
                    const hiddenCount = Math.max(0, col.shenSha.length - 5);
                    return (
                      <td
                        key={col.key}
                        className={`py-2 px-1 align-top ${
                          col.kind === 'day'
                            ? 'bg-[#FAF5EE] rounded-b-lg'
                            : col.kind === 'transit'
                              ? 'bg-[#F9F6F0]/70'
                              : ''
                        }`}
                      >
                        <div className="flex flex-col items-center gap-0.5 text-[10px] leading-snug text-[#5C564E]">
                          {visibleStars.length > 0 ? (
                            <>
                              {visibleStars.map((ss) => (
                                <button
                                  key={ss}
                                  type="button"
                                  onClick={() =>
                                    openTerm(ss, ui.contextInPillar(col.title, `${col.gan}${col.zhi}`))
                                  }
                                  className={`whitespace-nowrap ${termBtnClass}`}
                                >
                                  {ss}
                                </button>
                              ))}
                              {hiddenCount > 0 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedShenShaCols((prev) => ({
                                      ...prev,
                                      [col.key]: !prev[col.key],
                                    }))
                                  }
                                  className="mt-0.5 text-[10px] font-mono tabular-nums text-[#B25749] hover:text-[#8E3F33] cursor-pointer transition-colors"
                                >
                                  {isExpanded
                                    ? lang === 'ja-JP'
                                      ? '閉じる'
                                      : '收起'
                                    : `+${hiddenCount}`}
                                </button>
                              )}
                            </>
                          ) : (
                            <span className="text-[#C7C0B5]">—</span>
                          )}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              </tbody>
            </table>
          </div>

          {/* Live 干支留意 (Real-Time Natal + Selected Transit Relations) */}
          <div className="rounded-xl bg-[#F6F3EC]/70 border border-[#E5DFD5] p-4 space-y-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-serif font-semibold text-[#1E1D1B]">{ui.noticeTitle}</span>
              <span className="text-[11px] font-mono tabular-nums text-[#8C7A62]">
                {[
                  activeDaYun ? `${ui.transitLabels.daYun} ${activeDaYun.ganZhi}` : null,
                  activeLiuNian ? `${activeLiuNian.year} ${activeLiuNian.ganZhi}` : null,
                  activeLiuYue ? `${activeLiuYue.monthLabel} ${activeLiuYue.ganZhi}` : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            </div>

            {liveNotices.transitAlerts.length > 0 && (
              <div className="text-[#B03126] font-medium leading-relaxed flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                <span className="text-[11px] text-[#9A4B3F] mr-1">{ui.transitAlert}：</span>
                {liveNotices.transitAlerts.map((item, idx) => (
                  <React.Fragment key={`${item}-${idx}`}>
                    {idx > 0 && <span className="text-[#D4A69E]" aria-hidden="true">·</span>}
                    <button
                      type="button"
                      onClick={() => openTerm(item, ui.transitAlert)}
                      className="cursor-pointer underline decoration-dotted decoration-[#D4A69E] underline-offset-4 hover:text-[#7E1F17] transition-colors text-left"
                    >
                      {item}
                    </button>
                  </React.Fragment>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 pt-1 border-t border-[#E8E2D7] leading-relaxed">
              <div>
                <span className="text-[11px] text-[#8C847A] block mb-0.5">{ui.stemRel}</span>
                <div className="text-[#1E1D1B] flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                  {liveNotices.stemRelations.length > 0 ? (
                    liveNotices.stemRelations.map((item, idx) => (
                      <React.Fragment key={`${item}-${idx}`}>
                        {idx > 0 && <span className="text-[#CFC7BA]" aria-hidden="true">·</span>}
                        <button
                          type="button"
                          onClick={() => openTerm(item, ui.stemRel)}
                          className={`${termBtnClass} text-left`}
                        >
                          {item}
                        </button>
                      </React.Fragment>
                    ))
                  ) : (
                    <span>—</span>
                  )}
                </div>
              </div>
              <div>
                <span className="text-[11px] text-[#8C847A] block mb-0.5">{ui.branchHarm}</span>
                <div className="text-[#1F6547] flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                  {liveNotices.branchHarmonies.length > 0 ? (
                    liveNotices.branchHarmonies.map((item, idx) => (
                      <React.Fragment key={`${item}-${idx}`}>
                        {idx > 0 && <span className="text-[#A8C8B8]" aria-hidden="true">·</span>}
                        <button
                          type="button"
                          onClick={() => openTerm(item, ui.branchHarm)}
                          className="cursor-pointer underline decoration-dotted decoration-[#9EC2B1] underline-offset-4 hover:text-[#144732] transition-colors text-left"
                        >
                          {item}
                        </button>
                      </React.Fragment>
                    ))
                  ) : (
                    <span>—</span>
                  )}
                </div>
              </div>
              <div>
                <span className="text-[11px] text-[#8C847A] block mb-0.5">{ui.branchClash}</span>
                <div className="text-[#9E5232] flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                  {liveNotices.branchClashes.length > 0 ? (
                    liveNotices.branchClashes.map((item, idx) => (
                      <React.Fragment key={`${item}-${idx}`}>
                        {idx > 0 && <span className="text-[#D4B5A5]" aria-hidden="true">·</span>}
                        <button
                          type="button"
                          onClick={() => openTerm(item, ui.branchClash)}
                          className="cursor-pointer underline decoration-dotted decoration-[#CFA896] underline-offset-4 hover:text-[#6E351D] transition-colors text-left"
                        >
                          {item}
                        </button>
                      </React.Fragment>
                    ))
                  ) : (
                    <span>{ui.noNotice}</span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* 3-Tier Interactive DaYun → LiuNian → LiuYue Timeline (Signature Wenzhen UX) */}
          <div className="space-y-4 pt-2 border-t border-[#EDE8DF]">
            {/* Tier 1: 十年大運 */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => openTerm(ui.transitLabels.daYun, bazi.solarTerms.startYunText)}
                  className={`font-medium text-[#1E1D1B] ${termBtnClass}`}
                >
                  {t.bazi.dayunTitle}
                </button>
                <span className="text-[11px] text-[#8C847A]">
                  {bazi.solarTerms.startYunText} · {chart.ruleMeta?.ageSystemLabel}
                </span>
              </div>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {bazi.daYun.map((dy, i) => {
                  const isSelected = i === selectedDaYunIdx;
                  const gEl = STEM_ELEMENT[dy.gan] || 'earth';
                  const zEl = BRANCH_ELEMENT[dy.zhi] || 'earth';
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => {
                        setSelectedDaYunIdx(i);
                        setSelectedLiuNianYear(dy.liuNian[0]?.year ?? null);
                        setSelectedLiuYueIdx(null);
                      }}
                      className={`shrink-0 px-3 py-2 rounded-xl border text-center min-w-[76px] transition-all ${
                        isSelected
                          ? 'border-[#C83E32] bg-[#FDECE9]/55 shadow-2xs'
                          : 'border-[#E5DFD5] bg-[#F6F3EC]/50 hover:border-[#C7B9A5]'
                      }`}
                    >
                      <div className="text-[10px] text-[#7C756A] truncate">{dy.tenGod}</div>
                      <div className="font-serif text-base font-semibold tracking-wide my-0.5">
                        <span className={ELEMENT_STYLE[gEl].text}>{dy.gan}</span>
                        <span className={ELEMENT_STYLE[zEl].text}>{dy.zhi}</span>
                      </div>
                      <div className="text-[10px] font-mono tabular-nums text-[#4A463F]">
                        {dy.startYear}
                      </div>
                      <div className="text-[10px] font-mono tabular-nums text-[#9A9389]">
                        {dy.startAge}
                        {t.bazi.ageUnit}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Tier 2: 流年 (10 Years inside Selected DaYun) */}
            {activeDaYun && activeDaYun.liuNian.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-medium text-[#6A655D]">
                  <button
                    type="button"
                    onClick={() =>
                      openTerm(
                        ui.transitLabels.liuNian,
                        `${activeDaYun.ganZhi} ${ui.transitLabels.daYun}（${activeDaYun.startYear}–${activeDaYun.endYear}）`
                      )
                    }
                    className={termBtnClass}
                  >
                    {ui.liuNianTitle}（{activeDaYun.startYear}–{activeDaYun.endYear}）
                  </button>
                </div>
                <div className="flex gap-1.5 overflow-x-auto pb-1">
                  {activeDaYun.liuNian.map((ln) => {
                    const isSelected = ln.year === selectedLiuNianYear;
                    const gEl = STEM_ELEMENT[ln.gan] || 'earth';
                    const zEl = BRANCH_ELEMENT[ln.zhi] || 'earth';
                    return (
                      <button
                        key={ln.year}
                        type="button"
                        onClick={() => {
                          if (isSelected) {
                            setSelectedLiuNianYear(null);
                            setSelectedLiuYueIdx(null);
                          } else {
                            setSelectedLiuNianYear(ln.year);
                            setSelectedLiuYueIdx(null);
                          }
                        }}
                        className={`shrink-0 px-2.5 py-1.5 rounded-lg border text-center min-w-[64px] transition-all ${
                          isSelected
                            ? 'border-[#9E6A32] bg-[#F6ECDF] shadow-2xs'
                            : 'border-[#E8E2D7] bg-[#FCFBF8] hover:border-[#C7B9A5]'
                        }`}
                      >
                        <div className="text-[10px] font-mono tabular-nums text-[#6A655D]">{ln.year}</div>
                        <div className="font-serif text-sm font-semibold my-0.5">
                          <span className={ELEMENT_STYLE[gEl].text}>{ln.gan}</span>
                          <span className={ELEMENT_STYLE[zEl].text}>{ln.zhi}</span>
                        </div>
                        <div className="text-[9px] text-[#8C847A] truncate">
                          {ln.tenGod} · {ln.age}
                          {t.bazi.ageUnit}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Tier 3: 流月 (12 Solar-Term Months inside Selected LiuNian) */}
            {activeLiuNian && activeLiuNian.liuYue.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-medium text-[#6A655D]">
                  <button
                    type="button"
                    onClick={() =>
                      openTerm(
                        ui.transitLabels.liuYue,
                        `${activeLiuNian.year} ${activeLiuNian.ganZhi}`
                      )
                    }
                    className={termBtnClass}
                  >
                    {ui.liuYueTitle}（{activeLiuNian.year} {activeLiuNian.ganZhi}）
                  </button>
                </div>
                <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-12 gap-1.5">
                  {activeLiuNian.liuYue.map((lm, mIdx) => {
                    const isSelected = selectedLiuYueIdx === mIdx;
                    const gEl = STEM_ELEMENT[lm.gan] || 'earth';
                    const zEl = BRANCH_ELEMENT[lm.zhi] || 'earth';
                    return (
                      <button
                        key={mIdx}
                        type="button"
                        onClick={() => setSelectedLiuYueIdx(isSelected ? null : mIdx)}
                        className={`px-1.5 py-1.5 rounded-lg border text-center transition-all ${
                          isSelected
                            ? 'border-[#2E7D5B] bg-[#E3F3EB] shadow-2xs'
                            : 'border-[#EBE5DA] bg-[#FCFBF8] hover:border-[#C7B9A5]'
                        }`}
                      >
                        <div className="text-[10px] text-[#7C756A] truncate">
                          {lm.monthLabel}
                          <span className="text-[9px] opacity-75 ml-0.5">{lm.jieQiHint}</span>
                        </div>
                        <div className="font-serif text-sm font-semibold my-0.5">
                          <span className={ELEMENT_STYLE[gEl].text}>{lm.gan}</span>
                          <span className={ELEMENT_STYLE[zEl].text}>{lm.zhi}</span>
                        </div>
                        <div className="text-[9px] text-[#8C847A] truncate">{lm.tenGod}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* ======================== */
        /* MODE B: COMPACT 4-PILLAR SNAPSHOT */
        /* ======================== */
        <div className={`grid ${unknownTime ? 'grid-cols-3' : 'grid-cols-4'} gap-2.5 sm:gap-3.5`}>
          {bazi.pillars.slice(0, unknownTime ? 3 : 4).map((pillar, idx) => {
            const ganStyle = ELEMENT_STYLE[pillar.ganElement];
            const zhiStyle = ELEMENT_STYLE[pillar.zhiElement];
            const isDay = idx === 2;
            return (
              <div
                key={idx}
                className={`rounded-xl border transition-colors overflow-hidden ${
                  isDay
                    ? 'border-[#C83E32]/70 bg-[#FAF6F0] shadow-[0_6px_18px_-12px_rgba(200,62,50,0.28)]'
                    : 'border-[#E2DACD] bg-[#FCFBF8]'
                }`}
              >
                <div
                  className={`px-2 py-2 text-center border-b ${
                    isDay
                      ? 'border-[#C83E32]/25 bg-[#FDECE9]/55'
                      : 'border-[#EDE8DF] bg-[#F6F3EC]/75'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() =>
                      openTerm(
                        t.bazi.pillars[idx],
                        ui.contextPillar(t.bazi.pillars[idx], `${pillar.gan}${pillar.zhi}`, pillar.naYin)
                      )
                    }
                    className={`block mx-auto text-[11px] ${termBtnClass} ${isDay ? 'text-[#B03126] font-medium' : 'text-[#6A655D]'}`}
                  >
                    {t.bazi.pillars[idx]}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      openTerm(pillar.tenGod, ui.contextInPillar(t.bazi.pillars[idx], `${pillar.gan}${pillar.zhi}`))
                    }
                    className={`block mx-auto text-xs font-semibold mt-0.5 truncate ${termBtnClass} ${isDay ? 'text-[#B03126]' : 'text-[#1E1D1B]'}`}
                  >
                    {pillar.tenGod}
                  </button>
                </div>

                <div className="p-2.5 sm:p-3 flex flex-col items-center gap-2.5">
                  <div
                    className={`relative w-12 h-12 sm:w-14 sm:h-14 rounded-xl ${ganStyle.bg} text-[#FCFBF8] shadow-xs flex items-center justify-center font-serif text-2xl sm:text-[26px] font-semibold`}
                    title={`${pillar.gan} · ${t.bazi.elements[pillar.ganElement]}`}
                  >
                    <span>{pillar.gan}</span>
                    <span className="absolute top-1 right-1.5 text-[9px] font-sans font-medium opacity-85 leading-none">
                      {ganStyle.char}
                    </span>
                  </div>

                  <div
                    className={`relative w-12 h-12 sm:w-14 sm:h-14 rounded-xl ${zhiStyle.softBg} ${zhiStyle.text} border-[1.5px] ${zhiStyle.border} flex items-center justify-center font-serif text-2xl sm:text-[26px] font-semibold`}
                    title={`${pillar.zhi} · ${t.bazi.elements[pillar.zhiElement]}`}
                  >
                    <span>{pillar.zhi}</span>
                    <span className="absolute top-1 right-1.5 text-[9px] font-sans font-semibold opacity-80 leading-none">
                      {zhiStyle.char}
                    </span>
                  </div>
                </div>

                <div className="px-1.5 pb-2.5 pt-1.5 text-center border-t border-[#EDE8DF]/80 space-y-1">
                  <div
                    className="flex items-center justify-center gap-1.5 text-[11px] font-semibold"
                    title={pillar.hiddenStems.map((h) => `${h.gan}${h.tenGod}`).join(' ')}
                  >
                    {pillar.hiddenStems.map((h, hIdx) => {
                      const hEl = STEM_ELEMENT[h.gan] || 'earth';
                      return (
                        <button
                          key={hIdx}
                          type="button"
                          onClick={() =>
                            openTerm(
                              h.tenGod,
                              `${ui.contextInPillar(t.bazi.pillars[idx], `${pillar.gan}${pillar.zhi}`)} · 藏干 ${h.gan}（${h.tenGod}）`
                            )
                          }
                          className={`${ELEMENT_STYLE[hEl].text} cursor-pointer hover:underline`}
                        >
                          {h.gan}
                        </button>
                      );
                    })}
                  </div>
                  <div className="text-[10px] text-[#8C847A] flex items-center justify-center gap-1 truncate">
                    <button
                      type="button"
                      onClick={() =>
                        openTerm(pillar.lifeStage, ui.contextInPillar(t.bazi.pillars[idx], `${pillar.gan}${pillar.zhi}`))
                      }
                      className={termBtnClass}
                    >
                      {pillar.lifeStage}
                    </button>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={() =>
                        openTerm(pillar.naYin, ui.contextInPillar(t.bazi.pillars[idx], `${pillar.gan}${pillar.zhi}`))
                      }
                      className={termBtnClass}
                    >
                      {pillar.naYin}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Day Master Strength & Weighted Five-Element Balance + TiaoHou Reference */}
      <div className="space-y-3 pt-3 border-t border-[#EDE8DF]">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="inline-flex items-center gap-2">
            <span className="font-medium text-[#1E1D1B]">{ui.strengthTitle}</span>
            <button
              type="button"
              onClick={() => setShowStrengthScope((v) => !v)}
              className="inline-flex items-center gap-1 text-[11px] text-[#8C7A62] hover:text-[#B25749] transition-colors cursor-pointer"
              aria-expanded={showStrengthScope}
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>{quickCardUi.scopeBtn}</span>
            </button>
          </div>
          <span className="text-[#6A655D] tabular-nums">
            {t.bazi.dayMaster}{' '}
            <strong className={ELEMENT_STYLE[bazi.dayMasterElement].text}>
              {bazi.dayMaster}({ELEMENT_STYLE[bazi.dayMasterElement].char})
            </strong>{' '}
            · <strong className="text-[#1E1D1B]">{bazi.strength.levelLabel}</strong> · {t.bazi.xunKong}{' '}
            {bazi.xunKong}
          </span>
        </div>

        {showStrengthScope && (
          <div className="rounded-lg bg-[#F6F3EC] border border-[#E5DFD5] px-3 py-2 text-[11px] text-[#5C564E] leading-relaxed">
            {bazi.strength.scopeNote}
          </div>
        )}

        {bazi.strength.extremeHint && (
          <div className="rounded-lg bg-[#FAF4EA] border border-[#E6D5BC] px-3 py-2 text-[11px] text-[#7A542A] leading-relaxed">
            {bazi.strength.extremeHint}
          </div>
        )}

        {/* Same-Party vs Other-Party Dual Bar */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px] tabular-nums text-[#5C564E]">
            <span>
              {ui.sameParty} <strong>{bazi.strength.samePartyPct}%</strong>
            </span>
            <span>
              {ui.otherParty} <strong>{bazi.strength.otherPartyPct}%</strong>
            </span>
          </div>
          <div className="h-2 w-full rounded-full overflow-hidden flex bg-[#EDE8DF]">
            <div
              className="h-full bg-[#B25749] transition-all duration-300"
              style={{ width: `${bazi.strength.samePartyPct}%` }}
            />
            <div
              className="h-full bg-[#4E657C] transition-all duration-300"
              style={{ width: `${bazi.strength.otherPartyPct}%` }}
            />
          </div>
        </div>

        {/* Five Elements Weighted Distribution Bar */}
        <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-[#EDE8DF] shadow-inner">
          {ELEMENT_ORDER.map((el) => {
            const pct = bazi.strength.weightedScores[el];
            if (pct <= 0) return null;
            return (
              <div
                key={el}
                style={{ width: `${pct}%`, backgroundColor: ELEMENT_STYLE[el].bar }}
                title={`${t.bazi.elements[el]} ${pct}%`}
                className="h-full transition-all duration-300"
              />
            );
          })}
        </div>

        <div className="grid grid-cols-5 gap-1.5 text-center">
          {ELEMENT_ORDER.map((el) => {
            const st = ELEMENT_STYLE[el];
            const count = bazi.elementCounts[el];
            const weightPct = bazi.strength.weightedScores[el];
            return (
              <div
                key={el}
                className={`rounded-lg py-1.5 px-1 border ${
                  count > 0 ? `${st.softBg} ${st.border}` : 'bg-[#F6F3EC]/70 border-[#EAE4D9] opacity-65'
                } text-[11px] tabular-nums flex flex-col items-center justify-center`}
              >
                <div className="flex items-center gap-1">
                  <span className={`font-semibold ${st.text}`}>{st.char}</span>
                  <span className="font-mono font-semibold text-[#1E1D1B]">{count}</span>
                </div>
                <span className="text-[10px] font-mono text-[#7C756A]">{weightPct}%</span>
              </div>
            );
          })}
        </div>

        <div className="text-[11px] text-[#5C564E] flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5 leading-relaxed">
          <span>
            <strong className="text-[#1E1D1B]">{ui.favorableLabel}：</strong>
            {bazi.strength.favorableElements.map((el, i) => (
              <React.Fragment key={el}>
                {i > 0 && ' · '}
                <span className={`font-semibold ${ELEMENT_STYLE[el].text}`}>
                  {ELEMENT_STYLE[el].char}
                </span>
              </React.Fragment>
            ))}
          </span>
          <span className="text-[#CFC7BA]" aria-hidden="true">·</span>
          <span>{bazi.strength.tiaoHouHint}</span>
        </div>
      </div>

      {/* Full-Chart Classical ShenSha Holographic Atlas (120+ Stars Engine) */}
      {shenShaFull.length > 0 && (
        <div className="pt-4 border-t border-[#EDE8DF] space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="space-y-0.5">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-serif font-semibold text-[#1E1D1B]">
                  {lang === 'ja-JP'
                    ? `全盤神煞ホログラム譜（収録 ${shenShaCatalogTotal} 星煞）`
                    : lang === 'zh-CN'
                      ? `全盘神煞全息谱（收录 ${shenShaCatalogTotal} 星煞）`
                      : `全盤神煞全息譜（收錄 ${shenShaCatalogTotal} 星煞）`}
                </span>
                <span className="text-[#CFC7BA]" aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-[11px] text-[#7C756A]">
                  {lang === 'ja-JP'
                    ? `本盤検出 ${shenShaFull.length} 星`
                    : lang === 'zh-CN'
                      ? `本盘命见 ${shenShaFull.length} 星`
                      : `本盤命見 ${shenShaFull.length} 星`}
                </span>
                {stackedShenShaCount > 0 && (
                  <>
                    <span className="text-[#CFC7BA]" aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums text-[11px] text-[#B25749] font-medium">
                      {lang === 'ja-JP'
                        ? `重畳星煞 ${stackedShenShaCount} 種`
                        : lang === 'zh-CN'
                          ? `含重叠星煞 ${stackedShenShaCount} 项`
                          : `含重疊星煞 ${stackedShenShaCount} 項`}
                    </span>
                  </>
                )}
              </div>
              <p className="text-[11px] text-[#7C756A]">
                {lang === 'ja-JP'
                  ? '《三命通会》《淵海子平》等の典籍查法に基づき四柱全体を走査。星名クリックで白話解説と查法口訣を表示。'
                  : lang === 'zh-CN'
                    ? '按《三命通会》《渊海子平》古籍查法遍历四柱，点击任意神煞可查看白话详解与传统口诀。'
                    : '按《三命通會》《淵海子平》古籍查法遍歷四柱，點擊任意神煞可查看白話詳解與傳統口訣。'}
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setCatalogSearch('');
                setCatalogFilter('all');
                setShowFullShenShaCatalog(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8D0C3] bg-[#F7F4ED] hover:border-[#B25749] hover:text-[#B25749] text-[11px] font-medium text-[#3F3C36] transition-colors cursor-pointer shrink-0"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#B25749]" />
              <span>
                {lang === 'ja-JP'
                  ? `${shenShaCatalogTotal} 神煞典籍一覧`
                  : lang === 'zh-CN'
                    ? `查阅 ${shenShaCatalogTotal} 神煞典籍总览`
                    : `查閱 ${shenShaCatalogTotal} 神煞典籍總覽`}
              </span>
            </button>
          </div>

          {/* Category Filter Bar */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-b border-[#EDE8DF] pb-2 text-xs">
            {(['all', 'noble', 'talent', 'charm', 'special', 'trial'] as const).map((cat) => {
              const count =
                cat === 'all'
                  ? shenShaFull.length
                  : shenShaFull.filter((item) => item.category === cat).length;
              if (cat !== 'all' && count === 0) return null;
              const active = shenShaFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setShenShaFilter(cat)}
                  className={`pb-1 -mb-[9px] border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'border-[#B25749] text-[#1E1D1B] font-semibold'
                      : 'border-transparent text-[#7C756A] hover:text-[#1E1D1B]'
                  }`}
                >
                  <span>{shenShaCategoryLabels[cat]}</span>
                  <span className="ml-1 font-mono tabular-nums text-[10px] text-[#9A9389]">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Detected ShenSha Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2">
            {filteredChartShenSha.map((item) => {
              const isStacked = item.count >= 2;
              const polarityColor =
                item.polarity === 'ji'
                  ? 'text-[#2E7D5B]'
                  : item.polarity === 'sha'
                    ? 'text-[#B25749]'
                    : 'text-[#8C7A62]';
              const polarityChar =
                item.polarity === 'ji'
                  ? '吉'
                  : item.polarity === 'sha'
                    ? lang === 'ja-JP'
                      ? '煞'
                      : '煞'
                    : '中';
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() =>
                    openTerm(
                      item.name,
                      `${
                        lang === 'ja-JP'
                          ? '出現柱位'
                          : lang === 'zh-CN'
                            ? '落柱位置'
                            : '落柱位置'
                      }：${item.pillars.join(' · ')}${isStacked ? (lang === 'ja-JP' ? `（計 ${item.count} 重）` : `（共 ${item.count} 重）`) : ''}`
                    )
                  }
                  className={`text-left rounded-xl border px-3 py-2 transition-colors cursor-pointer group ${
                    isStacked
                      ? 'bg-[#FBF3EC] border-[#DFBFA8] hover:border-[#B25749]'
                      : 'bg-[#F7F4ED]/65 border-[#E7E1D6] hover:border-[#B25749]/60 hover:bg-[#FCFBF8]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-xs font-serif font-semibold text-[#1E1D1B] group-hover:text-[#B25749] transition-colors truncate">
                      {item.name}
                    </span>
                    <div className="flex items-center gap-1 shrink-0 font-mono tabular-nums text-[10px]">
                      {isStacked && (
                        <span className="font-semibold text-[#B25749]">×{item.count}</span>
                      )}
                      <span className={polarityColor}>{polarityChar}</span>
                    </div>
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-1 text-[10px] text-[#7C756A]">
                    <span className="truncate">{item.pillars.join(' · ')}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Searchable 120 Classical ShenSha Encyclopedia Modal */}
      {showFullShenShaCatalog && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="shensha-catalog-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E1D1B]/45 backdrop-blur-[2px]"
          onClick={() => setShowFullShenShaCatalog(false)}
        >
          <div
            className="w-full max-w-3xl max-h-[84vh] flex flex-col rounded-2xl bg-[#FCFBF8] border border-[#DDD5C7] shadow-[0_24px_60px_-20px_rgba(30,29,27,0.38)] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-5 sm:px-6 pt-5 pb-4 border-b border-[#EDE8DF] flex items-start justify-between gap-4 shrink-0">
              <div className="space-y-1">
                <div className="text-[11px] font-medium tracking-[0.14em] text-[#B25749]">
                  {lang === 'ja-JP'
                    ? `四柱推命典籍 · 全 ${shenShaCatalogTotal} 神煞総覧`
                    : lang === 'zh-CN'
                      ? `子平典籍库 · 全 ${shenShaCatalogTotal} 项传统神煞总览`
                      : `子平典籍庫 · 全 ${shenShaCatalogTotal} 項傳統神煞總覽`}
                </div>
                <h3
                  id="shensha-catalog-modal-title"
                  className="text-lg sm:text-xl font-serif font-semibold text-[#1E1D1B]"
                >
                  {lang === 'ja-JP'
                    ? '八字神煞百科（本盤の的中状況を同時表示）'
                    : lang === 'zh-CN'
                      ? '八字神煞全典（同步标注本盘命见星煞）'
                      : '八字神煞全典（同步標註本盤命見星煞）'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowFullShenShaCatalog(false)}
                aria-label={ui.modalClose}
                className="p-1.5 rounded-lg text-[#7C756A] hover:text-[#1E1D1B] hover:bg-[#F2ECE2] transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Search & Category Controls */}
            <div className="px-5 sm:px-6 py-3.5 bg-[#F7F4ED]/70 border-b border-[#EDE8DF] space-y-3 shrink-0">
              <div className="relative">
                <Search className="w-4 h-4 text-[#9A9389] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={catalogSearch}
                  onChange={(e) => setCatalogSearch(e.target.value)}
                  placeholder={
                    lang === 'ja-JP'
                      ? '神煞名・口訣・キーワードで検索（例：華蓋、天乙、三奇、魁罡）'
                      : lang === 'zh-CN'
                        ? '搜索神煞名称、口诀或含义（如：华盖、天乙、三奇、魁罡、桃花）'
                        : '搜尋神煞名稱、口訣或含義（如：華蓋、天乙、三奇、魁罡、桃花）'
                  }
                  className="w-full h-9 pl-9 pr-3 rounded-lg bg-[#FCFBF8] border border-[#DDD5C7] text-xs text-[#1E1D1B] placeholder:text-[#9A9389] focus:outline-none focus:border-[#B25749]"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                  {(['all', 'noble', 'talent', 'charm', 'special', 'trial'] as const).map((cat) => {
                    const active = catalogFilter === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCatalogFilter(cat)}
                        className={`pb-0.5 border-b-2 transition-colors cursor-pointer ${
                          active
                            ? 'border-[#B25749] text-[#1E1D1B] font-semibold'
                            : 'border-transparent text-[#7C756A] hover:text-[#1E1D1B]'
                        }`}
                      >
                        {shenShaCategoryLabels[cat]}
                      </button>
                    );
                  })}
                </div>
                <span className="font-mono tabular-nums text-[11px] text-[#7C756A]">
                  {catalogEntries.length} / {shenShaCatalogTotal}
                </span>
              </div>
            </div>

            {/* Scrollable Catalog List */}
            <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-4 space-y-2.5">
              {catalogEntries.length === 0 ? (
                <div className="py-12 text-center text-xs text-[#7C756A]">
                  {lang === 'ja-JP'
                    ? '一致する神煞が見つかりませんでした'
                    : lang === 'zh-CN'
                      ? '未检索到匹配的神煞条目'
                      : '未檢索到匹配的神煞條目'}
                </div>
              ) : (
                catalogEntries.map(({ meta, loc, hit }) => (
                  <div
                    key={meta.id}
                    className={`rounded-xl border px-4 py-3 space-y-1.5 transition-colors ${
                      hit
                        ? 'bg-[#FBF3EC]/80 border-[#DFBFA8]'
                        : 'bg-[#FCFBF8] border-[#EAE4D9]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-serif font-semibold text-sm text-[#1E1D1B]">
                          {loc.name}
                        </span>
                        <span className="text-[11px] text-[#8C7A62]">
                          {shenShaCategoryLabels[meta.category]}
                        </span>
                        <span className="text-[#CFC7BA]" aria-hidden="true">·</span>
                        <span className="text-[11px] font-serif text-[#7C756A]">
                          {loc.source}
                        </span>
                      </div>

                      {hit ? (
                        <span className="text-[11px] font-medium text-[#B25749] font-mono tabular-nums">
                          {lang === 'ja-JP'
                            ? `本盤的中 · ${hit.pillars.join('·')}${hit.count >= 2 ? ` ×${hit.count}` : ''}`
                            : lang === 'zh-CN'
                              ? `本盘命见 · ${hit.pillars.join('·')}${hit.count >= 2 ? ` ×${hit.count}` : ''}`
                              : `本盤命見 · ${hit.pillars.join('·')}${hit.count >= 2 ? ` ×${hit.count}` : ''}`}
                        </span>
                      ) : (
                        <span className="text-[11px] text-[#ABA396]">
                          {lang === 'ja-JP' ? '本盤未見' : lang === 'zh-CN' ? '本盘未见' : '本盤未見'}
                        </span>
                      )}
                    </div>

                    <p className="text-xs leading-relaxed text-[#4A463F]">{loc.summary}</p>
                    <div className="text-[11px] text-[#7C756A] leading-relaxed">
                      <span className="font-medium text-[#5C564E] mr-1">
                        {lang === 'ja-JP' ? '查法：' : lang === 'zh-CN' ? '查法：' : '查法：'}
                      </span>
                      <span>{loc.formula}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Song-Editorial Term Explanation & Classical Citation Modal */}
      {activeTerm && (() => {
        const matchedSpirit = activeTerm.spiritId ? SPIRIT_MAP[activeTerm.spiritId] : null;
        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="bazi-term-modal-title"
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E1D1B]/40 backdrop-blur-[2px]"
            onClick={() => setActiveTerm(null)}
          >
            <div
              className="w-full max-w-lg rounded-2xl bg-[#FCFBF8] border border-[#DDD5C7] shadow-[0_24px_60px_-20px_rgba(30,29,27,0.35)] overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="px-6 pt-5 pb-4 border-b border-[#EDE8DF] flex items-start justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <div className="text-[11px] font-medium tracking-[0.14em] text-[#B25749]">
                    {activeTerm.category}
                  </div>
                  <h3
                    id="bazi-term-modal-title"
                    className="text-xl sm:text-2xl font-serif font-semibold text-[#1E1D1B] leading-snug"
                  >
                    {activeTerm.title}
                  </h3>
                  {activeTerm.contextNote && (
                    <div className="text-xs text-[#7C756A] pt-0.5">{activeTerm.contextNote}</div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTerm(null)}
                  aria-label={ui.modalClose}
                  className="p-1.5 rounded-lg text-[#7C756A] hover:text-[#1E1D1B] hover:bg-[#F2ECE2] transition-colors shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Body */}
              <div className="px-6 py-5 space-y-4">
                <div className="flex items-start gap-4">
                  <p className="text-sm leading-relaxed text-[#383530] flex-1">
                    {activeTerm.summary}
                  </p>

                  {matchedSpirit && (
                    <div className="shrink-0 w-20 sm:w-24 rounded-xl bg-[#F6F3EC] border border-[#E6DFD3] p-1 text-center">
                      <div className="w-full aspect-[3/4] rounded-lg overflow-hidden bg-[#FAF8F2]">
                        <SpiritCardArtwork
                          spirit={matchedSpirit}
                          alt={matchedSpirit.copy[lang].name}
                        />
                      </div>
                      <div className="text-[10px] font-serif text-[#5C564E] mt-1 truncate">
                        {matchedSpirit.copy[lang].name}
                      </div>
                    </div>
                  )}
                </div>

                {/* Classical Source Citation */}
                <div className="rounded-xl bg-[#F6F3EC]/85 border border-[#E6DFD3] p-4 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#8C7A62]">
                    <BookOpen className="w-3.5 h-3.5 text-[#B25749]" />
                    <span>{ui.modalSourceLabel}</span>
                    <span aria-hidden="true" className="text-[#CFC7BA]">·</span>
                    <span className="text-[#4A463F] font-serif">{activeTerm.classicalSource}</span>
                  </div>
                  {activeTerm.classicalQuote && (
                    <blockquote className="text-[13px] font-serif italic text-[#3F3B35] leading-relaxed pt-0.5">
                      {activeTerm.classicalQuote}
                    </blockquote>
                  )}
                </div>

                {/* Traditional Formula / Lookup Rule */}
                {activeTerm.formula && (
                  <div className="text-xs leading-relaxed text-[#5C564E] border-t border-[#EDE8DF] pt-3">
                    <span className="font-medium text-[#1E1D1B] mr-1.5">
                      {ui.modalFormulaLabel}：
                    </span>
                    <span>{activeTerm.formula}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}
    </section>
  );
}
