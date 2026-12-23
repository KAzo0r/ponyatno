import 'dotenv/config';
import {PrismaClient} from '@prisma/client';
import {mail,passwd,passwordHash} from './auth.input';
const db=new PrismaClient();
async function seed(){
 const email=mail(process.env.ADMIN_EMAIL),pw=passwd(process.env.ADMIN_PASSWORD,12),existing=await db.account.findUnique({where:{email},select:{role:true}});
 if(existing){if(existing.role!=='admin')throw new Error('Адрес уже занят обычной учётной записью.');console.log('Администратор уже существует; пароль не изменён.');return;}
 await db.account.create({data:{email,name:'Администратор',role:'admin',mustChangePassword:true,passwordHash:await passwordHash(pw)}});
 console.log('Администратор создан. При первом входе требуется задать новый пароль.');
}
seed().catch(()=>{console.error('Seed не выполнен. Проверьте уникальный ADMIN_EMAIL, ADMIN_PASSWORD (12–128 символов) и подключение к БД.');process.exitCode=1;}).finally(()=>db.$disconnect());
