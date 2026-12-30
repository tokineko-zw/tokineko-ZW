import { publicArticle } from '../server/publicArticle.ts';
import {parsePlan, readPlan} from '../server/floorPlan.ts';
import {prepareReading, interpret} from '../server/liuyaoReading.ts';
import { visitorLanguage, unknownLocation } from '../server/visitorLanguage.ts';
import { SEED_ARTICLES } from '../server/seedArticles.ts';
import { services } from './services.mjs';
// Private preview only. No production data, passwords, rewards or purchases.
const DAY = 86400000;
const TEST = 'preview@tokineko.invalid';
const random = () => crypto.randomUUID().replaceAll('-', '');
const hex = bytes => Array.from(new Uint8Array(bytes), n => n.toString(16).padStart(2,'0')).join('');
const digest = async text => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
const text = (v, length = 64) => typeof v === 'string' ? v.trim().slice(0,length) : '';
const validEmail = email => email.length <= 254 && /^[^\s@,<>]+@[^\s@,<>]+\.[^\s@,<>]+$/.test(email);
const iso = time => new Date(time).toISOString();
const base = { threshold:2, maxRewards:3, rebateRatePct:20, chartHistoryDays:7 };

function input(raw) {
  if (!raw || !/^\d{4}-\d\d-\d\d$/.test(raw.date) || !['solar','lunar'].includes(raw.calendar)
    || !Number.isInteger(raw.hour) || raw.hour < 0 || raw.hour > 23 || !Number.isInteger(raw.minute)
    || raw.minute < 0 || raw.minute > 59 || !text(raw.city)) return null;
  return {
    date: raw.date, calendar:raw.calendar, hour:raw.hour, minute:raw.minute,
    name:text(raw.name,24), regionId:text(raw.regionId,24), city:text(raw.city),
    gender:raw.gender==='male'?'male':'female', unknownTime:raw.unknownTime===true,
    isLeapMonth:raw.isLeapMonth===true, occurrence:raw.occurrence==='later'?'later':raw.occurrence==='earlier'?'earlier':undefined,
    lateZiRule:raw.lateZiRule==='forward'?'forward':'current', ziweiSchool:raw.ziweiSchool==='zhongzhou'?'zhongzhou':'default',
    leapMonthRule:raw.leapMonthRule==='prev'?'prev':'split15', applyChinaDst:typeof raw.applyChinaDst==='boolean'?raw.applyChinaDst:undefined,
  };
}

