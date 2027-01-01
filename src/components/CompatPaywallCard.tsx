import { digitalBilling } from '../lib/digitalBilling';
import { PolicyLinks } from './PolicyLinks';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Lock,
  Unlock,
  Printer,
  MessageCircle,
  KeyRound,
  Check,
  AlertTriangle,
  Compass,
  Sparkles,
  Calendar,
  ArrowUpRight,
  BookOpen,
  Eye,
} from 'lucide-react';
import type { CompatibilityResult, RelationType } from '../lib/astroEngine';
import type { Lang, UIStrings } from '../lib/i18n';
import type { BookingServiceType, SiteSettings } from '../lib/cmsTypes';
import { getStoredRef } from '../lib/memberClient';
import {
  buildCompatDossier,
  type CompatDualRadar,
  type CompatYearSyncItem,
} from '../lib/compatReportEngine';

interface CompatPaywallCardProps {
  result: CompatibilityResult;
  relationType: RelationType;
  lang: Lang;
  t: UIStrings;
  settings?: SiteSettings | null;
  unlocked?: boolean;
  isSampleMode?: boolean;
  onUnlockedChange?: (next: boolean) => void;
  onOpenSampleReport?: () => void;
  onOpenConcierge: (prompt?: string) => void;
  onOpenBooking?: (serviceType?: BookingServiceType) => void;
}

const SYNC_STYLES: Record<
  CompatYearSyncItem['syncType'],
  { bg: string; border: string; text: string }
> = {
  peak: { bg: 'bg-[#F3F8F5]', border: 'border-[#B6D4C4]', text: 'text-[#24684B]' },
  complement: { bg: 'bg-[#F4F7FA]', border: 'border-[#C5D4E0]', text: 'text-[#2F5D73]' },
  steady: { bg: 'bg-[#FAF7F1]', border: 'border-[#E2DACB]', text: 'text-[#7A5D3A]' },
  caution: { bg: 'bg-[#FDF5F3]', border: 'border-[#E5C1BA]', text: 'text-[#B25749]' },
};

