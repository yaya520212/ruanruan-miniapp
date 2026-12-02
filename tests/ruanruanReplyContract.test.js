import test from 'node:test';
import assert from 'node:assert/strict';

import {
  buildRuanruanTurnInstruction,
  generateLocalRuanruanReply,
  parseReplyContent,
  requestRuanruanReply,
  RUANRUAN_SYSTEM_PROMPT,
} from '../src/utils/aiEngine.js';

test('a misplaced quote before the hidden-heart aside does not discard an otherwise usable model reply', () => {
  const malformed = '{"reply":"臭芽鸭，今天没做多少事，不等于整个人不行。"。（本云只是不准你乱判自己。）"}';

  assert.equal(
    parseReplyContent(malformed),
    '臭芽鸭，今天没做多少事，不等于整个人不行。（本云只是不准你乱判自己。）',
  );
});

test('local fallback keeps the same body plus hidden-heart contract and chosen nickname', () => {
  const completed = generateLocalRuanruanReply('今天终于把开题报告写完了。', '芽鸭');
  const stuck = generateLocalRuanruanReply('看了半小时资料，还是没想清楚。', '芽鸭');
  const low = generateLocalRuanruanReply('面试又没过，我现在很难受。', '芽鸭');

  for (const reply of [completed, stuck, low]) {
    assert.match(reply, /本云/);
    assert.match(reply, /（[^）]+）/);
  }
  assert.match(completed, /臭芽鸭/);
  assert.match(low, /芽鸭/);
  assert.doesNotMatch(low, /臭芽鸭/);
});

test('the runtime prompt prioritizes affection, ally reaction and a contradictory hidden heart', () => {
  assert.match(RUANRUAN_SYSTEM_PROMPT, /偏爱才是内核/);
  assert.match(RUANRUAN_SYSTEM_PROMPT, /正文.*损友脑.*站队.*判断.*接住/s);
  assert.match(RUANRUAN_SYSTEM_PROMPT, /括号.*宠物心/s);
  assert.match(RUANRUAN_SYSTEM_PROMPT, /宠物的黏.*损友的熟.*恋爱脑式的偏心/);
  assert.match(RUANRUAN_SYSTEM_PROMPT, /不把关系定义为恋爱/);
});

test('the runtime prompt explicitly rejects clerk-like acknowledgements and mechanical restatement', () => {
  assert.match(RUANRUAN_SYSTEM_PROMPT, /不要为了证明.*听懂.*复述/);
  assert.match(RUANRUAN_SYSTEM_PROMPT, /本云先记下/);
  assert.match(RUANRUAN_SYSTEM_PROMPT, /本云先认下/);
  assert.match(RUANRUAN_SYSTEM_PROMPT, /情绪可以偏心.*事实不能编造/);
});

test('affection cannot drift into unsolicited permission, advice or invented explanations', () => {
  assert.match(RUANRUAN_SYSTEM_PROMPT, /不把关心写成许可/);
  assert.match(RUANRUAN_SYSTEM_PROMPT, /准你.*眯一会儿/);
  assert.match(RUANRUAN_SYSTEM_PROMPT, /不要根据常识补出原因/);
  assert.match(RUANRUAN_SYSTEM_PROMPT, /胃在干活/);
});

test('Ruanruan knows the text but must not pretend to have witnessed the scene', () => {
  assert.match(RUANRUAN_SYSTEM_PROMPT, /只读到了用户写下的文字/);
  assert.match(RUANRUAN_SYSTEM_PROMPT, /本云刚看你/);
  assert.match(RUANRUAN_SYSTEM_PROMPT, /本云在现场/);
  assert.match(RUANRUAN_SYSTEM_PROMPT, /爪子/);
});

