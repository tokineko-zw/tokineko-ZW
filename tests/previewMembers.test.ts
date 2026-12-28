import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import worker from '../preview/worker.mjs';

const origin='https://preview.example.org';
function setup() {
  const db=new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('../preview/drizzle/0000_members.sql',import.meta.url),'utf8'));
  db.exec(readFileSync(new URL('../preview/drizzle/0001_line.sql',import.meta.url),'utf8'));
  const DB={
    prepare(sql:string) {
      const stmt=db.prepare(sql);
      return {bind:(...args:(string|number)[])=>({
        first:()=>stmt.get(...args),run:()=>stmt.run(...args),all:()=>({results:stmt.all(...args)})
      })};
    },
    batch:(batch:{run:()=>unknown}[])=>batch.map(op=>op.run()),
  };
  return (env={})=>{
    const cookies=new Map<string,string>();
    return async (path:string,body?:object,method=body?'POST':'GET')=>{
      const headers={origin,'Content-Type':'application/json',cookie:[...cookies].map(([k,v])=>k+'='+v).join('; ')};
      const req=new Request(origin+'/api/'+path,{headers,method,body:body?JSON.stringify(body):undefined});
      const response=await worker.fetch(req,{DB,...env});
      for(const header of response.headers.getSetCookie()){
        const [name,value]=header.split(';')[0].split('=');
        cookies.set(name,value);
      }
      return {status:response.status,location:response.headers.get('location'),data:response.status===303?null:await response.json()};
    };
  };
}

test('test mailbox binds the code and saved charts to a single browser',async()=>{
  const client=setup(), a=client(), b=client();
  const email='preview@tokineko.invalid';
  assert.equal((await a('auth/providers')).data.testMailbox,true);
  assert.equal((await a('auth/register/code',{email:'other@example.org'})).status,503);
  const code=(await a('auth/register/code',{email})).data.testCode;
  assert.match(code,/^\d{6}$/);
  assert.equal((await b('auth/register',{email,code})).status,400);
  const result={kind:'single',inputA:{date:'1995-08-16',calendar:'solar',hour:14,minute:30,city:'上海市'},vault:true};
  const u=(await a('auth/register',{email,code,result})).data.user;
  assert.equal(u.recentCharts.length,1);
  assert.equal(u.savedProfiles.length,1);
  await a('member/profiles/'+u.savedProfiles[0].id,{label:'Edited',note:'Keep',isSelf:true},'PUT');
  const saved=(await a('member/charts',result)).data.user.savedProfiles;
  assert.equal(saved.length,1);
  assert.equal(saved[0].note,'Keep');
  assert.equal(saved[0].label,'Edited');
  assert.equal(saved[0].isSelf,true);
  assert.equal((await a('auth/register',{email,code})).status,400);
  assert.equal((await a('auth/me')).data.user.id,u.id);
  const other=(await b('auth/register/code',{email})).data.testCode;
  const v=(await b('auth/register',{email,code:other})).data.user;
  assert.notEqual(v.id,u.id);
  assert.equal(v.recentCharts.length,0);
  await a('auth/logout',{});
  assert.equal((await a('auth/me')).data.user,null);
  const again=(await a('auth/register/code',{email})).data.testCode;
  assert.equal((await a('auth/register',{email,code:again})).data.user.savedProfiles.length,1);
  assert.equal((await a('member/charts/'+u.recentCharts[0].id,undefined,'DELETE')).data.user.recentCharts.length,0);
});

test('configured mail never returns the code, Google state is single use',async t=>{
  const a=setup()({RESEND_API_KEY:'test',MEMBER_EMAIL_FROM:'test@example.org',GOOGLE_CLIENT_ID:'test',GOOGLE_CLIENT_SECRET:'test',APP_URL:origin});
  let code='';
  t.mock.method(globalThis,'fetch',async (url:string,init:RequestInit)=>{
    if (url==='https://api.resend.com/emails') {code=JSON.parse(String(init.body)).text.match(/\d{6}/)[0];return Response.json({id:'ok'});}
    if (url==='https://oauth2.googleapis.com/token') return Response.json({access_token:'test'});
    if (url==='https://openidconnect.googleapis.com/v1/userinfo') return Response.json({sub:'google',email:'google@example.org',email_verified:true});
    throw Error('Unexpected URL');
  });
  const email='user@example.org';
  assert.equal((await a('auth/providers')).data.testMailbox,false);
  assert.deepEqual((await a('auth/register/code',{email})).data,{ok:true});
  assert.equal((await a('auth/register',{email,code})).data.user.email,email);
  const auth=new URL((await a('auth/google/start?return=/zh-TW',{})).data.url);
  assert.equal(auth.searchParams.get('redirect_uri'),origin+'/api/auth/google/callback');
  const path='auth/google/callback?code=test&state='+auth.searchParams.get('state');
  assert.equal((await a(path)).location,'/zh-TW/me?auth=ok');
  assert.equal((await a(path)).location,'/zh-TW/me?auth_error=state');
  assert.equal((await a('auth/me')).data.user.provider,'google');
});

