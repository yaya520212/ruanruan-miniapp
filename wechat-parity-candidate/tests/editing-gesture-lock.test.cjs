const test=require('node:test');const assert=require('node:assert/strict');
const {createNativePageGesture}=require('../adapter/gesture.cjs');
test('editing lock blocks swipe start and cancels a swipe begun before editing',async()=>{
 let locked=true,turns=0;const ref={current:null};
 const gestures=createNativePageGesture({ref,isTurning:()=>locked,resolveGesture:()=> 'next',onNext:()=>turns++});
 const surface={$$getBoundingClientRect:async()=>({left:0,top:0,width:300})};
 const event=x=>({target:surface,currentTarget:surface,changedTouches:[{clientX:x,clientY:20}]});
 gestures.onTouchStart(event(250));await gestures.onTouchEnd(event(20));assert.equal(turns,0);
 locked=false;gestures.onTouchStart(event(250));locked=true;await gestures.onTouchEnd(event(20));assert.equal(turns,0);
 locked=false;gestures.onTouchStart(event(250));await gestures.onTouchEnd(event(20));assert.equal(turns,1);
});
