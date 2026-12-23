// Official Checkout 1.10.3 schema: https://developer.uzumbank.uz/redocusaurus/ru_checkout.yaml
// No production address is guessed. Obtain API base, terminal and form origin from the merchant's agreement.
import type {PaymentOrder} from '@prisma/client';
import {publicOrigin} from './payment.config';
const uuid=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;
type Config={base:string,checkoutOrigin:string,terminal:string,key:string,site:string};
function bankUrl(raw:string,originOnly=false){
 try{
  const u=new URL(raw);
  if(u.protocol!=='https:'||u.username||u.password||u.search||u.hash||u.port||
     !['uzumbank.uz','uzum.uz'].some(h=>u.hostname===h||u.hostname.endsWith('.'+h))||
     (originOnly&&u.pathname!=='/'))return null;
  return u;
 }catch{return null;}
}
function config():Config|null{
 const terminal=(process.env.UZUM_TERMINAL_ID||'').trim(),key=(process.env.UZUM_API_KEY||'').trim(),site=publicOrigin();
 const api=bankUrl(process.env.UZUM_API_BASE_URL||''),checkout=bankUrl(process.env.UZUM_CHECKOUT_ORIGIN||'',true);
 if(process.env.UZUM_LIVE_ENABLED!=='true'||!site||!uuid.test(terminal)||!key||/[\r\n]/.test(key)||!api||!checkout)return null;
 return {base:api.href.replace(/\/$/,''),checkoutOrigin:checkout.origin,terminal,key,site};
}
export const uzumConfigured=()=>config()!==null;
type Obj=Record<string,unknown>;
const object=(x:unknown):x is Obj=>!!x&&typeof x==='object'&&!Array.isArray(x);
async function post(c:Config,path:string,payload:Obj,locale?:string):Promise<Obj>{
 const headers:Record<string,string>={'Accept':'application/json','Content-Type':'application/json','X-API-Key':c.key,'X-Terminal-Id':c.terminal};
 if(locale)headers['Content-Language']=locale;
 const res=await fetch(c.base+path,{method:'POST',headers,body:JSON.stringify(payload),redirect:'error',signal:AbortSignal.timeout(12000)});
 if(!res.ok)throw new Error('UZUM_HTTP_ERROR');
 const wire:unknown=await res.json();
 if(!object(wire)||wire.errorCode!==0||!object(wire.result))throw new Error('UZUM_UNCONFIRMED_RESPONSE');
 return wire.result;
}
function checkOrder(o:PaymentOrder){
 if(o.provider!=='uzum'||!Number.isSafeInteger(o.amount)||o.amount<1||o.amount>=999999999999||
  typeof o.id!=='string'||o.id.length<1||o.id.length>36||!o.accountId)throw new Error('UZUM_INVALID_ORDER');
}
function form(raw:unknown,c:Config):string{
 if(typeof raw!=='string')throw new Error('UZUM_INVALID_FORM');
 const u=new URL(raw);
 if(u.protocol!=='https:'||u.origin!==c.checkoutOrigin||u.username||u.password||u.hash)throw new Error('UZUM_INVALID_FORM');
 return u.href;
}
export async function startUzum(order:PaymentOrder,lang:string):Promise<{url:string,providerTxn:string,providerDoc?:string}>{
 const c=config();if(!c)throw new Error('UZUM_NOT_CONFIGURED');checkOrder(order);
 if(order.providerTxn){if(!uuid.test(order.providerTxn)||!order.checkoutUrl)throw new Error('UZUM_ORDER_ALREADY_SENT');return {providerTxn:order.providerTxn,url:form(order.checkoutUrl,c)};}
 const bounce=new URL('/',c.site);bounce.searchParams.set('payment','return');bounce.searchParams.set('order',order.id);bounce.hash='explain';
 const locale=lang.toLowerCase().startsWith('uz')?'uz-UZ':lang.toLowerCase().startsWith('en')?'en-EN':'ru-RU';
 const r=await post(c,'/api/v1/payment/register',{
   viewType:'REDIRECT',clientId:order.accountId,currency:860,orderNumber:order.id,sessionTimeoutSecs:900,amount:order.amount,
   paymentParams:{operationType:'PAYMENT',payType:'ONE_STEP',force3ds:true},successUrl:bounce.href,failureUrl:bounce.href
 },locale);
 if(typeof r.orderId!=='string'||!uuid.test(r.orderId))throw new Error('UZUM_INVALID_ID');
 return {url:form(r.paymentRedirectUrl,c),providerTxn:r.orderId};
}
export async function verifyUzum(order:PaymentOrder):Promise<'paid'|'cancelled'|'pending'>{
 const c=config();if(!c||!order.providerTxn||!uuid.test(order.providerTxn))return 'pending';checkOrder(order);
 // Browser returns and callbacks are only prompts to re-query, never proof of a payment.
 const r=await post(c,'/api/v1/payment/getOrderStatus',{orderId:order.providerTxn});
 if(r.orderId!==order.providerTxn||r.merchantOrderId!==order.id||r.amount!==order.amount)return 'pending';
 if(r.status==='COMPLETED'&&r.completedAmount===order.amount&&r.refundedAmount===0&&r.reversedAmount===0)return 'paid';
 if(r.status==='DECLINED'||r.status==='REVERSED'||r.status==='REFUNDED')return 'cancelled';
 return 'pending';
}