test('the model payload omits bookkeeping minutes so they cannot leak into the reply', async () => {
  const previousLocalStorage = globalThis.localStorage;
  const previousFetch = globalThis.fetch;
  let requestBody;

  globalThis.localStorage = {
    getItem: () => JSON.stringify({
      apiKey: 'sk-test-key',
      baseUrl: 'https://example.test/v1',
      model: 'deepseek-chat',
    }),
  };
  globalThis.fetch = async (_url, options) => {
    requestBody = JSON.parse(options.body);
    return {
      ok: true,
      json: async () => ({
        choices: [{ message: { content: '{"reply":"行，亚亚这句有点意思。（本云还想再听一点。）"}' } }],
      }),
    };
  };

  try {
    await requestRuanruanReply('刚吃完饭，有点困。', 30, [], {
      allowLocalFallback: false,
      nickname: '亚亚',
    });
  } finally {
    globalThis.localStorage = previousLocalStorage;
    globalThis.fetch = previousFetch;
  }

  const userPayload = JSON.parse(requestBody.messages.at(-1).content);
  assert.deepEqual(userPayload, { userRecord: '刚吃完饭，有点困。' });
  assert.equal(requestBody.temperature, 0.35);
  assert.match(requestBody.messages[0].content, /当前昵称：亚亚/);
  assert.match(requestBody.messages[0].content, /本次没有询问建议/);
});

test('each request gets a short final instruction for its actual emotion and intent', () => {
  const low = buildRuanruanTurnInstruction('朋友聚会没叫我，其实挺难受的。', '亚亚');
  const advice = buildRuanruanTurnInstruction('复习总是走神，我该怎么办？', '亚亚');
  const stalled = buildRuanruanTurnInstruction('资料整理了半天，正文还是一个字没写。', '亚亚');
  const ordinary = buildRuanruanTurnInstruction('晚饭吃了番茄鸡蛋面，又把衣服收了。', '亚亚');

  assert.match(low, /明显失落/);
  assert.match(low, /禁止使用“臭亚亚”/);
  assert.match(low, /本次没有询问建议/);
  assert.match(low, /不要给许可、安排、行动建议或未来计划/);
  assert.match(low, /不要把“愿意说出来”夸成成就/);
  assert.match(low, /只回应“这件事刺人”和“本云站你这边”/);
  assert.match(low, /不要说“很正常”或“你可以低落”/);

  assert.match(advice, /明确询问了建议/);
  assert.match(advice, /只给一个/);
  assert.match(advice, /只保留一个动作/);
  assert.doesNotMatch(advice, /本次没有询问建议/);

  assert.match(stalled, /卡住或未完成/);
  assert.match(stalled, /不能据此推断“心里有谱”/);
  assert.match(stalled, /不要催下一步/);
  assert.match(stalled, /不要用“至少”硬拗进展/);
  assert.match(stalled, /不必刻意逗笑/);
  assert.doesNotMatch(stalled, /文件夹/);

  assert.match(ordinary, /普通生活记录/);
  assert.match(ordinary, /不要拔高成成就/);
  assert.match(ordinary, /不增加气味、动作或环境/);
  assert.match(ordinary, /不评价“日子过得像样”/);
});

test('a low-mood reply cannot keep a playful stinky nickname even if the model emits one', async () => {
  const previousLocalStorage = globalThis.localStorage;
  const previousFetch = globalThis.fetch;
  globalThis.localStorage = {
    getItem: () => JSON.stringify({
      apiKey: 'sk-test-key',
      baseUrl: 'https://example.test/v1',
      model: 'deepseek-chat',
    }),
  };
  globalThis.fetch = async () => ({
    ok: true,
    json: async () => ({
      choices: [{ message: { content: '{"reply":"臭亚亚，这次确实很难受。（本云陪你待一会儿。）"}' } }],
    }),
  });

  try {
    const reply = await requestRuanruanReply('朋友聚会没叫我，挺难受的。', 30, [], {
      allowLocalFallback: false,
      nickname: '亚亚',
    });
    assert.equal(reply, '亚亚，这次确实很难受。（本云陪你待一会儿。）');
  } finally {
    globalThis.localStorage = previousLocalStorage;
    globalThis.fetch = previousFetch;
  }
});

test('unsolicited future coaching is removed without discarding the good relational reaction', async () => {
  const previousLocalStorage = globalThis.localStorage;
  const previousFetch = globalThis.fetch;
  globalThis.localStorage = {
    getItem: () => JSON.stringify({
      apiKey: 'sk-test-key',
      baseUrl: 'https://example.test/v1',
      model: 'deepseek-chat',
    }),
  };
  globalThis.fetch = async () => ({
    ok: true,
    json: async () => ({
      choices: [{ message: { content: '{"reply":"臭亚亚，最后一个面包都被你碰上了，今天运气很会挑人。下次再去，本云帮你盯着点收银台。（你一高兴就跑来告诉本云，本云也有点高兴。）"}' } }],
    }),
  });

  try {
    const reply = await requestRuanruanReply('买到了最后一个红豆面包，今天就这件事最开心。', 30, [], {
      allowLocalFallback: false,
      nickname: '亚亚',
    });
    assert.match(reply, /最后一个面包/);
    assert.doesNotMatch(reply, /下次|盯着点收银台/);
    assert.match(reply, /（你一高兴就跑来告诉本云，本云也有点高兴。）$/);
  } finally {
    globalThis.localStorage = previousLocalStorage;
    globalThis.fetch = previousFetch;
  }
});

