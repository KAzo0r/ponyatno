import 'reflect-metadata';
import 'dotenv/config';
import {NestFactory} from '@nestjs/core';
import type {Request,Response,NextFunction} from 'express';
import {json} from 'express';
import {AppModule} from './app.module';
async function bootstrap(){
 const app=await NestFactory.create(AppModule);
 const origins=new Set(['http://localhost:4321','http://127.0.0.1:4321','http://localhost:4322','http://127.0.0.1:4322',process.env.FRONTEND_ORIGIN].filter(Boolean));
 app.setGlobalPrefix('api');app.use(json({type:['application/json','text/json'],limit:'100kb'}));app.enableCors({origin:(origin:string|undefined,cb:(e:Error|null,allow:boolean)=>void)=>cb(null,!origin||origins.has(origin)),credentials:true,methods:['GET','POST','PATCH','DELETE','OPTIONS'],allowedHeaders:['Content-Type']});
 app.use((req:Request,res:Response,next:NextFunction)=>{
   res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
   if(!['GET','HEAD','OPTIONS'].includes(req.method)&&req.headers.origin&&!origins.has(req.headers.origin)){res.status(403).json({message:'Недопустимый источник запроса.'});return;}
   next();
 });
 app.enableShutdownHooks();await app.listen(Number(process.env.PORT)||4322,process.env.HOST||'127.0.0.1');
}
bootstrap().catch(e=>{console.error('Ошибка запуска API:',e?.message||'ошибка инициализации');process.exitCode=1;});
