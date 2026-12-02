// Start on guide. Synthetic kbone touch dispatch verifies actual React bubbling and navigation; phone gesture arbitration still needs device validation.
const assert=require('node:assert/strict');const auto=require('../../release-evidence/2026-09-13/automation/node_modules/miniprogram-automator');
(async()=>{const a=await auto.connect({wsEndpoint:'ws://127.0.0.1:9431'});try{const p=await a.currentPage(),b=await p.$('.h5-body');
const title=()=>a.evaluate(()=>getCurrentPages()[0].document.querySelector('h1')?.textContent);
const swipe=async(selector,start,end)=>{await a.evaluate(({selector,start,end})=>{const p=getCurrentPages()[0],target=p.document.querySelector(selector);if(!target)throw Error('target missing: '+selector);for(const [name,pt] of [['touchstart',start],['touchend',end]]){const point={clientX:pt[0],clientY:pt[1]};target.dispatchEvent(new p.window.CustomEvent(name,{target,bubbles:true,changedTouches:[point],touches:name==='touchstart'?[point]:[]}));}},{selector,start,end});await p.waitFor(950)};
assert.equal(await title(),'说明');
await swipe('.tool-guide-art',[170,350],[175,150]);assert.equal(await title(),'说明');console.log('PASS vertical gesture stays on guide');
await swipe('.tool-guide-scroll button',[110,250],[280,250]);assert.equal(await title(),'说明');console.log('PASS button swipe does not turn');
await swipe('.tool-guide-art',[110,250],[280,250]);assert.equal(await title(),'前言');console.log('PASS image right swipe to preface');
await swipe('.preface-heading',[280,250],[110,250]);assert.equal(await title(),'说明');console.log('PASS center left swipe to guide');
await swipe('.tool-guide-art',[280,250],[110,250]);assert.equal(await title(),'目录');console.log('PASS image left swipe to directory');
console.log(await a.evaluate(()=>getCurrentPages()[0].window.__journalBackup.status()));
}finally{await a.disconnect()}})().catch(e=>{console.error(e.message);process.exitCode=1});
