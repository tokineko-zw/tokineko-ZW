import { wikiMethodGuides } from '../src/lib/wikiMethodGuides';
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { copyFile, mkdir, mkdtemp, rm, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { setTimeout as sleep } from 'node:timers/promises';

// Run the production route handlers in an isolated cwd. Never read or modify real member stores.
async function startServer(t: import('node:test').TestContext, password='') {
  const dir = await mkdtemp(join(tmpdir(), 'tokineko-test-'));
  await mkdir(join(dir, 'dist'));
  await copyFile('index.html', join(dir, 'dist/index.html'));
  const probe = createServer().listen(0, '127.0.0.1');
  await once(probe, 'listening');
  const address = probe.address();
  probe.close();
  assert.ok(address && typeof address !== 'string');
  const origin = 'http://127.0.0.1:' + address.port;
  const child = spawn(process.execPath, ['--import', import.meta.resolve('tsx'), '--import', pathToFileURL(resolve('tests/member-providers.mjs')).href, resolve('server.ts')], {
    cwd: dir,
    env: { NODE_ENV: 'production', ADMIN_PASSWORD: password, PORT: String(address.port), APP_URL: origin, PATH: process.env.PATH,
      PUBLIC_SUPPORT_EMAIL: 'billing@shop.invalid-domain.dev', GOOGLE_CLIENT_ID: 'mock', GOOGLE_CLIENT_SECRET: 'mock',
      LINE_CHANNEL_ID: '123456', LINE_CHANNEL_SECRET: 'mock',
      RESEND_API_KEY: 'mock', MEMBER_EMAIL_FROM: 'test@example.org' },
    stdio: ['ignore', 'ignore', 'inherit'],
  });
  t.after(async () => {
    if (child.exitCode === null && child.signalCode === null) {
      const exited = once(child, 'exit');
      child.kill();
      await exited;
    }
    await rm(dir, { recursive: true, force: true });
  });
  for (let i = 0; i < 100; i++) {
    assert.equal(child.exitCode, null);
    try {
      const response = await fetch(origin);
      await response.text();
      break;
    } catch { await sleep(100); }
  }
  return {origin,dir};
}

test('production serves PWA files with the expected headers', async t => {
  const { origin, dir } = await startServer(t);
  for (const file of ['sw.js', 'manifest.webmanifest']) {
    await copyFile(join('public', file), join(dir, 'dist', file));
  }
  const sw = await fetch(origin + '/sw.js');
  assert.equal(sw.status, 200);
  assert.equal(sw.headers.get('cache-control'), 'no-cache');
  const manifest = await fetch(origin + '/manifest.webmanifest');
  assert.equal(manifest.status, 200);
  assert.equal(manifest.headers.get('content-type'), 'application/manifest+json; charset=utf-8');
  assert.equal((await manifest.json()).start_url, '/');
});

test('configured admin can sign in and read protected CMS data', async t => {
  const {origin,dir}=await startServer(t,'isolated-fixture');
  const status=await (await fetch(origin+'/api/admin/status')).json();
  assert.equal(status.mode,'env');
  const login=await fetch(origin+'/api/admin/login',{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password:'isolated-fixture'})
  });
  assert.equal(login.status,200);
  const {token}=await login.json();
  const articles=await fetch(origin+'/api/admin/articles',{headers:{Authorization:'Bearer '+token}});
  assert.equal(articles.status,200);
  assert.ok(Array.isArray((await articles.json()).articles));
  const url=origin+'/api/admin/model-key';
  const headers={Authorization:'Bearer '+token,'Content-Type':'application/json'};
  const automation = await fetch(origin + '/api/admin/automation', { headers });
  assert.equal((await automation.json()).status.scheduler.autoPushSocial, false);
  const change=(action:string,key?:string)=>fetch(url,{method:'POST',headers,body:JSON.stringify({action,key})});
  const statusKey=async()=> (await fetch(url,{headers})).json();
  const fixture='sk-isolated-model-test';
  assert.equal((await fetch(url)).status,401);
  assert.equal((await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})).status,401);
  assert.equal((await change('save','bad')).status,400);
  assert.equal((await change('test',fixture)).status,200);
  assert.equal((await statusKey()).source,'none');
  const stored=await change('save',fixture);
  assert.equal(stored.status,200);
  assert.equal((await stored.text()).includes(fixture),false);
  const result=await statusKey();
  assert.equal(result.source,'admin');
  assert.equal(JSON.stringify(result).includes(fixture),false);
  for (const name of ['.env.model-override','cms-store.json']) {
    assert.equal((await readFile(join(dir,'data',name))).includes(fixture),false);
  }
  const available=async()=> (await (await fetch(origin+'/api/floor-plan/status')).json()).available;
  assert.equal(await available(),true);
  assert.equal((await change('save','sk-isolated-second-key')).status,200);
  assert.equal((await change('remove')).status,200);
  assert.equal(await available(),false);

});

