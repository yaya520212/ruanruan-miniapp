const {createHash} = require('node:crypto');
function createReserve(transaction, now = Date.now) {
  return async openid => {
    const time = now();
    const day = new Date(time + 8*3600000).toISOString().slice(0,10);
    const userId = 'ai_u_'+createHash('sha256').update(openid).digest('hex');
    return transaction(async tx => {
      const user = await tx.get(userId);
      const global = await tx.get('ai_global');
      if (user?._openid || global?._openid) throw new Error('INTEGRITY');
      const userCount = user?.day === day ? user.count : 0;
      const total = global?.day === day ? global.count : 0;
      if (userCount >= 20 || total >= 500 || (user && time-user.lastAt < 10000)) return false;
      await tx.set(userId,{kind:'ai-quota',day,count:userCount+1,lastAt:time});
      await tx.set('ai_global',{kind:'ai-quota',day,count:total+1,lastAt:time});
      return true;
    });
  };
}
module.exports = {createReserve};
