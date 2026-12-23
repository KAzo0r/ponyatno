/**
 * SQB SAS v2 hosted form. Contract: https://sqb.uz/upload/SASIntegrationInstructions.pdf
 * Steps: diagram p.5, token p.7, claim pp.10–12, notification and statement pp.17–18.
 * The public guide is dated July 2020. It omits the production hosts and is ambiguous
 * about the claim Authorization header and secret_key. Require the bank's merchant-specific
 * choices (no autodetection, demo credentials, or guessed production hostname).
 * This adapter never accepts card details, trusts a return URL, or changes the ledger.
 */
// Structural view of Prisma PaymentOrder: no DB or generated client dependency.
type Order = {provider: string; amount: number; merchantNumber: number; providerTxn?: string|null; providerDoc?: string|null};
type ClaimAuth = 'bearer' | 'raw-access-token';
type Profile = {api:string,form:string,login:string,password:string,auth:ClaimAuth,secret:string|null,zone:string};
type Obj = Record<string,unknown>;
function obj(v:unknown): v is Obj {return !!v && typeof v==='object' && !Array.isArray(v)}
function value(key:string){return (process.env[key]||'').trim()}
function publicSite(s:string):URL|null {
 try {const u=new URL(s);const h=u.hostname.toLowerCase();
 if(u.protocol!=='https:'||u.username||u.password||u.pathname!=='/'||u.search||u.hash||u.port||
 !/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,63}$/.test(h)||
 /(?:^|\.)(?:localhost|local|internal|lan|test|invalid|example|onion|home)$/.test(h))return null;
 return u;}catch{return null}
}
function bank(s:string){const u=publicSite(s);if(!u||!/(?:^|\.)sqb\.uz$/.test(u.hostname)||/(?:^|[.-])(?:test|sandbox|demo|dev|staging)(?:[.-]|$)/i.test(u.hostname))return null;return u.origin}
function cfg():Profile|null{
 if(value('SQB_LIVE_ENABLED')!=='true'||value('SQB_BANK_PROFILE_CONFIRMED')!=='true'||!publicSite(value('PAYMENT_PUBLIC_ORIGIN')))return null;
 const api=bank(value('SQB_API_ORIGIN')),form=bank(value('SQB_FORM_ORIGIN')),login=value('SQB_USERNAME'),password=process.env.SQB_PASSWORD||'';
 const auth=value('SQB_CLAIM_AUTH'),mode=value('SQB_CLAIM_SECRET_MODE'),secret=mode==='in-body'?value('SQB_SECRET_KEY'):null,zone=value('SQB_BANK_TIME_ZONE');
 if(!api||!form||!login||!password||/^demo(?:user)?$/i.test(login)||!['bearer','raw-access-token'].includes(auth)||!['in-body','omitted'].includes(mode)||(mode==='in-body'&&!secret)||!zone)return null;
 try{new Intl.DateTimeFormat('en-GB',{timeZone:zone}).format(0)}catch{return null}
 return {api,form,login,password,auth:auth as ClaimAuth,secret,zone};
}
export function sqbConfigured():boolean{return !!cfg()}
function active():Profile{const c=cfg();if(!c)throw new Error('SQB is not configured');return c}
function digits(v:unknown):string|null {
 if(typeof v==='number')return Number.isSafeInteger(v)&&v>0?String(v):null;
 return typeof v==='string'&&/^[1-9]\d{0,30}$/.test(v)?v:null;
}
function orderData(o:Order){
 const no=digits(o.merchantNumber);if(o.provider!=='sqb'||!no||!Number.isSafeInteger(o.amount)||o.amount<1)throw new Error('Invalid SQB order');
 // PaymentOrder.amount is ALREADY in tiyin, not UZS.
 return {no,amount:o.amount};
}
function timestamp(zone:string){
 const a=new Intl.DateTimeFormat('en-GB',{timeZone:zone,day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(new Date());
 const get=(t:string)=>a.find(p=>p.type===t)?.value||'';
 return get('day')+'-'+get('month')+'-'+get('year')+' '+get('hour')+':'+get('minute')+':'+get('second');
}
async function post(c:Profile,path:string,body:Obj,authorization?:string):Promise<Obj>{
 const headers:Record<string,string>={'Content-Type':'application/json','Accept':'application/json'};if(authorization)headers.Authorization=authorization;
 try{
  const res=await fetch(c.api+path,{method:'POST',redirect:'error',signal:AbortSignal.timeout(9000),headers,body:JSON.stringify(body)});
  if(!res.ok||!res.body)throw Error();
  const stream=res.body.getReader(),parts:Uint8Array[]= [];let length=0;
  for(;;){const chunk=await stream.read();if(chunk.done)break;length+=chunk.value.length;if(length>4*1024*1024){await stream.cancel();throw Error()}parts.push(chunk.value)}
  const data:unknown=JSON.parse(Buffer.concat(parts).toString('utf8'));if(!obj(data))throw Error();return data;
 }catch{throw new Error('SQB merchant service unavailable')}
}
// SAS says issuing a new token invalidates the previous one. Serialize across requests
// to this process. Operate a single payment worker per merchant profile, or provide a
// shared external lock before running multiple replicas.
let tail:Promise<void>=Promise.resolve();
function session<T>(c:Profile,action:(token:string)=>Promise<T>):Promise<T>{
 const r=tail.then(async()=>{
  const login=await post(c,'/api/token/',{username:c.login,password:c.password});const token=login.access;
  if(typeof token!=='string'||!token.length||token.length>16384||/[\s\x00-\x1f\x7f]/.test(token))throw new Error('SQB authentication failed');
  return action(token);
 });tail=r.then(()=>{},()=>{});return r;
}
export async function startSqb(order:Order,lang:string):Promise<{url:string,providerTxn:string,providerDoc?:string}>{
 const c=active(),o=orderData(order);
 const details=lang==='uz'?'Ponyatno Premium: 30 kun':lang==='en'?'Ponyatno Premium: 30 days':'Понятно! Премиум: 30 дней';
 const body:Obj={order_id:o.no,amount:String(o.amount),details};if(c.secret!==null)body.secret_key=c.secret;
 const result=await session(c,t=>post(c,'/geturl/',body,c.auth==='bearer'?'Bearer '+t:t));
 const claim=digits(result.claim_id);if(result.success!==true||!claim||typeof result.url!=='string')throw new Error('SQB did not create a claim');
 let url:URL;try{url=new URL(result.url)}catch{throw new Error('Invalid SQB hosted checkout URL')}
 // Full form URLs (including their query string) are sensitive: do not persist or log them.
 if(url.origin!==c.form||url.username||url.password||url.hash||url.searchParams.get('claim_id')!==claim)throw new Error('Invalid SQB hosted checkout URL');
 return {url:url.href,providerTxn:'sqb:'+claim,providerDoc:o.no};
}
export async function verifySqb(order:Order):Promise<'paid'|'cancelled'|'pending'>{
 const c=active(),o=orderData(order);
 if(!/^sqb:[1-9]\d{0,30}$/.test(order.providerTxn||'')||(order.providerDoc!=null&&order.providerDoc!==o.no))return 'pending';
 // code 2 = transactions completed today; avoids destructively consuming the shared
 // "new transactions" feed (code 1) while checking an individual order.
 const statement=await session(c,t=>post(c,'/payment/completed/',{code:'2',timestamp:timestamp(c.zone)},'Bearer '+t));
 if(statement.success!==true||!Array.isArray(statement.data))throw new Error('Invalid SQB settlement response');
 const matches=statement.data.filter((r:unknown):r is Obj=>obj(r)&&digits(r.order_id)===o.no);
 if(!matches.length)return 'pending';
 const identities=new Set<string>();let paid=false,reversed=false;
 for(const r of matches){
  // The v2 example spells the field "trsnsaction_id"; accept the correctly spelled
  // variant too, but never ignore conflicting values or missing settlement IDs.
  if(digits(r.amount)!==String(o.amount))return 'pending';
  const id=digits(r.trsnsaction_id??r.transaction_id);
  if(!id||(r.trsnsaction_id!=null&&r.transaction_id!=null&&digits(r.trsnsaction_id)!==digits(r.transaction_id)))return 'pending';
  identities.add(id);
  if(String(r.status_code)==='7'&&r.status==='Completed')paid=true;
  else if(String(r.status_code)==='8'&&r.status==='Reversed')reversed=true;
  else return 'pending';
 }
 if(identities.size!==1)return 'pending';
 return reversed?'cancelled':paid?'paid':'pending';
}
