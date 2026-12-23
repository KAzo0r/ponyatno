// Runs against this installation's PostgreSQL but rolls back every database write.
// Exercises storage only: key markers stay in the test process and NO provider is called.
require('reflect-metadata');
const assert=require('node:assert/strict'),{test}=require('node:test');
const {createHash,randomUUID}=require('node:crypto'),{PrismaClient}=require('@prisma/client');
const {AiSettingsService}=require('../dist/ai-settings.module');
test('AI routing settings, approved provider gating, quota boundary, cache privacy/expiry and no stored error bodies', async()=>{
 const db=new PrismaClient(), rollback=new Error('QA_ROLLBACK_ONLY');
 const prevKey=process.env.GROQ_API_KEY, prevFlag=process.env.GROQ_FREE_PLAN_CONFIRMED;
 const model='openai/gpt-oss-120b',provider='groq', date=new Date().toISOString().slice(0,10);
 try{
  await db.$transaction(async tx=>{
   const settings=new AiSettingsService(tx);
   await settings.change({order:['local-primary','local-fallback','openrouter','gemini','groq'],enabled:['groq','local-primary'],cacheEnabled:true});
   assert.deepEqual((await settings.getConfig()).order,['local-primary','local-fallback','openrouter','gemini','groq']);
   await assert.rejects(settings.change({GROQ_API_KEY:'should-never-be-accepted'}));
   await assert.rejects(settings.change({order:['groq','groq','openrouter']}));
   process.env.GROQ_API_KEY='qa-configured-not-a-provider-key';process.env.GROQ_FREE_PLAN_CONFIRMED='false';
   assert.equal(await settings.reserve(provider,model),false);process.env.GROQ_FREE_PLAN_CONFIRMED='true';
   assert.equal(await settings.reserve(provider,'paid/another-model'),false);
   await tx.aiUsage.upsert({where:{day_provider:{day:date,provider}},create:{day:date,provider,model,attempts:89},update:{attempts:89,success:0,failure:0,rateLimited:0,cacheHits:0}});
   assert.equal(await settings.reserve(provider,model),true);assert.equal(await settings.reserve(provider,model),false);
   await settings.record(provider,model,'success');await settings.record(provider,model,'failure','opaque body with a private student name');await settings.record(provider,model,'rate_limited');
      await assert.rejects(settings.change({enabled:['gemini']}));
   assert.equal(await settings.reserve('openrouter','openrouter/free'),false);
   assert.equal(await settings.reserve('gemini','gemini-3.5-flash-lite'),false);
   const localModel=process.env.LOCAL_LLM_PRIMARY_MODEL||'qwen3-4b';
   const url=process.env.LOCAL_LLM_PRIMARY_URL;
   try {
    process.env.LOCAL_LLM_PRIMARY_URL='http://example.com/v1';
    assert.equal(await settings.reserve('local-primary',localModel),false);
    process.env.LOCAL_LLM_PRIMARY_URL='http://127.0.0.1:4341/v1';
    assert.equal(await settings.reserve('local-primary',localModel),true);
    assert.equal((await settings.inspect()).providers.find(x=>x.id==='local-primary').appDailyLimit,null);
   }finally{if(url===undefined)delete process.env.LOCAL_LLM_PRIMARY_URL;else process.env.LOCAL_LLM_PRIMARY_URL=url;}
   const key=createHash('sha256').update(randomUUID()).digest('hex');
   await settings.cachePut(key,{title:'Доли',sourceText:'private input'},provider,model);assert.equal(await settings.cacheGet(key),null);
   await settings.cachePut(key,{title:'Доли',steps:['Раздели целое поровну.']},provider,model);
   const hit=await settings.cacheGet(key);assert.equal(hit.data.title,'Доли');await settings.cacheHit(hit.provider,hit.model);
   const snapshot=await settings.inspect(), gem=snapshot.providers.find(x=>x.id===provider);
   assert.deepEqual([gem.usage.attempts,gem.usage.success,gem.usage.failure,gem.usage.rateLimited,gem.usage.cacheHits],[90,1,1,1,1]);
   assert.equal(gem.usage.lastErrorCode,'RATE_LIMITED');assert.ok(!JSON.stringify(snapshot).includes('qa-configured-not-a-provider-key'));assert.ok(!JSON.stringify(snapshot).includes('private student'));
   await settings.change({cacheEnabled:false});assert.equal(await settings.cacheGet(key),null);
   await settings.change({cacheEnabled:true});await tx.aiCache.update({where:{key},data:{expiresAt:new Date(Date.now()-1000)}});assert.equal(await settings.cacheGet(key),null);
   throw rollback;
  },{timeout:15000});
 }catch(e){if(e!==rollback)throw e;}
 finally{if(prevKey===undefined)delete process.env.GROQ_API_KEY;else process.env.GROQ_API_KEY=prevKey;if(prevFlag===undefined)delete process.env.GROQ_FREE_PLAN_CONFIRMED;else process.env.GROQ_FREE_PLAN_CONFIRMED=prevFlag;await db.$disconnect();}
});