test('LINE preview binds the initiating session, preserves charts and prevents replay', async t=>{
  const make=setup();
  const env={APP_URL:origin,LINE_CHANNEL_ID:'2013382123',LINE_CHANNEL_SECRET:'mock-only',GOOGLE_CLIENT_ID:'mock',GOOGLE_CLIENT_SECRET:'mock'};
  assert.equal((await make()('auth/providers')).data.line,false);
  assert.equal((await make({...env,APP_URL:'https://other.example.org'})('auth/line/start',{})).status,503);
  const a=make(env), b=make(env);
  assert.equal((await a('auth/providers')).data.line,true);
  assert.equal((await a('auth/line/start',{link:true})).status,400);
  t.mock.method(globalThis,'fetch',async (url:string,init:RequestInit)=>{
    if (url==='https://api.line.me/oauth2/v2.1/token') {
      const body=init.body as URLSearchParams;
      assert.ok(body.get('code_verifier'));
      return Response.json({access_token:body.get('code')});
    }
    if (url==='https://api.line.me/v2/profile') return Response.json({userId:(init.headers as Record<string,string>).Authorization.slice(7),displayName:'Test'});
    throw Error('Unexpected provider');
  });
  const email='preview@tokineko.invalid';
  const code=(await a('auth/register/code',{email})).data.testCode;
  const result={kind:'single',inputA:{date:'1995-08-16',calendar:'solar',hour:14,minute:30,city:'上海市'},vault:true};
  const original=(await a('auth/register',{email,code,result})).data.user;
  async function start(client:typeof a,link=false,id='lineA') {
    const url=new URL((await client('auth/line/start?return=/zh-TW/me',{link})).data.url);
    assert.equal(url.origin,'https://access.line.me');
    assert.equal(url.searchParams.get('scope'),'profile');
    assert.equal(url.searchParams.get('redirect_uri'),origin+'/api/auth/line/callback');
    assert.equal(url.href.includes(env.LINE_CHANNEL_SECRET),false);
    return 'auth/line/callback?code='+id+'&state='+url.searchParams.get('state');
  }
  const path=await start(a,true);
  assert.match((await b(path)).location!,/auth_error=state/);
  assert.match((await a(path)).location!,/auth=line_linked/);
  assert.match((await a(path)).location!,/auth_error=state/);
  assert.match((await a(await start(a,true,'lineB'))).location!,/auth_error=line_link/);
  assert.match((await b((await start(b)).replace('line','google'))).location!,/auth_error=state/);
  assert.match((await b(await start(b))).location!,/auth=ok/);
  const u=(await b('auth/me')).data.user;
  assert.equal(u.id,original.id);
  assert.equal(u.savedProfiles.length,1);
  assert.equal(u.recentCharts.length,1);
  assert.equal(u.lineLinked,true);
  const c=make(env);
  assert.match((await c(await start(c,false,'lineC'))).location!,/auth=ok/);
  assert.equal((await c('auth/me')).data.user.email,null);
});

test('preview serves public articles only and never dispatches bookings',async t=>{
  const api=setup()();
  const network=t.mock.method(globalThis,'fetch',()=>{throw Error('unexpected outbound request');});
  const {articles}= (await api('articles')).data;
  assert.equal(articles.length,21);
  assert.equal(new Set(articles.map((a:any)=>a.slug)).size,articles.length);
  for(const lang of ['zh-CN','zh-TW','ja-JP']) {
    const posts = articles.filter((a:any)=>a.lang===lang && /^(read-a-rare-card|partner-deadline|chart-journal)-/.test(a.slug));
    assert.equal(posts.length,3);
    assert.ok(posts.every((a:any)=>a.content.includes('## ') && a.seoDescription && a.keywords.length));
  }
  assert.ok(articles.every((a:any)=>a.status==='published' && a.content && a.slug));
  assert.equal((await api('bookings',{})).status,400);
  const res=await api('bookings',{contactValue:'demo@example.org',serviceType:'compat_deep',contactChannel:'email'});
  assert.equal(res.status,201);
  assert.match(res.data.referenceCode,/^TEST-[A-F0-9]{12}$/);
  assert.equal(network.mock.callCount(),0);
});

