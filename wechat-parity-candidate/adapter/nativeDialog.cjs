function showNativeDialog(wx,options){
  return new Promise((resolve,reject)=>wx.showModal({...options,success:resolve,fail:error=>reject(new Error(error?.errMsg||'DIALOG_UNAVAILABLE'))}));
}
module.exports={showNativeDialog};
