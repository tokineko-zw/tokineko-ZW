import { buildToolPageSeo } from '../server/seoPages.ts';
import { policyPaths, renderPolicy } from '../server/policies.ts';
// Run with node --import tsx preview/build.mjs <existing owner-only checkout> after npm run build.
import { build } from 'esbuild';
import { readFile, writeFile, readdir, cp, mkdir } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { SEED_ARTICLES } from '../server/seedArticles.ts';

const checkout=resolve(process.argv[2] || '.');
const config=JSON.parse(await readFile(join(checkout,'.openai/hosting.json'),'utf8'));
if (config.project_id!=='appgprj_6b2caa6cd49881918858f5fa44e8ddc3' || config.d1!=='DB')
  throw Error('Expected the private Tokineko preview checkout');
const root=join(checkout,'dist/client');
const old=await readFile(join(root,'index.html'),'utf8');
const shell=await readFile('dist/index.html','utf8');
await build({entryPoints:['preview/worker.mjs'],bundle:true,format:'esm',target:'es2022',
  platform:'browser',outfile:join(checkout,'dist/server/index.js')});
await cp('dist/assets',join(root,'assets'),{recursive:true});
for (const file of await readdir(root,{recursive:true})) {
  if (file.endsWith('index.html') && await readFile(join(root,file),'utf8')===old)
    await writeFile(join(root,file),shell);
}
for (const {status,slug} of SEED_ARTICLES) {
  if (status!=='published') continue;
  if (!/^[a-z0-9-]+$/.test(slug)) throw Error('Unexpected article slug');
  const dir=join(root,'article',slug);
  await mkdir(dir,{recursive:true});
  await writeFile(join(dir,'index.html'),shell);
}

for (const [prefix,lang] of [['','zh-CN'],['zh-TW','zh-TW'],['ja','ja-JP']]) {
  for (const path of policyPaths) {
    const dir = join(root, prefix, path.slice(1));
    await mkdir(dir, {recursive:true});
    await writeFile(join(dir,'index.html'), renderPolicy(path, lang));
  }
}

for (const prefix of ['', 'zh-CN', 'zh-TW', 'ja']) {
  for (const page of ["explore", "floor-plan"]) {
    const dir = join(root, prefix, page);
    await mkdir(dir, {recursive:true});
    await writeFile(join(dir, "index.html"), shell);
  }
}
await cp('dist/floor-licenses.txt',join(root,'floor-licenses.txt'));

await cp('dist/apple-touch-icon.png',join(root,'apple-touch-icon.png'));
for (const [prefix, lang] of [['', 'zh-CN'], ['zh-CN', 'zh-CN'], ['zh-TW', 'zh-TW'], ['ja', 'ja-JP']]) {
  for (const page of ['compatibility', 'ziwei', 'palm', 'about']) {
    const seo = buildToolPageSeo('/' + page, lang, 'https://shimaolab.com');
    const dir = join(root, prefix, page);
    await mkdir(dir, {recursive:true});
    const html = shell.replace(/<html lang="[^"]*"/, () => `<html lang="${seo.htmlLang}"`)
      .replace(/<script\s+type="application\/ld\+json">[\s\S]*?<\/script>/, () => `<script type="application/ld+json">${JSON.stringify(seo.jsonLd).replaceAll('<', '\\u003c')}</script>`)
      .replace(/<title>.*?<\/title>/, () => `<title>${seo.title}</title>`)
      .replace(/(<meta\s+(?:name|property)="(?:description|og:description|twitter:description)"\s+content=")[^"]*/g, (_, tag) => tag + seo.description)
      .replace(/(<meta\s+(?:name|property)="(?:og:title|twitter:title)"\s+content=")[^"]*/g, (_, tag) => tag + seo.title)
      .replace(/(<link rel="canonical" href="|<meta property="og:url" content=")[^"]*/g, (_, tag) => tag + seo.canonicalUrl)
      .replace('<div id="root"></div>', () => `<div id="root">${seo.rootHtml}</div>`);
    await writeFile(join(dir, 'index.html'), html);
  }
}
