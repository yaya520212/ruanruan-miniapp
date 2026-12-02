const {test}=require('node:test');const assert=require('node:assert/strict');const {createNativePageGesture}=require('../adapter/gesture.cjs');
const evt=(x,interactive=false,rect=Promise.resolve({left:10,top:0,width:300}))=>({changedTouches:[{clientX:x,clientY:20}],currentTarget:{$$getBoundingClientRect:()=>rect},target:{tagName:interactive?'BUTTON':'IMG'}});
test('a fast touch end waits for native asynchronous layout and turns once',async()=>{
 let resolve,next=0;const ref={current:null};const h=createNativePageGesture({ref,isTurning:()=>false,resolveGesture:p=>p.endX<p.startX?'next':null,onNext:()=>next++});
 h.onTouchStart(evt(290,false,new Promise(r=>resolve=r)));const p=h.onTouchEnd(evt(20));assert.equal(next,0);resolve({left:10,top:0,width:300});await p;assert.equal(next,1);
});
test('controls never flip pages and cancelled gesture cannot complete',async()=>{
 let next=0;const h=createNativePageGesture({ref:{current:null},isTurning:()=>false,resolveGesture:p=>p.interactive?null:'next',onNext:()=>next++});
 h.onTouchStart(evt(290,true));await h.onTouchEnd(evt(20));assert.equal(next,0);
 h.onTouchStart(evt(290));h.onTouchCancel();await h.onTouchEnd(evt(20));assert.equal(next,0);
});
test('failed layout keeps current page and settles the gesture',async()=>{
 let next=0;const h=createNativePageGesture({ref:{current:null},isTurning:()=>false,resolveGesture:()=> 'next',onNext:()=>next++});
 h.onTouchStart(evt(290,false,Promise.reject(new Error('layout unavailable'))));await h.onTouchEnd(evt(20));assert.equal(next,0);
});
test('layout target survives React clearing currentTarget after handler returns',async()=>{
 let next=0;const h=createNativePageGesture({ref:{current:null},isTurning:()=>false,resolveGesture:()=> 'next',onNext:()=>next++});
 const event=evt(290);h.onTouchStart(event);event.currentTarget=null;await h.onTouchEnd(evt(20));assert.equal(next,1);
});
test('kbone button descendants without closest do not turn the page',async()=>{
 let next=0;const h=createNativePageGesture({ref:{current:null},isTurning:()=>false,resolveGesture:p=>p.interactive?null:'next',onNext:()=>next++});
 const e=evt(290);e.target={tagName:'SPAN',parentNode:{tagName:'BUTTON',parentNode:null}};h.onTouchStart(e);await h.onTouchEnd(evt(20));assert.equal(next,0);
});
