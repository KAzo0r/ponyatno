import {BadRequestException} from '@nestjs/common';
import {randomBytes,scrypt as derive,timingSafeEqual,createHash} from 'node:crypto';
import {promisify} from 'node:util';
import type {Request,Response,CookieOptions} from 'express';
export const hash=(s:string)=>createHash('sha256').update(s).digest('hex');
const scrypt=promisify(derive);
export async function passwordHash(p:string){const salt=randomBytes(16).toString('hex');return 'scrypt1$'+salt+'$'+((await scrypt(p,salt,64)) as Buffer).toString('hex');}
export async function passwordMatch(p:string,encoded:string|null){const [,salt,stored]=(encoded||'').split('$');const actual=(await scrypt(p,salt||'00000000000000000000000000000000',64)) as Buffer;const expected=Buffer.from(stored||'','hex');return expected.length===actual.length && timingSafeEqual(actual,expected);}
export const bad=(s='Проверьте поля формы.'):never=>{throw new BadRequestException(s)};
export function shape(v:unknown,keys:string[]):Record<string,any>{if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).some(k=>!keys.includes(k))) return bad();return v as Record<string,any>;}
export function txt(v:unknown,max:number,empty=false):string{if(typeof v!=='string'||v.length>max||(!empty&&!v.trim())||/[\u0000-\u001f]/.test(v))return bad();return v.trim();}
export function mail(v:unknown){const s=txt(v,254).toLowerCase();if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s))return bad('Введите адрес почты.');return s;}
export function passwd(v:unknown,min=8){if(typeof v!=='string'||v.length<min||v.length>128)return bad('Пароль должен содержать от '+min+' до 128 символов.');return v;}
export function token(req:Request,key='pn_session'){const v=String(req.headers.cookie||'').split(';').map(p=>p.trim()).find(p=>p.startsWith(key+'='));return v?v.slice(key.length+1):'';}
export function cookieOpts(maxAge?:number):CookieOptions {return {httpOnly:true,sameSite:'strict',secure:process.env.COOKIE_SECURE==='true'||process.env.NODE_ENV==='production'&&process.env.COOKIE_SECURE!=='false',path:'/api',...(maxAge===undefined?{}:{maxAge})};}
export function profileInput(raw:unknown){
 const b=shape(raw,['name','avatar','grade','subjects','goal','preferences']);const data:Record<string,any>={};
 if('name' in b)data.name=txt(b.name,55);
 if('avatar'in b){const v=txt(b.avatar,42);if(!/^[\w-]+$/.test(v))return bad();data.avatar=v;}
 if('grade'in b){if(!Number.isInteger(b.grade)||b.grade<1||b.grade>12)return bad('Выберите класс от 1 до 12.');data.grade=b.grade;}
 if('subjects'in b){if(!Array.isArray(b.subjects)||b.subjects.length>16||b.subjects.some((s:any)=>typeof s!=='string'||!/^[a-z0-9_-]{1,48}$/i.test(s)))return bad();data.subjects=Array.from(new Set(b.subjects));}
 if('goal'in b)data.goal=txt(b.goal,180,true);
 if('preferences'in b){const p=shape(b.preferences,['theme','lang','fontSize','sound']);
  if(p.theme!==undefined&&!['light','dark','system','auto'].includes(p.theme)||p.lang!==undefined&&!['ru','en','uz'].includes(p.lang)||p.fontSize!==undefined&&!['small','normal','medium','large'].includes(p.fontSize)||p.sound!==undefined&&typeof p.sound!=='boolean')return bad('Неизвестная настройка.');data.preferences=p;}
 return data;
}

/** Long passphrases, no forced symbols; reject common or repeated patterns only on create/change. */
export function enforceNewPassword(v:unknown):string{
 const p=passwd(v,15);const n=p.toLowerCase().normalize('NFKC').replace(/[\s!@#$%^&*()_+.,\-]/g,'');
 if(/^(?:password|пароль|qwerty|123456|letmein|admin|iloveyou|abc123|welcome|123qwe)[\d!@#$%^&*()_+.,\-]*$/i.test(n)||/^([a-zа-я0-9])\1{5,}$/i.test(n)||/^(?:0123456789|1234567890)+$/i.test(n)||/^(?:qwertyuiop|asdfghjkl|zxcvbnm)+$/i.test(n)||new Set(n).size<4)return bad('Выбери длинную уникальную фразу для пароля.');
 return p;
}

