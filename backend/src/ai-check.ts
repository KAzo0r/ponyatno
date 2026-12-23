import { createHash } from 'node:crypto';
import { rat,add,sub,mul,div,n,fmt,linear,gcd,localLesson,Lesson,Quiz } from './ai-local';
export type Language='ru'|'en'|'uz';
export const tr=(l:Language,r:string,e:string,u:string)=>l==='en'?e:l==='uz'?u:r;
export const supportedLang=(l:unknown)=>l===undefined||l==='ru'||l==='en'||l==='uz';
const norm=(t:string)=>t.toLowerCase().replace(/[–−—]/gu,'-').replace(/[х𝑥]/gu,'x').replace(/[×·]/gu,'*').replace(/[÷]/g,':').replace(/[‘’ʻʼ]/g,"'").trim();
function expression(t:string){
return norm(t).replace(/^(?:(?:реши(?:те)?(?:\s+уравнение)?|вычисли(?:те)?|найди(?:те)?(?:\s+x)?|сколько (?:будет|составляет)|solve(?:\s+(?:the\s+)?equation)?(?:\s+for\s+x)?|calculate|find(?:\s+x)?|what is|tenglamani yeching|tenglamani yech|hisoblang|toping)\s*[:.]?\s*)+/iu,'').replace(/[?.!]+$/,'').trim();
}
type Sol={kind:'eq'|'frac'|'pct',answer:string,steps:string[],eq?:boolean};
export function solveExact(t:string,l:Language):Sol|null{
try{
const s=expression(t),u=(a:string,b:string,c:string)=>tr(l,a,b,c);
let m=s.match(/^(-?\d{1,4})\s*\/\s*(\d{1,4})\s*([+\-*:\/])\s*(-?\d{1,4})\s*\/\s*(\d{1,4})$/);
if(m){const a=rat(+m[1],+m[2]),b=rat(+m[4],+m[5]),op=m[3];const r=op==='+'?add(a,b):op==='-'?sub(a,b):op==='*'?mul(a,b):div(a,b);
const d=a[1]/gcd(a[1],b[1])*b[1];
const step=op==='+'||op==='-'?u('Общий знаменатель: ','Common denominator: ','Umumiy maxraj: ')+d+'. '+a[0]*(d/a[1])+'/'+d+' '+op+' '+b[0]*(d/b[1])+'/'+d:
op==='*'?u('Перемножь числители и знаменатели.','Multiply the numerators and denominators.','Suratlarni hamda maxrajlarni o‘zaro ko‘paytiring.'):(fmt(a)+' × '+fmt(rat(b[1],b[0])));
return{kind:'frac',answer:fmt(r),steps:[step,u('Сокращаем: ','Reduce: ','Qisqartiramiz: ')+fmt(r)]};}
m=s.match(/^([+-]?\d{1,5}(?:[.,]\d{1,3})?)\s*(?:%|percent|процент(?:а|ов)?|foiz)\s*(?:от|из|of)\s*([+-]?\d{1,5}(?:[.,]\d{1,3})?)$/);
let p=m?.[1],amount=m?.[2];
if(!m){const uz=s.match(/^([+-]?\d{1,5}(?:[.,]\d{1,3})?)\s*(?:ning|dan)\s*([+-]?\d{1,5}(?:[.,]\d{1,3})?)\s*(?:%|foiz)(?:i|ini)?(?:\s+qancha)?$/);if(uz){amount=uz[1];p=uz[2];}}
if(p&&amount){const a=n(amount),v=n(p),r=fmt(div(mul(a,v),[100,1]));return{kind:'pct',answer:r,steps:['1% = '+fmt(div(a,[100,1])),fmt(a)+' × '+fmt(v)+' / 100 = '+r]};}
const pz=s.split('=');
if(pz.length===2&&s.includes('x')){const a=linear(pz[0]),b=linear(pz[1]);if(!a||!b)return null;const k=sub(a[0],b[0]),v=sub(b[1],a[1]);const answer=k[0]?fmt(div(v,k)):v[0]?'none':'all';
return{kind:'eq',answer,eq:true,steps:[u('Собери члены с x слева, числа справа.','Collect the x terms on the left and constants on the right.','x li hadlarni chapga, sonlarni o‘ngga o‘tkazing.'),'('+fmt(k)+') · x = '+fmt(v),answer==='none'?u('Решений нет.','No solution.','Yechim yo‘q.'):answer==='all'?u('Подходит любое действительное число.','Every real number is a solution.','Har qanday haqiqiy son yechim.'):u('Раздели обе части на ','Divide both sides by ','Ikkala tomonni quyidagiga bo‘ling: ')+fmt(k)+'. x = '+answer]};}
return null;
}catch{return null;}
}
function answerString(raw:string):string|null{
let s=norm(raw).split(/\r?\n/).map(x=>x.trim()).filter(Boolean).pop()||'';
s=s.replace(/^(?:ответ|answer|javob)\s*[:=]\s*/,'').replace(/[.!]$/,'').trim();
if(/^(?:решений нет|нет решений|no solutions?|none|∅|yechim yo'q|yechimi yo'q)$/.test(s))return 'none';
if(/^(?:любое (?:действительное )?число|любое x|все действительные числа|all real numbers|all real x|all|har qanday (?:haqiqiy )?son|barcha haqiqiy sonlar)$/.test(s))return 'all';
s=s.replace(/^x\s*=\s*/,'').replace(/\s/g,'');try{if(/^[+-]?\d{1,8}\/[+-]?\d{1,8}$/.test(s)){const a=s.split('/');return fmt(rat(+a[0],+a[1]));}if(/^[+-]?\d{1,8}(?:[.,]\d{1,7})?$/.test(s)){const a=s.replace(',','.').split('.');const neg=s.startsWith('-');return fmt(rat((neg?-1:1)*Number(a[0].replace(/^[+-]/,'')+(a[1]||'')),10**(a[1]?.length||0)));}}catch{}
return null;
}
export function checkSolution(text:string,solution:string,l:Language){
const s=solveExact(text,l),m=(a:string,b:string,c:string)=>tr(l,a,b,c);if(!s)return{correct:null,feedback:m('Автопроверка не знает этот тип задачи. Сейчас она проверяет линейные уравнения, две дроби и процент от числа.','This checker handles linear equations, two-fraction calculations and percentages of a number. It cannot grade this problem.','Tekshiruvchi chiziqli tenglama, ikki kasrli ifoda va sonning foizini tekshiradi. Bu masalani baholay olmaydi.'),steps:[],mode:'unsupported'};
const got=answerString(solution);if(got===null)return{correct:null,feedback:m('Запиши итог отдельной последней строкой: число, дробь, x = число, «решений нет» или «любое число».','Write a final line such as a number, fraction, x = number, “no solution” or “all real numbers”.','Oxirgi qatorda son, kasr, x = son, “yechim yo‘q” yoki “har qanday son” deb yozing.'),steps:[],mode:'local'};
return{correct:got===s.answer,feedback:got===s.answer?m('Итог верный. Отдельные строки твоего решения не оценивались.','Your final answer is correct. Individual steps were not graded.','Yakuniy javob to‘g‘ri. Alohida qadamlar baholanmadi.'):m('Итог отличается. Сверь свои записи с шагами ниже.','The final answer differs. Compare your work with the steps below.','Yakuniy javob boshqacha. Yozganlaringizni quyidagi qadamlar bilan solishtiring.'),steps:s.steps,mode:'local'};
}

