import React,{useEffect,useRef,useState} from 'react';
import {ArrowLeft,ArrowRight,Check,CheckCircle2,ChevronRight,FlaskConical,Lightbulb,Link2,ListChecks,LoaderCircle,PencilLine,RotateCcw,Sparkles,Star,Target,X} from 'lucide-react';
import {getCurriculum} from './curriculum.js';
import './lesson.css';

const norm=v=>String(v??'').trim().toLowerCase().replaceAll('ё','е').replace(/[−–]/g,'-').replace(/,/g,'.').replace(/\s+/g,'');
const numeric=v=>{const n=norm(v).replace(/^(?:x|х)=/,'');if(/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(n))return Number(n);if(/^[+-]?\d+\/[+-]?\d+$/.test(n)){const [a,b]=n.split('/').map(Number);return b!==0?a/b:NaN;}return NaN;};
const same=(a,b)=>{if(norm(a)===norm(b))return true;const aa=numeric(a),bb=numeric(b);return Number.isFinite(aa)&&Number.isFinite(bb)&&Math.abs(aa-bb)<1e-9;};
const tr=l=>(...v)=>v[({ru:0,en:1,uz:2})[l]??0];
const icons={choice:ListChecks,input:PencilLine,match:Link2};
const pretty=(q,arr)=>q.type==='match'?q.pairs.map((p,i)=>p.left+' → '+(arr?.[i]??p.right)).join('; '):String(q.answer);
const topicByText=t=>/дроб|знаменател|fraction|kasr/i.test(t)?'fractions':/уравнен|линейн|equation|tenglama|[хx].*=/i.test(t)?'equations':/процент|percent|foiz|%/i.test(t)?'percentages':/пропорц|proportion|proporsi|nisbat/i.test(t)?'proportions':/угол|углы|угла|angle|burchak/i.test(t)?'angles':/степен|power|daraja/i.test(t)?'powers':/выражен|скобк|expression|ifoda/i.test(t)?'expressions':null;
function related(l,i,q,lang){ const {lessons}=getCurriculum(lang);
  const direct=l.parallelQuestions?.[i];if(direct)return direct;
  const local=lessons[l.topicId]||lessons[l.id]||lessons[topicByText(l.title+' '+q.prompt)];
  if(!local)return null;
  const sibling=local.parallelQuestions?.[i];return sibling?.type===q.type?sibling:local.parallelQuestions?.find(x=>x.type===q.type)||sibling||null;
}
function fallbackHint(q,t){
  if(q.type==='match')return t('Начни с пары, в которой уверен. Сравни оставшиеся варианты между собой.','Start with a pair you recognise. Compare the options that remain.','Avval o‘zing bilgan juftlikni top. Qolgan variantlarni solishtir.');
  if(q.type==='choice')return t('Исключи один неподходящий вариант. Оставшиеся проверь по правилу.','Rule out one option. Check the remaining ones against the rule.','Bitta noto‘g‘ri variantni chiqarib tashla. Qolganlarini qoida bilan tekshir.');
  return t('Выпиши, что дано и что нужно найти. Выбери одно правило для первого шага.','Write down what is given and what you need to find. Choose one rule for the first step.','Nima berilganini va nima topish kerakligini yozib ol. Birinchi qadam uchun bitta qoidani tanla.');
}
export default function Lesson({lesson,onComplete,onExit,lang='ru',onReport}){
  const t=tr(lang),labels={choice:t('Выбор ответа','Multiple choice','Javobni tanla'),input:t('Самостоятельная работа','Written answer','Mustaqil yechim'),match:t('Найди пары','Find the pairs','Juftliklarni top')};
  const [items,setItems]=useState(()=>Array.isArray(lesson?.questions)?lesson.questions.map((q,i)=>({q,i,extra:false})):[]);
  const [pos,setPos]=useState(0),[value,setValue]=useState(''),[matches,setMatches]=useState({}),[feedback,setFeedback]=useState(''),[hint,setHint]=useState(0),[leave,setLeave]=useState(false),[saving,setSaving]=useState(false),[saveErr,setSaveErr]=useState(false);
  const mistakes=useRef([]),extended=useRef(new Set()),locked=useRef(false),completed=useRef(false),heading=useRef(null),mounted=useRef(false);
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false}},[]);
  useEffect(()=>{heading.current?.focus({preventScroll:true});},[pos]);
  if(!items.length)return <section className="pn-study"><article className="pn-paper"><h2>{t('Урок пока пуст','This lesson has no tasks yet','Darsda hozircha topshiriqlar yo‘q')}</h2><p>{t('Открой другую тему на дорожке.','Choose another topic on the learning path.','O‘quv yo‘lidan boshqa mavzuni tanla.')}</p><button className="pn-main" onClick={onExit}>{t('Вернуться','Go back','Orqaga')}</button></article></section>;
  const {q,i:source,extra}=items[pos], isMatch=q.type==='match', isChoice=q.type==='choice', pairs=q.pairs||[], rights=[...new Set(pairs.map(p=>p.right))].sort((a,b)=>String(a).localeCompare(String(b),lang,{numeric:true})), Icon=icons[q.type]||PencilLine;
  const answered=isMatch?pairs.every((_,n)=>matches[n]!=null&&matches[n]!==''):value.trim()!=='';
  const done=feedback==='correct', last=pos===items.length-1;
  function check(e){
    e?.preventDefault();if(!answered||done||saving)return;
    const selections=pairs.map((_,n)=>matches[n]);const ok=isMatch?pairs.length>0&&pairs.every((p,n)=>same(p.right,selections[n])):[q.answer,...(q.aliases||[])].some(a=>same(value,a));
    if(ok){setFeedback('correct');return;}
    setFeedback('wrong');
    const missKey=pos+':'+q.id;
    if(!mistakes.current.some(m=>m.key===missKey)){
      mistakes.current.push({key:missKey,question:q.prompt,answer:isMatch?pretty(q,selections):value,correctAnswer:pretty(q),explanation:q.explanation||'',lessonId:lesson.id,questionId:String(q.id??pos)});
      if(!extra&&!extended.current.has(source)){
        const similar=related(lesson,source,q,lang);if(similar&&similar.prompt!==q.prompt&&!items.some(x=>x.q.prompt===similar.prompt)){extended.current.add(source);setItems(a=>[...a.slice(0,pos+1),{q:similar,i:source,extra:true},...a.slice(pos+1)]);}
      }
    }
  }
  function next(){if(!done||locked.current)return;if(last){finish();return;}setValue('');setMatches({});setHint(0);setFeedback('');setPos(c=>Math.min(c+1,items.length-1));}
  async function finish(){if(locked.current||completed.current)return;locked.current=true;setSaving(true);setSaveErr(false);try{const r=await onComplete({xp:30,coins:15,errors:mistakes.current.map(({key,...x})=>x)});if(r===false)throw Error('save');completed.current=true;}catch(e){if(mounted.current)setSaveErr(true);}finally{locked.current=false;if(mounted.current)setSaving(false);}}
  function change(v){setValue(v);if(feedback==='wrong')setFeedback('');}
  return <section className="pn-study pn-lesson">
    <div className="pn-quiz-top"><button className="pn-back" disabled={saving} aria-label={t('Выйти из урока','Leave lesson','Darsdan chiqish')} onClick={()=>setLeave(true)}><X size={20}/></button><div className="pn-meter" role="progressbar" aria-label={t('Прогресс урока','Lesson progress','Darsdagi natija')} aria-valuemin="0" aria-valuemax={items.length} aria-valuenow={pos+(done?1:0)}><i style={{width:((pos+(done?1:0))/items.length*100)+'%'}}/></div><strong>{pos+1} / {items.length}</strong></div>
    {leave&&<div className="pn-leave" role="alert"><b>{t('Выйти из урока?','Leave this lesson?','Darsdan chiqasanmi?')}</b> {t('Ответы в этом занятии ещё не сохранены.','Your answers in this lesson are not saved yet.','Bu darsdagi javoblaring hali saqlanmadi.')}<div><button className="pn-sec" onClick={()=>setLeave(false)}>{t('Продолжить урок','Keep learning','Darsni davom ettirish')}</button><button className="pn-link" onClick={onExit}>{t('Выйти','Leave','Chiqish')}</button></div></div>}
    <div className="pn-brow"><span className="pn-brow-icon"><FlaskConical size={16}/></span> {t('ПРАКТИКА · МИНИ-УРОК','PRACTICE · MINI-LESSON','MASHQ · MINI-DARS')}</div>
    <h1>{lesson.title}<span className="pn-highlight">.</span></h1>
    <article className="pn-paper pn-quiz-card" key={pos}>
      <div className="pn-quiz-tag"><Icon size={17}/>{extra?t('Похожее задание','Similar problem','O‘xshash topshiriq'):labels[q.type]||labels.input}<span>{t('ШАГ','STEP','QADAM')} {String(pos+1).padStart(2,'0')}</span></div>
      <h2 ref={heading} tabIndex={-1}>{q.prompt}</h2>
      <form onSubmit={check}>
      {isChoice?<div className="pn-options" role="group" aria-label={t('Варианты ответа','Answer options','Javob variantlari')}>{(q.options||[]).map((x,n)=><button type="button" key={n} aria-pressed={value===x} disabled={done||saving} className={value===x?'chosen':''} onClick={()=>change(x)}><i>{String.fromCharCode((lang==='ru'?1040:65)+n)}</i><span>{x}</span>{value===x&&<Check size={18}/>}</button>)}</div>:
      isMatch?<div className="pn-pairs"><p>{t('Выбери подходящую пару в каждой строке.','Pick a match for each row.','Har bir qator uchun mos juftlikni tanla.')}</p>{pairs.map((p,n)=><label key={n}><b>{p.left}</b><ChevronRight size={16}/><select aria-label={t('Пара для ','Match for ','Jufti: ')+p.left} disabled={done||saving} value={matches[n]??''} onChange={e=>{setMatches({...matches,[n]:e.target.value});setFeedback('')}}><option value="">{t('Выбери пару','Choose a match','Juftini tanla')}</option>{rights.map(x=><option key={x} value={x}>{x}</option>)}</select></label>)}</div>:
      <label className="pn-text-label"><span>{t('Твой ответ','Your answer','Javobing')}</span><input autoComplete="off" maxLength={180} value={value} disabled={done||saving} placeholder={t('Введи ответ','Type your answer','Javobni kirit')} onChange={e=>change(e.target.value)}/></label>}
      {!done&&<button type="button" className="pn-hint" aria-expanded={hint>0} onClick={()=>setHint(n=>(n+1)%4)}><Lightbulb size={16}/>{[t('Подсказка Пикса','Pix’s hint','Piksning ishorasi'),t('Покажи первый шаг','Show the first step','Birinchi qadamni ko‘rsat'),t('Покажи разбор','Show the explanation','Yechilishini ko‘rsat'),t('Скрыть подсказки','Hide hints','Ishoralarni yashirish')][hint]}</button>}
      {hint>0&&!done&&<div className="pn-hint-box" role="status"><p><b>1.</b> {fallbackHint(q,t)}</p>{hint>=2&&<p><b>2.</b> {q.hint||t('Скажи своими словами, какое правило проверяется. Найди в условии факт, к которому нужно его применить.','Name the rule being tested in your own words. Find the part of the question where it applies.','Tekshirilayotgan qoidani o‘z so‘zing bilan ayt. Shartning qaysi qismiga uni qo‘llashni top.')}</p>}{hint>=3&&<p><b>3.</b> {q.explanation||pretty(q)}</p>}</div>}
      {!!feedback&&<div role="status" className={'pn-feedback '+(done?'yes':'again')}>{done?<CheckCircle2 size={22}/>:<RotateCcw size={22}/>}<div><strong>{done?t('Верно!','Correct!','To‘g‘ri!'):t('Пока не так. Попробуй ещё раз.','Not quite. Try again.','Hali to‘g‘ri emas. Yana urinib ko‘r.')}</strong><p>{done?(q.explanation||t('Переходи к следующему шагу.','Go to the next step.','Keyingi qadamga o‘t.')):t('Сверь ответ с условием. Если застрял, открой подсказку ниже.','Check your answer against the problem. Use a hint if you need one.','Javobni shart bilan solishtir. Qiynalsang, ishorani och.')}</p>{!done&&extended.current.has(source)&&!extra&&<small>{t('Следом попробуешь похожее задание.','A similar problem is up next.','Keyin o‘xshash masalani yechasan.')}</small>}</div></div>}
      {saveErr&&<p className="pn-error" role="alert">{t('Занятие осталось открытым. Попробуй сохранить награду ещё раз.','Your lesson is still here. Try saving the reward again.','Dars ochiq qoldi. Mukofotni yana saqlab ko‘r.')}</p>}
      {!done?<button className="pn-main" type="submit" disabled={!answered||saving}><Check size={18}/>{t('Проверить','Check','Tekshirish')}</button>:<button type="button" className="pn-main" disabled={saving} onClick={next}>{saving?<LoaderCircle size={18}/>:last?<Star size={18}/>:<ArrowRight size={18}/>} {saving?t('Сохраняем…','Saving…','Saqlanmoqda…'):last?t('Получить награду','Claim reward','Mukofotni olish'):t('Дальше','Continue','Keyingi')}</button>}
      </form><Report key={String(q.id)+pos} {...{lang,lessonId:lesson.id,questionId:String(q.id??pos),onReport}}/>
    </article>
    <p className="pn-quiz-foot"><Sparkles size={15}/> {t('С Пиксом можно пробовать столько раз, сколько нужно.','Pix is happy to help you try as often as you like.','Piks bilan xohlagancha urinib ko‘rishing mumkin.')}</p>
  </section>;
}