test('production HTML, private responses and missing routes', { timeout: 30000 }, async (t) => {
  const {origin,dir} = await startServer(t);
  await t.test('production does not allow browser admin setup', async () => {
    const status = await (await fetch(origin + '/api/admin/status')).json();
    assert.equal(status.mode, 'unconfigured');
    assert.equal(status.authenticated, false);
    const setup = await fetch(origin + '/api/admin/setup', {
      method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({password:'test-only-local'})
    });
    assert.equal(setup.status, 403);
    assert.equal((await fetch(origin + '/api/admin/articles')).status, 401);
  });
  await t.test('public policy HTML and contact work without JavaScript', async () => {
    const sitemap = await (await fetch(origin + '/sitemap.xml')).text();
    const home = await (await fetch(origin)).text();
    for (const path of ['/terms','/privacy','/refund']) {
      for (const [prefix,locale] of [['','zh-Hans'],['/zh-TW','zh-Hant'],['/ja','ja']]) {
        const localized = await fetch(origin + prefix + path);
        assert.equal(localized.status,200);
        assert.equal(localized.headers.get('content-language'),locale+', en');
        assert.ok((await localized.text()).includes('<html lang="'+locale+'">'));
      }
      const response = await fetch(origin + path);
      assert.equal(response.status, 200);
      const html = await response.text();
      assert.ok(html.includes('mailto:billing@shop.invalid-domain.dev'));
      assert.ok(html.includes('lang="en"'));
      assert.doesNotMatch(html, /<script/i);
      assert.ok(home.includes('href="' + path + '"'));
      assert.ok(sitemap.includes(path + '</loc>'));
    }
    assert.equal((await fetch(origin + '/api/admin/links')).status, 401);
    const { settings } = await (await fetch(origin + '/api/links')).json();
    assert.equal(settings.supportEmail, 'billing@shop.invalid-domain.dev');
    assert.equal(settings.palmCheckoutUrl, '');
  });
  for (const path of ['/me', '/zh-TW/me/', '/ja/admin', '/zh-CN/c/sample']) {
    const res = await fetch(origin + path);
    assert.equal(res.status, 200, path);
    assert.match(res.headers.get('cache-control') ?? '', /no-store.*private/);
    assert.equal(res.headers.get('referrer-policy'), 'no-referrer');
    assert.match(await res.text(), /name="robots" content="noindex, nofollow"/);
  }
  for (const [path, expected] of [
    ['/compatibility', '六种关系'],
    ['/zh-TW/compatibility', '六種關係'],
    ['/ja/compatibility', '6種類'],
  ]) {
    const res = await fetch(origin + path);
    assert.equal(res.status, 200);
    assert.match(res.headers.get('cache-control') ?? '', /public/);
    const html = await res.text();
    assert.ok(html.includes(expected), path);
    assert.ok(html.includes('rel="canonical" href="' + origin + path + '"'), path);
  }
  const post = (path: string, body: object) => fetch(origin + '/api/auth/' + path, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  const requestCode = async (email: string) => {
    const res = await post('register/code', { email });
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { ok: true });
    const mail = JSON.parse(await readFile(join(dir, 'mail.json'), 'utf8'));
    assert.equal(mail.email, email);
    assert.match(mail.code, /^[0-9]{6}$/);
    return mail.code;
  };
  const inputA = { calendar: 'solar', date: '1995-08-16', hour: 14, minute: 32, regionId: 'tw', city: '台北市' };
  const single = { kind: 'single', title: 'A', inputA, vault: true };
  const compat = { kind: 'compat', title: 'A × B', inputA, inputB: { ...inputA, hour: 5 }, relationType: 'friendship', score: 77 };

  await t.test('registration requires a one-use code and returns saved history and vault together', async () => {
    const email = 'verified@example.org';
    const account = { email, password: 'local-test-only' };
    assert.equal((await post('register', account)).status, 400);
    const code = await requestCode(email);
    assert.equal((await post('register/code', { email })).status, 429);
    assert.equal((await post('register', { ...account, email: 'other@example.org', code })).status, 400);
    assert.equal((await post('register', { ...account, code: 'bad' })).status, 400);
    const created = await post('register', { ...account, code, result: single });
    assert.equal(created.status, 201);
    const { user } = await created.json();
    assert.equal(user.recentCharts[0].inputA.date, inputA.date);
    assert.equal(user.savedProfiles.length, 1);
    assert.equal((await post('register', { ...account, code })).status, 400);
    const login = await post('login', { ...account, result: compat });
    const saved = (await login.json()).user;
    const cookie = login.headers.get('set-cookie')!.split(';')[0];
    const plan = (image:string, session='') => fetch(origin+'/api/member/floor-plan',{
      method:'POST',headers:{'Content-Type':'application/json',cookie:session,origin},
      body: JSON.stringify({image, north:'top', lang:'zh-CN'}),
    });
    assert.equal((await plan('')).status,401);
    assert.equal((await plan('https://example.com/image.jpg',cookie)).status,400);
    const unavailable = await plan('data:image/jpeg;base64,/9j/'+ 'A'.repeat(128),cookie);
    assert.equal(unavailable.status,503);
    assert.match(unavailable.headers.get('cache-control')||'',/no-store/);
    const reading = (action:string, session='',topic=1) => fetch(origin+'/api/member/liuyao',{
      method:'POST',headers:{'Content-Type':'application/json',cookie:session,origin},
      body:JSON.stringify({action,values:[9,7,7,7,7,7],topic,question:'工作',lang:'zh-CN',stamp:'2024-02-10T10:00',memberId:user.id}),
    });
    assert.equal((await reading('evidence')).status,401);
    assert.equal((await reading('interpret')).status,401);
    assert.equal((await reading('interpret',cookie,99)).status,400);
    const evidence = await reading('evidence',cookie);
    assert.equal(evidence.status,200);
    assert.match(evidence.headers.get('cache-control')||'',/no-store/);
    assert.deepEqual((await evidence.json()).candidates,['官鬼','父母']);
    assert.equal((await reading('interpret',cookie)).status,503);

    assert.equal(saved.recentCharts.length, 2);
    assert.equal(saved.recentCharts[0].inputB.hour, 5);
    assert.equal(saved.recentCharts[0].score, 77);
    assert.equal((await (await post('login', { ...account, result: single })).json()).user.recentCharts.length, 2);
    assert.equal((await post('register/code', { email: 'fail@example.org' })).status, 503);
  });

  await t.test('Google callback binds the pending chart to its state and rejects identity collisions', async () => {
    async function attempt(code: string, wrongState = false) {
      const start = await post('google/start?return=/zh-TW/', { result: compat });
      const { url } = await start.json();
      assert.equal(new URL(url).searchParams.get('redirect_uri'), origin + '/api/auth/google/callback');
      assert.ok(!url.includes(inputA.date));
      const state = new URL(url).searchParams.get('state');
      assert.ok(state);
      const cookie = start.headers.get('set-cookie')!.split(';')[0];
      return fetch(origin + '/api/auth/google/callback?code=' + code + '&state=' + (wrongState ? 'mismatch' : state),
        { redirect: 'manual', headers: { cookie } });
    }
    assert.match((await attempt('visitor', true)).headers.get('location')!, /auth_error=state/);
    assert.match((await attempt('unverified')).headers.get('location')!, /auth_error=oauth/);
    assert.match((await attempt('verified')).headers.get('location')!, /auth_error=existing/);
    const callback = await attempt('visitor');
    assert.equal(callback.headers.get('location'), '/zh-TW/me?auth=saved');
    const cookie = callback.headers.getSetCookie().find(c => c.startsWith('tk_session='))!.split(';')[0];
    const { user } = await (await fetch(origin + '/api/auth/me', { headers: { cookie } })).json();
    assert.equal(user.recentCharts.length, 1);
    assert.equal(user.recentCharts[0].relationType, 'friendship');
    assert.equal(user.savedProfiles.length, 0);
  });

  await t.test('linking Google needs the initiating session and matching email', async () => {
    const login = await post('login', { email: 'verified@example.org', password: 'local-test-only' });
    const cookie = login.headers.get('set-cookie')!.split(';')[0];
    const original = (await login.json()).user;
    assert.equal((await post('google/start', { link: true })).status, 400);
    async function link(code: string, session: boolean) {
      const start = await fetch(origin + '/api/auth/google/start?return=/me', {
        method: 'POST', headers: { cookie, 'Content-Type': 'application/json' },
        body: JSON.stringify({ link: true }),
      });
      const state = new URL((await start.json()).url).searchParams.get('state');
      const oauth = start.headers.get('set-cookie')!.split(';')[0];
      const response = await fetch(origin + '/api/auth/google/callback?code=' + code + '&state=' + state,
        { redirect: 'manual', headers: { cookie: session ? cookie + '; ' + oauth : oauth } });
      return response.headers.get('location');
    }
    assert.equal(await link('verified', false), '/me?auth_error=link');
    assert.equal(await link('different', true), '/me?auth_error=link');
    assert.equal(await link('verified', true), '/me?auth=linked');
    const profile = (await (await fetch(origin + '/api/auth/me', { headers: { cookie } })).json()).user;
    assert.equal(profile.id, original.id);
    assert.equal(profile.googleLinked, true);
    assert.equal(profile.recentCharts.length, 2);
  });

  await t.test('LINE binding requires the original session and keeps saved charts', async () => {
    const login = await post('login', { email: 'verified@example.org', password: 'local-test-only' });
    const cookie = login.headers.get('set-cookie')!.split(';')[0];
    const original = (await login.json()).user;
    async function link(code: string, session: boolean) {
      const start = await fetch(origin + '/api/auth/line/start?return=/me', {
        method: 'POST', headers: { cookie, 'Content-Type': 'application/json' },
        body: JSON.stringify({ link: true }),
      });
      const state = new URL((await start.json()).url).searchParams.get('state');
      const oauth = start.headers.get('set-cookie')!.split(';')[0];
      const response = await fetch(origin + '/api/auth/line/callback?code=' + code + '&state=' + state,
        { redirect: 'manual', headers: { cookie: session ? cookie + '; ' + oauth : oauth } });
      return response.headers.get('location');
    }
    assert.equal(await link('verified', false), '/me?auth_error=line_link');
    assert.equal(await link('verified', true), '/me?auth=line_linked');
    assert.equal(await link('different', true), '/me?auth_error=line_link');
    const start = await post('line/start', {});
    const state = new URL((await start.json()).url).searchParams.get('state');
    const callback = await fetch(origin + '/api/auth/line/callback?code=verified&state=' + state,
      { redirect: 'manual', headers: { cookie: start.headers.get('set-cookie')!.split(';')[0] } });
    const session = callback.headers.getSetCookie().find(c => c.startsWith('tk_session='))!.split(';')[0];
    const profile = (await (await fetch(origin + '/api/auth/me', { headers: { cookie: session } })).json()).user;
    assert.equal(profile.id, original.id);
    assert.equal(profile.lineLinked, true);
    assert.equal(profile.recentCharts.length, 2);
  });

  await t.test('a member can revoke a link without affecting other members', async () => {
    const register = async (name: string) => {
      const code = await requestCode(name + '@example.org');
      const res = await fetch(origin + '/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, email: name + '@example.org', password: 'local-test-only' }),
      });
      assert.equal(res.status, 201);
      return res.headers.get('set-cookie')!.split(';')[0];
    };
    const owner = await register('owner');
    const other = await register('other');
    const created = await fetch(origin + '/api/invites', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', cookie: owner },
      body: JSON.stringify({ input: {
        calendar: 'lunar', date: '2025-06-01', isLeapMonth: true, hour: 12, minute: 0,
      } }),
    });
    assert.equal(created.status, 201);
    const { token, expiresAt } = await created.json();
    assert.ok(Math.abs(Date.parse(expiresAt) - Date.now() - 7 * 86400000) < 10000);
    const revoke = (cookie: string) => fetch(origin + '/api/member/invites/' + token, {
      method: 'DELETE', headers: { cookie },
    });
    const read = () => fetch(origin + '/api/invites/' + token);
    const file = join(dir, 'data/members-store.json');
    const fixture = JSON.parse(await readFile(file, 'utf8'));
    const expired = { ...fixture.invites[0], token: 'expired', expiresAt: new Date(0).toISOString() };
    const legacy = { ...fixture.invites[0], ownerId: fixture.users.find((u: { email: string }) => u.email === 'other@example.org').id, token: 'legacy', expiresAt: undefined };
    fixture.invites.push(expired, legacy);
    await writeFile(file, JSON.stringify(fixture));
    assert.equal((await fetch(origin + '/api/invites/expired')).status, 404);
    assert.equal((await fetch(origin + '/api/invites/expired/complete', { method: 'POST' })).status, 404);
    assert.equal((await fetch(origin + '/api/invites/legacy')).status, 200);
    assert.equal((await (await revoke(other)).json()).user.invites.total, 1);
    assert.equal((await (await read()).json()).input.isLeapMonth, true);
    assert.deepEqual((await (await revoke(owner)).json()).user.invites.items, []);
    assert.equal((await read()).status, 404);
  });
  const asset = await fetch(origin + '/assets/missing.js');
  assert.equal(asset.status, 404);
  assert.match(asset.headers.get('content-type') || '', /^text\/plain/);
  assert.equal(await asset.text(), 'Not Found');

  const missing = await fetch(origin + '/zh-TW/not-a-page');
  assert.equal(missing.status, 404);
  assert.match(await missing.text(), /name="robots" content="noindex, follow"/);
  const api = await fetch(origin + '/api/not-an-endpoint');
  assert.equal(api.status, 404);
  assert.deepEqual(await api.json(), { error: 'NOT_FOUND' });
});

