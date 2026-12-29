import React from 'react';
import type { Lang } from '../lib/i18n';

// Original schematic. Exterior coordinates correspond to sampleBox and sampleL.
export function PlanExample({ notch, lang }: { notch: boolean; lang: Lang }) {
  const ja = lang === 'ja-JP',
    tw = lang === 'zh-TW';
  return (
    <svg viewBox="0 0 600 420" role="img" aria-label={ja ? '間取り例' : tw ? '戶型示例' : '户型示例'}>
      <rect width="600" height="420" fill="#faf6eb" />
      <path d={notch ? 'M30 21 H390 V147 H570 V399 H30Z' : 'M30 21 H570 V399 H30Z'} fill="#efe4d0" />
      <g fill="#dce4df">
        <path d="M30 21H240V190H30Z M390 147H570V399H390Z" />
        {!notch && <path d="M390 21H570V147H390Z" />}
      </g>
      <g stroke="#988776" fill="#fffbf3" strokeWidth="2">
        <rect x="54" y="43" width="102" height="120" rx="4" />
        <path d="M54 76H156M105 43V76" />
        <rect x="64" y="50" width="32" height="17" rx="4" />
        <rect x="113" y="50" width="32" height="17" rx="4" />
        <path d="M266 22V66H359V22Z" />
        <ellipse cx="311" cy="44" rx="24" ry="11" />
        <rect x="430" y="165" width="114" height="135" rx="5" />
        <path d="M430 204H544M486 165V204" />
        <rect x="444" y="173" width="33" height="21" rx="5" />
        <rect x="496" y="173" width="33" height="21" rx="5" />
        <rect x="57" y="241" width="51" height="127" rx="8" />
        <path d="M57 283H108M57 325H108M73 241V368" />
        <rect x="136" y="273" width="52" height="64" rx="10" />
        <rect x="275" y="235" width="68" height="96" rx="25" />
        <path d="M275 251h-12v24h12m0 15h-12v24h12m68-63h12v24h-12m0 15h12v24h-12" />
        {!notch && <path d="M395 26H564V138H536V54H395Z" />}
      </g>
      <g fill="none" stroke="#504944" strokeWidth="7">
        <path d={notch ? 'M284 399H30V21H390V147H570V399H340' : 'M284 399H30V21H570V399H340'} />
        <path d="M240 21V190H223M30 190H176M240 147H269M316 147H390V313M390 364V399" />
        {!notch && <path d="M390 21V72M390 120V147H570" />}
      </g>
      <path
        d="M284 399V343A56 56 0 0 1 340 399 M176 190V143A47 47 0 0 1 223 190M390 313H441A51 51 0 0 1 390 364M269 147V100A47 47 0 0 1 316 147"
        stroke="#967854"
        strokeWidth="2"
        fill="none"
      />
      <path d="M30 67V142M30 247V335M570 200V271M80 399H212M428 399H522" stroke="#91baba" strokeWidth="6" />
      <g
        fill="#4d4742"
        fontSize="18"
        fontWeight="600"
        textAnchor="middle"
        stroke="#fffaf0"
        strokeWidth="5"
        paintOrder="stroke"
      >
        <text x="105" y="122">
          {ja ? '寝室' : tw ? '臥室' : '卧室'}
        </text>
        <text x="310" y="93">
          {ja ? '浴室' : tw ? '衛浴' : '卫浴'}
        </text>
        <text x="484" y="257">
          {ja ? '主寝室' : tw ? '主臥' : '主卧'}
        </text>
        <text x="161" y="313">
          {ja ? '居間' : tw ? '客廳' : '客厅'}
        </text>
        <text x="308" y="289">
          {ja ? '食堂' : tw ? '餐廳' : '餐厅'}
        </text>
        <text x="313" y="387">
          {ja ? '玄関' : tw ? '入口' : '入口'}
        </text>
        {!notch && (
          <text x="475" y="104">
            {ja ? '台所' : tw ? '廚房' : '厨房'}
          </text>
        )}
      </g>
    </svg>
  );
}
