import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Clock, Keyboard, MapPin, SlidersHorizontal } from 'lucide-react';
import { birthSolarTime, FIRST_YEAR, LAST_YEAR, getMaxDays, leapMonthOf, parseQuickBirth } from '../lib/birthDate';
import type { BirthInput, LateZiRule, LeapMonthRule, ZiweiSchool } from '../lib/astroEngine';
import type { Lang, UIStrings } from '../lib/i18n';
import { formatUtcOffset } from '../lib/civilTime';
import { REGIONS, placeLabel, resolveCityLocally, type CityOption } from '../lib/locations';

interface BirthFieldsProps {
  value: BirthInput;
  onChange: (next: BirthInput) => void;
  lang: Lang;
  t: UIStrings;
  heading?: string;
  idPrefix: string;
}

const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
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

const YEARS = Array.from({ length: LAST_YEAR - FIRST_YEAR + 1 }, (_, i) => FIRST_YEAR + i);
const HOURS = Array.from({ length: 24 }, (_, i) => i);
const MINUTES = Array.from({ length: 60 }, (_, i) => i);

function getShichenLabel(hour: number, lang: Lang): string {
  const isCN = lang === 'zh-CN';
  const isJP = lang === 'ja-JP';
  const unit = isCN ? '时' : isJP ? 'の刻' : '時';
  if (hour === 0) return isCN ? '早子时' : isJP ? '早子' : '早子時';
  if (hour === 23) return isCN ? '晚子时' : isJP ? '晩子' : '晚子時';
  const idx = Math.floor((hour + 1) / 2) % 12;
  return `${BRANCHES[idx]}${unit}`;
}

function parseDateParts(dateStr: string): { year: number; month: number; day: number } {
  // Empty pieces are intentional while the user selects fields in any order.
  const [year = 0, month = 0, day = 0] = dateStr.split('-').map(Number);
  return { year, month, day };
}

function formatDateParts(year: number, month: number, day: number): string {
  return [year, month, day].map(n => n ? String(n).padStart(2, '0') : '').join('-');
}

function formatLonShort(lon: number): string {
  const abs = Math.abs(lon).toFixed(1);
  return lon >= 0 ? `${abs}°E` : `${abs}°W`;
}

type SelectFieldProps = React.ComponentPropsWithoutRef<'select'> & { wrapperClass?: string };

const SelectField = React.forwardRef<HTMLSelectElement, SelectFieldProps>(function SelectField(
  { wrapperClass = '', children, ...props }, ref,
) {
  // Use the option content directly so localized dates and restored cities stay in sync.
  let selectedLabel: React.ReactNode;
  React.Children.forEach(children, (child) => {
    if (React.isValidElement<React.ComponentProps<'option'>>(child) &&
        String(child.props.value) === String(props.value)) {
      selectedLabel = child.props.children;
    }
  });

  return (
    <div className={`relative min-w-0 ${wrapperClass}`}>
      <select
        {...props}
        ref={ref}
        className="peer absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed [color-scheme:light]"
      >
        {children}
      </select>
      <div
        aria-hidden="true"
        className={`birth-select-display pointer-events-none flex h-11 w-full items-center justify-between gap-1.5 rounded-lg border border-[#DFD4BE] px-3 text-sm font-sans tabular-nums transition-colors peer-focus-visible:border-[#3B1973] peer-focus-visible:ring-2 peer-focus-visible:ring-[#3B1973]/15 ${
          props.disabled ? 'bg-[#F1ECE1] opacity-50' : 'bg-white'
        } ${props.value === '' ? 'text-[#635682]' : 'text-[#1A0F33]'}`}
      >
        <span className="min-w-0 truncate">{selectedLabel}</span>
        <ChevronDown className="h-4 w-4 shrink-0 text-[#635682]" />
      </div>
    </div>
  );
});