function localizedQuestions(kind:'eq'|'frac'|'pct',lang:'en'|'uz'):Quiz[]{
const uz=lang==='uz',t=(a:string,b:string)=>uz?b:a;
const choice=(id:string,prompt:string,options:string[],answer:string,explanation:string):Quiz=>({id,type:'choice',prompt,options,answer,explanation});
const input=(id:string,prompt:string,answer:string,explanation:string):Quiz=>({id,type:'input',prompt,answer,explanation});
const match=(id:string,prompt:string,a:[string,string][],explanation:string):Quiz=>({id,type:'match',prompt,pairs:a.map(([left,right])=>({left,right})),answer:a.map(p=>p[1]).join('|'),explanation});
if(kind==='eq')return[
choice('e1',t('Which equation has the same solution as x + 3 = 10?','Qaysi tenglama x + 3 = 10 bilan bir xil yechimga ega?'),['x = 13','x = 7','x = 10'],'x = 7',t('Subtract 3 from both sides.','Har ikki tomondan 3 ni ayiring.')),
input('e2',t('Subtract 4 from both sides: 3x + 4 = 19 → 3x = __.','Har ikki tomondan 4 ni ayiring: 3x + 4 = 19 → 3x = __.'),'15','19 − 4 = 15.'),
match('e3',t('Match each equation with its root.','Tenglamani ildizi bilan moslang.'),[['2x = 10','5'],['x + 3 = 10','7'],['x − 4 = 5','9']],t('Substitute each number to check.','Tekshirish uchun sonni o‘rniga qo‘ying.')),
input('e4',t('Solve 4x − 3 = 17. What is x?','4x − 3 = 17 ni yeching. x nechaga teng?'),'5','4x = 20 → x = 5.')];
if(kind==='pct')return[
choice('p1',t('One percent equals…','Bir foiz nimaga teng?'),['1/10','1/100','1/1000'],'1/100',t('1% means one out of one hundred.','1% yuzdan bir ulushdir.')),
input('p2',t('What is 10% of 180?','180 ning 10 foizi qancha?'),'18','180 / 10 = 18.'),
match('p3',t('Match each percentage to a fraction.','Foizni kasr bilan moslang.'),[['25%','1/4'],['50%','1/2'],['75%','3/4']],t('Divide by 100 and reduce.','100 ga bo‘lib qisqartiring.')),
input('p4',t('Find 15% of 80.','80 ning 15 foizini toping.'),'12','80 × 15 / 100 = 12.')];
return[
choice('f1',t('Choose a common denominator for 1/3 and 1/4.','1/3 va 1/4 uchun umumiy maxrajni tanlang.'),['7','12','1'],'12',t('Both 3 and 4 divide 12.','12 ham 3 ga, ham 4 ga bo‘linadi.')),
input('f2',t('Fill in: 1/3 = __/12.','Bo‘sh joyni to‘ldiring: 1/3 = __/12.'),'4',t('Multiply numerator and denominator by 4.','Surat va maxrajni 4 ga ko‘paytiring.')),
match('f3',t('Match equal fractions.','Teng kasrlarni moslang.'),[['1/2','3/6'],['1/3','2/6'],['2/3','4/6']],t('Multiplying both parts by the same nonzero number preserves the value.','Surat va maxrajni bir xil noldan farqli songa ko‘paytirish qiymatni o‘zgartirmaydi.')),
input('f4',t('Compute 3/4 − 1/6 as a reduced fraction.','3/4 − 1/6 ni qisqartirilgan kasr ko‘rinishida yozing.'),'7/12','9/12 − 2/12 = 7/12.')];
}
export function localizedLesson(text:string,lang:Language,simpler=false,other=false):Lesson|null{
const raw=localLesson(text,simpler,other);if(lang==='ru'&&raw)return raw;
const s=solveExact(text,lang),z=expression(text);let kind=s?.kind;
if(!kind&&raw)kind=raw.questions[0].id.startsWith('e')?'eq':raw.questions[0].id.startsWith('p')?'pct':'frac';
if(!kind){
if(/^(?:explain |i (?:do not|don't) understand )?(?:(?:linear )?equations?|tenglama(?:lar)?(?:ni tushuntir)?)$/u.test(z))kind='eq';
else if(/^(?:explain |i (?:do not|don't) understand )?(?:fractions?|kasr(?:lar)?(?:ni tushuntir)?)$/u.test(z))kind='frac';
else if(/^(?:explain |i (?:do not|don't) understand )?(?:percent(?:age)?s?|foiz(?:lar)?(?:ni tushuntir)?)$/u.test(z))kind='pct';}
if(!kind)return null;
const ru=localLesson(kind==='eq'?'Уравнения':kind==='frac'?'Дроби':'Проценты',simpler,other)!;
if(lang==='ru')return {...ru,explanation:[...(s?.steps||[]),ru.explanation].join('\n\n')};
const t=(a:string,b:string)=>lang==='uz'?b:a;
const title=kind==='eq'?t('Linear equations','Chiziqli tenglamalar'):kind==='pct'?t('Percentages of a number','Sonning foizi'):t('Working with fractions','Oddiy kasrlar');
const intro=kind==='eq'?(simpler?t('An equation is like balanced scales. Remove the same weight from both sides and they stay level.','Tenglama muvozanatdagi tarozi kabi. Ikki palladan teng yuk olinsa, muvozanat saqlanadi.'):t('A root makes both sides equal. Apply the same reversible operation to both sides.','Ildiz tenglamaning ikki tomonini teng qiladi. Har ikki tomonda bir xil qaytariladigan amalni bajaring.')):kind==='pct'?(simpler?t('Imagine a grid of 100 squares. One square is one percent.','100 katakni tasavvur qiling. Bitta katak bir foizga teng.'):t('For p percent of a number A, multiply A by p and divide by 100.','A sonining p foizini topish uchun A ni p ga ko‘paytirib, 100 ga bo‘ling.')):(simpler?t('Think of equal pizza slices. The denominator is the number of slices in the whole, the numerator is how many you take.','Pitsa teng bo‘laklarga bo‘lingan. Maxraj barcha bo‘laklar sonini, surat esa nechta bo‘lak olinganini ko‘rsatadi.'):t('A fraction counts equal parts. For addition and subtraction, first give the fractions the same denominator.','Kasr teng ulushlar sonini ko‘rsatadi. Qo‘shish va ayirishda avval umumiy maxrajga keltiring.'));
const ex=kind==='eq'?(other?'5x − 4 = 16 → 5x = 20 → x = 4':'2x + 3 = 11 → 2x = 8 → x = 4'):kind==='pct'?(other?'45 × 20 / 100 = 9':'200 × 15 / 100 = 30'):(other?'1/4 + 1/2 = 1/4 + 2/4 = 3/4':'1/3 + 1/6 = 2/6 + 1/6 = 1/2');
return{id:raw?.id??(ru.id+'-'+createHash('sha256').update(text).digest('hex').slice(0,8)),title,explanation:[intro,...(s?.steps||[]),(other?t('Another example: ','Boshqa misol: '):t('Example: ','Misol: '))+ex].join('\n\n'),questions:localizedQuestions(kind,lang)};
}



