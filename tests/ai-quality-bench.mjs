// Offline corpus validator; inference is opt-in and pinned to a local llama.cpp instance.
import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {performance} from 'node:perf_hooks';
import {getCurriculum} from '../frontend/src/curriculum.js';
const corpus=JSON.parse((await readFile(new URL('./ai-quality-cases.json',import.meta.url),'utf8')).replace(/^\uFEFF/,''));
const langs=['ru','en','uz'],suite=[],ids=new Set();
for(const c of corpus.cases){
 assert(!ids.has(c.id)&&c.grade>=5&&c.grade<=9);ids.add(c.id);
 assert.deepEqual(c.variants.map(v=>v.language),langs);assert(c.rubric?.required&&c.rubric?.watchFor);
 for(const v of c.variants){const t=getCurriculum(v.language).topics.find(t=>t.id===c.topicId);assert(t&&t.subjectId===c.subjectId,c.id);assert(v.expectedLanguage===v.language&&v.prompt&&v.acceptedAnswers?.length,c.id);suite.push({id:c.id,mode:c.mode,grade:c.grade,lang:v.language,prompt:v.prompt});}
}
assert.equal(corpus.realStudentData,false);assert.equal(suite.length,45);assert.equal(ids.size,15);
const a=process.argv.slice(2);if(!a.length){console.log('PASS: 15 synthetic cases × 3 languages; every topic resolves in the curriculum. Offline only; no HTTP requests.');process.exit(0)}
function stop(msg){console.error(msg);process.exit(2)}
if(!a.includes('--run-local'))stop('No requests made. Use --run-local --port <llama.cpp-port> to opt in.');
const readOpt=k=>a.includes(k)?a[a.indexOf(k)+1]:undefined;
const p=Number(readOpt('--port')),limit=Number(readOpt('--limit')??45);
for(let i=0;i<a.length;i++){if(a[i]==='--run-local')continue;if(['--port','--limit'].includes(a[i])&&/^\d+$/.test(a[i+1]??'')){i++;continue}stop('Invalid argument; no requests made.')}
if(!Number.isInteger(p)||p<1||p>65535||!Number.isInteger(limit)||limit<1||limit>45)stop('Use a local TCP port and --limit 1..45. No requests made.');
const base='http://127.0.0.1:'+p;
async function request(path,body,timeout){const r=await fetch(base+path,{method:body?'POST':'GET',redirect:'error',signal:AbortSignal.timeout(timeout),headers:body?{'Content-Type':'application/json'}:undefined,body:body?JSON.stringify(body):undefined});if(!r.ok)throw new Error('HTTP '+r.status);return await r.json()}
let modelId;
try {const props=await request('/props',null,5000);if(!props.default_generation_settings||!Number.isFinite(props.total_slots))throw new Error('unrecognised server');const m=await request('/v1/models',null,5000);modelId=m?.data?.[0]?.id;if(typeof modelId!=='string'||!modelId.length)throw new Error('no model')}
catch{stop('Local llama.cpp instance did not pass identification at 127.0.0.1:'+p+'. No prompts sent.')}
const start=new Date(),rows=[],model=modelId.split(/[\\/]/).filter(Boolean).at(-1),instruction={ru:'Отвечай на русском языке.',en:'Answer in English.',uz:'O‘zbek tilida, lotin yozuvida javob ber.'};
for(const t of suite.slice(0,limit)){const before=performance.now();
 try{const json=await request('/v1/chat/completions',{model:modelId,stream:false,temperature:0.2,max_tokens:480,chat_template_kwargs:{enable_thinking:false},messages:[{role:'system',content:'You are a patient school tutor. '+instruction[t.lang]+' Grade: '+t.grade+'. '+(t.mode==='hint'?'Give only one useful hint. Never reveal the final answer.':'Explain in one to three short steps, include units when needed, and give the answer.')},{role:'user',content:t.prompt}]},90000);const choice=json?.choices?.[0];const output=String(choice?.message?.content??'').replace(/<think>[\s\S]*?<\/think>/gi,'').trim();if(!output)throw new Error('empty');rows.push({id:t.id,language:t.lang,mode:t.mode,status:'ok',latencyMs:Math.round(performance.now()-before),finish:choice?.finish_reason,output});}
 catch(e){rows.push({id:t.id,language:t.lang,mode:t.mode,status:e.name==='TimeoutError'?'timeout':'error',latencyMs:Math.round(performance.now()-before)});}
}
const ok=rows.filter(r=>r.status==='ok');const lat=ok.map(r=>r.latencyMs).sort((a,b)=>a-b),middle=lat.length>>1;
const stats={attempted:rows.length,ok:ok.length,timeouts:rows.filter(r=>r.status==='timeout').length,errors:rows.filter(r=>r.status==='error').length,medianMs:lat.length?(lat.length%2?lat[middle]:(lat[middle-1]+lat[middle])/2):null,p95Ms:lat.length?lat[Math.ceil(.95*lat.length)-1]:null};
const dest=new URL('../logs/',import.meta.url);await mkdir(dest,{recursive:true});const file=new URL('ai-bench-'+start.toISOString().replace(/[:.]/g,'-')+'.json',dest);await writeFile(file,JSON.stringify({run:'local-synthetic',startedAt:start.toISOString(),model,temperature:.2,maxTokens:480,humanQualityGrade:null,stats,rows},null,2),{flag:'wx',encoding:'utf8'});console.log('Results:',fileURLToPath(file),JSON.stringify(stats));if(!ok.length)process.exitCode=1;