function Report({lang,lessonId,questionId,onReport}){
 const t=tr(lang),[open,setOpen]=useState(false),[message,msg]=useState(''),[state,set]=useState(''),sending=useRef(false),current=useRef(null);
 useEffect(()=>()=>current.current?.abort(),[]);
 async function send(e){e.preventDefault();if(sending.current||!message.trim())return;sending.current=true;set('busy');const c=new AbortController();current.current=c;try{const payload={lessonId,questionId,message:message.trim()};const r=await fetch('/api/reports',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:c.signal});if(!r.ok){if(!c.signal.aborted)set(r.status===401||r.status===403?'login':r.status===429?'limit':'error');return;}if(c.signal.aborted)return;set('sent');setOpen(false);if(onReport)try{onReport(payload)}catch{}}
 catch{if(!c.signal.aborted)set('error')}finally{sending.current=false}}
 if(state==='sent')return <p role="status" className="pn-note"><CheckCircle2 size={16}/>{t('Сообщение отправлено на проверку.','Report submitted for review.','Xabar tekshirish uchun yuborildi.')}</p>;
 return <div className="pn-report"><button className="pn-link" aria-expanded={open} onClick={()=>setOpen(v=>!v)}>{t('Сообщить об ошибке в задании','Report a problem with this question','Topshiriqdagi xato haqida xabar berish')}</button>{open&&<form onSubmit={send}><label className="pn-text-label">{t('Что выглядит неверно?','What looks wrong?','Qayerda xato bor?')}<textarea rows={2} maxLength={1200} value={message} onChange={e=>msg(e.target.value)}/></label><p className="pn-footnote">{t('Администратор увидит текст сообщения и номер задания. Не добавляй личные данные.','The administrator will see your message and the question ID. Leave out personal details.','Administrator xabaringni va topshiriq raqamini ko‘radi. Shaxsiy ma’lumot yozma.')}</p><button type="submit" className="pn-sec" disabled={!message.trim()||state==='busy'}>{state==='busy'?t('Отправляем…','Sending…','Yuborilmoqda…'):t('Подтвердить отправку','Confirm and send','Tasdiqlash va yuborish')}</button>{['login','error','limit'].includes(state)&&<p role="alert" className="pn-error">{state==='login'?t('Войди в аккаунт, чтобы отправить сообщение.','Sign in to submit a report.','Xabar yuborish uchun hisobga kir.'):state==='limit'?t('Слишком много сообщений. Попробуй позже.','Too many reports. Try again later.','Xabarlar ko‘p. Keyinroq yana urinib ko‘r.'):t('Сообщение не отправлено. Попробуй ещё раз.','The report was not sent. Try again.','Xabar yuborilmadi. Yana urinib ko‘r.')}</p>}</form>}</div>
}
export function Training({topics,lessons,onStart,lang='ru'}){
 const t=tr(lang),bank=getCurriculum(lang),refs=topics||bank.topics,byId=lessons||bank.lessons;
 const available=refs.filter(x=>byId[x.id]?.questions?.length),[ids,select]=useState(()=>available.slice(0,2).map(x=>x.id)),chosen=available.filter(x=>ids.includes(x.id)),sorted=[...chosen].sort((a,b)=>a.id.localeCompare(b.id,'en'));
 const planned=[],parallel=[];
 for(let i=0;i<8&&planned.length<10;i++){
   for(const topic of sorted){if(planned.length>=10)break;const l=byId[topic.id],n=l.questions.length,q=i<n?l.questions[i]:l.parallelQuestions?.[i-n];if(!q||planned.some(x=>x.id===q.id))continue;planned.push({...q,sourceLessonId:topic.id});parallel.push(i<n?l.parallelQuestions?.[i]||null:null);}
   if(planned.length>=Math.max(6,sorted.length)&&i>=1)break;
 }
 function flip(id){select(a=>a.includes(id)?a.filter(x=>x!==id):a.length>=5?a:[...a,id]);}
 const title=t('Подготовка к контрольной','Test preparation','Nazorat ishiga tayyorgarlik');
 function start(){if(planned.length<6)return;onStart({id:'training-'+sorted.map(x=>x.id).join('-'),title,explanation:chosen.map(x=>x.title).join(' · '),questions:planned,parallelQuestions:parallel,training:true});}
 return <section className="pn-study pn-training"><div className="pn-brow"><span className="pn-brow-icon"><Target size={16}/></span>{t('ТРЕНИРОВКА','PRACTICE LAB','MASHQ')}</div><h1>{title}<span className="pn-highlight">.</span></h1><p className="pn-lead">{t('Выбери до пяти тем. Пикс соберёт по ним 6–10 разных заданий.','Choose up to five topics. Pix will build a mixed test with 6–10 different questions.','Beshtagacha mavzuni tanla. Piks ulardan 6–10 ta turli savolli sinov tuzadi.')}</p>
 <article className="pn-paper"><h2>{t('Выбери темы','Choose topics','Mavzularni tanla')}</h2><div className="pn-topic-grid">{available.map(x=><button key={x.id} aria-pressed={ids.includes(x.id)} disabled={!ids.includes(x.id)&&chosen.length>=5} onClick={()=>flip(x.id)}><span>{x.icon}</span><b>{x.title}</b><i>{ids.includes(x.id)?<Check size={15}/>:null}</i></button>)}</div>
 {planned.length<6&&<p className="pn-note">{t('Добавь ещё тему, чтобы набрать 6 разных заданий.','Choose another topic to reach six different questions.','Oltita turli savol yig‘ish uchun yana bir mavzu tanla.')}</p>}<p className="pn-footnote">{t('Вопросов','Questions','Savollar')}: <strong>{planned.length}</strong> · {t('За один и тот же набор тем награда начисляется только один раз.','Each set of topics earns a reward only once.','Bir xil mavzular to‘plami uchun mukofot faqat bir marta beriladi.')}</p><button className="pn-main" disabled={planned.length<6} onClick={start}><FlaskConical size={17}/>{t('Начать тренировку','Start practice test','Mashqni boshlash')}<ArrowRight size={17}/></button></article></section>
}