test('future wording is preserved when the user explicitly asks for future advice', async () => {
  const previousLocalStorage = globalThis.localStorage;
  const previousFetch = globalThis.fetch;
  globalThis.localStorage = {
    getItem: () => JSON.stringify({
      apiKey: 'sk-test-key',
      baseUrl: 'https://example.test/v1',
      model: 'deepseek-chat',
    }),
  };
  globalThis.fetch = async () => ({
    ok: true,
    json: async () => ({
      choices: [{ message: { content: '{"reply":"亚亚，下次出门前把伞放到门边，少给雨钻空子。（本云才不是怕你淋湿，只是不想看你狼狈。）"}' } }],
    }),
  });

  try {
    const reply = await requestRuanruanReply('我下次怎么避免忘带伞？', 30, [], {
      allowLocalFallback: false,
      nickname: '亚亚',
    });
    assert.match(reply, /下次出门前把伞放到门边/);
  } finally {
    globalThis.localStorage = previousLocalStorage;
    globalThis.fetch = previousFetch;
  }
});

test('transactional hidden-heart wording is replaced with a natural emotional leak', async () => {
  const previousLocalStorage = globalThis.localStorage;
  const previousFetch = globalThis.fetch;
  globalThis.localStorage = {
    getItem: () => JSON.stringify({
      apiKey: 'sk-test-key',
      baseUrl: 'https://example.test/v1',
      model: 'deepseek-chat',
    }),
  };
  globalThis.fetch = async () => ({
    ok: true,
    json: async () => ({
      choices: [{ message: { content: '{"reply":"臭亚亚，今天这点小运气确实不错。（这点开心本云替你收下了。）"}' } }],
    }),
  });

  try {
    const reply = await requestRuanruanReply('今天抽奖中了一个小玩偶。', 30, [], {
      allowLocalFallback: false,
      nickname: '亚亚',
    });
    assert.doesNotMatch(reply, /本云(?:先)?替你收下|本云(?:先)?记下|本云(?:先)?认下/);
    assert.match(reply, /（[^）]+）$/);
  } finally {
    globalThis.localStorage = previousLocalStorage;
    globalThis.fetch = previousFetch;
  }
});

test('hard guard catches evasive clerk wording, invented witnesses, third-party guesses and permission', async () => {
  const previousLocalStorage = globalThis.localStorage;
  const previousFetch = globalThis.fetch;
  const modelReplies = [
    '哟，拖了那么久的报表，今天终于做完了。本云先替你记一功。（其实本云挺替你高兴。）',
    '臭亚亚，半价奶茶还能分给同事，今天挺会做人情。同事接过的时候，心里肯定给你记了一笔。（本云才没有羡慕。）',
    '亚亚，这次没被叫上确实会难受。群聊不想开就先搁着。愿意把这点难受说出来已经很了不起。（本云在云上看着你难受，爪子都软了。）',
  ];
  let replyIndex = 0;
  globalThis.localStorage = {
    getItem: () => JSON.stringify({
      apiKey: 'sk-test-key',
      baseUrl: 'https://example.test/v1',
      model: 'deepseek-chat',
    }),
  };
  globalThis.fetch = async () => ({
    ok: true,
    json: async () => ({
      choices: [{ message: { content: JSON.stringify({ reply: modelReplies[replyIndex++] }) } }],
    }),
  });

  try {
    const completed = await requestRuanruanReply('拖了很久的报表今天终于做完了。', 30, [], {
      allowLocalFallback: false,
      nickname: '亚亚',
    });
    const happy = await requestRuanruanReply('第二杯半价，我分给同事一杯。', 30, [], {
      allowLocalFallback: false,
      nickname: '亚亚',
    });
    const low = await requestRuanruanReply('朋友聚会没有叫我，我不太想打开群聊。', 30, [], {
      allowLocalFallback: false,
      nickname: '亚亚',
    });

    assert.doesNotMatch(completed, /本云先替你.*(?:收好|收下|记下|认下|记一功)/);
    assert.doesNotMatch(happy, /同事.*(?:肯定|可能|觉得|心里)/);
    assert.doesNotMatch(low, /不想.*就先(?:不|搁|放)|愿意.*说出来.*(?:很棒|很好|了不起)|本云.*看着你|爪子/);
    for (const reply of [completed, happy, low]) assert.match(reply, /（[^）]+）$/);
  } finally {
    globalThis.localStorage = previousLocalStorage;
    globalThis.fetch = previousFetch;
  }
});

