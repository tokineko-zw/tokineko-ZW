import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, ChevronDown, ChevronUp, Lock, ShieldCheck, Unlock } from 'lucide-react';
import type {
  BirthInput,
  CompatibilityResult,
  ElementKey,
  FullChartResult,
  RelationType,
} from '../lib/astroEngine';
import type { Lang, UIStrings } from '../lib/i18n';
import { BirthInputFields } from './BirthInputForm';
import { BaziChartSection, ELEMENT_STYLE } from './BaziChartSection';
import { ZiweiGridSection } from './ZiweiGridSection';
import { resolveChartPersona } from '../lib/spiritPersonas';
import { SpiritCardArtwork } from './SpiritCardArtwork';

interface CompatibilityViewProps {
  inputA: BirthInput;
  inputB: BirthInput;
  relationType: RelationType;
  result: CompatibilityResult;
  onUpdate: (a: BirthInput, b: BirthInput, rel: RelationType) => void;
  onOpenConcierge: (prompt?: string) => void;
  lang: Lang;
  t: UIStrings;
}

const ELEMENT_ORDER: ElementKey[] = ['water', 'wood', 'fire', 'earth', 'metal'];

const GAN_HE_SET = new Set(['甲己', '己甲', '乙庚', '庚乙', '丙辛', '辛丙', '丁壬', '壬丁', '戊癸', '癸戊']);
const ZHI_LIU_HE_SET = new Set(['子丑', '丑子', '寅亥', '亥寅', '卯戌', '戌卯', '辰酉', '酉辰', '巳申', '申巳', '午未', '未午']);
const ZHI_CHONG_SET = new Set(['子午', '午子', '丑未', '未丑', '寅申', '申寅', '卯酉', '酉卯', '辰戌', '戌辰', '巳亥', '亥巳']);
const GENERATES_MAP: Record<ElementKey, ElementKey> = {
  wood: 'fire',
  fire: 'earth',
  earth: 'metal',
  metal: 'water',
  water: 'wood',
};

function getPillarPairTags(
  ganA: string,
  zhiA: string,
  elA: ElementKey,
  ganB: string,
  zhiB: string,
  elB: ElementKey,
  lang: Lang
): { label: string; tone: 'good' | 'tension' | 'neutral' }[] {
  const tags: { label: string; tone: 'good' | 'tension' | 'neutral' }[] = [];
  if (GAN_HE_SET.has(`${ganA}${ganB}`)) {
    tags.push({
      label: lang === 'ja-JP' ? '干合' : '天干五合',
      tone: 'good',
    });
  } else if (GENERATES_MAP[elA] === elB || GENERATES_MAP[elB] === elA) {
    tags.push({
      label: lang === 'ja-JP' ? '五行相生' : '天干相生',
      tone: 'good',
    });
  } else if (ganA === ganB) {
    tags.push({
      label: lang === 'ja-JP' ? '同干共鳴' : lang === 'zh-CN' ? '天干伏吟共鸣' : '天干同氣共鳴',
      tone: 'neutral',
    });
  }

  if (ZHI_LIU_HE_SET.has(`${zhiA}${zhiB}`)) {
    tags.push({
      label: lang === 'ja-JP' ? '支合' : '地支六合',
      tone: 'good',
    });
  } else if (ZHI_CHONG_SET.has(`${zhiA}${zhiB}`)) {
    tags.push({
      label: lang === 'ja-JP' ? '相冲' : lang === 'zh-CN' ? '地支相冲' : '地支相沖',
      tone: 'tension',
    });
  } else if (zhiA === zhiB) {
    tags.push({
      label: lang === 'ja-JP' ? '同支' : '地支同氣',
      tone: 'neutral',
    });
  }

  if (tags.length === 0) {
    tags.push({
      label: lang === 'ja-JP' ? '平穏調和' : lang === 'zh-CN' ? '平和互补' : '平和互補',
      tone: 'neutral',
    });
  }
  return tags;
}

