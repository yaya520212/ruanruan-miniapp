import test from 'node:test';
import assert from 'node:assert/strict';
import { splitStickerText, textToDelta, deltaToText } from '../src/utils/inlineStickers.js';
import { addQuickNote } from '../src/utils/journalWritingModel.js';
const stickers=[{id:'happy',src:'/common/assets/happy.png'},{id:'shy',src:'/common/assets/shy.png'}];
test('text and inline stickers survive editor, local and cloud JSON round trip',()=>{
 const text='今天⟦软软:happy⟧很开心\n也有点⟦软软:shy⟧';
 const entry=addQuickNote({entries:[]},deltaToText(textToDelta(text,stickers),stickers),1).entry;
 assert.equal(JSON.parse(JSON.stringify(entry)).rawText,text);
 assert.deepEqual(splitStickerText(text).filter(p=>p.id).map(p=>p.id),['happy','shy']);
});
test('sticker only entries save, unknown tokens remain plain text',()=>{
 assert.equal(addQuickNote({entries:[]},'⟦软软:happy⟧',1).ok,true);
 assert.deepEqual(splitStickerText('⟦软软:unknown⟧'),[{text:'⟦软软:unknown⟧'}]);
});
test('editor removes only its terminal newline, preserving user paragraph breaks',()=>{
 assert.equal(deltaToText({ops:[{insert:'第一行\n\n'}]},stickers),'第一行\n');
});