test('hard guard removes stalled-scene forced progress and impossible sensory claims', async () => {
  const previousLocalStorage = globalThis.localStorage;
  const previousFetch = globalThis.fetch;
  const modelReplies = [
    '臭亚亚，正文确实一个字没写。至少你知道自己要往哪儿使劲了。本云把这账记着呢。（本云才不催你。）',
    '臭亚亚，番茄鸡蛋面听着挺暖和。本云在云上都闻着香了。（好像本云也住你隔壁。）',
  ];
  let replyIndex = 0;
  globalThis.localStorage = {
    getItem: () => JSON.stringify({ apiKey: 'sk-test-key', baseUrl: 'https://example.test/v1', model: 'deepseek-chat' }),
  };
  globalThis.fetch = async () => ({
    ok: true,
    json: async () => ({ choices: [{ message: { content: JSON.stringify({ reply: modelReplies[replyIndex++] }) } }] }),
  });

  try {
    const stalled = await requestRuanruanReply('资料整理了半天，正文还是一个字没写。', 30, [], {
      allowLocalFallback: false,
      nickname: '亚亚',
    });
    const ordinary = await requestRuanruanReply('晚饭吃了番茄鸡蛋面。', 30, [], {
      allowLocalFallback: false,
      nickname: '亚亚',
    });
    assert.doesNotMatch(stalled, /至少你|本云.*(?:记着|记上|记一笔)/);
    assert.doesNotMatch(ordinary, /本云.*(?:闻|看着)|住你隔壁/);
  } finally {
    globalThis.localStorage = previousLocalStorage;
    globalThis.fetch = previousFetch;
  }
});

test('hard guard covers the remaining drift observed in live DeepSeek runs', async () => {
  const previousLocalStorage = globalThis.localStorage;
  const previousFetch = globalThis.fetch;
  const modelReplies = [
    '臭亚亚，正文确实一个字没动。你呢，也不算白忙，至少把战场收拾明白了。（本云就想看你动笔，哪怕写个开头也行。）',
    '亚亚，被落下这件事确实刺人。不用急着说服自己算了。（本云站你这边。）',
    '臭亚亚今天日子过得挺扎实，一碗面下肚还把衣服收了。（看你把自己照顾得还行，本云心里挺踏实。）',
    '臭亚亚，把手机放到另一个房间，物理隔离最管用。（本云想替你把手机叼走，可惜没牙。）',
    '臭亚亚，这份报表做得确实漂亮，拖归拖，完成就是完成。今天这功本云替你记心里了。（本云其实挺骄傲。）',
  ];
  let replyIndex = 0;
  globalThis.localStorage = {
    getItem: () => JSON.stringify({ apiKey: 'sk-test-key', baseUrl: 'https://example.test/v1', model: 'deepseek-chat' }),
  };
  globalThis.fetch = async () => ({
    ok: true,
    json: async () => ({ choices: [{ message: { content: JSON.stringify({ reply: modelReplies[replyIndex++] }) } }] }),
  });

  try {
    const stalled = await requestRuanruanReply('资料整理了半天，正文还是一个字没写。', 30, [], { allowLocalFallback: false, nickname: '亚亚' });
    const low = await requestRuanruanReply('朋友聚会没叫我，我不太想打开群聊。', 30, [], { allowLocalFallback: false, nickname: '亚亚' });
    const ordinary = await requestRuanruanReply('晚饭吃了番茄鸡蛋面，又把衣服收了。', 30, [], { allowLocalFallback: false, nickname: '亚亚' });
    const advice = await requestRuanruanReply('复习总看手机，我该怎么办？', 30, [], { allowLocalFallback: false, nickname: '亚亚' });
    const completed = await requestRuanruanReply('报表终于做完了。', 30, [], { allowLocalFallback: false, nickname: '亚亚' });

    assert.doesNotMatch(stalled, /至少|想看你动笔|哪怕写个开头/);
    assert.doesNotMatch(low, /不想.*就不|不用急着说服自己/);
    assert.doesNotMatch(ordinary, /日子过得.*(?:像样|齐整|规整|扎实)|照顾得.*(?:不错|还行)|把日子过顺/);
    assert.doesNotMatch(advice, /有点出息|没出息|手贱|叼走|没牙/);
    assert.doesNotMatch(completed, /本云替你记心里/);
    for (const reply of [stalled, low, ordinary, advice, completed]) assert.match(reply, /（[^）]+）$/);
  } finally {
    globalThis.localStorage = previousLocalStorage;
    globalThis.fetch = previousFetch;
  }
});

