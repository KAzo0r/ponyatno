import {BadRequestException,Body,Controller,Get,Injectable,Module,Patch,UseGuards} from '@nestjs/common';
import {Prisma} from '@prisma/client';
import {AuthModule,AuthGuard,AdminGuard,PrismaService} from './auth.module';

const IDS=['local-primary','local-fallback','groq','gemini','openrouter'] as const;
type Provider=typeof IDS[number];
const freeProviders:Provider[]=['local-primary','local-fallback','groq'];
type Meta={model:string,key?:string,confirm?:string,cap:number|null,local?:boolean,urlEnv?:string,exactUrl?:string,blockedReason?:string};
const localName=(env:string,fallback:string)=>{const v=process.env[env]?.trim()||fallback;return /^[a-zA-Z0-9_.:/-]{1,100}$/.test(v)?v:fallback;};
const META:Record<Provider,Meta>={
 'local-primary':{get model(){return localName('LOCAL_LLM_PRIMARY_MODEL','qwen3-4b')},urlEnv:'LOCAL_LLM_PRIMARY_URL',exactUrl:'http://127.0.0.1:4341/v1',local:true,cap:null},
 'local-fallback':{get model(){return localName('LOCAL_LLM_FALLBACK_MODEL','qwen3-1.7b')},urlEnv:'LOCAL_LLM_FALLBACK_URL',exactUrl:'http://127.0.0.1:4342/v1',local:true,cap:null},
 groq:{model:'openai/gpt-oss-120b',key:'GROQ_API_KEY',confirm:'GROQ_FREE_PLAN_CONFIRMED',cap:90},
 gemini:{model:'gemini-3.5-flash-lite',key:'GEMINI_API_KEY',confirm:'GEMINI_FREE_PLAN_CONFIRMED',cap:30,blockedReason:'Сервис не используется в приложении, адресованном школьникам.'},
 openrouter:{model:'openrouter/free',key:'OPENROUTER_API_KEY',cap:45,blockedReason:'Возрастные условия и состав моделей не подходят для школьного режима.'}
};
type Config={order:Provider[];enabled:Provider[];cacheEnabled:boolean};
const defaults:Config={order:[...IDS],enabled:[...freeProviders],cacheEnabled:true};
const singleton='local',cacheTime=24*3600_000;
const day=()=>new Date().toISOString().slice(0,10);
const validProvider=(p:string):p is Provider=>(IDS as readonly string[]).includes(p);
const validPair=(p:string,m:string):p is Provider=>validProvider(p)&&!META[p].blockedReason&&META[p].model===m;
const hasKey=(id:Provider)=>{const meta=META[id];return meta.local?Boolean(meta.exactUrl && process.env[meta.urlEnv!]?.trim().replace(/\/$/,'')===meta.exactUrl):Boolean(meta.key&&process.env[meta.key]?.trim());};
const plan=(id:Provider)=>!META[id].blockedReason&&(!META[id].confirm||process.env[META[id].confirm!]==='true');
function reject(msg='Недопустимый параметр настроек ИИ.'):never{throw new BadRequestException(msg);}
function names(value:unknown,full:boolean):Provider[]{
 if(!Array.isArray(value)||value.length>IDS.length||full&&value.length!==IDS.length||new Set(value).size!==value.length||value.some(k=>typeof k!=='string'||!validProvider(k)))return reject();
 if(!full&&value.some(k=>META[k as Provider].blockedReason))return reject('Этот сервис заблокирован для школьного режима.');return [...value] as Provider[];
}
function safeCode(v:string|undefined):string{
 const c=String(v||'').toUpperCase();
 if(/^HTTP_[1-5]\d\d$/.test(c)||['TIMEOUT','NETWORK','INVALID_RESPONSE','UNAVAILABLE','AUTH','PROVIDER_ERROR','RATE_LIMITED','BAD_REQUEST','CONFIGURATION','UNSUPPORTED_MODEL','INVALID_JSON','EMPTY_RESPONSE','SCHEMA','QUOTA'].includes(c))return c;
 return 'PROVIDER_ERROR';
}
const zero={attempts:0,success:0,failure:0,rateLimited:0,cacheHits:0,lastErrorCode:null,lastErrorAt:null,lastSuccessAt:null};
function configFrom(row:{order:Prisma.JsonValue;enabled:Prisma.JsonValue;cacheEnabled:boolean}):Config{
 return {order:names(row.order,true),enabled:names(row.enabled,false),cacheEnabled:row.cacheEnabled};
}

