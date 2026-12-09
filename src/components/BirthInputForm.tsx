import React, { useMemo, useState } from 'react';
import { Keyboard, MapPin } from 'lucide-react';
import type { BirthInput } from '../lib/astroEngine';
import type { Lang, UIStrings } from '../lib/i18n';
import { REGIONS, resolveCityLocally, type CityOption } from '../lib/locations';

interface BirthFieldsProps {
  value: BirthInput;
  onChange: (next: BirthInput) => void;
  lang: Lang;
  t: UIStrings;
  heading?: string;
  idPrefix: string;
}

const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
const ZODIAC_CN = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪'];
const ZODIAC_TW = ['鼠', '牛', '虎', '兔', '龍', '蛇', '馬', '羊', '猴', '雞', '狗', '豬'];

const LUNAR_MONTHS = [
  '正月', '二月', '三月', '四月', '五月', '六月',
  '七月', '八月', '九月', '十月', '冬月', '腊月',
];
const LUNAR_MONTHS_TW = [
  '正月', '二月', '三月', '四月', '五月', '六月',
  '七月', '八月', '九月', '十月', '冬月', '臘月',
];
const LUNAR_DAYS = [
  '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
  '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
  '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十',
];

const YEARS = Array.from({ length: 2035 - 1920 + 1 }, (_, i) => 1920 + i);
const HOURS = Array.from({ length: 24 }, (_, i) => i);
const MINUTES = Array.from({ length: 60 }, (_, i) => i);

function getYearGanZhi(year: number, lang: Lang): string {
  const stem = STEMS[(year - 4) % 10 < 0 ? ((year - 4) % 10) + 10 : (year - 4) % 10];
  const branchIdx = (year - 4) % 12 < 0 ? ((year - 4) % 12) + 12 : (year - 4) % 12;
  const branch = BRANCHES[branchIdx];
  const zodiac = lang === 'zh-CN' ? ZODIAC_CN[branchIdx] : ZODIAC_TW[branchIdx];
  return `${stem}${branch}${zodiac}`;
}

function getShichenLabel(hour: number, lang: Lang): string {
  const isCN = lang === 'zh-CN';
  const isJP = lang === 'ja-JP';
  const unit = isCN ? '时' : isJP ? 'の刻' : '時';
  if (hour === 0) return isCN ? '早子时' : isJP ? '早子' : '早子時';
  if (hour === 23) return isCN ? '晚子时' : isJP ? '晩子' : '晚子時';
  const idx = Math.floor((hour + 1) / 2) % 12;
  return `${BRANCHES[idx]}${unit}`;
}

function getMaxDays(year: number, month: number, calendar: 'solar' | 'lunar'): number {
  if (calendar === 'lunar') return 30;
  return new Date(year, month, 0).getDate();
}

function parseDateParts(dateStr: string): { year: number; month: number; day: number } {
  const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(dateStr.trim());
  if (!m) return { year: 1995, month: 8, day: 16 };
  const year = Math.min(2035, Math.max(1920, Number(m[1]) || 1995));
  const month = Math.min(12, Math.max(1, Number(m[2]) || 1));
  const day = Math.min(31, Math.max(1, Number(m[3]) || 1));
  return { year, month, day };
}

