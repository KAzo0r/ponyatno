const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const {PrismaClient}=require('../backend/node_modules/@prisma/client');
const {passwordHash}=require('../backend/dist/auth.input.js');
const db=new PrismaClient();
const base=process.env.TEST_API_URL||'http://127.0.0.1:4322/api';
const suffix=randomUUID().slice(0,10);
const email=n=>'qa-'+n+'-'+suffix+'@ponyatno.test';
const initial='QATest!'+randomUUID();
const changed='QAChanged!'+randomUUID();
const ids=[], customId='qa-lesson-'+suffix, subjectId='qa-subject-'+suffix;
let checks=0;
const pass=s=>{checks++;console.log('PASS '+s)};
async function call(url,method='GET',data,cookie=''){
 const res=await fetch(base+url,{method,headers:{...(data===undefined?{}:{'content-type':'application/json'}),...(cookie?{cookie}:{} )},...(data===undefined?{}:{body:JSON.stringify(data)})});
 const json=await res.json().catch(()=>null), raw=res.headers.getSetCookie?.()||[res.headers.get('set-cookie')].filter(Boolean);
 return {status:res.status,data:json,cookie:raw[0]?.split(';')[0]||'',raw};
}
const ok=r=>{assert.ok(r.status>=200&&r.status<300,JSON.stringify(r.data));return r.data};
(async()=>{
 try{
  assert.equal((await call('/progress/demo')).status,401);
  assert.equal((await call('/admin/stats')).status,401);pass('Anonymous progress and admin denied');
  assert.ok([400,403].includes((await call('/auth/register','POST',{name:'QA',email:email('escalate'),password:initial,role:'admin'})).status));
  pass('Registration cannot set admin role');
  const a=await call('/auth/register','POST',{name:'QA Learner',email:email('a'),password:initial});
  const b=await call('/auth/register','POST',{name:'QA Friend',email:email('b'),password:initial});
  const aa=ok(a),bb=ok(b); const au=aa.account||aa.user||aa,bu=bb.account||bb.user||bb;ids.push(au.id,bu.id);assert.equal(au.role,'user');assert.equal(bu.role,'user');assert.ok(a.cookie&&b.cookie);
  assert.ok(a.raw.join(';').toLowerCase().includes('httponly'));assert.ok(a.raw.join(';').toLowerCase().includes('samesite=strict'));
  assert.equal((await call('/admin/stats','GET',undefined,a.cookie)).status,403);
  assert.equal((await call('/auth/profile','PATCH',{role:'admin'},a.cookie)).status,400);
  pass('Secure cookies, user role and server 403 checks');
  const state=ok(await call('/progress/demo','GET',undefined,a.cookie));assert.equal(state.xp,0);
  const reward=ok(await call('/progress/demo/complete','POST',{lessonId:'qa-lesson-'+suffix,xp:30,coins:15,errors:[]},a.cookie));assert.equal(reward.xp,30);assert.equal(reward.level,2);
  const retry=ok(await call('/progress/demo/complete','POST',{lessonId:'qa-lesson-'+suffix,xp:30,coins:15,errors:[]},a.cookie));assert.equal(retry.xp,30);
  assert.equal(ok(await call('/progress/demo','GET',undefined,b.cookie)).xp,0);
  pass('Per-account PostgreSQL progress isolated and reward deduplicated');
  const daily=ok(await call('/progress/demo/challenge','POST',{},a.cookie));assert.equal(daily.coins,20);
  const daily2=await call('/progress/demo/challenge','POST',{},a.cookie);if(daily2.status<300)assert.equal(daily2.data.coins,20);else assert.ok([400,409].includes(daily2.status));
  pass('Daily reward once');
  ok(await call('/auth/profile','PATCH',{name:'QA Learner Updated',grade:8,avatar:'fox',subjects:['math','english'],goal:'Контрольная',preferences:{theme:'dark',lang:'uz',fontSize:'large',sound:false}},a.cookie));
  let me=ok(await call('/auth/me','GET',undefined,a.cookie));me=me.account||me.user||me;assert.equal(me.grade,8);assert.equal(me.preferences.lang,'uz');assert.equal(me.preferences.theme,'dark');assert.equal(me.preferences.sound,false);
  pass('Profile and three-language appearance persisted');
  ok(await call('/friends/request','POST',{email:email('b')},a.cookie));
  const pending=ok(await call('/friends','GET',undefined,b.cookie));assert.equal(pending.incoming.length,1);
  let inv=pending.incoming[0].id;assert.ok([403,409,404].includes((await call('/friends/'+inv,'PATCH',{action:'accept'},a.cookie)).status));ok(await call('/friends/'+inv,'PATCH',{action:'accept'},b.cookie));
  const friends=ok(await call('/friends','GET',undefined,a.cookie));assert.equal(friends.friends.length,1);assert.equal(friends.friends[0].target,20);assert.equal(friends.friends[0].total,1);pass('Friend request consent and weekly shared goal');
  const report=ok(await call('/reports','POST',{lessonId:customId,questionId:'qa-q',message:'QA question report'},a.cookie));assert.equal(report.status,'open');pass('Question report persisted');
  const adm=await db.account.create({data:{email:email('admin'),name:'QA Admin',role:'admin',passwordHash:await passwordHash(initial),mustChangePassword:true}});ids.push(adm.id);
  const adminLogin=await call('/auth/login','POST',{email:adm.email,password:initial});ok(adminLogin);assert.ok(adminLogin.cookie);
  assert.equal((await call('/admin/stats','GET',undefined,adminLogin.cookie)).status,403);pass('Initial admin password change required');
  const cp=await call('/auth/password','POST',{currentPassword:initial,newPassword:changed},adminLogin.cookie);ok(cp);
  const al=await call('/auth/login','POST',{email:adm.email,password:changed});ok(al);
  const stats=ok(await call('/admin/stats','GET',undefined,al.cookie));assert.ok(typeof stats.users==='number');
  const users=ok(await call('/admin/users','GET',undefined,al.cookie));assert.ok(Array.isArray(users));
  assert.ok(!JSON.stringify(users).includes('passwordHash'));assert.ok(!JSON.stringify(users).includes('tokenHash'));
  ok(await call('/admin/users/'+bu.id,'PATCH',{name:'QA Edited',grade:9},al.cookie));
  assert.equal((await call('/admin/users/'+bu.id,'PATCH',{role:'admin'},al.cookie)).status,400);
  ok(await call('/admin/subjects','POST',{id:subjectId,title:'QA subject'},al.cookie));
  const lesson={id:customId,subjectId,data:{id:customId,subjectId,title:'QA v2',grade:7,description:'QA',icon:'Q',color:'#7066D9',explanation:'2 + 2 = 4',questions:[{id:'qa-q',type:'choice',prompt:'2 + 2?',options:['4','5'],answer:'4',explanation:'2 + 2 = 4'}]}};
  ok(await call('/admin/lessons','POST',lesson,al.cookie));lesson.data.title='QA v2 edited';ok(await call('/admin/lessons/'+customId,'PATCH',lesson,al.cookie));
  const list=ok(await call('/lessons','GET',undefined,a.cookie));assert.ok(list.lessons.some(x=>x.id===customId&&x.title==='QA v2 edited'));
  ok(await call('/admin/lessons/'+customId,'DELETE',undefined,al.cookie));
  const reports=ok(await call('/admin/reports','GET',undefined,al.cookie));
  assert.ok((Array.isArray(reports)?reports:reports.reports||[]).some(x=>x.id===report.id));
  ok(await call('/admin/reports/'+report.id,'PATCH',{status:'resolved'},al.cookie));pass('Admin stats, user edit, subject and lesson CRUD, report moderation');
  ok(await call('/auth/logout','POST',{},a.cookie));assert.equal((await call('/auth/me','GET',undefined,a.cookie)).status,401);pass('Logout revokes session');
  console.log('ALL V2 API CHECKS PASSED: '+checks);
 }finally{
   if(ids.length){await db.learningProfile.deleteMany({where:{id:{in:ids}}});await db.account.deleteMany({where:{id:{in:ids}}});}
   await db.lessonContent.deleteMany({where:{id:customId}});
   await db.subjectContent.deleteMany({where:{id:subjectId}});
   await db.$disconnect();
 }
})().catch(e=>{console.error(e);process.exitCode=1});
