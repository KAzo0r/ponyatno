import {PasswordField,passwordQuality} from './PasswordMotion.jsx';
import React, { useId, useRef, useEffect, useState } from 'react';
import './pet.css';
import {getCurriculum} from './curriculum.js';

const names = { bow: 'Лавандовый бант', scarf: 'Тёплый шарф', crown: 'Бумажная корона', plant: 'Росток', art: 'Постер «Орбита»', stars: 'Гирлянда' };
const shop = [
  {id:'bow',cost:10,type:'wear',note:'Бант с двумя шёлковыми лентами.'},
  {id:'plant',cost:15,type:'room',note:'Маленький сад на подоконнике.'},
  {id:'scarf',cost:25,type:'wear',note:'Вязаный шарф цвета мандарина.'},
  {id:'art',cost:30,type:'room',note:'Сатурн и его лавандовые кольца.'},
  {id:'crown',cost:40,type:'wear',note:'Золотая корона юного исследователя.'},
  {id:'stars',cost:45,type:'room',note:'Тёплые звёзды над кроваткой.'},
];
const safeNum = (value, backup=0) => Number.isFinite(Number(value)) ? Math.max(0, Number(value)) : backup;
const list = value => Array.isArray(value) ? value : [];
const spaced = number => Number(number).toLocaleString('ru-RU');
function Star({x,y,s=1,fill='#ffe284'}) {
  return <path transform={'translate('+x+' '+y+') scale('+s+')'} d="m0 -7 2 4.5 4.8 .5 -3.6 3.2 1 4.8L0 3 -4.2 6l1-4.8-3.6-3.2 4.8-.5Z" fill={fill}/>;
}
function Ornament({id}) {
  if(id==='bow') return <g stroke="#8d70cd" strokeWidth="2.5" strokeLinejoin="round"><path d="M31 26Q8 7 11 30t19 8l-6 16 12-6 6 7 2-20Z" fill="#c09af0"/><path d="M34 27q26-22 22 3t-18 8Z" fill="#ad86df"/><circle cx="34" cy="31" r="7" fill="#e9cdff"/></g>;
  if(id==='scarf') return <g stroke="#ce693f" strokeWidth="2.5"><path d="M15 20q14-12 34-1l-1 12-10 2 7 18-10 6-9-22-12-4Z" fill="#ff975d"/><path d="m32 40 9-4m-6 11 8-4M18 25q15 8 28-1" stroke="#ffca8c" fill="none" strokeWidth="4"/></g>;
  if(id==='crown')return <g stroke="#b78522" strokeWidth="2.5" strokeLinejoin="round"><path d="m7 21 14 8 11-18 13 18 12-8-5 27H12Z" fill="#ffcf60"/><path d="M14 41h37" stroke="#fff1a5"/><path d="m32 31 4 4-4 4-4-4Z" fill="#b38be6" stroke="none"/></g>;
  if(id==='plant')return <g strokeWidth="2.5" strokeLinejoin="round"><path d="M34 40Q31 21 39 12" stroke="#4a8c64" fill="none"/><path d="M31 33C12 32 15 19 15 18c13 0 18 5 16 15Zm5-10C35 9 47 7 52 8c1 10-7 15-16 15Z" fill="#77c789" stroke="#55a470"/><path d="M19 38h29l-5 18H24Z" fill="#eb976f" stroke="#c67b5a"/><path d="M17 36h33v7H17Z" fill="#ffc397" stroke="#c67b5a"/></g>;
  if(id==='art')return <g><rect x="9" y="9" width="47" height="46" rx="3" fill="#eab980"/><rect x="14" y="14" width="37" height="36" rx="1" fill="#454479"/><circle cx="32" cy="31" r="9" fill="#eca080"/><ellipse cx="32" cy="32" rx="17" ry="4" fill="none" stroke="#dfc9fc" strokeWidth="3" transform="rotate(-22 32 32)"/><Star x={44} y={19} s={0.4}/></g>;
  return <g><path d="M4 16Q28 37 60 16" stroke="#9b8061" strokeWidth="2.5" fill="none"/><path d="M13 22v7m18-2v8m18-12v8" fill="none" stroke="#c8a46b" strokeWidth="2"/><Star x={13} y={33} s={.88}/><Star x={31} y={41} s={1.2}/><Star x={50} y={35} s={.9}/></g>;
}
function ItemArt({id}) {return <svg viewBox="0 0 64 64" aria-hidden="true"><Ornament id={id}/></svg>}

