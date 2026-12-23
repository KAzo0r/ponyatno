const { test } = require('node:test');
const assert = require('node:assert/strict');
const { complete, dayAt, forDate, initial, patch } = require('../dist/progress.model');
const day='2026-12-23', next='2026-12-24';
const x={lessonId:'fractions',xp:30,coins:15,errors:[]};
const mistake={questionId:'q1',lessonId:'fractions',question:'Сколько будет 1/2 + 1/4?',answer:'2/6',correctAnswer:'3/4',explanation:'Приведи к общему знаменателю.'};
test('первая награда повышает уровень, повторы идемпотентны',()=>{
 const start=initial(),s=complete(start,x,day);
 assert.deepEqual([s.xp,s.todayXp,s.coins,s.level,s.streak],[30,30,15,2,1]);
 assert.deepEqual(complete(s,x,day),s);assert.equal(start.xp,0);
 assert.equal(complete(s,{lessonId:'percent'},day).streak,1);
});
test('цель и серия отсчитываются в часовом поясе ученика, прошлые уровни сохраняются',()=>{
 assert.equal(dayAt(new Date('2026-12-23T20:01:00Z'),'Asia/Tashkent'),next);
 const a=complete(initial(),x,day); assert.equal(forDate(a,next).todayXp,0);
 const b=complete(a,{lessonId:'eq'},next);assert.equal(b.streak,2);assert.equal(b.todayXp,30);
 assert.equal(forDate(b,'2026-12-26').streak,0);
 const c=complete(b,{lessonId:'review:1'},'2026-12-26');assert.equal(c.streak,1);assert.equal(c.level,4);
});
test('реестр ошибок не дублируется и допускает удаление отработанного примера',()=>{
 const s=complete(initial(),{...x,errors:[mistake,mistake]},day);
 assert.deepEqual(s.errors,[mistake]);assert.deepEqual(patch(s,{errors:[]},day).errors,[]);
 assert.throws(()=>patch(s,{errors:[{...mistake,answer:'ой'}]},day));
});
test('покупки и экипировка привязаны к балансу, цены определяет сервер',()=>{
 const s=complete(initial(),x,day);
 const bought=patch(s,{coins:5,items:['bow'],equipped:['bow']},day);
 assert.deepEqual(bought.items,['bow']);assert.deepEqual(bought.equipped,['bow']);assert.equal(bought.coins,5);
 assert.deepEqual(patch(bought,{equipped:[]},day).equipped,[]);
 assert.throws(()=>patch(s,{coins:15,items:['bow']},day));
 assert.throws(()=>patch(s,{coins:0,items:['crown']},day));
 assert.throws(()=>patch(s,{equipped:['crown']},day));
 assert.throws(()=>patch({...s,items:['scarf','bow']},{equipped:['scarf','bow']},day));
});
test('произвольные изменения баланса и наград отклоняются',()=>{
 const s=initial(); assert.throws(()=>patch(s,{xp:100},day));
 assert.throws(()=>complete(s,{...x,xp:100},day));assert.throws(()=>patch(s,{dailyGoal:17},day));
 assert.equal(patch(s,{dailyGoal:60},day).dailyGoal,60);
 assert.throws(()=>complete(s,{lessonId:'',errors:[]},day));assert.throws(()=>patch(s,{items:['constructor'],coins:0},day));
});