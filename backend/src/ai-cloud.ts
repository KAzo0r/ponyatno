import {createHash} from 'node:crypto';
import type {Lesson,Quiz} from './ai-local';
const textOf=(v:unknown,a:number,b:number)=>typeof v==='string'&&v.trim().length>=a&&v.length<=b;
export function validateCloudLesson(v:any,key:string):Lesson{
 if(!v||!textOf(v.title,2,130)||!textOf(v.explanation,12,4500)||!Array.isArray(v.questions)||v.questions.length<3||v.questions.length>6)throw Error('invalid lesson');
 const questions:Quiz[]=v.questions.map((q:any,i:number)=>{
 if(!q||!['choice','input','match'].includes(q.type)||!textOf(q.prompt,4,500)||!textOf(q.explanation,4,600))throw Error('invalid question');
 const common={id:'ai-'+(i+1),type:q.type,prompt:q.prompt.trim(),explanation:q.explanation.trim()};
 if(q.type==='choice'){
 if(!Array.isArray(q.options)||q.options.length<2||q.options.length>6||!q.options.every((s:unknown)=>textOf(s,1,150))||new Set(q.options).size!==q.options.length||!q.options.includes(q.answer))throw Error('invalid options');
 return {...common,options:q.options,answer:q.answer};
 }
 if(q.type==='match'){
 if(!Array.isArray(q.pairs)||q.pairs.length<2||q.pairs.length>5||!q.pairs.every((p:any)=>p&&textOf(p.left,1,90)&&textOf(p.right,1,90)&&!p.right.includes('|'))||new Set(q.pairs.map((p:any)=>p.left)).size!==q.pairs.length||new Set(q.pairs.map((p:any)=>p.right)).size!==q.pairs.length)throw Error('invalid pairs');
 return {...common,pairs:q.pairs.map((p:any)=>({left:p.left,right:p.right})),answer:q.pairs.map((p:any)=>p.right).join('|')};
 }
 if(!textOf(q.answer,1,150))throw Error('invalid answer');
 return {...common,answer:q.answer.trim()};
 });
 if(new Set(questions.map(x=>x.type)).size<3)throw Error('missing question formats');
 return {id:'custom-'+createHash('sha256').update('ai:'+key).digest('hex').slice(0,16),title:v.title.trim(),explanation:v.explanation.trim(),questions};
}