async function api(req, env, url) {
  const now = Date.now(), path = url.pathname, method = req.method;
  const sql = (q,...args) => env.DB.prepare(q).bind(...args);
  const first = (q,...args) => sql(q,...args).first();
  const run = (q,...args) => sql(q,...args).run();
  const headers = new Headers({'cache-control':'private, no-store','referrer-policy':'no-referrer'});
  const json = (data,status=200) => Response.json(data,{status,headers});
  const fail = (error,status=400) => json({error},status);
  const cookie = name => (req.headers.get('Cookie')||'').split(/;\s*/).find(v=>v.startsWith('__Host-tk-'+name+'='))?.split('=')[1] || '';
  const set = (name,id,seconds=604800) => headers.append('Set-Cookie','__Host-tk-'+name+'='+id+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+seconds);
  const mail = !!(env.RESEND_API_KEY?.trim() && env.MEMBER_EMAIL_FROM?.trim());
  const google = !!(env.GOOGLE_CLIENT_ID?.trim() && env.GOOGLE_CLIENT_SECRET?.trim() && env.APP_URL === url.origin);
  const line = env.APP_URL === url.origin && env.LINE_CHANNEL_ID?.trim() === '2013382123' && !!env.LINE_CHANNEL_SECRET?.trim();
  const test = !mail;
  if (method==='GET' && path==='/api/auth/providers') return json({...base, email:true,emailRegistration:true,google,line,preview:true,testMailbox:test,palmReady:!!env.DASHSCOPE_API_KEY?.trim()});
  if (path==='/api/geo-lang') {
    return json(visitorLanguage('header', req.cf?.country, req.headers.get('cf-ipcountry'),
      req.headers.get('x-vercel-ip-country'), req.headers.get('x-appengine-country'),
      req.headers.get('x-country-code')) ?? unknownLocation);
  }
  if (path==='/api/links') return json({});
  if (path==='/api/articles' && method==='GET') {
    return json({articles:SEED_ARTICLES.filter(article=>article.status==='published').map(publicArticle)
      .sort((a,b)=>b.createdAt.localeCompare(a.createdAt))});
  }
  let body={};
  if (method!=='GET') {
    if (req.headers.get('Origin')!==url.origin || !req.headers.get('Content-Type')?.startsWith('application/json')) return fail('INVALID_REQUEST',403);
    const limit=path==='/api/palm/analyze' ? 6*1024*1024 : path==='/api/member/floor-plan' ? 950000 : 16384;
    if (Number(req.headers.get('Content-Length'))>limit) return fail('INVALID_INPUT',413);
    const raw=await req.text();
    if (raw.length>limit) return fail('INVALID_INPUT',413);
    try { body=JSON.parse(raw||'{}'); } catch { return fail('INVALID_INPUT'); }
    if (!body || typeof body!=='object') return fail('INVALID_INPUT');
  }
  const put = (key,value,ttl) => run('INSERT OR REPLACE INTO preview_state(key,value,expires) VALUES(?,?,?)',key,value,now+ttl);
  const sessionKey = 'session:'+await digest(cookie('session'));
  const current = cookie('session') && await first('SELECT u.* FROM preview_users u JOIN preview_state s ON u.id=s.value WHERE s.key=? AND s.expires>? AND u.expires>?',sessionKey,now,now);
  if (method==='GET' && path==='/api/floor-plan/status') return json({available:!!env.DASHSCOPE_API_KEY?.trim()});
  if (method==='POST' && path==='/api/member/floor-plan') {
    if (!current) return fail('LOGIN_REQUIRED',401);
    const plan=parsePlan(body);
    if (!plan) return fail('INVALID_INPUT');
    const apiKey=env.DASHSCOPE_API_KEY?.trim();
    if (!apiKey) return fail('AI_UNAVAILABLE',503);
    const ticket=await first('INSERT INTO preview_state(key,value,expires) VALUES(?,?,?) ON CONFLICT(key) DO UPDATE SET expires=excluded.expires WHERE preview_state.expires<=? RETURNING key','floor:'+plan.action+':'+current.id,'1',now+20000,now);
    if (!ticket) return fail('RATE_LIMIT',429);
    try {
      return json(await readPlan(plan,env.QWEN_VISION_MODEL?.trim()||'qwen-vl-max',apiKey));
    } catch {return fail('AI_FAILED',502);}
  }
  if (method==='POST' && path==='/api/member/liuyao') {
    if (!current) return fail('LOGIN_REQUIRED',401);
    const reading=prepareReading(body);
    if (!reading) return fail('INVALID_INPUT');
    const apiKey=env.DASHSCOPE_API_KEY?.trim();
    if (body.action==='evidence') return json({...reading.evidence,available:!!apiKey});
    if (body.action!=='interpret') return fail('INVALID_ACTION');
    if (!apiKey) return fail('AI_UNAVAILABLE',503);
    const key='liuyao:'+current.id;
    const ticket=await first('INSERT INTO preview_state(key,value,expires) VALUES(?,?,?) ON CONFLICT(key) DO UPDATE SET expires=excluded.expires WHERE preview_state.expires<=? RETURNING key',key,'1',now+10000,now);
    if (!ticket) return fail('RATE_LIMIT',429);
    try {
      return json({report:await interpret(reading,{apiKey,model:env.QWEN_MODEL?.trim()||'qwen-plus'})});
    } catch {return fail('AI_FAILED',502);}
  }
  async function profile(u) {
    if (!u) return json({user:null});
    const {results} = await sql('SELECT kind, body FROM preview_records WHERE owner=? AND expires>? ORDER BY updated DESC',u.id,now).all();
    const list = kind => results.filter(r=>r.kind===kind).map(r=>JSON.parse(r.body));
    const recentCharts = list('charts');
    const invites=list('invite');
    return json({user:{id:u.id,email:u.email.endsWith('@line.invalid')?null:u.email.endsWith('.invalid')?TEST:u.email,displayName:u.name,createdAt:iso(u.created),
      provider:u.google_id?'google':u.line_id?'line':'email',lineLinked:!!u.line_id,googleLinked:!!u.google_id,avatarUrl:null,chartDone:!!recentCharts.length,
      payoutMethod:null,payoutAccount:null,recentCharts,savedProfiles:list('profiles'),
      invites:{total:invites.length,completions:invites.reduce((n,i)=>n+i.completions,0),
        items:invites.map(({token,displayName,relationType,createdAt,expiresAt})=>({token,displayName,relationType,createdAt,expiresAt}))},rebates:{ratePct:20,totalCount:0,pendingCount:0,settledCount:0,items:[]},
      referral:{code:'',link:'',masterShareLink:'',threshold:2,maxRewards:3,qualified:0,pending:0,progress:0,rewards:[]}}});
  }
  async function store(u,kind,id,data) {
    const until = Math.min(u.expires,now+7*DAY);
    const item = {...data,id,createdAt:iso(now),...(kind==='charts'?{expiresAt:iso(until)}:{updatedAt:iso(now)})};
    await env.DB.batch([
      sql('INSERT OR REPLACE INTO preview_records(owner,kind,id,body,updated,expires) VALUES(?,?,?,?,?,?)',u.id,kind,id,JSON.stringify(item),now,until),
      sql('DELETE FROM preview_records WHERE owner=? AND kind=? AND id NOT IN (SELECT id FROM preview_records WHERE owner=? AND kind=? ORDER BY updated DESC LIMIT 30)',u.id,kind,u.id,kind)
    ]);
  }
  async function save(u,draft) {
    const inputA=input(draft?.inputA), pair=draft?.kind==='compat', inputB=pair?input(draft.inputB):undefined;
    if (!inputA || (pair&&!inputB)) return false;
    const relationType=pair?text(draft.relationType,24):undefined;
    const id=await digest(JSON.stringify([u.id,inputA,inputB,relationType]));
    await store(u,'charts',id,{inputA,inputB,kind:pair?'compat':'single',relationType,title:text(draft.title,120),subtitle:text(draft.subtitle,200),score:pair&&Number.isFinite(draft.score)?draft.score:undefined});
    // Saving the same birth data again must not reset an edited profile.
    if (draft.vault && !pair && !await first("SELECT id FROM preview_records WHERE owner=? AND kind='profiles' AND id=?",u.id,id)) {
      await store(u,'profiles',id,{input:inputA,label:inputA.name||inputA.date,relationTag:'other',isSelf:false,note:''});
    }
    return true;
  }
  async function login(u,draft) {
    if (draft && !await save(u,draft)) return false;
    const token=random();
    if (current) await run('DELETE FROM preview_state WHERE key=?',sessionKey);
    await put('session:'+await digest(token),u.id,u.expires-now);
    set('session',token,Math.floor((u.expires-now)/1000));
    return true;
  }
  if (path==='/api/auth/me' && method==='GET') return profile(current);
  if (path==='/api/auth/logout' && method==='POST') {
    await run('DELETE FROM preview_state WHERE key=?',sessionKey);
    set('session','',0);
    return json({ok:true});
  }
  if (path.startsWith('/api/auth/')) {
    await env.DB.batch([sql('DELETE FROM preview_state WHERE expires<=?',now),sql('DELETE FROM preview_users WHERE expires<=?',now)]);
  }
  if (method==='POST' && ['/api/auth/register/code','/api/auth/register'].includes(path)) {
    let address=text(body.email,255).toLowerCase();
    if (test) {
      if (address!==TEST) return fail('MAIL_UNAVAILABLE',503);
      let device=cookie('test');
      if (!device) {device=random();set('test',device);}
      address=(await digest(device))+'@tokineko.invalid';
    } else if (!validEmail(address) || address.endsWith('.invalid')) return fail('INVALID_EMAIL');
    const key='code:'+await digest(address);
    if (path.endsWith('/code')) {
      const recent=await first('SELECT expires FROM preview_state WHERE key=?',key);
      if (recent && recent.expires>now+540000) return fail('TOO_MANY_ATTEMPTS',429);
      const quota=await first('INSERT INTO preview_state(key,value,expires,attempts) VALUES(?,?,?,1) ON CONFLICT(key) DO UPDATE SET attempts=attempts+1 RETURNING attempts','mail:'+Math.floor(now/3600000),'',now+3600000);
      if (quota.attempts>30) return fail('TOO_MANY_ATTEMPTS',429);
      const code=String(crypto.getRandomValues(new Uint32Array(1))[0]%1000000).padStart(6,'0');
      const nonce=random();
      const inserted=await first('INSERT INTO preview_state(key,value,expires) VALUES(?,?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value,expires=excluded.expires,attempts=0 WHERE preview_state.expires<=? RETURNING key',key,await digest(nonce+code),now+600000,now+540000);
      if (!inserted) return fail('TOO_MANY_ATTEMPTS',429);
      if (!test) {
        const response=await fetch('https://api.resend.com/emails',{method:'POST',signal:AbortSignal.timeout(8000),
          headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json'},
          body:JSON.stringify({from:env.MEMBER_EMAIL_FROM,to:[address],subject:'TOKINEKO · 驗證碼 / Verification code',text:'TOKINEKO '+code+' · 10 分鐘內有效。請勿轉發。'})}).catch(()=>null);
        if (!response?.ok) {await run('DELETE FROM preview_state WHERE key=?',key);return fail('MAIL_UNAVAILABLE',503);}
      }
      set('challenge',nonce,600);
      return json(test?{testCode:code}:{ok:true});
    }
    const nonce=cookie('challenge');
    if (!nonce || !/^\d{6}$/.test(body.code)) return fail('INVALID_CODE');
    const attempt=await first('UPDATE preview_state SET attempts=attempts+1 WHERE key=? AND expires>? AND attempts<5 RETURNING attempts',key,now);
    if (!attempt || !await first('DELETE FROM preview_state WHERE key=? AND value=? AND expires>? RETURNING key',key,await digest(nonce+body.code),now)) return fail('INVALID_CODE');
    set('challenge','',0);
    const existing=await first('SELECT * FROM preview_users WHERE email=?',address);
    const user=existing || await first('INSERT INTO preview_users(id,email,name,created,expires) VALUES(?,?,?,?,?) RETURNING *',random(),address,text(body.displayName,24)|| (test?'測試會員':address.split('@')[0]),now,now+7*DAY);
    if (!await login(user,body.result)) return fail('INVALID_INPUT');
    return profile(user);
  }
  const oauth = path.match(/^\/api\/auth\/(google|line)\/(start|callback)$/);
  if (oauth) {
    const provider=oauth[1], useLine=provider==='line';
    if (!(useLine ? line : google)) return fail('OAUTH_UNAVAILABLE',503);
    const redirect_uri=env.APP_URL+'/api/auth/'+provider+'/callback';
    const client_id=(useLine ? env.LINE_CHANNEL_ID : env.GOOGLE_CLIENT_ID).trim();
    const client_secret=(useLine ? env.LINE_CHANNEL_SECRET : env.GOOGLE_CLIENT_SECRET).trim();
    if (path.endsWith('/start') && method==='POST') {
      if (body.link && (!current || body.result || (!useLine && current.email.endsWith('.invalid')))) return fail('LOGIN_REQUIRED');
      const state=random(), nonce=random(), verifier=random()+random();
      const ret=url.searchParams.get('return')||'/';
      const lang=ret.match(/^\/(zh-TW|zh-CN|ja)(?:\/|$)/)?.[1]||'zh-TW';
      await put('oauth:'+await digest(state+nonce),JSON.stringify({provider,verifier,lang,liuyao:/^\/(?:zh-TW\/|zh-CN\/|ja\/)?(?:liuyao|floor-plan)\/?$/.test(ret)?ret:null,link:body.link?current.id:null,result:body.link?null:body.result}),600000);
      set('oauth',nonce,600);
      const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier));
      const code_challenge=btoa(String.fromCharCode(...new Uint8Array(hash))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
      const params=new URLSearchParams({client_id,redirect_uri,response_type:'code',scope:useLine?'profile':'openid email profile',state,code_challenge,code_challenge_method:'S256'});
      if (!useLine) params.set('prompt','select_account');
      if (useLine && env.LINE_OFFER_FRIEND==='true') params.set('bot_prompt','normal');
      const authorize=useLine?'https://access.line.me/oauth2/v2.1/authorize':'https://accounts.google.com/o/oauth2/v2/auth';
      return json({url:authorize+'?'+params});
    }
    if (path.endsWith('/callback') && method==='GET') {
      const state=url.searchParams.get('state'), code=url.searchParams.get('code');
      const record=await first('DELETE FROM preview_state WHERE key=? AND expires>? RETURNING value','oauth:'+await digest(state+cookie('oauth')),now);
      set('oauth','',0);
      const pending=record && JSON.parse(record.value);
      const redirect=query=>{
        headers.set('Location',(pending?.liuyao||'/'+(pending?.lang||'zh-TW')+'/me')+'?'+query);
        return new Response(null,{status:303,headers});
      };
      if (!pending || pending.provider!==provider || !code) return redirect('auth_error=state');
      try {
        const token=await fetch(useLine?'https://api.line.me/oauth2/v2.1/token':'https://oauth2.googleapis.com/token',{method:'POST',signal:AbortSignal.timeout(8000),body:new URLSearchParams({
          client_id,client_secret,redirect_uri,code,grant_type:'authorization_code',code_verifier:pending.verifier
        })});
        const access=token.ok && (await token.json()).access_token;
        if (!access) return redirect('auth_error=oauth');
        const info=await fetch(useLine?'https://api.line.me/v2/profile':'https://openidconnect.googleapis.com/v1/userinfo',{signal:AbortSignal.timeout(8000),headers:{Authorization:'Bearer '+access}});
        const data=info.ok && await info.json();
        const external=useLine?data.userId:data.sub;
        if (typeof external!=='string' || !external.trim()) return redirect('auth_error=oauth');
        const email=text(data.email,255).toLowerCase();
        if (!useLine && (data.email_verified!==true || !validEmail(email) || email.endsWith('.invalid'))) return redirect('auth_error=oauth');
        const column=useLine?'line_id':'google_id';
        const identity=useLine?await digest(external):external;
        let user=await first('SELECT * FROM preview_users WHERE '+column+'=?',identity);
        if (pending.link) {
          const failure=useLine?'auth_error=line_link':'auth_error=link';
          if (user || !current || current.id!==pending.link || (!useLine && current.email!==email) || current[column]) return redirect(failure);
          const linked=await first('UPDATE preview_users SET '+column+'=? WHERE id=? AND '+column+' IS NULL RETURNING id',identity,current.id);
          if (!linked) return redirect(failure);
          return redirect(useLine?'auth=line_linked':'auth=linked');
        }
        if (!user) {
          if (!useLine && await first('SELECT id FROM preview_users WHERE email=?',email)) return redirect('auth_error=existing');
          const name=useLine?text(data.displayName,24)||'LINE':text(data.name,24)||'Google';
          user=await first('INSERT INTO preview_users(id,email,name,'+column+',created,expires) VALUES(?,?,?,?,?,?) RETURNING *',random(),useLine?random()+'@line.invalid':email,name,identity,now,now+7*DAY);
        }
        if (!await login(user,pending.result)) return redirect('auth_error=invalid');
        return redirect(pending.result?'auth=saved':'auth=ok');
      } catch {return redirect('auth_error=oauth');}
    }
  }
  const response=await services({env,url,path,method,body,current,now,sql,first,run,json,fail,profile,random,input,text,iso});
  if (response) return response;
  if (!current) return fail('LOGIN_REQUIRED',401);
  if (path==='/api/member/chart-complete' && method==='POST') return profile(current);
  const match=path.match(/^\/api\/member\/(charts|profiles)(?:\/([a-f0-9]+))?$/);
  if (!match) return fail('UNAVAILABLE',503);
  const [,kind,id]=match;
  if (id && method==='DELETE') {
    await run('DELETE FROM preview_records WHERE owner=? AND kind=? AND id=?',current.id,kind,id);
  } else if (!id && kind==='charts' && method==='POST') {
    if (!await save(current,body)) return fail('INVALID_INPUT');
  } else if (kind==='profiles' && ((!id && method==='POST') || (id && method==='PUT'))) {
    const old=id && await first('SELECT body FROM preview_records WHERE owner=? AND kind=? AND id=?',current.id,kind,id);
    if (id && !old) return fail('NOT_FOUND',404);
    const item={...(old?JSON.parse(old.body):{}),...body};
    const birth=input(item.input);
    if (!birth) return fail('INVALID_INPUT');
    await store(current,kind,id||random(),{input:birth,label:text(item.label,40)||birth.date,relationTag:text(item.relationTag,16)||'other',isSelf:!!item.isSelf,note:text(item.note,240)});
  } else return fail('INVALID_INPUT');
  return profile(current);
}

export default {
  async fetch(req,env) {
    const url=new URL(req.url);
    if (req.method==='GET' && /^\/c\/[a-f0-9]{32}\/?$/.test(url.pathname)) {
      const page=await env.ASSETS.fetch(new URL('/',url).href);
      const headers=new Headers(page.headers);
      headers.set('Referrer-Policy','no-referrer');
      headers.set('Cache-Control','private, no-store');
      return new Response(page.body,{status:page.status,headers});
    }
    if (!url.pathname.startsWith('/api/')) return env.ASSETS?.fetch(req) ?? new Response('Not found',{status:404});
    try { return await api(req,env,url); }
    catch {return Response.json({error:'UNAVAILABLE'},{status:503,headers:{'cache-control':'no-store'}});}
  }
};
