// Node callers (including the chart audit and server) use synchronous lookups.
// Vite resolves this facade to readingLocale.browser.ts for the client.
import * as data from './japaneseData';
export function japanese() { return data; }
export function loadJapanese() { return Promise.resolve(data); }
