import test from 'node:test';
import assert from 'node:assert/strict';

import {
  buildFirstNicknameReply,
  buildNicknameInstruction,
  normalizeProfileName,
} from '../src/utils/frontMatterProfile.js';

test('profile names keep the user wording and only remove surrounding whitespace', () => {
  assert.equal(normalizeProfileName('  芽鸭  '), '芽鸭');
  assert.equal(normalizeProfileName(''), '');
});

test('the first nickname reply is local, personal and does not double the playful prefix', () => {
  assert.equal(
    buildFirstNicknameReply('芽鸭'),
    '芽鸭是吧。行，臭芽鸭，以后本云就这么叫你了。（宇宙辣么大，本云捡到的这个人，原来叫芽鸭。）',
  );
  assert.equal(
    buildFirstNicknameReply('臭宝'),
    '臭宝是吧。行，以后本云就这么叫你了。（宇宙辣么大，本云捡到的这个人，原来叫臭宝。）',
  );
});

test('every model request can carry the current relationship nickname explicitly', () => {
  assert.match(buildNicknameInstruction('芽鸭'), /当前昵称：芽鸭/);
  assert.match(buildNicknameInstruction('芽鸭'), /轻松时可叫“臭芽鸭”/);
  assert.match(buildNicknameInstruction(''), /未设置昵称/);
  assert.match(buildNicknameInstruction(''), /臭人类/);
});
