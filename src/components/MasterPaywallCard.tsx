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
  Star,
  ArrowUpRight,
  BookOpen,
  Eye,
} from 'lucide-react';
import type { FullChartResult } from '../lib/astroEngine';
import type { Lang, UIStrings } from '../lib/i18n';
import type { BookingServiceType, SiteSettings } from '../lib/cmsTypes';
import { getStoredRef } from '../lib/memberClient';
import {
  buildMasterDossier,
  MONTHLY_SCORE_SPEC as spec,
  type MasterCombatRadar,
  type MasterYearDeepReport,
} from '../lib/masterReportEngine';

interface MasterPaywallCardProps {
  chart: FullChartResult;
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

const SIHUA_BADGE_STYLES: Record<string, { bg: string; border: string; text: string }> = {
  祿: { bg: 'bg-[#2E7D5B]', border: 'border-[#2E7D5B]/25', text: 'text-[#2E7D5B]' },
  權: { bg: 'bg-[#9E6A32]', border: 'border-[#9E6A32]/25', text: 'text-[#9E6A32]' },
  科: { bg: 'bg-[#2A6496]', border: 'border-[#2A6496]/25', text: 'text-[#2A6496]' },
  忌: { bg: 'bg-[#B25749]', border: 'border-[#B25749]/30', text: 'text-[#B25749]' },
};

const MONTH_TIER_STYLES: Record<
  'peak' | 'good' | 'steady' | 'caution',
  { card: string; label: string; score: string }
> = {
  peak: {
    card: 'bg-[#F3F8F5] border-[#B6D4C4]',
    label: 'text-[#24684B]',
    score: 'text-[#24684B]',
  },
  good: {
    card: 'bg-[#FCFBF8] border-[#DFD9CE]',
    label: 'text-[#4F6B5D]',
    score: 'text-[#3F574B]',
  },
  steady: {
    card: 'bg-[#F8F6F1] border-[#E5DFD5]',
    label: 'text-[#7A6F62]',
    score: 'text-[#6A655D]',
  },
  caution: {
    card: 'bg-[#FDF5F3] border-[#E5C1BA]',
    label: 'text-[#B25749]',
    score: 'text-[#B25749]',
  },
};

function ScoreMeter({
  label,
  value,
  accent = 'bg-[#B25749]',
}: {
  label: string;
  value: number;
  accent?: string;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-[#5C574F]">{label}</span>
        <span className="font-mono tabular-nums font-semibold text-[#1E1D1B]">{value}</span>
      </div>
      <div className="h-1.5 rounded-full bg-[#ECE6DC] overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${accent}`}
          style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
        />
      </div>
    </div>
  );
}

function MasterHexagonRadar({
  radar,
  compact = false,
}: {
  radar: MasterCombatRadar;
  compact?: boolean;
}) {
  const cx = 180;
  const cy = 160;
  const R = compact ? 74 : 102;
  const levels = [20, 40, 60, 80, 100];

  const getPoint = (idx: number, pct: number) => {
    const angle = (-90 + idx * 60) * (Math.PI / 180);
    const r = (pct / 100) * R;
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
    };
  };

  const ringPolygon = (pct: number) =>
    radar.axes
      .map((_, i) => {
        const pt = getPoint(i, pct);
        return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
      })
      .join(' ');

  const dataPoints = radar.axes.map((axis, i) => getPoint(i, axis.score));
  const dataPolygon = dataPoints.map((pt) => `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`).join(' ');
  const benchmarkPolygon = ringPolygon(75);

  return (
    <svg
      viewBox={compact ? '60 52 240 216' : '0 0 360 320'}
      className="w-full h-auto max-w-[360px] mx-auto select-none"
      role="img"
      aria-label={`Combat power hexagon radar: ${radar.rankLetter} (${radar.totalScore}/100)`}
    >
      <defs>
        <linearGradient id="tokinekoRadarFill" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#B25749" stopOpacity="0.26" />
          <stop offset="100%" stopColor="#B6955E" stopOpacity="0.16" />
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

      {/* 6 Radial Axes */}
      {radar.axes.map((axis, i) => {
        const outer = getPoint(i, 100);
        return (
          <line
            key={axis.key}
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
        points={benchmarkPolygon}
        fill="none"
        stroke="#B6955E"
        strokeOpacity={0.5}
        strokeWidth={1}
        strokeDasharray="3 3"
      />

      {/* Scale Ticks on Top Axis */}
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

      {/* Combat Power Data Polygon */}
      <polygon
        points={dataPolygon}
        fill="url(#tokinekoRadarFill)"
        stroke="#B25749"
        strokeWidth={2.2}
        strokeLinejoin="round"
      />

      {/* Vertex Nodes */}
      {dataPoints.map((pt, i) => {
        const axis = radar.axes[i];
        const isPeak = axis.key === radar.peakAxis.key;
        return (
          <g key={axis.key}>
            {isPeak && (
              <circle
                cx={pt.x}
                cy={pt.y}
                r={compact ? 6.5 : 8}
                fill="#B6955E"
                fillOpacity={0.22}
              />
            )}
            <circle
              cx={pt.x}
              cy={pt.y}
              r={compact ? 3.5 : 4.6}
              fill="#FCFBF8"
              stroke={isPeak ? '#9E6A32' : '#B25749'}
              strokeWidth={2}
            />
          </g>
        );
      })}

      {/* Center Rank Seal */}
      <circle
        cx={cx}
        cy={cy}
        r={compact ? 20 : 25}
        fill="#FCFBF8"
        fillOpacity={0.92}
        stroke="#DFD5C3"
        strokeWidth={1}
      />
      <text
        x={cx}
        y={cy - (compact ? 1 : 2)}
        textAnchor="middle"
        fontSize={compact ? '13' : '16'}
        fontWeight="700"
        fill="#B25749"
        fontFamily="Georgia, 'Noto Serif TC', 'Noto Serif SC', serif"
      >
        {radar.rankLetter}
      </text>
      <text
        x={cx}
        y={cy + (compact ? 11 : 13)}
        textAnchor="middle"
        fontSize={compact ? '8.5' : '9.5'}
        fill="#6A6154"
        fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
      >
        {radar.totalScore.toFixed(1)}
      </text>

      {/* 6 Vertex Callout Labels */}
      {!compact &&
        radar.axes.map((axis, i) => {
          const angle = (-90 + i * 60) * (Math.PI / 180);
          const labelR = i === 0 || i === 3 ? R + 27 : R + 22;
          const lx = cx + labelR * Math.cos(angle);
          const ly = cy + labelR * Math.sin(angle);
          const anchor: 'middle' | 'start' | 'end' =
            i === 0 || i === 3 ? 'middle' : i === 1 || i === 2 ? 'start' : 'end';
          const yOffset = i === 0 ? -4 : i === 3 ? 6 : 0;
          const isTop = axis.score >= 85;
          return (
            <g key={`lbl-${axis.key}`}>
              <text
                x={lx}
                y={ly + yOffset}
                textAnchor={anchor}
                fontSize="12"
                fontWeight="600"
                fill="#1E1D1B"
                fontFamily="Georgia, 'Noto Serif TC', 'Noto Serif SC', serif"
              >
                {axis.shortLabel}
              </text>
              <text
                x={lx}
                y={ly + yOffset + 14}
                textAnchor={anchor}
                fontSize="10.5"
                fontWeight="600"
                fill={isTop ? '#B25749' : '#6A6154'}
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              >
                {axis.score} · {axis.grade}
              </text>
            </g>
          );
        })}
    </svg>
  );
}

export function MasterPaywallCard({
  chart,
  lang,
  t,
  settings,
  unlocked: controlledUnlocked,
  isSampleMode = false,
  onUnlockedChange,
  onOpenSampleReport,
  onOpenConcierge,
  onOpenBooking,
}: MasterPaywallCardProps) {
  const [internalUnlocked, setInternalUnlocked] = useState(false);
  const unlocked = controlledUnlocked !== undefined ? controlledUnlocked : internalUnlocked;
  const setUnlocked = (next: boolean) => {
    setInternalUnlocked(next);
    onUnlockedChange?.(next);
  };

  const dossier = useMemo(() => buildMasterDossier(chart, lang), [chart, lang]);
  const y0 = dossier.chapter6And7.years[0]?.year ?? new Date().getFullYear();
  const y2 = dossier.chapter6And7.years[2]?.year ?? y0 + 2;
  const yearRange = `${y0}–${y2}`;

  const [activeYear, setActiveYear] = useState<number>(y0);
  const [expandAllYears, setExpandAllYears] = useState(false);
  const [showCodeBox, setShowCodeBox] = useState(false);
  const [codeInput, setCodeInput] = useState('');
  const [codeError, setCodeError] = useState('');
  const [verifying, setVerifying] = useState(false);

  // Reset lock when switching to a brand-new birth chart
  useEffect(() => {
    setInternalUnlocked(false);
    setShowCodeBox(false);
    setCodeInput('');
    setCodeError('');
    setActiveYear(y0);
    setExpandAllYears(false);
  }, [chart.solarDateText, chart.input.name, y0]);

  const activeYearReport: MasterYearDeepReport =
    dossier.chapter6And7.years.find((y) => y.year === activeYear) || dossier.chapter6And7.years[0];

  const checkout = settings?.supportEmail && settings.masterCheckoutUrl;
  const priceLabel =
    lang === 'ja-JP'
      ? settings?.priceMasterJp?.trim() || '¥4,280'
      : lang === 'zh-CN'
        ? settings?.priceMasterCn?.trim() || '¥199'
        : settings?.priceMasterTw?.trim() || 'NT$ 890';

  const ui =
    lang === 'ja-JP'
      ? {
          kicker: '有料・八巻本格鑑定書',
          title: `大師精批全書 · ${yearRange} 三年流年`,
          subtitle: '命式の表示と年の切り替えは無料です。有料版では八巻の解説、3年分の月別レポートとPDF出力が利用できます。',
          lockedBadge: '未解放',
          relock: 'ロックへ戻す',
          lockTitle: '全八巻《大師精批全書》を解放する',
          lockDesc: `六軸の分析レーダーから、八字・紫微十二宮・喜用神・30年大運・${yearRange}年四化飛星と36ヶ月運気カレンダーまで網羅した本格鑑定書です。`,
          radarTitle: '六軸・分析レーダー',
          radarSub: '八字四柱 × 紫微六宮 × 神煞から算出した固有ポテンシャル六角形',
          radarTotalLabel: '総合',
          radarAvgLabel: '六軸平均',
          radarPeakLabel: '最強の武器（王牌）',
          radarGrowthLabel: '伸びしろ（補強軸）',
          radarBenchmark: '破線＝平均基準（75点）',
          radarLockedHint: '解鎖で6軸スコア＆総合解説を表示',
          chapterToc: [
            '巻首｜六軸分析レーダー（強み弱み診断）',
            '第一巻｜原局格局総綱・身強弱と喜用神',
            '第二巻｜天職キャリア・適性4領域・財庫と資産構造',
            '第三巻｜恋愛結婚・パートナー像・天乙貴人と人脈',
            '第四巻｜五行から見る生活リズムと福徳宮から見る心の傾向',
            '第五巻｜大運の流れ · 命式の範囲で最大3期',
            `第六巻｜${yearRange} 三年流年深読み＆四化飛星（祿權科忌）落宮解説`,
            '第七巻｜節入りカレンダー · 月ごとの干支と行動のヒント',
            '第八巻｜自分のリズムを知るヒントと振り返りの問い（PDF保存可）',
          ],
          jumpLabels: [
            { id: 'master-ch-0', label: '六軸分析図' },
            { id: 'master-ch-1', label: '一 格局' },
            { id: 'master-ch-2', label: '二 事業財運' },
            { id: 'master-ch-3', label: '三 恋愛貴人' },
            { id: 'master-ch-4', label: '四 身心養生' },
            { id: 'master-ch-5', label: '五 大運' },
            { id: 'master-ch-6', label: '六 三年流年' },
            { id: 'master-ch-7', label: '七 十二流月' },
            { id: 'master-ch-8', label: '八 開運錦囊' },
          ],
          primaryCta: 'デジタル全八巻を購入・解除コード取得',
          delivery: 'お届け内容：全八巻のWeb／印刷対応デジタルレポート（個別相談は含まれません）。金額・通貨・交付時期を確認後にコードをお渡しします。',
          consultationCta: '個別鑑定を別途予約する（デジタルレポートとは別料金）',
          consultationPrompt: '個別鑑定を予約したいです。料金と空き日時を教えてください。',
          codeToggle: '解放コードをお持ちの方',
          codePlaceholder: 'TK-XXXX-XXXX を入力',
          codeSubmit: '解放',
          codeVerifying: '確認中…',
          codeErr: 'コードが無効、期限切れ、または上限に達しています。',
          conciergePrompt: `「${chart.input.name || '命主'}（${chart.solarDateText}）」の全八巻《大師精批全書》のデジタル版を購入し、解除コードを取得したいです`,
          dossierEdition: '宋式命理精批巻宗 · 全八巻完結版',
          wordsLabel: `約 ${dossier.estimatedWords.toLocaleString()} 字`,
          printAllBtn: '全八巻をPDF保存',
          askMasterBtn: 'レポートについて問い合わせる',
          showAllYears: '3年分をまとめて表示',
          showSingleYear: '選択年のみ表示',
          scoresLabels: { overall: '年間総勢', career: '事業推進', wealth: '財運収穫', love: '恋愛対人', health: '心身安定' },
          sihuaTitle: '流年四化（祿・權・科・忌）落宮詳解',
          dosTitle: '試してみたいこと',
          dontsTitle: '先に確認したいこと',
          peakMonthsLabel: '追い風の月',
          cautionMonthsLabel: '慎重に進める月',
          currentDecade: '現在の大運',
          bestTracks: '追い風になる適性領域',
          pitfalls: '避けたいキャリア・財務の落とし穴',
          luckyTitle: 'あなた専用の開運プロフィール',
          luckyColors: '開運カラー',
          luckyDir: '吉方位',
          luckyMat: '相性の良い素材',
          luckyZodiac: '天乙貴人の干支',
          luckyHours: '黄金時間帯',
          questionsTitle: '自分を振り返るための5つの問い',
          questionsHint: 'タップするとチャットに質問が入力されます',
          chHeadings: [
            { num: '巻一', title: '原局格局総綱と喜用神', sub: '日主資質・身強弱・紫微命身宮・神煞と格局' },
            { num: '巻二', title: '事業天職・適性領域と財富構造', sub: '十神キャリア軸・官禄×財帛×田宅の三方連動' },
            { num: '巻三', title: '恋愛結婚・伴侶像と貴人人脈', sub: '日支配偶者宮×紫微夫妻宮・交友宮とご縁の法則' },
            { num: '巻四', title: '身心養生・福徳メンタルと整え方', sub: '五行から見る生活リズム・福徳宮と日々の休息' },
            { num: '巻五', title: '大運の流れ', sub: '命式の範囲で最大3期' },
            { num: '巻六', title: `${yearRange} 三年流年深批と四化飛星`, sub: '八字歳運の引動・五軸運勢スコア・祿權科忌の落宮解説' },
            { num: '巻七', title: '節入りカレンダー', sub: '月ごとの干支と行動のヒント' },
            { num: '巻八', title: '自分のリズムを知るヒントと振り返りの問い', sub: '色・方角・空間の整え方・自分を振り返るための5つの問い' },
          ],
        }
      : lang === 'zh-CN'
        ? {
            kicker: '深度付费 · 八卷本精批',
            title: `大师精批全书 · ${yearRange} 三年流年`,
            subtitle: '专业排盘和年份切换免费。付费报告另含八卷详解、三年逐月分析和完整 PDF 导出。',
            lockedBadge: '待解锁',
            relock: '重新锁定',
            lockTitle: '解锁本命盘专属《八卷本大师精批全书》',
            lockDesc: `含六维分析雷达图，按您的真实八字四柱与紫微十二宫深度推演，涵盖喜用神、事业财库、30 年大运与 ${yearRange} 逐月红黑榜，付费后全宽展开并支持导出完整 PDF。`,
            radarTitle: '六维分析图',
            radarSub: '结合八字强弱、紫微六大核心宫位星耀庙陷与原局神煞量化推演',
            radarTotalLabel: '综合参考分',
            radarAvgLabel: '六维均分',
            radarPeakLabel: '王牌强项',
            radarGrowthLabel: '补强杠杆',
            radarBenchmark: '虚线框 = 基准线（75 分）',
            radarLockedHint: '解锁查看专属六维分析图与综合解读',
            chapterToc: [
              '卷首｜六维分析图（格局 / 事业 / 财运 / 情感 / 贵人 / 抗压）',
              '卷一｜原局格局总纲 · 日主身强弱与喜用神',
              '卷二｜事业天赋 · 4 大黄金赛道 · 财帛与田宅守成结构',
              '卷三｜情感婚姻 · 从夫妻宫看相处方式 · 交友宫与天乙贵人',
              '卷四｜五行生活节律参考与福德宫情绪观察',
              '卷五｜大运阶段 · 按命盘范围展示，最多三步大运',
              `卷六｜${yearRange} 三年流年深批 · 四化（禄权科忌）逐星落宫拆解`,
              '卷七｜节气月历 · 逐月查看干支、评分依据与建议',
              '卷八｜专属节律参考与延伸问题清单（可存 PDF）',
            ],
            jumpLabels: [
              { id: 'master-ch-0', label: '六维分析图' },
              { id: 'master-ch-1', label: '卷一 格局' },
              { id: 'master-ch-2', label: '卷二 事业财富' },
              { id: 'master-ch-3', label: '卷三 情感贵人' },
              { id: 'master-ch-4', label: '卷四 身心养护' },
              { id: 'master-ch-5', label: '卷五 大运阶段' },
              { id: 'master-ch-6', label: '卷六 三年流年' },
              { id: 'master-ch-7', label: '卷七 十二流月' },
              { id: 'master-ch-8', label: '卷八 开运锦囊' },
            ],
            primaryCta: '购买数字报告 · 获取全八卷解锁码',
            delivery: '交付内容：全八卷网页／可打印数字报告（不含一对一人工咨询）。向客服核对币种、金额与交付时间后发码解锁。',
            consultationCta: '如需一对一人工看盘，请另行预约（与数字报告分开计费）',
            consultationPrompt: '想预约一对一人工看盘，请告知费用和可预约时间。',
            codeToggle: '已有专属解锁码？输入开启',
            codePlaceholder: '输入私聊获取的 TK-XXXX-XXXX',
            codeSubmit: '验证开启',
            codeVerifying: '验证中…',
            codeErr: '解锁码无效、已过期或次数已用完，请联系小助手确认。',
            conciergePrompt: `想购买数字报告并获取解锁码：「${chart.input.name || '命主'}（${chart.solarDateText}）」的 ${yearRange} 八卷本大师精批全书`,
            dossierEdition: '宋式命理精批卷宗 · 全八卷完结本',
            wordsLabel: `约 ${dossier.estimatedWords.toLocaleString()} 字`,
            printAllBtn: '导出完整 PDF 卷宗',
            askMasterBtn: '咨询报告内容',
            showAllYears: '展开三年与全部月历',
            showSingleYear: '仅看所选年份',
            scoresLabels: { overall: '年度总势', career: '事业推进', wealth: '财运兑现', love: '情感人际', health: '身心节律' },
            sihuaTitle: '流年紫微四化（禄 · 权 · 科 · 忌）落宫逐星拆解',
            dosTitle: '可以尝试的做法',
            dontsTitle: '值得提前确认的事',
            peakMonthsLabel: '重点推进月',
            cautionMonthsLabel: '留有余地的月份',
            currentDecade: '当下所行大运',
            bestTracks: '最易放大杠杆的 4 大喜用赛道',
            pitfalls: '最需避开的职场与财务雷区',
            luckyTitle: '命主专属五行开运配置单',
            luckyColors: '喜用开运色',
            luckyDir: '吉利发展方位',
            luckyMat: '推荐佩戴材质',
            luckyZodiac: '天乙贵人生肖',
            luckyHours: '每日黄金时段',
            questionsTitle: '5 个延伸自查问题清单',
            questionsHint: '点击问题可将内容带入对话窗口',
            chHeadings: [
              { num: '卷一', title: '原局格局总纲与喜用神', sub: '日主原型 · 身强弱判词 · 紫微命身宫 · 地支刑冲与格局' },
              { num: '卷二', title: '事业天赋、赛道定位与财富结构', sub: '月时十神双轴 · 官禄 × 财帛 × 田宅三方联动拆解' },
              { num: '卷三', title: '情感婚姻、伴侣画像与人际贵人', sub: '日支夫妻宫 × 紫微夫妻宫合参 · 交友宫与贵人法则' },
              { num: '卷四', title: '身心气脉、福德心性与能量养护', sub: '五行生活节律参考 · 福德宫与日常放松习惯' },
              { num: '卷五', title: '大运阶段', sub: '按命盘范围展示，最多三步大运' },
              { num: '卷六', title: `${yearRange} 三年流年深批与四化飞星`, sub: '八字岁运引动 · 五维运势雷达 · 禄权科忌落宫实操' },
              { num: '卷七', title: '节气月历', sub: '逐月查看干支、评分依据与建议' },
              { num: '卷八', title: '专属节律参考与延伸问题清单', sub: '色彩方位 · 空间微调 · 5 个延伸自查问题清单' },
            ],
          }
        : {
            kicker: '深度付費 · 八卷本精批',
            title: `大師精批全書 · ${yearRange} 三年流年`,
            subtitle: '專業排盤和年份切換免費。付費報告另含八卷詳解、三年逐月分析和完整 PDF 匯出。',
            lockedBadge: '待解鎖',
            relock: '重新鎖定',
            lockTitle: '解鎖本命盤專屬《八卷本大師精批全書》',
            lockDesc: `含六維分析雷達圖，依您的真實八字四柱與紫微十二宮深度推演，涵蓋喜用神、事業財庫、30 年大運與 ${yearRange} 逐月紅黑榜，付費後全寬展開並支援匯出完整 PDF。`,
            radarTitle: '六維分析圖',
            radarSub: '結合八字強弱、紫微六大核心宮位星曜廟陷與原局神煞量化推演',
            radarTotalLabel: '綜合參考分',
            radarAvgLabel: '六維均分',
            radarPeakLabel: '王牌強項',
            radarGrowthLabel: '補強槓桿',
            radarBenchmark: '虛線框 = 基準線（75 分）',
            radarLockedHint: '解鎖查看專屬六維分析圖與綜合解讀',
            chapterToc: [
              '卷首｜六維分析圖（格局 / 事業 / 財運 / 情感 / 貴人 / 抗壓）',
              '卷一｜原局格局總綱 · 日主身強弱與喜用神',
              '卷二｜事業天賦 · 4 大黃金賽道 · 財帛與田宅守成結構',
              '卷三｜情感婚姻 · 從夫妻宮看相處方式 · 交友宮與天乙貴人',
              '卷四｜五行生活節律參考與福德宮情緒觀察',
              '卷五｜大運階段 · 按命盤範圍展示，最多三步大運',
              `卷六｜${yearRange} 三年流年深批 · 四化（祿權科忌）逐星落宮拆解`,
              '卷七｜節氣月曆 · 逐月查看干支、評分依據與建議',
              '卷八｜專屬節律參考與延伸問題清單（可存 PDF）',
            ],
            jumpLabels: [
              { id: 'master-ch-0', label: '六維分析圖' },
              { id: 'master-ch-1', label: '卷一 格局' },
              { id: 'master-ch-2', label: '卷二 事業財富' },
              { id: 'master-ch-3', label: '卷三 情感貴人' },
              { id: 'master-ch-4', label: '卷四 身心養護' },
              { id: 'master-ch-5', label: '卷五 大運階段' },
              { id: 'master-ch-6', label: '卷六 三年流年' },
              { id: 'master-ch-7', label: '卷七 十二流月' },
              { id: 'master-ch-8', label: '卷八 開運錦囊' },
            ],
            primaryCta: '購買數位報告 · 取得全八卷解鎖碼',
            delivery: '交付內容：全八卷網頁／可列印數位報告（不含一對一人工諮詢）。向客服核對幣別、金額與交付時間後發碼解鎖。',
            consultationCta: '如需一對一人工看盤，請另行預約（與數位報告分開計費）',
            consultationPrompt: '想預約一對一人工看盤，請告知費用和可預約時間。',
            codeToggle: '已有專屬解鎖碼？輸入開啟',
            codePlaceholder: '輸入私訊獲取的 TK-XXXX-XXXX',
            codeSubmit: '驗證開啟',
            codeVerifying: '驗證中…',
            codeErr: '解鎖碼無效、已過期或次數已用完，請聯繫小助手確認。',
            conciergePrompt: `想購買數位報告並取得解鎖碼：「${chart.input.name || '命主'}（${chart.solarDateText}）」的 ${yearRange} 八卷本大師精批全書`,
            dossierEdition: '宋式命理精批卷宗 · 全八卷完結本',
            wordsLabel: `約 ${dossier.estimatedWords.toLocaleString()} 字`,
            printAllBtn: '匯出完整 PDF 卷宗',
            askMasterBtn: '諮詢報告內容',
            showAllYears: '展開三年與全部月曆',
            showSingleYear: '僅看所選年份',
            scoresLabels: { overall: '年度總勢', career: '事業推進', wealth: '財運兌現', love: '情感人際', health: '身心節律' },
            sihuaTitle: '流年紫微四化（祿 · 權 · 科 · 忌）落宮逐星拆解',
            dosTitle: '可以嘗試的做法',
            dontsTitle: '值得提前確認的事',
            peakMonthsLabel: '重點推進月',
            cautionMonthsLabel: '留有餘地的月份',
            currentDecade: '當下所行大運',
            bestTracks: '最易放大槓桿的 4 大喜用賽道',
            pitfalls: '最需避開的職場與財務雷區',
            luckyTitle: '命主專屬五行開運配置單',
            luckyColors: '喜用開運色',
            luckyDir: '吉利發展方位',
            luckyMat: '推薦佩戴材質',
            luckyZodiac: '天乙貴人生肖',
            luckyHours: '每日黃金時段',
            questionsTitle: '5 個延伸自查問題清單',
            questionsHint: '點擊問題可將內容帶入對話視窗',
            chHeadings: [
              { num: '卷一', title: '原局格局總綱與喜用神', sub: '日主原型 · 身強弱判詞 · 紫微命身宮 · 地支刑沖與格局' },
              { num: '卷二', title: '事業天賦、賽道定位與財富結構', sub: '月時十神雙軸 · 官祿 × 財帛 × 田宅三方聯動拆解' },
              { num: '卷三', title: '情感婚姻、伴侶畫像與人際貴人', sub: '日支夫妻宮 × 紫微夫妻宮合參 · 交友宮與貴人法則' },
              { num: '卷四', title: '身心氣脈、福德心性與能量養護', sub: '五行生活節律參考 · 福德宮與日常放鬆習慣' },
              { num: '卷五', title: '大運階段', sub: '按命盤範圍展示，最多三步大運' },
              { num: '卷六', title: `${yearRange} 三年流年深批與四化飛星`, sub: '八字歲運引動 · 五維運勢評分 · 祿權科忌落宮實操' },
              { num: '卷七', title: '節氣月曆', sub: '逐月查看干支、評分依據與建議' },
              { num: '卷八', title: '專屬節律參考與延伸問題清單', sub: '色彩方位 · 空間微調 · 5 個延伸自查問題清單' },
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

  // Keep every year in the print tree even when the screen only shows one.
  const yearClass = (year: number) => year === activeYearReport.year || expandAllYears
    ? 'space-y-4' : 'space-y-4 hidden print:block';
  const emptyMonths = lang === 'ja-JP' ? '該当なし' : lang === 'zh-CN' ? '本年无此分档' : '本年無此分檔';
  const yearTabs = !expandAllYears && (
    <div className="grid grid-cols-3 gap-2.5 no-print">
      {dossier.chapter6And7.years.map((item) => {
        const isSelected = item.year === activeYearReport.year;
        return (
          <button
            key={item.year}
            type="button"
            aria-pressed={isSelected}
            onClick={() => setActiveYear(item.year)}
            className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-mono tabular-nums transition-colors border cursor-pointer ${
              isSelected
                ? 'bg-[#1E1D1B] text-[#FCFBF8] border-[#1E1D1B]'
                : 'bg-[#F6F3EC] text-[#5C574F] border-[#E2DACB] hover:border-[#1E1D1B]/40'
            }`}
          >
            <span>{item.year}</span>
            <span className="ml-1.5 opacity-80 font-serif">{item.ganZhi}</span>
          </button>
        );
      })}
    </div>
  );

  const renderYearDeepSection = (yr: MasterYearDeepReport) => (
    <div key={yr.year} className="space-y-5 pt-2">
      {/* Year Header & 5-Axis Score Strip */}
      <div className="rounded-2xl bg-[#F7F4EE] border border-[#E2DACB] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#E5DFD5] pb-3">
          <div className="space-y-0.5">
            <div className="text-xs font-mono tabular-nums text-[#8C7A62]">
              {yr.year} · {yr.ganZhi}年
            </div>
            <h4 className="text-base sm:text-lg font-serif font-semibold text-[#1E1D1B]">
              {yr.yearTitle}
            </h4>
          </div>
          <div className="text-right">
            <div className="text-[11px] text-[#7A7267]">{ui.scoresLabels.overall}</div>
            <div className="text-2xl font-serif font-semibold tabular-nums text-[#B25749]">
              {yr.overallScore}
              <span className="text-xs font-sans text-[#8C8479] ml-0.5">/ 100</span>
            </div>
          </div>
        </div>

        <p className="text-xs leading-relaxed tabular-nums">{ui.scoresLabels.overall} · {yr.scoreBasis}</p>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <ScoreMeter label={ui.scoresLabels.overall} value={yr.scores.overall} accent="bg-[#B25749]" />
          <ScoreMeter label={ui.scoresLabels.career} value={yr.scores.career} accent="bg-[#3B5972]" />
          <ScoreMeter label={ui.scoresLabels.wealth} value={yr.scores.wealth} accent="bg-[#9E7742]" />
          <ScoreMeter label={ui.scoresLabels.love} value={yr.scores.love} accent="bg-[#A65A68]" />
          <ScoreMeter label={ui.scoresLabels.health} value={yr.scores.health} accent="bg-[#4D7B63]" />
        </div>
      </div>

      {/* 4 Deep Thematic Essays */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-[#FCFBF8] border border-[#E5DFD5] p-4 sm:p-5 space-y-2">
          <h5 className="text-sm font-serif font-semibold text-[#1E1D1B]">
            {t.master.chapters.fortune}
          </h5>
          <p className="text-xs sm:text-[13px] text-[#3F3C36] leading-[1.85]">{yr.fortuneDeep}</p>
        </div>

        <div className="rounded-2xl bg-[#FCFBF8] border border-[#E5DFD5] p-4 sm:p-5 space-y-2">
          <h5 className="text-sm font-serif font-semibold text-[#1E1D1B]">
            {t.master.chapters.career}
          </h5>
          <p className="text-xs sm:text-[13px] text-[#3F3C36] leading-[1.85]">{yr.careerDeep}</p>
        </div>

        <div className="rounded-2xl bg-[#FCFBF8] border border-[#E5DFD5] p-4 sm:p-5 space-y-2">
          <h5 className="text-sm font-serif font-semibold text-[#1E1D1B]">
            {t.master.chapters.love}
          </h5>
          <p className="text-xs sm:text-[13px] text-[#3F3C36] leading-[1.85]">{yr.loveDeep}</p>
        </div>

        <div className="rounded-2xl bg-[#FCFBF8] border border-[#E5DFD5] p-4 sm:p-5 space-y-2">
          <h5 className="text-sm font-serif font-semibold text-[#1E1D1B]">
            {t.master.chapters.advice}
          </h5>
          <p className="text-xs sm:text-[13px] text-[#3F3C36] leading-[1.85]">{yr.adviceDeep}</p>
        </div>
      </div>

      {/* 4-Mutagen Star-by-Star Palace Breakdown */}
      <div className="space-y-2.5">
        <h5 className="text-xs font-serif font-semibold tracking-wider text-[#6A5E50]">
          {ui.sihuaTitle}
        </h5>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {yr.sihuaDetails.map((item) => {
            const st = SIHUA_BADGE_STYLES[item.type] || SIHUA_BADGE_STYLES['科'];
            return (
              <div
                key={`${yr.year}-${item.type}`}
                className={`rounded-xl bg-[#FCFBF8] border ${st.border} p-3.5 space-y-1.5`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center justify-center w-6 h-6 rounded-md text-[11px] font-serif font-semibold text-[#FCFBF8] ${st.bg}`}
                    >
                      {item.type}
                    </span>
                    <span className="text-sm font-serif font-semibold text-[#1E1D1B]">
                      {item.star}化{item.type}
                    </span>
                  </div>
                  <span className={`text-[11px] font-medium ${st.text}`}>{item.palaceName}</span>
                </div>
                <p className="text-xs text-[#4A463F] leading-[1.75]">{item.meaning}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Annual Actionable Dos & Don'ts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        <div className="rounded-xl bg-[#F3F8F5] border border-[#CFE0D5] p-4 space-y-2">
          <div className="text-xs font-semibold text-[#24684B] flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5" />
            <span>{ui.dosTitle}</span>
          </div>
          <ul className="space-y-1.5 text-xs text-[#2F463A] leading-relaxed">
            {yr.dos.map((d, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="font-mono text-[11px] text-[#24684B] shrink-0">0{i + 1}.</span>
                <span>{d}</span>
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
            {yr.donts.map((d, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="font-mono text-[11px] text-[#B25749] shrink-0">0{i + 1}.</span>
                <span>{d}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );

  // ========================
  // LOCKED VIEW (High-Conversion Compact Paywall Card)
  // ========================
  if (!unlocked) {
    return (
      <aside
        id={reportId('master-unlock-panel')}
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
              <p className="text-xs leading-relaxed text-[#62596C]">{ui.subtitle}</p>
              <div className="pt-2 text-[#55456D]">
                <PolicyLinks lang={lang} email={settings?.supportEmail} />
              </div>
            </div>
            <div className="inline-flex items-center gap-1 text-[11px] text-[#B25749] shrink-0 mt-0.5 whitespace-nowrap">
              <Lock className="w-3.5 h-3.5" />
              <span>{ui.lockedBadge}</span>
            </div>
          </div>

          {/* Personalized Real Teaser Strip */}
          <div className="rounded-xl bg-[#F6F3EC] border border-[#E5DFD5] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#4A463F]">
            <span className="font-serif font-semibold text-[#1E1D1B]">
              {dossier.ownerLabel} · {chart.bazi.dayMaster} ({chart.bazi.strength.levelLabel})
            </span>
            <span className="font-mono text-[#8C7A62] tabular-nums">
              {ui.wordsLabel} · {dossier.dossierCode}
            </span>
          </div>

          {/* Full 8-Chapter Table of Contents Preview */}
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

          {/* Blurred Authentic Dossier & Hexagon Combat Radar Preview */}
          <div className="relative rounded-xl border border-[#E8E1D5] bg-[#FCFBF8] p-3.5 overflow-hidden">
            <div
              className="grid grid-cols-12 gap-3 items-center blur-[3.5px] select-none pointer-events-none opacity-65"
              aria-hidden="true"
            >
              <div className="col-span-5">
                <MasterHexagonRadar radar={dossier.combatRadar} compact />
              </div>
              <div className="col-span-7 space-y-2">
                <div className="text-xs font-serif font-semibold text-[#1E1D1B]">
                  {dossier.combatRadar.rankTitle}
                </div>
                <p className="text-[11px] text-[#4A463F] leading-relaxed">
                  {dossier.chapter1.favorableSummary}
                </p>
                <p className="text-[11px] text-[#4A463F] leading-relaxed">
                  {activeYearReport.fortuneDeep.slice(0, 90)}
                </p>
              </div>
            </div>
            <div className="absolute inset-0 bg-gradient-to-t from-[#FCFBF8] via-[#FCFBF8]/65 to-transparent flex items-end justify-center pb-2.5 px-3">
              <span className="text-[11px] text-[#7A5D3A] font-medium text-center">
                {ui.radarLockedHint}
              </span>
            </div>
          </div>

          {/* Primary Booking & Unlock Actions */}
          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              onClick={() => {
                if (checkout) window.open(checkout, '_blank', 'noopener,noreferrer');
                else if (onOpenBooking) onOpenBooking('master_report');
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
                    ? '解鎖前に「全八巻サンプル鑑定書」を試読する'
                    : lang === 'zh-CN'
                      ? '解锁前先试阅《全八卷完整样本报告》'
                      : '解鎖前先試閱《全八卷完整樣本報告》'}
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
  // UNLOCKED VIEW (Full-Width 8-Chapter Collectible Song Editorial Dossier)
  // ========================
  return (
    <article
      id={reportId('master-unlock-panel')}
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
            {dossier.ownerLabel} · {ui.title}
          </h2>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6A655D] font-mono tabular-nums">
            <span>{chart.solarDateText}</span>
            <span aria-hidden="true">·</span>
            <span>{chart.lunarDateText}</span>
            <span aria-hidden="true">·</span>
            <span>{chart.bazi.pillars.map((p) => `${p.gan}${p.zhi}`).join(' ')}</span>
            <span aria-hidden="true">·</span>
            <span>{chart.ziwei.fiveElementsClass}</span>
          </div>
        </div>

        {/* Clean Single-Line Chapter Quick-Jump Rail */}
        <nav
          aria-label="Dossier Chapters"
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

      {/* ==================== OPENING SHOWCASE: 6-AXIS DESTINY COMBAT POWER HEXAGON ==================== */}
      <section
        id={reportId('master-ch-0')}
        className="rounded-2xl bg-[#FAF7F1] border border-[#E2DACB] p-5 sm:p-7 space-y-6 scroll-mt-24"
      >
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5DEC9] pb-4">
          <div className="space-y-1">
            <div className="text-xs font-serif text-[#B25749] tracking-widest">
              {ui.radarTitle} · {dossier.combatRadar.rankTitle}
            </div>
            <h3 className="text-xl font-serif font-semibold text-[#1E1D1B]">
              {ui.radarTitle}
            </h3>
            <p className="text-xs text-[#6A6154]">{ui.radarSub}</p>
          </div>

          <div className="flex items-center gap-5">
            <div className="text-right">
              <div className="text-[11px] text-[#7A7267]">{ui.radarTotalLabel}</div>
              <div className="text-2xl font-serif font-semibold tabular-nums text-[#1E1D1B]">
                {dossier.combatRadar.powerIndex}
                <span className="text-xs font-sans text-[#8C8479] ml-0.5">/ 600</span>
              </div>
            </div>
            <div className="h-9 w-px bg-[#DFD7C8]" aria-hidden="true" />
            <div className="flex items-center gap-2.5">
              <div className="w-11 h-11 rounded-xl border border-[#B25749]/40 bg-[#FCFBF8] flex items-center justify-center font-serif text-xl font-bold text-[#B25749]">
                {dossier.combatRadar.rankLetter}
              </div>
              <div className="text-left">
                <div className="text-[11px] text-[#7A7267]">{ui.radarAvgLabel}</div>
                <div className="text-base font-mono font-semibold tabular-nums text-[#B25749]">
                  {dossier.combatRadar.totalScore.toFixed(1)}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Left: Pure-SVG Hexagon Radar */}
          <div className="lg:col-span-5 rounded-xl bg-[#FCFBF8] border border-[#E6DFD3] p-4 flex flex-col items-center justify-center space-y-2">
            <MasterHexagonRadar radar={dossier.combatRadar} />
            <div className="text-[11px] text-[#8C8274] font-mono">
              {ui.radarBenchmark}
            </div>
          </div>

          {/* Right: 6-Axis Breakdown + Peak/Growth Insight */}
          <div className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {dossier.combatRadar.axes.map((axis) => {
                const barColor =
                  axis.score >= 85
                    ? 'bg-[#B25749]'
                    : axis.score >= 75
                      ? 'bg-[#9E7742]'
                      : 'bg-[#6F685D]';
                const gradeColor =
                  axis.score >= 85
                    ? 'text-[#B25749]'
                    : axis.score >= 75
                      ? 'text-[#8C6434]'
                      : 'text-[#6A6154]';
                return (
                  <div
                    key={axis.key}
                    className="rounded-xl bg-[#FCFBF8] border border-[#E6DFD3] p-3.5 space-y-2"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs font-serif font-semibold text-[#1E1D1B]">
                        {axis.label}
                      </span>
                      <div className="flex items-baseline gap-1.5 font-mono tabular-nums">
                        <span className={`text-xs font-bold ${gradeColor}`}>{axis.grade}</span>
                        <span className="text-sm font-semibold text-[#1E1D1B]">{axis.score}</span>
                      </div>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#ECE6DC] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${barColor}`}
                        style={{ width: `${axis.score}%` }}
                      />
                    </div>
                    <div className="text-[11px] text-[#6E665B] leading-snug">{axis.basis}</div>
                  </div>
                );
              })}
            </div>

            {/* Peak vs Growth Bar */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-xl bg-[#F3F8F5] border border-[#CFE0D5] px-3.5 py-2.5 flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-[#24684B]">{ui.radarPeakLabel}</span>
                <span className="text-xs font-serif font-semibold text-[#1E1D1B] tabular-nums">
                  {dossier.combatRadar.peakAxis.label} · {dossier.combatRadar.peakAxis.score} ({dossier.combatRadar.peakAxis.grade})
                </span>
              </div>
              <div className="rounded-xl bg-[#FDF5F3] border border-[#E7CBC5] px-3.5 py-2.5 flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-[#B25749]">{ui.radarGrowthLabel}</span>
                <span className="text-xs font-serif font-semibold text-[#1E1D1B] tabular-nums">
                  {dossier.combatRadar.growthAxis.label} · {dossier.combatRadar.growthAxis.score} ({dossier.combatRadar.growthAxis.grade})
                </span>
              </div>
            </div>

            <p className="text-xs sm:text-[13px] text-[#3F3C36] leading-[1.85] pt-0.5">
              {dossier.combatRadar.summary}
            </p>
          </div>
        </div>
      </section>

      {/* ==================== CHAPTER 1: NATAL BLUEPRINT & ELEMENT REMEDY ==================== */}
      <section id={reportId('master-ch-1')} className="space-y-4 scroll-mt-24">
        <div className="space-y-1 border-b border-[#EDE8DF] pb-3">
          <div className="text-xs font-serif text-[#B25749] tracking-widest">
            {ui.chHeadings[0].num} · {ui.chHeadings[0].sub}
          </div>
          <h3 className="text-xl font-serif font-semibold text-[#1E1D1B]">
            {ui.chHeadings[0].title}
          </h3>
        </div>

        <div className="space-y-4 text-[13.5px] text-[#35322D] leading-[1.9]">
          <p className="font-serif text-base text-[#1E1D1B] leading-[1.85]">
            {dossier.chapter1.dayMasterArchetype}
          </p>
          <p>{dossier.chapter1.strengthVerdict}</p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
            <div className="rounded-xl bg-[#F3F8F5] border border-[#CFE0D5] p-4 space-y-1.5">
              <div className="text-xs font-semibold text-[#24684B]">{lang === 'ja-JP' ? '喜用神（バランスの鍵）' : lang === 'zh-CN' ? '喜用神（平衡参考）' : '喜用神（平衡參考）'}</div>
              <p className="text-xs sm:text-[13px] text-[#2F463A] leading-[1.8]">
                {dossier.chapter1.favorableSummary}
              </p>
            </div>
            <div className="rounded-xl bg-[#FDF5F3] border border-[#E7CBC5] p-4 space-y-1.5">
              <div className="text-xs font-semibold text-[#B25749]">{lang === 'ja-JP' ? '忌神（注意点）' : lang === 'zh-CN' ? '忌仇神（避险提醒）' : '忌仇神（避險提醒）'}</div>
              <p className="text-xs sm:text-[13px] text-[#59352F] leading-[1.8]">
                {dossier.chapter1.unfavorableSummary}
              </p>
            </div>
          </div>

          <p>{dossier.chapter1.ziweiBodySynthesis}</p>
          <p>{dossier.chapter1.interactionsAndShenSha}</p>
          <div className="rounded-xl bg-[#F7F4EE] border border-[#E2DACB] p-4 text-xs sm:text-[13px] text-[#3F3C36] leading-[1.85]">
            {dossier.chapter1.rarePatternNote}
          </div>
        </div>
      </section>

      {/* ==================== CHAPTER 2: CAREER, TRACKS & WEALTH ==================== */}
      <section id={reportId('master-ch-2')} className="space-y-4 scroll-mt-24">
        <div className="space-y-1 border-b border-[#EDE8DF] pb-3">
          <div className="text-xs font-serif text-[#B25749] tracking-widest">
            {ui.chHeadings[1].num} · {ui.chHeadings[1].sub}
          </div>
          <h3 className="text-xl font-serif font-semibold text-[#1E1D1B]">
            {ui.chHeadings[1].title}
          </h3>
        </div>

        <div className="space-y-4 text-[13.5px] text-[#35322D] leading-[1.9]">
          <div className="text-xs font-medium text-[#7A5D3A]">{dossier.chapter2.tenGodCareerType}</div>
          <p>{dossier.chapter2.careerDeep}</p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl bg-[#FAF8F4] border border-[#E5DFD5] p-4 space-y-1.5">
              <div className="text-xs font-serif font-semibold text-[#1E1D1B]">
                {lang === 'ja-JP' ? '財帛宮・キャッシュフロー戦略' : lang === 'zh-CN' ? '财帛宫 · 生财与现金流结构' : '財帛宮 · 生財與現金流結構'}
              </div>
              <p className="text-xs sm:text-[13px] text-[#4A463F] leading-[1.8]">
                {dossier.chapter2.wealthStructure}
              </p>
            </div>
            <div className="rounded-xl bg-[#FAF8F4] border border-[#E5DFD5] p-4 space-y-1.5">
              <div className="text-xs font-serif font-semibold text-[#1E1D1B]">
                {lang === 'ja-JP' ? '田宅宮・資産守成と居住環境' : lang === 'zh-CN' ? '田宅宫 · 财库守成与不动产缘' : '田宅宮 · 財庫守成與不動產緣'}
              </div>
              <p className="text-xs sm:text-[13px] text-[#4A463F] leading-[1.8]">
                {dossier.chapter2.propertyAndAssets}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl bg-[#F3F8F5] border border-[#CFE0D5] p-4 space-y-2">
              <div className="text-xs font-semibold text-[#24684B]">{ui.bestTracks}</div>
              <ul className="space-y-1.5 text-xs text-[#2F463A]">
                {dossier.chapter2.bestTracks.map((tr, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 text-[#24684B] shrink-0 mt-0.5" />
                    <span>{tr}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl bg-[#FDF5F3] border border-[#E7CBC5] p-4 space-y-2">
              <div className="text-xs font-semibold text-[#B25749]">{ui.pitfalls}</div>
              <ul className="space-y-1.5 text-xs text-[#59352F]">
                {dossier.chapter2.pitfalls.map((pf, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <AlertTriangle className="w-3.5 h-3.5 text-[#B25749] shrink-0 mt-0.5" />
                    <span>{pf}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== CHAPTER 3: LOVE, MARRIAGE & NOBLE ALLIES ==================== */}
      <section id={reportId('master-ch-3')} className="space-y-4 scroll-mt-24">
        <div className="space-y-1 border-b border-[#EDE8DF] pb-3">
          <div className="text-xs font-serif text-[#B25749] tracking-widest">
            {ui.chHeadings[2].num} · {ui.chHeadings[2].sub}
          </div>
          <h3 className="text-xl font-serif font-semibold text-[#1E1D1B]">
            {ui.chHeadings[2].title}
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[13px] text-[#35322D] leading-[1.85]">
          <div className="rounded-xl bg-[#FAF8F4] border border-[#E5DFD5] p-4 sm:p-5 space-y-2">
            <div className="text-xs font-serif font-semibold text-[#1E1D1B]">
              {lang === 'ja-JP' ? '夫妻宮から見る関係のヒント' : lang === 'zh-CN' ? '从夫妻宫看相处方式' : '從夫妻宮看相處方式'}
            </div>
            <p>{dossier.chapter3.partnerPortrait}</p>
          </div>
          <div className="rounded-xl bg-[#FAF8F4] border border-[#E5DFD5] p-4 sm:p-5 space-y-2">
            <div className="text-xs font-serif font-semibold text-[#1E1D1B]">
              {lang === 'ja-JP' ? '日支から見る二人の日常' : lang === 'zh-CN' ? '从日支看日常互动' : '從日支看日常互動'}
            </div>
            <p>{dossier.chapter3.relationshipDynamics}</p>
          </div>
          <div className="rounded-xl bg-[#FAF8F4] border border-[#E5DFD5] p-4 sm:p-5 space-y-2">
            <div className="text-xs font-serif font-semibold text-[#1E1D1B]">
              {lang === 'ja-JP' ? '二人で話したい問い' : lang === 'zh-CN' ? '可以一起聊的问题' : '可以一起聊的問題'}
            </div>
            <p>{dossier.chapter3.marriageAdvice}</p>
          </div>
          <div className="rounded-xl bg-[#F7F4EE] border border-[#E2DACB] p-4 sm:p-5 space-y-2">
            <div className="text-xs font-serif font-semibold text-[#7A5D3A]">
              {lang === 'ja-JP' ? '交友宮と天乙貴人' : lang === 'zh-CN' ? '交友宫与真贵人识别' : '交友宮與真貴人識別'}
            </div>
            <p>{dossier.chapter3.nobleAllies}</p>
          </div>
        </div>
      </section>

      {/* ==================== CHAPTER 4: HEALTH & INNER MIND ==================== */}
      <section id={reportId('master-ch-4')} className="space-y-4 scroll-mt-24">
        <div className="space-y-1 border-b border-[#EDE8DF] pb-3">
          <div className="text-xs font-serif text-[#B25749] tracking-widest">
            {ui.chHeadings[3].num} · {ui.chHeadings[3].sub}
          </div>
          <h3 className="text-xl font-serif font-semibold text-[#1E1D1B]">
            {ui.chHeadings[3].title}
          </h3>
        </div>

        <div className="space-y-3 text-[13.5px] text-[#35322D] leading-[1.9]">
          <p>{dossier.chapter4.tcmOrganFocus}</p>
          <p>{dossier.chapter4.innerMindset}</p>
          <p>{dossier.chapter4.energyRecharge}</p>
          <ul className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
            {dossier.chapter4.watchouts.map((w, idx) => (
              <li
                key={idx}
                className="rounded-xl bg-[#FAF8F4] border border-[#E5DFD5] p-3.5 text-xs text-[#4A463F] leading-relaxed"
              >
                {w}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ==================== CHAPTER 5: 30-YEAR MACRO DAYUN ROADMAP ==================== */}
      <section id={reportId('master-ch-5')} className="space-y-4 scroll-mt-24">
        <div className="space-y-1 border-b border-[#EDE8DF] pb-3">
          <div className="text-xs font-serif text-[#B25749] tracking-widest">
            {ui.chHeadings[4].num} · {ui.chHeadings[4].sub}
          </div>
          <h3 className="text-xl font-serif font-semibold text-[#1E1D1B]">
            {ui.chHeadings[4].title}
          </h3>
        </div>

        <p className="text-[13.5px] text-[#35322D] leading-[1.85]">{dossier.chapter5.macroSummary}</p>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {dossier.chapter5.decades.map((dy) => (
            <div
              key={dy.yearRange}
              className={`rounded-2xl border p-4 sm:p-5 flex flex-col justify-between space-y-3 ${
                dy.isCurrent
                  ? 'bg-[#F8F3EC] border-[#B25749]/60'
                  : 'bg-[#FCFBF8] border-[#E2DACB]'
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono tabular-nums text-[#7A6A55]">
                    {dy.yearRange} · {dy.ageRange}
                  </span>
                  {dy.isCurrent && (
                    <span className="text-[11px] font-semibold text-[#B25749]">
                      {ui.currentDecade}
                    </span>
                  )}
                </div>

                <div className="space-y-0.5">
                  <div className="text-base font-serif font-semibold text-[#1E1D1B]">
                    {dy.headline}
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-xs font-medium text-[#7A5D3A]">{dy.stanceLabel}</span>
                    <span className="inline-flex items-center gap-0.5 text-[#C18B43]" aria-label={`${dy.rating} / 5`}>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star
                          key={n}
                          className={`w-3.5 h-3.5 ${n <= dy.rating ? 'fill-current' : 'opacity-25'}`}
                        />
                      ))}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-[#3F3C36] leading-[1.8]">{dy.analysis}</p>
              </div>

              <div className="pt-2.5 border-t border-[#E6DED0] text-[11.5px] text-[#5C544B] leading-relaxed">
                {dy.actionFocus}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ==================== CHAPTER 6: 3-YEAR DEEP ANNUAL BREAKDOWN ==================== */}
      <section id={reportId('master-ch-6')} className="space-y-4 scroll-mt-24">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#EDE8DF] pb-3">
          <div className="space-y-1">
            <div className="text-xs font-serif text-[#B25749] tracking-widest">
              {ui.chHeadings[5].num} · {ui.chHeadings[5].sub}
            </div>
            <h3 className="text-xl font-serif font-semibold text-[#1E1D1B]">
              {ui.chHeadings[5].title}
            </h3>
          </div>

          <button
            type="button"
            onClick={() => setExpandAllYears((prev) => !prev)}
            className="text-xs text-[#7A5D3A] hover:text-[#B25749] underline underline-offset-4 transition-colors no-print cursor-pointer"
          >
            {expandAllYears ? ui.showSingleYear : ui.showAllYears}
          </button>
        </div>

        {yearTabs}
        {dossier.chapter6And7.years.map(yr => (
          <div key={yr.year} className={yearClass(yr.year)}>
            {renderYearDeepSection(yr)}
          </div>
        ))}
      </section>

      <section id={reportId('master-ch-7')} className="space-y-4 scroll-mt-24">
        <div className="space-y-2 border-b border-[#EDE8DF] pb-3">
          <div className="text-xs font-serif text-[#B25749] tracking-widest">
            {ui.chHeadings[6].num} · {ui.chHeadings[6].sub}
          </div>
          <h3 className="text-xl font-serif font-semibold text-[#1E1D1B] flex items-center gap-2">
            <Calendar className="w-5 h-5 text-[#B25749] shrink-0" />
            {ui.chHeadings[6].title}
          </h3>
          <p className="text-xs leading-relaxed">
            {lang === 'ja-JP' ? '立春から翌年の立春までを節入りで区切ります。時刻は UTC+8 です。点数は命式内の比較用で、成功確率ではありません。'
              : lang === 'zh-CN' ? '从立春排到次年立春，每月按交节时刻划分，时间采用 UTC+8。分数用于比较盘内各月，不代表成功概率。'
              : '從立春排到次年立春，每月按交節時刻劃分，時間採用 UTC+8。分數用於比較盤內各月，不代表成功機率。'}
          </p>
          <p className="text-xs leading-relaxed">
            {lang === 'ja-JP' ? `基準は${spec.base}点。喜用は天干 +${spec.ganGood}／地支 +${spec.zhiGood}、忌神は天干 ${spec.ganBad}／地支 ${spec.zhiBad}。流月の地支と日支の六合 +${spec.dayHe}／六沖 ${spec.dayChong}、月令との六合 +${spec.monthHe}／六沖 ${spec.monthChong}。相刑（自刑を含む）${spec.xing}、六害 ${spec.hai} をそれぞれ加算し、${spec.min}～${spec.max}点に収めます。`
              : lang === 'zh-CN' ? `基准分 ${spec.base}。喜用（天干 +${spec.ganGood}／地支 +${spec.zhiGood}），忌神（天干 ${spec.ganBad}／地支 ${spec.zhiBad}）。流月地支与日支六合 +${spec.dayHe}／六冲 ${spec.dayChong}，与月令六合 +${spec.monthHe}／六冲 ${spec.monthChong}。相刑（含自刑）${spec.xing}、六害 ${spec.hai}，逐项累加后限于 ${spec.min}～${spec.max} 分。`
              : `基準分 ${spec.base}。喜用（天干 +${spec.ganGood}／地支 +${spec.zhiGood}），忌神（天干 ${spec.ganBad}／地支 ${spec.zhiBad}）。流月地支與日支六合 +${spec.dayHe}／六沖 ${spec.dayChong}，與月令六合 +${spec.monthHe}／六沖 ${spec.monthChong}。相刑（含自刑）${spec.xing}、六害 ${spec.hai}，逐項累加後限於 ${spec.min}～${spec.max} 分。`}
          </p>
          {yearTabs}
          <button type="button" className="text-xs underline underline-offset-4 no-print" onClick={() => setExpandAllYears(v => !v)}>
            {expandAllYears ? ui.showSingleYear : ui.showAllYears}
          </button>
        </div>
        {dossier.chapter6And7.years.map(yr => (
          <div key={yr.year} className={yearClass(yr.year)}>
            <h4 className="font-serif font-semibold">{yr.year}年 · {yr.ganZhi}</h4>
            {/* Peak & Caution Month Callout Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl bg-[#F3F8F5] border border-[#CFE0D5] px-4 py-3 flex items-center justify-between gap-2">
                <span className="font-semibold text-[#24684B] shrink-0">{ui.peakMonthsLabel}</span>
                <span className="font-serif text-[#1E1D1B] text-right">
                  {yr.peakMonths.join(' · ') || emptyMonths}
                </span>
              </div>
              <div className="rounded-xl bg-[#FDF5F3] border border-[#E7CBC5] px-4 py-3 flex items-center justify-between gap-2">
                <span className="font-semibold text-[#B25749] shrink-0">{ui.cautionMonthsLabel}</span>
                <span className="font-serif text-[#1E1D1B] text-right">
                  {yr.cautionMonths.join(' · ') || emptyMonths}
                </span>
              </div>
            </div>

            {/* 12-Month Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {yr.months.map((m) => {
                const st = MONTH_TIER_STYLES[m.tier];
                return (
                  <div
                    key={`${yr.year}-m-${m.monthIndex}`}
                    className={`break-inside-avoid rounded-xl border p-3.5 space-y-1.5 ${st.card}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-sm font-serif font-semibold text-[#1E1D1B]">
                          {m.ganZhi}月
                        </span>
                        <span className="text-[11px] text-[#7A7267]">{m.solarWindow}</span>
                      </div>
                      <span className={`text-xs font-mono tabular-nums font-semibold ${st.score}`}>
                        {m.score}
                      </span>
                    </div>
                    <div className={`text-[11px] font-semibold ${st.label}`}>
                      {m.tierLabel}
                      {m.tenGod ? ` · ${m.tenGod}` : ''}
                    </div>
                    <p className="text-xs text-[#4A463F] leading-relaxed">{m.focus}</p>
                    <p className="text-[11px] leading-relaxed tabular-nums">{m.basis}</p>
                    <p className="text-[11px] tabular-nums text-[#62596C]">
                      <span className="inline-block">{m.startsAt}</span> – <span className="inline-block">{m.endsAt}</span>
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </section>

      {/* ==================== CHAPTER 8: LUCKY PLAYBOOK & FOLLOW-UP QUESTIONS ==================== */}
      <section id={reportId('master-ch-8')} className="space-y-5 scroll-mt-24">
        <div className="space-y-1 border-b border-[#EDE8DF] pb-3">
          <div className="text-xs font-serif text-[#B25749] tracking-widest">
            {ui.chHeadings[7].num} · {ui.chHeadings[7].sub}
          </div>
          <h3 className="text-xl font-serif font-semibold text-[#1E1D1B]">
            {ui.chHeadings[7].title}
          </h3>
        </div>

        {/* Personal Lucky Profile Grid */}
        <div className="rounded-2xl bg-[#F7F4EE] border border-[#E2DACB] p-5 space-y-4">
          <div className="text-xs font-serif font-semibold text-[#1E1D1B] flex items-center gap-1.5">
            <Compass className="w-4 h-4 text-[#B25749]" />
            <span>{ui.luckyTitle}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            <div className="space-y-1.5">
              <div className="text-[11px] text-[#7A7267]">{ui.luckyColors}</div>
              <div className="flex flex-wrap items-center gap-2">
                {dossier.chapter8.luckyKit.colors.map((c) => (
                  <span
                    key={c.name}
                    className="inline-flex items-center gap-1.5 text-[#1E1D1B] font-medium"
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-black/10 inline-block shrink-0"
                      style={{ backgroundColor: c.hex }}
                    />
                    <span>{c.name}</span>
                  </span>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <div className="text-[11px] text-[#7A7267]">{ui.luckyDir}</div>
              <div className="font-medium text-[#1E1D1B]">{dossier.chapter8.luckyKit.directions}</div>
            </div>

            <div className="space-y-1">
              <div className="text-[11px] text-[#7A7267]">{ui.luckyZodiac}</div>
              <div className="font-medium text-[#1E1D1B]">{dossier.chapter8.luckyKit.nobleZodiacs}</div>
            </div>

            <div className="space-y-1">
              <div className="text-[11px] text-[#7A7267]">{ui.luckyMat}</div>
              <div className="text-[#3F3C36] leading-relaxed">{dossier.chapter8.luckyKit.materials}</div>
            </div>

            <div className="space-y-1 sm:col-span-2">
              <div className="text-[11px] text-[#7A7267]">{ui.luckyHours}</div>
              <div className="text-[#3F3C36] leading-relaxed">{dossier.chapter8.luckyKit.primeHours}</div>
            </div>
          </div>

          <div className="pt-3 border-t border-[#E5DFD5] grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-[#4A463F] leading-relaxed">
            <div>{dossier.chapter8.luckyKit.spaceTip}</div>
            <div>{dossier.chapter8.luckyKit.habitTip}</div>
          </div>
        </div>

        {/* 5 Tailored Follow-Up Questions */}
        <div className="space-y-2.5 no-print">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h4 className="text-sm font-serif font-semibold text-[#1E1D1B] flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#B25749]" />
              <span>{ui.questionsTitle}</span>
            </h4>
            <span className="text-[11px] text-[#7A7267]">{ui.questionsHint}</span>
          </div>

          <div className="grid grid-cols-1 gap-2">
            {dossier.chapter8.followUpQuestions.map((q, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => onOpenConcierge(q)}
                className="w-full text-left rounded-xl bg-[#FAF8F4] hover:bg-[#F3EDE3] border border-[#E5DFD5] hover:border-[#B25749]/50 px-4 py-3 flex items-center justify-between gap-3 text-xs text-[#2E2C28] transition-colors group cursor-pointer"
              >
                <span className="leading-relaxed">
                  <span className="font-mono text-[#B25749] mr-2">Q{idx + 1}</span>
                  {q}
                </span>
                <ArrowUpRight className="w-4 h-4 text-[#8C8479] group-hover:text-[#B25749] shrink-0" />
              </button>
            ))}
          </div>
        </div>

        {/* Closing Editorial Blessing */}
        <blockquote className="py-5 border-y border-[#E2DACB] text-center font-serif text-sm sm:text-base text-[#3F3C36] leading-[1.9] max-w-2xl mx-auto">
          「{dossier.chapter8.closingBlessing}」
        </blockquote>
      </section>

      {/* Bottom Actions */}
      <footer className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-3 no-print">
        <button
          type="button"
          onClick={() => window.print()}
          className="h-11 px-4 rounded-xl border border-[#CFC7BA] bg-[#FCFBF8] text-xs sm:text-sm font-medium text-[#1E1D1B] hover:bg-[#F6F3EC] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
        >
          <Printer className="w-4 h-4 text-[#6A655D]" />
          <span>{ui.printAllBtn}</span>
        </button>
        <button
          type="button"
          onClick={() => onOpenConcierge(ui.askMasterBtn)}
          className="h-11 px-4 rounded-xl bg-[#1E1D1B] text-[#FCFBF8] text-xs sm:text-sm font-medium hover:bg-[#32302C] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
        >
          <MessageCircle className="w-4 h-4 text-[#D6B884]" />
          <span>{ui.askMasterBtn}</span>
        </button>
      </footer>
    </article>
  );
}