test('visitor language uses first valid region and allows browser fallback', async t => {
  const {origin} = await startServer(t);
  const geo = (headers: Record<string,string>) => fetch(origin + '/api/geo-lang', {headers}).then(r => r.json());
  assert.deepEqual(await geo({'cf-ipcountry':'XX','x-country-code':'JP'}), {country:'JP',lang:'ja-JP',source:'header'});
  assert.deepEqual(await geo({'cf-ipcountry':'HK','x-country-code':'JP'}), {country:'HK',lang:'zh-TW',source:'header'});
  assert.deepEqual(await geo({}), {country:'DEFAULT',lang:'zh-CN',source:'fallback'});
});

test('v5 column adds only new articles, preserving edited drafts and prior deletions', async t => {
  const {origin,dir}=await startServer(t);
  const file=join(dir,'data/cms-store.json');
  const store=JSON.parse(await readFile(file,'utf8'));
  const edited=store.articles.find((a:any)=>a.slug==='chart-journal-zh-cn');
  store.articles=[{...edited,id:'edited',title:'Editorial draft',status:'draft'}];
  store.seedVersion=4;
  await writeFile(file,JSON.stringify(store));
  const {articles}=await (await fetch(origin+'/api/articles')).json();
  assert.equal(articles.length,8);
  const migrated=JSON.parse(await readFile(file,'utf8'));
  assert.equal(migrated.seedVersion,5);
  assert.deepEqual(migrated.articles.find((a:any)=>a.id==='edited'),store.articles[0]);
  for (const article of articles) {
    const response=await fetch(origin+'/article/'+article.slug);
    assert.equal(response.status,200);
    assert.ok((await response.text()).includes(article.title));
  }
  assert.equal((await (await fetch(origin+'/api/articles')).json()).articles.length,8);
});

