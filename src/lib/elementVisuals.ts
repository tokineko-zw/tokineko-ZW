import type { ElementKey } from './astroEngine';

export const elements = {
  wood: { solid: '#437965', soft: '#EBF1EB', border: '#B9CFC3', text: '#235E50', char: '木' },
  fire: { solid: '#B64A38', soft: '#F8ECE6', border: '#E0BEB2', text: '#A03B2F', char: '火' },
  earth: { solid: '#D1A343', soft: '#F8EFD7', border: '#DFCA90', text: '#795511', char: '土' },
  metal: { solid: '#FFFEFA', soft: '#FFFEFA', border: '#B9BDBB', text: '#545F62', char: '金' },
  water: { solid: '#242F32', soft: '#E9ECEC', border: '#ACB5B6', text: '#1D282C', char: '水' },
} as const;

export const ELEMENT_ORDER: ElementKey[] = ['wood', 'fire', 'earth', 'metal', 'water'];

// Tapered strokes and negative space keep the silhouettes legible at small sizes.
export const elementArt: Record<ElementKey, { fill: string; d: string; stroke?: string; strokeWidth?: number }[]> = {
  wood: [
    { fill: '#65917B', d: 'M13 17Q11 6 26 2Q21 13 13 17M11 19Q3 16 2 7Q10 9 11 19' },
    { fill: '#275F4E', d: 'M5 30Q15 13 26 9Q13 19 7 31ZM14 17Q20 9 31 13Q24 17 14 17M12 19Q23 18 27 28Q17 26 12 19M12 16Q6 10 12 1Q15 9 12 16' },
  ],
  fire: [
    { fill: '#B34430', d: 'M16 1C26 10 16 13 22 17Q25 14 24 10C34 23 23 30 16 30S0 23 9 11Q8 16 11 17C9 11 18 9 16 1' },
    { fill: '#E38B6D', d: 'M17 12C20 17 12 19 20 22L22 19C25 27 19 30 16 30S7 25 12 19Q15 17 17 12' },
    { fill: '#FFF3DD', d: 'M16 21Q21 28 16 30Q11 28 16 21' },
  ],
  earth: [
    { fill: '#E2BD65', d: 'M1 24Q6 21 11 9Q14 2 17 9L26 24Z' },
    { fill: '#C29530', d: 'M4 26Q12 21 18 14Q21 10 23 15Q26 21 31 24Q20 23 15 26Z' },
    { d: 'M2 24Q6 21 11 9Q14 2 17 9L19 13M9 23Q15 20 19 14Q21 11 23 15Q26 21 30 24M5 28H24', fill: 'none', stroke: '#88611A', strokeWidth: 1.6 },
  ],
  metal: [
    { fill: '#59686F', d: 'M19 4A13.2 13.2 0 1 0 28 13C28.4 23 20 29 11.8 25.5A10.7 10.7 0 0 1 19 4Z' },
    { fill: '#A1AFB3', d: 'M18 6A10 10 0 0 0 7.2 20Q6 9 18 6M12 24Q24 26 26 13A10 10 0 0 1 12 24' },
    { fill: '#52616B', d: 'M23.5 1Q24.4 7.6 31 8.5Q24.4 9.4 23.5 16Q22.6 9.4 16 8.5Q22.6 7.6 23.5 1Z' },
  ],
  water: [
    { fill: '#1C272C', d: 'M1 18C9 16 10 3 23 6Q29 7 30 13Q26 9 22 12C17 18 15 27 1 24C13 23 14 13 21 9C13 9 12 21 1 18' },
    { fill: '#435558', d: 'M11 28C20 25 20 16 25 15Q29 14 31 20C21 14 25 29 11 28M21 28Q26 21 31 25Z' },
  ],
};

export function elementBar(key: ElementKey) {
  return {
    backgroundColor: elements[key].solid,
    boxShadow: key === 'metal' ? 'inset 0 0 0 1px #87908F' : undefined,
  };
}