function formatDateParts(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function formatLonShort(lon: number): string {
  const abs = Math.abs(lon).toFixed(1);
  return lon >= 0 ? `${abs}°E` : `${abs}°W`;
}

export function BirthInputFields({ value, onChange, lang, t, heading, idPrefix }: BirthFieldsProps) {
  const activeRegion = REGIONS.find((r) => r.id === value.regionId) || REGIONS[0];
  const { year, month, day } = parseDateParts(value.date);
  const maxDays = getMaxDays(year, month, value.calendar);
  const safeDay = Math.min(day, maxDays);

  const [showQuickInput, setShowQuickInput] = useState(false);
  const [quickText, setQuickText] = useState('');
  const [quickError, setQuickError] = useState('');

  // Group cities by province/sub-region for <optgroup>
  const groupedCities = useMemo(() => {
    const groups: { label: string; items: CityOption[] }[] = [];
    const map = new Map<string, CityOption[]>();
    for (const c of activeRegion.cities) {
      const g = c.group || activeRegion.labels[lang];
      if (!map.has(g)) {
        const arr: CityOption[] = [];
        map.set(g, arr);
        groups.push({ label: g, items: arr });
      }
      map.get(g)!.push(c);
    }
    return groups;
  }, [activeRegion, lang]);

  // Match current value.city cleanly to an option in activeRegion.cities
  const matchedCity = useMemo(() => {
    const exact = activeRegion.cities.find((c) => c.name === value.city);
    if (exact) return exact;
    const resolved = resolveCityLocally(activeRegion.id, value.city);
    return (
      activeRegion.cities.find((c) => c.name === resolved.cityLabel) ||
      activeRegion.cities[0]
    );
  }, [activeRegion, value.city]);

  const update = <K extends keyof BirthInput>(key: K, val: BirthInput[K]) => {
    onChange({ ...value, [key]: val });
  };

  const updateDatePart = (nextYear: number, nextMonth: number, nextDay: number, nextCal = value.calendar) => {
    const clampedDay = Math.min(nextDay, getMaxDays(nextYear, nextMonth, nextCal));
    onChange({
      ...value,
      calendar: nextCal,
      date: formatDateParts(nextYear, nextMonth, clampedDay),
    });
  };

  const handleQuickParse = () => {
    const raw = quickText.trim();
    if (!raw) return;

    // Support 199508161430 / 1995081614 / 19950816 or 1995-8-16 14:30 / 1995/08/16 14:30
    const compact = raw.replace(/\s+/g, '');
    let y = 0;
    let mo = 0;
    let d = 0;
    let h = value.hour;
    let mi = value.minute;

    const digitsOnly = /^\d{8,12}$/.test(compact);
    if (digitsOnly) {
      y = Number(compact.slice(0, 4));
      mo = Number(compact.slice(4, 6));
      d = Number(compact.slice(6, 8));
      if (compact.length >= 10) h = Number(compact.slice(8, 10));
      if (compact.length >= 12) mi = Number(compact.slice(10, 12));
    } else {
      const m = /^(\d{4})[-/.年](\d{1,2})[-/.月](\d{1,2})日?(?:[\sT]+(\d{1,2})(?:[:：时時](\d{1,2}))?)?/.exec(raw);
      if (m) {
        y = Number(m[1]);
        mo = Number(m[2]);
        d = Number(m[3]);
        if (m[4] !== undefined) h = Number(m[4]);
        if (m[5] !== undefined) mi = Number(m[5]);
      }
    }

    if (y < 1920 || y > 2035 || mo < 1 || mo > 12 || d < 1 || d > 31 || h < 0 || h > 23 || mi < 0 || mi > 59) {
      setQuickError(
        lang === 'ja-JP'
          ? '例：199508161430 または 1995-08-16 14:30 の形式で入力してください'
          : lang === 'zh-TW'
            ? '格式範例：199508161430 或 1995-08-16 14:30'
            : '格式示例：199508161430 或 1995-08-16 14:30'
      );
      return;
    }

    const clampedDay = Math.min(d, getMaxDays(y, mo, value.calendar));
    onChange({
      ...value,
      date: formatDateParts(y, mo, clampedDay),
      hour: h,
      minute: mi,
    });
    setQuickError('');
    setQuickText('');
    setShowQuickInput(false);
  };

  const labels =
    lang === 'ja-JP'
      ? {
          dateTimeLabel: '生年月日・出生時刻（年・月・日・時・分）',
          quickBtn: 'クイック入力',
          quickPlaceholder: '例：199508161430 または 1995-08-16 14:30',
          quickApply: '反映',
          yearUnit: '年',
          monthUnit: '月',
          dayUnit: '日',
          hourUnit: '時',
          minUnit: '分',
          solarTag: '公暦',
          lunarTag: '旧暦',
          citySelectLabel: '詳細地域・都市（選択式）',
          lonHint: '真太陽時基準経度',
        }
      : lang === 'zh-TW'
        ? {
            dateTimeLabel: '出生日期與時間（年・月・日・時・分）',
            quickBtn: '快捷輸入',
            quickPlaceholder: '輸入如 199508161430 或 1995-08-16 14:30',
            quickApply: '解析填入',
            yearUnit: '年',
            monthUnit: '月',
            dayUnit: '日',
            hourUnit: '時',
            minUnit: '分',
            solarTag: '公曆',
            lunarTag: '農曆',
            citySelectLabel: '詳細省市／縣市（下拉選擇）',
            lonHint: '真太陽時校準經度',
          }
        : {
            dateTimeLabel: '出生日期与时间（年・月・日・时・分）',
            quickBtn: '快捷输入',
            quickPlaceholder: '输入如 199508161430 或 1995-08-16 14:30',
            quickApply: '解析填入',
            yearUnit: '年',
            monthUnit: '月',
            dayUnit: '日',
            hourUnit: '时',
            minUnit: '分',
            solarTag: '公历',
            lunarTag: '农历',
            citySelectLabel: '详细省市 / 县市（下拉选择）',
            lonHint: '真太阳时校准经度',
          };

  const selectClass =
    'w-full h-11 px-2.5 rounded-lg bg-[#FCFBF8] border border-[#DFD9CE] text-sm text-[#1E1D1B] focus:outline-none focus:border-[#1E1D1B] transition-colors cursor-pointer';

  return (
    <div className="space-y-4">
      {heading && (
        <div className="text-sm font-serif font-semibold tracking-wide text-[#1E1D1B] border-b border-[#DFD9CE] pb-2">
          {heading}
        </div>
      )}

      {/* Row 1: Name + Gender + Solar/Lunar Toggle */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <label className="block space-y-1.5">
          <span className="block text-xs text-[#6A655D]">{t.form.name}</span>
          <input
            type="text"
            value={value.name}
            onChange={(e) => update('name', e.target.value)}
            placeholder={t.form.namePlaceholder}
            className="w-full h-11 px-3.5 rounded-lg bg-[#FCFBF8] border border-[#DFD9CE] text-sm text-[#1E1D1B] placeholder:text-[#9A9389] focus:outline-none focus:border-[#1E1D1B] transition-colors"
          />
        </label>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="space-y-1.5">
            <span className="block text-xs text-[#6A655D]">{t.form.gender}</span>
            <div className="grid grid-cols-2 p-1 rounded-lg bg-[#EDE8DF] h-11">
              {(['female', 'male'] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => update('gender', g)}
                  className={`rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    value.gender === g
                      ? 'bg-[#FCFBF8] text-[#1E1D1B] shadow-xs'
                      : 'text-[#6A655D] hover:text-[#1E1D1B]'
                  }`}
                >
                  {g === 'female' ? t.form.female : t.form.male}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs text-[#6A655D]">{t.form.calendar}</span>
            <div className="grid grid-cols-2 p-1 rounded-lg bg-[#EDE8DF] h-11">
              {(['solar', 'lunar'] as const).map((cal) => (
                <button
                  key={cal}
                  type="button"
                  onClick={() => updateDatePart(year, month, safeDay, cal)}
                  className={`rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    value.calendar === cal
                      ? 'bg-[#FCFBF8] text-[#1E1D1B] shadow-xs'
                      : 'text-[#6A655D] hover:text-[#1E1D1B]'
                  }`}
                >
                  {cal === 'solar' ? t.form.solar.split(' ')[0] : t.form.lunar.split(' ')[0]}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Wenzhen-Style 5-Part Direct Date & Time Selectors (年 / 月 / 日 / 时 / 分) + Instant Quick Parse */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-[#6A655D]">{labels.dateTimeLabel}</span>
          <button
            type="button"
            onClick={() => {
              setShowQuickInput((v) => !v);
              setQuickError('');
            }}
            className="inline-flex items-center gap-1 text-[11px] text-[#8C7A62] hover:text-[#B25749] transition-colors cursor-pointer"
          >
            <Keyboard className="w-3.5 h-3.5" />
            <span>{labels.quickBtn}</span>
          </button>
        </div>

        {showQuickInput && (
          <div className="rounded-xl bg-[#F6F3EC] border border-[#E2DACD] p-2.5 space-y-1.5">
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={quickText}
                onChange={(e) => {
                  setQuickText(e.target.value);
                  if (quickError) setQuickError('');
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleQuickParse();
                  }
                }}
                placeholder={labels.quickPlaceholder}
                className="flex-1 h-9 px-3 rounded-lg bg-[#FCFBF8] border border-[#DFD9CE] text-xs font-mono text-[#1E1D1B] placeholder:text-[#9A9389] focus:outline-none focus:border-[#1E1D1B]"
              />
              <button
                type="button"
                onClick={handleQuickParse}
                className="h-9 px-3.5 rounded-lg bg-[#1E1D1B] text-[#FCFBF8] text-xs font-medium hover:bg-[#33312E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {labels.quickApply}
              </button>
            </div>
            {quickError && <div className="text-[11px] text-[#B03126]">{quickError}</div>}
          </div>
        )}

        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
          {/* Year */}
          <select
            id={`${idPrefix}-year`}
            aria-label="Year"
            value={year}
            onChange={(e) => updateDatePart(Number(e.target.value), month, safeDay)}
            className={`${selectClass} font-mono tabular-nums`}
          >
            {YEARS.map((y) => (
              <option key={y} value={y}>
                {y}{labels.yearUnit} ({getYearGanZhi(y, lang)})
              </option>
            ))}
          </select>

          {/* Month */}
          <select
            id={`${idPrefix}-month`}
            aria-label="Month"
            value={month}
            onChange={(e) => updateDatePart(year, Number(e.target.value), safeDay)}
            className={`${selectClass} font-mono tabular-nums`}
          >
            {Array.from({ length: 12 }, (_, idx) => {
              const m = idx + 1;
              const label =
                value.calendar === 'lunar'
                  ? (lang === 'zh-TW' ? LUNAR_MONTHS_TW[idx] : LUNAR_MONTHS[idx])
                  : `${String(m).padStart(2, '0')}${labels.monthUnit}`;
              return (
                <option key={m} value={m}>
                  {label}
                </option>
              );
            })}
          </select>

          {/* Day */}
          <select
            id={`${idPrefix}-day`}
            aria-label="Day"
            value={safeDay}
            onChange={(e) => updateDatePart(year, month, Number(e.target.value))}
            className={`${selectClass} font-mono tabular-nums`}
          >
            {Array.from({ length: maxDays }, (_, idx) => {
              const d = idx + 1;
              const label =
                value.calendar === 'lunar'
                  ? LUNAR_DAYS[idx] || `${d}${labels.dayUnit}`
                  : `${String(d).padStart(2, '0')}${labels.dayUnit}`;
              return (
                <option key={d} value={d}>
                  {label}
                </option>
              );
            })}
          </select>

          {/* Hour + Traditional 12 Shichen */}
          <select
            id={`${idPrefix}-hour`}
            aria-label="Hour"
            value={value.hour}
            onChange={(e) => update('hour', Number(e.target.value))}
            className={`${selectClass} font-mono tabular-nums col-span-2 sm:col-span-1`}
          >
            {HOURS.map((h) => (
              <option key={h} value={h}>
                {String(h).padStart(2, '0')}{labels.hourUnit} · {getShichenLabel(h, lang)}
              </option>
            ))}
          </select>

          {/* Exact Minute (00-59) */}
          <select
            id={`${idPrefix}-minute`}
            aria-label="Minute"
            value={value.minute}
            onChange={(e) => update('minute', Number(e.target.value))}
            className={`${selectClass} font-mono tabular-nums`}
          >
            {MINUTES.map((m) => (
              <option key={m} value={m}>
                {String(m).padStart(2, '0')}{labels.minUnit}
              </option>
            ))}
          </select>
        </div>

        {/* Quiet live confirmation line */}
        <div className="text-[11px] text-[#7C756A] font-mono tabular-nums flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <span className="font-sans text-[#B25749] font-medium">
            {value.calendar === 'lunar' ? labels.lunarTag : labels.solarTag}
          </span>
          <span>
            {year}年
            {value.calendar === 'lunar'
              ? (lang === 'zh-TW' ? LUNAR_MONTHS_TW[month - 1] : LUNAR_MONTHS[month - 1])
              : `${String(month).padStart(2, '0')}月`}
            {value.calendar === 'lunar'
              ? (LUNAR_DAYS[safeDay - 1] || `${safeDay}日`)
              : `${String(safeDay).padStart(2, '0')}日`}
          </span>
          <span aria-hidden="true" className="text-[#CFC7BA]">·</span>
          <span>
            {String(value.hour).padStart(2, '0')}:{String(value.minute).padStart(2, '0')}（{getShichenLabel(value.hour, lang)}）
          </span>
          <span aria-hidden="true" className="text-[#CFC7BA]">·</span>
          <span className="font-sans">{getYearGanZhi(year, lang)}</span>
        </div>
      </div>

      {/* Row 3: Structured Region Dropdown + Grouped Province/City Select Dropdown (Zero Typos) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <label className="block space-y-1.5">
          <span className="block text-xs text-[#6A655D]">{t.form.region}</span>
          <select
            id={`${idPrefix}-region`}
            value={activeRegion.id}
            onChange={(e) => {
              const nextReg = REGIONS.find((r) => r.id === e.target.value) || REGIONS[0];
              onChange({ ...value, regionId: nextReg.id, city: nextReg.cities[0]?.name || '' });
            }}
            className={`${selectClass} px-3.5`}
          >
            {REGIONS.map((r) => (
              <option key={r.id} value={r.id}>
                {r.labels[lang]}
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-1.5">
          <span className="flex items-center justify-between text-xs text-[#6A655D]">
            <span>{labels.citySelectLabel}</span>
            <span className="inline-flex items-center gap-1 text-[10px] font-mono tabular-nums text-[#8C847A]">
              <MapPin className="w-3 h-3 text-[#B25749]" />
              {formatLonShort(matchedCity.lon)}
            </span>
          </span>
          <select
            id={`${idPrefix}-city`}
            value={matchedCity.name}
            onChange={(e) => update('city', e.target.value)}
            className={`${selectClass} px-3.5`}
          >
            {groupedCities.map((grp) => (
              <optgroup key={grp.label} label={grp.label}>
                {grp.items.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}（{formatLonShort(c.lon)}）
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
      </div>
    </div>
  );
}