export function PetMascot({level=1,mood='happy',size=160,equipped=[],lang='ru'}) {
  const uid = 'px'+useId().replace(/[^a-zA-Z0-9_-]/g,'');
  const outfit=list(equipped);const delighted=['celebrate','excited','reward','success','joy'].includes(mood);
  return <svg className={'pk-mascot '+(delighted?'pk-joy':'')} style={{width:size,height:'auto',maxWidth:'100%'}} viewBox="0 0 220 190" role="img" aria-label={(lang==='en'?'Pix the axolotl, level ':lang==='uz'?'Piks, aksolotl, daraja ':'Пикс, аксолотль, уровень ')+level}>
    <defs>
      <linearGradient id={uid+'-mint'} x1="0" x2=".3" y1="0" y2="1" gradientUnits="objectBoundingBox"><stop stopColor="#b6efcc"/><stop offset=".65" stopColor="#80dfc2"/><stop offset="1" stopColor="#64c8b2"/></linearGradient>
      <linearGradient id={uid+'-fin'} x1="0" x2="1" y1="0" y2="1"><stop stopColor="#ffc0b2"/><stop offset="1" stopColor="#f58a9c"/></linearGradient>
    </defs>
    <ellipse cx="112" cy="174" rx="64" ry="8" fill="#256259" opacity=".13"/>
    <g className="pk-float">
      <g stroke="#38776e" strokeWidth="3.4" strokeLinejoin="round">
        <path d="M136 133q35 10 52-16c3-5 9-8 11-2 5 18-9 43-27 46q-21 3-34-10Z" fill="#8edcc0"/>
        <path d="M144 146q33 10 47-22" fill="none" stroke="#61bcaa" strokeWidth="2.5"/>
        <path d="M77 121q-17 17-9 39c1 7 13 7 18 1 11 7 31 9 46 1 7 7 21 5 22-4q3-23-15-39Z" fill={'url(#'+uid+'-mint)'}/>
        <path d="M86 147q6-15 23-15 21 0 26 18-9 16-27 16-17 0-22-13Z" fill="#d8f7da" stroke="none"/>
      </g>
      <g className="pk-gills" stroke="#b8677d" fill={'url(#'+uid+'-fin)'} strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round">
        <path d="M61 81C42 80 27 66 30 54q2-7 9-2l8 7c-3-16 4-21 9-15l12 15Z"/>
        <path d="M57 97C38 104 15 105 13 93q0-6 9-8c-13-4-14-13-7-15 15-4 33 4 45 12Z"/>
        <path d="M59 109c-10 17-29 27-35 20-3-4 2-10 6-14-12 3-16-3-11-9 7-8 24-14 38-12Z"/>
        <g transform="translate(220 0) scale(-1 1)"><path d="M61 81C42 80 27 66 30 54q2-7 9-2l8 7c-3-16 4-21 9-15l12 15Z"/><path d="M57 97C38 104 15 105 13 93q0-6 9-8c-13-4-14-13-7-15 15-4 33 4 45 12Z"/><path d="M59 109c-10 17-29 27-35 20-3-4 2-10 6-14-12 3-16-3-11-9 7-8 24-14 38-12Z"/></g>
      </g>
      <path d="M50 96c0-27 12-44 39-49q8-3 15-2c0-7 5-13 10-14 5 0 4 9 3 12 4-6 11-8 14-4 1 2-2 6-4 8 30 3 45 24 45 51-1 29-24 40-62 40-39 0-60-13-60-42Z" fill={'url(#'+uid+'-mint)'} stroke="#38776e" strokeWidth="3.4" strokeLinejoin="round"/>
      <path d="M65 75q8-13 24-15" fill="none" stroke="#ddfae3" strokeWidth="5" opacity=".9" strokeLinecap="round"/>
      <ellipse cx="76" cy="106" rx="11" ry="6" fill="#f3a4a6"/><ellipse cx="147" cy="106" rx="11" ry="6" fill="#f3a4a6"/>
      <g fill="#234d51" className="pk-eyes">
        {delighted ? <g fill="none" stroke="#234d51" strokeWidth="4.5" strokeLinecap="round"><path d="M77 95q6-9 13 0m39 0q6-9 13 0"/></g>:<><ellipse cx="84" cy="94" rx="6.6" ry="8.6"/><ellipse cx="135" cy="94" rx="6.6" ry="8.6"/><circle cx="85.5" cy="91" r="2.2" fill="#fff"/><circle cx="137" cy="91" r="2.2" fill="#fff"/></>}
      </g>
      <path d={delighted?'M98 107q11 5 23-1-3 15-13 12-7-1-10-11Z':'M101 106q8 10 18-1'} fill={delighted?'#e58899':'none'} stroke="#345e5b" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round"/>
      <g fill="#9ce5c9" stroke="#38776e" strokeWidth="3" strokeLinecap="round"><path d="M77 136q-9-1-10 9 3 6 11 1"/><path d="M143 136q9-1 10 9-3 6-11 1"/></g>
      {outfit.includes('bow')&&<g transform="translate(126 30) rotate(14) scale(.63)"><Ornament id="bow"/></g>}
      {outfit.includes('scarf')&&<g transform="translate(73 111) scale(1.16 .92)"><Ornament id="scarf"/></g>}
      {outfit.includes('crown')&&<g transform="translate(76 -2) scale(1.05 .98)"><Ornament id="crown"/></g>}
      {delighted&&<g className="pk-sparkles"><Star x={31} y={36} s={1.1}/><Star x={181} y={40} s={.8}/><Star x={196} y={57} s={.5}/></g>}
    </g>
  </svg>
}

