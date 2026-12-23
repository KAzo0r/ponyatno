import { Body, Controller, ForbiddenException, Get, HttpCode, HttpException, Injectable, Module, Post, Req, UseGuards } from '@nestjs/common';
import { AuthGuard, AuthModule, AuthRequest, PrismaService } from './auth.module';
import {PRICE_UZS,methods} from './payment.config';

const FREE=10, PLUS=100, PRICE=1500;
const dayKey=(at=new Date())=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Tashkent',year:'numeric',month:'2-digit',day:'2-digit'}).format(at);
const demoEnabled=()=>process.env.BILLING_DEMO==='true' && process.env.NODE_ENV!=='production';
@Injectable()
export class PlanService {
 constructor(private db:PrismaService){}
 private async canDemo(accountId:string){
  if(!demoEnabled())return false;
  const a=await this.db.account.findUnique({where:{id:accountId},select:{email:true,role:true,active:true}});
  return Boolean(a?.active&&a.role==='admin'&&a.email==='admin@gmail.com');
 }
 async status(accountId:string){
  const day=dayKey(),now=new Date();
  const [subscription,usage,allowedDemo,paid]=await Promise.all([this.db.aiSubscription.findUnique({where:{accountId}}),this.db.aiDailyQuota.findUnique({where:{accountId_day:{accountId,day}}}),this.canDemo(accountId),this.db.paymentOrder.findFirst({where:{accountId,state:2,accessUntil:{gt:now}},orderBy:{accessUntil:'desc'}})]);
  const demoActive=Boolean(subscription&&subscription.expiresAt>now&&subscription.mode==='demo'&&allowedDemo);const plus=Boolean(paid)||demoActive;
  const limit=plus?PLUS:FREE,used=usage?.used||0;
  return {plan:plus?'plus':'free',used,limit,remaining:Math.max(0,limit-used),day,timezone:'Asia/Tashkent',priceCents:PRICE,currency:'USD',interval:'month',demoAvailable:allowedDemo,demoActive:demoActive&&!paid,paymentAvailable:methods().some(m=>m.available),paymentMethods:methods(),priceUzs:PRICE_UZS,paidActive:!!paid,expiresAt:paid?.accessUntil?.toISOString()||(demoActive?subscription!.expiresAt.toISOString():null)};
 }
 async consume(accountId:string){
  const status=await this.status(accountId),day=status.day;
  // The upsert and conditional increment enforce the quota atomically even with simultaneous requests.
  await this.db.aiDailyQuota.upsert({where:{accountId_day:{accountId,day}},create:{accountId,day,used:0},update:{}});
  const result=await this.db.aiDailyQuota.updateMany({where:{accountId,day,used:{lt:status.limit}},data:{used:{increment:1}}});
  if(result.count!==1)throw new HttpException({statusCode:429,code:'AI_DAILY_LIMIT',message:'AI daily limit reached.',quota:await this.status(accountId)},429);
 }
 async activateDemo(accountId:string){
  if(!(await this.canDemo(accountId)))throw new ForbiddenException('Demo subscription is available only to the designated administrator.');
  const existing=await this.db.aiSubscription.findUnique({where:{accountId}});
  if(existing&&existing.expiresAt>new Date()&&existing.mode==='demo')return this.status(accountId);
  const expiresAt=new Date(Date.now()+30*24*60*60*1000);
  await this.db.aiSubscription.upsert({where:{accountId},create:{accountId,mode:'demo',expiresAt},update:{mode:'demo',expiresAt}});
  return this.status(accountId);
 }
 async cancelDemo(accountId:string){
  if(!(await this.canDemo(accountId)))throw new ForbiddenException('Demo subscription is available only to the designated administrator.');
  await this.db.aiSubscription.deleteMany({where:{accountId,mode:'demo'}});
  return this.status(accountId);
 }
}
@Controller('plan') @UseGuards(AuthGuard)
class PlanController{
 constructor(private plans:PlanService){}
 @Get() status(@Req()r:AuthRequest){return this.plans.status(r.user.id)}
 @Post('demo') @HttpCode(200) activate(@Req()r:AuthRequest){return this.plans.activateDemo(r.user.id)}
 @Post('demo/cancel') @HttpCode(200) cancel(@Req()r:AuthRequest){return this.plans.cancelDemo(r.user.id)}
}
@Module({imports:[AuthModule],controllers:[PlanController],providers:[PlanService],exports:[PlanService]})
export class PlanModule{}