function DualCompareMeter({
  label,
  valA,
  valB,
  nameA,
  nameB,
}: {
  label: string;
  valA: number;
  valB: number;
  nameA: string;
  nameB: string;
}) {
  return (
    <div className="rounded-xl bg-[#FCFBF8] border border-[#E6DFD3] p-3 space-y-2">
      <div className="flex items-center justify-between text-[11px]">
        <span className="font-medium text-[#4A463F]">{label}</span>
        <span className="font-mono tabular-nums text-[10.5px] text-[#7A7267]">
          <span className="text-[#B25749] font-semibold">{valA}</span>
          <span className="mx-1 text-[#BDB4A7]">vs</span>
          <span className="text-[#2F5D73] font-semibold">{valB}</span>
        </span>
      </div>
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <span className="text-[10px] text-[#B25749] w-7 truncate shrink-0">{nameA.slice(0, 2)}</span>
          <div className="flex-1 h-1.5 rounded-full bg-[#EFE9DF] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#B25749]"
              style={{ width: `${Math.min(100, Math.max(0, valA))}%` }}
            />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] text-[#2F5D73] w-7 truncate shrink-0">{nameB.slice(0, 2)}</span>
          <div className="flex-1 h-1.5 rounded-full bg-[#EFE9DF] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#2F5D73]"
              style={{ width: `${Math.min(100, Math.max(0, valB))}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function DualHexagonComparisonRadar({
  dualRadar,
  compact = false,
}: {
  dualRadar: CompatDualRadar;
  compact?: boolean;
}) {
  const cx = 190;
  const cy = 165;
  const R = compact ? 74 : 102;
  const levels = [20, 40, 60, 80, 100];
  const gradPrefix = compact ? 'compatSm' : 'compatLg';

  const getPoint = (idx: number, pct: number) => {
    const angle = (-90 + idx * 60) * (Math.PI / 180);
    const r = (pct / 100) * R;
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
    };
  };

  const ringPolygon = (pct: number) =>
    dualRadar.axes
      .map((_, i) => {
        const pt = getPoint(i, pct);
        return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
      })
      .join(' ');

  const pointsA = dualRadar.axes.map((ax, i) => getPoint(i, ax.scoreA));
  const pointsB = dualRadar.axes.map((ax, i) => getPoint(i, ax.scoreB));
  const polyA = pointsA.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const polyB = pointsB.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  return (
    <svg
      viewBox={compact ? '70 55 240 220' : '0 0 380 330'}
      className="w-full h-auto max-w-[380px] mx-auto select-none"
      role="img"
      aria-label={`Dual hexagon combat comparison: ${dualRadar.synergyGrade} (${dualRadar.synergyScore})`}
    >
      <defs>
        <linearGradient id={`${gradPrefix}FillA`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#B25749" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#B25749" stopOpacity="0.10" />
        </linearGradient>
        <linearGradient id={`${gradPrefix}FillB`} x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#2F5D73" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#2F5D73" stopOpacity="0.10" />
        </linearGradient>
      </defs>

      {/* Concentric Song-paper Hexagon Rings */}
      {levels
        .slice()
        .reverse()
        .map((lvl) => (
          <polygon
            key={lvl}
            points={ringPolygon(lvl)}
            fill={lvl === 100 ? '#FBF9F4' : lvl === 60 ? '#F5F0E6' : 'none'}
            stroke={lvl === 100 ? '#CBBFA9' : '#E2D9C9'}
            strokeWidth={lvl === 100 ? 1.25 : 0.9}
          />
        ))}

      {/* 6 Radial Spokes */}
      {dualRadar.axes.map((ax, i) => {
        const outer = getPoint(i, 100);
        return (
          <line
            key={ax.key}
            x1={cx}
            y1={cy}
            x2={outer.x}
            y2={outer.y}
            stroke="#E2D9C9"
            strokeWidth={0.9}
          />
        );
      })}

      {/* 75-pt Benchmark Reference Ring */}
      <polygon
        points={ringPolygon(75)}
        fill="none"
        stroke="#B6955E"
        strokeOpacity={0.48}
        strokeWidth={1}
        strokeDasharray="3 3"
      />

      {/* Scale Ticks */}
      {!compact &&
        [40, 60, 80, 100].map((lvl) => {
          const pt = getPoint(0, lvl);
          return (
            <text
              key={lvl}
              x={pt.x + 5}
              y={pt.y + 3}
              fontSize="8.5"
              fill="#9E9383"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            >
              {lvl}
            </text>
          );
        })}

      {/* Person B Polygon (Indigo-Slate) */}
      <polygon
        points={polyB}
        fill={`url(#${gradPrefix}FillB)`}
        stroke="#2F5D73"
        strokeWidth={2.1}
        strokeLinejoin="round"
      />

      {/* Person A Polygon (Cinnabar) */}
      <polygon
        points={polyA}
        fill={`url(#${gradPrefix}FillA)`}
        stroke="#B25749"
        strokeWidth={2.1}
        strokeLinejoin="round"
      />

      {/* Vertex Nodes B */}
      {pointsB.map((pt, i) => (
        <circle
          key={`ptB-${i}`}
          cx={pt.x}
          cy={pt.y}
          r={compact ? 3.2 : 4.2}
          fill="#FCFBF8"
          stroke="#2F5D73"
          strokeWidth={1.9}
        />
      ))}

      {/* Vertex Nodes A */}
      {pointsA.map((pt, i) => (
        <circle
          key={`ptA-${i}`}
          cx={pt.x}
          cy={pt.y}
          r={compact ? 3.2 : 4.2}
          fill="#FCFBF8"
          stroke="#B25749"
          strokeWidth={1.9}
        />
      ))}

      {/* Center Joint Synergy Seal */}
      <circle
        cx={cx}
        cy={cy}
        r={compact ? 19 : 24}
        fill="#FCFBF8"
        fillOpacity={0.93}
        stroke="#DFD5C3"
        strokeWidth={1}
      />
      <text
        x={cx}
        y={cy - (compact ? 1 : 2)}
        textAnchor="middle"
        fontSize={compact ? '12.5' : '15.5'}
        fontWeight="700"
        fill="#1E1D1B"
        fontFamily="Georgia, 'Noto Serif TC', 'Noto Serif SC', serif"
      >
        {dualRadar.synergyGrade}
      </text>
      <text
        x={cx}
        y={cy + (compact ? 10 : 12)}
        textAnchor="middle"
        fontSize={compact ? '8.5' : '9.5'}
        fill="#B25749"
        fontWeight="600"
        fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
      >
        {dualRadar.synergyScore}
      </text>

      {/* 6 Vertex Comparison Callouts (A vs B) */}
      {!compact &&
        dualRadar.axes.map((ax, i) => {
          const angle = (-90 + i * 60) * (Math.PI / 180);
          const labelR = i === 0 || i === 3 ? R + 28 : R + 22;
          const lx = cx + labelR * Math.cos(angle);
          const ly = cy + labelR * Math.sin(angle);
          const anchor: 'middle' | 'start' | 'end' =
            i === 0 || i === 3 ? 'middle' : i === 1 || i === 2 ? 'start' : 'end';
          const yOffset = i === 0 ? -5 : i === 3 ? 6 : -1;
          return (
            <g key={`lbl-${ax.key}`}>
              <text
                x={lx}
                y={ly + yOffset}
                textAnchor={anchor}
                fontSize="12"
                fontWeight="600"
                fill="#1E1D1B"
                fontFamily="Georgia, 'Noto Serif TC', 'Noto Serif SC', serif"
              >
                {ax.shortLabel}
              </text>
              <text
                x={lx}
                y={ly + yOffset + 14}
                textAnchor={anchor}
                fontSize="10"
                fontWeight="600"
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              >
                <tspan fill="#B25749">{ax.scoreA}</tspan>
                <tspan fill="#A89F92"> / </tspan>
                <tspan fill="#2F5D73">{ax.scoreB}</tspan>
              </text>
            </g>
          );
        })}
    </svg>
  );
}

export function CompatPaywallCard({
  result,
  relationType,
  lang,
  settings,
  unlocked: controlledUnlocked,
  isSampleMode = false,
  onUnlockedChange,
  onOpenSampleReport,
  onOpenConcierge,
  onOpenBooking,
}: CompatPaywallCardProps) {
  const [internalUnlocked, setInternalUnlocked] = useState(false);
  const unlocked = controlledUnlocked !== undefined ? controlledUnlocked : internalUnlocked;
  const setUnlocked = (next: boolean) => {
    setInternalUnlocked(next);
    onUnlockedChange?.(next);
  };

  const dossier = useMemo(
    () => {
      const report = buildCompatDossier(result, relationType, lang);
      const sharedQuestion = lang === 'ja-JP'
        ? '意見が分かれたとき、二人が落ち着いて話せる時間をどう確保しますか？'
        : lang === 'zh-CN'
          ? '意见不同时，我们怎样安排一次双方都能专心倾听的谈话？'
          : '意見不同時，我們怎樣安排一次雙方都能專心傾聽的談話？';
      return {
        ...report,
        chapter6: {
          ...report.chapter6,
          followUpQuestions: [...report.chapter6.followUpQuestions.slice(0, 4), sharedQuestion],
        },
      };
    },
    [result, relationType, lang]
  );

  const y0 = dossier.chapter5.years[0]?.year ?? new Date().getFullYear();
  const y2 = dossier.chapter5.years[2]?.year ?? y0 + 2;
  const yearRange = `${y0}–${y2}`;

  const [activeYear, setActiveYear] = useState<number>(y0);
  const [expandAllYears, setExpandAllYears] = useState(false);
  const [showCodeBox, setShowCodeBox] = useState(false);
  const [codeInput, setCodeInput] = useState('');
  const [codeError, setCodeError] = useState('');
  const [verifying, setVerifying] = useState(false);

  // Reset lock when switching to a brand-new pair of birth charts
  useEffect(() => {
    setInternalUnlocked(false);
    setShowCodeBox(false);
    setCodeInput('');
    setCodeError('');
    setActiveYear(y0);
    setExpandAllYears(false);
  }, [result.chartA.solarDateText, result.chartB.solarDateText, y0]);

  const activeYearSync: CompatYearSyncItem =
    dossier.chapter5.years.find((y) => y.year === activeYear) || dossier.chapter5.years[0];

  const checkout = settings?.supportEmail && settings.compatCheckoutUrl;
  const priceLabel =
    lang === 'ja-JP'
      ? settings?.priceCompatJp?.trim() || '¥1,980'
      : lang === 'zh-CN'
        ? settings?.priceCompatCn?.trim() || '¥89'
        : settings?.priceCompatTw?.trim() || 'NT$ 390';

  const ui =
    lang === 'ja-JP'
      ? {
          kicker: '有料・双盤六巻本格合盤書',
          title: `完全合盤全書 · ${dossier.relationLabel}`,
          subtitle: `双人六軸対比レーダー＋全六巻（約${dossier.estimatedWords.toLocaleString()}字）｜四柱合冲・紫微対照・${yearRange}三年同調曲線`,
          lockedBadge: '未解放',
          relock: 'ロックへ戻す',
          lockTitle: '双盤対照《完全合盤全書》を解放する',
          radarLockedHint: '解鎖で甲乙2人の重ね合わせ六角形レーダー＆全六巻を表示',
          chapterToc: [
            '巻首｜双人六軸・重ね合わせ六角形レーダー（強み比較・役割分担）',
            '第一巻｜原局スペック並排対照表＆五行・喜用神の相互補完診断',
            '第二巻｜四柱干支（年・月・日・時）合冲刑害の精密クロス分析',
            '第三巻｜紫微コア四宮（命・夫妻／官禄・財帛・福徳）双盤対照',
            '第四巻｜相性リズム・衝突トリガー3選＆関係修復プロトコル',
            `第五巻｜${yearRange} 三年流年の双人並走スコア対比＆四化（祿・忌）対照`,
            '第六巻｜二人の生活リズムと振り返りの問い（PDF保存可）',
          ],
          jumpLabels: [
            { id: 'compat-ch-0', label: '六軸対比図' },
            { id: 'compat-ch-1', label: '一 喜用対照' },
            { id: 'compat-ch-2', label: '二 四柱合冲' },
            { id: 'compat-ch-3', label: '三 紫微対照' },
            { id: 'compat-ch-4', label: '四 関係修復' },
            { id: 'compat-ch-5', label: '五 三年対比' },
            { id: 'compat-ch-6', label: '六 合運錦囊' },
          ],
          primaryCta: '合盤デジタル完全版を購入・解除コード取得',
          delivery: 'お届け内容：全六巻のWeb／印刷対応デジタルレポート（個別相談は含まれません）。金額・通貨・交付時期を確認後にコードをお渡しします。',
          consultationCta: '個別鑑定を別途予約する（デジタルレポートとは別料金）',
          consultationPrompt: '個別鑑定を予約したいです。料金と空き日時を教えてください。',
          codeToggle: '解放コードをお持ちの方',
          codePlaceholder: 'TK-XXXX-XXXX を入力',
          codeSubmit: '解放',
          codeVerifying: '確認中…',
          codeErr: 'コードが無効、期限切れ、または上限に達しています。',
          conciergePrompt: `「${dossier.nameA} × ${dossier.nameB}（${dossier.relationLabel}）」の完全合盤全書（双人六軸対比＋全六巻）のデジタル版を購入し、解除コードを取得したいです`,
          dossierEdition: '宋式双盤合参巻宗 · 全六巻完結版',
          wordsLabel: `約 ${dossier.estimatedWords.toLocaleString()} 字`,
          printAllBtn: '完全合盤をPDF保存',
          askMasterBtn: 'レポートについて問い合わせる',
          radarTitle: '双人六軸・重ね合わせ対比図',
          radarSub: '朱色＝甲方(A) ・ 藍青＝乙方(B)｜六角形の重なりと補完領域を一目で可視化',
          combinedLabel: '双人合算戦力',
          synergyLabel: '合盤シナジー',
          benchmarkHint: '破線＝平均基準（75点）｜赤＝甲方 / 藍＝乙方',
          showAllYears: '三年分をすべて展開（PDF推奨）',
          showSingleYear: '選択年のみ表示',
          yearMetrics: { overall: '年間総勢', career: '事業推進', wealth: '財運収穫', love: '関係・対人' },
          dosTitle: 'この年にふたりで推進すべき2点',
          dontsTitle: 'この年にふたりで避けるべき2点',
          triggersTitle: '摩擦・すれ違いのトリガー 3 選',
          repairTitle: '信頼を守る修復プロトコル 3 選',
          luckyTitle: 'ふたり専用の共通「通関五行」開運設計',
          luckyColors: '共通開運カラー',
          luckyDir: '相性の良い吉方位',
          luckySpaces: '運気が上がるデート／協業空間',
          luckyRitual: '関係のメンテナンス習慣',
          questionsTitle: '二人の相性を考える5つの問い',
          questionsHint: 'タップするとチャットに質問が入力されます',
          colDim: '比較項目',
          colVerdict: '合参判定',
          chHeadings: [
            { num: '巻一', title: '双盤原局の並排対照と五行・喜用補完', sub: '日干・身強弱・喜用神・紫微命身宮のダイレクト比較' },
            { num: '巻二', title: '四柱干支・逐柱合冲刑害クロス解析', sub: '年（原点）・月（仕事）・日（核心）・時（将来）の4層検証' },
            { num: '巻三', title: '紫微コア四宮の双盤対照', sub: '命宮・夫妻／官禄・財帛・福徳の星象クロス対比' },
            { num: '巻四', title: 'コミュニケーション設計と衝突修復心法', sub: '双方の取扱説明書・地雷3選・20分冷却プロトコル' },
            { num: '巻五', title: `${yearRange} 三年流年の双人同期曲線対比`, sub: '毎年の甲乙スコア並排比較・化祿×化忌の攻守シフト' },
            { num: '巻六', title: '二人の生活リズムと振り返りの問い', sub: '共通の五行と空間の整え方・二人の相性を考える5つの問い' },
          ],
        }
      : lang === 'zh-CN'
        ? {
            kicker: '深度付费 · 双盘六卷本合盘',
            title: `完整合盘全书 · ${dossier.relationLabel}`,
            subtitle: `双人六维对比图 ＋ 全六卷（约 ${dossier.estimatedWords.toLocaleString()} 字）｜原局对照 · 四柱合冲 · ${yearRange} 三年流年对比`,
            lockedBadge: '待解锁',
            relock: '重新锁定',
            lockTitle: '解锁本对命盘专属《六卷本完整合盘全书》',
            radarLockedHint: '解锁查看甲乙双人重叠六边形分析图与全六卷深度对比',
            chapterToc: [
              '卷首｜双人六维分析重叠六边形图（甲乙逐项对照 · 互补杠杆与主导权）',
              '卷一｜双盘原局底色并排对照表 ＋ 五行缺补与喜用神互旺深析',
              '卷二｜四柱干支（年 / 月 / 日 / 时）逐柱五合六合冲刑害全拆解',
              '卷三｜紫微核心四宫（命宫 / 夫妻官禄 / 财帛 / 福德）双盘交叉对照',
              '卷四｜双方专属相处说明书 ＋ 3 大冲突引爆点与 3 条降温修复心法',
              `卷五｜${yearRange} 三年双人流年同步曲线对比（攻守错峰与四化禄忌对照）`,
              '卷六｜共同相处节奏与延伸问题清单（可存 PDF）',
            ],
            jumpLabels: [
              { id: 'compat-ch-0', label: '双人六维对比' },
              { id: 'compat-ch-1', label: '卷一 原局对比' },
              { id: 'compat-ch-2', label: '卷二 四柱合冲' },
              { id: 'compat-ch-3', label: '卷三 紫微对照' },
              { id: 'compat-ch-4', label: '卷四 相处修复' },
              { id: 'compat-ch-5', label: '卷五 三年对比' },
              { id: 'compat-ch-6', label: '卷六 合运锦囊' },
            ],
            primaryCta: '购买完整合盘数字报告 · 获取解锁码',
            delivery: '交付内容：全六卷网页／可打印数字报告（不含一对一人工咨询）。向客服核对币种、金额与交付时间后发码解锁。',
            consultationCta: '如需一对一人工看盘，请另行预约（与数字报告分开计费）',
            consultationPrompt: '想预约一对一人工看盘，请告知费用和可预约时间。',
            codeToggle: '已有专属解锁码？输入开启',
            codePlaceholder: '输入私聊获取的 TK-XXXX-XXXX',
            codeSubmit: '验证开启',
            codeVerifying: '验证中…',
            codeErr: '解锁码无效、已过期或次数已用完，请联系小助手确认。',
            conciergePrompt: `想购买数字报告并获取解锁码：「${dossier.nameA} × ${dossier.nameB}（${dossier.relationLabel}）」的完整合盘全书（含双人六维对比图与三年流年对照）`,
            dossierEdition: '宋式双盘合参卷宗 · 全六卷完结本',
            wordsLabel: `约 ${dossier.estimatedWords.toLocaleString()} 字`,
            printAllBtn: '导出完整合盘 PDF',
            askMasterBtn: '咨询报告内容',
            radarTitle: '双人六维对比图',
            radarSub: '朱砂红＝甲方 (A) · 靛青蓝＝乙方 (B)｜一眼看清双强共振与强弱互补轴',
            combinedLabel: '双人综合参考分',
            synergyLabel: '合运协同分',
            benchmarkHint: '虚线框 = 75 分基准线｜红框 = 甲方 / 蓝框 = 乙方',
            showAllYears: '展开全部三年（适合存 PDF）',
            showSingleYear: '仅看所选年份',
            yearMetrics: { overall: '年度总势', career: '事业推进', wealth: '财运兑现', love: '情感人际' },
            dosTitle: '本年最适合两人共同推进的 2 件事',
            dontsTitle: '本年两人必须共同避开的 2 个雷区',
            triggersTitle: '最易引发摩擦的 3 个引爆点',
            repairTitle: '快速降温与修复关系的 3 条心法',
            luckyTitle: '双方专属「通关喜用五行」合运配置单',
            luckyColors: '共同旺运色系',
            luckyDir: '双方吉利方位',
            luckySpaces: '最旺感情／合作的约会与共事空间',
            luckyRitual: '每月关系保鲜仪式',
            questionsTitle: '5 个合盘延伸思考问题清单',
            questionsHint: '点击问题可将内容带入对话窗口',
            colDim: '核心对比维度',
            colVerdict: '合参判词',
            chHeadings: [
              { num: '卷一', title: '双盘原局并排对照与喜用五行互补', sub: '日主强弱 · 喜用互旺 · 五行百分比双柱对比' },
              { num: '卷二', title: '四柱干支逐柱合冲刑害深拆', sub: '年柱缘起 · 月柱协作 · 日柱灵魂 · 时柱长远' },
              { num: '卷三', title: '紫微核心四宫双盘交叉对照', sub: '命宫 · 夫妻／官禄 · 财帛 · 福德星象并排拆解' },
              { num: '卷四', title: '相处模式、冲突雷区与破局心法', sub: '甲乙沟通说明书 · 3 大摩擦点 · 20 分钟降温协议' },
              { num: '卷五', title: `${yearRange} 未来三年双人流年同步对比`, sub: '甲乙年度四维得分 PK · 流年化禄与化忌攻守错峰' },
              { num: '卷六', title: '共同相处节奏与延伸问题清单', sub: '通关五行 · 共同空间方位 · 5 个合盘延伸思考问题清单' },
            ],
          }
        : {
            kicker: '深度付費 · 雙盤六卷本合盤',
            title: `完整合盤全書 · ${dossier.relationLabel}`,
            subtitle: `雙人六維對比圖 ＋ 全六卷（約 ${dossier.estimatedWords.toLocaleString()} 字）｜原局對照 · 四柱合沖 · ${yearRange} 三年流年對比`,
            lockedBadge: '待解鎖',
            relock: '重新鎖定',
            lockTitle: '解鎖本對命盤專屬《六卷本完整合盤全書》',
            radarLockedHint: '解鎖查看甲乙雙人重疊六邊形分析圖與全六卷深度對比',
            chapterToc: [
              '卷首｜雙人六維分析重疊六邊形圖（甲乙逐項對照 · 互補槓桿與主導權）',
              '卷一｜雙盤原局底色並列對照表 ＋ 五行缺補與喜用神互旺深析',
              '卷二｜四柱干支（年／月／日／時）逐柱五合六合沖刑害全拆解',
              '卷三｜紫微核心四宮（命宮／夫妻官祿／財帛／福德）雙盤交叉對照',
              '卷四｜雙方專屬相處說明書 ＋ 3 大衝突引爆點與 3 條降溫修復心法',
              `卷五｜${yearRange} 三年雙人流年同步曲線對比（攻守錯峰與四化祿忌對照）`,
              '卷六｜共同相處節奏與延伸問題清單（可存 PDF）',
            ],
            jumpLabels: [
              { id: 'compat-ch-0', label: '雙人六維對比' },
              { id: 'compat-ch-1', label: '卷一 原局對比' },
              { id: 'compat-ch-2', label: '卷二 四柱合沖' },
              { id: 'compat-ch-3', label: '卷三 紫微對照' },
              { id: 'compat-ch-4', label: '卷四 相處修復' },
              { id: 'compat-ch-5', label: '卷五 三年對比' },
              { id: 'compat-ch-6', label: '卷六 合運錦囊' },
            ],
            primaryCta: '購買完整合盤數位報告 · 取得解鎖碼',
            delivery: '交付內容：全六卷網頁／可列印數位報告（不含一對一人工諮詢）。向客服核對幣別、金額與交付時間後發碼解鎖。',
            consultationCta: '如需一對一人工看盤，請另行預約（與數位報告分開計費）',
            consultationPrompt: '想預約一對一人工看盤，請告知費用和可預約時間。',
            codeToggle: '已有專屬解鎖碼？輸入開啟',
            codePlaceholder: '輸入私訊獲取的 TK-XXXX-XXXX',
            codeSubmit: '驗證開啟',
            codeVerifying: '驗證中…',
            codeErr: '解鎖碼無效、已過期或次數已用完，請聯繫小助手確認。',
            conciergePrompt: `想購買數位報告並取得解鎖碼：「${dossier.nameA} × ${dossier.nameB}（${dossier.relationLabel}）」的完整合盤全書（含雙人六維對比圖與三年流年對照）`,
            dossierEdition: '宋式雙盤合參卷宗 · 全六卷完結本',
            wordsLabel: `約 ${dossier.estimatedWords.toLocaleString()} 字`,
            printAllBtn: '匯出完整合盤 PDF',
            askMasterBtn: '諮詢報告內容',
            radarTitle: '雙人六維對比圖',
            radarSub: '硃砂紅＝甲方 (A) · 靛青藍＝乙方 (B)｜一眼看清雙強共振與強弱互補軸',
            combinedLabel: '雙人綜合參考分',
            synergyLabel: '合運協同分',
            benchmarkHint: '虛線框 = 75 分基準線｜紅框 = 甲方／藍框 = 乙方',
            showAllYears: '展開全部三年（適合存 PDF）',
            showSingleYear: '僅看所選年份',
            yearMetrics: { overall: '年度總勢', career: '事業推進', wealth: '財運兌現', love: '情感人際' },
            dosTitle: '本年最適合兩人共同推進的 2 件事',
            dontsTitle: '本年兩人必須共同避開的 2 個雷區',
            triggersTitle: '最易引發摩擦的 3 個引爆點',
            repairTitle: '快速降溫與修復關係的 3 條心法',
            luckyTitle: '雙方專屬「通關喜用五行」合運配置單',
            luckyColors: '共同旺運色系',
            luckyDir: '雙方吉利方位',
            luckySpaces: '最旺感情／合作的約會與共事空間',
            luckyRitual: '每月關係保鮮儀式',
            questionsTitle: '5 個合盤延伸思考問題清單',
            questionsHint: '點擊問題可將內容帶入對話視窗',
            colDim: '核心對比維度',
            colVerdict: '合參判詞',
            chHeadings: [
              { num: '卷一', title: '雙盤原局並列對照與喜用五行互補', sub: '日主強弱 · 喜用互旺 · 五行百分比雙柱對比' },
              { num: '卷二', title: '四柱干支逐柱合沖刑害深拆', sub: '年柱緣起 · 月柱協作 · 日柱靈魂 · 時柱長遠' },
              { num: '卷三', title: '紫微核心四宮雙盤交叉對照', sub: '命宮 · 夫妻／官祿 · 財帛 · 福德星象並列拆解' },
              { num: '卷四', title: '相處模式、衝突雷區與破局心法', sub: '甲乙溝通說明書 · 3 大摩擦點 · 20 分鐘降溫協議' },
              { num: '卷五', title: `${yearRange} 未來三年雙人流年同步對比`, sub: '甲乙年度四維得分 PK · 流年化祿與化忌攻守錯峰' },
              { num: '卷六', title: '共同相處節奏與延伸問題清單', sub: '通關五行 · 共同空間方位 · 5 個合盤延伸思考問題清單' },
            ],
          };

  const handleCodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = codeInput.trim().toUpperCase();
    if (!cleaned || verifying) return;
    setVerifying(true);
    setCodeError('');
    try {
      const res = await fetch('/api/unlock/verify', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: cleaned, ref: getStoredRef() }),
      });
      if (res.ok) {
        setUnlocked(true);
        setShowCodeBox(false);
        setCodeInput('');
      } else {
        setCodeError(ui.codeErr);
      }
    } catch {
      setCodeError(ui.codeErr);
    } finally {
      setVerifying(false);
    }
  };

  const reportId = (id: string) => isSampleMode ? 'sample-' + id : id;
  const jumpToChapter = (id: string) => {
    document.getElementById(reportId(id))?.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      block: 'start',
    });
  };

  const renderYearSyncBlock = (yr: CompatYearSyncItem) => {
    const st = SYNC_STYLES[yr.syncType];
    return (
      <div key={yr.year} className="space-y-4 pt-2">
        {/* Year Sync Header */}
        <div className={`rounded-2xl border p-4 sm:p-5 space-y-4 ${st.bg} ${st.border}`}>
          <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-[#E5DEC9]/80 pb-3">
            <div className="space-y-0.5">
              <div className="text-xs font-mono tabular-nums text-[#7A7267]">
                {yr.year} · {yr.ganZhi}年
              </div>
              <h4 className={`text-base sm:text-lg font-serif font-semibold ${st.text}`}>
                {yr.syncLabel}
              </h4>
              <p className="text-xs text-[#4A463F]">{yr.jointTheme}</p>
            </div>
            <div className="flex items-center gap-4 font-mono tabular-nums">
              <div className="text-right">
                <div className="text-[10.5px] text-[#B25749]">{dossier.nameA}</div>
                <div className="text-xl font-serif font-semibold text-[#B25749]">{yr.scoreA}</div>
              </div>
              <span className="text-xs text-[#A89F92]">vs</span>
              <div className="text-left">
                <div className="text-[10.5px] text-[#2F5D73]">{dossier.nameB}</div>
                <div className="text-xl font-serif font-semibold text-[#2F5D73]">{yr.scoreB}</div>
              </div>
            </div>
          </div>

          {/* 4-Axis Dual Comparison Meters */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <DualCompareMeter
              label={ui.yearMetrics.overall}
              valA={yr.scoreA}
              valB={yr.scoreB}
              nameA={dossier.nameA}
              nameB={dossier.nameB}
            />
            <DualCompareMeter
              label={ui.yearMetrics.career}
              valA={yr.careerA}
              valB={yr.careerB}
              nameA={dossier.nameA}
              nameB={dossier.nameB}
            />
            <DualCompareMeter
              label={ui.yearMetrics.wealth}
              valA={yr.wealthA}
              valB={yr.wealthB}
              nameA={dossier.nameA}
              nameB={dossier.nameB}
            />
            <DualCompareMeter
              label={ui.yearMetrics.love}
              valA={yr.loveA}
              valB={yr.loveB}
              nameA={dossier.nameA}
              nameB={dossier.nameB}
            />
          </div>
        </div>

        {/* Side-by-Side Sihua Lu & Ji Comparison */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <div className="rounded-xl bg-[#FCFBF8] border border-[#E5C8C2] p-4 space-y-2">
            <div className="text-xs font-serif font-semibold text-[#B25749]">
              {dossier.nameA} · {yr.year} 四化焦點
            </div>
            <div className="space-y-1 text-xs text-[#3F3C36]">
              <div>
                <span className="font-semibold text-[#24684B]">祿：</span>
                {yr.luPalaceA}
              </div>
              <div>
                <span className="font-semibold text-[#B25749]">忌：</span>
                {yr.jiPalaceA}
              </div>
            </div>
          </div>
          <div className="rounded-xl bg-[#FCFBF8] border border-[#C6D5DF] p-4 space-y-2">
            <div className="text-xs font-serif font-semibold text-[#2F5D73]">
              {dossier.nameB} · {yr.year} 四化焦點
            </div>
            <div className="space-y-1 text-xs text-[#3F3C36]">
              <div>
                <span className="font-semibold text-[#24684B]">祿：</span>
                {yr.luPalaceB}
              </div>
              <div>
                <span className="font-semibold text-[#B25749]">忌：</span>
                {yr.jiPalaceB}
              </div>
            </div>
          </div>
        </div>

        <p className="text-xs sm:text-[13px] text-[#35322D] leading-[1.85]">{yr.deepComparison}</p>

        {/* Joint Dos & Don'ts */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <div className="rounded-xl bg-[#F3F8F5] border border-[#CFE0D5] p-4 space-y-2">
            <div className="text-xs font-semibold text-[#24684B] flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5" />
              <span>{ui.dosTitle}</span>
            </div>
            <ul className="space-y-1.5 text-xs text-[#2F463A] leading-relaxed">
              {yr.jointDos.map((item, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="font-mono text-[11px] text-[#24684B] shrink-0">0{i + 1}.</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl bg-[#FDF5F3] border border-[#E7CBC5] p-4 space-y-2">
            <div className="text-xs font-semibold text-[#B25749] flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>{ui.dontsTitle}</span>
            </div>
            <ul className="space-y-1.5 text-xs text-[#59352F] leading-relaxed">
              {yr.jointDonts.map((item, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="font-mono text-[11px] text-[#B25749] shrink-0">0{i + 1}.</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    );
  };

  // ========================
  // LOCKED VIEW (High-Conversion Paywall Card with Blurred Dual Hexagon Preview)
  // ========================
  if (!unlocked) {
    return (
      <aside
        id={reportId('compat-unlock-panel')}
        className="relative bg-[#FCFBF8] border border-[#DDD5C7] rounded-2xl p-5 sm:p-6 flex flex-col justify-between overflow-hidden h-full scroll-mt-20 print-card"
      >
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-3 border-b border-[#EDE8DF] pb-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-medium text-[#B25749]">
                <span>{ui.kicker}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-[#7A5D3A]">{priceLabel}</span>
              </div>
              <h2 className="text-lg sm:text-xl font-serif font-semibold text-[#1E1D1B]">
                {ui.title}
              </h2>
              <p className="text-[11px] text-[#7C756A]">{ui.subtitle}</p>
              <div className="pt-2 text-[#55456D]">
                <PolicyLinks lang={lang} email={settings?.supportEmail} />
              </div>
            </div>
            <div className="inline-flex items-center gap-1 text-[11px] text-[#B25749] shrink-0 mt-0.5 whitespace-nowrap">
              <Lock className="w-3.5 h-3.5" />
              <span>{ui.lockedBadge}</span>
            </div>
          </div>

          {/* Personalized Pair Teaser Strip */}
          <div className="rounded-xl bg-[#F6F3EC] border border-[#E5DFD5] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#4A463F]">
            <span className="font-serif font-semibold text-[#1E1D1B]">
              {dossier.nameA} × {dossier.nameB} · {result.score}%
            </span>
            <span className="font-mono text-[#8C7A62] tabular-nums">
              {ui.wordsLabel} · {dossier.dossierCode}
            </span>
          </div>

          {/* Full 6-Chapter + Dual Radar TOC */}
          <div className="space-y-2">
            <div className="text-[11px] font-medium text-[#7A6A55] flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-[#B25749]" />
              <span>{ui.lockTitle}</span>
            </div>
            <ul className="space-y-1.5 bg-[#FAF8F4] border border-[#EAE3D8] rounded-xl p-3.5 text-[11.5px] text-[#3F3C36]">
              {ui.chapterToc.map((line, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2 pb-1.5 last:pb-0 border-b border-[#EFEAE0] last:border-b-0"
                >
                  <Check className="w-3.5 h-3.5 text-[#B25749] shrink-0 mt-0.5" />
                  <span className="leading-snug">{line}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Blurred Authentic Dual-Overlay Hexagon & Comparison Teaser */}
          <div className="relative rounded-xl border border-[#E8E1D5] bg-[#FCFBF8] p-3.5 overflow-hidden">
            <div
              className="grid grid-cols-12 gap-3 items-center blur-[3.5px] select-none pointer-events-none opacity-65"
              aria-hidden="true"
            >
              <div className="col-span-5">
                <DualHexagonComparisonRadar dualRadar={dossier.dualRadar} compact />
              </div>
              <div className="col-span-7 space-y-2">
                <div className="text-xs font-serif font-semibold text-[#1E1D1B]">
                  {dossier.dualRadar.synergyTitle}
                </div>
                <p className="text-[11px] text-[#4A463F] leading-relaxed">
                  {dossier.chapter1.xiyongDeep.slice(0, 95)}
                </p>
                <p className="text-[11px] text-[#4A463F] leading-relaxed">
                  {dossier.dualRadar.dominanceVerdict}
                </p>
              </div>
            </div>
            <div className="absolute inset-0 bg-gradient-to-t from-[#FCFBF8] via-[#FCFBF8]/65 to-transparent flex items-end justify-center pb-2.5 px-3">
              <span className="text-[11px] text-[#7A5D3A] font-medium text-center">
                {ui.radarLockedHint}
              </span>
            </div>
          </div>

          {/* Primary Booking & Unlock Code Actions */}
          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              onClick={() => {
                if (checkout) window.open(checkout, '_blank', 'noopener,noreferrer');
                else if (onOpenBooking) onOpenBooking('compat_deep');
                else onOpenConcierge(ui.conciergePrompt);
              }}
              className="w-full min-h-11 py-2 px-4 rounded-xl bg-[#B25749] text-[#FCFBF8] text-xs sm:text-sm font-medium hover:bg-[#9D4A3D] transition-colors inline-flex items-center justify-center gap-2 shadow-xs cursor-pointer"
            >
              {!checkout && <MessageCircle className="w-4 h-4 shrink-0" />}
              <span>{ui.primaryCta}</span>
            </button>

            <p className="text-xs leading-relaxed text-[#514665]">{checkout ? digitalBilling[lang].delivery : ui.delivery}</p>
            <button
              type="button"
              onClick={() => onOpenConcierge(ui.consultationPrompt)}
              className="w-full min-h-11 px-3 py-2 rounded-xl border border-[#DCD6E6] text-xs leading-relaxed text-[#513A72] hover:bg-[#F8F5FC] cursor-pointer"
            >
              {ui.consultationCta}
            </button>

            {onOpenSampleReport && (
              <button
                type="button"
                onClick={onOpenSampleReport}
                className="w-full min-h-11 px-3.5 rounded-xl border border-[#D9B468] bg-[#FAF4EA] hover:bg-[#F3E9D6] text-[#3B1973] text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5 text-[#D9483B]" />
                <span>
                  {lang === 'ja-JP'
                    ? '解鎖前に「完全合盤サンプル書」を試読する'
                    : lang === 'zh-CN'
                      ? '解锁前先试阅《完整合盘样本报告》'
                      : '解鎖前先試閱《完整合盤樣本報告》'}
                </span>
              </button>
            )}

            {!showCodeBox ? (
              <div className="flex items-center justify-center gap-4 text-[11px] text-[#7A6A55] pt-0.5">
                <button
                  type="button"
                  onClick={() => setShowCodeBox(true)}
                  className="min-h-11 inline-flex items-center gap-1 hover:text-[#1E1D1B] underline underline-offset-4 transition-colors cursor-pointer"
                >
                  <KeyRound className="w-3 h-3" />
                  <span>{ui.codeToggle}</span>
                </button>
                {onOpenBooking && (
                  <button
                    type="button"
                    onClick={() => onOpenConcierge(ui.conciergePrompt)}
                    className="min-h-11 hover:text-[#1E1D1B] underline underline-offset-4 transition-colors cursor-pointer"
                  >
                    {lang === 'ja-JP' ? '直接QR相談' : lang === 'zh-TW' ? '直接掃碼私訊' : '直接扫码私聊'}
                  </button>
                )}
              </div>
            ) : (
              <form onSubmit={handleCodeSubmit} className="space-y-1.5 pt-1">
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={codeInput}
                    onChange={(e) => {
                      setCodeInput(e.target.value);
                      setCodeError('');
                    }}
                    placeholder={ui.codePlaceholder}
                    className="flex-1 h-9 px-3 rounded-lg bg-[#FCFBF8] border border-[#CFC7BA] text-xs font-mono text-[#1E1D1B] focus:outline-none focus:border-[#B25749]"
                  />
                  <button
                    type="submit"
                    disabled={verifying}
                    className="h-9 px-3.5 rounded-lg bg-[#1E1D1B] text-[#FCFBF8] text-xs font-medium hover:bg-[#32302C] disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {verifying ? ui.codeVerifying : ui.codeSubmit}
                  </button>
                </div>
                {codeError && (
                  <div className="text-[11px] text-[#B25749] text-left">{codeError}</div>
                )}
              </form>
            )}
          </div>
        </div>
      </aside>
    );
  }

  // ========================
  // UNLOCKED VIEW (Full-Width 6-Chapter Song Editorial Dual Comparison Dossier)
  // ========================
  return (
    <article
      id={reportId('compat-unlock-panel')}
      className="reading-report min-w-0 bg-[#FCFBF8] border border-[#D8CFC0] rounded-2xl p-3.5 sm:p-8 lg:p-10 space-y-10 scroll-mt-20 print-card"
    >
      {/* Editorial Masthead */}
      <header className="border-b border-[#DFD7C8] pb-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2 text-[#8C7A62]">
            <span className="font-mono tracking-wider text-[#B25749] font-semibold">
              {dossier.dossierCode}
            </span>
            <span aria-hidden="true">·</span>
            <span>{ui.dossierEdition}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{ui.wordsLabel}</span>
          </div>

          <div className="flex items-center gap-2.5 no-print">
            {isSampleMode ? (
              <span className="px-2.5 py-1 rounded-lg bg-[#FAF2EE] border border-[#E5C1B5] text-[11px] font-semibold text-[#B25749]">
                {lang === 'ja-JP' ? '公開サンプル試読中' : lang === 'zh-CN' ? '公开样本试阅中' : '公開樣本試閱中'}
              </span>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="h-8 px-3 rounded-lg border border-[#CFC7BA] bg-[#F6F3EC] hover:bg-[#EDE8DF] text-xs text-[#1E1D1B] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-[#6A655D]" />
                  <span>{ui.printAllBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setUnlocked(false)}
                  className="h-8 px-2.5 rounded-lg text-[11px] text-[#6A655D] hover:text-[#1E1D1B] inline-flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Unlock className="w-3.5 h-3.5 text-[#2E7D5B]" />
                  <span>{ui.relock}</span>
                </button>
              </>
            )}
          </div>
        </div>

        <div className="space-y-2">
          <h2 className="text-2xl sm:text-3xl font-serif font-semibold text-[#1E1D1B] tracking-wide">
            <span className="text-[#B25749]">{dossier.nameA}</span>
            <span className="mx-2 text-[#A89F92] font-normal">×</span>
            <span className="text-[#2F5D73]">{dossier.nameB}</span>
            <span className="mx-2 text-[#C9C0B1] font-normal">·</span>
            <span>{ui.title}</span>
          </h2>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6A655D] font-mono tabular-nums">
            <span>
              A: {result.chartA.bazi.pillars.map((p) => `${p.gan}${p.zhi}`).join(' ')}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              B: {result.chartB.bazi.pillars.map((p) => `${p.gan}${p.zhi}`).join(' ')}
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-[#B25749] font-semibold">
              {dossier.relationLabel} {result.score}%
            </span>
          </div>
        </div>

        {/* Single-Line Quick-Jump Chapter Rail */}
        <nav
          aria-label="Compatibility Dossier Chapters"
          className="flex flex-wrap items-center gap-1.5 pt-2 no-print"
        >
          {ui.jumpLabels.map((ch) => (
            <button
              key={ch.id}
              type="button"
              onClick={() => jumpToChapter(ch.id)}
              className="h-11 sm:h-8 px-3 rounded-lg bg-[#F5F1E9] hover:bg-[#1E1D1B] text-[#4A463F] hover:text-[#FCFBF8] text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {ch.label}
            </button>
          ))}
        </nav>
      </header>

      {/* ==================== OPENING SHOWCASE: DUAL-OVERLAY 6-AXIS COMBAT POWER COMPARISON ==================== */}
      <section
        id={reportId('compat-ch-0')}
        className="rounded-2xl bg-[#FAF7F1] border border-[#E2DACB] p-5 sm:p-7 space-y-6 scroll-mt-24"
      >
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5DEC9] pb-4">
          <div className="space-y-1">
            <div className="text-xs font-serif text-[#B25749] tracking-widest">
              {ui.radarTitle} · {dossier.dualRadar.synergyTitle}
            </div>
            <h3 className="text-xl font-serif font-semibold text-[#1E1D1B]">
              {ui.radarTitle}
            </h3>
            <p className="text-xs text-[#6A6154]">{ui.radarSub}</p>
          </div>

          <div className="flex items-center gap-5">
            <div className="text-right">
              <div className="text-[11px] text-[#7A7267]">{ui.combinedLabel}</div>
              <div className="text-2xl font-serif font-semibold tabular-nums text-[#1E1D1B]">
                {dossier.dualRadar.combinedPowerIndex}
                <span className="text-xs font-sans text-[#8C8479] ml-0.5">/ 1200</span>
              </div>
            </div>
            <div className="h-9 w-px bg-[#DFD7C8]" aria-hidden="true" />
            <div className="flex items-center gap-2.5">
              <div className="w-11 h-11 rounded-xl border border-[#B25749]/40 bg-[#FCFBF8] flex items-center justify-center font-serif text-xl font-bold text-[#B25749]">
                {dossier.dualRadar.synergyGrade}
              </div>
              <div className="text-left">
                <div className="text-[11px] text-[#7A7267]">{ui.synergyLabel}</div>
                <div className="text-base font-mono font-semibold tabular-nums text-[#B25749]">
                  {dossier.dualRadar.synergyScore}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Left: Dual-Overlay Hexagon SVG + Legend */}
          <div className="lg:col-span-5 rounded-xl bg-[#FCFBF8] border border-[#E6DFD3] p-4 flex flex-col items-center space-y-3">
            <DualHexagonComparisonRadar dualRadar={dossier.dualRadar} />
            <div className="w-full grid grid-cols-2 gap-2 pt-1 border-t border-[#EFEAE0] text-[11px]">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#B25749] shrink-0" />
                <div className="truncate">
                  <span className="font-serif font-semibold text-[#1E1D1B]">{dossier.nameA}</span>
                  <span className="ml-1.5 font-mono text-[#B25749] tabular-nums">
                    {dossier.dualRadar.radarA.rankLetter} · {dossier.dualRadar.radarA.powerIndex}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#2F5D73] shrink-0" />
                <div className="truncate">
                  <span className="font-serif font-semibold text-[#1E1D1B]">{dossier.nameB}</span>
                  <span className="ml-1.5 font-mono text-[#2F5D73] tabular-nums">
                    {dossier.dualRadar.radarB.rankLetter} · {dossier.dualRadar.radarB.powerIndex}
                  </span>
                </div>
              </div>
            </div>
            <div className="text-[10.5px] text-[#8C8274] font-mono text-center">
              {ui.benchmarkHint}
            </div>
          </div>

          {/* Right: 6-Axis Head-to-Head Comparison Cards */}
          <div className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {dossier.dualRadar.axes.map((ax) => {
                const deltaStr =
                  ax.delta === 0 ? '±0' : ax.delta > 0 ? `A +${ax.delta}` : `B +${Math.abs(ax.delta)}`;
                return (
                  <div
                    key={ax.key}
                    className="rounded-xl bg-[#FCFBF8] border border-[#E6DFD3] p-3.5 space-y-2"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs font-serif font-semibold text-[#1E1D1B]">
                        {ax.label}
                      </span>
                      <span className="text-[10.5px] font-medium text-[#7A5D3A]">
                        {ax.synergyLabel} · <span className="font-mono tabular-nums">{deltaStr}</span>
                      </span>
                    </div>

                    {/* Dual Stacked Bars A vs B */}
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-mono text-[#B25749] w-6 shrink-0">A</span>
                        <div className="flex-1 h-1.5 rounded-full bg-[#EFE9DF] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#B25749]"
                            style={{ width: `${ax.scoreA}%` }}
                          />
                        </div>
                        <span className="text-[11px] font-mono font-semibold tabular-nums text-[#B25749] w-11 text-right shrink-0">
                          {ax.scoreA} {ax.gradeA}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-mono text-[#2F5D73] w-6 shrink-0">B</span>
                        <div className="flex-1 h-1.5 rounded-full bg-[#EFE9DF] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#2F5D73]"
                            style={{ width: `${ax.scoreB}%` }}
                          />
                        </div>
                        <span className="text-[11px] font-mono font-semibold tabular-nums text-[#2F5D73] w-11 text-right shrink-0">
                          {ax.scoreB} {ax.gradeB}
                        </span>
                      </div>
                    </div>

                    <p className="text-[11px] text-[#6A6258] leading-snug">{ax.synergyNote}</p>
                  </div>
                );
              })}
            </div>

            <div className="rounded-xl bg-[#F3F0E8] border border-[#E2DACB] p-3.5 space-y-1 text-xs">
              <div className="font-serif font-semibold text-[#1E1D1B]">
                {dossier.dualRadar.dominanceVerdict}
              </div>
              <div className="text-[11.5px] text-[#7A5D3A] font-mono tabular-nums">
                {dossier.dualRadar.complementHighlight}
              </div>
            </div>

            <p className="text-xs sm:text-[13px] text-[#3F3C36] leading-[1.85]">
              {dossier.dualRadar.summary}
            </p>
          </div>
        </div>
      </section>

      {/* ==================== CHAPTER 1: SIDE-BY-SIDE NATAL & XIYONG COMPARISON ==================== */}
      <section id={reportId('compat-ch-1')} className="space-y-4 scroll-mt-24">
        <div className="space-y-1 border-b border-[#EDE8DF] pb-3">
          <div className="text-xs font-serif text-[#B25749] tracking-widest">
            {ui.chHeadings[0].num} · {ui.chHeadings[0].sub}
          </div>
          <h3 className="text-xl font-serif font-semibold text-[#1E1D1B]">
            {ui.chHeadings[0].title}
          </h3>
        </div>

        <div className="rounded-xl bg-[#F7F4EE] border border-[#E2DACB] p-4 sm:p-5 space-y-2">
          <div className="text-sm font-serif font-semibold text-[#B25749]">
            {dossier.chapter1.xiyongVerdictTitle}
          </div>
          <p className="text-xs sm:text-[13.5px] text-[#35322D] leading-[1.85]">
            {dossier.chapter1.xiyongDeep}
          </p>
          <p className="text-xs text-[#6A6154] pt-1">{dossier.chapter1.spiritPairNote}</p>
        </div>

        {/* Side-by-Side Natal Comparison Table */}
        <div className="overflow-x-auto rounded-xl border border-[#E5DFD5]">
          <table className="w-full text-left border-collapse text-xs sm:text-[13px]">
            <thead>
              <tr className="bg-[#F6F2EA] border-b border-[#E5DFD5] text-[#5C554B]">
                <th className="py-2.5 px-3.5 font-serif font-semibold">{ui.colDim}</th>
                <th className="py-2.5 px-3.5 font-serif font-semibold text-[#B25749]">
                  {dossier.nameA} (A)
                </th>
                <th className="py-2.5 px-3.5 font-serif font-semibold text-[#2F5D73]">
                  {dossier.nameB} (B)
                </th>
                <th className="py-2.5 px-3.5 font-serif font-semibold">{ui.colVerdict}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEAE0] bg-[#FCFBF8]">
              {dossier.chapter1.compareRows.map((row, idx) => (
                <tr key={idx}>
                  <td className="py-2.5 px-3.5 font-medium text-[#4A463F] whitespace-nowrap">
                    {row.dimension}
                  </td>
                  <td className="py-2.5 px-3.5 text-[#1E1D1B]">{row.valueA}</td>
                  <td className="py-2.5 px-3.5 text-[#1E1D1B]">{row.valueB}</td>
                  <td
                    className={`py-2.5 px-3.5 font-medium ${
                      row.tone === 'good'
                        ? 'text-[#24684B]'
                        : row.tone === 'tension'
                          ? 'text-[#B25749]'
                          : 'text-[#6A6154]'
                    }`}
                  >
                    {row.verdict}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* 5-Element Side-by-Side Percentage Comparison */}
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
          {dossier.chapter1.elementRows.map((row) => (
            <div
              key={row.element}
              className="rounded-xl bg-[#FAF8F4] border border-[#E6DFD3] p-3 space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-serif font-semibold text-[#1E1D1B]">{row.label}</span>
                <span
                  className={`text-[10px] font-medium ${
                    row.tone === 'good'
                      ? 'text-[#24684B]'
                      : row.tone === 'tension'
                        ? 'text-[#B25749]'
                        : 'text-[#7A7267]'
                  }`}
                >
                  {row.status}
                </span>
              </div>
              <div className="space-y-1 text-[11px] font-mono tabular-nums">
                <div className="flex items-center gap-1.5">
                  <span className="text-[#B25749] w-3">A</span>
                  <div className="flex-1 h-1.5 rounded-full bg-[#ECE6DC] overflow-hidden">
                    <div className="h-full bg-[#B25749]" style={{ width: `${row.pctA}%` }} />
                  </div>
                  <span className="w-8 text-right text-[#4A463F]">{row.pctA}%</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[#2F5D73] w-3">B</span>
                  <div className="flex-1 h-1.5 rounded-full bg-[#ECE6DC] overflow-hidden">
                    <div className="h-full bg-[#2F5D73]" style={{ width: `${row.pctB}%` }} />
                  </div>
                  <span className="w-8 text-right text-[#4A463F]">{row.pctB}%</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ==================== CHAPTER 2: 4-PILLAR INTERACTION MATRIX ==================== */}
      <section id={reportId('compat-ch-2')} className="space-y-4 scroll-mt-24">
        <div className="space-y-1 border-b border-[#EDE8DF] pb-3">
          <div className="text-xs font-serif text-[#B25749] tracking-widest">
            {ui.chHeadings[1].num} · {ui.chHeadings[1].sub}
          </div>
          <h3 className="text-xl font-serif font-semibold text-[#1E1D1B]">
            {ui.chHeadings[1].title}
          </h3>
        </div>

        <p className="text-xs sm:text-[13.5px] text-[#4A463F] leading-[1.85]">
          {dossier.chapter2.overview}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {dossier.chapter2.pillars.map((item, idx) => (
            <div
              key={idx}
              className={`rounded-2xl border p-4 sm:p-5 space-y-2.5 ${
                idx === 2
                  ? 'bg-[#FAF5EE] border-[#D8B9AE]'
                  : 'bg-[#FCFBF8] border-[#E5DFD5]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFEAE0] pb-2.5">
                <div>
                  <div className="text-xs font-serif font-semibold text-[#1E1D1B]">
                    {item.pillarLabel}
                  </div>
                  <div className="text-[11px] text-[#7A7267]">{item.domainLabel}</div>
                </div>
                <div className="flex items-center gap-2 font-serif text-base font-semibold">
                  <span className="text-[#B25749]">
                    {item.ganZhiA}
                    <span className="text-[10px] font-sans ml-0.5 opacity-80">({item.tenGodA})</span>
                  </span>
                  <span className="text-xs text-[#A89F92] font-sans">×</span>
                  <span className="text-[#2F5D73]">
                    {item.ganZhiB}
                    <span className="text-[10px] font-sans ml-0.5 opacity-80">({item.tenGodB})</span>
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {item.tags.map((tg, tIdx) => (
                  <span
                    key={tIdx}
                    className={`text-[11px] font-medium px-2 py-0.5 rounded-md ${
                      tg.tone === 'good'
                        ? 'bg-[#E9F3EE] text-[#24684B]'
                        : tg.tone === 'tension'
                          ? 'bg-[#FAEBE8] text-[#B25749]'
                          : 'bg-[#EFEBE2] text-[#5F5A52]'
                    }`}
                  >
                    {tg.label}
                  </span>
                ))}
              </div>

              <p className="text-xs sm:text-[13px] text-[#3F3C36] leading-[1.8]">{item.analysis}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ==================== CHAPTER 3: ZIWEI PALACE-TO-PALACE COMPARISON ==================== */}
      <section id={reportId('compat-ch-3')} className="space-y-4 scroll-mt-24">
        <div className="space-y-1 border-b border-[#EDE8DF] pb-3">
          <div className="text-xs font-serif text-[#B25749] tracking-widest">
            {ui.chHeadings[2].num} · {ui.chHeadings[2].sub}
          </div>
          <h3 className="text-xl font-serif font-semibold text-[#1E1D1B]">
            {ui.chHeadings[2].title}
          </h3>
        </div>

        <p className="text-xs sm:text-[13.5px] text-[#4A463F] leading-[1.85]">
          {dossier.chapter3.overview}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {dossier.chapter3.palacePairs.map((pair, idx) => (
            <div
              key={idx}
              className="rounded-2xl bg-[#FAF8F4] border border-[#E5DFD5] p-4 sm:p-5 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <h4 className="text-sm font-serif font-semibold text-[#1E1D1B]">
                  {pair.palaceTitle}
                </h4>
                <span className="text-[11px] font-medium text-[#24684B] shrink-0">
                  {pair.resonanceLabel}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-lg bg-[#FCFBF8] border border-[#E8CFC9] p-2.5 space-y-0.5">
                  <div className="text-[10.5px] text-[#B25749] font-medium">{dossier.nameA}</div>
                  <div className="font-serif text-[#1E1D1B] leading-snug">{pair.starsA}</div>
                </div>
                <div className="rounded-lg bg-[#FCFBF8] border border-[#CAD8E1] p-2.5 space-y-0.5">
                  <div className="text-[10.5px] text-[#2F5D73] font-medium">{dossier.nameB}</div>
                  <div className="font-serif text-[#1E1D1B] leading-snug">{pair.starsB}</div>
                </div>
              </div>

              <p className="text-xs sm:text-[13px] text-[#3F3C36] leading-[1.8]">{pair.analysis}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ==================== CHAPTER 4: COMMUNICATION PLAYBOOK, TRIGGERS & REPAIR ==================== */}
      <section id={reportId('compat-ch-4')} className="space-y-4 scroll-mt-24">
        <div className="space-y-1 border-b border-[#EDE8DF] pb-3">
          <div className="text-xs font-serif text-[#B25749] tracking-widest">
            {ui.chHeadings[3].num} · {ui.chHeadings[3].sub}
          </div>
          <h3 className="text-xl font-serif font-semibold text-[#1E1D1B]">
            {ui.chHeadings[3].title}
          </h3>
        </div>

        <p className="text-xs sm:text-[13.5px] text-[#4A463F] leading-[1.85]">
          {dossier.chapter4.rhythmOverview}
        </p>

        {/* Side-by-Side User Manuals */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-2xl bg-[#FCFBF8] border border-[#E5C8C2] p-4 sm:p-5 space-y-2">
            <div className="text-xs font-serif font-semibold text-[#B25749]">
              {dossier.nameA} · 相處使用說明書
            </div>
            <p className="text-xs sm:text-[13px] text-[#35322D] leading-[1.85]">
              {dossier.chapter4.styleA}
            </p>
          </div>
          <div className="rounded-2xl bg-[#FCFBF8] border border-[#C6D5DF] p-4 sm:p-5 space-y-2">
            <div className="text-xs font-serif font-semibold text-[#2F5D73]">
              {dossier.nameB} · 相處使用說明書
            </div>
            <p className="text-xs sm:text-[13px] text-[#35322D] leading-[1.85]">
              {dossier.chapter4.styleB}
            </p>
          </div>
        </div>

        {/* Triggers vs Repair Protocol */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl bg-[#FDF5F3] border border-[#E7CBC5] p-4 sm:p-5 space-y-2.5">
            <div className="text-xs font-semibold text-[#B25749] flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>{ui.triggersTitle}</span>
            </div>
            <ul className="space-y-2 text-xs text-[#59352F] leading-relaxed">
              {dossier.chapter4.triggers.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="font-mono text-[11px] text-[#B25749] shrink-0">0{idx + 1}.</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl bg-[#F3F8F5] border border-[#CFE0D5] p-4 sm:p-5 space-y-2.5">
            <div className="text-xs font-semibold text-[#24684B] flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5" />
              <span>{ui.repairTitle}</span>
            </div>
            <ul className="space-y-2 text-xs text-[#2F463A] leading-relaxed">
              {dossier.chapter4.repairRules.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="font-mono text-[11px] text-[#24684B] shrink-0">0{idx + 1}.</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ==================== CHAPTER 5: 3-YEAR SYNCHRONIZED FORECAST COMPARISON ==================== */}
      <section id={reportId('compat-ch-5')} className="space-y-5 scroll-mt-24">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#EDE8DF] pb-3">
          <div className="space-y-1">
            <div className="text-xs font-serif text-[#B25749] tracking-widest">
              {ui.chHeadings[4].num} · {ui.chHeadings[4].sub}
            </div>
            <h3 className="text-xl font-serif font-semibold text-[#1E1D1B]">
              {ui.chHeadings[4].title}
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2 no-print">
            {!expandAllYears && (
              <div className="inline-flex p-1 rounded-lg bg-[#EDE8DF]">
                {dossier.chapter5.years.map((yr) => (
                  <button
                    key={yr.year}
                    type="button"
                    onClick={() => setActiveYear(yr.year)}
                    className={`px-3 py-1 rounded-md text-xs font-mono tabular-nums transition-colors cursor-pointer ${
                      activeYear === yr.year
                        ? 'bg-[#FCFBF8] text-[#B25749] font-semibold shadow-2xs'
                        : 'text-[#6A655D] hover:text-[#1E1D1B]'
                    }`}
                  >
                    {yr.year} {yr.ganZhi}
                  </button>
                ))}
              </div>
            )}
            <button
              type="button"
              onClick={() => setExpandAllYears((v) => !v)}
              className="h-8 px-3 rounded-lg border border-[#CFC7BA] bg-[#FAF8F4] hover:bg-[#EDE8DF] text-xs text-[#4A463F] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Calendar className="w-3.5 h-3.5 text-[#B25749]" />
              <span>{expandAllYears ? ui.showSingleYear : ui.showAllYears}</span>
            </button>
          </div>
        </div>

        <p className="text-xs sm:text-[13.5px] text-[#4A463F] leading-[1.85]">
          {dossier.chapter5.macroSyncSummary}
        </p>

        {expandAllYears ? (
          <div className="space-y-8 divide-y divide-[#E5DEC9]">
            {dossier.chapter5.years.map((yr) => (
              <div key={yr.year} className="pt-4 first:pt-0">
                {renderYearSyncBlock(yr)}
              </div>
            ))}
          </div>
        ) : (
          renderYearSyncBlock(activeYearSync)
        )}
      </section>

      {/* ==================== CHAPTER 6: JOINT LUCKY KIT & MASTER QUESTIONS ==================== */}
      <section id={reportId('compat-ch-6')} className="space-y-5 scroll-mt-24">
        <div className="space-y-1 border-b border-[#EDE8DF] pb-3">
          <div className="text-xs font-serif text-[#B25749] tracking-widest">
            {ui.chHeadings[5].num} · {ui.chHeadings[5].sub}
          </div>
          <h3 className="text-xl font-serif font-semibold text-[#1E1D1B]">
            {ui.chHeadings[5].title}
          </h3>
        </div>

        <div className="rounded-2xl bg-[#FAF7F1] border border-[#E2DACB] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-sm font-serif font-semibold text-[#1E1D1B] flex items-center gap-1.5">
              <Compass className="w-4 h-4 text-[#B25749]" />
              <span>
                {ui.luckyTitle} · 「{dossier.chapter6.bridgeElementLabel}」
              </span>
            </div>
          </div>
          <p className="text-xs sm:text-[13px] text-[#3F3C36] leading-[1.8]">
            {dossier.chapter6.bridgeReason}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl bg-[#FCFBF8] border border-[#E6DFD3] p-3.5 space-y-1">
              <div className="text-[11px] text-[#8C7A62]">{ui.luckyColors}</div>
              <div className="font-serif font-semibold text-[#1E1D1B]">
                {dossier.chapter6.sharedColors}
              </div>
            </div>
            <div className="rounded-xl bg-[#FCFBF8] border border-[#E6DFD3] p-3.5 space-y-1">
              <div className="text-[11px] text-[#8C7A62]">{ui.luckyDir}</div>
              <div className="font-serif font-semibold text-[#1E1D1B]">
                {dossier.chapter6.sharedDirection}
              </div>
            </div>
            <div className="rounded-xl bg-[#FCFBF8] border border-[#E6DFD3] p-3.5 space-y-1">
              <div className="text-[11px] text-[#8C7A62]">{ui.luckySpaces}</div>
              <div className="text-[#35322D] leading-relaxed">{dossier.chapter6.sharedSpaces}</div>
            </div>
            <div className="rounded-xl bg-[#FCFBF8] border border-[#E6DFD3] p-3.5 space-y-1">
              <div className="text-[11px] text-[#8C7A62]">{ui.luckyRitual}</div>
              <div className="text-[#35322D] leading-relaxed">{dossier.chapter6.ritualAdvice}</div>
            </div>
          </div>
        </div>

        {/* 5 Clickable Personalized Master Questions */}
        <div className="space-y-2.5 no-print">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div className="text-sm font-serif font-semibold text-[#1E1D1B] flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#B25749]" />
              <span>{ui.questionsTitle}</span>
            </div>
            <span className="text-[11px] text-[#8C8274]">{ui.questionsHint}</span>
          </div>
          <div className="grid grid-cols-1 gap-2">
            {dossier.chapter6.followUpQuestions.map((q, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => onOpenConcierge(q)}
                className="w-full text-left rounded-xl bg-[#FCFBF8] hover:bg-[#FAF4EC] border border-[#E5DFD5] hover:border-[#B25749]/50 px-4 py-3 text-xs sm:text-[13px] text-[#2F2C27] flex items-center justify-between gap-3 transition-colors cursor-pointer"
              >
                <span className="flex items-start gap-2.5">
                  <span className="font-mono text-[11px] text-[#B25749] shrink-0 mt-0.5">
                    Q{idx + 1}
                  </span>
                  <span className="leading-snug">{q}</span>
                </span>
                <ArrowUpRight className="w-3.5 h-3.5 text-[#8C7A62] shrink-0" />
              </button>
            ))}
          </div>
        </div>

        {/* Closing Editorial Blessing + Bottom CTA */}
        <footer className="rounded-2xl bg-[#F6F2EA] border border-[#DFD6C7] p-5 sm:p-6 space-y-4">
          <p className="font-serif text-sm sm:text-[15px] text-[#1E1D1B] leading-[1.9]">
            {dossier.chapter6.closingBlessing}
          </p>
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E5DDD0] no-print">
            <button
              type="button"
              onClick={() => window.print()}
              className="h-10 px-4 rounded-xl border border-[#CFC7BA] bg-[#FCFBF8] hover:bg-[#EDE8DF] text-xs font-medium text-[#1E1D1B] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-[#6A655D]" />
              <span>{ui.printAllBtn}</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenConcierge(ui.askMasterBtn)}
              className="h-10 px-5 rounded-xl bg-[#B25749] hover:bg-[#9D4A3D] text-xs font-medium text-[#FCFBF8] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>{ui.askMasterBtn}</span>
            </button>
          </div>
        </footer>
      </section>
    </article>
  );
}
