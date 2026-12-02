const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');
test('release templates contain no unused camera or microphone capture components',()=>{
 const root=path.resolve(__dirname,'../dist');let templates=0;
 const walk=dir=>{for(const e of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())walk(p);else if(p.endsWith('.wxml')){const s=fs.readFileSync(p,'utf8');templates++;assert.equal(/<(?:camera|live-pusher|voip-room)\b/.test(s),false,path.relative(root,p));}}};walk(root);assert.ok(templates>0);
 const inner=fs.readFileSync(path.join(root,'miniprogram_npm/miniprogram-element/template/inner-component.wxml'),'utf8');assert.match(inner,/<scroll-view\b/);assert.match(inner,/<image\b/);assert.match(inner,/<textarea\b/);
});
