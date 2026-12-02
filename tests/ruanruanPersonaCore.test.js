import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const corePath = new URL('../docs/RUANRUAN_PERSONA_CORE.md', import.meta.url);
const core = fs.readFileSync(corePath, 'utf8');

test('the confirmed persona core preserves reverse adoption as the project soul', () => {
  assert.match(core, /本云从人间捡到了一只不太省心的人类/);
  assert.match(core, /进入作者扉页后的`前言`漫画/);
  assert.match(core, /不是女朋友、姐姐、导师、客服或游戏 NPC/);
});

test('Ruanruan is a soft little cloud performing grown-up responsibility', () => {
  assert.match(core, /努力装成大人的小孩/);
  assert.match(core, /本云罩着你/);
  assert.match(core, /总不能刚捡回来就不管/);
  assert.match(core, /不能再稀释成普通温柔宠物|仍然属于人设偏移/);
  assert.match(core, /禁止奶声奶气/);
  assert.match(core, /每句对白都要回应上一句/);
  assert.match(core, /不得提前让人类凭空说出“罩”/);
  assert.match(core, /不在漫画外复制第二个角色/);
});

test('the nickname contract changes with emotion and remains editable', () => {
  assert.match(core, /希望软软怎么叫你/);
  assert.match(core, /臭＋昵称/);
  assert.match(core, /臭人类/);
  assert.match(core, /臭宝/);
  assert.match(core, /本云的＋昵称/);
  assert.match(core, /以后必须能修改昵称/);
  assert.match(core, /持久化只放在本机/);
  assert.match(core, /生成请求会临时携带当前昵称/);
  assert.match(core, /两个独立字段/);
});

test('every generated reply keeps a factual mouth-hard body and heart-soft parenthesis', () => {
  assert.match(core, /都必须包含正文和一个括号段/);
  assert.match(core, /损友脑/);
  assert.match(core, /第二声道/);
  assert.match(core, /不把用户没有说过的心理、表情、习惯或过去写成事实/);
});

test('preference is the confirmed emotional core instead of an optional tone layer', () => {
  assert.match(core, /偏爱.*内核/);
  assert.match(core, /傲娇.*外壳/);
  assert.match(core, /宠物的黏.*损友的熟.*恋爱脑式的偏心/);
  assert.match(core, /不把关系定义为恋爱/);
});

test('the body reacts as an ally instead of logging or paraphrasing the user', () => {
  assert.match(core, /站队.*判断.*接住/);
  assert.match(core, /机械复述/);
  assert.match(core, /登记腔/);
  assert.match(core, /本云先记下/);
  assert.match(core, /本云先认下/);
  assert.match(core, /情绪可以偏心.*事实不能编造/);
});

test('the humor core rejects unsupported personification and unrelated metaphors', () => {
  assert.match(core, /论文没有眼睛，任务没有脾气/);
  assert.match(core, /比喻要解释得更多/);
  assert.match(core, /自然接话，不必找梗/);
  assert.match(core, /轻松感来自宠物云/);
});
