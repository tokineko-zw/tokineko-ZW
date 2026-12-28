import type { Lang } from '../lib/i18n';

export function policyUrl(lang: Lang, path: string) {
  return (lang === 'ja-JP' ? '/ja/' : lang === 'zh-TW' ? '/zh-TW/' : '/') + path;
}

export function PolicyLinks({lang, email}: {lang: Lang; email?: string}) {
  const labels = lang === 'ja-JP' ? ['利用規約','プライバシー','返金規定']
    : lang === 'zh-CN' ? ['服务条款','隐私政策','退款政策'] : ['服務條款','隱私政策','退款政策'];
  return <nav aria-label="Policies" className="flex flex-wrap gap-x-4 gap-y-2 text-sm underline underline-offset-4">
    {['terms','privacy','refund'].map((path,i) =>
      <a key={path} href={policyUrl(lang,path)} target="_blank" rel="noopener noreferrer" className="hover:opacity-80">{labels[i]}</a>)}
    {email && <a className="break-all" href={'mailto:'+email}>{email}</a>}
  </nav>;
}
