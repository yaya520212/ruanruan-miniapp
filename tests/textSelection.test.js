import test from 'node:test';
import assert from 'node:assert/strict';
import * as selection from '../src/utils/textSelection.js';
import {insertTextDecoration} from '../src/utils/journalWritingModel.js';
test('native cursor takes priority over stale DOM zero',()=>{
 const position=selection.readTextSelection({detail:{cursor:2},target:{selectionStart:0,selectionEnd:0}},null,'今天很好');
 assert.deepEqual(position,{start:2,end:2});
 assert.equal(insertTextDecoration('今天很好','♡',position.start,position.end).text,'今天♡很好');
});
test('React native blur retains a cursor moved without typing',()=>{
 assert.deepEqual(selection.readTextSelection({nativeEvent:{detail:{cursor:1}},target:{selectionStart:0}}, {start:4,end:4},'今天很好'),{start:1,end:1});
});
test('missing native cursor preserves previous position, otherwise appends',()=>{
 assert.deepEqual(selection.readTextSelection({target:{selectionStart:0}}, {start:2,end:2},'今天很好'),{start:2,end:2});
 assert.deepEqual(selection.readTextSelection({detail:{cursor:-1}},null,'今天很好'),{start:4,end:4});
});
test('an intentional beginning and Web selected range remain valid',()=>{
 assert.deepEqual(selection.readTextSelection({detail:{cursor:0}},null,'今天很好'),{start:0,end:0});
 assert.deepEqual(selection.readTextSelection({target:{selectionStart:1,selectionEnd:3,setSelectionRange(){}}},null,'今天很好'),{start:1,end:3});
});
test('restore works without the browser setSelectionRange method',()=>{
 const attrs={};const input={setAttribute:(k,v)=>attrs[k]=v,focus:()=>attrs.focus=true};
 selection.restoreTextSelection(input,5);
 assert.equal(input.selectionStart,5);assert.equal(input.selectionEnd,5);
 assert.equal(attrs.cursor,'5');assert.equal(attrs.focus,true);
});
