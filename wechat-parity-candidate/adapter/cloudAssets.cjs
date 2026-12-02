const pending=new Map();
const call=(target,method,options)=>new Promise((resolve,reject)=>target[method]({...options,success:resolve,fail:e=>reject(new Error(e.errMsg||method+' failed'))}));
function cacheAsset(wx,asset){
 if(pending.has(asset.target))return pending.get(asset.target);
 const job=(async()=>{
  const fs=wx.getFileSystemManager();
  try{await call(fs,'access',{path:asset.target});return asset.target}catch{}
  let source=asset.source;
  if(source.startsWith('cloud://')){
   const result=await call(wx.cloud,'downloadFile',{fileID:source});
   if(result.statusCode!==200||!result.tempFilePath)throw new Error('Resource download failed');
   source=result.tempFilePath;
  }
  await call(fs,'copyFile',{srcPath:source,destPath:asset.target});
  return asset.target;
 })();
 pending.set(asset.target,job);
 job.finally(()=>pending.delete(asset.target)).catch(()=>{});
 return job;
}
module.exports={cacheAsset,call};
