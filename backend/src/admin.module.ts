import { BadRequestException, Body, ConflictException, Controller, Delete, ForbiddenException, Get, HttpCode, Module, NotFoundException, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AdminGuard, AuthGuard, AuthModule, AuthRequest, PrismaService } from './auth.module';

const fail=(m:string):never=>{throw new BadRequestException(m)};
const record=(v:unknown):Record<string,unknown>=> v && typeof v==='object' && !Array.isArray(v) ? v as Record<string,unknown>:fail('Expected an object');
const str=(v:unknown,n:number,optional=false):string=>typeof v==='string' && v.trim().length<=n && (optional||v.trim())?v.trim():fail('Missing or invalid text');
const token=(v:unknown)=>{const x=str(v,160);return /^[a-zA-Z0-9][a-zA-Z0-9_:.\-]*$/.test(x)?x:fail('Invalid ID')};
const has=(x:object,k:string)=>Object.prototype.hasOwnProperty.call(x,k);
const rejectExtra=(x:Record<string,unknown>,keys:string[])=>{if(Object.keys(x).some(k=>!keys.includes(k)))fail('Unsupported fields')};
const integer=(v:unknown,min:number,max:number):number=>typeof v==='number'&&Number.isInteger(v)&&v>=min&&v<=max?v:fail('Invalid number');
const txtlist=(v:unknown,min:number,max:number)=>Array.isArray(v)&&v.length>=min&&v.length<=max?v.map(x=>str(x,600)):fail('Invalid options');
const subjectDefaults=new Set(['math','russian','english','physics','biology','chemistry','history','geography','informatics','literature','science','geometry','algebra','uzbek']);
const windowArgs=(page:unknown)=>({take:100,skip:(Math.max(1,Math.min(100000,Number.parseInt(String(page||1),10)||1))-1)*100});
const pubSelect={id:true,name:true,email:true,grade:true,avatar:true,subjects:true,role:true,active:true,createdAt:true};
function question(v:unknown):Record<string,unknown>{
  const x=record(v),type=str(x.type,16),q:Record<string,unknown>={id:token(x.id),type,prompt:str(x.prompt,1200),explanation:str(x.explanation,1600),hint:str(x.hint??'',1000,true)};
  if(type==='choice'){const options=txtlist(x.options,2,8);const answer=str(x.answer,600);if(new Set(options).size!==options.length||!options.includes(answer))fail('The answer must be one of the unique choices');return {...q,options,answer}}
  if(type==='input'){const aliases=txtlist(x.aliases??[],0,12);return {...q,answer:str(x.answer,600),aliases}}
  if(type==='match'){
    if(!Array.isArray(x.pairs)||x.pairs.length<2||x.pairs.length>8)return fail('Specify 2–8 pairs');
    const pairs=x.pairs.map(v=>{const p=record(v);return {left:str(p.left,400),right:str(p.right,400)}});if(new Set(pairs.map(p=>p.left)).size!==pairs.length||new Set(pairs.map(p=>p.right)).size!==pairs.length)fail('Pairs must have unique sides');
    return {...q,pairs,answer:JSON.stringify(pairs.map(p=>p.right))};
  }return fail('Unsupported question type');
}
function lessonPayload(value:unknown,fixedId?:string){
  const b=record(value);rejectExtra(b,['id','subjectId','data']);const d=record(b.data),id=token(fixedId??b.id??d.id);
  if((b.id!==undefined&&b.id!==id)||(d.id!==undefined&&d.id!==id))fail('Lesson IDs do not match');
  const subjectId=token(b.subjectId??d.subjectId);
  if(!Array.isArray(d.questions)||d.questions.length<1||d.questions.length>25)return fail('Specify 1–25 exercises');
  const qs=d.questions.map(question);const parallel=d.parallelQuestions===undefined?[]:d.parallelQuestions;
  if(!Array.isArray(parallel)||(parallel.length!==0&&parallel.length!==qs.length))return fail('Parallel exercises should match the original set');
  const pq=parallel.map(question);if(new Set([...qs,...pq].map(q=>q.id)).size!==qs.length+pq.length)fail('Exercise IDs must be unique');
  const color=typeof d.color==='string'&&/^#[0-9a-f]{6}$/i.test(d.color)?d.color:'#7066D9';
  const data={id,subjectId,title:str(d.title,140),description:str(d.description??'',500,true),grade:integer(d.grade??7,1,11),icon:str(d.icon??'✦',18,true),color,duration:str(d.duration??'5–10 мин',45,true),explanation:str(d.explanation,7000),simplerExplanation:str(d.simplerExplanation??d.explanation,7000),alternateExample:str(d.alternateExample??d.explanation,7000),questions:qs,parallelQuestions:pq};
  return {id,subjectId,data:data as unknown as Prisma.InputJsonValue};
}
const objectData=(v:unknown)=>v && typeof v==='object'&&!Array.isArray(v)?v as Record<string,unknown>:{};
function parseStatus(value:unknown){if(!['open','reviewing','resolved','dismissed'].includes(String(value)))fail('Invalid report status');return String(value)}
async function existsSubject(db:PrismaService,id:string){if(!subjectDefaults.has(id)&&!(await db.subjectContent.findUnique({where:{id}})))fail('Unknown subject')}
@Controller()
@UseGuards(AuthGuard)
class StudentContentController{
  constructor(private db:PrismaService){}
  @Get('lessons') async lessons(){
    const [rows,subjects]=await Promise.all([this.db.lessonContent.findMany({orderBy:{createdAt:'asc'}}),this.db.subjectContent.findMany({orderBy:{title:'asc'}})]);
    return {lessons:rows.filter(x=>objectData(x.data).hidden!==true).map(x=>({...objectData(x.data),id:x.id,subjectId:x.subjectId})),hiddenLessonIds:rows.filter(x=>objectData(x.data).hidden===true).map(x=>x.id),subjects:subjects.map(({id,title})=>({id,title,available:true}))};
  }
  @Post('reports') async report(@Req() req:AuthRequest,@Body() body:unknown){
    const b=record(body);rejectExtra(b,['lessonId','questionId','message']);const lessonId=str(b.lessonId,160),questionId=str(b.questionId??'',180,true),message=str(b.message,1200);
    const recent=await this.db.report.count({where:{accountId:req.user.id,createdAt:{gt:new Date(Date.now()-600000)}}});if(recent>=8)throw new BadRequestException('Too many reports; try again later');
    return this.db.report.create({data:{accountId:req.user.id,lessonId,questionId,message,status:'open'},select:{id:true,status:true}});
  }
}
@Controller('admin')
@UseGuards(AuthGuard,AdminGuard)
class ManagementController{
  constructor(private db:PrismaService){}
  @Get('stats') async stats(){
    const [users,activeUsers,lessonCount,openReports]=await Promise.all([this.db.account.count(),this.db.account.count({where:{active:true}}),this.db.lessonContent.count(),this.db.report.count({where:{status:{in:['open','reviewing']}}})]);
    let xp=0,completions=0,learners=0,cursor:string|undefined;const difficult=new Map<string,{lessonId:string,question:string,count:number}>();
    for(;;){const rows:{id:string,state:Prisma.JsonValue}[]=await this.db.learningProfile.findMany({where:{id:{not:'demo'}},select:{id:true,state:true},take:250,orderBy:{id:'asc'},...(cursor?{cursor:{id:cursor},skip:1}:{})});if(!rows.length)break;
    for(const row of rows){const x=objectData(row.state);learners++;xp+=Math.max(0,Number(x.xp)||0);completions+=Array.isArray(x.completed)?x.completed.length:0;
      const seen=new Set<string>();for(const raw of Array.isArray(x.errors)?x.errors:[]){const e=objectData(raw);if(!e.question)continue;const lessonId=String(e.lessonId||''),question=String(e.question),key=lessonId+'#'+String(e.questionId||question);if(seen.has(key))continue;seen.add(key);const old=difficult.get(key);if(old)old.count++;else difficult.set(key,{lessonId,question,count:1})}}
    cursor=rows[rows.length-1].id;if(rows.length<250)break}
    return {users,activeUsers,lessonCount,openReports,learners,xp,completions,difficult:[...difficult.values()].sort((a,b)=>b.count-a.count).slice(0,15)};
  }
  @Get('users') async users(@Query('page')page?:string){return this.db.account.findMany({select:pubSelect,orderBy:[{createdAt:'desc'},{id:'asc'}],...windowArgs(page)})}
  @Patch('users/:id') async editUser(@Param('id') id:string,@Body() body:unknown){
    const b=record(body);rejectExtra(b,['name','grade','active']);if(!Object.keys(b).length)fail('Specify changes');
    const target=await this.db.account.findUnique({where:{id},select:{role:true}});if(!target)throw new NotFoundException();if(target.role==='admin')throw new ForbiddenException('Administrator accounts are protected');
    const data:{name?:string,grade?:number,active?:boolean}={};if(has(b,'name'))data.name=str(b.name,60);if(has(b,'grade'))data.grade=integer(b.grade,1,11);if(has(b,'active')){if(typeof b.active!=='boolean')return fail('Invalid account status');data.active=b.active}
    return this.db.account.update({where:{id},data,select:pubSelect});
  }
  @Get('lessons') allLessons(){return this.db.lessonContent.findMany({orderBy:{updatedAt:'desc'}})}
  @Post('lessons') async addLesson(@Body() b:unknown){const d=lessonPayload(b);await existsSubject(this.db,d.subjectId);if(await this.db.lessonContent.findUnique({where:{id:d.id}}))throw new ConflictException('ID already in use');return this.db.lessonContent.create({data:d})}
  @Patch('lessons/:id') async editLesson(@Param('id') id:string,@Body() b:unknown){const d=lessonPayload(b,id);await existsSubject(this.db,d.subjectId);if(!(await this.db.lessonContent.findUnique({where:{id}})))throw new NotFoundException();return this.db.lessonContent.update({where:{id},data:d})}
  @Delete('lessons/:id') @HttpCode(200) async deleteLesson(@Param('id') raw:string,@Query('builtin') builtin?:string,@Query('subjectId') fallback?:string){const id=token(raw);const row=await this.db.lessonContent.findUnique({where:{id}});if(builtin==='1'){const subjectId=row?.subjectId??token(fallback??'math');await existsSubject(this.db,subjectId);const data={hidden:true};await this.db.lessonContent.upsert({where:{id},update:{data},create:{id,subjectId,data}})}else{if(!row)throw new NotFoundException();await this.db.lessonContent.delete({where:{id}})}return {ok:true}}
  @Get('subjects') subjects(){return this.db.subjectContent.findMany({orderBy:{title:'asc'}})}
  @Post('subjects') async addSubject(@Body() body:unknown){const b=record(body);rejectExtra(b,['id','title']);const id=token(b.id),title=str(b.title,100);if(subjectDefaults.has(id)||await this.db.subjectContent.findUnique({where:{id}}))throw new ConflictException('Subject already exists');return this.db.subjectContent.create({data:{id,title}})}
  @Patch('subjects/:id') async editSubject(@Param('id') id:string,@Body() body:unknown){const b=record(body);rejectExtra(b,['title']);const title=str(b.title,100);if(!await this.db.subjectContent.findUnique({where:{id}}))throw new NotFoundException();return this.db.subjectContent.update({where:{id},data:{title}})}
  @Delete('subjects/:id') @HttpCode(200) async removeSubject(@Param('id') id:string){if(!await this.db.subjectContent.findUnique({where:{id}}))throw new NotFoundException();if(await this.db.lessonContent.count({where:{subjectId:id}}))throw new ConflictException('Move the lessons first');await this.db.subjectContent.delete({where:{id}});return {ok:true}}
  @Get('reports') reports(@Query('page') page?:string){return this.db.report.findMany({orderBy:[{createdAt:'desc'},{id:'asc'}],...windowArgs(page)})}
  @Patch('reports/:id') async editReport(@Param('id') id:string,@Body() body:unknown){const b=record(body);rejectExtra(b,['status']);const status=parseStatus(b.status);if(!await this.db.report.findUnique({where:{id}}))throw new NotFoundException();return this.db.report.update({where:{id},data:{status}})}
}
@Module({imports:[AuthModule],controllers:[StudentContentController,ManagementController]})
export class AdminModule {}
