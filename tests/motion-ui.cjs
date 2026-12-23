const assert=require('node:assert/strict'),path=require('node:path'),{randomUUID}=require('node:crypto');
const {chromium}=require(path.join(process.env.TEMP,'Printburo-Browser-QA','node_modules','playwright-core'));
const {PrismaClient}=require('../backend/node_modules/@prisma/client');
const db=new PrismaClient(),email='qa-animations-'+randomUUID().slice(0,12)+'@ponyatno.test',password='QA!'+randomUUID(),base='http://127.0.0.1:4321',dir=path.join(__dirname,'../logs');
(async()=>{let browser;try{
browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
const c=await browser.newContext({viewport:{width:1366,height:900}}),p=await c.newPage();p.setDefaultTimeout(12000);
const errors=[];p.on('pageerror',e=>errors.push(e.message));
await p.goto(base);await p.locator('.pn-auth-card').waitFor();
assert.equal(await p.locator('.pn-auth-card').evaluate(el=>getComputedStyle(el).animationName),'pn-motion-rise');
await p.locator('.pn-auth-toggle button').click();await p.locator('input[name=name]').fill('QA motion');await p.locator('input[name=email]').fill(email);await p.locator('input[name=password]').fill(password);
await p.locator('.pn-auth-card button.pn-primary').click();await p.locator('.pn-hero').waitFor();
if(await p.locator('.pn-setup').isVisible()){await p.locator('.pn-setup button.pn-primary').click();await p.locator('.pn-setup').waitFor({state:'hidden'});}
for(const [route,sel] of [['subjects','.pn-subject-grid'],['path','.pn-path-list'],['map','.pn-map-grid'],['review','.pn-clear'],['training','.pn-training'],['pet','.pk-view'],['friends','.pn-invite'],['profile','.pk-view'],['explain','.pn-work-tabs'],['home','.pn-hero']]){
  await p.evaluate(r=>location.hash=r,route);
  await p.locator(sel).first().waitFor();
  await p.waitForFunction(()=>[...document.querySelector('#pn-content').children].some(el=>el.getAnimations().some(a=>a.effect?.getTiming().duration===340)),null,{timeout:1500});
  await p.waitForTimeout(520);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
  console.log('PASS page transition '+route);
}
await p.screenshot({path:path.join(dir,'motion-dashboard.png')});
await p.evaluate(()=>location.hash='path');await p.locator('.pn-path-item').first().click();await p.locator('.pn-intro').waitFor();assert.equal(await p.locator('.pn-intro').evaluate(el=>getComputedStyle(el).animationName),'pn-motion-pop');await p.locator('.pn-intro .pn-primary').click();await p.locator('.pn-quiz-card').waitFor();assert.equal(await p.locator('.pn-quiz-card').evaluate(el=>getComputedStyle(el).animationName),'pn-motion-rise');await p.waitForTimeout(450);await p.screenshot({path:path.join(dir,'motion-lesson.png')});console.log('PASS lesson preview and question entrance');
await p.emulateMedia({reducedMotion:'reduce'});await p.setViewportSize({width:390,height:844});await p.evaluate(()=>location.hash='home');await p.locator('.pn-hero').waitFor();await p.waitForTimeout(90);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);assert.ok(await p.evaluate(()=>[...document.querySelector('#pn-content').children].every(el=>el.getAnimations().length===0)));await p.locator('.pn-top .pn-pref-tools button').click();await p.waitForFunction(()=>document.documentElement.dataset.theme==='dark');await p.screenshot({path:path.join(dir,'motion-mobile-dark.png'),fullPage:true});console.log('PASS mobile dark theme, no route animation in reduced-motion');assert.deepEqual(errors,[]);console.log('ALL MOTION UI TESTS PASSED');
}finally{if(browser)await browser.close();const u=await db.account.findUnique({where:{email},select:{id:true}});if(u){await db.learningProfile.deleteMany({where:{id:u.id}});await db.account.deleteMany({where:{id:u.id,email}})}await db.$disconnect()}})().catch(e=>{console.error(e);process.exitCode=1});