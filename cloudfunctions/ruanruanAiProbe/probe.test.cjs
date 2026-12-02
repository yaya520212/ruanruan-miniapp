const test = require('node:test');
const assert = require('node:assert/strict');
const { createProbe } = require('./probe');
test('unauthenticated and wrong-app calls cannot consume AI quota', async () => {
  for (const context of [{}, { OPENID: 'test', APPID: 'other' }]) {
    const probe = createProbe({ getWXContext: () => context });
    assert.equal((await probe({ action: 'text', caseIndex: 0 })).code, 'UNAUTHORIZED');
  }
});
test('health is free and unset tester blocks model consumption', async () => {
  delete process.env.AI_TEST_OPENID;
  const probe = createProbe({ getWXContext: () => ({ OPENID: 'test', APPID: 'wx14cb84c53911d50e' }) });
  assert.equal((await probe({ action: 'health' })).freeOnly, true);
  assert.equal((await probe({ action: 'text', caseIndex: 0 })).code, 'TESTER_NOT_CONFIGURED');
});
test('uses only the gift-only provider and fixed test cases', async () => {
  process.env.AI_TEST_OPENID = 'test';
  let called;
  const probe = createProbe({
    getWXContext: () => ({ OPENID: 'test', APPID: 'wx14cb84c53911d50e' }),
    ai: () => ({ createModel(provider) { assert.equal(provider, 'hunyuan-v3'); return { generateText: async args => { called = args; return { choices: [] }; } }; } }),
  });
  assert.equal((await probe({ action: 'text', caseIndex: 0 })).ok, true);
  assert.equal(called.model, 'hy3');
  assert.equal((await probe({ action: 'text', caseIndex: 99 })).code, 'INVALID_TEST_CASE');
  delete process.env.AI_TEST_OPENID;
});
test('private reply validates input, preserves plain and JSON replies, and rejects malformed output', async () => {
  process.env.AI_TEST_OPENID = 'test';
  let output = '本云在这里。（有一点想你。）';
  let calls = 0;
  const probe = createProbe({getWXContext:()=>({OPENID:'test',APPID:'wx14cb84c53911d50e'}),ai:()=>({createModel:()=>({generateText:async()=>{calls++;return {text:output}}})})});
  try {
    assert.equal((await probe({action:'reply',text:' '})).code,'INVALID_INPUT');
    assert.equal((await probe({action:'reply',text:'x'.repeat(2001)})).code,'INVALID_INPUT');
    assert.equal(calls,0);
    assert.equal((await probe({action:'reply',text:'今天不错'})).reply,output);
    output='{"reply":"好呀。（本云也开心。）"}';
    assert.equal((await probe({action:'reply',text:'今天不错'})).reply,'好呀。（本云也开心。）');
    output='{broken';
    assert.equal((await probe({action:'reply',text:'今天不错'})).code,'INVALID_RESPONSE');
    process.env.AI_TEST_OPENID='someone-else';
    assert.equal((await probe({action:'reply',text:'今天不错'})).code,'TESTER_NOT_CONFIGURED');
  } finally {delete process.env.AI_TEST_OPENID;}
});