export function BirthInputFields({ value, onChange, lang, t, heading, idPrefix }: BirthFieldsProps) {
  const activeRegion = REGIONS.find((r) => r.id === value.regionId) || REGIONS[0];
  const { year, month, day } = parseDateParts(value.date);
  const leapMonth = useMemo(() => year && value.calendar === 'lunar' ? leapMonthOf(year) : 0, [year, value.calendar]);
  const isLeap = Boolean(value.isLeapMonth && month === leapMonth);
  const maxDays = useMemo(() => year && month ? getMaxDays(year, month, value.calendar, isLeap) : 31, [year, month, value.calendar, isLeap]);
  const leapLabel = lang === 'zh-CN' ? '闰' : '閏';
  const monthOptions = Array.from({ length: 12 }, (_, idx) => idx + 1);
  if (leapMonth) monthOptions.splice(leapMonth, 0, -leapMonth);
  const safeDay = Math.min(day, maxDays);

  const [showQuickInput, setShowQuickInput] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [quickText, setQuickText] = useState('');
  const [adjustedDate, setAdjustedDate] = useState('');
  const [quickError, setQuickError] = useState('');

  const unknownTime = Boolean(value.unknownTime);
  const applyChinaDst = value.applyChinaDst !== false;
  const lateZiRule: LateZiRule = value.lateZiRule === 'forward' ? 'forward' : 'current';
  const ziweiSchool: ZiweiSchool = value.ziweiSchool === 'zhongzhou' ? 'zhongzhou' : 'default';
  const leapMonthRule: LeapMonthRule = value.leapMonthRule === 'prev' ? 'prev' : 'split15';

  const tr = (tw: string, cn: string, ja: string) => lang === 'zh-TW' ? tw : lang === 'ja-JP' ? ja : cn;
  const clock = useMemo(() => year && month && safeDay && (unknownTime || (value.hour >= 0 && value.minute >= 0)) ? birthSolarTime({
    ...value, date: formatDateParts(year, month, safeDay), isLeapMonth: isLeap,
  }) : null, [value, year, month, safeDay, isLeap, unknownTime]);
  const isInChinaDst = !unknownTime && clock?.inChinaDst;
  const clockError = clock?.status === 'gap'
    ? tr('當地當天調快時鐘，沒有這個時間。請核對原始時間。', '当地当天调快时钟，没有这个时间。请核对原始时间。', '時計が進むため、この時刻は存在しません。出生記録をご確認ください。')
    : clock?.status === 'unavailable'
      ? tr('無法讀取時區資料，請更新瀏覽器。', '无法读取时区资料，请更新浏览器。', 'タイムゾーン情報を読み取れません。ブラウザを更新してください。')
      : '';
  const locationNotice = clock && clock.locationMatch !== 'city'
    ? tr('舊資料未能區分城市，請重新選擇出生城市。', '旧资料未能区分城市，请重新选择出生城市。', '以前の記録から都市を特定できません。出生都市を選び直してください。')
    : '';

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

  const activeGroup = useMemo(() =>
    groupedCities.find((g) => g.items.some((c) => c.name === matchedCity.name)) || groupedCities[0],
    [groupedCities, matchedCity],
  );
  const hasGroups = groupedCities.length > 1;
  const subregionLabel = new Map([
    ['cn', tr('省份／直轄市', '省份 / 直辖市', '省・直轄市')],
    ['tw', tr('區域', '区域', 'エリア')],
    ['hkmo', tr('地區', '地区', '地域')],
    ['jp', '地方'],
  ]).get(activeRegion.id) ?? tr('分區／國家', '分区 / 国家', '地域・国');

  const update = <K extends keyof BirthInput>(key: K, val: BirthInput[K]) => {
    const reset = ['hour', 'minute', 'city', 'applyChinaDst', 'unknownTime'].includes(key);
    onChange({ ...value, occurrence: reset ? undefined : value.occurrence, [key]: val });
  };

  const updateDatePart = (nextYear: number, nextMonth: number, nextDay: number, nextCal = value.calendar, leap = isLeap) => {
    const isLeapMonth = leap && nextYear > 0 && nextMonth > 0 && nextCal === 'lunar' && leapMonthOf(nextYear) === nextMonth;
    const clampedDay = nextYear && nextMonth ? Math.min(nextDay, getMaxDays(nextYear, nextMonth, nextCal, isLeapMonth)) : nextDay;
    const date = formatDateParts(nextYear, nextMonth, clampedDay);
    setAdjustedDate(clampedDay !== nextDay ? date : '');
    onChange({
      ...value,
      occurrence: undefined,
      calendar: nextCal,
      isLeapMonth,
      date,
    });
  };

  const handleQuickParse = () => {
    const raw = quickText.trim();
    if (!raw) return;

    const parsed = parseQuickBirth(raw, value.calendar);
    if (!parsed) {
      setQuickError(
        lang === 'ja-JP'
          ? '日付または時刻が無効です。例：199508161430 または 1995-08-16 14:30 の形式で入力してください'
          : lang === 'zh-TW'
            ? '日期或時間無效，範例：199508161430 或 1995-08-16 14:30'
            : '日期或时间无效，示例：199508161430 或 1995-08-16 14:30'
      );
      return;
    }

    setAdjustedDate('');
    onChange({ ...value, ...parsed, occurrence: undefined });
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
          solarTag: '西暦',
          lunarTag: '旧暦',
          citySelectLabel: '出生都市',
          lonHint: '真太陽時基準経度',
          unknownTimeLabel: '出生時刻が不明（三柱で簡易排盤）',
          unknownTimeHint: '年・月・日の三柱で五行と気質の土台を算出します。紫微十二宮は時刻により変動するため、精密鑑定は時刻確認後の反推定盤がおすすめです。',
          dstDetected: '1986–1991年中国の夏時間期間です',
          advToggle: '詳細排盤ルール（晩子時・紫微流派・閏月）',
          lateZiTitle: '晩子時（23:00–00:00）の日柱切替',
          lateZiCurrent: '当日扱い（主流・不換日柱）',
          lateZiForward: '翌日扱い（23時で日柱切替）',
          ziweiSchoolTitle: '紫微斗数・四化流派',
          ziweiDefault: '通行全書（三合標準四化）',
          ziweiZhongzhou: '中州派（中州安星・四化）',
          leapRuleTitle: '旧暦閏月の扱い（紫微）',
          leapSplit: '15日境界（前半前月／後半翌月）',
          leapPrev: '一律前月扱い',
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
            solarTag: '國曆',
            lunarTag: '農曆',
            citySelectLabel: '出生城市',
            lonHint: '真太陽時校準經度',
            unknownTimeLabel: '不確定出生時辰（三柱排盤）',
            unknownTimeHint: '已切換為八字「年、月、日」三柱模式，時柱留白不參與五行權重；紫微十二宮高度依賴準確時辰，排盤後可預約時辰反推定盤。',
            dstDetected: '偵測到中國大陸 1986–1991 歷史夏令時區間',
            advToggle: '進階排盤設定（晚子時／紫微四化流派／閏月）',
            lateZiTitle: '晚子時（23:00–00:00）日柱規則',
            lateZiCurrent: '當日日柱（主流不換日）',
            lateZiForward: '次日日柱（23:00 換日）',
            ziweiSchoolTitle: '紫微斗數流派與四化版本',
            ziweiDefault: '通行全書（三合標準四化）',
            ziweiZhongzhou: '中州派（中州安星與四化）',
            leapRuleTitle: '農曆閏月處理（紫微）',
            leapSplit: '十五日為界（前算上月、後算下月）',
            leapPrev: '一律算上月',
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
            citySelectLabel: '出生城市',
            lonHint: '真太阳时校准经度',
            unknownTimeLabel: '不确定出生时辰（三柱排盘）',
            unknownTimeHint: '已切换为八字「年、月、日」三柱模式，时柱留白不计入五行权重；紫微十二宫高度依赖准确时辰，排盘后可预约时辰反推定盘。',
            dstDetected: '检测到中国大陆 1986–1991 历史夏令时区间',
            advToggle: '进阶排盘设置（晚子时 / 紫微四化流派 / 闰月）',
            lateZiTitle: '晚子时（23:00–00:00）日柱规则',
            lateZiCurrent: '当日日柱（主流不换日）',
            lateZiForward: '次日日柱（23:00 换日）',
            ziweiSchoolTitle: '紫微斗数流派与四化版本',
            ziweiDefault: '通行全书（三合标准四化）',
            ziweiZhongzhou: '中州派（中州安星与四化）',
            leapRuleTitle: '农历闰月处理（紫微）',
            leapSplit: '十五日为界（前算上月、后算下月）',
            leapPrev: '一律算上月',
          };


  return (
    <div className="birth-fields min-w-0 space-y-3 sm:space-y-4">
      {heading && (
        <div className="text-sm font-serif font-semibold tracking-wide text-[#3B1973] border-b border-[#DFD4BE] pb-2">
          {heading}
        </div>
      )}

      {/* Row 1: Name + Gender + Solar/Lunar Toggle */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <label className="block space-y-1.5">
          <span className="block text-xs font-medium text-[#4A3E66]">{t.form.name}</span>
          <input
            type="text"
            value={value.name}
            onChange={(e) => update('name', e.target.value)}
            placeholder={t.form.namePlaceholder}
            className="w-full h-11 px-3.5 rounded-lg bg-white border border-[#DFD4BE] text-sm text-[#1A0F33] placeholder:text-[#635682] focus:outline-none focus:border-[#3B1973] focus:ring-2 focus:ring-[#3B1973]/15 transition-colors"
          />
        </label>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-[#4A3E66]">{t.form.gender}</span>
            <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#F1ECE1] border border-[#DFD4BE] h-11">
              {(['female', 'male'] as const).map((g) => (
                <button
                  key={g}
                  aria-pressed={value.gender === g}
                  type="button"
                  onClick={() => update('gender', g)}
                  className={`rounded-md text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                    value.gender === g
                      ? 'bg-[#3B1973] text-[#FAF7F2] shadow-xs'
                      : 'text-[#4A3E66] hover:text-[#1A0F33] hover:bg-white/75'
                  }`}
                >
                  {g === 'female' ? t.form.female : t.form.male}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-[#4A3E66]">{t.form.calendar}</span>
            <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#F1ECE1] border border-[#DFD4BE] h-11">
              {(['solar', 'lunar'] as const).map((cal) => (
                <button
                  key={cal}
                  aria-pressed={value.calendar === cal}
                  type="button"
                  onClick={() => updateDatePart(year, month, safeDay, cal)}
                  className={`rounded-md text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                    value.calendar === cal
                      ? 'bg-[#3B1973] text-[#FAF7F2] shadow-xs'
                      : 'text-[#4A3E66] hover:text-[#1A0F33] hover:bg-white/75'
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
          <span className="text-xs font-medium text-[#4A3E66]">{labels.dateTimeLabel}</span>
          <button
            type="button"
            onClick={() => {
              setShowQuickInput((v) => !v);
              setQuickError('');
            }}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-[#3B1973] hover:text-[#D9483B] transition-colors cursor-pointer"
          >
            <Keyboard className="w-3.5 h-3.5 text-[#D9483B]" />
            <span>{labels.quickBtn}</span>
          </button>
        </div>

        {showQuickInput && value.calendar === 'lunar' && (
          <p className="text-xs text-[#635682]">
            {lang === 'ja-JP' ? '閏月の入力例　2025年閏6月1日 14:30'
              : lang === 'zh-TW' ? '閏月範例　2025年閏6月1日 14:30'
              : '闰月示例　2025年闰6月1日 14:30'}
          </p>
        )}
        {showQuickInput && (
          <div className="rounded-xl bg-[#F1ECE1] border border-[#DFD4BE] p-2.5 space-y-1.5">
            <div className="flex items-center gap-2">
              <input
                type="text"
                id={`${idPrefix}-quick`}
                ref={(input) => {
                  input?.setCustomValidity(quickText.trim()
                    ? quickError || tr('請先解析填入或清空快捷輸入。', '请先解析填入或清空快捷输入。', '入力内容を反映するか、空欄にしてください。')
                    : '');
                }}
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
                aria-label={labels.quickBtn}
                aria-invalid={Boolean(quickError)}
                className="min-w-0 flex-1 h-9 px-3 rounded-lg bg-white border border-[#DFD4BE] text-xs font-mono text-[#1A0F33] placeholder:text-[#635682] focus:outline-none focus:border-[#3B1973]"
              />
              <button
                type="button"
                onClick={handleQuickParse}
                className="h-11 sm:h-9 px-3.5 rounded-lg bg-[#3B1973] text-[#FAF7F2] text-xs font-semibold hover:bg-[#4B238E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {labels.quickApply}
              </button>
            </div>
            {quickError && <div role="alert" className="text-[11px] text-[#D9483B] font-medium">{quickError}</div>}
          </div>
        )}

        <div className="birth-clock grid grid-cols-3 sm:grid-cols-5 gap-2">
          {/* Year */}
          <SelectField
            id={`${idPrefix}-year`}
            aria-label={tr('出生年份', '出生年份', '生年')}
            required
            value={(year) || ''}
            onChange={(e) => updateDatePart(Number(e.target.value), month, safeDay)}
          >
            <option disabled value="">{labels.yearUnit}</option>
            {YEARS.map((y) => (
              <option key={y} value={y}>
                {y}{labels.yearUnit}
              </option>
            ))}
          </SelectField>

          {/* Month */}
          <SelectField
            id={`${idPrefix}-month`}
            aria-label={tr('出生月份', '出生月份', '出生月')}
            required
            value={(isLeap ? -month : month) || ''}
            onChange={(e) => {
              const selected = Number(e.target.value);
              updateDatePart(year, Math.abs(selected), safeDay, value.calendar, selected < 0);
            }}
          >
            <option disabled value="">{labels.monthUnit}</option>
            {monthOptions.map((m) => {
              const idx = Math.abs(m) - 1;
              const label =
                value.calendar === 'lunar'
                  ? (m < 0 ? leapLabel : '') + (lang === 'zh-TW' ? LUNAR_MONTHS_TW[idx] : LUNAR_MONTHS[idx])
                  : `${String(m).padStart(2, '0')}${labels.monthUnit}`;
              return (
                <option key={m} value={m}>
                  {label}
                </option>
              );
            })}
          </SelectField>

          {/* Day */}
          <SelectField
            id={`${idPrefix}-day`}
            aria-label={tr('出生日', '出生日', '出生日')}
            required
            value={(safeDay) || ''}
            onChange={(e) => updateDatePart(year, month, Number(e.target.value))}
          >
            <option disabled value="">{labels.dayUnit}</option>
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
          </SelectField>

          {/* Hour + Traditional 12 Shichen */}
          <SelectField
            id={`${idPrefix}-hour`}
            aria-label={tr('出生小時', '出生小时', '出生時')}
            ref={(select) => { select?.setCustomValidity(clockError); }}
            required={!unknownTime}
            value={unknownTime || value.hour < 0 ? '' : value.hour}
            disabled={unknownTime}
            onChange={(e) => update('hour', Number(e.target.value))}
            wrapperClass="col-span-2 sm:col-span-1"
          >
            <option disabled value="">{labels.hourUnit}</option>
            {HOURS.map((h) => (
              <option key={h} value={h}>
                {String(h).padStart(2, '0')}{labels.hourUnit}
              </option>
            ))}
          </SelectField>

          {/* Exact Minute (00-59) */}
          <SelectField
            id={`${idPrefix}-minute`}
            aria-label={tr('出生分鐘', '出生分钟', '出生分')}
            required={!unknownTime}
            value={unknownTime || value.minute < 0 ? '' : value.minute}
            disabled={unknownTime}
            onChange={(e) => update('minute', Number(e.target.value))}
          >
            <option disabled value="">{labels.minUnit}</option>
            {MINUTES.map((m) => (
              <option key={m} value={m}>
                {String(m).padStart(2, '0')}{labels.minUnit}
              </option>
            ))}
          </SelectField>
        </div>

        {adjustedDate === value.date && adjustedDate && (
          <p role="status" className="text-xs text-[#934023]">{tr(
            `該月只有 ${safeDay} 天，日期已調整為 ${adjustedDate}，請核對。`,
            `该月只有 ${safeDay} 天，日期已调整为 ${adjustedDate}，请核对。`,
            `この月は${safeDay}日までです。${adjustedDate} に変更した日付をご確認ください。`
          )}</p>
        )}

        {/* Unknown Birth Time Toggle + Quiet live confirmation line */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          {clock && <div className="text-[11px] text-[#4A3E66] font-mono tabular-nums flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="font-sans text-[#D9483B] font-semibold">
              {value.calendar === 'lunar' ? labels.lunarTag : labels.solarTag}
            </span>
            <span>
              {year}年
              {value.calendar === 'lunar'
                ? (isLeap ? leapLabel : '') + (lang === 'zh-TW' ? LUNAR_MONTHS_TW[month - 1] : LUNAR_MONTHS[month - 1])
                : `${String(month).padStart(2, '0')}月`}
              {value.calendar === 'lunar'
                ? (LUNAR_DAYS[safeDay - 1] || `${safeDay}日`)
                : `${String(safeDay).padStart(2, '0')}日`}
            </span>
            <span aria-hidden="true" className="text-[#D9B468]">·</span>
            <span>
              {unknownTime
                ? (lang === 'ja-JP' ? '時刻未定（三柱）' : lang === 'zh-TW' ? '時辰未知（三柱）' : '时辰未知（三柱）')
                : `${String(value.hour).padStart(2, '0')}:${String(value.minute).padStart(2, '0')}`}
            </span>
          </div>}

          <label className="inline-flex min-h-11 sm:min-h-0 items-center gap-2 text-sm text-[#4A3E66] hover:text-[#1A0F33] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={unknownTime}
              onChange={(e) => onChange({
                ...value, unknownTime: e.target.checked, occurrence: undefined,
                hour: e.target.checked ? 12 : -1, minute: e.target.checked ? 0 : -1,
              })}
              className="size-4 shrink-0 accent-[#3B1973] rounded cursor-pointer"
            />
            <Clock className="w-3.5 h-3.5 text-[#D9483B]" />
            <span>{labels.unknownTimeLabel}</span>
          </label>
        </div>

        {!unknownTime ? (
          <p className="text-[11px] text-[#635682] leading-relaxed">
            {lang === 'ja-JP'
              ? 'おおよその時刻しか分からない場合は「時刻不明（三柱）」を選択できます。出生時刻により時柱と紫微命宮は変わります。'
              : lang === 'zh-CN'
                ? '若只知道大概时间，可先勾选「时辰未知」查看年、月、日三柱。出生时间不同，时柱和紫微命宫可能改变。'
                : '若只知道大概時間，可先勾選「時辰未知」查看年、月、日三柱。出生時間不同，時柱和紫微命宮可能改變。'}
          </p>
        ) : (
          <div className="rounded-xl bg-[#F1ECE1] border border-[#DFD4BE] px-3.5 py-2 text-[11px] text-[#3B1973] leading-relaxed">
            {labels.unknownTimeHint}
          </div>
        )}

        {isInChinaDst && (
          <div className="rounded-xl bg-[#FBF0EC] border border-[#E7B8B0] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#9E2B20]">
            <span>{labels.dstDetected}</span>
            <label className="inline-flex items-center gap-1.5 font-medium cursor-pointer select-none shrink-0">
              <input
                type="checkbox"
                checked={applyChinaDst}
                onChange={(e) => update('applyChinaDst', e.target.checked)}
                className="w-3.5 h-3.5 accent-[#D9483B] cursor-pointer"
              />
              <span>{lang === 'ja-JP' ? '夏時間補正' : lang === 'zh-TW' ? '套用夏令時間' : '应用夏令时'}</span>
            </label>
          </div>
        )}
      </div>

      {/* Birth location */}
      <div className={`grid grid-cols-1 min-[375px]:grid-cols-2 gap-2.5 sm:gap-3 ${hasGroups ? 'sm:grid-cols-3' : ''}`}>
        <label className={`block min-w-0 space-y-1.5 ${hasGroups ? 'min-[375px]:col-span-2 sm:col-span-1' : ''}`}>
          <span className="block text-xs font-medium text-[#4A3E66]">{t.form.region}</span>
          <SelectField
            id={`${idPrefix}-region`}
            value={activeRegion.id}
            onChange={(e) => {
              const nextReg = REGIONS.find((r) => r.id === e.target.value) || REGIONS[0];
              onChange({ ...value, occurrence: undefined, regionId: nextReg.id, city: nextReg.cities[0]?.name || '' });
            }}
          >
            {REGIONS.map((r) => (
              <option key={r.id} value={r.id}>
                {placeLabel(r.labels[lang], lang)}
              </option>
            ))}
          </SelectField>
        </label>

        {hasGroups && (
          <label className="block min-w-0 space-y-1.5">
            <span className="block text-xs font-medium text-[#4A3E66]">{subregionLabel}</span>
            <SelectField
              id={`${idPrefix}-subregion`}
              value={activeGroup.label}
              onChange={(e) => {
                const nextGroup = groupedCities.find((g) => g.label === e.target.value);
                if (nextGroup) update('city', nextGroup.items[0].name);
              }}
            >
              {groupedCities.map(({ label }) => (
                <option key={label} value={label}>{placeLabel(label, lang)}</option>
              ))}
            </SelectField>
          </label>
        )}

        <label className="block min-w-0 space-y-1.5">
          <span className="flex flex-wrap items-center justify-between text-xs font-medium text-[#4A3E66]">
            <span>{labels.citySelectLabel}</span>
            <span className="inline-flex items-center gap-1 text-[10px] font-mono tabular-nums text-[#D9483B] font-semibold">
              <MapPin className="w-3 h-3 text-[#D9483B]" />
              {locationNotice ? '—' : formatLonShort(matchedCity.lon)}
            </span>
          </span>
          <SelectField
            id={`${idPrefix}-city`}
            required
            value={locationNotice ? '' : matchedCity.name}
            onChange={(e) => update('city', e.target.value)}
          >
            {locationNotice && <option value="" disabled>{value.city || '—'}</option>}
            {activeGroup.items.map((c) => (
              <option key={c.name} value={c.name}>
                {placeLabel(c.name, lang)}（{formatLonShort(c.lon)}）
              </option>
            ))}
          </SelectField>
        </label>
        <div aria-live="polite" className="col-span-full rounded-xl border border-[#DFD4BE] bg-[#F8F5ED] px-3.5 py-3 text-xs text-[#49385F] space-y-2">
          {locationNotice && <p className="text-[#9E2B20]">{locationNotice}</p>}
          {clockError && <p role="alert" className="text-[#9E2B20]">{clockError}</p>}
          {clock && clock.offsets.length > 1 && (
            <label className="block space-y-1">
              <span>{tr('當天時鐘撥慢，這個時間出現兩次。', '当天时钟拨慢，这个时间出现两次。', '時計が戻るため、この時刻は2回あります。')}</span>
              <SelectField
                id={`${idPrefix}-occurrence`} required
                value={value.occurrence ?? ''}
                onChange={(e) => update('occurrence', e.target.value as BirthInput['occurrence'])}
              >
                <option value="" disabled>{tr('請選擇出生時段', '请选择出生时段', '出生時刻を選択')}</option>
                <option value="earlier">{tr('第一次（撥慢前）', '第一次（拨慢前）', '1回目（変更前）')} · {formatUtcOffset(clock.offsets[0])}</option>
                <option value="later">{tr('第二次（撥慢後）', '第二次（拨慢后）', '2回目（変更後）')} · {formatUtcOffset(clock.offsets[1])}</option>
              </SelectField>
            </label>
          )}
          {clock?.status === 'valid' && !locationNotice && !unknownTime && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <span>{tr('出生地當地時間', '出生地当地时间', '出生地の現地時刻')} · {formatUtcOffset(clock.utcOffsetMinutes)}</span>
                <span className="tabular-nums">{clock.offsetMinutes > 0 ? '+' : ''}{clock.offsetMinutes} {tr('分鐘', '分钟', '分')}</span>
              </div>
              <p className="font-semibold leading-relaxed text-[#3B1973]" data-solar-preview>
                {t.form.trueSolarLabel} {clock.formatted} · {getShichenLabel(clock.hour, lang)}
              </p>
              {(clock.hour !== value.hour && getShichenLabel(clock.hour, lang) !== getShichenLabel(value.hour, lang)) &&
                <p className="text-[#934023]">{tr('校正後已跨時辰，將按上方真太陽時排盤。', '校正后已跨时辰，将按上方真太阳时排盘。', '補正で時辰が変わります。上記の真太陽時で計算します。')}</p>}
            </>
          )}
          <p className="leading-relaxed text-[#635682]">{tr(
            '請填出生地鐘錶時間，系統按城市中心經度與當日時間規則換算。鄰近時辰交界時，實際出生地點可能影響結果。',
            '请填出生地钟表时间，系统按城市中心经度与当日时间规则换算。接近时辰交界时，实际出生地点可能影响结果。',
            '出生地の時計の時刻を入力してください。市中心部の経度と当日の時差で補正します。時辰の境界付近では出生地点によって結果が変わる場合があります。'
          )}</p>
        </div>
      </div>

      {/* Collapsible Advanced Astrology Rules (Late-Zi, Ziwei School/Sihua, Leap Month) */}
      <div className="pt-1">
        <button
          type="button"
          onClick={() => setShowAdvanced((v) => !v)}
          className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#4A3E66] hover:text-[#3B1973] transition-colors cursor-pointer"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-[#3B1973]" />
          <span>{labels.advToggle}</span>
          {showAdvanced ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>

        {showAdvanced && (
          <div className="mt-2.5 rounded-xl bg-[#F1ECE1] border border-[#DFD4BE] p-3.5 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <label className="space-y-1">
              <span className="block text-[11px] font-medium text-[#4A3E66]">{labels.lateZiTitle}</span>
              <SelectField
                value={lateZiRule}
                onChange={(e) => update('lateZiRule', e.target.value as LateZiRule)}
              >
                <option value="current">{labels.lateZiCurrent}</option>
                <option value="forward">{labels.lateZiForward}</option>
              </SelectField>
            </label>

            <label className="space-y-1">
              <span className="block text-[11px] font-medium text-[#4A3E66]">{labels.ziweiSchoolTitle}</span>
              <SelectField
                value={ziweiSchool}
                onChange={(e) => update('ziweiSchool', e.target.value as ZiweiSchool)}
              >
                <option value="default">{labels.ziweiDefault}</option>
                <option value="zhongzhou">{labels.ziweiZhongzhou}</option>
              </SelectField>
            </label>

            <label className="space-y-1">
              <span className="block text-[11px] font-medium text-[#4A3E66]">{labels.leapRuleTitle}</span>
              <SelectField
                value={leapMonthRule}
                onChange={(e) => update('leapMonthRule', e.target.value as LeapMonthRule)}
              >
                <option value="split15">{labels.leapSplit}</option>
                <option value="prev">{labels.leapPrev}</option>
              </SelectField>
            </label>
          </div>
        )}
      </div>
    </div>
  );
}

export function RememberBirth({ lang }: { lang: Lang }) {
  return (
    <label className="flex items-center gap-2 text-xs text-[#4A3E66] pr-8 sm:pr-32 lg:pr-0 cursor-pointer">
      <input className="h-4 w-4 shrink-0" type="checkbox" name="rememberBirth" />
      {lang === 'ja-JP' ? '命盤の復元と毎日の運勢のために今回の入力をこの端末に保存する（共用端末ではオフ）'
        : lang === 'zh-TW' ? '在此裝置記住本次資料，可在本機還原最近一次命盤並查看每日運勢（共用裝置請勿勾選）'
        : '在此设备记住本次资料，可在本机恢复最近一次命盘并查看每日运势（共用设备请勿勾选）'}
    </label>
  );
}

export function UnknownTimeNote({ lang }: { lang: Lang }) {
  return (
    <p role="note" className="rounded-lg bg-[#FFF5D6] px-4 py-3 text-sm text-[#664612]">
      {lang === 'ja-JP' ? '出生時刻が不明な方は年・月・日の三柱のみ表示します。日付の境界付近では日柱が変わることがあります。紫微斗数と相性スコアは時刻を確認してからご利用ください。'
        : lang === 'zh-TW' ? '時辰未知時，先按出生日期查看年、月、日三柱。接近換日或節氣交界，結果可能不同。補齊時辰後再看紫微命盤與合盤分數。'
        : '时辰未知时，先按出生日期查看年、月、日三柱。接近换日或节气交界，结果可能不同。补齐时辰后再看紫微命盘与合盘分数。'}
    </p>
  );
}

export function BirthReviewNote({ lang }: { lang: Lang }) {
  return (
    <p role="alert" className="rounded-lg bg-[#FFF5D6] px-4 py-3 text-sm text-[#664612]">
      {lang === 'ja-JP' ? '保存された出生地または現地時刻を特定できません。出生情報を確認し、再計算してください。'
        : lang === 'zh-TW' ? '舊紀錄的出生地或當地時間不明確，請核對後重新排盤。'
        : '旧记录的出生地或当地时间不明确，请核对后重新排盘。'}
    </p>
  );
}
