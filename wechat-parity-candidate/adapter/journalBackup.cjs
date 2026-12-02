const isBackedKey=key=>/^(ruanruan_author_name|ruanruan_nickname|ruanruan_journal_\d{4}-\d{2}-\d{2})$/.test(key);
function validValue(key,value){
  if(typeof value!=='string')return false;
  if(!key.startsWith('ruanruan_journal_'))return value.length<=100;
  try{const j=JSON.parse(value);return j&&j.dateKey===key.slice('ruanruan_journal_'.length)&&Array.isArray(j.entries)&&j.entries.every(e=>e&&typeof e.id==='string'&&typeof e.rawText==='string')}catch{return false}
}
const operationId=()=>Date.now().toString(36)+'_'+Math.random().toString(36).slice(2)+'_'+Math.random().toString(36).slice(2);
function createBackupStore({disk,owner,call,onChange=()=>{}}){
  const prefix='rr_backup_v1:'+owner+':';let running=null,lastError=null;
  const keys=()=>disk.keys().filter(k=>k.startsWith(prefix)).map(k=>k.slice(prefix.length)).filter(isBackedKey);
  const readEnvelope=key=>{
    const raw=disk.get(prefix+key);if(raw===null)return null;
    try{const e=JSON.parse(raw);if(!validValue(key,e.value)||!Number.isSafeInteger(e.revision)||e.revision<0)throw Error();return e}catch{throw Error('LOCAL_BACKUP_CORRUPT')}
  };
  const write=(key,e)=>{disk.set(prefix+key,JSON.stringify(e));onChange()};
  const status=()=>{
    let pending=0,conflicts=0;
    for(const key of keys()){const e=readEnvelope(key);if(e.pending||e.value!==e.ackValue)pending++;if(e.conflict)conflicts++}
    return {pending,conflicts,syncing:!!running,error:lastError};
  };
  const save=(key,value)=>{
    if(!isBackedKey(key)||!validValue(key,value))throw Error('INVALID_LOCAL_RECORD');
    const old=readEnvelope(key);if(old?.value===value)return;
    write(key,{...(old||{revision:0,ackValue:null}),...(old?.conflict?{pending:null,conflict:null}:{}),value});
  };
  const hydrate=items=>{
    for(const item of items){
      if(!isBackedKey(item.key)||!validValue(item.key,item.value)||!Number.isSafeInteger(item.revision)||item.revision<1)throw Error('INVALID_CLOUD_RECORD');
      const old=readEnvelope(item.key);
      // A pending operation may already have committed; let its idempotent retry decide.
      if(old&&(old.pending||old.value!==old.ackValue))continue;
      if(old&&old.revision>item.revision)throw Error('CLOUD_REVISION_REGRESSED');
      write(item.key,{value:item.value,ackValue:item.value,revision:item.revision});
    }
  };
  const flush=()=>{
    if(running)return running;
    running=(async()=>{
      lastError=null;
      try{
        for(const key of keys()){
          for(;;){
            let e=readEnvelope(key);
            if(e.conflict||(!e.pending&&e.value===e.ackValue))break;
            if(!e.pending){e={...e,pending:{opId:operationId(),baseRevision:e.revision,value:e.value}};write(key,e)}
            const sent=e.pending;
            const result=await call({action:'save',key,...sent});
            // Re-read after the network call: another edit can have happened meanwhile.
            e=readEnvelope(key);
            if(result?.code==='CONFLICT'&&result.archived){
              if(e.value!==sent.value){write(key,{...e,pending:null,conflict:null});continue}
              write(key,{...e,conflict:result.current});break
            }
            if(!result?.ok||!Number.isSafeInteger(result.revision)||result.revision!==sent.baseRevision+1)throw Error(result?.code||'INVALID_BACKUP_ACK');
            write(key,{...e,pending:null,revision:result.revision,ackValue:sent.value});
          }
        }
      }catch(error){lastError=error.message||'BACKUP_UNAVAILABLE'}
    })().finally(()=>{running=null;onChange()});
    onChange();return running;
  };
  const resolve=(key,choice)=>{
    const e=readEnvelope(key);if(!e?.conflict)return;
    const remote=e.conflict;
    if(choice!=='local'&&choice!=='cloud')throw Error('INVALID_CHOICE');
    // Conflict payload was archived by the server before any choice is offered.
    write(key,{value:choice==='local'?e.value:remote.value,ackValue:remote.value,revision:remote.revision,pending:null,conflict:null});
  };
  const importLegacy=(key,value)=>{if(!validValue(key,value))throw Error('LEGACY_RECORD_INVALID');const old=readEnvelope(key);if(old?.value===value)return;if(old?.pending||old?.conflict)return;write(key,{value,ackValue:null,revision:0})};
  return {importLegacy,keys,read:key=>readEnvelope(key)?.value??null,save,hydrate,flush,status,resolve,conflicts:()=>keys().filter(k=>readEnvelope(k).conflict).map(key=>({key,local:readEnvelope(key).value,cloud:readEnvelope(key).conflict.value}))};
}
module.exports={createBackupStore,isBackedKey};
