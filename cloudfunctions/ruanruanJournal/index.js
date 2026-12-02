const cloud=require('wx-server-sdk');
const {createService}=require('./service.cjs');
cloud.init({env:cloud.DYNAMIC_CURRENT_ENV});
const db=cloud.database({throwOnNotFound:false});
const COLLECTION='ruanruan_journal_v1';
const adapt=transaction=>({
  get:async id=>{
    const result=await transaction.collection(COLLECTION).doc(id).get();
    return Array.isArray(result.data)?result.data[0]||null:result.data||null;
  },
  set:(id,data)=>transaction.collection(COLLECTION).doc(id).set({data}),
});
const service=createService({
  transaction:fn=>db.runTransaction(transaction=>fn(adapt(transaction))),
  list:async(owner,kind,cursor)=>{
    const query={owner,kind};if(cursor)query._id=db.command.gt(cursor);
    return (await db.collection(COLLECTION).where(query).orderBy('_id','asc').limit(10).get()).data;
  },
});
exports.main=async event=>{
  try{return await service(event||{},cloud.getWXContext())}
  catch(error){console.error('JOURNAL_BACKUP_FAILED',error.errCode||error.code||'UNKNOWN');return {ok:false,code:'BACKUP_UNAVAILABLE',reason:String(error.errCode||error.code||'UNKNOWN')}}
};
