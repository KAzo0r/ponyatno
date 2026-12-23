import React,{forwardRef,useImperativeHandle,useRef,useState,useId} from 'react';
import {Eye,EyeOff,ShieldCheck,AlertCircle} from 'lucide-react';
import './password-motion.css';
export function passwordQuality(value){
 const v=String(value||'');const n=v.toLowerCase().normalize('NFKC').replace(/[\s!@#$%^&*()_+.,\-]/g,'');
 if(!v)return 'empty';
 if(v.length<15)return 'short';
 if(/^(?:password|пароль|qwerty|123456|letmein|admin|iloveyou|abc123|welcome|123qwe)[\d!@#$%^&*()_+.,\-]*$/i.test(n)||/^([a-zа-я0-9])\1{5,}$/i.test(n)||/^(?:0123456789|1234567890)+$/i.test(n)||/^(?:qwertyuiop|asdfghjkl|zxcvbnm)+$/i.test(n)||new Set(n).size<4)return 'common';
 return 'strong';
}
const copy={
 ru:{empty:'15+ символов. Например, фраза из 3–4 слов.',short:'Слабый пароль. Добавь ещё несколько слов.',common:'Слишком предсказуемый. Выбери необычную фразу.',strong:'Отличная длина! Пароль готов.',reject:'Пароль отклонён. Попробуй длинную уникальную фразу.',show:'Показать пароль',hide:'Скрыть пароль',created:'Аккаунт создан'},
 en:{empty:'15+ characters. Try a phrase of 3–4 words.',short:'Too short. Add a few more words.',common:'Too predictable. Try an unusual phrase.',strong:'Great length! Password is ready.',reject:'Password rejected. Try a long, unique phrase.',show:'Show password',hide:'Hide password',created:'Account created'},
 uz:{empty:'15+ belgi. 3–4 so‘zdan iborat ibora tanla.',short:'Parol qisqa. Yana bir nechta so‘z qo‘sh.',common:'Juda oson taxmin qilinadi. Noodatiy ibora tanla.',strong:'Ajoyib uzunlik! Parol tayyor.',reject:'Parol rad etildi. Uzun va noyob ibora tanla.',show:'Parolni ko‘rsatish',hide:'Parolni yashirish',created:'Hisob yaratildi'}
};
export const passwordCopy=(lang)=>copy[lang]||copy.ru;
export const PasswordField=forwardRef(function PasswordField({name,value,onChange,required=true,maxLength=128,autoComplete='current-password',placeholder,policy=false,lang='ru',disabled=false},ref){
 const id=useId(),input=useRef(null),[internal,S]=useState(''),[show,Show]=useState(false),[burst,Burst]=useState(null),[rejected,R]=useState(false);
 const v=value!==undefined?value:internal;const set=x=>{if(value===undefined)S(x);onChange?.({target:{value:x}})};
 const q=policy?passwordQuality(v):'empty',c=passwordCopy(lang);
 useImperativeHandle(ref,()=>({reject(){if(!policy)return;const count=Math.min(17,Math.max(7,v.length));Burst({key:Date.now(),count});R(true);Show(false);set('');input.current?.focus();}}),[v,policy]);
 const change=e=>{R(false);set(e.target.value)};
 return <div className={'pn-passbox '+(policy?'with-policy':'')+' '+(rejected?'was-rejected':q)} data-strength={q}>
   <div className="pn-pass-wrap">
     <input ref={input} name={name} type={show?'text':'password'} value={v} onChange={change} autoComplete={autoComplete} required={required} maxLength={maxLength} placeholder={placeholder} disabled={disabled} aria-describedby={policy?id:undefined} spellCheck={false} />
     <button className="pn-pass-eye" type="button" aria-label={show?c.hide:c.show} aria-pressed={show} tabIndex={0} disabled={disabled} onClick={()=>Show(s=>!s)}>{show?<EyeOff size={19}/>:<Eye size={19}/>}</button>
     {policy&&<svg className="pn-pass-curve" viewBox="0 0 100 20" preserveAspectRatio="none" aria-hidden="true"><path className="pn-pass-straight" d="M0 2 Q50 2 100 2"/><path className="pn-pass-bent" d="M0 2 Q50 29 100 2"/></svg>}
     {burst&&<div key={burst.key} className="pn-pass-burst" aria-hidden="true" onAnimationEnd={()=>Burst(null)}>{Array.from({length:burst.count},(_,i)=>{const a=i/(burst.count-1),dx=(a-.5)*240,dy=-(65+Math.sin((i+1)*1.9)*65+Math.sin(a*Math.PI)*65);return <i key={i} style={{'--start':(5+a*61)+'%','--dx':dx+'px','--dy':dy+'px','--delay':(i%5)*34+'ms','--fall':(28+Math.cos(i)*32)+'px'}}/>})}</div>}
   </div>
   {policy&&<span id={id} role="status" aria-live="polite" className={'pn-pass-note '+(q==='strong'?'okay':rejected||q==='common'?'warn':'')}>{q==='strong'&&!rejected?<ShieldCheck size={15}/>:rejected?<AlertCircle size={15}/>:null}{rejected?c.reject:c[q]}</span>}
 </div>
});
export function PasswordCreated({lang='ru'}){return <div className="pn-pass-created" role="status" aria-live="polite"><div className="pn-pass-check"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="43"/><path d="M28 51 L45 68 L73 35"/></svg></div><strong>{passwordCopy(lang).created}</strong></div>}

