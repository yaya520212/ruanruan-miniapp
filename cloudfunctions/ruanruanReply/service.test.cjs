const test=require('node:test');
const assert=require('node:assert/strict');
const {createReply}=require('./service.cjs');
const {createReserve}=require('./quota.cjs');
const context={OPENID:'ordinary-user-not-tester',APPID:'wx14cb84c53911d50e'};
test('ordinary authenticated user receives checked response without tester gate',async()=>{
  const checks=[];
  const reply=createReply({reserve:async()=>true,check:async t=>{checks.push(t);return true},generate:async()=>({text:'本云记着。'})});
  assert.deepEqual(await reply({text:'今天写完了',nickname:'小云'},context),{ok:true,reply:'本云记着。'});
  assert.deepEqual(checks,['今天写完了\n小云','本云记着。']);
});
test('invalid identity and input cannot reserve or consume model quota',async()=>{
  const reply=createReply({reserve:()=>assert.fail('reserve')});
  assert.equal((await reply({text:'hello'},{})).code,'UNAUTHORIZED');
  assert.equal((await reply({text:'hello'},{...context,APPID:'other'})).code,'UNAUTHORIZED');
  assert.equal((await reply({text:'x'.repeat(2001)},context)).code,'INVALID_INPUT');
});
test('quota, moderation rejection and unavailable moderation fail closed',async()=>{
  for (const deps of [
    {reserve:async()=>false,check:()=>assert.fail('check')},
    {reserve:async()=>true,check:async()=>false},
    {reserve:async()=>true,check:async()=>{throw Error('down')}}
  ]) {
    const reply=createReply({...deps,generate:()=>assert.fail('model')});
    assert.equal((await reply({text:'hello'},context)).ok,false);
  }
});
test('unsafe output never reaches the client; model failure is not success',async()=>{
  let n=0;
  const reply=createReply({reserve:async()=>true,check:async()=>++n===1,generate:async()=>({text:'blocked'})});
  assert.equal((await reply({text:'hello'},context)).code,'CONTENT_BLOCKED');
  const fail=createReply({reserve:async()=>true,check:async()=>true,generate:async()=>{throw Error('socket')}});
  assert.equal((await fail({text:'hello'},context)).code,'SERVICE_UNAVAILABLE');
});
test('quota limits user, global volume, cooldown and resets on China day boundary',async()=>{
  const map=new Map();let time=Date.UTC(2026,8,29,4);
  const reserve=createReserve(async fn=>fn({get:async id=>map.get(id),set:async(id,v)=>map.set(id,v)}),()=>time);
  assert.equal(await reserve('a'),true);assert.equal(await reserve('a'),false);
  for(let i=1;i<20;i++){time+=10001;assert.equal(await reserve('a'),true)}
  time+=10001;assert.equal(await reserve('a'),false);
  map.set('ai_global',{day:'2026-09-29',count:500});assert.equal(await reserve('b'),false);
  time=Date.UTC(2026,8,29,16);assert.equal(await reserve('a'),true);
});
