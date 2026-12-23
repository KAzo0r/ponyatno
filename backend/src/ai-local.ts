import { createHash } from 'node:crypto';
export type Quiz = {id:string,type:'choice'|'input'|'match',prompt:string,options?:string[],answer:string,explanation:string,pairs?:{left:string,right:string}[]};
export type Lesson = {id:string,title:string,explanation:string,questions:Quiz[]};
type Q = [number,number];
const gcd=(a:number,b:number):number=>b?gcd(b,a%b):Math.abs(a);
const rat=(a:number,b=1):Q=>{if(!b||!Number.isSafeInteger(a)||!Number.isSafeInteger(b))throw Error('fraction');const d=gcd(a,b)||1;return [a/d*Math.sign(b),Math.abs(b)/d];};
const add=(a:Q,b:Q)=>rat(a[0]*b[1]+b[0]*a[1],a[1]*b[1]);
const mul=(a:Q,b:Q)=>rat(a[0]*b[0],a[1]*b[1]);
const sub=(a:Q,b:Q)=>add(a,rat(-b[0],b[1]));
const div=(a:Q,b:Q)=>rat(a[0]*b[1],a[1]*b[0]);
const fmt=(a:Q)=>a[1]===1?String(a[0]):a[0]+'/'+a[1];
const n=(s:string)=>{if(!/^[+-]?\d{1,5}(?:[.,]\d{1,3})?$/.test(s))throw Error('number');const parts=s.replace(',','.').split('.');const b=10**(parts[1]?.length||0);return rat(Math.round(Number(s.replace(',','.'))*b),b);};
const mk=(s:string)=>'custom-'+createHash('sha256').update(s).digest('hex').slice(0,16);
function choice(id:string,prompt:string,options:string[],answer:string,explanation:string):Quiz{return{id,type:'choice',prompt,options,answer,explanation};}
function input(id:string,prompt:string,answer:string,explanation:string):Quiz{return{id,type:'input',prompt,answer,explanation};}
function match(id:string,prompt:string,t:[string,string][],explanation:string):Quiz{return{id,type:'match',prompt,pairs:t.map(([left,right])=>({left,right})),answer:t.map(x=>x[1]).join('|'),explanation};}
const fracQuiz=()=>[
choice('f1','Какой общий знаменатель удобно взять для 1/3 и 1/4?',['7','12','1'],'12','12 делится и на 3, и на 4.'),
input('f2','Заполни пропуск: 1/3 = __/12.','4','Умножь числитель и знаменатель на 4.'),
match('f3','Соедини равные дроби.',[['1/2','3/6'],['1/3','2/6'],['2/3','4/6']],'Числитель и знаменатель можно умножить на одно и то же ненулевое число.'),
input('f4','Самостоятельно: 3/4 − 1/6. Запиши несократимую дробь.','7/12','3/4 = 9/12, 1/6 = 2/12. Вычитаем: 7/12.')];
const eqQuiz=()=>[
choice('e1','Что сохранить, изменяя уравнение?',['Равенство обеих частей','Число слагаемых','Порядок записи'],'Равенство обеих частей','Обе части можно изменить одним и тем же обратимым действием.'),
input('e2','Вычтем 4 из обеих частей: 3x + 4 = 19 → 3x = __.','15','19 − 4 = 15.'),
match('e3','Соедини уравнение и его корень.',[['2x = 10','5'],['x + 3 = 10','7'],['x − 4 = 5','9']],'Проверь каждый корень подстановкой.'),
input('e4','Реши самостоятельно: 4x − 3 = 17. Сколько будет x?','5','Прибавь 3: 4x = 20. Подели обе части на 4.')];
const pctQuiz=()=>[
choice('p1','Что означает 1%?',['Одна десятая','Одна сотая','Одна целая'],'Одна сотая','Слово «процент» означает сотую часть.'),
input('p2','Вычисли 10% от 180.','18','Десятая часть: 180 ÷ 10 = 18.'),
match('p3','Соедини процент и дробь.',[['25%','1/4'],['50%','1/2'],['75%','3/4']],'Раздели процент на 100 и сократи дробь.'),
input('p4','Самостоятельно: сколько будет 15% от 80?','12','10% от 80 = 8, ещё 5% = 4. Всего 12.')];
function linear(s:string):[Q,Q]|null{
const c=s.replace(/\s/g,'').replace(/(\d)\*x/g,'$1x');
if(!/^[+-]?(?:\d{1,5}(?:[.,]\d{1,3})?x?|x)(?:[+-](?:\d{1,5}(?:[.,]\d{1,3})?x?|x))*$/.test(c))return null;
let k:Q=[0,1],b:Q=[0,1];for(const t of c.match(/[+-]?[^+-]+/g)||[]) {if(t.endsWith('x')){const z=t.slice(0,-1);k=add(k,z==='-'?[-1,1]:z==='+'||z===''?[1,1]:n(z));}else b=add(b,n(t));}return[k,b];}
export function localLesson(raw:string,simpler=false,other=false):Lesson|null{
const text=raw.toLowerCase().replace(/[−–—]/g,'-').replace(/[х𝑥]/g,'x').replace(/[×·]/g,'*').replace(/÷/g,':').replace(/\u00a0/g,' ').trim();
let kind:'frac'|'eq'|'pct', steps:string='', title:string='';
const generic=/^(?:(?:я\s+)?(?:не\s+понимаю|объясни(?:те)?|расскажи(?:те)?(?:\s+про)?|помоги(?:те)?(?:\s+с)?)\s+)?(?:обыкновенн\w* |линейн[а-яё]* |сложение |вычитание |умножение |деление )?(?:дроб[а-яё]*|уравнени[а-яё]*|процент[а-яё]*)[.!?\s]*$/iu;
try{
const frac=text.match(/(-?\d{1,4})\s*\/\s*(\d{1,4})\s*([+\-*:\/])\s*(-?\d{1,4})\s*\/\s*(\d{1,4})/);
const pct=text.match(/(-?\d{1,5}(?:[.,]\d{1,3})?)\s*(?:%|процент(?:а|ов)?)\s*(?:от|из)\s*(-?\d{1,5}(?:[.,]\d{1,3})?)/);
const eq=text.match(/([+\-\d.,*\sx]+)=([+\-\d.,*\sx]+)/);
const pure=(m:RegExpMatchArray)=>{let prefix=text.slice(0,m.index||0).trim();let suffix=text.slice((m.index||0)+m[0].length).trim();return /^(?:(?:реши(?:те)?(?:\s+уравнение)?|найди(?:те)?(?:\s+x)?|вычисли(?:те)?|сколько (?:будет|составляет)|пример|задание|упр\.?\s*\d+)\s*[:.]?\s*)*$/u.test(prefix)&&/^[.!?]*$/.test(suffix);};
if(frac&&pure(frac)){kind='frac';const a=rat(+frac[1],+frac[2]),b=rat(+frac[4],+frac[5]);const op=frac[3];const r=op==='+'?add(a,b):op==='-'?sub(a,b):op==='*'?mul(a,b):div(a,b);if(op==='+'||op==='-'){const d=a[1]/gcd(a[1],b[1])*b[1];steps='1. Берём общий знаменатель '+d+'.\n2. После приведения числители равны '+a[0]*d/a[1]+' и '+b[0]*d/b[1]+'.\n3. '+(op==='+'?'Складываем':'Вычитаем')+' числители, знаменатель не меняем. После сокращения: '+fmt(r)+'.';}else{steps='1. '+(op==='*'?'Оставляем обе дроби как есть.':'Заменяем деление умножением на перевёрнутую вторую дробь.')+'\n2. Перемножаем числители и знаменатели.\n3. Сокращаем результат: '+fmt(r)+'.';}}
else if(eq&&pure(eq)&&eq[0].includes('x')){const l=linear(eq[1]),r=linear(eq[2]);if(!l||!r)return null;kind='eq';const a=sub(l[0],r[0]),b=sub(r[1],l[1]);steps='1. Соберём все слагаемые с x слева, а числа справа, выполняя одинаковые действия с обеими частями.\n2. Получаем ('+fmt(a)+') · x = '+fmt(b)+'.\n3. '+(a[0]?'Делим обе части на '+fmt(a)+': x = '+fmt(div(b,a))+'.':b[0]?'Ноль не равен '+fmt(b)+', поэтому решений нет.':'Равенство верно при любом x.');}
else if(pct&&pure(pct)){kind='pct';const p=n(pct[1]),a=n(pct[2]);steps='1. Один процент от '+fmt(a)+' равен '+fmt(div(a,[100,1]))+'.\n2. Умножаем эту величину на '+fmt(p)+'.\n3. Ответ: '+fmt(div(mul(a,p),[100,1]))+'.';}
else if(generic.test(text)){kind=text.includes('дроб')?'frac':text.includes('уравнени')?'eq':'pct';}
else return null;
title=kind==='frac'?'Обыкновенные дроби':kind==='eq'?'Линейные уравнения':'Проценты от числа';
const intro=kind==='frac'?(simpler?'Представь пиццу: знаменатель показывает, на сколько равных кусочков её разделили. Числитель говорит, сколько таких кусочков взяли.':'Дробь показывает количество равных долей. Чтобы сложить или вычесть доли, сначала сделай их одного размера.') :kind==='eq'?(simpler?'Уравнение похоже на весы. Если снять одинаковый груз с обеих чаш, весы останутся в равновесии.':'Корень уравнения — число, при котором левая и правая части равны. Каждое действие выполняй с обеими частями.'):(simpler?'Представь 100 клеточек. Одна закрашенная клеточка — это 1%. Чтобы найти 1% от числа, раздели его на 100.':'Процент — сотая часть числа. Для p% от числа A вычисли A × p / 100.');
const ex=kind==='frac'?(other?'Другой пример: 1/4 + 1/2 = 1/4 + 2/4 = 3/4.':'Пример: 1/3 + 1/6 = 2/6 + 1/6 = 3/6 = 1/2.'):kind==='eq'?(other?'Другой пример: 5x − 4 = 16. Прибавляем 4: 5x = 20. Делим на 5: x = 4.':'Пример: 2x + 3 = 11. Вычитаем 3: 2x = 8. Делим на 2: x = 4.'):other?'Другой пример: 20% от 45 — это 45 × 20 / 100 = 9.':'Пример: 15% от 200 — это 200 × 15 / 100 = 30.';
return{id:mk(kind+':'+text),title,explanation:[intro,steps,ex].filter(Boolean).join('\n\n'),questions:kind==='frac'?fracQuiz():kind==='eq'?eqQuiz():pctQuiz()};
}catch{return null;}
}
export {rat,add,sub,mul,div,n,fmt,linear,gcd};
