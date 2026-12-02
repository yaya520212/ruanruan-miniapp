const {createHash}=require('crypto');
const APPID='wx14cb84c53911d50e';
const hash=x=>createHash('sha256').update(x).digest('hex');
const validKey=k=>typeof k==='string'&&(/^(ruanruan_author_name|ruanruan_nickname)$/.test(k)||/^ruanruan_journal_\d{4}-\d{2}-\d{2}$/.test(k));
function validValue(key,value){
  if(typeof value!=='string'||Buffer.byteLength(value,'utf8')>200000)return false;
  if(!key.startsWith('ruanruan_journal_'))return value.length<=100;
  try{const j=JSON.parse(value);return j&&j.dateKey===key.slice('ruanruan_journal_'.length)&&Array.isArray(j.entries)&&j.entries.every(e=>e&&typeof e.id==='string'&&typeof e.rawText==='string')}catch{return false}
}
exports.createService=repo=>async(event,context)=>{
  if(!context?.OPENID||context.APPID!==APPID)return {ok:false,code:'UNAUTHORIZED'};
  const owner=hash(APPID+':'+context.OPENID);
  if(event.expectedOwner&&event.expectedOwner!==owner)return {ok:false,code:'ACCOUNT_CHANGED'};
  if(event.action==='identity')return {ok:true,owner};
  if(event.action==='list'){
    const cursor=event.cursor||'';
    if(typeof cursor!=='string'||cursor.length>100)return {ok:false,code:'INVALID_INPUT'};
    const items=await repo.list(owner,'head',cursor);
    return {ok:true,items:items.filter(item=>!Object.prototype.hasOwnProperty.call(item,'_openid')).map(({key,value,revision,_id})=>({key,value,revision,id:_id})),cursor:items.length===10?items[items.length-1]._id:null};
  }
  if(event.action!=='save'||!validKey(event.key)||!validValue(event.key,event.value)||!Number.isSafeInteger(event.baseRevision)||event.baseRevision<0||typeof event.opId!=='string'||!/^[a-zA-Z0-9_-]{1,100}$/.test(event.opId))return {ok:false,code:'INVALID_INPUT'};
  const {key,value,baseRevision,opId}=event;
  const headId='h_'+hash(owner+':'+key), operationId='r_'+hash(owner+':'+opId);
  return repo.transaction(async tx=>{
    const previous=await tx.get(operationId);
    if(previous){
      if(Object.prototype.hasOwnProperty.call(previous,'_openid')||previous.owner!==owner||!['revision','conflict'].includes(previous.kind))return {ok:false,code:'BACKUP_INTEGRITY_ERROR'};
      if(previous.key!==key||previous.value!==value)return {ok:false,code:'OPERATION_REUSED'};
      return previous.result;
    }
    const head=await tx.get(headId);
    if(head&&(Object.prototype.hasOwnProperty.call(head,'_openid')||head.owner!==owner||head.key!==key||head.kind!=='head'))return {ok:false,code:'BACKUP_INTEGRITY_ERROR'};
    if(!head&&baseRevision>0)return {ok:false,code:'CLOUD_RECORD_MISSING'};
    const revision=head?.revision||0;
    const now=new Date().toISOString();
    if(revision!==baseRevision){
      const result={ok:false,code:'CONFLICT',current:{key,value:head.value,revision},archived:true};
      await tx.set(operationId,{owner,kind:'conflict',key,value,baseRevision,createdAt:now,result});
      return result;
    }
    const result={ok:true,revision:revision+1};
    // Append an immutable recovery revision in the same transaction as the head.
    await tx.set(operationId,{owner,kind:'revision',key,value,revision:revision+1,createdAt:now,result});
    await tx.set(headId,{owner,kind:'head',key,value,revision:revision+1,updatedAt:now});
    return result;
  });
};
