import { Body,ConflictException,Controller,Get,Headers,HttpCode,Injectable,Module,Post,Req,ServiceUnavailableException,UseGuards } from '@nestjs/common';
import {Prisma,PaymentOrder} from '@prisma/client';
import {timingSafeEqual} from 'node:crypto';
import {AuthModule,AuthGuard,AuthRequest,PrismaService} from './auth.module';
import {ACCESS_MS,PRICE_TIYIN,PAYME_TIMEOUT,paymeConfigured,publicOrigin,methods,clickConfigured} from './payment.config';
import {ClickPayments} from './click-pay';
import {startUzum,verifyUzum,uzumConfigured} from './uzum-pay';
import {startSqb,verifySqb,sqbConfigured} from './sqb-pay';
class RpcError extends Error{constructor(readonly code:number,readonly text:string,readonly data?:string){super(text)}}
const problem=(code:number,text:string,data?:string)=>{throw new RpcError(code,text,data)};
const validTxn=(id:unknown)=>typeof id==='string'&&/^[a-fA-F0-9]{24}$/.test(id);
const validTime=(value:unknown):value is number=>typeof value==='number'&&Number.isSafeInteger(value)&&value>=0&&value<8640000000000000;
const ts=(date:Date|null)=>date?.getTime()||0;
function response(o:PaymentOrder){return {transaction:o.id,create_time:ts(o.initiatedAt),perform_time:ts(o.performedAt),cancel_time:ts(o.cancelledAt),state:o.state,reason:o.reason}}
function authorized(header:unknown){if(typeof header!=='string'||!paymeConfigured())return false;const expect=Buffer.from('Basic '+Buffer.from(process.env.PAYME_MERCHANT_LOGIN+':'+process.env.PAYME_MERCHANT_KEY,'utf8').toString('base64'));const got=Buffer.from(header);return expect.length===got.length&&timingSafeEqual(expect,got)}
@Injectable()
export class PaymentsService{
 constructor(private db:PrismaService){}
 async checkout(accountId:string,provider:unknown,lang:unknown){
  if(typeof provider!=='string'||!methods().some(m=>m.id===provider&&m.available))throw new ServiceUnavailableException('Payment provider is not configured.');
  const now=new Date();const access=await this.db.paymentOrder.findFirst({where:{accountId,state:2,accessUntil:{gt:now}}});
  if(access)throw new ConflictException('Plus is already paid for this period.');
  // Release only expired orders. A started transaction keeps its 12-hour reservation.
  await this.db.paymentOrder.updateMany({where:{accountId,state:0,expiresAt:{lte:now}},data:{state:-1,reason:4,cancelledAt:now,pendingKey:null}});
  await this.db.paymentOrder.updateMany({where:{accountId,state:1,provider:{in:['payme','click']},providerTime:{lte:new Date(Date.now()-PAYME_TIMEOUT)}},data:{state:-1,reason:4,cancelledAt:now,pendingKey:null}});
  let o=await this.db.paymentOrder.findUnique({where:{pendingKey:accountId}});
  if(o&&o.provider!==provider&&o.state===0){await this.db.paymentOrder.updateMany({where:{id:o.id,state:0},data:{state:-1,cancelledAt:new Date(),reason:4,pendingKey:null}});o=await this.db.paymentOrder.findUnique({where:{pendingKey:accountId}})}
  let created=false;
  if(!o){
    try{o=await this.db.paymentOrder.create({data:{accountId,provider,amount:PRICE_TIYIN,pendingKey:accountId,expiresAt:new Date(Date.now()+30*60*1000)}});created=true}
    catch(e:any){if(e.code!=='P2002')throw e;o=await this.db.paymentOrder.findUnique({where:{pendingKey:accountId}})}
  }
  if(!o||o.provider!==provider)throw new ConflictException('Another payment is pending.');
  const c=publicOrigin()+'/#explain';const l=['ru','uz','en'].includes(String(lang))?String(lang):'ru';
  if(provider==='click'){const args=new URLSearchParams({service_id:process.env.CLICK_SERVICE_ID!,merchant_id:process.env.CLICK_MERCHANT_ID!,amount:(o.amount/100).toFixed(2),transaction_param:o.id,return_url:c});return {orderId:o.id,amountUzs:o.amount/100,url:'https://my.click.uz/services/pay/?'+args}}
  if(provider==='uzum'||provider==='sqb'){
   if(!created){if(provider==='uzum'&&o.providerTxn&&o.checkoutUrl){const saved=await startUzum(o,l);return {orderId:o.id,amountUzs:o.amount/100,url:saved.url}}throw new ConflictException('Payment is pending. Check the payment status.')}
   try{const result=provider==='uzum'?await startUzum(o,l):await startSqb(o,l);const changed=await this.db.paymentOrder.updateMany({where:{id:o.id,state:0,providerTxn:null},data:{state:1,providerTxn:result.providerTxn,providerDoc:result.providerDoc||null,providerTime:new Date(),initiatedAt:new Date(),checkoutUrl:provider==='uzum'?result.url:null}});if(changed.count!==1)throw Error('Order changed');return {orderId:o.id,amountUzs:o.amount/100,url:result.url};}
   catch{await this.db.paymentOrder.updateMany({where:{id:o.id,state:0,providerTxn:null},data:{state:-1,reason:4,cancelledAt:new Date(),pendingKey:null}});throw new ServiceUnavailableException('Bank did not return a verified checkout link.');}
  }
  const payload='m='+process.env.PAYME_MERCHANT_ID+';ac.order_id='+o.id+';a='+o.amount+';l='+l+';c='+c;
  return {orderId:o.id,amountUzs:o.amount/100,url:'https://checkout.paycom.uz/'+Buffer.from(payload,'utf8').toString('base64')};
 }
 private async lookup(tx:Prisma.TransactionClient,p:any){if(!validTxn(p?.id))problem(-32602,'Invalid transaction id');const o=await tx.paymentOrder.findUnique({where:{providerTxn:p.id}});if(!o||o.provider!=='payme')problem(-31003,'Transaction not found');return o!;}
 private async checkOrder(tx:Prisma.TransactionClient,p:any){
  const id=p?.account?.order_id;
  if(typeof id!=='string'||!/^[a-zA-Z0-9_-]{6,80}$/.test(id))problem(-31050,'Order not found','order_id');
  const o=await tx.paymentOrder.findUnique({where:{id}});
  if(!o||o.provider!=='payme')problem(-31050,'Order not found','order_id');
  if(!Number.isSafeInteger(p.amount)||p.amount!==o!.amount)problem(-31001,'Incorrect amount');
  return o!;
 }
 private async expire(tx:Prisma.TransactionClient,o:PaymentOrder){
  if(o.state===1&&o.providerTime&&Date.now()-o.providerTime.getTime()>=PAYME_TIMEOUT){
   const n=await tx.paymentOrder.updateMany({where:{id:o.id,state:1},data:{state:-1,reason:4,cancelledAt:new Date(),pendingKey:null}});
   if(n.count)return (await tx.paymentOrder.findUnique({where:{id:o.id}}))!;
  }
  return o;
 }
 private async dispatch(tx:Prisma.TransactionClient,method:string,p:any){
  if(method==='CheckPerformTransaction'){
   const o=await this.checkOrder(tx,p);
   if(o.state!==0||o.expiresAt<=new Date())problem(-31008,'Order unavailable');
   return {allow:true};
  }
  if(method==='CreateTransaction'){
   if(!validTxn(p?.id)||!validTime(p?.time)||p.time>Date.now()+60000||p.time<Date.now()-PAYME_TIMEOUT)problem(-32602,'Invalid transaction details');
   let o=await this.checkOrder(tx,p);
   if(o.providerTxn===p.id){o=await this.expire(tx,o);if(o.state<0)return {__timeout:true};if(![1,2].includes(o.state))problem(-31008,'Transaction unavailable');return {create_time:ts(o.initiatedAt),transaction:o.id,state:o.state};}
   if(o.state!==0||o.expiresAt<=new Date()||o.providerTxn)problem(-31008,'Order unavailable');
   const existing=await tx.paymentOrder.findUnique({where:{providerTxn:p.id}});if(existing)problem(-31008,'Transaction already assigned');
   const changed=await tx.paymentOrder.updateMany({where:{id:o.id,state:0,providerTxn:null},data:{providerTxn:p.id,providerTime:new Date(p.time),initiatedAt:new Date(),state:1}});
   if(changed.count!==1)problem(-31008,'Order unavailable');
   o=(await tx.paymentOrder.findUnique({where:{id:o.id}}))!;return {create_time:ts(o.initiatedAt),transaction:o.id,state:1};
  }
  if(method==='PerformTransaction'){
   let o=await this.lookup(tx,p);if(o.state===2)return {transaction:o.id,perform_time:ts(o.performedAt),state:2};
   o=await this.expire(tx,o);if(o.state!==1)return {__timeout:true};
   const now=new Date();
   const changed=await tx.paymentOrder.updateMany({where:{id:o.id,state:1},data:{state:2,performedAt:now,accessUntil:new Date(now.getTime()+ACCESS_MS),pendingKey:null}});
   if(changed.count!==1)problem(-31008,'Unable to perform transaction');
   return {transaction:o.id,perform_time:now.getTime(),state:2};
  }
  if(method==='CancelTransaction'){
   let o=await this.lookup(tx,p);if(o.state<0)return {transaction:o.id,cancel_time:ts(o.cancelledAt),state:o.state};
   if(!Number.isInteger(p.reason)||p.reason<0||p.reason>10)problem(-32602,'Invalid cancellation reason');
   const state=o.state===2?-2:-1;const now=new Date();
   await tx.paymentOrder.updateMany({where:{id:o.id,state:o.state},data:{state,cancelledAt:now,reason:p.reason,pendingKey:null,accessUntil:null}});
   o=(await tx.paymentOrder.findUnique({where:{id:o.id}}))!;return {transaction:o.id,cancel_time:ts(o.cancelledAt),state:o.state};
  }
  if(method==='CheckTransaction'){const o=await this.expire(tx,await this.lookup(tx,p));return response(o);}
  if(method==='GetStatement'){
   if(!validTime(p?.from)||!validTime(p?.to)||p.from>p.to)problem(-32602,'Invalid period');
   const rows=await tx.paymentOrder.findMany({where:{provider:'payme',providerTxn:{not:null},providerTime:{gte:new Date(p.from),lte:new Date(p.to)}},orderBy:{providerTime:'asc'}});
   return {transactions:rows.map(o=>({id:o.providerTxn,time:ts(o.providerTime),amount:o.amount,account:{order_id:o.id},...response(o)}))};
  }
  problem(-32601,'Method not found');
 }
 async refresh(accountId:string){
  const rows=await this.db.paymentOrder.findMany({where:{accountId,provider:{in:['uzum','sqb']},providerTxn:{not:null},OR:[{state:1},{state:2,accessUntil:{gt:new Date()}}]},take:8,orderBy:{createdAt:'desc'}});
  let checked=0;
  for(const o of rows){
   if(o.provider==='uzum'&&!uzumConfigured()||o.provider==='sqb'&&!sqbConfigured())continue;
   const status=o.provider==='uzum'?await verifyUzum(o):await verifySqb(o);checked++;
   if(status==='paid'&&o.state===1){const now=new Date();await this.db.paymentOrder.updateMany({where:{id:o.id,state:1,providerTxn:o.providerTxn},data:{state:2,performedAt:now,accessUntil:new Date(now.getTime()+ACCESS_MS),pendingKey:null}})}
   if(status==='cancelled'){await this.db.paymentOrder.updateMany({where:{id:o.id,state:o.state,providerTxn:o.providerTxn},data:{state:o.state===2?-2:-1,cancelledAt:new Date(),reason:4,accessUntil:null,pendingKey:null}})}
  }
  return {checked};
 }
 async click(body:unknown,action:0|1){if(!clickConfigured())return {error:-1,error_note:'Provider disabled'};return new ClickPayments(this.db).callback(body,action)}
 async rpc(header:unknown,body:any){
  const id=typeof body?.id==='number'||typeof body?.id==='string'?body.id:null;
  const error=(code:number,text:string,data?:string)=>({jsonrpc:'2.0',id,error:{code,message:{ru:text,uz:text,en:text},...(data?{data}:{})}});
  if(!authorized(header))return error(-32504,'Invalid merchant credentials');
  if(!body||typeof body.method!=='string'||!body.params||typeof body.params!=='object')return error(-32600,'Invalid request');
  for(let attempt=0;attempt<3;attempt++){
   try{
    const result=await this.db.$transaction(tx=>this.dispatch(tx,body.method,body.params),{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});
    if(result&&'__timeout'in result)return error(-31008,'Transaction unavailable');
    return {jsonrpc:'2.0',id,result};
   }catch(e:any){if(e instanceof RpcError)return error(e.code,e.text,e.data);if((e.code==='P2034'||e.code==='P2002')&&attempt<2)continue;return error(-32400,'Internal transaction error');}
  }
  return error(-32400,'Internal transaction error');
 }
}
@Controller('payments')
class PaymentsController{
 constructor(private payments:PaymentsService){}
 @Get('methods') @UseGuards(AuthGuard) list(){return methods()}
 @Post('checkout') @UseGuards(AuthGuard) @HttpCode(200) checkout(@Req()r:AuthRequest,@Body()b:any){return this.payments.checkout(r.user.id,b?.provider,b?.lang)}
 @Post('refresh') @UseGuards(AuthGuard) @HttpCode(200) refresh(@Req()r:AuthRequest){return this.payments.refresh(r.user.id)}
 @Post('click/prepare') @HttpCode(200) clickPrepare(@Body()b:any){return this.payments.click(b,0)}
 @Post('click/complete') @HttpCode(200) clickComplete(@Body()b:any){return this.payments.click(b,1)}
 @Post('payme') @HttpCode(200) payme(@Headers('authorization')h:string,@Body()b:any){return this.payments.rpc(h,b)}
}
@Module({imports:[AuthModule],providers:[PaymentsService],controllers:[PaymentsController],exports:[PaymentsService]})
export class PaymentsModule{}
