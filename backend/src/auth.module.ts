import { Body,CanActivate,ConflictException,Controller,ExecutionContext,ForbiddenException,Get,Global,HttpCode,HttpException,Injectable,Module,OnModuleDestroy,Patch,Post,Req,Res,UnauthorizedException,UseGuards } from '@nestjs/common';
import { Prisma,PrismaClient } from '@prisma/client';
import type { Request,Response } from 'express';
import { randomBytes } from 'node:crypto';
import {bad,cookieOpts,hash,mail,passwd,passwordHash,passwordMatch,profileInput,shape,token,txt} from './auth.input';
import {enforceNewPassword} from './auth.input';
export const publicFields={id:true,email:true,name:true,role:true,avatar:true,grade:true,subjects:true,goal:true,preferences:true,mustChangePassword:true} as const;
export type Principal=Prisma.AccountGetPayload<{select:typeof publicFields}>;
export type AuthRequest=Request & {user:Principal};
const week=7*24*3600000;
@Injectable() export class PrismaService extends PrismaClient implements OnModuleDestroy {async onModuleDestroy(){await this.$disconnect();}}
@Injectable() export class AuthService{
 constructor(public readonly db:PrismaService){}
 private buckets=new Map<string,{count:number;until:number}>();
 throttle(req:Request,scope:string,max:number){
  const k=scope+':'+(req.socket.remoteAddress||'local'), now=Date.now();
  if(this.buckets.size>2048)for(const [key,v]of this.buckets)if(v.until<=now)this.buckets.delete(key);
  const prev=this.buckets.get(k);if(prev&&prev.until>now){if(++prev.count>max)throw new HttpException('Слишком много попыток. Попробуйте через минуту.',429);}
  else this.buckets.set(k,{count:1,until:now+60000});
 }
 async who(req:Request):Promise<Principal>{
  const raw=token(req);if(!/^[a-f0-9]{64}$/.test(raw))throw new UnauthorizedException('Войдите в аккаунт.');
  const s=await this.db.session.findUnique({where:{tokenHash:hash(raw)},include:{account:{select:{...publicFields,active:true}}}});
  if(!s||s.expiresAt.getTime()<=Date.now()||!s.account.active)throw new UnauthorizedException('Сессия завершена.');
  const {active,...user}=s.account;return user;
 }
 async issue(id:string,res:Response,tx:Prisma.TransactionClient=this.db){
  const raw=randomBytes(32).toString('hex');
  await tx.session.create({data:{accountId:id,tokenHash:hash(raw),expiresAt:new Date(Date.now()+week)}});
  // Cookie written after transaction has committed when caller owns the transaction.
  return ()=>res.cookie('pn_session',raw,cookieOpts(week));
 }
 async register(input:unknown,res:Response){
  const b=shape(input,['email','name','password']), email=mail(b.email),name=txt(b.name,55),p=enforceNewPassword(b.password), encoded=await passwordHash(p);
  try{const result=await this.db.$transaction(async tx=>{const user=await tx.account.create({data:{email,name,passwordHash:encoded,role:'user'},select:publicFields});const set=await this.issue(user.id,res,tx);return {user,set};});
   result.set();return result.user;
  }catch(e:any){if(e.code==='P2002')throw new ConflictException('Адрес уже зарегистрирован. Войдите в аккаунт.');throw e;}
 }
 async login(input:unknown,res:Response){
  const b=shape(input,['email','password']),email=mail(b.email),p=passwd(b.password,1);
  const a=await this.db.account.findUnique({where:{email},select:{...publicFields,passwordHash:true,active:true}});
  const valid=await passwordMatch(p,a?.passwordHash||null);
  if(!valid||!a||!a.active)throw new UnauthorizedException('Неверная почта или пароль.');
  const {passwordHash:_pw,active,...user}=a;(await this.issue(user.id,res))();return user;
 }
 async logout(req:Request,res:Response){const t=token(req);if(t)await this.db.session.deleteMany({where:{tokenHash:hash(t)}});res.clearCookie('pn_session',cookieOpts());return {ok:true};}
 async edit(user:Principal,input:unknown){const data=profileInput(input);if(data.preferences)data.preferences={...(user.preferences as object),...data.preferences};return this.db.account.update({where:{id:user.id},data,select:publicFields});}
 async change(user:Principal,input:unknown,res:Response){
 const b=shape(input,['currentPassword','newPassword']),curr=passwd(b.currentPassword,1),next=enforceNewPassword(b.newPassword);if(curr===next)return bad('Выберите другой пароль.');
 const a=await this.db.account.findUniqueOrThrow({where:{id:user.id}});if(!a.passwordHash||!await passwordMatch(curr,a.passwordHash))throw new UnauthorizedException('Текущий пароль не подошёл.');
 const pw=await passwordHash(next);
 const result=await this.db.$transaction(async tx=>{const updated=await tx.account.updateMany({where:{id:user.id,passwordHash:a.passwordHash},data:{passwordHash:pw,mustChangePassword:false}});if(updated.count!==1)throw new ConflictException('Пароль был изменён. Войдите снова.');await tx.session.deleteMany({where:{accountId:user.id}}); const set=await this.issue(user.id,res,tx);const u=await tx.account.findUniqueOrThrow({where:{id:user.id},select:publicFields});return {u,set};});result.set();return result.u;
 }
}
@Injectable() export class AuthGuard implements CanActivate {constructor(private auth:AuthService){}async canActivate(c:ExecutionContext){const req=c.switchToHttp().getRequest<AuthRequest>();req.user=await this.auth.who(req);return true;}}
@Injectable() export class AdminGuard implements CanActivate {canActivate(c:ExecutionContext){const req=c.switchToHttp().getRequest<AuthRequest>();if(!req.user||req.user.role!=='admin')throw new ForbiddenException('Требуется роль администратора.');if(req.user.mustChangePassword)throw new ForbiddenException('Сначала измените временный пароль в профиле.');return true;}}
@Controller('auth')
class AuthController {
 constructor(private auth:AuthService){}
 @Post('register') register(@Req()req:Request,@Res({passthrough:true})res:Response,@Body() b:unknown){this.auth.throttle(req,'register',12);return this.auth.register(b,res);}
 @Post('login') @HttpCode(200) login(@Req()req:Request,@Res({passthrough:true})res:Response,@Body() b:unknown){this.auth.throttle(req,'login',30);return this.auth.login(b,res);}
 @Post('logout') @HttpCode(200) logout(@Req()req:Request,@Res({passthrough:true})res:Response){return this.auth.logout(req,res);}
 @Get('me') @UseGuards(AuthGuard) me(@Req()req:AuthRequest){return req.user;}
 @Patch('profile') @UseGuards(AuthGuard) profile(@Req()req:AuthRequest,@Body() b:unknown){return this.auth.edit(req.user,b);}
 @Post('password') @HttpCode(200) @UseGuards(AuthGuard) password(@Req()req:AuthRequest,@Res({passthrough:true})res:Response,@Body() b:unknown){this.auth.throttle(req,'password',15); return this.auth.change(req.user,b,res);}
}
@Global() @Module({providers:[PrismaService,AuthService,AuthGuard,AdminGuard],controllers:[AuthController],exports:[PrismaService,AuthService,AuthGuard,AdminGuard]}) export class AuthModule{}
