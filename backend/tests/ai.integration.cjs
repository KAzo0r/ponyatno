/* Run after TypeScript compilation, with the local API started.
   node --test tests/ai.integration.cjs. No real API keys or paid requests. */
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const sharp=require('sharp');
const {localLesson}=require('../dist/ai-local');
const {validateCloudLesson}=require('../dist/ai-cloud');
const ROOT='http://127.0.0.1:'+(process.env.PORT||4322)+'/api/ai';
require('dotenv').config({quiet:true});
const {before,after}=require('node:test');const {randomUUID,randomBytes}=require('node:crypto');
const {PrismaClient}=require('@prisma/client');
let session='',createdId='';const testEmail='qa-ai-'+randomUUID()+'@example.test';
before(async()=>{const r=await fetch(ROOT.replace(/\/ai$/,'/auth/register'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:testEmail,name:'QA AI',password:'Q!'+randomBytes(18).toString('hex')})});assert.equal(r.status,201);createdId=(await r.json()).id;session=(r.headers.get('set-cookie')||'').split(';')[0];assert.ok(session);});
after(async()=>{if(createdId){const db=new PrismaClient();try{await db.account.deleteMany({where:{id:createdId,email:testEmail}});}finally{await db.$disconnect();}}});
const post=(name,b)=>fetch(ROOT+'/'+name,{method:'POST',headers:{'content-type':'application/json',Cookie:session},body:JSON.stringify(b)});
const upload=(buf,type,name)=>{const form=new FormData();form.set('photo',new Blob([buf],{type}),name);return fetch(ROOT+'/recognize',{method:'POST',headers:{Cookie:session},body:form});};
test('Local exact solutions and honest unsupported fallback',()=>{
 for(const [s,end] of [['1/4 + 1/2','3/4'],['1/2 * 2/3','1/3'],['9/10 : 3/5','3/2'],['2x + 3 = x + 5','x = 2'],['2x = 2x','любом x'],['2x = 2x+1','решений нет'],['7,5% от 200','15.']])assert.ok(localLesson(s)?.explanation.includes(end),s);
 for(const s of ['2x + 1 = 4 = 5','1/2 + 1/3 + 1/4','1/0 + 1/2','Сколько квадратных метров в саду?'])assert.equal(localLesson(s),null,s);
});
test('V3 model response validation rejects inconsistent answers',()=>{
const lesson=localLesson('Уравнения');const valid=validateCloudLesson(lesson,'Уравнения');assert.equal(valid.questions.length,4);
const bad=structuredClone(lesson);bad.questions[0].answer='NOT AN OPTION';assert.throws(()=>validateCloudLesson(bad,'x'));
});

test('API reads an actual JPEG and solves its exact statement in local mode',async()=>{
 const image=await fs.readFile(path.resolve(__dirname,'../../frontend/public/demo-task.jpg'));const response=await upload(image,'image/jpeg','demo.jpg');assert.ok(response.ok);const o=await response.json();assert.equal(o.mode,'local-ocr');assert.match(o.text.replace(/\s/g,''),/3[xх]\+5=20/i);
 const r=await post('explain',{text:o.text});assert.ok(r.ok);const e=await r.json();assert.equal(e.mode,'local');assert.match(e.lesson.explanation,/x = 5/);assert.deepEqual(new Set(e.lesson.questions.map(q=>q.type)),new Set(['match','input','choice']));
 const r2=await post('explain',{text:o.text,simpler:true,otherExample:true});const e2=await r2.json();assert.match(e2.lesson.explanation,/весы/);assert.match(e2.lesson.explanation,/Другой пример/);assert.equal(e2.lesson.id,e.lesson.id);
});
test('Actual WebP text is read, proving the OCR is not tied to the demo card',async()=>{
 const svg=Buffer.from('<svg width="1000" height="240" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="white"/><text x="90" y="155" font-family="Arial" font-size="80" fill="black">2x + 9 = 27</text></svg>');
 const b=await sharp(svg).webp().toBuffer();const r=await upload(b,'image/webp','sample.webp');const o=await r.json();assert.equal(o.mode,'local-ocr');assert.match(o.text.replace(/\s/g,''),/2[xх]\+9=27/i);
});
test('Blank PNG requests manual correction; invalid files/parameters get clear errors',async()=>{
 const blank=await sharp({create:{width:100,height:90,channels:3,background:'#ffffff'}}).png().toBuffer();
 const r=await upload(blank,'image/png','blank.png');const o=await r.json();assert.equal(o.mode,'manual');assert.equal(o.text,'');
 for(const [buffer,mime] of [[Buffer.from('not image'),'image/png'],[blank,'image/jpeg'],[blank,'image/svg+xml']]){const e=await upload(buffer,mime,'file');assert.equal(e.status,400);}
 assert.equal((await post('explain',{text:'неизвестная местность',localOnly:true})).status,422);
 assert.equal((await post('explain',{text:'Дроби',simpler:'true'})).status,400);
 const status=await fetch(ROOT+'/status',{headers:{Cookie:session}}).then(r=>r.json());assert.equal(status.localOcr,true);
});

