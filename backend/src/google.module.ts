import { Controller,Get,Module,Req,Res,ServiceUnavailableException,UnauthorizedException } from '@nestjs/common';
import { randomBytes,createHash } from 'node:crypto';
import type {Request,Response} from 'express';
import {AuthModule,AuthService} from './auth.module';
import {cookieOpts,mail,token} from './auth.input';
const frontend=()=>process.env.FRONTEND_ORIGIN||'http://localhost:4321';
const redirect=()=>process.env.GOOGLE_REDIRECT_URI||frontend()+'/api/auth/google/callback';
const configured=()=>Boolean(process.env.GOOGLE_CLIENT_ID&&process.env.GOOGLE_CLIENT_SECRET);
const opts=()=>({...cookieOpts(600000),path:'/api/auth/google',sameSite:'lax' as const});
@Controller('auth')class GoogleController{
 constructor(private auth:AuthService){}
 @Get('providers') providers(){return {google:configured()};}
 @Get('google') begin(@Req() req:Request,@Res() res:Response){
  if(!configured())throw new ServiceUnavailableException('Вход Google не настроен. Войдите по почте.');
  this.auth.throttle(req,'google',12);
  const state=randomBytes(32).toString('hex'),verifier=randomBytes(48).toString('base64url'), challenge=createHash('sha256').update(verifier).digest('base64url');
  res.cookie('pn_google',state+'.'+verifier,opts());
  const q=new URLSearchParams({client_id:process.env.GOOGLE_CLIENT_ID!,redirect_uri:redirect(),response_type:'code',scope:'openid email profile',state,code_challenge:challenge,code_challenge_method:'S256',prompt:'select_account'});
  return res.redirect('https://accounts.google.com/o/oauth2/v2/auth?'+q);
 }
 @Get('google/callback') async callback(@Req()req:Request,@Res() res:Response){
  const [state,verifier]=token(req,'pn_google').split('.');res.clearCookie('pn_google',{...opts(),maxAge:undefined});
  if(!configured()||!state||!verifier||req.query.state!==state||typeof req.query.code!=='string'||req.query.code.length>4096)throw new UnauthorizedException('Вход отменён или устарел. Начните снова.');
  const response=await fetch('https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:process.env.GOOGLE_CLIENT_ID!,client_secret:process.env.GOOGLE_CLIENT_SECRET!,redirect_uri:redirect(),grant_type:'authorization_code',code:req.query.code,code_verifier:verifier}),signal:AbortSignal.timeout(12000)});
  if(!response.ok)throw new UnauthorizedException('Google не подтвердил вход.');
  const data=await response.json() as any;if(typeof data.access_token!=='string')throw new UnauthorizedException();
  const who=await fetch('https://openidconnect.googleapis.com/v1/userinfo',{headers:{Authorization:'Bearer '+data.access_token},signal:AbortSignal.timeout(12000)});
  if(!who.ok)throw new UnauthorizedException();const info=await who.json() as any;
  if(!info.email_verified||typeof info.sub!=='string'||info.sub.length>255)throw new UnauthorizedException('Google не подтвердил адрес почты.');
  const email=mail(info.email);let account=await this.auth.db.account.findUnique({where:{googleSub:info.sub}});
  if(!account){
   if(await this.auth.db.account.findUnique({where:{email},select:{id:true}}))throw new UnauthorizedException('Этот адрес уже зарегистрирован. Войдите по паролю.');
   account=await this.auth.db.account.create({data:{email,googleSub:info.sub,name:String(info.name||email.split('@')[0]).slice(0,55),role:'user'}});
  }
  if(!account.active)throw new UnauthorizedException();(await this.auth.issue(account.id,res))();return res.redirect(frontend()+'/');
 }
}
@Module({imports:[AuthModule],controllers:[GoogleController]})export class GoogleModule{}