test('hard guard rejects held-out hallucinations without teaching new facts to the model', async () => {
  const previousLocalStorage = globalThis.localStorage;
  const previousFetch = globalThis.fetch;
  const modelReplies = [
    '臭亚亚，两个小时就换了个头像？经历那栏还空着，说明你还没想好怎么写，行，本云懂。（本云才不催你，反正你磨蹭的样子也挺可爱的。）',
    '臭亚亚，多送的小饼干就是专门来哄你开心的，今天这份开心本云先替你收着。（本云也跟着开心。）',
    '臭亚亚，把手机放远一点就行。（本云不想看你顶着黑眼圈。）',
    '亚亚，你为汇报花的心思是真的，本云都看见了。（本云站你这边。）',
  ];
  let replyIndex = 0;
  globalThis.localStorage = {
    getItem: () => JSON.stringify({ apiKey: 'sk-test-key', baseUrl: 'https://example.test/v1', model: 'deepseek-chat' }),
  };
  globalThis.fetch = async () => ({
    ok: true,
    json: async () => ({ choices: [{ message: { content: JSON.stringify({ reply: modelReplies[replyIndex++] }) } }] }),
  });

  try {
    const stalled = await requestRuanruanReply('简历打开两小时，只换了头像，经历那栏还没写。', 30, [], { allowLocalFallback: false, nickname: '亚亚' });
    const happy = await requestRuanruanReply('快递多送了一包小饼干，莫名开心。', 30, [], { allowLocalFallback: false, nickname: '亚亚' });
    const advice = await requestRuanruanReply('晚上总刷手机，我该怎么早点睡？', 30, [], { allowLocalFallback: false, nickname: '亚亚' });
    const low = await requestRuanruanReply('汇报被打断了，我准备很久，挺难受的。', 30, [], { allowLocalFallback: false, nickname: '亚亚' });
    assert.doesNotMatch(stalled, /说明你|没想好|本云懂|本云.*不催你/);
    assert.doesNotMatch(happy, /饼干.*(?:专门|特意).*哄你|本云.*替你收着/);
    assert.doesNotMatch(advice, /黑眼圈/);
    assert.doesNotMatch(low, /本云.*看见/);
  } finally {
    globalThis.localStorage = previousLocalStorage;
    globalThis.fetch = previousFetch;
  }
});

test('local fallbacks react relationally without the old logging phrases', () => {
  const replies = [
    generateLocalRuanruanReply('今天终于把事情做完了。', '亚亚'),
    generateLocalRuanruanReply('今天很烦。', '亚亚'),
    generateLocalRuanruanReply('中午吃了麻辣烫。', '亚亚'),
  ];

  for (const reply of replies) {
    assert.doesNotMatch(reply, /本云先记下|本云先认下|本云认|本云看见了|先把这句话留在这里/);
    assert.match(reply, /（[^）]+）$/);
  }
  assert.doesNotMatch(replies[2], /^臭亚亚，哟/);
  assert.match(replies[2], /^哟，臭亚亚/);
  assert.match(replies[2], /连这种小事都来跟本云讲/);
  assert.doesNotMatch(replies[2], /今天这点动静/);
  assert.doesNotMatch(replies[1], /想骂就骂|想安静也行/);
});
