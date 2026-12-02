import React, { forwardRef, useImperativeHandle, useRef, useEffect } from 'react';
import { splitStickerText, stickerToken, textToDelta, deltaToText } from '../utils/inlineStickers.js';
import puffed from '../assets/stickers/01-puffed.png';
import peek from '../assets/stickers/02-peek.png';
import happy from '../assets/stickers/03-happy.png';
import sleepy from '../assets/stickers/04-sleepy.png';
import shy from '../assets/stickers/05-shy.png';
import teary from '../assets/stickers/06-teary.png';
export const INLINE_STICKERS = [
  {id:'puffed',label:'鼓脸',src:puffed},{id:'peek',label:'贴贴',src:peek},
  {id:'happy',label:'开心',src:happy},{id:'sleepy',label:'困困',src:sleepy},
  {id:'shy',label:'害羞',src:shy},{id:'teary',label:'委屈',src:teary},
];
export function InlineNoteText({text}) {
  return splitStickerText(text).map((part,i) => part.id
    ? <img key={i} className="inline-ruanruan-sticker" data-sticker={part.id} src={INLINE_STICKERS.find(s=>s.id===part.id).src} alt={INLINE_STICKERS.find(s=>s.id===part.id).label} />
    : <React.Fragment key={i}>{part.text}</React.Fragment>);
}
function readWeb(node) {
  const visit = n => {
    if(n.nodeType===3) return n.textContent;
    if(n.tagName==='IMG') return stickerToken(n.getAttribute('data-sticker'));
    if(n.tagName==='BR') return '\n';
    const text=Array.from(n.childNodes || []).map(visit).join('');
    return n!==node && ['DIV','P'].includes(n.tagName) ? '\n'+text : text;
  };
  return visit(node);
}
const InlineNoteInput = forwardRef(function InlineNoteInput({initialValue='',onChange,onError,placeholder='现在想记下……'},ref) {
  const node=useRef(null), context=useRef(null), range=useRef(null), initial=useRef(initialValue);
  const native=typeof wx!=='undefined' && typeof window.$$createSelectorQuery==='function';
  const notify=text=>{onChange(text);};
  const report=error=>onError?.('输入区暂时未准备好，请重新打开后再试。');
  const call=(method,args={})=>new Promise((resolve,reject)=>{
    if(!context.current) return reject(new Error('Editor not ready'));
    context.current[method]({...args,success:resolve,fail:reject});
  });
  const remember=()=>{
    const selection=window.getSelection();
    if(selection?.rangeCount && node.current.contains(selection.anchorNode)) range.current=selection.getRangeAt(0).cloneRange();
  };
  const insertWeb=element=>{
    const selection=window.getSelection();
    const r=range.current || document.createRange();
    if(!range.current){r.selectNodeContents(node.current);r.collapse(false);}
    r.deleteContents();r.insertNode(element);r.setStartAfter(element);r.collapse(true);
    range.current=r.cloneRange();node.current.focus();selection.removeAllRanges();selection.addRange(r);
    notify(readWeb(node.current));
  };
  useImperativeHandle(ref,()=>({
    async read(){if(native){const result=await call('getContents');const text=deltaToText(result.delta,INLINE_STICKERS);notify(text);return text;}return readWeb(node.current);},
    async insertText(text){try{if(native){await call('insertText',{text});const r=await call('getContents');notify(deltaToText(r.delta,INLINE_STICKERS));}else insertWeb(document.createTextNode(text));}catch(e){report(e);}},
    async insertSticker(sticker){try{if(native){await call('insertImage',{src:sticker.src,width:'28px',height:'28px',nowrap:true});const r=await call('getContents');notify(deltaToText(r.delta,INLINE_STICKERS));}else{const img=document.createElement('img');img.src=sticker.src;img.alt=sticker.label;img.className='inline-ruanruan-sticker';img.setAttribute('data-sticker',sticker.id);insertWeb(img);}}catch(e){report(e);}},
  }));
  const ready=async()=>{try{context.current=await node.current.$$getContext();if(initialValue) await call('setContents',{delta:textToDelta(initialValue,INLINE_STICKERS)});}catch(e){report(e);}};
  useEffect(()=>{
    if(!native){node.current.focus();return;}
    const editor=node.current;
    const input=event=>{if(event.detail?.delta)notify(deltaToText(event.detail.delta,INLINE_STICKERS));};
    editor.addEventListener('ready',ready);editor.addEventListener('input',input);
    return ()=>{editor.removeEventListener('ready',ready);editor.removeEventListener('input',input);};
  },[]);
  if(native) return <wx-component ref={node} behavior="editor" className="inline-note-input" placeholder={placeholder} />;
  return <div ref={node} className="inline-note-input" contentEditable suppressContentEditableWarning role="textbox" aria-multiline="true" aria-label={placeholder} data-placeholder={placeholder} onInput={()=>{notify(readWeb(node.current));remember();}} onBlur={remember} onKeyUp={remember} onMouseUp={remember}><InlineNoteText text={initial.current}/></div>;
});
export default InlineNoteInput;
