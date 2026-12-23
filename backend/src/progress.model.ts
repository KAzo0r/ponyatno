import { BadRequestException, ConflictException } from '@nestjs/common';

export type Mistake = { questionId?: string; question: string; answer: string; correctAnswer: string; explanation: string; lessonId: string };
export type Progress = {
  xp: number; coins: number; streak: number; level: number; completed: string[];
  errors: Mistake[]; items: string[]; equipped: string[]; dailyGoal: number;
  weekStart?: string; weekLessons?: number; weekXp?: number; dailyChallengeClaimed?: boolean; dailyChallengeRewardedOn?: string;
  todayXp: number; lastStudyDay: string; name: string;
};
export const PRICES: Readonly<Record<string,number>> = Object.freeze({bow:10,plant:15,scarf:25,art:30,crown:40,stars:45});
const isItem = (v: unknown): v is string => typeof v === 'string' && Object.prototype.hasOwnProperty.call(PRICES,v);
const wearables = new Set(['bow','scarf','crown']);
function bad(message:string):never { throw new BadRequestException(message); }
function obj(value:unknown,keys:string[]): Record<string,unknown> {
  if (value === null || Array.isArray(value) || typeof value !== 'object') return bad('Ожидается объект.');
  const record = value as Record<string,unknown>;
  if (Object.keys(record).some(key=>!keys.includes(key))) return bad('Неизвестное поле запроса.');
  return record;
}
function str(value:unknown,max:number,allowEmpty=false):string {
  if(typeof value !== 'string' || (!allowEmpty && !value.trim()) || value.length>max) return bad('Проверьте текстовое поле.');
  return value.trim();
}
const lesson = (v:unknown) => str(v,160);
export function initial():Progress { return {xp:0,coins:0,streak:0,level:1,completed:[],errors:[],items:[],equipped:[],dailyGoal:30,todayXp:0,lastStudyDay:'',name:'Ученик'}; }
export function dayAt(now:Date=new Date(), zone=process.env.DEMO_TIME_ZONE||'Asia/Tashkent'):string {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:zone,day:'2-digit',month:'2-digit',year:'numeric'}).formatToParts(now).map(p=>[p.type,p.value]));
  return [parts.year,parts.month,parts.day].join('-');
}
export function forDate(source:Progress,day:string):Progress {
  const s=structuredClone(source);
  const dt=new Date(day+'T12:00:00Z');
  dt.setUTCDate(dt.getUTCDate()-(dt.getUTCDay()+6)%7);const monday=dt.toISOString().slice(0,10);
  if(s.weekStart!==monday){s.weekStart=monday;s.weekLessons=0;s.weekXp=0;}
  s.dailyChallengeClaimed=s.dailyChallengeRewardedOn===day;
  const days = s.lastStudyDay ? Math.round((Date.parse(day)-Date.parse(s.lastStudyDay))/86400000) : 0;
  if(s.lastStudyDay !== day) s.todayXp=0;
  if(days>1) s.streak=0;
  return s;
}
const errorId = (e:Mistake) => JSON.stringify([e.lessonId,e.question,e.answer,e.correctAnswer,e.explanation]);
function mistakes(v:unknown,id?:string):Mistake[] {
  if(!Array.isArray(v) || v.length>(id?30:200)) return bad('Список ошибок слишком большой.');
  return v.map((raw:unknown) => {
    const e=obj(raw,['lessonId','questionId','question','answer','correctAnswer','explanation']);
    return {...(e.questionId!==undefined?{questionId:str(e.questionId,180)}:{}),lessonId:lesson(e.lessonId??id),question:str(e.question,1200),answer:str(e.answer??'',600,true),
      correctAnswer:str(e.correctAnswer??'',600,true),explanation:str(e.explanation??'',1600,true)};
  });
}
function equipment(v:unknown):string[] {
  if(!Array.isArray(v)||v.length>6||v.some(i=>!isItem(i))||new Set(v).size!==v.length) return bad('Неизвестный или повторяющийся предмет.');
  return [...v] as string[];
}
export function complete(source:Progress,input:unknown,day:string):Progress {
  const b=obj(input,['lessonId','xp','coins','errors']);
  const id=lesson(b.lessonId);
  if ((b.xp!==undefined && b.xp!==30) || (b.coins!==undefined && b.coins!==15)) return bad('Неверный размер награды.');
  const submitted=mistakes(b.errors??[],id);
  const s=forDate(source,day);
  if(!s.completed.includes(id)){
  if(s.completed.length>=20000) throw new ConflictException('Достигнут предел истории профиля.');
  if(s.lastStudyDay!==day) s.streak++;
  s.lastStudyDay=day; s.xp+=30; s.todayXp+=30; s.coins+=15; s.level=1+Math.floor(s.xp/30);
  s.completed.push(id);s.weekLessons=(s.weekLessons||0)+1;s.weekXp=(s.weekXp||0)+30;
  }
  const found=new Set(s.errors.map(errorId));
  for(const e of submitted){const key=errorId(e); if(!found.has(key)){ s.errors.push(e);found.add(key); }}
  s.errors=s.errors.slice(-200);
  return s;
}
export function patch(source:Progress,input:unknown,day:string):Progress {
  const b=obj(input,['name','dailyGoal','coins','items','equipped','errors']);
  const s=forDate(source,day);
  if(b.name!==undefined) s.name=str(b.name,60);
  if(b.dailyGoal!==undefined){ if(![15,30,60].includes(b.dailyGoal as number)) return bad('Выберите цель: 15, 30 или 60 XP.'); s.dailyGoal=b.dailyGoal as number; }
  if(b.items!==undefined || b.coins!==undefined) {
    if(b.items===undefined || !Number.isSafeInteger(b.coins)) return bad('Укажите покупку и ожидаемый остаток.');
    const next=equipment(b.items), added=next.filter(i=>!s.items.includes(i));
    if(s.items.some(i=>!next.includes(i)) || added.length>1) return bad('За один раз можно приобрести один новый предмет.');
    const due=added.length?PRICES[added[0]]:0;
    if(s.coins<due) throw new ConflictException('Недостаточно монет.');
    if(b.coins!==s.coins-due) throw new ConflictException('Баланс изменился. Обновите комнату.');
    s.coins-=due; s.items=next;
  }
  if(b.equipped!==undefined){
    const next=equipment(b.equipped);
    if(next.some(i=>!s.items.includes(i))||next.filter(i=>wearables.has(i)).length>1) return bad('Предмет не куплен или занят слот одежды.');
    s.equipped=next;
  }
  if(b.errors!==undefined) {
    const keep=mistakes(b.errors), current=new Set(s.errors.map(errorId)), keys=new Set(keep.map(errorId));
    if(keys.size!==keep.length||[...keys].some(k=>!current.has(k))) throw new ConflictException('Список ошибок изменился. Обновите повторение.');
    s.errors=s.errors.filter(e=>keys.has(errorId(e)));
  }
  return s;
}

export function claim(source:Progress,day:string):Progress {
 const s=forDate(source,day);if(s.dailyChallengeClaimed)return s;
 if(s.todayXp<30)throw new ConflictException('Сначала заработайте 30 XP сегодня.');
 s.dailyChallengeRewardedOn=day;s.dailyChallengeClaimed=true;s.coins+=5;return s;
}