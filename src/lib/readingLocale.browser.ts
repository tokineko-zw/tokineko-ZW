type Data = typeof import('./japaneseData');
let data: Data | undefined;
let pending: Promise<Data> | undefined;
export function loadJapanese() {
  return pending ??= import('./japaneseData').then(module => (data = module));
}
export function japanese(): Data {
  if (!data) throw loadJapanese();
  return data;
}
