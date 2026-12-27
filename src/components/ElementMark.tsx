import React from 'react';
import type { ElementKey } from '../lib/astroEngine';
import { elementArt, elements, ELEMENT_STROKE } from '../lib/elementVisuals';

export function ElementMark({ element, size = 20 }: { element: ElementKey; size?: number }) {
  return (
    <span className="inline-flex items-center gap-1 text-[13px] font-semibold leading-none" style={{ color: elements[element].text }}>
      <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true" className="shrink-0" strokeWidth={ELEMENT_STROKE} strokeLinejoin="round" strokeLinecap="round">
        {elementArt[element].map((path) => <path key={path.d} {...path} />)}
      </svg>
      {elements[element].char}
    </span>
  );
}
