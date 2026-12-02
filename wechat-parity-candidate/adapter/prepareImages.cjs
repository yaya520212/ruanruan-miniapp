const {cacheAsset,call}=require('./cloudAssets.cjs');
async function prepareImages(wx,assets){
 let cursor=0;
 async function worker(){
  while(cursor<assets.length){
   const asset=assets[cursor++];
   await cacheAsset(wx,asset);
   try{
    const info=await call(wx,'getImageInfo',{src:asset.target});
    if(!info.width||!info.height)throw new Error('Image is not ready');
   }catch(error){
    // Remove only this application's corrupt cache so the next attempt can recover.
    try{await call(wx.getFileSystemManager(),'unlink',{filePath:asset.target})}catch{}
    throw error;
   }
  }
 }
 await Promise.all(Array.from({length:Math.min(3,assets.length)},worker));
}
module.exports={prepareImages};