function RoomScene({equipped}) {
  const uid='room'+useId().replace(/[^a-zA-Z0-9_-]/g,'');
  return <svg className="pk-scene-art" viewBox="0 0 700 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id={uid+'w'} x2="0" y2="1"><stop stopColor="#eff1ff"/><stop offset="1" stopColor="#e3dcfa"/></linearGradient><pattern id={uid+'wall'} width="24" height="24" patternUnits="userSpaceOnUse"><path d="M12 7v4m-2-2h4" fill="none" stroke="#c9c3e3" opacity=".5" strokeWidth="1.2"/></pattern></defs>
    <path fill={'url(#'+uid+'w)'} d="M0 0h700v210H0Z"/><path fill={'url(#'+uid+'wall)'} d="M0 0h700v210H0Z"/>
    <path d="M0 206h700v8H0Z" fill="#d1bfd9"/><path d="M0 214h700v86H0Z" fill="#f1d6b9"/>
    <g fill="none" stroke="#dfba9f" strokeWidth="2"><path d="M0 244h700M0 279h700m-562-66-19 31m405 0 14 35m89-66 26 31m-411 0-7 35m177 0 4 22m-366-22-17 22"/></g>
    <g transform="translate(67 31)">
      <rect width="126" height="106" rx="27" fill="#cdbfd9"/><rect x="5" y="-4" width="116" height="104" rx="23" fill="#fffffc"/>
      <rect x="12" y="4" width="102" height="89" rx="17" fill="#afe4ed"/><circle cx="86" cy="25" r="14" fill="#fff2b1"/>
      <path d="M13 65q21-13 41-1 28-22 59-6v21q0 14-15 14H30q-17 0-17-15Z" fill="#a6d6ad"/>
      <path d="M61 4v89M12 48h102" stroke="#fffcf0" strokeWidth="5"/><rect x="-3" y="97" width="135" height="9" rx="4" fill="#bb9d96"/>
      {equipped.includes('plant')&&<g transform="translate(74 50) scale(.84)"><Ornament id="plant"/></g>}
    </g>
    <g transform="translate(540 92)"><path d="M0 45h85v10H0Z" fill="#c89980"/><path d="M9 54h8v8H9Zm58 0h8v8h-8Z" fill="#ab856f"/><rect x="8" y="14" width="11" height="31" rx="2" fill="#a8a3e2"/><rect x="19" y="7" width="10" height="38" rx="2" fill="#f3b66c"/><rect x="30" y="19" width="13" height="26" rx="2" fill="#91c9b0"/><path d="m45 13 9-3 12 31-9 4Z" fill="#e89ca0"/></g>
    {equipped.includes('art')&&<g transform="translate(492 11) scale(1.25)"><Ornament id="art"/></g>}
    {equipped.includes('stars')&&<g transform="translate(206 -8)"><path d="M0 8q143 64 284 0" fill="none" stroke="#bfa272" strokeWidth="2.6"/>{[ [28,21],[77,34],[132,40],[191,36],[249,23] ].map(([x,y])=><g key={x}><path d={'M'+x+' '+y+'v8'} stroke="#bfa272" strokeWidth="2"/><Star x={x} y={y+12} s={1.05}/></g>)}</g>}
    <ellipse cx="349" cy="250" rx="135" ry="25" fill="#cdadd7"/><ellipse cx="349" cy="245" rx="132" ry="24" fill="#f5d3e5"/><ellipse cx="349" cy="245" rx="118" ry="18" fill="none" stroke="#eab5d1" strokeWidth="3"/>
    <path d="M598 198h64v7h-64Zm5 8h6v23h-6Zm47 0h6v23h-6Z" fill="#cba58f"/>
  </svg>
}