@Injectable()export class AiSettingsService{
 constructor(private db:PrismaService){}
 private async settings(){
  await this.db.aiSettings.createMany({data:[{id:singleton,...defaults}],skipDuplicates:true});
  return this.db.aiSettings.findUniqueOrThrow({where:{id:singleton}});
 }
 async getConfig():Promise<Config>{return configFrom(await this.settings());}
 async reserve(provider:string,model:string):Promise<boolean>{
  if(!validPair(provider,model)||!hasKey(provider)||!plan(provider))return false;
  const cfg=await this.getConfig();if(!cfg.enabled.includes(provider))return false;
  const d=day();
  // Every outbound attempt is counted, including failures. The guarded UPDATE is atomic across processes.
  await this.db.aiUsage.createMany({data:[{day:d,provider,model}],skipDuplicates:true});
  const cap=META[provider].cap;const updated=await this.db.aiUsage.updateMany({where:{day:d,provider,...(cap===null?{}:{attempts:{lt:cap}})},data:{attempts:{increment:1},model}});
  return updated.count===1;
 }
 async record(provider:string,model:string,outcome:'success'|'failure'|'rate_limited',code?:string):Promise<void>{
  if(!validPair(provider,model)||!['success','failure','rate_limited'].includes(outcome))return;
  const d=day(), now=new Date(),ok=outcome==='success',limited=outcome==='rate_limited';
  const stamps=ok?{lastSuccessAt:now}:{lastErrorAt:now,lastErrorCode:limited?'RATE_LIMITED':safeCode(code)};
  const add=ok?{success:{increment:1}}:limited?{rateLimited:{increment:1}}:{failure:{increment:1}};
  await this.db.aiUsage.upsert({where:{day_provider:{day:d,provider}},create:{day:d,provider,model,success:ok?1:0,failure:!ok&&!limited?1:0,rateLimited:limited?1:0,...stamps},update:{...stamps,...add}});
 }
 async cacheGet(key:string):Promise<{data:Prisma.JsonValue,provider:string,model:string}|null>{
  if(!/^[a-f0-9]{64}$/.test(key)||!(await this.getConfig()).cacheEnabled)return null;
  const r=await this.db.aiCache.findUnique({where:{key}});
  if(!r||r.expiresAt<=new Date()){if(r)await this.db.aiCache.deleteMany({where:{key,expiresAt:{lte:new Date()}}});return null;}
  if(!validPair(r.provider,r.model))return null;
  await this.db.aiCache.updateMany({where:{key,expiresAt:{gt:new Date()}},data:{hits:{increment:1}}});
  return {data:r.data,provider:r.provider,model:r.model};
 }
 async cachePut(key:string,data:unknown,provider:string,model:string):Promise<void>{
  if(!validPair(provider,model)||!/^[a-f0-9]{64}$/.test(key)||!data||typeof data!=='object'||Array.isArray(data))return;
  if(!(await this.getConfig()).cacheEnabled)return;
  // Only bounded structured lesson results; never accept keys for source questions, images, credentials or transport dumps.
  const forbidden=new Set(['photo','image','imageurl','sourceimage','rawprompt','prompttext','sourceprompt','sourcetext','rawtext','photodata','apikey','authorization','rawresponse','email','userid','accountid','requestbody','responsebody']);
  let text:string;try{text=JSON.stringify(data,(k,v)=>{if(forbidden.has(k.replace(/[_-]/g,'').toLowerCase())||typeof v==='string'&&v.startsWith('data:image/'))throw new Error('Non-cacheable result');return v});}catch{return;}
  if(Buffer.byteLength(text,'utf8')>100_000)return;
  const normalized=JSON.parse(text) as Prisma.InputJsonValue,expiresAt=new Date(Date.now()+cacheTime);
  await this.db.aiCache.deleteMany({where:{expiresAt:{lte:new Date()}}});
  await this.db.aiCache.upsert({where:{key},create:{key,data:normalized,provider,model,expiresAt},update:{data:normalized,provider,model,expiresAt,hits:0}});
 }
 async cacheHit(provider:string,model:string):Promise<void>{
  if(!validPair(provider,model))return;const d=day();
  await this.db.aiUsage.upsert({where:{day_provider:{day:d,provider}},create:{day:d,provider,model,cacheHits:1},update:{cacheHits:{increment:1}}});
 }
 async inspect(){
  const cfg=await this.getConfig(), d=day();
  const [rows,cacheEntries]=await Promise.all([this.db.aiUsage.findMany({where:{day:d}}),this.db.aiCache.count({where:{expiresAt:{gt:new Date()}}})]);
  return {...cfg,usageDay:d,timeZone:'UTC',cacheEntries,providers:IDS.map(id=>{
   const r=rows.find(x=>x.provider===id),usage=r?{attempts:r.attempts,success:r.success,failure:r.failure,rateLimited:r.rateLimited,cacheHits:r.cacheHits,lastErrorCode:r.lastErrorCode,lastErrorAt:r.lastErrorAt,lastSuccessAt:r.lastSuccessAt}:zero;
   return {id,local:Boolean(META[id].local),blockedReason:META[id].blockedReason||null,model:META[id].model,configured:hasKey(id),freePlanConfirmed:plan(id),appDailyLimit:META[id].cap,usage};
  })};
 }
 async change(v:unknown){
  if(!v||Array.isArray(v)||typeof v!=='object')return reject();
  const x=v as Record<string,unknown>,keys=Object.keys(x);
  if(!keys.length||keys.some(k=>!['order','enabled','cacheEnabled'].includes(k)))return reject();
  const change:Partial<Config>={};
  if('order'in x)change.order=names(x.order,true);if('enabled'in x)change.enabled=names(x.enabled,false);
  if('cacheEnabled'in x){if(typeof x.cacheEnabled!=='boolean')return reject();change.cacheEnabled=x.cacheEnabled;}
  await this.settings();await this.db.aiSettings.update({where:{id:singleton},data:change});
  return this.inspect();
 }
}
@Controller('admin/ai/settings') @UseGuards(AuthGuard,AdminGuard)
class AiSettingsController{
 constructor(private settings:AiSettingsService){}
 @Get() get(){return this.settings.inspect();}
 @Patch() patch(@Body()v:unknown){return this.settings.change(v);}
}
@Module({imports:[AuthModule],providers:[AiSettingsService],exports:[AiSettingsService],controllers:[AiSettingsController]})export class AiSettingsModule{}
