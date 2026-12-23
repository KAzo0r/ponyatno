import {Body, Controller, Get, Patch, Post, Param, Req, Module, UseGuards, BadRequestException, ConflictException, NotFoundException} from '@nestjs/common';
import {Prisma} from '@prisma/client';
import {AuthModule, AuthGuard, PrismaService, AuthRequest} from './auth.module';
import {dayAt} from './progress.model';

function monday(day:string){const d=new Date(day+'T00:00:00Z');d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7));return d.toISOString().slice(0,10)}
function countForWeek(state:unknown,week:string):number{
 const s=state as {weekStart?:string,weekLessons?:number}|null;
 return s?.weekStart===week&&typeof s.weekLessons==='number'&&Number.isSafeInteger(s.weekLessons)?Math.max(0,s.weekLessons):0;
}
const publicFields={id:true,name:true,avatar:true,active:true} as const;
function details(row:{id:string,name:string,avatar:string}) {return {name:row.name,avatar:row.avatar}}
@Controller('friends')
@UseGuards(AuthGuard)
class FriendsController{
 constructor(private readonly db:PrismaService){}
 @Get()
 async view(@Req() req:AuthRequest){
  const me=req.user!.id, week=monday(dayAt());
  const rows=await this.db.friendship.findMany({where:{OR:[{senderId:me},{receiverId:me}]},select:{id:true,status:true,senderId:true,receiverId:true,weekTarget:true,sender:{select:publicFields},receiver:{select:publicFields}},orderBy:{createdAt:'desc'}});
  const accountIds=[me,...rows.map(x=>x.senderId===me?x.receiverId:x.senderId)];
  const profiles=await this.db.learningProfile.findMany({where:{id:{in:accountIds}},select:{id:true,state:true}});
  const byId=new Map(profiles.map(p=>[p.id,countForWeek(p.state,week)]));
  const self=byId.get(me)||0;
  const f:any[]=[],incoming:any[]=[],outgoing:any[]=[];
  for(const r of rows){
   const sent=r.senderId===me, other=sent?r.receiver:r.sender;
   if(!other.active)continue;
   const base={id:r.id,...details(other)};
   if(r.status==='accepted'){
    const peer=byId.get(other.id)||0;
    f.push({...base,status:'accepted',weekLessons:self,otherWeekLessons:peer,total:self+peer,target:r.weekTarget});
   }else if(r.status==='pending'){(sent?outgoing:incoming).push(base);}
  }
  return {friends:f,incoming,outgoing,weekStart:week};
 }
 @Post('request')
 async invite(@Req() req:AuthRequest,@Body() body:unknown){
  const me=req.user!.id;
  if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).some(k=>k!=='email'))throw new BadRequestException('Укажи email друга.');
  const email=(body as any).email;
  if(typeof email!=='string'||email.length>254)throw new BadRequestException('Проверь email друга.');
  const normalized=email.trim().toLowerCase();
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized))throw new BadRequestException('Проверь email друга.');
  for(let tries=0;tries<4;tries++){
   try{return await this.db.$transaction(async tx=>{
    const other=await tx.account.findUnique({where:{email:normalized},select:{id:true,active:true}});
    if(!other?.active||other.id===me)throw new NotFoundException('Активный аккаунт друга не найден.');
    const existing=await tx.friendship.findFirst({where:{OR:[{senderId:me,receiverId:other.id},{senderId:other.id,receiverId:me}]}});
    if(existing)return {ok:true,status:existing.status};
    const limit=await tx.friendship.count({where:{senderId:me,status:'pending'}});
    if(limit>=30)throw new ConflictException('Слишком много незавершённых приглашений.');
    await tx.friendship.create({data:{senderId:me,receiverId:other.id,weekTarget:20}});
    return {ok:true,status:'pending'};
   },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable})}
   catch(e:any){if(e?.code==='P2034'||e?.code==='P2002'){if(tries<3)continue;}throw e;}
  }
  throw new ConflictException('Попробуй ещё раз.');
 }
 @Patch(':id')
 async change(@Req() req:AuthRequest,@Param('id') id:string,@Body() body:unknown){
  const me=req.user!.id, action=(body as any)?.action;
  if(typeof id!=='string'||id.length>100||!['accept','decline','remove'].includes(action)||Object.keys(body as object).some(k=>k!=='action'))throw new BadRequestException('Некорректное действие.');
  const r=await this.db.friendship.findFirst({where:{id,OR:[{senderId:me},{receiverId:me}]}});
  if(!r)throw new NotFoundException('Приглашение не найдено.');
  if(action==='accept'||action==='decline'){
   if(r.receiverId!==me||r.status!=='pending')throw new ConflictException('Это приглашение уже обработано или адресовано не тебе.');
   if(action==='accept'){
    const changed=await this.db.friendship.updateMany({where:{id,receiverId:me,status:'pending'},data:{status:'accepted'}});
    if(changed.count!==1)throw new ConflictException('Приглашение изменилось.');
   }else{
    const changed=await this.db.friendship.deleteMany({where:{id,receiverId:me,status:'pending'}});
    if(changed.count!==1)throw new ConflictException('Приглашение изменилось.');
   }
  }else{
   await this.db.friendship.deleteMany({where:{id,OR:[{senderId:me},{receiverId:me}]}});
  }
  return {ok:true};
 }
}
@Module({imports:[AuthModule],controllers:[FriendsController]})
export class FriendsModule{}

