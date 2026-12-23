import {uzumConfigured} from './uzum-pay';
import {sqbConfigured} from './sqb-pay';
export const PRICE_UZS=181000;
export const PRICE_TIYIN=PRICE_UZS*100;
export const ACCESS_MS=30*24*60*60*1000;
export const PAYME_TIMEOUT=12*60*60*1000;
export function publicOrigin():string|null{
 try{const u=new URL(process.env.PAYMENT_PUBLIC_ORIGIN||'');if(u.protocol!=='https:'||u.username||u.password||u.pathname!=='/'||u.search||u.hash||!/(?:[a-z0-9-]+\.)+[a-z]{2,63}$/i.test(u.hostname)||/\.(?:localhost|local|internal|lan|test|invalid|example)$/i.test(u.hostname))return null;return u.origin}catch{return null}
}
export function paymeConfigured(){return process.env.PAYME_LIVE_ENABLED==='true'&&!!publicOrigin()&&/^[a-zA-Z0-9_-]{4,100}$/.test(process.env.PAYME_MERCHANT_ID||'')&&!!process.env.PAYME_MERCHANT_LOGIN&&!!process.env.PAYME_MERCHANT_KEY;}
export function clickConfigured(){return process.env.CLICK_LIVE_ENABLED==='true'&&!!publicOrigin()&&/^\d+$/.test(process.env.CLICK_SERVICE_ID||'')&&/^\d+$/.test(process.env.CLICK_MERCHANT_ID||'')&&!!process.env.CLICK_SECRET_KEY;}
export function methods(){return [{id:'payme',name:'Payme',available:paymeConfigured()},{id:'click',name:'Click',available:clickConfigured()},{id:'uzum',name:'Uzum',available:uzumConfigured()},{id:'sqb',name:'SQB',available:sqbConfigured()}]}
