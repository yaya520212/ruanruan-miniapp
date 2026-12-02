// This product has no camera/recording/live-push/VoIP feature. Remove unused capture
// templates, including npm source copies so DevTools npm rebuilds keep this boundary.
const fs=require('node:fs');const path=require('node:path');
const root=path.resolve(__dirname,'../dist');let removed=0;
function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())walk(p);else if(p.endsWith('.wxml')){
 const before=fs.readFileSync(p,'utf8');const after=before.replace(/<template\s+name="(?:camera|live-pusher|voip-room)"[^>]*>[\s\S]*?<\/template>/g,()=>{removed++;return ''});
 if(/<(?:camera|live-pusher|voip-room)\b/.test(after))throw Error('Unexpected capture markup; review '+p);
 if(after!==before)fs.writeFileSync(p,after);
}}}
walk(root);console.log('Removed unused capture templates:',removed);