function NatalWheel({
  label,
  chart,
  t,
}: {
  label: string;
  chart: FullChartResult;
  t: UIStrings;
}) {
  const pillars = chart.bazi.pillars;
  const ringChars = [
    pillars[0].gan,
    pillars[0].zhi,
    pillars[1].gan,
    pillars[1].zhi,
    pillars[2].gan,
    pillars[2].zhi,
    pillars[3].gan,
    pillars[3].zhi,
  ];

  const topElements = (Object.keys(chart.bazi.elementCounts) as ElementKey[])
    .sort((a, b) => chart.bazi.elementCounts[b] - chart.bazi.elementCounts[a])
    .slice(0, 3);

  return (
    <div className="flex flex-col items-center space-y-3">
      <div className="text-xs font-medium text-[#6A655D]">
        {chart.input.name || label} · {chart.bazi.dayMaster}
      </div>

      {/* Circular Neo-Chinese Natal Wheel */}
      <div className="relative w-32 h-32 sm:w-40 sm:h-40">
        <svg viewBox="0 0 160 160" className="w-full h-full">
          <circle cx="80" cy="80" r="76" fill="#EDE8DF" fillOpacity="0.65" stroke="#CFC7BA" strokeWidth="1.2" />
          <circle cx="80" cy="80" r="46" fill="#FCFBF8" stroke="#CFC7BA" strokeWidth="1.2" />
          {Array.from({ length: 8 }, (_, i) => {
            const angle = (i * 45 - 22.5) * (Math.PI / 180);
            const x1 = 80 + 46 * Math.cos(angle);
            const y1 = 80 + 46 * Math.sin(angle);
            const x2 = 80 + 76 * Math.cos(angle);
            const y2 = 80 + 76 * Math.sin(angle);
            return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#CFC7BA" strokeWidth="1" />;
          })}
          {ringChars.map((ch, i) => {
            const angle = (i * 45 - 90) * (Math.PI / 180);
            const x = 80 + 61 * Math.cos(angle);
            const y = 80 + 61 * Math.sin(angle);
            return (
              <text
                key={i}
                x={x}
                y={y}
                textAnchor="middle"
                dominantBaseline="central"
                className="fill-[#4A463F] text-[11px] font-serif"
              >
                {ch}
              </text>
            );
          })}
          <text
            x="80"
            y="80"
            textAnchor="middle"
            dominantBaseline="central"
            className="fill-[#1E1D1B] text-[26px] font-serif font-medium"
          >
            {label}
          </text>
        </svg>
      </div>

      <div className="flex items-center gap-1.5">
        {topElements.map((el) => (
          <span
            key={el}
            className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium text-[#FCFBF8] ${ELEMENT_STYLE[el].bg}`}
          >
            {t.bazi.elementPoetic[el]}
          </span>
        ))}
      </div>
    </div>
  );
}

export function CompatibilityView({
  inputA,
  inputB,
  relationType,
  result,
  onUpdate,
  onOpenConcierge,
  lang,
  t,
}: CompatibilityViewProps) {
  const [hasGenerated, setHasGenerated] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [draftA, setDraftA] = useState<BirthInput>(inputA);
  const [draftB, setDraftB] = useState<BirthInput>(inputB);
  const [draftRel, setDraftRel] = useState<RelationType>(relationType);
  const [unlocked, setUnlocked] = useState(false);
  const [chartViewMode, setChartViewMode] = useState<'bazi' | 'ziwei'>('bazi');
  const [activeZiweiPerson, setActiveZiweiPerson] = useState<'A' | 'B'>('A');
  const [spiritImgErr, setSpiritImgErr] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setDraftA(inputA);
    setDraftB(inputB);
    setDraftRel(relationType);
  }, [inputA, inputB, relationType]);

  const circumference = 2 * Math.PI * 52;
  const dashOffset = circumference * (1 - result.score / 100);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdate(draftA, draftB, draftRel);
    setHasGenerated(true);
    setFormOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenSample = () => {
    onUpdate(draftA, draftB, draftRel);
    setHasGenerated(true);
    setFormOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const copy =
    lang === 'ja-JP'
      ? {
          stepEyebrow: 'DUAL BIRTH INTAKE · 双方の生辰入力',
          stepTitle: 'ふたりの生年月日を入力して合盤を作成',
          stepDesc: '出生地の経度からそれぞれの真太陽時を補正し、四柱推命の双盤対照・五行補完・紫微斗数十二宮を同時に展開します。',
          relationLabel: '関係タイプを選択',
          sampleBtn: 'サンプル合盤を先に見る',
          backToForm: '双方の生辰を再入力する',
          pillarMatchTitle: '四柱干支の合冲対照',
          pillarMatchSub: '年・月・日・時の四柱を重ね合わせ、干合・支合・相冲の共鳴点を映し出します。',
          fullChartsTitle: '双方の精密命盤（実盤対照）',
          fullChartsSub: '結果だけでなく、おふたりの真太陽時補正済み四柱八字と紫微十二宮をそのまま確認できます。',
          tabBazi: '四柱八字 · 双盤並排',
          tabZiwei: '紫微十二宮 · 切替閲覧',
          personALabel: '甲方 (A)',
          personBLabel: '乙方 (B)',
          relationFocus: {
            romantic: '重点検視：日干相性・夫妻宮共鳴・愛情表現と日常の心地よさ',
            situationship: '重点検視：月支の初見引力・距離が縮まるテンポ・次の一歩のタイミング',
            marriage: '重点検視：日支と時支の長期安定度・五行相互補完・暮らしと家計の歩幅',
            business: '重点検視：月支と官禄宮の協同性・強みの役割分担・意思決定と収益ルール',
          },
        }
      : lang === 'zh-CN'
        ? {
            stepEyebrow: 'DUAL BIRTH INTAKE · 双方生辰起盘',
            stepTitle: '填写双方生辰，排定双人合盘',
            stepDesc: '系统将按双方出生地分别校准真太阳时，同步排出完整的甲乙八字四柱、紫微十二宫方盘与五行互补分析。',
            relationLabel: '选择两人的关系场景',
            sampleBtn: '先看一组示例双人合盘',
            backToForm: '重新填写双方生辰',
            pillarMatchTitle: '双方四柱干支合冲对照',
            pillarMatchSub: '逐柱比对年、月、日、时天干五合、地支六合与相冲张力。',
            fullChartsTitle: '双方完整排盘明细（八字 × 紫微实盘）',
            fullChartsSub: '不只看分数结果，可完整检视甲乙两方的真实八字四柱、十神神煞与紫微十二宫三方四正。',
            tabBazi: '八字四柱 · 双盘并排',
            tabZiwei: '紫微十二宫 · 交互方盘',
            personALabel: '甲方 (A)',
            personBLabel: '乙方 (B)',
            relationFocus: {
              romantic: '重点检视：日主相合、紫微夫妻宫呼应与日常情绪安抚节奏',
              situationship: '重点检视：月柱破冰引力、推拉张力与打破暧昧的最佳时机',
              marriage: '重点检视：日支夫妻宫与时支居家步调、五行托底与长期稳固度',
              business: '重点检视：月柱事业同频、官禄宫能力互补与合伙分工权责',
            },
          }
        : {
            stepEyebrow: 'DUAL BIRTH INTAKE · 雙方生辰起盤',
            stepTitle: '填寫雙方生辰，排定雙人合盤',
            stepDesc: '系統將依雙方出生地分別校準真太陽時，同步排出完整的甲乙八字四柱、紫微十二宮方盤與五行互補分析。',
            relationLabel: '選擇兩人的關係場景',
            sampleBtn: '先看一組示例雙人合盤',
            backToForm: '重新填寫雙方生辰',
            pillarMatchTitle: '雙方四柱干支合沖對照',
            pillarMatchSub: '逐柱比對年、月、日、時天干五合、地支六合與相沖張力。',
            fullChartsTitle: '雙方完整排盤明細（八字 × 紫微實盤）',
            fullChartsSub: '不只看分數結果，可完整檢視甲乙兩方的真實八字四柱、十神神煞與紫微十二宮三方四正。',
            tabBazi: '八字四柱 · 雙盤並列',
            tabZiwei: '紫微十二宮 · 互動方盤',
            personALabel: '甲方 (A)',
            personBLabel: '乙方 (B)',
            relationFocus: {
              romantic: '重點檢視：日主相合、紫微夫妻宮呼應與日常情緒安撫節奏',
              situationship: '重點檢視：月柱破冰引力、推拉張力與打破曖昧的最佳時機',
              marriage: '重點檢視：日支夫妻宮與時支居家步調、五行托底與長期穩固度',
              business: '重點檢視：月柱事業同頻、官祿宮能力互補與合夥分工權責',
            },
          };

  const reassuranceText =
    lang === 'ja-JP'
      ? '相性合盤の視点：二人の関係は干支や単一の星だけで決めつけるものではなく、八字の五行補完・十神の調和と紫微十二宮の歩幅を全体から読み解き、心地よい付き合い方を見つけるためのものです。'
      : lang === 'zh-CN'
        ? '理性合盘说明：双人合盘看的是八字五行互补、十神互动与紫微宫位节律的全局磨合，绝非单凭生肖属相或单一凶星就轻率下定论。'
        : '理性合盤說明：雙人合盤看的是八字五行互補、十神互動與紫微宮位節律的全局磨合，絕非單憑生肖屬相或單一凶星就輕率下定論。';

  const privacyNoteText =
    lang === 'ja-JP'
      ? 'ブラウザ内で即時演算し、おふたりの生年月日データは一切保存しません · 伝統文化参考'
      : lang === 'zh-CN'
        ? '纯本地实时演算，不储存双方的个人生辰资料 · 传统文化参考'
        : '純本地即時演算，不儲存雙方的個人生辰資料 · 傳統文化參考';

  // Stage 1: Dedicated Dual-Birth Intake Form (actual排盤程序 before showing results)
  if (!hasGenerated) {
    return (
      <div className="space-y-6 pt-2">
        <div className="text-center space-y-2 max-w-2xl mx-auto">
          <div className="text-xs font-display tracking-[0.22em] text-[#8C7A62]">
            {copy.stepEyebrow}
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif font-semibold tracking-wide text-[#1E1D1B]">
            {t.compatHero.title}
          </h1>
          <p className="text-xs sm:text-sm text-[#6A655D] leading-relaxed">{copy.stepDesc}</p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 sm:p-7 space-y-6 shadow-[0_12px_34px_-24px_rgba(30,29,27,0.1)]"
        >
          {/* Relationship Scenario Switcher */}
          <div className="space-y-2.5 border-b border-[#EDE8DF] pb-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="text-sm font-serif font-semibold text-[#1E1D1B]">{copy.stepTitle}</div>
                <div className="text-xs text-[#6A655D]">{copy.relationLabel}</div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-lg bg-[#EDE8DF] self-start sm:self-auto">
                {(['romantic', 'situationship', 'marriage', 'business'] as RelationType[]).map((rel) => (
                  <button
                    key={rel}
                    type="button"
                    onClick={() => setDraftRel(rel)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                      draftRel === rel
                        ? 'bg-[#FCFBF8] text-[#B25749] shadow-xs'
                        : 'text-[#6A655D] hover:text-[#1E1D1B]'
                    }`}
                  >
                    {t.form.relations[rel]}
                  </button>
                ))}
              </div>
            </div>
            <div className="text-xs text-[#7A5D3A] bg-[#F6F3EC] border border-[#E5DFD5] rounded-lg px-3 py-2">
              {copy.relationFocus[draftRel]}
            </div>
            <div className="text-[11px] text-[#5C564E] bg-[#FAF4EA]/75 border border-[#E8DAC4] rounded-lg px-3 py-2 leading-relaxed">
              {reassuranceText}
            </div>
          </div>

          {/* Dual Side-by-Side Birth Input Forms */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
            <div className="rounded-xl bg-[#F6F3EC]/60 border border-[#E5DFD5] p-4 sm:p-5">
              <BirthInputFields
                value={draftA}
                onChange={setDraftA}
                lang={lang}
                t={t}
                heading={t.form.personA}
                idPrefix="compat-intake-a"
              />
            </div>
            <div className="rounded-xl bg-[#F6F3EC]/60 border border-[#E5DFD5] p-4 sm:p-5">
              <BirthInputFields
                value={draftB}
                onChange={setDraftB}
                lang={lang}
                t={t}
                heading={t.form.personB}
                idPrefix="compat-intake-b"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-[#EDE8DF] space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <button
                type="button"
                onClick={handleOpenSample}
                className="text-xs text-[#7A6A55] hover:text-[#B25749] underline underline-offset-4 transition-colors text-left cursor-pointer"
              >
                {copy.sampleBtn} →
              </button>

              <button
                type="submit"
                className="w-full sm:w-auto h-12 px-8 rounded-xl bg-[#1E1D1B] text-[#FCFBF8] text-sm font-medium hover:bg-[#32302C] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <span>{t.form.submitCompat}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
            <div className="inline-flex items-center gap-1.5 text-[11px] text-[#8C847A]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#6B8874] shrink-0" />
              <span>{privacyNoteText}</span>
            </div>
          </div>
        </form>
      </div>
    );
  }

  // Stage 2: Full Generated Dual-Chart Compatibility Result + Real Side-by-Side Charts
  const nameA = result.chartA.input.name || copy.personALabel;
  const nameB = result.chartB.input.name || copy.personBLabel;
  const personaA = resolveChartPersona(result.chartA, lang);
  const personaB = resolveChartPersona(result.chartB, lang);
  const spiritA = personaA.primarySpirit;
  const spiritB = personaB.primarySpirit;
  const spiritACopy = spiritA.copy[lang];
  const spiritBCopy = spiritB.copy[lang];

  return (
    <div className="space-y-6 pt-1">
      {/* Top Result Header with Back to Form */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#DFD9CE] pb-4">
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() => {
              setHasGenerated(false);
              setFormOpen(false);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="inline-flex items-center gap-1.5 text-xs text-[#6A655D] hover:text-[#B25749] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{copy.backToForm}</span>
          </button>
          <h1 className="text-2xl sm:text-3xl font-serif font-semibold tracking-wide text-[#1E1D1B]">
            {nameA} × {nameB} · {t.compatHero.title}
          </h1>
          <p className="text-xs text-[#6A655D]">
            {result.chartA.solarDateText} ({result.chartA.trueSolar.cityLabel}) ·{' '}
            {result.chartB.solarDateText} ({result.chartB.trueSolar.cityLabel})
          </p>
        </div>

        <button
          type="button"
          onClick={() => setFormOpen((v) => !v)}
          className="self-start md:self-auto inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#FCFBF8] bg-[#1E1D1B] rounded-lg hover:bg-[#32302C] transition-colors whitespace-nowrap"
        >
          <span>{formOpen ? t.form.collapseToggle : t.form.editToggle}</span>
          {formOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* Relationship Selector + Collapsible Re-calculate Dual Birth Form */}
      <div className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-lg bg-[#EDE8DF]">
            {(['romantic', 'situationship', 'marriage', 'business'] as RelationType[]).map((rel) => (
              <button
                key={rel}
                type="button"
                onClick={() => {
                  setDraftRel(rel);
                  onUpdate(inputA, inputB, rel);
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  relationType === rel
                    ? 'bg-[#FCFBF8] text-[#B25749] shadow-xs'
                    : 'text-[#6A655D] hover:text-[#1E1D1B]'
                }`}
              >
                {t.form.relations[rel]}
              </button>
            ))}
          </div>

          <div className="text-xs text-[#7A5D3A]">
            {copy.relationFocus[relationType]}
          </div>
        </div>

        <div className="text-[11px] text-[#5C564E] bg-[#FAF4EA]/75 border border-[#E8DAC4] rounded-lg px-3.5 py-2 leading-relaxed">
          {reassuranceText}
        </div>

        {formOpen && (
          <form onSubmit={handleSubmit} className="pt-4 border-t border-[#EDE8DF] space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <BirthInputFields
                value={draftA}
                onChange={setDraftA}
                lang={lang}
                t={t}
                heading={t.form.personA}
                idPrefix="compat-edit-a"
              />
              <BirthInputFields
                value={draftB}
                onChange={setDraftB}
                lang={lang}
                t={t}
                heading={t.form.personB}
                idPrefix="compat-edit-b"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="w-full sm:w-auto px-6 py-2.5 rounded-lg bg-[#1E1D1B] text-[#FCFBF8] text-sm font-medium hover:bg-[#32302C] transition-colors"
              >
                {t.form.submitCompat}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Main Compatibility Visual Stage + Pillar-by-Pillar Comparison + Integrated Dual Spirit Strip */}
      <section className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 sm:p-8 space-y-7">
        {/* Dual Wheels + Vertical 年月日時 Axis */}
        <div className="flex items-center justify-center gap-4 sm:gap-10">
          <NatalWheel label="A" chart={result.chartA} t={t} />

          <div className="flex flex-col items-center justify-center gap-3 py-2 text-[#9A9389] font-serif text-sm sm:text-base select-none">
            {t.compat.axisLabels.map((lbl, i) => (
              <span key={i}>{lbl}</span>
            ))}
          </div>

          <NatalWheel label="B" chart={result.chartB} t={t} />
        </div>

        {/* Central Circular Compatibility Score Ring */}
        <div className="flex flex-col items-center space-y-4">
          <div className="relative w-32 h-32 sm:w-36 sm:h-36">
            <svg viewBox="0 0 128 128" className="w-full h-full -rotate-90">
              <circle cx="64" cy="64" r="58" fill="none" stroke="#E5DFD5" strokeWidth="1" />
              <circle cx="64" cy="64" r="52" fill="none" stroke="#EDE8DF" strokeWidth="6" />
              <circle
                cx="64"
                cy="64"
                r="52"
                fill="none"
                stroke="#B26255"
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-all duration-700"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl sm:text-4xl font-mono font-medium tabular-nums text-[#1E1D1B]">
                {result.score}%
              </span>
              <span className="text-[11px] text-[#B25749] font-medium mt-0.5">
                {t.form.relations[relationType]}
              </span>
            </div>
          </div>

          {result.highlights.length > 0 && (
            <div className="text-xs text-[#6A655D] text-center">{result.highlights.join(' · ')}</div>
          )}

          {/* Five Elements Complementarity Bar */}
          <div className="w-full max-w-md space-y-2 pt-1">
            <div className="text-center text-xs text-[#6A655D]">{t.compat.complementTitle}</div>
            <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-[#EDE8DF]">
              {ELEMENT_ORDER.map((el) => {
                const val = result.elementComplement[el];
                return (
                  <div
                    key={el}
                    style={{ width: `${Math.max(8, val)}%`, backgroundColor: ELEMENT_STYLE[el].bar }}
                    title={`${t.bazi.elements[el]} ${val}%`}
                    className="h-full"
                  />
                );
              })}
            </div>
          </div>
        </div>

        {/* Pillar-by-Pillar Classical Interaction Matrix */}
        <div className="pt-5 border-t border-[#EDE8DF] space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
            <h2 className="text-sm font-serif font-semibold text-[#1E1D1B]">{copy.pillarMatchTitle}</h2>
            <span className="text-[11px] text-[#8C847A]">{copy.pillarMatchSub}</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {result.chartA.bazi.pillars.map((pA, idx) => {
              const pB = result.chartB.bazi.pillars[idx];
              const tags = getPillarPairTags(
                pA.gan,
                pA.zhi,
                pA.ganElement,
                pB.gan,
                pB.zhi,
                pB.ganElement,
                lang
              );
              const isDay = idx === 2;
              return (
                <div
                  key={idx}
                  className={`rounded-xl p-3 border text-center space-y-2 ${
                    isDay
                      ? 'bg-[#FAF6EF] border-[#B25749]/50'
                      : 'bg-[#F6F3EC]/65 border-[#E5DFD5]'
                  }`}
                >
                  <div className={`text-[11px] font-medium ${isDay ? 'text-[#B25749]' : 'text-[#6A655D]'}`}>
                    {t.bazi.pillars[idx]}
                  </div>
                  <div className="flex items-center justify-center gap-2 font-serif text-base font-semibold text-[#1E1D1B]">
                    <span>
                      {pA.gan}
                      {pA.zhi}
                    </span>
                    <span className="text-xs text-[#9A9389] font-sans">×</span>
                    <span>
                      {pB.gan}
                      {pB.zhi}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-1">
                    {tags.map((tg, tIdx) => (
                      <span
                        key={tIdx}
                        className={`text-[10px] px-1.5 py-0.5 rounded ${
                          tg.tone === 'good'
                            ? 'bg-[#6B8874]/15 text-[#43604C]'
                            : tg.tone === 'tension'
                              ? 'bg-[#B25749]/15 text-[#964236]'
                              : 'bg-[#E8E2D7] text-[#5F5A52]'
                        }`}
                      >
                        {tg.label}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Compact Integrated Dual ShenSha Spirit Companion Strip (Subordinate to Main Compatibility Chart) */}
        <div className="pt-5 border-t border-[#EDE8DF] space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
            <h2 className="text-sm font-serif font-semibold text-[#1E1D1B]">
              {lang === 'ja-JP'
                ? '双方の神煞星霊イメージ対照'
                : lang === 'zh-CN'
                  ? '双方神煞星灵气质对照'
                  : '雙方神煞星靈氣質對照'}
            </h2>
            <span className="text-[11px] text-[#8C847A]">
              {spiritACopy.name} × {spiritBCopy.name}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {/* Person A Compact Spirit Card */}
            <div className="rounded-xl bg-[#F6F3EC]/65 border border-[#E5DFD5] p-3.5 flex items-center gap-3.5">
              <div className="relative w-16 sm:w-20 aspect-[3/4] rounded-lg bg-[#FAF8F2] border border-[#EDE8DF] overflow-hidden shrink-0 flex items-center justify-center p-0.5">
                <SpiritCardArtwork spirit={spiritA} alt={`${nameA} - ${spiritACopy.name}`} />
              </div>
              <div className="min-w-0 space-y-1">
                <div className="text-[11px] font-mono text-[#7C756A] truncate">
                  {nameA} · {personaA.dayMasterLabel}
                </div>
                <div className="flex flex-wrap items-baseline gap-2">
                  <span
                    className="font-serif text-base font-semibold"
                    style={{ color: spiritA.accentColor }}
                  >
                    {spiritACopy.name}
                  </span>
                  <span className="text-[11px] text-[#6A655D]">{spiritACopy.shortTrait}</span>
                </div>
                <p className="text-xs text-[#4A463F] leading-relaxed line-clamp-2">
                  {spiritACopy.tagline}
                </p>
              </div>
            </div>

            {/* Person B Compact Spirit Card */}
            <div className="rounded-xl bg-[#F6F3EC]/65 border border-[#E5DFD5] p-3.5 flex items-center gap-3.5">
              <div className="relative w-16 sm:w-20 aspect-[3/4] rounded-lg bg-[#FAF8F2] border border-[#EDE8DF] overflow-hidden shrink-0 flex items-center justify-center p-0.5">
                <SpiritCardArtwork spirit={spiritB} alt={`${nameB} - ${spiritBCopy.name}`} />
              </div>
              <div className="min-w-0 space-y-1">
                <div className="text-[11px] font-mono text-[#7C756A] truncate">
                  {nameB} · {personaB.dayMasterLabel}
                </div>
                <div className="flex flex-wrap items-baseline gap-2">
                  <span
                    className="font-serif text-base font-semibold"
                    style={{ color: spiritB.accentColor }}
                  >
                    {spiritBCopy.name}
                  </span>
                  <span className="text-[11px] text-[#6A655D]">{spiritBCopy.shortTrait}</span>
                </div>
                <p className="text-xs text-[#4A463F] leading-relaxed line-clamp-2">
                  {spiritBCopy.tagline}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ACTUAL DUAL CHARTS SECTION: Side-by-Side BaZi + Interactive Ziwei Switcher */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#DFD9CE] pb-3.5">
          <div className="space-y-1">
            <h2 className="text-xl font-serif font-semibold text-[#1E1D1B]">{copy.fullChartsTitle}</h2>
            <p className="text-xs text-[#6A655D]">{copy.fullChartsSub}</p>
          </div>

          <div className="inline-flex gap-1 p-1 rounded-lg bg-[#ECE7DE] border border-[#DDD6CA] self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setChartViewMode('bazi')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                chartViewMode === 'bazi'
                  ? 'bg-[#6B645B] text-[#FCFBF8] shadow-2xs'
                  : 'text-[#6E685F] hover:text-[#3A3631] hover:bg-[#FCFBF8]/55'
              }`}
            >
              {copy.tabBazi}
            </button>
            <button
              type="button"
              onClick={() => setChartViewMode('ziwei')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                chartViewMode === 'ziwei'
                  ? 'bg-[#6B645B] text-[#FCFBF8] shadow-2xs'
                  : 'text-[#6E685F] hover:text-[#3A3631] hover:bg-[#FCFBF8]/55'
              }`}
            >
              {copy.tabZiwei}
            </button>
          </div>
        </div>

        {chartViewMode === 'bazi' ? (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
            <div className="space-y-2">
              <div className="flex items-center justify-between px-1 text-xs">
                <span className="font-serif font-semibold text-[#1E1D1B]">
                  {copy.personALabel} · {nameA}
                </span>
                <span className="font-mono text-[#6A655D]">
                  {result.chartA.trueSolar.cityLabel} · {result.chartA.solarDateText}
                </span>
              </div>
              <BaziChartSection chart={result.chartA} t={t} />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between px-1 text-xs">
                <span className="font-serif font-semibold text-[#1E1D1B]">
                  {copy.personBLabel} · {nameB}
                </span>
                <span className="font-mono text-[#6A655D]">
                  {result.chartB.trueSolar.cityLabel} · {result.chartB.solarDateText}
                </span>
              </div>
              <BaziChartSection chart={result.chartB} t={t} />
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="inline-flex p-1 rounded-lg bg-[#FCFBF8] border border-[#DFD9CE]">
                <button
                  type="button"
                  onClick={() => setActiveZiweiPerson('A')}
                  className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                    activeZiweiPerson === 'A'
                      ? 'bg-[#B25749] text-[#FCFBF8]'
                      : 'text-[#6A655D] hover:text-[#1E1D1B]'
                  }`}
                >
                  {copy.personALabel} · {nameA}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveZiweiPerson('B')}
                  className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                    activeZiweiPerson === 'B'
                      ? 'bg-[#B25749] text-[#FCFBF8]'
                      : 'text-[#6A655D] hover:text-[#1E1D1B]'
                  }`}
                >
                  {copy.personBLabel} · {nameB}
                </button>
              </div>
              <div className="text-xs font-mono text-[#6A655D]">
                {activeZiweiPerson === 'A'
                  ? `${result.chartA.ziwei.fiveElementsClass} · ${result.chartA.solarDateText}`
                  : `${result.chartB.ziwei.fiveElementsClass} · ${result.chartB.solarDateText}`}
              </div>
            </div>

            <ZiweiGridSection
              key={activeZiweiPerson}
              chart={activeZiweiPerson === 'A' ? result.chartA : result.chartB}
              t={t}
            />
          </div>
        )}
      </section>

      {/* Bottom 2-Column Split: Free Summary + Frosted Locked Master Disclosure */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
        <article className="bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 sm:p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="border-b border-[#EDE8DF] pb-3">
              <h2 className="text-lg font-serif font-semibold text-[#1E1D1B]">{t.compat.freeTitle}</h2>
              <div className="text-[11px] font-display tracking-[0.16em] text-[#9A9389] mt-0.5">
                {t.compat.freeEn}
              </div>
            </div>
            <p className="text-sm text-[#3F3C36] leading-relaxed">{result.freeSummary}</p>
          </div>

          <div className="pt-3 border-t border-[#EDE8DF] flex items-center justify-between text-xs text-[#6A655D]">
            <span>
              A {result.chartA.bazi.pillars[2].gan}
              {result.chartA.bazi.pillars[2].zhi} × B {result.chartB.bazi.pillars[2].gan}
              {result.chartB.bazi.pillars[2].zhi}
            </span>
            <button
              type="button"
              onClick={() => onOpenConcierge(t.concierge.quickPrompts[2])}
              className="text-[#B25749] hover:underline font-medium"
            >
              {t.master.askMaster}
            </button>
          </div>
        </article>

        <article className="relative bg-[#FCFBF8] border border-[#DFD9CE] rounded-2xl p-5 sm:p-6 overflow-hidden flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-2 border-b border-[#EDE8DF] pb-3">
              <div>
                <h2 className="text-lg font-serif font-semibold text-[#1E1D1B]">{t.compat.fullTitle}</h2>
                <div className="text-[11px] font-display tracking-[0.16em] text-[#9A9389] mt-0.5">
                  {t.compat.fullEn}
                </div>
              </div>
              {unlocked ? (
                <button
                  type="button"
                  onClick={() => setUnlocked(false)}
                  className="inline-flex items-center gap-1 text-[11px] text-[#6A655D] hover:text-[#1E1D1B]"
                >
                  <Unlock className="w-3.5 h-3.5 text-[#6B8874]" />
                  <span>{t.compat.relockDemo}</span>
                </button>
              ) : (
                <Lock className="w-4 h-4 text-[#9A9389] shrink-0 mt-1" />
              )}
            </div>

            <div
              className={`space-y-4 transition-all duration-300 ${
                unlocked ? '' : 'blur-[5px] select-none pointer-events-none opacity-65'
              }`}
            >
              {result.fullChapters.map((ch, idx) => (
                <div key={idx} className="space-y-1">
                  <h3 className="text-sm font-serif font-semibold text-[#1E1D1B]">{ch.title}</h3>
                  <p className="text-xs sm:text-sm text-[#4A463F] leading-relaxed">{ch.content}</p>
                </div>
              ))}
            </div>
          </div>

          {!unlocked && (
            <div className="absolute inset-x-0 bottom-0 top-16 bg-gradient-to-t from-[#E8E2D7]/90 via-[#EFECE5]/65 to-transparent flex flex-col items-center justify-center p-4 gap-2.5">
              <button
                type="button"
                onClick={() => setUnlocked(true)}
                className="w-20 h-20 rounded-full bg-[#B25749] text-[#FCFBF8] shadow-md hover:bg-[#9E493C] active:scale-95 transition-all flex flex-col items-center justify-center font-serif text-sm tracking-widest border-2 border-[#FCFBF8]/60"
              >
                <span>{t.compat.unlockBtn.slice(0, 2)}</span>
                <span>{t.compat.unlockBtn.slice(2)}</span>
              </button>
              <span className="text-xs font-medium text-[#4A463F]">{t.compat.unlockSub}</span>
            </div>
          )}

          {unlocked && (
            <div className="pt-4 mt-4 border-t border-[#EDE8DF] text-xs text-[#6B8874]">
              {t.compat.unlockedTag}
            </div>
          )}
        </article>
      </div>
    </div>
  );
}
