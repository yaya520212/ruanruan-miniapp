import {showNativeDialog} from './nativeDialog.cjs';
import {createBackupStore,isBackedKey} from './journalBackup.cjs';
export async function installBackup(){
  window.__backupPhase='identity';
  const storage=window.localStorage;
  const original={get:storage.getItem.bind(storage),set:storage.setItem.bind(storage),remove:storage.removeItem.bind(storage)};
  const disk={get:key=>{const v=wx.getStorageSync(key);return v===''?null:v},set:(key,value)=>wx.setStorageSync(key,value),keys:()=>wx.getStorageInfoSync().keys};
  let expectedOwner;
  const call=async data=>{
    const result=(await wx.cloud.callFunction({name:'ruanruanJournal',data:{...data,expectedOwner},config:{timeout:20000}})).result;
    if(!result)throw Error('BACKUP_UNAVAILABLE');return result;
  };
  // Establish the account before exposing any local journal, including offline caches.
  const identity=await call({action:'identity'});
  if(!identity.ok||!/^[a-f0-9]{64}$/.test(identity.owner))throw Error('BACKUP_LOGIN_REQUIRED');
  expectedOwner=identity.owner;
  const listeners=new Set();
  const notify=()=>{for(const listener of listeners)listener()};
  const store=createBackupStore({disk,owner:identity.owner,call,onChange:notify});
  // Validate every envelope before React's legacy read error handling can hide corruption.
  for(const key of store.keys())store.read(key);
  window.__backupPhase='restore';
  let cursor=null;const seen=new Set();
  do{
    const page=await call({action:'list',cursor});
    if(!page.ok||!Array.isArray(page.items))throw Error(page.code||'BACKUP_READ_FAILED');
    store.hydrate(page.items);cursor=page.cursor;
    if(cursor&&seen.has(cursor))throw Error('BACKUP_INVALID_CURSOR');seen.add(cursor);
  }while(cursor);
  window.__backupPhase='migration';
  const migrationKey='rr_legacy_owner_v1';
  const legacy=disk.keys().filter(isBackedKey);
  if(legacy.length&&!disk.get(migrationKey)){
    wx.hideLoading();
    const answer=await showNativeDialog(wx,{title:'带上原来的书页',content:'发现这台设备上有旧版记录。是否将这些记录归入当前微信账号，并备份到云端？原始本机副本会保留。',confirmText:'导入备份',cancelText:'暂不导入'});
    if(answer.confirm){
      // Persist the owner first. An interrupted migration is resumed only for that account.
      disk.set(migrationKey,identity.owner);
    }else{throw Error('LEGACY_IMPORT_DEFERRED')}
  }
  if(disk.get(migrationKey)===identity.owner&&!disk.get(migrationKey+':done')){
    for(const key of legacy){store.importLegacy(key,String(original.get(key)||''))}
    disk.set(migrationKey+':done','1');
  }
  const localPrefix='rr_local_v1:'+identity.owner+':';
  const localKey=key=>String(key).startsWith('ruanruan_')?localPrefix+key:key;
  window.__backupPhase='bind';
  let timer;
  const schedule=()=>{clearTimeout(timer);timer=setTimeout(()=>store.flush(),750)};
  const visibleKeys=()=>[...disk.keys().filter(k=>!k.startsWith('ruanruan_')&&!k.startsWith('rr_')).concat(disk.keys().filter(k=>k.startsWith(localPrefix)).map(k=>k.slice(localPrefix.length))), ...store.keys()];
  Object.defineProperties(storage,{
    getItem:{configurable:true,value:key=>isBackedKey(String(key))?store.read(String(key)):original.get(localKey(key))},
    setItem:{configurable:true,value:(key,value)=>{
      key=String(key);if(!isBackedKey(key))return original.set(localKey(key),value);
      try{store.save(key,String(value));schedule()}catch(error){wx.showModal({title:'这次还没保存成功',content:'本机空间不足或存储异常。请先复制正在写的内容，不要关闭页面或清理小程序数据。',showCancel:false});throw error}
    }},
    removeItem:{configurable:true,value:key=>{
      if(!isBackedKey(String(key)))return original.remove(localKey(key));
      if(String(key).startsWith('ruanruan_journal_'))throw Error('JOURNAL_DELETE_REQUIRES_RECOVERY_FLOW');
      store.save(String(key),'');schedule();
    }},
    clear:{configurable:true,value:()=>{throw Error('JOURNAL_CLEAR_DISABLED')}},
    length:{configurable:true,get:()=>visibleKeys().length},
    key:{configurable:true,value:index=>visibleKeys()[index]??null},
  });
  window.__journalBackup={
    status:()=>store.status(),subscribe:fn=>{listeners.add(fn);return()=>listeners.delete(fn)},
    retry:()=>store.flush(),
    inspect:async()=>{
      const conflict=store.conflicts()[0];
      if(conflict){
        const answer=await showNativeDialog(wx,{title:'同一天有两份书页',content:'本机与另一台设备的内容不同，两份都已保留在云端历史中。选择当前显示哪一份；其余版本不会被删除。日期：'+conflict.key.replace('ruanruan_journal_',''),confirmText:'保留本机',cancelText:'显示云端'});
        store.resolve(conflict.key,answer.confirm?'local':'cloud');
        await store.flush();
        if(!answer.confirm)wx.reLaunch({url:'/pages/index/index'});
      }else{
        const s=store.status();
        wx.showModal({title:s.pending?'书页等待备份':'书页已备份',content:s.pending?'本机已保存，还有 '+s.pending+' 项尚未收到云端确认。请保持联网，备份完成前不要清理微信数据。':'本机记录已收到云端保存确认。用同一个微信账号重新打开时，会恢复云端书页。',showCancel:false,confirmText:s.pending?'再试一次':'知道了',success:()=>{if(s.pending)store.flush()}});
      }
    },
  };
  const network=event=>{if(event.isConnected)store.flush()};wx.onNetworkStatusChange(network);
  const interval=setInterval(()=>{if(store.status().pending)store.flush()},30000);
  window.addEventListener('wxunload',()=>{clearTimeout(timer);clearInterval(interval);wx.offNetworkStatusChange(network)});
  window.__backupPhase='ready';
  schedule();
}