test('public pricing, localized summaries and archived CMS text agree across routes', async t => {
  const {origin,dir} = await startServer(t);
  for (const prefix of ['', '/zh-TW', '/ja']) {
    const response = await fetch(origin + prefix + '/palm');
    assert.equal(response.headers.get('x-frame-options'), 'SAMEORIGIN');
    assert.match(response.headers.get('content-security-policy') ?? '', /frame-ancestors 'self'/);
    const html = await response.text();
    assert.doesNotMatch(html, /"offers"|"price"|19\.9/);
    assert.match(html, /未开放在线购买|未開放線上購買|オンライン購入はできません/);
  }
  const ziwei = await (await fetch(origin + '/zh-TW/ziwei')).text();
  assert.match(ziwei, /name="description"\s+content="[^"]*登入後保留 7 天/);
  const file = join(dir, 'data/cms-store.json');
  const store = JSON.parse(await readFile(file, 'utf8'));
  const legacy = { ...store.articles[0], id:'old-copy', slug:'old-copy', lang:'zh-TW',
    title:'免費雙人合盤測算', excerpt:'伺服器不儲存生辰', seoTitle:'免費雙人合盤',
    content:'[免費雙人合盤測算](/zh-TW/compatibility)', seoDescription:'伺服器不儲存生辰',
    keywords:['免費雙人合盤'], status:'published', updatedAt:'2099-01-01T00:00:00Z' };
  store.articles.unshift(legacy);
  await writeFile(file,JSON.stringify(store));
  for (const path of ['/api/articles','/api/articles/old-copy','/article/old-copy','/zh-TW/articles','/rss-tw.xml']) {
    const res = await fetch(origin + path);
    assert.equal(res.status, 200, path);
    const text = await res.text();
    assert.doesNotMatch(text, /免費雙人合盤|不儲存生辰/, path);
    assert.match(text, /速覽免費/, path);
    if (path !== '/zh-TW/articles') assert.match(text, /登入後保留 7 天/, path);
  }
  assert.deepEqual(JSON.parse(await readFile(file,'utf8')).articles[0], legacy);
});

test('localized method guides are discoverable and render complete schema', async t => {
  const { origin } = await startServer(t);
  const sitemap = await (await fetch(origin + '/sitemap.xml')).text();
  const baidu = await (await fetch(origin + '/sitemap-baidu.xml')).text();
  assert.doesNotMatch(baidu, /\/(zh-TW|ja)\//);
  for (const prefix of ['', '/zh-TW', '/ja']) {
    const home = await (await fetch(origin + prefix + '/')).text();
    for (const guide of wikiMethodGuides) {
      const path = prefix + '/wiki/' + guide.slug;
      assert.ok(sitemap.includes(path + '</loc>'), path);
      if (!prefix) assert.ok(baidu.includes(path + '</loc>'), path);
      assert.ok(home.includes(path + '"'), path);
      const res = await fetch(origin + path);
      assert.equal(res.status, 200, path);
      const html = await res.text();
      for (const type of ['Article', 'DefinedTerm', 'BreadcrumbList', 'FAQPage']) {
        assert.ok(html.includes('"' + type + '"'), path + ' ' + type);
      }
    }
  }
});
