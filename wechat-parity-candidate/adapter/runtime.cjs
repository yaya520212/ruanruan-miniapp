function createQueryParams(query='') {
 const pairs=String(query).replace(/^\?/, '').split('&').filter(Boolean).map(part=>{
  const i=part.indexOf('=');const raw=i<0?[part,'']:[part.slice(0,i),part.slice(i+1)];
  return raw.map(v=>{try{return decodeURIComponent(v.replace(/\+/g,' '))}catch{return v}});
 });
 return {get(name){return pairs.find(([key])=>key===String(name))?.[1]??null}};
}
function createAudioClass(wx, resolveSource) {
 return class NativeAudio {
  constructor(src='') {
   this.context=wx.createInnerAudioContext({useWebAudioImplement:false});this.dataset={};this.paused=true;this.pending=null;this.disposed=false;this.generation=0;this.originalSource='';
   this.context.onPlay(()=>{this.paused=false;this.settle()});
   this.context.onError(error=>{this.paused=true;this.settle(new Error(error.errMsg||'Audio playback failed'))});
   this.context.onEnded(()=>{this.paused=true});
   if(src)this.src=src;
  }
  settle(error){if(!this.pending)return;const {resolve,reject,timer}=this.pending;this.pending=null;clearTimeout(timer);error?reject(error):resolve()}
  get src(){return this.originalSource} set src(value){this.pause();this.originalSource=value;if(!resolveSource)this.context.src=value}
  get volume(){return this.context.volume} set volume(value){this.context.volume=Math.max(0,Math.min(1,Number(value)))}
  get loop(){return this.context.loop} set loop(value){this.context.loop=!!value}
  get currentTime(){return this.context.currentTime} set currentTime(value){this.context.seek(value)}
  load(){} // Native source assignment starts preparation; play waits for its real event.
  play(){
   if(this.disposed)return Promise.reject(new Error('Audio destroyed'));
   if(this.pending)return this.pending.promise;
   if(!this.paused)return Promise.resolve();
   let resolve,reject;const promise=new Promise((yes,no)=>{resolve=yes;reject=no});
   const timer=setTimeout(()=>{this.generation++;this.settle(new Error('Audio playback timeout'))},60000);
   this.pending={resolve,reject,promise,timer};
   const generation=this.generation;
   if(resolveSource){Promise.resolve().then(()=>resolveSource(this.originalSource)).then(source=>{if(this.disposed||generation!==this.generation||!this.pending)return;this.context.src=source;this.context.play()}).catch(e=>{if(generation===this.generation)this.settle(e)})}
   else {try{this.context.play()}catch(e){this.settle(e)}}return promise;
  }
  pause(){this.generation++;this.settle(new Error('Audio playback cancelled'));this.paused=true;this.context.pause()}
  destroy(){if(this.disposed)return;this.pause();this.context.destroy();this.disposed=true}
 };
}
module.exports={createQueryParams,createAudioClass};
// kbone's initial cached key list can be empty before window registration.
// Enumerate native storage synchronously; preserve its existing read/write API.
function installStorageEnumeration(storage, wx) {
 const keys=()=>wx.getStorageInfoSync().keys;
 Object.defineProperty(storage,'length',{configurable:true,get:()=>keys().length});
 Object.defineProperty(storage,'key',{configurable:true,value:index=>keys()[index]??null});
}
module.exports.installStorageEnumeration=installStorageEnumeration;