test('V2: private checker, translated feedback, exact answers and unsupported states',async()=>{
const unauth=await fetch(ROOT+'/check',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:'x=1',solution:'1'})});assert.equal(unauth.status,401);
for(const [text,solution,lang,correct] of [['Solve the equation: 3x + 5 = 20','3x=15\nAnswer: x=5','en',true],['3x+5=20','4','ru',false],['200 ning 15 foizi','Javob: 30','uz',true],['1/4 + 1/2','6/8','en',true],['1/4 + 1/2','0.75','en',true],['1/4 + 1/2','a lot','en',null],['2x=x+x','har qanday haqiqiy son','uz',true],['3x=3x+7','yechim yo‘q','uz',true],['3(2x+7)=42','x=3','en',null],['1/0 + 1/2','0','ru',null]]){
 const r=await post('check',{text,solution,lang});assert.ok(r.ok);const a=await r.json();assert.equal(a.correct,correct,text);assert.ok(a.feedback);assert.ok(Array.isArray(a.steps));if(correct!==null)assert.ok(a.steps.length>0);}
for(const [lang,term] of [['en','Linear equations'],['uz','Chiziqli tenglamalar']]){const r=await post('explain',{text:'3x+5=20',lang,simpler:true,otherExample:true});assert.ok(r.ok);const a=await r.json();assert.equal(a.lesson.title,term);assert.match(a.lesson.explanation,/x = 5/);assert.equal(a.lesson.questions.length,4);}
const jpeg=await fs.readFile(path.resolve(__dirname,'../../frontend/public/demo-task.jpg'));const form=new FormData();form.set('photo',new Blob([jpeg],{type:'image/jpeg'}),'test.jpg');form.set('lang','uz');form.set('cloud','false');const r=await fetch(ROOT+'/recognize',{method:'POST',headers:{Cookie:session},body:form});assert.ok(r.ok);const o=await r.json();assert.match(o.warning,/Matnni/);
});
test('All 20 extra topics contain real questions and translations in three languages',async()=>{
const {pathToFileURL}=require('node:url');const {extraCurriculum}=await import(pathToFileURL(path.resolve(__dirname,'../../frontend/src/curriculum-extra.js')).href);
const sets=['ru','en','uz'].map(extraCurriculum);
for(const v of sets){assert.equal(v.topics.length,20);assert.equal(v.subjects.length,6);const ids=new Set();for(const t of v.topics){const ls=v.lessons[t.id];assert.equal(ls.questions.length,3);assert.ok(ls.explanation.length>25);for(const q of ls.questions){assert.ok(!ids.has(q.id));ids.add(q.id);assert.ok(q.prompt&&q.answer&&q.explanation);if(q.type==='choice'){assert.equal(new Set(q.options).size,3);assert.ok(q.options.includes(q.answer));}}}assert.equal(ids.size,60);}
for(const t of sets[0].topics){const ls=sets.map(v=>v.lessons[t.id]);assert.equal(new Set(ls.map(l=>l.explanation)).size,3,t.id);assert.deepEqual(ls[0].questions.map(q=>q.id),ls[2].questions.map(q=>q.id));}
});

test('V3: authenticated API returns provider capabilities; offline 40-topic catalogue and grade bounds',async()=>{
 const caps=await fetch(ROOT+'/status',{headers:{Cookie:session}}).then(r=>r.json());assert.equal(typeof caps.localModelAvailable,'boolean');assert.equal(caps.externalAvailable,caps.cloudAvailable);assert.ok(caps.localOcr);assert.ok(Array.isArray(caps.providers));assert.ok(caps.providers.every(id=>['local-primary','local-fallback','groq'].includes(id)));
 const offline=await post('explain',{text:'bio-light',localOnly:true,cloud:false,lang:'en',grade:5});assert.ok(offline.ok);const a=await offline.json();assert.equal(a.mode,'local');assert.equal(a.cached,false);assert.match(a.lesson.title,/photosynthesis/i);assert.equal(a.lesson.questions.length,3);
 assert.equal((await post('explain',{text:'fractions',grade:21})).status,400);
 assert.equal((await post('check',{text:'x = 3',solution:'3',lang:'en',grade:4})).status,201);
});

