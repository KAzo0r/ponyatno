import {Prisma,PaymentOrder} from '@prisma/client';
import {createHash,timingSafeEqual} from 'node:crypto';
import {ACCESS_MS} from './payment.config';
import {PrismaService} from './auth.module';
type Fields=Record<string,string>;
function fields(input:any):Fields|null{if(!input||typeof input!=='object')return null;const f:Fields={};for(const k of ['click_trans_id','service_id','click_paydoc_id','merchant_trans_id','amount','action','error','error_note','sign_time','sign_string','merchant_prepare_id']){const v=input[k];if(v===undefined)continue;if(typeof v!=='string'&&!(typeof v==='number'&&Number.isSafeInteger(v)))return null;f[k]=String(v)}return f}
function cents(s:string){if(!/^\d{1,9}(?:\.\d{1,2})?$/.test(s))return -1;const [a,b='']=s.split('.');return Number(a)*100+Number((b+'00').slice(0,2))}
export function clickSignature(f:Fields,secret:string){const base=f.click_trans_id+f.service_id+secret+f.merchant_trans_id+(f.action==='1'?f.merchant_prepare_id:'')+f.amount+f.action+f.sign_time;return createHash('md5').update(base,'utf8').digest('hex')}
const notes:Record<number,string>={0:'Success',[-1]:'SIGN CHECK FAILED',[-2]:'Incorrect parameter amount',[-3]:'Action not found',[-4]:'Already paid',[-5]:'Order does not exist',[-6]:'Transaction does not exist',[-7]:'Failed to update user',[-8]:'Error in request from Click',[-9]:'Transaction cancelled'};
const reply=(f:Fields|null,error:number,num?:number,action=0)=>({click_trans_id:f?.click_trans_id||'',merchant_trans_id:f?.merchant_trans_id||'',...(num!==undefined?{[action===0?'merchant_prepare_id':'merchant_confirm_id']:num}:{}),error,error_note:notes[error]||notes[-8]});
export class ClickPayments{
 constructor(private db:PrismaService){}
 async callback(input:unknown,action:0|1){
  const f=fields(input);if(!f||!/^\d{1,25}$/.test(f.click_trans_id||'')||!/^\d{1,25}$/.test(f.click_paydoc_id||'')||!f.merchant_trans_id||!f.sign_time||!['0','1'].includes(f.action)||!/^[-]?\d+$/.test(f.error||'')||(action===1&&!/^\d+$/.test(f.merchant_prepare_id||'')))return reply(f,-8);
  if(!process.env.CLICK_SECRET_KEY||f.service_id!==process.env.CLICK_SERVICE_ID||!/^[a-fA-F0-9]{32}$/.test(f.sign_string||''))return reply(f,-1);
  const expected=Buffer.from(clickSignature(f,process.env.CLICK_SECRET_KEY),'hex'),sent=Buffer.from(f.sign_string,'hex');if(!timingSafeEqual(expected,sent))return reply(f,-1);
  if(f.action!==String(action))return reply(f,-3);
  for(let i=0;i<3;i++)try{return await this.db.$transaction(async tx=>{
   let o=await tx.paymentOrder.findUnique({where:{id:f.merchant_trans_id}});
   if(!o||o.provider!=='click')return reply(f,-5);
   if(cents(f.amount)!==o.amount)return reply(f,-2);
   if(action===0){
    if(o.state===2)return reply(f,-4);
    if(o.state<0||Number(f.error)<0)return reply(f,-9);
    if(o.state===1&&o.providerTxn===f.click_trans_id&&o.providerDoc===f.click_paydoc_id)return reply(f,0,o.merchantNumber,0);
    if(o.state!==0||o.expiresAt<=new Date())return reply(f,-9);
    if(await tx.paymentOrder.findUnique({where:{providerTxn:f.click_trans_id}}))return reply(f,-8);
    const now=new Date(),updated=await tx.paymentOrder.updateMany({where:{id:o.id,state:0,providerTxn:null},data:{state:1,providerTxn:f.click_trans_id,providerDoc:f.click_paydoc_id,providerTime:now,initiatedAt:now}});
    if(updated.count!==1)return reply(f,-7);
    return reply(f,0,o.merchantNumber,0);
   }
   if(o.providerTxn!==f.click_trans_id||o.providerDoc!==f.click_paydoc_id||String(o.merchantNumber)!==f.merchant_prepare_id)return reply(f,-6);
   if(Number(f.error)<0){
    if(o.state>=0)await tx.paymentOrder.updateMany({where:{id:o.id,state:o.state},data:{state:o.state===2?-2:-1,reason:Number(f.error),cancelledAt:new Date(),pendingKey:null,accessUntil:null}});
    return reply(f,-9);
   }
   if(o.state===2)return reply(f,0,o.merchantNumber,1);
   if(o.state!==1)return reply(f,o.state<0?-9:-6);
   const now=new Date();
   if(o.providerTime&&now.getTime()-o.providerTime.getTime()>12*60*60*1000)return reply(f,-9);
   const updated=await tx.paymentOrder.updateMany({where:{id:o.id,state:1},data:{state:2,performedAt:now,accessUntil:new Date(now.getTime()+ACCESS_MS),pendingKey:null}});
   return updated.count===1?reply(f,0,o.merchantNumber,1):reply(f,-7);
  },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable})}catch(e:any){if((e.code==='P2034'||e.code==='P2002')&&i<2)continue;return reply(f,-7)}
  return reply(f,-7);
 }
}