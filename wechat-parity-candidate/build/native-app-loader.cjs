const path=require('path');
module.exports=function(source){
 source=source.replace(/<div className="tool-guide-scroll"([\s\S]*?)<\/div>/, '<wx-component behavior="scroll-view" scroll-y="true" className="tool-guide-scroll"$1</wx-component>');
 // Native input placeholders do not inherit the Web ::placeholder rules.
 source=source.replace('className="title-page-author-input"','className="title-page-author-input" placeholder-style="font-size:10px;color:#9aaeb1"');
 source=source.replace('placeholder="写一个只有熟人才会叫的名字"','placeholder="写一个只有熟人才会叫的名字" placeholder-style="font-size:10px;color:#acb9ba"');
 // React's DOM submit/type and change synthesis are not reliable on kbone.
 // Use the actual native input and button click events for these two fields.
 source=source.replace('onChange={(event) => saveAuthorName(event.target.value)}','onInput={(event) => saveAuthorName(event.target.value)}');
 source=source.replace('onChange={(event) => {\n                      setNicknameDraft','onInput={(event) => {\n                      setNicknameDraft');
 source=source.replace('<button type="submit">好，软软就这样叫我</button>','<button type="button" onClick={saveRuanruanNickname}>好，软软就这样叫我</button>');
 const start=source.indexOf('  const pageGestureProps = (onPrevious, onNext) => ({');
 const end=source.indexOf('  const persistWarmCloudJournal',start);
 if(start<0||end<0)throw new Error('Web gesture source changed; review native adaptation before building');
 const adapter=JSON.stringify(path.resolve(__dirname,'../adapter/gesture.cjs'));
 source='import { createNativePageGesture } from '+adapter+';\n'+source.slice(0,start)+
  '  const pageGestureProps = (onPrevious, onNext) => createNativePageGesture({ref:pageGestureStart,isTurning:()=>turning||pageTurnLock.current,resolveGesture:resolvePageGesture,onPrevious,onNext});\n\n'+source.slice(end);
 return source.replace(/onPointerDown=/g,'onTouchStart=').replace(/onPointerUp=/g,'onTouchEnd=').replace(/onPointerCancel=/g,'onTouchCancel=').replace(/\s+onPointerLeave=\{cancelEraserHold\}/g,'');
};
