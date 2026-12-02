const {showNativeDialog}=require('./nativeDialog.cjs');
function createCloudReply({wx,storage,isReady}){
  let pending=false;
  return async ({text,nickname})=>{
    if(pending)throw Error('REPLY_IN_PROGRESS');
    if(!isReady())throw Error('BACKUP_LOGIN_REQUIRED');
    pending=true;let timer;
    try{
      const consentKey='ruanruan_ai_consent_v1';
      if(storage.getItem(consentKey)!=='1'){
        const answer=await showNativeDialog(wx,{title:'让软软回应这段记录',content:'使用时，这次选中的记录和你的称呼会发送给腾讯云混元模型生成回应，并进行内容安全检查。回应由 AI 生成。取消后仍可正常记日记。',confirmText:'同意使用',cancelText:'暂不使用'});
        if(!answer.confirm)throw Error('AI_CONSENT_REQUIRED');
        storage.setItem(consentKey,'1');
      }
      const response=await Promise.race([
        wx.cloud.callFunction({name:'ruanruanReply',data:{text,nickname},config:{timeout:65000}}),
        new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('REPLY_TIMEOUT')),65000)})
      ]);
      const result=response.result;
      if(!result?.ok||typeof result.reply!=='string'||!result.reply.trim())throw Error(result?.code||'INVALID_RESPONSE');
      return result.reply;
    }finally{clearTimeout(timer);pending=false}
  };
}
module.exports={createCloudReply};
