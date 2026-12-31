import { boundaryMessage } from '../lib/chartBoundary';
import './bazi-chart.css';
import { ChartJournal } from './ChartJournal';
import { explainLink } from '../lib/pillarLearning';
import type { PillarRelation } from '../lib/baziProCalc';
import { SeasonNote } from './SeasonNote';
import { MangpaiPanel } from './MangpaiPanel';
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

import { ElementMark } from './ElementMark';
import { ELEMENT_ORDER, elementBar, elements } from '../lib/elementVisuals';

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

// Native top layer keeps focus inside the active dialog and restores it on close.
function ChartDialog({ children, titleId, dismiss }: {
  children: React.ReactNode; titleId: string; dismiss: () => void;
}) {
  const ref = React.useRef<HTMLDialogElement>(null);
  React.useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return <dialog ref={ref} aria-labelledby={titleId} className="chart-dialog"
    onCancel={event => { event.preventDefault(); dismiss(); }}
    onClick={event => { if (event.target === event.currentTarget) dismiss(); }}>
    {children}
  </dialog>;
}

export function BaziChartSection({
  chart,
  t,
  lang: langProp,
  journalOwner,
  compactFirst = false,
}: {
  chart: FullChartResult;
  t: UIStrings;
  lang?: Lang;
  journalOwner?: string;
  compactFirst?: boolean;
}) {
  const lang = langProp || inferLangFromStrings(t);
  const { bazi, trueSolar, lunarDateText } = chart;
  const boundary = bazi.solarTerms.boundary && boundaryMessage(bazi.solarTerms.boundary, lang);

  const [viewMode, setViewMode] = useState<'pro' | 'compact'>(() => {
    if (compactFirst) return 'compact';
    try {
      return localStorage.getItem('tokineko.bazi.view') === 'pro' ? 'pro' : 'compact';
    } catch {
      return 'compact';
    }
  });
  function selectView(mode: typeof viewMode) {
    setViewMode(mode);
    if (compactFirst) return;
    try {
      localStorage.setItem('tokineko.bazi.view', mode);
    } catch {
      // The current view still works when storage is unavailable.
    }
  }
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
  const [focus,setFocus] = useState<{key:string;part:'gan'|'zhi'} | null>(null);
  const [activeTerm, setActiveTerm] = useState<TermExplanation | null>(null);
  const [showStrengthScope, setShowStrengthScope] = useState<boolean>(false);
  const [expandedShenShaCols, setExpandedShenShaCols] = useState<Record<string, boolean>>({});
  const [shenShaFilter, setShenShaFilter] = useState<'all' | 'stacked' | ShenShaCategory>('all');
  const [showAllHits, setShowAllHits] = useState(false);
  const [showFullShenShaCatalog, setShowFullShenShaCatalog] = useState<boolean>(false);
  const [catalogSearch, setCatalogSearch] = useState<string>('');
  const [catalogFilter, setCatalogFilter] = useState<'all' | ShenShaCategory>('all');
  const unknownTime = Boolean(chart.ruleMeta?.unknownTime);

  const openTerm = (rawTerm: string, contextNote?: string) => {
    setActiveTerm(lookupBaziTerm(rawTerm, lang, contextNote));
  };

  useEffect(() => {
    setFocus(null);
    setSelectedDaYunIdx(defaultDaYunIdx);
    const dy = bazi.daYun[defaultDaYunIdx];
    const hasCurrentYear = dy?.liuNian?.some((ln) => ln.year === currentYear);
    setSelectedLiuNianYear(hasCurrentYear ? currentYear : dy?.liuNian?.[0]?.year ?? null);
    setSelectedLiuYueIdx(null);
    setExpandedShenShaCols({});
    setShowAllHits(false);
    setShenShaFilter("all");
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
    if (shenShaFilter === 'stacked') return shenShaFull.filter(item => item.pillars.length > 1);
    if (shenShaFilter === 'all') return shenShaFull;
    return shenShaFull.filter((item) => item.category === shenShaFilter);
  }, [shenShaFull, shenShaFilter]);

  const stackedShenShaCount = useMemo(
    () => shenShaFull.filter((s) => s.pillars.length > 1).length,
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

  const activeDaYun = unknownTime ? null : bazi.daYun[selectedDaYunIdx] || null;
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
          proMode: '詳細命式',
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
            proMode: '专业排盘',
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
            sameParty: '生助日主（印比）',
            otherParty: '其余（食伤财官）',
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
            proMode: '專業排盤',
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
            sameParty: '生助日主（印比）',
            otherParty: '其餘（食傷財官）',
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
          luckLabel: '選択中の大運・流年',
          unknownCol: '時刻未定',
          dstTag: '中国夏時間(-60m)補正済',
          scopeBtn: '算出基準',
        }
      : lang === 'zh-CN'
        ? {
            kicker: '30 秒白话命格速览',
            dmLabel: '日主与旺衰',
            favLabel: '扶抑喜用参考',
            luckLabel: '所选大运与流年',
            unknownCol: '时辰未知',
            dstTag: '已扣减历史夏令时 -60m',
            scopeBtn: '计算口径',
          }
        : {
            kicker: '30 秒白話命格速覽',
            dmLabel: '日主與旺衰',
            favLabel: '扶抑喜用參考',
            luckLabel: '所選大運與流年',
            unknownCol: '時辰未知',
            dstTag: '已扣減歷史夏令時 -60m',
            scopeBtn: '計算口徑',
          };

  const termBtnClass =
    'cursor-pointer hover:underline decoration-dotted underline-offset-4 hover:text-[#B25749] hover:decoration-[#B25749] transition-colors focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:text-[#B25749]';

  function pillarButton(key:string, pillar: Pick<MatrixColumn, 'gan' | 'zhi' | 'ganElement' | 'zhiElement'>, title: string, part: 'gan' | 'zhi', day = false) {
    const symbol = pillar[part];
    const row = part === 'gan' ? ui.rows.stem : ui.rows.branch;
    if (symbol === '？') {
      return <span className="text-xl text-[#736B65]" title={quickCardUi.unknownCol}>{symbol}</span>;
    }
    const element = part === 'gan' ? pillar.ganElement : pillar.zhiElement;
    const label = t.bazi.elements[element];
    const context = ui.contextInPillar(title, pillar.gan + pillar.zhi);
    const selected = focused?.key === key && part === focus?.part;
    const linked = focus?.part === part && focusedLinks.some(link=>link.indices.some(i=>readingCols[i].key===key));
    return (
      <button
        type="button"
        title={symbol + ' · ' + label}
        aria-label={[title, row, symbol, label].join(' · ')}
        data-linked={linked || undefined}
        aria-pressed={key.startsWith('sh-') ? undefined : selected}
        onClick={() => key.startsWith('sh-') ? openTerm(row,context+' · '+symbol+'（'+label+'）') :
          setFocus(selected ? null : {key,part})}
        data-day-master={day && part === 'gan' || undefined}
        className="pillar-symbol mx-auto flex w-11 min-h-[60px] flex-col items-center justify-center gap-1 rounded-lg cursor-pointer hover:bg-[#EDE4D5]/60 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#275F4E] transition-colors"
      >
        <span className="font-serif font-semibold text-[26px] sm:text-[30px] leading-none text-[#282B27]">{symbol}</span>
        <ElementMark element={element} />
      </button>
    );
  }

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
  const copy = (cn:string,tw:string,ja:string) => lang==='zh-CN'?cn:lang==='zh-TW'?tw:ja;
  const readingCols = matrixColumns.filter(c=>c.kind!=='sanhuan' && c.gan!=='？').map(c=>({
    ...c, title:c.key.startsWith('ln-') ? activeLiuNian?.year+' '+c.title :
      c.key.startsWith('lm-') ? c.subLabel+' '+c.title : c.title,
  }));
  const links:PillarRelation[]=[];
  const refs:GanZhiColRef[]=readingCols.map(c=>({label:c.title,gan:c.gan,zhi:c.zhi,isTransit:c.kind==='transit'}));
  const liveNotices=analyzeGanZhiNotices(refs,lang,link=>links.push(link));
  const index=readingCols.findIndex(c=>c.key===focus?.key ||
    (c.kind==='transit' && c.key.slice(0,3)===focus?.key.slice(0,3)));
  const focused=readingCols[index];
  useEffect(()=>{
    if(focus && (!focused || (viewMode==='compact' && focused.kind==='transit'))) setFocus(null);
  },[focus,index,focused?.kind,viewMode]);
  const focusedLinks=links.filter(link=>link.part===focus?.part && link.indices.includes(index));
  const yearLinks=links.filter(link=>link.indices.some(i=>readingCols[i].key.startsWith('ln-')));
  const relationButton=(link:PillarRelation)=>(
    <button key={link.label} type="button" className="min-h-11 text-left underline underline-offset-4 decoration-[#998AB5]"
      onClick={()=>setActiveTerm(explainLink(link,readingCols,lang))}>{link.label}</button>
  );
  const readNotice=(label:string)=>{
    const link=links.find(item=>item.label===label);
    if(link)setActiveTerm(explainLink(link,readingCols,lang));
    else openTerm(label);
  };
  const selection=focused && focus && (
    <div className="flex items-center flex-wrap gap-x-3 px-3 bg-[#EEECF4] text-[#493762] rounded-xl text-sm" aria-live="polite">
      <button type="button" className="font-semibold min-h-11 underline underline-offset-4"
        onClick={()=>openTerm(focus.part==='gan'?ui.rows.stem:ui.rows.branch,
          ui.contextInPillar(focused.title,focused.gan+focused.zhi)+' · '+focused[focus.part])}>
        {focused.title} · {focused[focus.part]} <BookOpen className="inline w-4 h-4"/>
      </button>
      {focusedLinks.length ? focusedLinks.map(relationButton) : copy('当前范围无对应关系','當前範圍無對應關係','該当する関係なし')}
      <button className="ml-auto w-11 h-11" type="button" aria-label={ui.modalClose} onClick={()=>setFocus(null)}><X className="mx-auto w-4 h-4"/></button>
    </div>
  );
  const yearPanel=activeDaYun && (
    <div className="rounded-xl border border-[#DED9E4] px-3 py-1.5 text-sm text-[#493762]">
      <div className="flex flex-wrap items-center gap-x-3">
        <select className="min-h-11 font-semibold bg-transparent" aria-label={ui.transitLabels.liuNian}
          value={activeLiuNian?.year ?? ''}
          onChange={event=>{
            const year=Number(event.target.value);
            const cycle=bazi.daYun.findIndex(d=>d.liuNian.some(y=>y.year===year));
            if(cycle>=0)setSelectedDaYunIdx(cycle);
            setSelectedLiuNianYear(cycle>=0?year:null);
            setSelectedLiuYueIdx(null);
          }}>
          <option value="">{copy('只看大运','只看大運','大運のみ')}</option>
          {bazi.daYun.map(d=><optgroup key={d.startYear} label={d.ganZhi+' · '+d.startYear+'–'+d.endYear}>
            {d.liuNian.map(y=><option key={y.year} value={y.year}>{y.year} · {y.ganZhi}</option>)}
          </optgroup>)}
        </select>
        <span>{ui.transitLabels.daYun} {activeDaYun.ganZhi}</span>
        {activeLiuNian && <button type="button" className="min-h-11 underline underline-offset-4"
          onClick={()=>openTerm(activeLiuNian.tenGod,activeLiuNian.year+' · '+activeLiuNian.ganZhi+' · '+ui.transitLabels.liuNian)}>
          {activeLiuNian.tenGod} · {activeLiuNian.age}{t.bazi.ageUnit}</button>}
        {activeLiuYue && <span>{activeLiuYue.monthLabel} {activeLiuYue.ganZhi}</span>}
      </div>
      {activeLiuNian && <div aria-live="polite" className="flex flex-wrap items-center gap-x-3 border-t border-[#DED9E4]">
        <span className="text-xs">{activeLiuNian.year} · {ui.transitLabels.liuNian}</span>
        {yearLinks.length?yearLinks.map(relationButton):<span className="py-2">{copy('未见直接合冲刑害','未見直接合沖刑害','該当する関係なし')}</span>}
      </div>}
    </div>
  );
  const journal = journalOwner && <ChartJournal key={JSON.stringify([journalOwner,chart.input])} owner={journalOwner} input={chart.input} year={activeLiuNian?.year} lang={lang}/>;

  const summaryBelow = compactFirst && viewMode === 'compact';
  const overview = (
    <div className="chart-summary rounded-xl bg-[#F6F3EC]/85 border border-[#E5DFD5] p-3.5 sm:p-4 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B25749]">
          <Sparkles className="w-3.5 h-3.5" />
          <span>{quickCardUi.kicker}</span>
        </div>
        <span className="text-[11px] text-[#665F54]">{chart.ruleMeta?.ageSystemLabel}</span>
      </div>
      {viewMode === 'compact' ? (
        <div className="space-y-1.5 text-sm leading-relaxed text-[#40384F]">
          <p>{chart.juniorReading.overviewLead}</p>
          <p>{bazi.elementSummary}</p>
        </div>
      ) : <>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
          <div className="rounded-lg bg-[#FCFBF8] border border-[#EAE4D9] px-3 py-2">
            <div className="text-[11px] text-[#665F54]">{quickCardUi.dmLabel}</div>
            <div className="font-serif font-semibold text-[#1E1D1B] mt-0.5">
              <span style={{ color: elements[bazi.dayMasterElement].text }}>
                {bazi.dayMaster}{elements[bazi.dayMasterElement].char}
              </span>
              {' · '}
              {bazi.strength.levelLabel}
            </div>
          </div>
          <div className="rounded-lg bg-[#FCFBF8] border border-[#EAE4D9] px-3 py-2">
            <div className="text-[11px] text-[#665F54]">{quickCardUi.favLabel}</div>
            <div className="font-serif font-semibold text-[#1E1D1B] mt-0.5">
              {bazi.strength.favorableElements.map((el) => elements[el].char).join(' · ')}
              <span className="font-sans font-normal text-xs text-[#7C756A] ml-1.5">
                ({lang === 'ja-JP' ? '日柱の納音' : lang === 'zh-CN' ? '日柱纳音' : '日柱納音'} · {bazi.pillars[2].naYin})
              </span>
            </div>
          </div>
          <div className="rounded-lg bg-[#FCFBF8] border border-[#EAE4D9] px-3 py-2">
            <div className="text-[11px] text-[#665F54]">{quickCardUi.luckLabel}</div>
            <div className="font-serif font-semibold text-[#1E1D1B] mt-0.5">
              {unknownTime ? quickCardUi.unknownCol : activeDaYun
                ? `${activeDaYun.ganZhi} (${activeDaYun.startAge}–${activeDaYun.startAge + 9}${t.bazi.ageUnit})`
                : '—'}
              {activeLiuNian ? ` · ${activeLiuNian.year} ${activeLiuNian.ganZhi}` : ''}
            </div>
          </div>
        </div>
        <p className="text-xs text-[#4A463F] leading-relaxed pt-0.5">
          {(unknownTime || activeLiuNian?.year===currentYear) && chart.juniorReading.yearlyHint}
        </p>
      </>}
    </div>
  );

  return (
    <section className="bazi-chart jade-scroll-card rounded-2xl px-3 py-5 sm:p-6 space-y-5 print-card">
      {/* Header Row + View Mode Switcher */}
      <div className="chart-header flex flex-col gap-3 border-b border-[#E3D8C2] pb-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-baseline gap-2.5">
            <h2 className="text-xl font-serif font-semibold text-[#262D29] tracking-wide">
              {t.bazi.sectionTitle}
            </h2>
            <span className="text-xs font-serif font-semibold text-[#D9483B]">
              {bazi.solarTerms.genderLabel}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {viewMode === 'pro' && !unknownTime && (
              <button
                type="button"
                aria-pressed={showSanHuan}
                onClick={() => setShowSanHuan((v) => !v)}
                className={`min-h-11 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  showSanHuan
                    ? 'bg-[#315C50] text-[#FAF7F2] border-[#315C50]'
                    : 'bg-[#F1ECE1] text-[#40534C] border-[#DFD4BE] hover:border-[#315C50] hover:text-[#315C50]'
                }`}
              >
                {showSanHuan ? '✓ ' : '+ '}
                {ui.sanHuanToggle}
              </button>
            )}

            <div className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-[#F1ECE1] border border-[#DFD4BE]">
              <button
                type="button"
                aria-pressed={viewMode === 'compact'}
                onClick={() => selectView('compact')}
                className={`min-h-11 px-3 py-1.5 rounded-md text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === 'compact'
                    ? 'bg-[#315C50] text-[#FAF7F2] shadow-2xs'
                    : 'text-[#40534C] hover:text-[#262D29]'
                }`}
              >
                {ui.compactMode}
              </button>
              <button
                type="button"
                aria-pressed={viewMode === 'pro'}
                onClick={() => selectView('pro')}
                className={`min-h-11 px-3 py-1.5 rounded-md text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === 'pro'
                    ? 'bg-[#315C50] text-[#FAF7F2] shadow-2xs'
                    : 'text-[#40534C] hover:text-[#262D29]'
                }`}
              >
                {ui.proMode}
              </button>
            </div>
          </div>
        </div>

        <p className="text-xs text-[#665F54] leading-relaxed">
          {lang === 'ja-JP' ? 'どちらも無料です。詳細命式では蔵干・五行の配点・神煞も確認できます。'
            : lang === 'zh-CN' ? '两种视图都免费。简洁盘看重点，专业排盘可查藏干、五行权重和神煞。'
              : '兩種檢視都免費。簡潔盤看重點，專業排盤可查藏干、五行權重和神煞。'}
        </p>
        {/* Unboxed Astronomical Metadata Strip (Lunar · True Solar · Start Yun · Solar Terms · Rules) */}
        <div className="chart-calendar text-xs text-[#6A655D] font-mono tabular-nums flex flex-wrap items-center gap-x-2.5 gap-y-1 leading-relaxed">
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
          {viewMode === 'pro' && !unknownTime && <>
            <span aria-hidden="true" className="text-[#CFC7BA]">·</span>
            <span className="font-sans text-[#4A463F]">{bazi.solarTerms.startYunText}</span>
          </>}
          {viewMode === 'pro' && chart.ruleMeta?.lateZiLabel && !unknownTime && (
            <>
              <span aria-hidden="true" className="text-[#CFC7BA]">·</span>
              <span className="font-sans text-[#5C566C]">{chart.ruleMeta.lateZiLabel}</span>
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


        {boundary && <p role="note" className="border-l-2 border-[#998AB5] pl-3 text-sm leading-relaxed text-[#51416E]">{boundary}</p>}
        {!summaryBelow && overview}

        {/* Quiet 1-line Glossary Affordance Tip */}
        <div className="chart-help flex items-center gap-1.5 text-xs text-[#665F54]">
          <BookOpen className="w-3.5 h-3.5 text-[#B25749] shrink-0" />
          <span>{copy('点干支看联动，再点取消。点关系名看本盘实例与出处。','點干支看聯動，再點取消。點關係名看本盤實例與出處。','干支をタップして関係を表示。もう一度で解除。関係名から実例と出典を確認できます。')}</span>
        </div>
      </div>

      {/* ======================== */}
      {/* MODE A: WENZHEN-GRADE PRO FINE CHART IN SONG RICE-PAPER AESTHETIC */}
      {/* ======================== */}
      {viewMode === 'pro' ? (
        <div className="space-y-5">
          {selection}
          {/* Pro Fine Chart Matrix Table */}
          <div className="pillar-scroll overflow-x-auto -mx-2 px-2" tabIndex={0} role="region"
            aria-label={lang === 'ja-JP' ? '命式表（横にスクロール）' : lang === 'zh-TW' ? '命盤表，可左右滑動' : '命盘表，可左右滑动'}>
            <table
              className="w-full table-fixed sm:table-auto border-collapse text-center"
              style={{ minWidth: 54 + matrixColumns.length * 58 }}
            >
              <thead>
                <tr className="border-b border-[#E5DFD5]">
                  <th className="py-2 pr-2 text-left text-xs font-medium text-[#68665B] w-[54px] sm:w-[76px]">
                    {ui.rows.pillar}
                  </th>
                  {matrixColumns.map((col) => (
                    <th
                      key={col.key}
                      className={`py-2 px-1.5 text-center font-medium ${
                        col.kind === 'day'
                          ? 'bg-[#F6EFE4] text-[#A03B2F] border-t-2 border-[#AD4938]'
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
                        className={`text-sm font-serif font-semibold ${termBtnClass}`}
                      >
                        {col.title}
                      </button>
                      {col.subLabel && (
                        <div className="text-xs font-sans tabular-nums mt-0.5">
                          {col.subLabel}
                        </div>
                      )}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-[#E8E2D6] text-[13px]">
                {/* 1. Main Star (主星 / 十神) */}
                <tr>
                  <td className="py-2 pr-2 text-left text-xs text-[#68665B] font-medium">
                    <button type="button" onClick={() => openTerm(ui.rows.mainStar)} className={termBtnClass}>
                      {ui.rows.mainStar}
                    </button>
                  </td>
                  {matrixColumns.map((col) => (
                    <td
                      key={col.key}
                      className={`py-2 px-1 font-medium whitespace-nowrap ${
                        col.kind === 'day'
                          ? 'bg-[#F6EFE4] text-[#A03B2F] font-semibold'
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

                {(['gan', 'zhi'] as const).map((part) => {
                  const row = part === 'gan' ? ui.rows.stem : ui.rows.branch;
                  return (
                    <tr key={part}>
                      <td className="py-1.5 pr-2 text-left text-xs text-[#68665B] font-medium">
                        <button type="button" onClick={() => openTerm(row)} className={termBtnClass}>
                          {row}
                        </button>
                      </td>
                      {matrixColumns.map((col) => (
                        <td
                          key={col.key}
                          className={`py-1.5 px-1 ${
                            col.kind === 'day' ? 'bg-[#F6EFE4]' : col.kind === 'transit' ? 'bg-[#F9F6F0]/70' : ''
                          }`}
                        >
                          {pillarButton(col.key, col, col.title, part, col.kind === 'day')}
                        </td>
                      ))}
                    </tr>
                  );
                })}

                {/* 4. Hidden Stems + Sub-Stars (藏干 · 副星) */}
                <tr>
                  <td className="py-2.5 pr-2 text-left text-xs text-[#68665B] font-medium align-top">
                    <button type="button" onClick={() => openTerm(ui.rows.hidden)} className={termBtnClass}>
                      {ui.rows.hidden}
                    </button>
                  </td>
                  {matrixColumns.map((col) => (
                    <td
                      key={col.key}
                      className={`py-2 px-1 align-top ${
                        col.kind === 'day'
                          ? 'bg-[#F6EFE4]'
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
                              className="text-xs whitespace-nowrap cursor-pointer hover:text-[#B25749] transition-colors"
                            >
                              <span className="font-semibold" style={{ color: elements[el].text }}>{h.gan}</span>{' '}
                              <span className="text-[#6A655D] text-xs underline decoration-transparent hover:decoration-current underline-offset-2 hover:text-[#B25749]">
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
                  <td className="py-1.5 pr-2 text-left text-xs text-[#68665B] font-medium">
                    <button type="button" onClick={() => openTerm(ui.rows.starLuck)} className={termBtnClass}>
                      {ui.rows.starLuck}
                    </button>
                  </td>
                  {matrixColumns.map((col) => (
                    <td
                      key={col.key}
                      className={`py-1.5 px-1 text-xs text-[#3F3C36] ${
                        col.kind === 'day'
                          ? 'bg-[#F6EFE4] font-medium'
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
                  <td className="py-1.5 pr-2 text-left text-xs text-[#68665B] font-medium">
                    <button type="button" onClick={() => openTerm(ui.rows.selfSeat)} className={termBtnClass}>
                      {ui.rows.selfSeat}
                    </button>
                  </td>
                  {matrixColumns.map((col) => (
                    <td
                      key={col.key}
                      className={`py-1.5 px-1 text-xs text-[#6A655D] ${
                        col.kind === 'day'
                          ? 'bg-[#F6EFE4]'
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
                  <td className="py-1.5 pr-2 text-left text-xs text-[#68665B] font-medium">
                    <button type="button" onClick={() => openTerm(ui.rows.xunKong)} className={termBtnClass}>
                      {ui.rows.xunKong}
                    </button>
                  </td>
                  {matrixColumns.map((col) => (
                    <td
                      key={col.key}
                      className={`py-1.5 px-1 text-xs font-mono text-[#615F55] ${
                        col.kind === 'day'
                          ? 'bg-[#F6EFE4]'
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
                  <td className="py-1.5 pr-2 text-left text-xs text-[#68665B] font-medium">
                    <button type="button" onClick={() => openTerm(ui.rows.naYin)} className={termBtnClass}>
                      {ui.rows.naYin}
                    </button>
                  </td>
                  {matrixColumns.map((col) => (
                    <td
                      key={col.key}
                      className={`py-1.5 px-1 text-xs text-[#5C564E] whitespace-nowrap ${
                        col.kind === 'day'
                          ? 'bg-[#F6EFE4]'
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
                  <td className="py-2 pr-2 text-left text-xs text-[#68665B] font-medium align-top">
                    <button type="button" onClick={() => openTerm(ui.rows.shenSha)} className={termBtnClass}>
                      {ui.rows.shenSha}
                    </button>
                  </td>
                  {matrixColumns.map((col) => {
                    const isExpanded = Boolean(expandedShenShaCols[col.key]);
                    const visibleStars = isExpanded ? col.shenSha : col.shenSha.slice(0, 3);
                    const hiddenCount = Math.max(0, col.shenSha.length - 3);
                    return (
                      <td
                        key={col.key}
                        className={`py-2 px-1 align-top ${
                          col.kind === 'day'
                            ? 'bg-[#F6EFE4] rounded-b-lg'
                            : col.kind === 'transit'
                              ? 'bg-[#F9F6F0]/70'
                              : ''
                        }`}
                      >
                        <div className="flex flex-col items-center gap-0.5 text-xs leading-snug text-[#5C564E]">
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
                                  aria-expanded={isExpanded}
                                  className="mt-0.5 min-h-11 min-w-11 text-xs font-mono tabular-nums text-[#B25749] hover:text-[#8E3F33] cursor-pointer transition-colors"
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
              <span className="text-[11px] font-mono tabular-nums text-[#5C566C]">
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
                          onClick={() => readNotice(item)}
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
                          onClick={() => readNotice(item)}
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
                          onClick={() => readNotice(item)}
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

          {/* 3-Tier Interactive DaYun → LiuNian → LiuYue Timeline */}
          {!unknownTime && <div className="space-y-4 pt-2 border-t border-[#EDE8DF]">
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
                {bazi.daYun[defaultDaYunIdx]?.liuNian.some(ln=>ln.year===currentYear) &&
                  (activeLiuNian?.year!==currentYear || activeLiuYue) && (
                  <button type="button" className="min-h-11 px-3 rounded-lg text-sm font-medium text-[#395F55] underline underline-offset-4"
                    onClick={()=>{
                      setFocus(null);
                      setSelectedDaYunIdx(defaultDaYunIdx);
                      setSelectedLiuNianYear(currentYear);
                      setSelectedLiuYueIdx(null);
                    }}>
                    {lang==='ja-JP'?'今年に戻る':'回到今年'} · {currentYear}
                  </button>
                )}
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
                      aria-pressed={isSelected}
                      onClick={() => {
                        if (isSelected) return;
                        setSelectedDaYunIdx(i);
                        setSelectedLiuNianYear(dy.liuNian[0]?.year ?? null);
                        setSelectedLiuYueIdx(null);
                      }}
                      className={`transit-choice shrink-0 px-3 py-2 rounded-xl border text-center min-w-[76px] transition-all ${
                        isSelected
                          ? 'border-[#C83E32] bg-[#FDECE9]/55 shadow-2xs'
                          : 'border-[#E5DFD5] bg-[#F6F3EC]/50 hover:border-[#C7B9A5]'
                      }`}
                    >
                      <div className="text-xs text-[#5C566C]">{dy.tenGod}</div>
                      <div className="font-serif text-base font-semibold tracking-wide my-0.5">
                        <span style={{ color: elements[gEl].text }}>{dy.gan}</span>
                        <span style={{ color: elements[zEl].text }}>{dy.zhi}</span>
                      </div>
                      <div className="text-[10px] font-mono tabular-nums text-[#4A463F]">
                        {dy.startYear}
                      </div>
                      <div className="text-xs font-mono tabular-nums text-[#5C566C]">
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
                        aria-pressed={isSelected}
                        onClick={() => {
                          if (isSelected) {
                            setSelectedLiuNianYear(null);
                            setSelectedLiuYueIdx(null);
                          } else {
                            setSelectedLiuNianYear(ln.year);
                            setSelectedLiuYueIdx(null);
                          }
                        }}
                        className={`transit-choice shrink-0 px-2.5 py-1.5 rounded-lg border text-center min-w-[64px] transition-all ${
                          isSelected
                            ? 'year-active border-[#998AB5] bg-[#EAE6F3] shadow-2xs'
                            : 'border-[#E8E2D7] bg-[#FCFBF8] hover:border-[#C7B9A5]'
                        }`}
                      >
                        <div className="text-[10px] font-mono tabular-nums text-[#6A655D]">{ln.year}</div>
                        <div className="font-serif text-sm font-semibold my-0.5">
                          <span style={{ color: elements[gEl].text }}>{ln.gan}</span>
                          <span style={{ color: elements[zEl].text }}>{ln.zhi}</span>
                        </div>
                        <div className="text-xs text-[#5C566C]">
                          {ln.tenGod} · {ln.age}
                          {t.bazi.ageUnit}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {yearPanel}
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
                <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,5.3rem),1fr))] gap-1.5">
                  {activeLiuNian.liuYue.map((lm, mIdx) => {
                    const isSelected = selectedLiuYueIdx === mIdx;
                    const gEl = STEM_ELEMENT[lm.gan] || 'earth';
                    const zEl = BRANCH_ELEMENT[lm.zhi] || 'earth';
                    return (
                      <button
                        key={mIdx}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => setSelectedLiuYueIdx(isSelected ? null : mIdx)}
                        className={`transit-choice px-1.5 py-1.5 rounded-lg border text-center transition-all ${
                          isSelected
                            ? 'border-[#2E7D5B] bg-[#E3F3EB] shadow-2xs'
                            : 'border-[#EBE5DA] bg-[#FCFBF8] hover:border-[#C7B9A5]'
                        }`}
                      >
                        <div className="text-xs text-[#5C566C]">
                          {lm.monthLabel}
                          <span className="block text-xs">{lm.jieQiHint}</span>
                        </div>
                        <div className="font-serif text-sm font-semibold my-0.5">
                          <span style={{ color: elements[gEl].text }}>{lm.gan}</span>
                          <span style={{ color: elements[zEl].text }}>{lm.zhi}</span>
                        </div>
                        <div className="text-xs text-[#5C566C]">{lm.tenGod}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            {activeDaYun && <SeasonNote lang={lang} pillars={bazi.pillars} names={t.bazi.pillars}
              cycle={activeDaYun} year={activeLiuNian} month={activeLiuYue} />}
          </div>}
        </div>
      ) : (
        /* ======================== */
        /* MODE B: COMPACT 4-PILLAR SNAPSHOT */
        /* ======================== */
        <div className={`grid ${unknownTime ? 'grid-cols-3' : 'grid-cols-4'} gap-1.5 sm:gap-3.5`}>
          {bazi.pillars.slice(0, unknownTime ? 3 : 4).map((pillar, idx) => {
            const isDay = idx === 2;
            return (
              <div
                key={idx}
                className={`rounded-xl border transition-colors overflow-hidden ${
                  isDay
                    ? 'border-[#B36B58] bg-[#F6EFE4]'
                    : 'border-[#E2DACD] bg-[#FCFBF8]'
                }`}
              >
                <div
                  className={`px-1 py-2 text-center border-b ${
                    isDay
                      ? 'border-[#B36B58]/30 bg-[#F6EFE4]'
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

                <div className="py-2 flex flex-col items-center gap-2">
                  {pillarButton(`natal-${idx}`, pillar, t.bazi.pillars[idx], 'gan', idx === 2)}
                  {pillarButton(`natal-${idx}`, pillar, t.bazi.pillars[idx], 'zhi')}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {viewMode === 'compact' && <>{selection}{yearPanel}</>}
      {journal}
      {/* Day Master Strength & Weighted Five-Element Balance + TiaoHou Reference */}
      <div className="space-y-3 pt-3 border-t border-[#EDE8DF]">
        {viewMode === 'pro' && <>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="inline-flex items-center gap-2">
              <span className="font-medium text-[#1E1D1B]">{ui.strengthTitle}</span>
              <button
                type="button"
                onClick={() => setShowStrengthScope((v) => !v)}
                className="inline-flex items-center gap-1 text-[11px] text-[#5C566C] hover:text-[#B25749] transition-colors cursor-pointer"
                aria-expanded={showStrengthScope}
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>{quickCardUi.scopeBtn}</span>
              </button>
            </div>
            <span className="text-[#6A655D] tabular-nums">
              {t.bazi.dayMaster}{' '}
              <strong style={{ color: elements[bazi.dayMasterElement].text }}>
                {bazi.dayMaster}({elements[bazi.dayMasterElement].char})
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
                className="h-full bg-[#685886] transition-all duration-300"
                style={{ width: `${bazi.strength.samePartyPct}%` }}
              />
              <div
                className="h-full bg-[#B8B2CB] transition-all duration-300"
                style={{ width: `${bazi.strength.otherPartyPct}%` }}
              />
            </div>
          </div>

        </>}
        {/* Five Elements Weighted Distribution Bar */}
        <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-[#EDE8DF] shadow-inner">
          {ELEMENT_ORDER.map((el) => {
            const pct = bazi.strength.weightedScores[el];
            if (pct <= 0) return null;
            return (
              <div
                key={el}
                style={{ width: `${pct}%`, ...elementBar(el) }}
                title={`${t.bazi.elements[el]} ${pct}%`}
                className="h-full transition-all duration-300"
              />
            );
          })}
        </div>

        <div className="grid grid-cols-5 gap-1.5 text-center">
          {ELEMENT_ORDER.map((el) => {
            const count = bazi.elementCounts[el];
            const weightPct = bazi.strength.weightedScores[el];
            return (
              <div
                key={el}
                className="rounded-lg py-2 px-1 border border-[#DED9E9] bg-white/45 text-xs tabular-nums flex flex-col items-center justify-center gap-1"
              >
                <div className="flex items-center flex-col sm:flex-row gap-1">
                  <ElementMark element={el} />
                  <span className="font-semibold text-[#282B27]">{count}{lang === 'zh-CN' ? '个' : '個'}</span>
                </div>
                <span className="text-[11px] sm:text-xs text-[#59574E]">{weightPct}%</span>
              </div>
            );
          })}
        </div>

        {viewMode === 'compact' ? (
          <p className="text-xs leading-relaxed text-[#59574E]">
            {lang === 'ja-JP' ? '個数は表の文字数です。割合には地支に隠れた蔵干も含むため、0個でも割合が付くことがあります。'
              : lang === 'zh-CN' ? '个数只看盘面上的字，占比还会算进地支里的藏干，所以 0 个也可能有占比。'
                : '個數只看盤面上的字，占比還會算進地支裡的藏干，所以 0 個也可能有占比。'}
          </p>
        ) : <>
          <p className="text-xs leading-relaxed text-[#59574E]">
            {lang === 'ja-JP'
              ? '個数は表に見える天干と地支の数です。割合は日干を除き、地支に含まれる蔵干を数え、月支を重く見ます。表にない五行にも割合が付くことがあります。'
              : lang === 'zh-CN'
                ? '个数只数盘面上的天干和地支。算占比时，日主本身不计入，地支按里面的藏干分配，出生月份的地支权重更高。所以表面有 0 个，也可能占一定比例。'
                : '個數只數盤面上的天干和地支。算占比時，日主本身不計入，地支按裡面的藏干分配，出生月份的地支權重更高。所以表面有 0 個，也可能占一定比例。'}
          </p>

          <div className="text-[11px] text-[#5C564E] flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5 leading-relaxed">
            <span>
              <strong className="text-[#1E1D1B]">{ui.favorableLabel}：</strong>
              {bazi.strength.favorableElements.map((el, i) => (
                <React.Fragment key={el}>
                  {i > 0 && ' · '}
                  <span className="font-semibold" style={{ color: elements[el].text }}>
                    {elements[el].char}
                  </span>
                </React.Fragment>
              ))}
            </span>
            <span className="text-[#CFC7BA]" aria-hidden="true">·</span>
            <span>{bazi.strength.tiaoHouHint}</span>
          </div>
          <details className="rounded-lg border border-[#DED9E9] bg-white/45 px-3 py-2 text-xs text-[#514860]">
            <summary className="cursor-pointer font-semibold py-1">
              {lang === 'ja-JP' ? '五行の配点を確認' : lang === 'zh-CN' ? '逐柱查看五行权重' : '逐柱查看五行權重'}
            </summary>
            <table className="w-full text-left tabular-nums leading-6 mt-2">
              <thead><tr>
                <th scope="col">{lang === 'ja-JP' ? '柱' : '柱位'}</th>
                <th scope="col">天干</th>
                <th scope="col">{lang === 'ja-JP' ? '地支・蔵干' : '地支 · 藏干'}</th>
              </tr></thead>
              <tbody>
                {bazi.strength.contributions.map(({ stemWeight, hidden }, index) => {
                  const { gan, zhi } = bazi.pillars[index];
                  return <tr key={index} className="border-t border-[#DED9E9] align-top">
                    <th scope="row" className="whitespace-nowrap pr-2">{t.bazi.pillars[index]}</th>
                    <td className="whitespace-nowrap pr-2">{gan}{elements[STEM_ELEMENT[gan]].char} {stemWeight}</td>
                    <td>{zhi} · {hidden.map(item =>
                      <span key={item.gan} className="inline-block mr-2">{item.gan}{elements[STEM_ELEMENT[item.gan]].char} {Number(item.weight.toFixed(2))}</span>
                    )}</td>
                  </tr>;
                })}
              </tbody>
            </table>
            <p className="pt-2 leading-relaxed">
              {lang === 'ja-JP' ? '上の値は配点です。五行別の合計を全体の点数で割り、合計が100%になるよう丸めます。'
                : lang === 'zh-CN' ? '表中是原始分值。每种五行的分值除以总分，再调整取整误差，使占比合计为 100%。'
                  : '表中是原始分值。每種五行的分值除以總分，再調整取整誤差，使占比合計為 100%。'}
            </p>
          </details>
        </>}
      </div>

      {summaryBelow && overview}

      {/* Full-Chart Classical ShenSha Holographic Atlas (120+ Stars Engine) */}
      {viewMode === 'pro' && shenShaFull.length > 0 && (
        <div className="pt-4 border-t border-[#EDE8DF] space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <h3 className="text-base font-serif font-semibold text-[#302640]">
              {lang==='ja-JP'?'命盤の神煞':lang==='zh-CN'?'本盘神煞':'本盤神煞'} · {shenShaFull.length}
            </h3>
            {stackedShenShaCount > 0 && (
              <button type="button" aria-pressed={shenShaFilter === 'stacked'}
                onClick={() => {
                  setShenShaFilter(shenShaFilter === 'stacked' ? 'all' : 'stacked');
                  setShowAllHits(false);
                }}
                className="min-h-11 rounded-lg px-2 text-xs text-[#51416E] underline underline-offset-4 hover:bg-[#EEECF4] aria-pressed:bg-[#51416E] aria-pressed:text-white aria-pressed:no-underline">
                {lang === 'ja-JP' ? '複数の柱' : lang === 'zh-CN' ? '多柱重现' : '多柱重現'} {stackedShenShaCount}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setCatalogSearch('');
                setCatalogFilter('all');
                setShowFullShenShaCatalog(true);
              }}
              className="min-h-11 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8D0C3] bg-[#F0EDF6] hover:border-[#B25749] hover:text-[#B25749] text-[11px] font-medium text-[#3F3C36] transition-colors cursor-pointer shrink-0"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#B25749]" />
              <span>
                {lang === 'ja-JP'
                  ? `${shenShaCatalogTotal} 神煞典籍一覧`
                  : lang === 'zh-CN'
                    ? `神煞图鉴 · ${shenShaCatalogTotal}`
                    : `神煞圖鑑 · ${shenShaCatalogTotal}`}
              </span>
            </button>
          </div>

          {/* Category Filter Bar */}
          <div className="flex items-center gap-4 overflow-x-auto border-b border-[#DDD7E8] text-xs">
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
                  aria-pressed={active}
                  onClick={() => {setShenShaFilter(cat); setShowAllHits(false);}}
                  className={`chart-filter min-h-11 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'border-[#76618F] text-[#4C3967] font-semibold'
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
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-x-3 gap-y-1">
            {filteredChartShenSha.slice(0,showAllHits ? undefined : 6).map((item) => {
              const isStacked = item.count >= 2;
              const polarityColor =
                item.polarity === 'ji'
                  ? 'text-[#2E7D5B]'
                  : item.polarity === 'sha'
                    ? 'text-[#B25749]'
                    : 'text-[#5C566C]';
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
                  className={`min-h-11 min-w-0 text-left rounded-md border px-2 py-1 transition-colors cursor-pointer group ${
                    isStacked
                      ? 'bg-[#EDE9F5] border-[#C9BEDD] hover:border-[#8F7BAE]'
                      : 'border-transparent hover:border-[#B6A9CE] hover:bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-xs font-serif font-semibold text-[#1E1D1B] group-hover:text-[#51416E] transition-colors truncate">
                      {item.name}
                    </span>
                    <div className="flex items-center gap-1 shrink-0 font-mono tabular-nums text-[10px]">
                      {isStacked && (
                        <span className="font-semibold text-[#B25749]">×{item.count}</span>
                      )}
                      <span className={polarityColor}>{polarityChar}</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-1 text-[11px] text-[#635975]">
                    <span className="truncate">{item.pillars.join(' · ')}</span>
                  </div>
                </button>
              );
            })}
          </div>
          {filteredChartShenSha.length>6 && <button type="button" aria-expanded={showAllHits}
            onClick={()=>setShowAllHits(v=>!v)}
            className="w-full min-h-11 border-t border-[#DDD7E8] text-sm font-medium text-[#51416E]">
            {showAllHits ? (lang==='ja-JP'?'閉じる':'收起') : lang === 'ja-JP' ? `残り ${filteredChartShenSha.length - 6} 件を表示`
              : lang === 'zh-CN' ? `展开其余 ${filteredChartShenSha.length - 6} 项` : `展開其餘 ${filteredChartShenSha.length - 6} 項`}
          </button>}
        </div>
      )}

      <MangpaiPanel
        dayMaster={bazi.dayMaster}
        pillars={bazi.pillars}
        unknownTime={unknownTime}
        daYun={bazi.daYun}
        currentYear={currentYear}
        activeDaYun={activeDaYun ?? undefined}
        activeLiuNian={activeLiuNian ?? undefined}
        activeLiuYue={activeLiuYue ?? undefined}
        lang={lang}
      />

      {/* Searchable 120 Classical ShenSha Encyclopedia Modal */}
      {showFullShenShaCatalog && (
        <ChartDialog titleId="shensha-catalog-modal-title" dismiss={() => setShowFullShenShaCatalog(false)}>
          <div
            className="w-full max-w-3xl max-h-[86dvh] flex flex-col rounded-2xl bg-[#FCFBF8] border border-[#DDD5C7] shadow-[0_24px_60px_-20px_rgba(30,29,27,0.38)] overflow-hidden"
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
            <div className="px-5 sm:px-6 py-3.5 bg-[#F0EDF6]/70 border-b border-[#EDE8DF] space-y-3 shrink-0">
              <div className="relative">
                <Search className="w-4 h-4 text-[#9A9389] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  aria-label={lang === 'ja-JP' ? '神煞を検索' : lang === 'zh-CN' ? '搜索神煞' : '搜尋神煞'}
                  value={catalogSearch}
                  onChange={(e) => setCatalogSearch(e.target.value)}
                  placeholder={
                    lang === 'ja-JP'
                      ? '神煞名・口訣・キーワードで検索（例：華蓋、天乙、三奇、魁罡）'
                      : lang === 'zh-CN'
                        ? '搜索神煞名称、口诀或含义（如：华盖、天乙、三奇、魁罡、桃花）'
                        : '搜尋神煞名稱、口訣或含義（如：華蓋、天乙、三奇、魁罡、桃花）'
                  }
                  className="w-full min-h-11 pl-9 pr-3 rounded-lg bg-white border border-[#81778F] text-base text-[#2D263D] placeholder:text-[#5C566C]"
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
                        aria-pressed={active}
                        onClick={() => setCatalogFilter(cat)}
                        className={`chart-filter min-h-11 pb-0.5 border-b-2 transition-colors cursor-pointer ${
                          active
                            ? 'border-[#76618F] text-[#4C3967] font-semibold'
                            : 'border-transparent text-[#7C756A] hover:text-[#1E1D1B]'
                        }`}
                      >
                        {shenShaCategoryLabels[cat]}
                      </button>
                    );
                  })}
                </div>
                <span role="status" className="font-mono tabular-nums text-xs text-[#5C566C]">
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
                        ? 'bg-[#EDE9F5] border-[#C9BEDD]'
                        : 'bg-[#FCFBF8] border-[#EAE4D9]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-serif font-semibold text-sm text-[#1E1D1B]">
                          {loc.name}
                        </span>
                        <span className="text-[11px] text-[#5C566C]">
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
                        <span className="text-[11px] text-[#5C566C]">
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
        </ChartDialog>
      )}

      {/* Song-Editorial Term Explanation & Classical Citation Modal */}
      {activeTerm && (() => {
        const matchedSpirit = activeTerm.spiritId ? SPIRIT_MAP[activeTerm.spiritId] : null;
        return (
          <ChartDialog titleId="bazi-term-modal-title" dismiss={() => setActiveTerm(null)}>
            <div
              className="w-full max-w-lg max-h-[86dvh] overflow-y-auto rounded-2xl bg-[#FCFBF8] border border-[#DDD5C7] shadow-[0_24px_60px_-20px_rgba(30,29,27,0.35)]"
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
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#5C566C]">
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
          </ChartDialog>
        );
      })()}
    </section>
  );
}
