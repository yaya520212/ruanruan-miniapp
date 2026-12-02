function createNativePageGesture({ref,isTurning,resolveGesture,onNext,onPrevious}){
 const interactive=e=>{for(let node=e.target;node;node=node.parentNode){if(['BUTTON','INPUT','TEXTAREA','SELECT','A','LABEL'].includes(String(node.tagName||'').toUpperCase()))return true;if(node===e.currentTarget)break;}return false;};
 const point=e=>e.changedTouches?.[0]||e.touches?.[0];
 return {
  onTouchStart(event){
   ref.current=null;if(isTurning())return;const p=point(event);if(!p)return;
   const target=event.currentTarget;
   const start={x:p.clientX,y:p.clientY,interactive:interactive(event),cancelled:false};
   start.rect=Promise.resolve().then(()=>target.$$getBoundingClientRect()).catch(()=>null);ref.current=start;
  },
  async onTouchEnd(event){
   const start=ref.current;const p=point(event);if(!start||!p)return;
   const end={x:p.clientX,y:p.clientY,interactive:interactive(event)};
   const rect=await start.rect;if(ref.current!==start||start.cancelled)return;ref.current=null;
   if(!rect||!rect.width||isTurning())return;
   const action=resolveGesture({startX:start.x-rect.left,startY:start.y-rect.top,endX:end.x-rect.left,endY:end.y-rect.top,width:rect.width,interactive:start.interactive||end.interactive});
   if(action==='next')onNext?.();else if(action==='previous')onPrevious?.();
  },
  onTouchCancel(){if(ref.current)ref.current.cancelled=true;ref.current=null}
 };
}
module.exports={createNativePageGesture};
