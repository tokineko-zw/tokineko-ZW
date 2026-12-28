import type { Lang } from '../src/lib/i18n';

export function visitorLanguage(source: 'header' | 'ip', ...candidates: unknown[]) {
  for (const value of candidates) {
    if (typeof value !== 'string') continue;
    const country = value.trim().toUpperCase();
    if (!/^[A-Z]{2}$/.test(country) || country === 'XX' || country === 'ZZ') continue;
    const lang: Lang = country === 'JP' ? 'ja-JP'
      : ['TW', 'HK', 'MO'].includes(country) ? 'zh-TW' : 'zh-CN';
    return { country, lang, source };
  }
  return null;
}

export const unknownLocation = { country: 'DEFAULT', source: 'fallback', lang: 'zh-CN' };
