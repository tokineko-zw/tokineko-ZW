import type { CmsArticle } from '../src/lib/cmsTypes';

// Correct legacy promotional text at the public boundary, without rewriting the CMS original.
export function publicArticle(article: CmsArticle): CmsArticle {
  if (article.lang === 'ja-JP' || article.status !== 'published') return article;
  const tw = article.lang === 'zh-TW';
  const retention = tw ? '登入後保留 7 天排盤紀錄，手動儲存的檔案另行保留'
    : '登录后保留 7 天排盘记录，手动保存的档案另行保留';
  const preview = tw ? '雙人合盤（速覽免費，完整報告付費）' : '双人合盘（速览免费，完整报告付费）';

  const plainText = (text: string) => text
    .replace(/免[費费](?:測算|测算|測|测)?[雙双]人合[盤盘](?!速[覽览])(?:測算|测算)?/gu, preview)
    .replace(/(?:本站|本網站|本网站|時猫觀象|时猫观象)?(?:(?:伺服器|服務器|服务器|服務|服务)端?)?(?:不會|不会|絕不|绝不|不)(?:[儲储]存|保存)(?:您的|你的|任何)?(?:生辰(?:八字|資料|资料)?|出生(?:資料|资料|信息|資訊))/gu, retention)
    .replace(/(?:生辰(?:資料|资料)?|出生資料|出生资料|排盤資料|排盘资料|伺服器|服务器|服務器)不[儲储]存(?=[，。；！、\s）)]|$)/gu, retention);

  // Leave Markdown destinations, URLs and inline code alone.
  const fix = (text = '') => text.split(/(https?:\/\/[^\s)\]]+|`[^`\n]*`|\]\([^)]*\))/gu)
    .map((part, index) => index % 2 ? part : plainText(part)).join('');
  return {
    ...article,
    title: fix(article.title), excerpt: fix(article.excerpt), content: fix(article.content),
    seoTitle: fix(article.seoTitle), seoDescription: fix(article.seoDescription),
    keywords: article.keywords?.map(fix) ?? [],
  };
}