test('preview invite requires a member, can be opened, counted, revoked only by owner and expires',async t=>{
  const client=setup(), owner=client(), guest=client();
  const email='preview@tokineko.invalid';
  const body={nickname:'alias',relationType:'business',input:{name:'private',date:'1995-08-16',calendar:'solar',hour:14,minute:30,city:'台北市',regionId:'tw'}};
  assert.equal((await guest('invites',body)).status,401);
  for(const api of [owner,guest]){
    const code=(await api('auth/register/code',{email})).data.testCode;
    await api('auth/register',{email,code});
  }
  const {token,url}= (await owner('invites',body)).data;
  assert.match(token,/^[a-f0-9]{32}$/);
  assert.equal(url,origin+'/c/'+token);
  const path='invites/'+token;
  assert.equal((await guest('member/'+path,undefined,'DELETE')).data.user.invites.total,0);
  const invite=(await guest(path)).data;
  assert.equal(invite.input.name,'alias');
  assert.equal(invite.relationType,'business');
  assert.equal((await guest(path+'/complete',{})).status,200);
  assert.equal((await owner('auth/me')).data.user.invites.completions,1);
  assert.equal((await owner('member/'+path,undefined,'DELETE')).data.user.invites.total,0);
  assert.equal((await guest(path)).status,404);
  const again=(await owner('invites',body)).data.token;
  const later=Date.now()+8*86400000;
  t.mock.method(Date,'now',()=>later);
  assert.equal((await guest('invites/'+again)).status,404);
});

test('preview test code only, separate atomic report and palm quotas',async()=>{
  const api=setup()(), code='V2-PREVIEW';
  assert.equal((await api('unlock/verify',{code:'invalid'})).status,403);
  const redemptions=await Promise.all(Array.from({length:22},()=>api('unlock/verify',{code})));
  assert.equal(redemptions.filter(r=>r.status===200).length,20);
  assert.equal(redemptions.filter(r=>r.status===429).length,2);
  assert.equal((await api('palm/verify-code',{code})).data.remainingUses,5);
  assert.equal((await api('palm/analyze',{code})).status,400);
  assert.equal((await api('palm/analyze',{code,imageBase64:'A'.repeat(18000),mimeType:'image/jpeg'})).status,503);
  assert.equal((await api('palm/verify-code',{code})).data.remainingUses,5);
});

test('preview palm calls configured provider, rejects non-palms and charges once for a complete report',async t=>{
  const api=setup()({DASHSCOPE_API_KEY:'fake'});
  const body={code:'V2-PREVIEW',imageBase64:'A'.repeat(160),mimeType:'image/jpeg'};
  let valid=false;
  const sections=(names:string[])=>names.map(key=>({key,name:key,note:'demo',reading:'demo'}));
  const network=t.mock.method(globalThis,'fetch',async (url:string, init:RequestInit)=>{
    assert.equal(url,'https://dashscope-intl.aliyuncs.com/compatible-mode/v1/chat/completions');
    assert.equal(new Headers(init.headers).get('Authorization'),'Bearer fake');
    const content=JSON.stringify({isValidPalmPhoto:valid,
      lines:Object.fromEntries(['lifeLine','headLine','heartLine','fateLine'].map(k=>[k,{reading:'demo'}])),
      auxiliaryLines:sections(['venusRing','sunLine','mercuryLine','marriageLine','braceletLine']),
      mounts:sections(['jupiter','saturn','apollo','mercury','venus','luna'])});
    return Response.json({choices:[{message:{content}}]});
  });
  assert.equal((await api('palm/analyze',body)).status,422);
  assert.equal((await api('palm/verify-code',body)).data.remainingUses,5);
  valid=true;
  const res=await api('palm/analyze',body);
  assert.equal(res.status,200);
  assert.equal(res.data.remainingUses,4);
  assert.equal(res.data.report.lines.lifeLine.reading,'demo');
  assert.equal(network.mock.callCount(),2);
});

test('preview uses edge region and signals browser fallback when unknown', async () => {
  for (const [code, lang] of [['jp','ja-JP'],['TW','zh-TW'],['HK','zh-TW'],['MO','zh-TW'],['CN','zh-CN'],['US','zh-CN'],['XX',null],['T1',null],['ZZ',null],['',null]]) {
    const response = await worker.fetch(new Request(origin + '/api/geo-lang',
      {headers:code ? {'cf-ipcountry':code} : {}}), {});
    assert.match(response.headers.get('cache-control')!, /no-store/);
    assert.deepEqual(await response.json(), lang
      ? {country:code!.toUpperCase(),lang,source:'header'}
      : {country:'DEFAULT',lang:'zh-CN',source:'fallback'});
  }
});
