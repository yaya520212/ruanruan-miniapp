const path=require('path');const crypto=require('crypto');
module.exports=function(source){
 const hash=crypto.createHash('sha256').update(source).digest('hex').slice(0,20);
 if(this.resourcePath.includes(path.sep+'stickers'+path.sep)||path.basename(this.resourcePath)==='cloud-pencil-case-open-v1-packed.png'){const file=hash+'.png';this.emitFile('assets/'+file,source);return `var target=wx.env.USER_DATA_PATH+'/ruanruan-sticker-${file}';(window.__bookAssets||(window.__bookAssets=[])).push({source:'/common/assets/${file}',target});module.exports=target;`;}
 const file=hash+path.extname(this.resourcePath);const cloud=require('../cloud-assets.json')[file];if(!cloud)throw new Error('Unverified cloud image: '+file);
 return `var target=wx.env.USER_DATA_PATH+'/ruanruan-${file}';(window.__bookAssets||(window.__bookAssets=[])).push({source:'${cloud||'/common/assets/'+file}',target});module.exports=target;`;
};module.exports.raw=true;
