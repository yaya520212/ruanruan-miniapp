import { createCloudReply } from './cloudReply.cjs';
import { cacheAsset } from './cloudAssets.cjs';
import soundCloud from '../sound-cloud.json';
import { createQueryParams, createAudioClass, installStorageEnumeration } from './runtime.cjs';
installStorageEnumeration(window.localStorage, wx);
window.URLSearchParams = class QueryParams { constructor(query) { this.params=createQueryParams(query); } get(key){return this.params.get(key)} };
wx.cloud.init({ env: 'ya-d0g8o2uls1f4920c1' });
const AudioClass=createAudioClass(wx, source=>{const asset=soundCloud[source];return asset?cacheAsset(wx,{source:asset.source,target:wx.env.USER_DATA_PATH+'/ruanruan-'+asset.file}):Promise.resolve(source)});
const instances=new Set();
window.Audio=class ManagedAudio extends AudioClass { constructor(src){super(src);instances.add(this)} destroy(){super.destroy();instances.delete(this)} };
window.addEventListener('wxunload',()=>{for(const audio of instances)audio.destroy()});

window.__ruanruanCloudReply = createCloudReply({wx, storage:window.localStorage, isReady:()=>window.__backupPhase==='ready'});