const trFor=lang=>(ru,en,uz)=>lang==='en'?en:lang==='uz'?uz:ru;
const localShop={
 bow:['Lavender bow','Binafsha bant','A bow with two silk ribbons.','Ikkita ipak tasmali bant.'],
 plant:['Little sprout','Nihol','A tiny windowsill garden.','Deraza tokchasidagi kichik bog‘.'],
 scarf:['Cozy scarf','Issiq sharf','A knitted tangerine scarf.','Mandarin rangli to‘qilgan sharf.'],
 art:['Orbit poster','Orbita posteri','Saturn with lavender rings.','Binafsha halqali Saturn.'],
 crown:['Paper crown','Qog‘oz toj','A golden crown for an explorer.','Tadqiqotchi uchun oltinrang toj.'],
 stars:['Star lights','Yulduz chiroqlari','Warm stars above the bed.','To‘shak ustidagi iliq yulduzlar.']
};
export function PetRoom({progress={},onUpdate,lang='ru'}){
 const T=trFor(lang),[filter,setFilter]=useState('all'),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false),[tap,setTap]=useState(0),lock=useRef(false);
 const owned=list(progress.items),equipped=list(progress.equipped),coins=safeNum(progress.coins),level=safeNum(progress.level,1)||1;
 const name=i=>T(names[i],localShop[i][0],localShop[i][1]),quotes=[T('Привет, друг!','Hi there, friend!','Salom, do‘stim!'),T('Подсказка поможет попробовать ещё раз.','A hint can help you try again.','Maslahat bilan yana urinib ko‘r.'),T('Даже маленькая задача — это шаг вперёд.','A tiny puzzle is still a step forward.','Kichkina masala ham oldinga bir qadam.')];
 async function handle(item){if(lock.current||!onUpdate)return;const have=owned.includes(item.id),on=equipped.includes(item.id);if(!have&&coins<item.cost)return;
 const keep=equipped.filter(id=>id!==item.id&&(on||item.type!=='wear'||!shop.some(s=>s.id===id&&s.type==='wear'))),next=on?keep:[...keep,item.id];
 lock.current=true;setBusy(true);try{await onUpdate(have?{equipped:next}:{coins:coins-item.cost,items:[...owned,item.id],equipped:next});setNotice((on?T('Убрано: ','Removed: ','Olib qo‘yildi: '):T('Добавлено: ','Added: ','Qo‘shildi: '))+name(item.id))}catch{setNotice(T('Изменения не сохранились. Попробуй снова.','Could not save. Try again.','O‘zgarish saqlanmadi. Yana urinib ko‘r.'))}finally{lock.current=false;setBusy(false)}}
 return <section className="pk-view"><div className="pk-eyebrow"><span/>{T('Твой напарник','Your companion','Sening hamrohing')}</div><header className="pk-header"><div><h1>{T('Комната Пикса','Pix’s room','Piksning xonasi')}</h1><p>{T('Уютное место для маленьких побед.','A cozy place for small victories.','Kichik g‘alabalar uchun shinam joy.')}</p></div><span className="pk-balance"><span className="pk-coin">✦</span>{spaced(coins)}</span></header>
 <div className="pk-scene"><RoomScene equipped={equipped}/><div className="pk-room-level"><span>✦</span> {T('Уровень','Level','Daraja')} {level}</div><button type="button" title={T('Погладить Пикса','Give Pix a pat','Piksni silash')} className="pk-pet-button" onClick={()=>setTap(n=>n+1)}><PetMascot lang={lang} level={level} mood={tap?'excited':'happy'} size={185} equipped={equipped}/></button></div>
 <div className="pk-quote" aria-live="polite"><b>{T('Пикс','Pix','Piks')}</b><span>{tap?quotes[(tap-1)%quotes.length]:T('Нажми на меня! Соскучился по нашим урокам.','Tap me! I missed our lessons.','Meni bos! Birga o‘qishni sog‘indim.')}</span></div>
 <div className="pk-shop-head"><div><div className="pk-eyebrow"><span/>{T('За учебные монеты','For study coins','O‘quv tangalariga')}</div><h2>{T('Маленькая лавка','Little shop','Kichkina do‘kon')}</h2></div></div>
 <div className="pk-filters" aria-label={T('Категории','Categories','Toifalar')}>{[['all',T('Всё','All','Barchasi')],['wear',T('Одежда','Clothing','Kiyim')],['room',T('Для комнаты','Room decor','Xona jihozlari')]].map(([k,x])=><button key={k} type="button" aria-pressed={filter===k} className={filter===k?'active':''} onClick={()=>setFilter(k)}>{x}</button>)}</div>
 <div className="pk-items">{shop.filter(i=>filter==='all'||filter===i.type).map(item=>{const have=owned.includes(item.id),on=equipped.includes(item.id),n=name(item.id),verb=on?T('Убрать','Remove','Olib qo‘yish'):T('Применить','Use','Qo‘llash');return <article key={item.id} className={'pk-item pk-item-'+item.id}><div className="pk-art"><ItemArt id={item.id}/>{on&&<span className="pk-eq">✓</span>}</div><h3>{n}</h3><p>{T(item.note,localShop[item.id][2],localShop[item.id][3])}</p><button type="button" disabled={busy||(!have&&coins<item.cost)} aria-label={have?verb+' '+n:T('Купить','Buy','Sotib olish')+' '+n+' · '+item.cost} onClick={()=>handle(item)}>{have?verb:<><span aria-hidden="true" className="pk-coin">✦</span>{item.cost} {T('монет','coins','tanga')}</>}</button></article>})}</div><div role="status" className="pk-notice">{notice}</div><p className="pk-footnote">{T('Монеты дают за занятия. Пропуск дня не расстроит Пикса.','Earn coins by studying. Pix won’t mind if you miss a day.','Tangalarni darslardan olasan. Bir kun tanaffus qilsang, Piks xafa bo‘lmaydi.')}</p></section>
}
export const AVATARS={pix:'🫧',fox:'🦊',cat:'🐱',koala:'🐨',frog:'🐸',penguin:'🐧'};
const choices={math:['Математика','Mathematics','Matematika'],russian:['Русский язык','Russian','Rus tili'],english:['Английский язык','English','Ingliz tili'],physics:['Физика','Physics','Fizika'],biology:['Биология','Biology','Biologiya'],chemistry:['Химия','Chemistry','Kimyo'],history:['История','History','Tarix'],geography:['География','Geography','Geografiya'],informatics:['Информатика','Computer science','Informatika']};
async function authRequest(path,method,data){const r=await fetch('/api/auth/'+path,{method,credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});let json={};try{json=await r.json()}catch{}if(!r.ok)throw Error(Array.isArray(json.message)?json.message.join(', '):json.message||String(r.status));return json}
function AccountFields({account,onAccount,onPasswordChanged,T,lang}){
 const [form,setForm]=useState(()=>({name:account.name??'',avatar:account.avatar??'pix',grade:account.grade??7,subjects:Array.isArray(account.subjects)?account.subjects:[],goal:account.goal??'',preferences:{theme:'light',lang,fontSize:'normal',sound:true,...account.preferences}}));
 const [extra,setExtra]=useState([]);useEffect(()=>{let live=true;fetch('/api/lessons',{credentials:'same-origin'}).then(r=>r.ok?r.json():null).then(v=>{if(live&&Array.isArray(v?.subjects))setExtra(v.subjects)}).catch(()=>{});return()=>{live=false}},[account.id]);const subjectList=Object.values(Object.fromEntries([...getCurriculum(lang).subjects,...extra].map(s=>[s.id,s])));
 const [oldPass,old]=useState(''),[newPass,pw]=useState(''),[confirm,conf]=useState(''),[status,st]=useState(''),[passStatus,pst]=useState(''),[busy,work]=useState(false);const lock=useRef(false),passwordField=useRef(null);const set=(k,v)=>setForm(f=>({...f,[k]:v})), pref=(k,v)=>setForm(f=>({...f,preferences:{...f.preferences,[k]:v}}));
 useEffect(()=>{pref('theme',account.preferences?.theme==='dark'?'dark':'light')},[account.preferences?.theme]);
 async function applyTheme(v){if(lock.current)return;const oldTheme=account.preferences?.theme==='dark'?'dark':'light';pref('theme',v);lock.current=true;work(true);try{if(onAccount)await onAccount({preferences:{theme:v}});else await authRequest('profile','PATCH',{preferences:{...account.preferences,theme:v}})}catch{pref('theme',oldTheme);st(fail)}finally{work(false);lock.current=false}}
 const fail=T('Не сохранено. Проверь данные и повтори.','Not saved. Check the details and retry.','Saqlanmadi. Ma’lumotlarni tekshirib, qayta urinib ko‘r.');
 async function store(e){e.preventDefault();if(lock.current)return;lock.current=true;work(true);try{const data={...form,name:form.name.trim(),goal:form.goal.trim()};if(onAccount)await onAccount(data);else await authRequest('profile','PATCH',data);st(T('Настройки сохранены.','Settings saved.','Sozlamalar saqlandi.'))}catch{st(fail)}finally{work(false);lock.current=false}}
 async function password(e){e.preventDefault();if(lock.current)return;if(passwordQuality(newPass)!=='strong'){passwordField.current?.reject();conf('');pst(T('Выбери длинную уникальную фразу.','Choose a long unique phrase.','Uzun va noyob ibora tanla.'));return}if(newPass!==confirm){pst(T('Новые пароли не совпадают.','New passwords do not match.','Yangi parollar mos kelmadi.'));return}lock.current=true;work(true);try{const accountAfter=await authRequest('password','POST',{currentPassword:oldPass,newPassword:newPass});if(onPasswordChanged)onPasswordChanged(accountAfter);old('');pw('');conf('');pst(T('Пароль изменён.','Password updated.','Parol yangilandi.'))}catch{pst(T('Пароль не изменён. Проверь текущий пароль и длину нового.','Password unchanged. Check the current password and the new password length.','Parol o‘zgarmadi. Joriy parolni va yangi parol uzunligini tekshiring.'))}finally{work(false);lock.current=false}}
 const opts=(a)=>a.map(([v,label])=><option key={v} value={v}>{label}</option>);
 return <><form className="pk-settings" onSubmit={store}><h2>{T('Настройки профиля','Profile settings','Profil sozlamalari')}</h2>
 <div className="pk-formgrid"><label>{T('Имя','Name','Ism')}<input value={form.name} required autoComplete="name" minLength={2} maxLength={60} onChange={e=>set('name',e.target.value)}/></label><label>{T('Класс','Grade','Sinf')}<select aria-label={T('Класс','Grade','Sinf')} value={form.grade} onChange={e=>set('grade',Number(e.target.value))}>{Array.from({length:11},(_,i)=><option key={i+1}>{i+1}</option>)}</select></label></div>
 <fieldset><legend>{T('Аватар','Avatar','Avatar')}</legend><div className="pk-filters">{Object.entries(AVATARS).map(([k,ico])=><button type="button" title={k} aria-label={k} key={k} aria-pressed={form.avatar===k} className={form.avatar===k?'active':''} onClick={()=>set('avatar',k)}>{ico}</button>)}</div></fieldset>
 <fieldset><legend>{T('Любимые предметы','Favorite subjects','Sevimli fanlar')}</legend><div className="pk-picks">{subjectList.map(({id:key,title:subjectTitle})=><label key={key}><input type="checkbox" checked={form.subjects.includes(key)} onChange={e=>set('subjects',e.target.checked?[...new Set([...form.subjects,key])]:form.subjects.filter(v=>v!==key))}/>{subjectTitle}</label>)}</div></fieldset>
 <label>{T('Что хочу изучить','My learning goal','O‘quv maqsadim')}<input value={form.goal} maxLength={160} onChange={e=>set('goal',e.target.value)}/></label>
 <div className="pk-formgrid"><label>{T('Язык','Language','Til')}<select aria-label={T('Язык','Language','Til')} value={form.preferences.lang} onChange={e=>pref('lang',e.target.value)}>{opts([['ru','Русский'],['en','English'],['uz','O‘zbekcha']])}</select></label><label>{T('Оформление','Theme','Mavzu')}<select aria-label={T('Оформление','Theme','Mavzu')} value={form.preferences.theme} disabled={busy} onChange={e=>applyTheme(e.target.value)}>{opts([['light',T('Светлое','Light','Yorug‘')],['dark',T('Тёмное','Dark','Qorong‘i')]])}</select></label><label>{T('Размер текста','Text size','Matn hajmi')}<select aria-label={T('Размер текста','Text size','Matn hajmi')} value={form.preferences.fontSize} onChange={e=>pref('fontSize',e.target.value)}>{opts([['small',T('Мелкий','Small','Kichik')],['normal',T('Обычный','Standard','Odatdagi')],['large',T('Крупный','Large','Katta')]])}</select></label><label className="pk-check"><input type="checkbox" checked={!!form.preferences.sound} onChange={e=>pref('sound',e.target.checked)}/>{T('Звук уроков','Lesson sounds','Dars ovozlari')}</label></div><button className="pk-action" disabled={busy}>{T('Сохранить настройки','Save settings','Sozlamalarni saqlash')}</button><div className="pk-notice" role="status">{status}</div></form>
 <form className="pk-settings" onSubmit={password}><h2>{T('Смена пароля','Change password','Parolni almashtirish')}</h2><label>{T('Текущий пароль','Current password','Joriy parol')}<PasswordField lang={lang} autoComplete="current-password" required value={oldPass} onChange={e=>old(e.target.value)}/></label><div className="pk-formgrid"><label>{T('Новый пароль','New password','Yangi parol')}<PasswordField ref={passwordField} lang={lang} policy autoComplete="new-password" required value={newPass} onChange={e=>pw(e.target.value)}/></label><label>{T('Повтори новый пароль','Confirm password','Yangi parolni takrorlang')}<PasswordField lang={lang} autoComplete="new-password" required value={confirm} onChange={e=>conf(e.target.value)}/></label></div><button className="pk-action" disabled={busy}>{T('Обновить пароль','Update password','Parolni yangilash')}</button><div role="status" className="pk-notice">{passStatus}</div></form></>
}
export function Profile({progress={},onUpdate,account,onAccount,onPasswordChanged,lang='ru'}){
 const T=trFor(lang),xp=safeNum(progress.xp),coins=safeNum(progress.coins),level=safeNum(progress.level,1)||1,streak=safeNum(progress.streak),today=safeNum(progress.todayXp),goal=safeNum(progress.dailyGoal,30)||30,lessons=list(progress.completed).length;
 const [saving,setSaving]=useState(false),[msg,setMsg]=useState('');
 async function setGoal(g){if(saving||!onUpdate||g===goal)return;setSaving(true);try{await onUpdate({dailyGoal:g});setMsg(T('Цель обновлена.','Goal updated.','Maqsad yangilandi.'))}catch{setMsg(T('Цель не сохранилась.','Could not save goal.','Maqsad saqlanmadi.'))}finally{setSaving(false)}}
 const badges=[['👣',T('Первый шаг','First step','Birinchi qadam'),T('Закончи один урок','Finish one lesson','Bitta darsni tugat'),lessons>0],['✦',T('Росток','Sprout','Nihol'),T('Набери 100 XP','Earn 100 XP','100 XP to‘pla'),xp>=100],['🪴',T('Новоселье','Housewarming','Yangi uy'),T('Купи один предмет','Buy an item','Bir buyum sotib ol'),list(progress.items).length>0],['🔥',T('Постоянство','Consistency','Muntazamlik'),T('Занимайся 3 дня подряд','Study 3 days in a row','3 kun ketma-ket o‘qi'),streak>=3]];
 return <section className="pk-view"><div className="pk-eyebrow"><span/>{T('Личный кабинет','Learning space','Shaxsiy kabinet')}</div><header className="pk-header"><div><h1>{T('Мой профиль','My profile','Mening profilim')}</h1><p>{T('Твои шаги за день, без оценок и спешки.','Your progress, at your own pace.','O‘z sur’atingda tinimsiz o‘sish.')}</p></div></header>
 <div className="pk-passport"><span className="pk-avatar">{account?.avatar&&account.avatar!=='pix'?<span className="pk-usericon">{AVATARS[account.avatar]||'🫧'}</span>:<PetMascot lang={lang} size={95} level={level} equipped={list(progress.equipped)}/>}</span><div><small>{T('Ученик','Student','O‘quvchi')} · {T('Класс','Grade','Sinf')} {account?.grade??7}</small><h2>{account?.name||T('Исследователь','Explorer','Tadqiqotchi')}</h2><p>{T('В команде с Пиксом','Team Pix','Piks jamoasi')} · {T('Уровень','Level','Daraja')} {level}</p></div><span className="pk-pass-star" aria-hidden="true">✦</span></div>
 <div className="pk-stats">{[['✦',xp,T('Всего XP','Total XP','Jami XP')],['◈',coins,T('Монеты','Coins','Tangalar')],['♨',streak,T('Серия, дн.','Streak, days','Ketma-ket kun')],['✓',lessons,T('Тем пройдено','Topics complete','Tugagan mavzular')]].map(([ico,v,label])=><div key={label}><span aria-hidden="true">{ico}</span><b>{spaced(v)}</b><small>{label}</small></div>)}</div>
 <div className="pk-goal"><div className="pk-shop-head"><div><div className="pk-eyebrow"><span/>{T('Твоя привычка','Your routine','O‘qish odating')}</div><h2>{T('Моя цель на день','My daily goal','Kunlik maqsadim')}</h2></div><b className="pk-xp">{today} / {goal} XP</b></div><div className="pk-meter" role="progressbar" aria-label={T('Прогресс цели','Goal progress','Kunlik natija')} aria-valuemin={0} aria-valuemax={goal} aria-valuenow={Math.min(today,goal)}><i style={{width:Math.min(100,today/goal*100)+'%'}}/></div><div className="pk-filters">{[15,30,60].map(n=><button key={n} type="button" disabled={saving} aria-pressed={goal===n} className={goal===n?'active':''} onClick={()=>setGoal(n)}>{n} XP</button>)}</div><span className="pk-notice" role="status">{msg}</span></div>
 <div className="pk-shop-head"><div><div className="pk-eyebrow"><span/>{T('Коллекция','Collection','To‘plam')}</div><h2>{T('Достижения','Achievements','Yutuqlar')}</h2></div></div><div className="pk-badges">{badges.map(([ico,title,desc,won])=><div key={title} className={'pk-badge '+(won?'pk-unlocked':'')}><span className="pk-medal" aria-hidden="true">{ico}</span><div><b>{title}</b><p>{desc}</p><small>{won?T('Получено','Earned','Olindi'):T('Впереди','Ahead','Oldinda')}</small></div></div>)}</div>
 {account&&<AccountFields key={account.id} account={account} onAccount={onAccount} onPasswordChanged={onPasswordChanged} T={T} lang={lang}/>}</section>
}
