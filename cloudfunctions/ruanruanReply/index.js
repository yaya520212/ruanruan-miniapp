const cloud = require('wx-server-sdk');
const {createReply} = require('./service.cjs');
const {createReserve} = require('./quota.cjs');
cloud.init({env:cloud.DYNAMIC_CURRENT_ENV});
const db = cloud.database({throwOnNotFound:false});
// Reuse the verified ADMINONLY collection; quota rows never appear in journal lists.
const collection = 'ruanruan_journal_v1';
const reserve = createReserve(fn => db.runTransaction(tx => fn({
  get:async id => {const r=await tx.collection(collection).doc(id).get();return Array.isArray(r.data)?r.data[0]:r.data;},
  set:(id,data)=>tx.collection(collection).doc(id).set({data})
})));
const reply = createReply({reserve,
  check:async(content,openid)=>{
    const result=await cloud.openapi.security.msgSecCheck({openid,scene:4,version:2,content});
    return (result.errCode ?? result.errcode ?? 0) === 0 && result.result?.suggest === 'pass';
  },
  generate:args=>cloud.ai().createModel('hunyuan-v3').generateText(args)
});
exports.main = event => reply(event || {},cloud.getWXContext());
