import { AuthModule,AuthGuard,AuthRequest } from './auth.module';
import {PlanModule,PlanService} from './plan.module';
import { BadRequestException, Req, Body, Controller, Get, HttpException, Module, Post, UnprocessableEntityException, UploadedFile, UseInterceptors, UseGuards } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { localizedLesson, Language, supportedLang, tr, checkSolution } from './ai-check';
import {routeLesson,routerStatus} from './ai-router';
import {AiSettingsModule,AiSettingsService} from './ai-settings.module';
import { InvalidPhoto, MAX_PHOTO, preparePhoto, recognizeLocal } from './ai-ocr';

function checkBoolean(v:unknown){return v===undefined||typeof v==='boolean';}
const lang=(v:unknown):Language=>{if(!supportedLang(v))throw new BadRequestException('Supported languages: ru, en, uz.');return (v||'ru') as Language;};
const busy=(l:Language)=>tr(l,'Сейчас разбирается другое задание. Попробуй ещё раз через несколько секунд.','A task is being processed. Try again in a few seconds.','Boshqa topshiriq tahlil qilinmoqda. Bir necha soniyadan so‘ng urinib ko‘ring.');
@Controller('ai') @UseGuards(AuthGuard)
class AiController{
 constructor(private aiSettings:AiSettingsService,private plans:PlanService){}
 private activePhotos=0;private activeCloud=0;
 @Get('status') status(){return routerStatus(this.aiSettings);}
 @Post('recognize')
 @UseInterceptors(FileInterceptor('photo',{limits:{fileSize:MAX_PHOTO,files:1,fields:2,fieldSize:12,parts:4}}))
 async recognize(@UploadedFile() file:Express.Multer.File|undefined,@Body() body:Record<string,unknown>|undefined){
 const l=lang(body?.lang),msg=(r:string,e:string,u:string)=>tr(l,r,e,u);
 const warnCheck=msg('Сверь текст с фотографией: OCR может ошибаться в знаках и дробях.','Compare the text with the photo: OCR can misread symbols and fractions.','Matnni surat bilan solishtiring: OCR belgi va kasrlarni xato o‘qishi mumkin.');
 const manual=msg('Не удалось уверенно прочитать условие. Исправь текст вручную или сними задание крупнее.','The text was unclear. Type a correction or take a closer photo.','Shart aniq o‘qilmadi. Matnni tuzating yoki yaqinroq surat oling.');
 if(body&&Object.keys(body).some(k=>k!=='cloud'&&k!=='lang')||body?.cloud!==undefined&&!['false','true'].includes(String(body.cloud)))throw new BadRequestException(msg('Проверь параметры фотографии.','Check the photo parameters.','Surat parametrlarini tekshiring.'));
 if(this.activePhotos>=1)throw new HttpException(busy(l),429);this.activePhotos++;
 try{
 const png=await preparePhoto(file); const fallback=''; // Photos always remain on this device.
 try{const r=await recognizeLocal(png);if(r.text&&r.confidence>=24)return{text:r.text,mode:'local-ocr',warning:fallback+warnCheck};return{text:r.text,mode:'manual',warning:fallback+manual};}
 catch{return{text:'',mode:'manual',warning:fallback+manual};}
 }catch(e){if(e instanceof InvalidPhoto)throw new BadRequestException(msg(e.message,'Choose a valid PNG, JPG or WebP up to 6 MB and 16 megapixels.','6 MB va 16 megapikseldan oshmaydigan PNG, JPG yoki WebP surat tanlang.'));throw e;}finally{this.activePhotos--;}
 }
 @Post('explain')
 async explain(@Body() b:any,@Req() req:AuthRequest){
 const l=lang(b?.lang),msg=(r:string,e:string,u:string)=>tr(l,r,e,u);
 const grade=b?.grade??req.user?.grade??7,hintLevel=b?.hintLevel??0;
 if(!b||typeof b!=='object'||Array.isArray(b)||typeof b.text!=='string'||b.text.trim().length<2||b.text.length>2000||[b.simpler,b.otherExample,b.cloud,b.localOnly].some(v=>!checkBoolean(v))||!Number.isInteger(grade)||grade<1||grade>12||!Number.isInteger(hintLevel)||hintLevel<0||hintLevel>3)throw new BadRequestException(msg('Введи условие до 2000 знаков, класс 1–12 и уровень подсказки 0–3.','Enter a topic of 2–2000 characters, grade 1–12 and hint level 0–3.','2–2000 belgili mavzu, 1–12 sinf va 0–3 yordam darajasini kiriting.'));
 const input={text:b.text.trim(),lang:l,grade,hintLevel,cloud:b.cloud===true,localOnly:b.localOnly===true,simpler:b.simpler===true,otherExample:b.otherExample===true,userId:req.user.id};
 await this.plans.consume(req.user.id);
 const busyNow=this.activeCloud>=2;
 if(!busyNow)this.activeCloud++;try{
 const result=await routeLesson(busyNow?{...input,localOnly:true}:input,this.aiSettings);
 if(!result.lesson){
 if(busyNow)throw new HttpException(busy(l),429);
 const message=msg('Нет готового разбора этой задачи, а модель не дала ответа. Попробуй тему каталога или короткую формулу: 1/3 + 1/6, 3x + 5 = 20, 15% от 200.','There is no prepared lesson for this problem and no usable model answer. Try a catalog topic or a formula: 1/3 + 1/6, 3x + 5 = 20, or 15% of 200.','Bu masala uchun tayyor dars ham, model javobi ham yo‘q. Katalog mavzusini yoki qisqa formulani sinang: 1/3 + 1/6, 3x + 5 = 20, 200 ning 15 foizi.');
 throw new UnprocessableEntityException({statusCode:422,message,fallbackReason:result.fallbackReason});}
 return result;
 }finally{if(!busyNow)this.activeCloud--;}
 }

 @Post('check') async check(@Body() b:any,@Req() req:AuthRequest){
 const l=lang(b?.lang);if((b?.grade!==undefined&&(!Number.isInteger(b.grade)||b.grade<1||b.grade>12))||!b||typeof b!=='object'||Array.isArray(b)||typeof b.text!=='string'||b.text.trim().length<2||b.text.length>2000||typeof b.solution!=='string'||!b.solution.trim()||b.solution.length>3000||!checkBoolean(b.cloud))throw new BadRequestException(tr(l,'Введи условие и своё решение (до 2000 и 3000 символов).','Enter a problem and your solution (up to 2000 and 3000 characters).','Shart va yechimni yozing (2000 va 3000 belgigacha).'));
 await this.plans.consume(req.user.id);
 return checkSolution(b.text,b.solution,l);
 }
}
@Module({imports:[AuthModule,AiSettingsModule,PlanModule],controllers:[AiController]}) export class AiModule{}


