// Rebuild the backend's bundled, first-party curriculum after editing frontend lessons.
import {getCurriculum} from '../../frontend/src/curriculum.js';
import {writeFileSync} from 'node:fs';
const data={};
for(const lang of ['ru','en','uz']){
 const {topics,lessons}=getCurriculum(lang);data[lang]={};
 for(const t of topics){const l=lessons[t.id];data[lang][t.id]={id:t.id,title:l.title,explanation:l.explanation,questions:l.questions.map(({id,type,prompt,options,answer,explanation,pairs,hint,aliases})=>({id,type,prompt,...(options?{options}:{}),answer,explanation,...(pairs?{pairs}:{}),...(hint?{hint}:{}),...(aliases?{aliases}:{})}))};}
}
writeFileSync(new URL('../src/ai-curriculum.ts',import.meta.url),'// GENERATED from authored lessons; no prompts or user data.\nexport const authored:any = '+JSON.stringify(data)+';\n');

