const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createQueryParams,createAudioClass}=require('../adapter/runtime.cjs');
test('restores query names with plus, unicode, equals and repeated keys',()=>{
 const p=createQueryParams('?name=%E8%BD%AF%E8%BD%AF&value=a%3Db+c&name=second');
 assert.equal(p.get('name'),'软软'); assert.equal(p.get('value'),'a=b c'); assert.equal(p.get('missing'),null);
});
function fixture(){let handlers={};const ctx={src:'',volume:1,loop:false,currentTime:0,play(){this.playCalled=true},pause(){this.pauseCalled=true},seek(t){this.currentTime=t},destroy(){this.destroyed=true},onPlay(f){handlers.play=f},onError(f){handlers.error=f},onEnded(f){handlers.ended=f}};
 const wx={createInnerAudioContext:()=>ctx};return {ctx,handlers,Audio:createAudioClass(wx)};}
test('play resolves only after native playback; preserves src loop volume and seeking',async()=>{
 const {ctx,handlers,Audio}=fixture();const a=new Audio('/sounds/book-flip-user.mp3');a.loop=true;a.volume=.42;a.currentTime=0;
 let resolved=false;const p=a.play().then(()=>resolved=true);await Promise.resolve();assert.equal(resolved,false);handlers.play();await p;
 assert.equal(ctx.src,'/sounds/book-flip-user.mp3');assert.equal(ctx.loop,true);assert.equal(ctx.volume,.42);assert.equal(a.paused,false);
 a.pause();assert.equal(ctx.pauseCalled,true);assert.equal(a.paused,true);a.destroy();assert.equal(ctx.destroyed,true);
});
test('native file error rejects rather than reporting fake playback success',async()=>{
 const {Audio,handlers}=fixture();const a=new Audio('/missing.mp3');const p=a.play();handlers.error({errCode:10003,errMsg:'file missing'});await assert.rejects(p,/file missing/);assert.equal(a.paused,true);
});
test('pausing a pending play settles it; later play can proceed',async()=>{
 const {Audio,handlers}=fixture();const a=new Audio('/x.mp3');const p=a.play();a.pause();await assert.rejects(p,/cancel/);const next=a.play();handlers.play();await next;a.destroy();
});
test('changing tracks during download cannot start the cancelled track',async()=>{
 const {ctx,handlers}=fixture();let finish;
 const Audio=createAudioClass({createInnerAudioContext:()=>ctx},()=>new Promise(r=>finish=r));
 const a=new Audio('/first');const p=a.play();await Promise.resolve();a.src='/second';await assert.rejects(p,/cancel/);finish('/cached/first');await new Promise(r=>setImmediate(r));assert.equal(ctx.playCalled,undefined);
 const next=a.play();await Promise.resolve();finish('/cached/second');await new Promise(r=>setImmediate(r));assert.equal(ctx.src,'/cached/second');handlers.play();await next;a.destroy();
});
