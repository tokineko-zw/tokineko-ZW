import { Solar } from 'lunar-javascript';
export const compassOrder = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
export const trigrams = ['坎', '艮', '震', '巽', '離', '坤', '兌', '乾'];
// Three lines, lower line first in the least significant bit. Sitting trigram is 伏位.
const bits = [2, 4, 1, 6, 5, 0, 3, 7];
export function mansion(sitting: string, direction: string) {
  const a = compassOrder.indexOf(sitting),
    b = compassOrder.indexOf(direction);
  return a < 0 || b < 0 ? -1 : bits[a] ^ bits[b];
}
export function liChun(year: number) {
  return Solar.fromYmd(year, 6, 15).getLunar().getJieQiTable()['立春'].toYmdHms();
}
export function annualYear(now = new Date()) {
  const clock = new Date(now.getTime() + 8 * 3600000).toISOString().slice(0, 19).replace('T', ' ');
  const y = Number(clock.slice(0, 4));
  return clock < liChun(y) ? y - 1 : y;
}
const flight = ['C', 'NW', 'W', 'NE', 'S', 'N', 'SW', 'E', 'SE'];
export function star(year: number, direction: string) {
  const step = flight.indexOf(direction);
  return step < 0 ? null : ((((2026 - year + step) % 9) + 9) % 9) + 1;
}
