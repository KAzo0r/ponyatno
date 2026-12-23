// node --env-file=.env --test tests/postgres.integration.cjs
// An ephemeral HTTP port and randomly named records isolate this test from real pupils.
require('reflect-metadata');
const {test}=require('node:test'),assert=require('node:assert/strict');
const {randomUUID,randomBytes}=require('node:crypto');
const {NestFactory}=require('@nestjs/core'),{AppModule}=require('../dist/app.module');
const {PrismaService}=require('../dist/auth.module'),{passwordHash}=require('../dist/auth.input');
test('PostgreSQL + HTTP: two accounts, isolated rewards/profile, forced admin password change and revocation',async()=>{
 const app=await NestFactory.create(AppModule,{logger:false});
 app.setGlobalPrefix('api');await app.listen(0,'127.0.0.1');const db=app.get(PrismaService);
 const base='http://127.0.0.1:'+app.getHttpServer().address().port+'/api/';
 const prefix='qa-'+randomUUID(),emails=['a','b','admin'].map(i=>prefix+i+'@example.test');
 const pass=()=>'T!'+randomBytes(16).toString('hex'),p=pass(),newp=pass();
 async function api(method,path,session,body){const res=await fetch(base+path,{method,headers:{...(body?{'Content-Type':'application/json'}:{}),...(session?{Cookie:session}:{})},...(body?{body:JSON.stringify(body)}:{})});let value=null;try{value=await res.json()}catch{};const raw=res.headers.get('set-cookie')||'';return {status:res.status,value,raw,cookie:raw.split(';')[0]};}
 try{
  assert.equal((await api('GET','progress/demo')).status,401);assert.equal((await api('GET','ai/status')).status,401);
  assert.equal((await api('POST','auth/register','',{email:emails[0],name:'No',password:p,role:'admin'})).status,400);
  const a=await api('POST','auth/register','',{email:emails[0],name:'А',password:p}), b=await api('POST','auth/register','',{email:emails[1],name:'Б',password:p});assert.equal(a.status,201);assert.equal(b.status,201);assert.equal(a.value.role,'user');assert.match(a.raw,/httponly/i);assert.match(a.raw,/samesite=strict/i);assert.ok(!JSON.stringify(a.value).includes(p));assert.ok(!('passwordHash' in a.value));
  assert.equal((await api('GET','admin/stats',a.cookie)).status,403);
  assert.equal((await api('GET','auth/me',a.cookie)).value.email,emails[0]);
  const calls=await Promise.all([1,2,3,4].map(()=>api('POST','progress/demo/complete',a.cookie,{lessonId:'fractions',xp:30,coins:15,errors:[]})));assert.ok(calls.every(x=>x.status===200));
  assert.equal((await api('GET','progress/demo',a.cookie)).value.xp,30);assert.equal((await api('GET','progress/demo',b.cookie)).value.xp,0);
  const first=await api('POST','progress/demo/challenge',a.cookie,{});assert.equal(first.value.coins,20);assert.equal((await api('POST','progress/demo/challenge',a.cookie,{})).value.coins,20);assert.equal(first.value.weekLessons,1);
  const update=await api('PATCH','auth/profile',a.cookie,{name:'Лина',grade:8,subjects:['english'],preferences:{theme:'dark'},goal:'Понимать уравнения'});assert.equal(update.value.grade,8);
  assert.equal((await api('GET','auth/me',b.cookie)).value.grade,7);
  const login=await api('POST','auth/login','',{email:emails[0],password:p});assert.equal(login.status,200);
  const updated=await api('POST','auth/password',a.cookie,{currentPassword:p,newPassword:newp});assert.equal(updated.status,200);assert.equal((await api('GET','auth/me',login.cookie)).status,401);assert.equal((await api('GET','auth/me',a.cookie)).status,401);assert.equal((await api('GET','auth/me',updated.cookie)).status,200);
  await db.account.create({data:{email:emails[2],name:'Test admin',passwordHash:await passwordHash(p),role:'admin',mustChangePassword:true}});
  const admin=await api('POST','auth/login','',{email:emails[2],password:p});assert.equal(admin.value.mustChangePassword,true);assert.equal((await api('GET','admin/stats',admin.cookie)).status,403);
  const changed=await api('POST','auth/password',admin.cookie,{currentPassword:p,newPassword:newp});assert.equal(changed.value.mustChangePassword,false);assert.equal((await api('GET','admin/stats',changed.cookie)).status,200);
  await api('POST','auth/logout',updated.cookie,{});assert.equal((await api('GET','auth/me',updated.cookie)).status,401);
 }finally{const fixtures=await db.account.findMany({where:{email:{in:emails}},select:{id:true}});await db.learningProfile.deleteMany({where:{id:{in:fixtures.map(f=>f.id)}}});await db.account.deleteMany({where:{email:{in:emails}}});await app.close();}
});
