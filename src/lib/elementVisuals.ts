import type { ElementKey } from './astroEngine';

export const elements = {
  wood: { solid: '#437965', soft: '#EBF1EB', border: '#B9CFC3', text: '#235E50', char: '木' },
  fire: { solid: '#B64A38', soft: '#F8ECE6', border: '#E0BEB2', text: '#A03B2F', char: '火' },
  earth: { solid: '#D1A343', soft: '#F8EFD7', border: '#DFCA90', text: '#795511', char: '土' },
  metal: { solid: '#FFFEFA', soft: '#FFFEFA', border: '#B9BDBB', text: '#545F62', char: '金' },
  water: { solid: '#242F32', soft: '#E9ECEC', border: '#ACB5B6', text: '#1D282C', char: '水' },
} as const;

export const ELEMENT_ORDER: ElementKey[] = ['wood', 'fire', 'earth', 'metal', 'water'];

export const ELEMENT_STROKE = 2.2;
export const elementArt: Record<ElementKey, { fill: string; d: string; stroke?: string; strokeWidth?: number }[]> = {
  wood: [
    { fill:'#D8E8D9', stroke:'#306B55', d:'M7 25Q3 8 27 4Q28 26 7 25Z M4 29L21 11M13 20V13M13 20H21' },
  ],
  fire: [
    { fill:'#F6C2A5', stroke:'#AE402E', d:'M15 3Q23 8 21 17L25 12C32 24 22 29 16 29S1 24 8 12L11 17Q17 10 15 3Z' },
    { fill:'#B34430', d:'M16 17Q25 27 16 29Q7 27 16 17' },
  ],
  earth: [
    { fill:'#F2D38A', stroke:'#906716', d:'M3 24L13 7L19 17L22 13L29 24Z M13 24L19 17M6 28H26' },
  ],
  metal: [
    { fill:'#E4EAEC', stroke:'#59686F', d:'M17 4A12 12 0 1 0 28 15A11 11 0 0 1 17 4Z' },
    { fill:'#59686F', d:'M23 2Q24 8 30 9Q24 10 23 16Q22 10 16 9Q22 8 23 2Z' },
  ],
  water: [
    { fill:'none', stroke:'#28434B', d:'M3 12Q8 6 16 11T29 10M3 19Q8 13 16 18T29 17M3 26Q8 20 16 25T29 24' },
  ],
};

export function elementBar(key: ElementKey) {
  return {
    backgroundColor: elements[key].solid,
    boxShadow: key === 'metal' ? 'inset 0 0 0 1px #87908F' : undefined,
  };
}
