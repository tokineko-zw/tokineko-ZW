// Only mounted by the owner-private preview Worker. No production credentials or records.
import { analyzePalmImage, validatePalmImagePayload } from '../server/palmReadingService.ts';

const day = 86400000;
const choices = ['business','family','friendship','marriage','romantic','situationship'];
const localCode = 'V2-PREVIEW';

export async function services({env,url,path,method,body,current,now,sql,first,run,json,fail,profile,random,input,text,iso}) {
  const post = method === 'POST';
  // Counters expire at UTC midnight. A conditional upsert serializes parallel redeems.
  const quota = async (kind, limit, consume = true) => {
    const epoch = Math.floor(now/day);
    const key = 'quota:'+kind+':'+epoch;
    const row = consume ? await first(
      "INSERT INTO preview_state(key,value,expires,attempts) VALUES(?, '', ?, 1) ON CONFLICT(key) DO UPDATE SET attempts=attempts+1 WHERE attempts<? RETURNING attempts",
      key,(epoch+1)*day,limit
    ) : await first('SELECT attempts FROM preview_state WHERE key=?',key);
    return consume && !row ? -1 : limit-(row?.attempts||0);
  };

  if (post && path==='/api/bookings') {
    const contactValue=text(body.contactValue,80);
    if (contactValue.length<2 || !['line','email','wechat'].includes(body.contactChannel) ||
        !['master_report','annual_consult','rectify_hour','compat_deep'].includes(body.serviceType)) return fail('INVALID_INPUT');
    if (await quota('bookings',30)<0) return fail('TOO_MANY_REQUESTS',429);
    const referenceCode='TEST-'+random().slice(0,12).toUpperCase();
    const item={referenceCode,createdAt:iso(now),name:text(body.name,40),contactChannel:body.contactChannel,
      contactValue,serviceType:body.serviceType,question:text(body.question,800),lang:text(body.lang,8),
      birthInput:input(body.birthInput)};
    await run('DELETE FROM preview_state WHERE expires<=?',now);
    await run('INSERT INTO preview_state(key,value,expires) VALUES(?,?,?)','booking:'+referenceCode,JSON.stringify(item),now+day);
    return json({ok:true,preview:true,referenceCode},201);
  }

  if (post && ['/api/unlock/verify','/api/palm/verify-code','/api/palm/analyze'].includes(path)) {
    if (await quota('attempts',100)<0) return fail('TOO_MANY_REQUESTS',429);
    if (text(body.code).toUpperCase()!==localCode) return fail('請使用私密預覽專用測試碼',403);
    const palm=path.startsWith('/api/palm/');
    const maxUses=palm?5:20;
    const remainingUses=await quota(palm?'palm':'report',maxUses,!palm);
    if (remainingUses<0 || (palm && !remainingUses)) return fail('今日測試次數已用完',429);
    if (path!=='/api/palm/analyze') return json({ok:true,code:localCode,remainingUses,maxUses,preview:true});
    const img=validatePalmImagePayload(body.imageBase64,body.mimeType);
    if ('error' in img) return fail(img.error);
    const apiKey=env.DASHSCOPE_API_KEY?.trim();
    if (!apiKey) return fail('預覽站尚未配置手相 AI，未扣次數。',503);
    if (await quota('inference',10)<0) return fail('今日辨識請求已達上限，未扣次數。',429);
    const lock='palm:busy';
    const nonce=random();
    if (!await first('INSERT INTO preview_state(key,value,expires) VALUES(?,?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value,expires=excluded.expires WHERE expires<=? RETURNING key',
      lock,nonce,now+300000,now)) return fail('分析中，請稍候再試。',409);
    try {
      if (await quota('palm',maxUses,false)<=0) return fail('今日測試次數已用完',429);
      const result=await analyzePalmImage({
        imageBase64:img.base64,mimeType:img.mimeType,handSide:body.handSide==='right'?'right':'left',
        gender:body.gender==='male'?'male':'female',lang:['zh-CN','ja-JP'].includes(body.lang)?body.lang:'zh-TW',
        focusArea:['career','love','turning'].includes(body.focusArea)?body.focusArea:'overall',
      },{apiKey, model:env.QWEN_MODEL?.trim() || 'qwen-vl-max'});
      if (!result.isValidPalmPhoto || !result.report) return fail(result.rejectionReason || '請重新拍攝清晰的手掌。',422);
      const left=await quota('palm',maxUses);
      if (left<0) return fail('今日測試次數已用完',429);
      return json({ok:true,report:result.report,remainingUses:left});
    } catch {return fail('手相辨識暫時無法使用，未扣次數。',502);}
    finally {await run('DELETE FROM preview_state WHERE key=? AND value=?',lock,nonce);}
  }

  if (post && path==='/api/invites') {
    if (!current) return fail('LOGIN_REQUIRED',401);
    const birth=input(body.input);
    if (!birth || !choices.includes(body.relationType)) return fail('INVALID_INPUT');
    const token=random(), expires=Math.min(current.expires,now+7*day);
    const displayName=text(body.nickname,24) || 'A';
    const item={token,displayName,input:{...birth,name:displayName},relationType:body.relationType,
      createdAt:iso(now),expiresAt:iso(expires),completions:0};
    await env.DB.batch([
      sql("INSERT INTO preview_records(owner,kind,id,body,updated,expires) VALUES(?,'invite',?,?,?,?)",
        current.id,token,JSON.stringify(item),now,expires),
      sql("DELETE FROM preview_records WHERE owner=? AND kind='invite' AND id NOT IN (SELECT id FROM preview_records WHERE owner=? AND kind='invite' ORDER BY updated DESC,rowid DESC LIMIT 30)",current.id,current.id)
    ]);
    return json({token,url:url.origin+'/c/'+token,expiresAt:item.expiresAt,referralCode:''},201);
  }
  const remove=path.match(/^\/api\/member\/invites\/([a-f0-9]{32})$/);
  if (remove && method==='DELETE') {
    if (!current) return fail('LOGIN_REQUIRED',401);
    await run("DELETE FROM preview_records WHERE owner=? AND kind='invite' AND id=?",current.id,remove[1]);
    return profile(current);
  }
  const invite=path.match(/^\/api\/invites\/([a-f0-9]{32})(\/complete)?$/);
  if (invite && (invite[2]?post:method==='GET')) {
    const where=" WHERE kind='invite' AND id=? AND expires>?";
    const row=invite[2] ? await first("UPDATE preview_records SET body=json_set(body,'$.completions',json_extract(body,'$.completions')+1)"+where+" RETURNING id",invite[1],now)
      : await first('SELECT body FROM preview_records'+where,invite[1],now);
    if (!row) return fail('INVITE_NOT_FOUND',404);
    if (invite[2]) return json({ok:true});
    const item=JSON.parse(row.body);
    return json({token:item.token,inviterName:item.displayName,input:item.input,relationType:item.relationType,
      referralCode:null,createdAt:item.createdAt});
  }
}
