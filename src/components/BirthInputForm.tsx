import React from 'react';
import type { BirthInput } from '../lib/astroEngine';
import type { Lang, UIStrings } from '../lib/i18n';
import { REGIONS } from '../lib/locations';

interface BirthFieldsProps {
  value: BirthInput;
  onChange: (next: BirthInput) => void;
  lang: Lang;
  t: UIStrings;
  heading?: string;
  idPrefix: string;
}

export function BirthInputFields({ value, onChange, lang, t, heading, idPrefix }: BirthFieldsProps) {
  const activeRegion = REGIONS.find((r) => r.id === value.regionId) || REGIONS[0];

  const update = <K extends keyof BirthInput>(key: K, val: BirthInput[K]) => {
    onChange({ ...value, [key]: val });
  };

  return (
    <div className="space-y-4">
      {heading && (
        <div className="text-sm font-serif font-semibold tracking-wide text-[#1E1D1B] border-b border-[#DFD9CE] pb-2">
          {heading}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {/* Name */}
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

        {/* Gender + Calendar inline segmented controls */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="space-y-1.5">
            <span className="block text-xs text-[#6A655D]">{t.form.gender}</span>
            <div className="grid grid-cols-2 p-1 rounded-lg bg-[#EDE8DF] h-11">
              {(['female', 'male'] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => update('gender', g)}
                  className={`rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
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
                  onClick={() => update('calendar', cal)}
                  className={`rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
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

      {/* Date & Time */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <label className="block space-y-1.5">
          <span className="block text-xs text-[#6A655D]">{t.form.date}</span>
          <input
            type="date"
            value={value.date}
            onChange={(e) => update('date', e.target.value)}
            className="w-full h-11 px-3.5 rounded-lg bg-[#FCFBF8] border border-[#DFD9CE] text-sm font-mono tabular-nums text-[#1E1D1B] focus:outline-none focus:border-[#1E1D1B] transition-colors"
          />
        </label>

        <div className="space-y-1.5">
          <span className="block text-xs text-[#6A655D]">{t.form.time}</span>
          <div className="grid grid-cols-2 gap-2.5">
            <select
              aria-label="Hour"
              value={value.hour}
              onChange={(e) => update('hour', Number(e.target.value))}
              className="h-11 px-3 rounded-lg bg-[#FCFBF8] border border-[#DFD9CE] text-sm font-mono tabular-nums text-[#1E1D1B] focus:outline-none focus:border-[#1E1D1B]"
            >
              {Array.from({ length: 24 }, (_, h) => (
                <option key={h} value={h}>
                  {String(h).padStart(2, '0')} 時
                </option>
              ))}
            </select>
            <select
              aria-label="Minute"
              value={value.minute}
              onChange={(e) => update('minute', Number(e.target.value))}
              className="h-11 px-3 rounded-lg bg-[#FCFBF8] border border-[#DFD9CE] text-sm font-mono tabular-nums text-[#1E1D1B] focus:outline-none focus:border-[#1E1D1B]"
            >
              {[0, 10, 15, 20, 30, 40, 45, 50].map((m) => (
                <option key={m} value={m}>
                  {String(m).padStart(2, '0')} 分
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Region Dropdown + Detailed County/City */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <label className="block space-y-1.5">
          <span className="block text-xs text-[#6A655D]">{t.form.region}</span>
          <select
            value={value.regionId}
            onChange={(e) => {
              const nextReg = REGIONS.find((r) => r.id === e.target.value) || REGIONS[0];
              onChange({ ...value, regionId: nextReg.id, city: nextReg.cities[0]?.name || '' });
            }}
            className="w-full h-11 px-3.5 rounded-lg bg-[#FCFBF8] border border-[#DFD9CE] text-sm text-[#1E1D1B] focus:outline-none focus:border-[#1E1D1B]"
          >
            {REGIONS.map((r) => (
              <option key={r.id} value={r.id}>
                {r.labels[lang]}
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-1.5">
          <span className="block text-xs text-[#6A655D]">{t.form.city}</span>
          <input
            type="text"
            list={`${idPrefix}-cities`}
            value={value.city}
            onChange={(e) => update('city', e.target.value)}
            placeholder={t.form.cityPlaceholder}
            className="w-full h-11 px-3.5 rounded-lg bg-[#FCFBF8] border border-[#DFD9CE] text-sm text-[#1E1D1B] placeholder:text-[#9A9389] focus:outline-none focus:border-[#1E1D1B] transition-colors"
          />
          <datalist id={`${idPrefix}-cities`}>
            {activeRegion.cities.map((c) => (
              <option key={c.name} value={c.name} />
            ))}
          </datalist>
        </label>
      </div>
    </div>
  );
}
