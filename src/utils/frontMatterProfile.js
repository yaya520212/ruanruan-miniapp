export const AUTHOR_NAME_STORAGE_KEY = 'ruanruan_author_name';
export const RUANRUAN_NICKNAME_STORAGE_KEY = 'ruanruan_nickname';

export function normalizeProfileName(value) {
  return String(value ?? '').trim();
}

export function getPlayfulNickname(value) {
  const nickname = normalizeProfileName(value);
  if (!nickname) return '臭人类';
  return nickname.startsWith('臭') ? nickname : `臭${nickname}`;
}

export function buildFirstNicknameReply(value) {
  const nickname = normalizeProfileName(value);
  if (!nickname) return '';
  const playfulNickname = getPlayfulNickname(nickname);
  const secondCall = playfulNickname === nickname ? '' : `${playfulNickname}，`;
  return `${nickname}是吧。行，${secondCall}以后本云就这么叫你了。（宇宙辣么大，本云捡到的这个人，原来叫${nickname}。）`;
}

export function buildNicknameInstruction(value) {
  const nickname = normalizeProfileName(value);
  if (!nickname) {
    return '【当前称呼】用户未设置昵称。轻松时可自然地叫“臭人类”，认真或低落时直接叫“你”；不要假装知道名字。';
  }
  return `【当前称呼】当前昵称：${nickname}。轻松时可叫“${getPlayfulNickname(nickname)}”，认真或低落时只叫“${nickname}”。不要每句机械重复称呼，也不要自行改名。`;
}
