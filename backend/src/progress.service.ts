import {Injectable,OnModuleInit,ServiceUnavailableException} from '@nestjs/common';
import {Prisma} from '@prisma/client';
import {PrismaService} from './auth.module';
import {claim,complete,dayAt,forDate,initial,patch,Progress} from './progress.model';
const json=(s:Progress):Prisma.InputJsonValue=>s as unknown as Prisma.InputJsonValue;
@Injectable() export class ProgressService implements OnModuleInit {
 constructor(private db:PrismaService){}
 async onModuleInit(){dayAt();await this.db.$connect();await this.db.$queryRaw`SELECT 1`;}
 async health(){try{await this.db.$queryRaw`SELECT 1`;return {ok:true,storage:'postgresql'};}catch{throw new ServiceUnavailableException('PostgreSQL недоступен.');}}
 private async touch(id:string){
  // Concurrent first logins may both create; ON CONFLICT keeps the original profile intact.
  await this.db.learningProfile.createMany({data:[{id,state:json(initial())}],skipDuplicates:true});
  return this.db.learningProfile.findUniqueOrThrow({where:{id}});
 }
 async get(id:string){const r=await this.touch(id);return forDate(r.state as unknown as Progress,dayAt());}
 async edit(id:string,input:unknown){return this.modify(id,s=>patch(s,input,dayAt()));}
 async finish(id:string,input:unknown){return this.modify(id,s=>complete(s,input,dayAt()));}
 async challenge(id:string){return this.modify(id,s=>claim(s,dayAt()));}
 private async modify(id:string,fn:(s:Progress)=>Progress){
  for(let i=0;i<8;i++){const r=await this.touch(id),next=fn(r.state as unknown as Progress);
   const saved=await this.db.learningProfile.updateMany({where:{id,version:r.version},data:{state:json(next),version:{increment:1}}});if(saved.count===1)return next;
  }throw new ServiceUnavailableException('Изменения происходят одновременно. Повторите действие.');
 }
}
