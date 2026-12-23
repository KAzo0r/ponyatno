const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || path.join(process.env.TEMP,'Printburo-Browser-QA','node_modules','playwright-core'));
(async()=>{
const base='http://127.0.0.1:4321', qa='http://127.0.0.1:4332';
const dir=path.join(__dirname,'..','logs');
const {lessons}=await import(pathToFileURL(path.join(__dirname,'../frontend/src/curriculum.js')).href);
let browser=await chromium.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});
const errors=[];
async function context(width,height){
 const c=await browser.newContext({viewport:{width,height},locale:'ru-RU'});
 await c.route('**/api/progress/demo**',async route=>{const response=await route.fetch({url:route.request().url().replace(base,qa)});await route.fulfill({response});});
 const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(15000);return [p,c];
}
try{
 const [p,c]=await context(1366,900);
 await p.goto(base);await p.locator('.pn-hero').waitFor();await p.screenshot({path:path.join(dir,'desktop-home.png'),fullPage:true});
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await p.locator('.pn-action.a-explain').click();
 await p.locator('.pn-modes button').nth(1).click();
 const ocrPromise=p.waitForResponse(r=>r.url().endsWith('/api/ai/recognize')&&r.request().method()==='POST');
 await p.locator('.pn-demo').click();
 const ocr=await (await ocrPromise).json();assert.equal(ocr.mode,'local-ocr');assert.match(ocr.text,/3x\s*\+\s*5\s*=\s*20/i);
 await p.locator('#pn-condition').waitFor();assert.match(await p.locator('#pn-condition').inputValue(),/3x\s*\+\s*5\s*=\s*20/i);
 console.log('PASS actual camera sample OCR and editable recognized statement');
 let responsePromise=p.waitForResponse(r=>r.url().endsWith('/api/ai/explain')&&r.request().method()==='POST');
 await p.locator('.pn-study button.pn-main').click();
 let explain=await(await responsePromise).json();assert.ok(explain.lesson.explanation.includes('5'));await p.locator('.pn-answer').waitFor();await p.screenshot({path:path.join(dir,'desktop-explain.png'),fullPage:true});
 console.log('PASS real explanation');
 responsePromise=p.waitForResponse(r=>r.url().endsWith('/api/ai/explain')&&r.request().method()==='POST');
 await p.locator('.pn-answer button.pn-sec').first().click();const simpler=await(await responsePromise).json();assert.ok(simpler.lesson.explanation);await p.locator('.pn-answer button.pn-main').waitFor();
 responsePromise=p.waitForResponse(r=>r.url().endsWith('/api/ai/explain')&&r.request().method()==='POST');
 await p.locator('.pn-answer button.pn-sec').nth(1).click();const other=await(await responsePromise).json();assert.ok(other.lesson.questions.length>=3);explain=other;await p.locator('.pn-answer button.pn-main').waitFor();
 console.log('PASS simpler and alternate example actions');
 await p.locator('.pn-answer button.pn-main').click();
 const known=[...explain.lesson.questions,...Object.values(lessons).flatMap(l=>[...l.questions,...(l.parallelQuestions||[])])];
 let wrongTested=false, seen=new Set();
 for(let i=0;i<12;i++){
  const h=p.locator('.pn-quiz-card h2');if(!await h.isVisible())break;
  const prompt=await h.innerText();const q=known.find(x=>x.prompt===prompt);assert.ok(q,'Unknown prompt '+prompt);
  seen.add(q.type);
  if(q.type==='choice'){
   if(!wrongTested){let wrong=q.options.find(x=>x!==q.answer);await p.locator('.pn-options button').filter({has:p.locator('span',{hasText:wrong})}).first().click().catch(async()=>await p.locator('.pn-options button').nth(q.options.indexOf(wrong)).click());await p.locator('.pn-quiz-card button[type=submit]').click();await p.locator('.pn-feedback.again').waitFor();wrongTested=true;console.log('PASS incorrect answer feedback without blocking');}
   await p.locator('.pn-options button').nth(q.options.indexOf(q.answer)).click();
  }else if(q.type==='input'){await p.locator('.pn-quiz-card input').fill(q.answer);}
  else{for(let j=0;j<q.pairs.length;j++)await p.locator('.pn-pairs select').nth(j).selectOption(q.pairs[j].right);}
  await p.locator('.pn-quiz-card button[type=submit]').click();await p.locator('.pn-feedback.yes').waitFor();
  const btn=p.locator('.pn-quiz-card button.pn-main');await btn.click();await p.waitForFunction(prev=>!!document.querySelector('.pn-result-card') || (!!document.querySelector('.pn-quiz-card h2') && document.querySelector('.pn-quiz-card h2').textContent!==prev),prompt);
  if(i===0)await p.screenshot({path:path.join(dir,'desktop-lesson.png'),fullPage:true});
  if(await p.locator('.pn-result-card').isVisible())break;
 }
 await p.locator('.pn-result-card').waitFor();await p.screenshot({path:path.join(dir,'desktop-reward.png'),fullPage:true});
 let state=await(await fetch(qa+'/api/progress/demo')).json();assert.equal(state.xp,30);assert.equal(state.coins,15);assert.equal(state.level,2);assert.ok(wrongTested&&state.errors.length>=1);assert.ok(seen.has('choice')&&seen.has('input')&&seen.has('match'));console.log('PASS real quiz, 3 question formats, reward, level, mistake persisted');
 await p.locator('.pn-result-card .pn-text-btn').click();await p.locator('button[aria-label^="Купить"],button[aria-label^="КУПИТЬ"]').first().waitFor();
 const purchase=p.locator('button[aria-label^="Купить"]').filter({hasText:'10'}).first();assert.ok(await purchase.count());await purchase.click();for(let j=0;j<20;j++){state=await(await fetch(qa+'/api/progress/demo')).json();if(state.items.includes('bow'))break;await new Promise(r=>setTimeout(r,150));}assert.equal(state.coins,5);assert.ok(state.items.includes('bow'));await p.screenshot({path:path.join(dir,'desktop-pet.png'),fullPage:true});console.log('PASS shop / purchase through PostgreSQL');
 await p.reload();await p.locator('.pn-side .pn-brand-btn').click();await p.locator('.pn-hero').waitFor();state=await(await fetch(qa+'/api/progress/demo')).json();assert.equal(state.level,2);assert.equal(state.coins,5);console.log('PASS persisted after page reload');
 await c.close();
 const [m,mc]=await context(390,844);await m.goto(base);await m.locator('.pn-hero').waitFor();await m.screenshot({path:path.join(dir,'mobile-home.png'),fullPage:true});assert.equal(await m.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await m.locator('.pn-bottom button').nth(1).click();await m.locator('.pn-modes').waitFor();await m.screenshot({path:path.join(dir,'mobile-explain.png'),fullPage:true});assert.equal(await m.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);console.log('PASS phone home, explain navigation, no horizontal overflow');await mc.close();
 assert.deepEqual(errors,[]);console.log('ALL E2E PASSED');
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
