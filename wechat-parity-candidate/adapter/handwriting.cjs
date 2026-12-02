const {cacheAsset,call}=require('./cloudAssets.cjs');
const FONT_ID='cloud://ya-d0g8o2uls1f4920c1.7961-ya-d0g8o2uls1f4920c1-1447769254/ruanruan/fonts/LXGWWenKai-Regular-v1522.woff2';
async function loadHandwriting(wx){
 const path=await cacheAsset(wx,{source:FONT_ID,target:wx.env.USER_DATA_PATH+'/ruanruan-hand-v1522.woff2'});
 const file=await call(wx.getFileSystemManager(),'readFile',{filePath:path,encoding:'base64'});
 await call(wx,'loadFontFace',{family:'RuanruanHand',source:`url("data:font/woff2;base64,${file.data}")`});
}
module.exports={loadHandwriting};
