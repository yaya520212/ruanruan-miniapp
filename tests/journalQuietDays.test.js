import test from 'node:test';
import assert from 'node:assert/strict';
import * as book from '../src/utils/journalBookModel.js';
const page=(dateKey,rawText='')=>({dateKey,dateDisplay:dateKey,isDawnStarted:true,entries:rawText?[{id:dateKey,rawText}]:[]});
test('legacy blank visits are excluded without modifying stored records',()=>{
 const journals=[page('2026-09-01'),page('2026-09-03','真的记录'),page('2026-09-04')];
 const before=JSON.stringify(journals);
 assert.deepEqual(book.buildDirectoryEntries(journals).map(x=>x.dateKey),['2026-09-03']);
 assert.equal(JSON.stringify(journals),before);
});
test('todos, summaries, and actual warm-cloud activity count as content',()=>{
 for(const patch of [{todos:[{text:'买牛奶'}]},{eveningSummary:'今天休息'},{totalSteamMinutes:30},{warmCloudRound:{status:'running'}}]){
  assert.equal(book.buildDirectoryEntries([{...page('2026-09-01'),...patch}]).length,1);
 }
});
test('deletion produces a syncable empty tombstone, not removal of a local key',()=>{
 const deleted=book.deleteJournalPage(page('2026-09-01','测试内容'),'2026-10-05T00:00:00Z');
 assert.equal(deleted.deletedAt,'2026-10-05T00:00:00Z');
 assert.deepEqual(deleted.entries,[]);
 assert.equal(book.buildDirectoryEntries([deleted]).length,0);
 assert.equal(book.buildDirectoryEntries([JSON.parse(JSON.stringify(deleted))]).length,0);
});
test('page turns skip blank and deleted pages, with consecutive visible numbers',()=>{
 const journals=[page('2026-09-01','甲'),page('2026-09-02'),{...page('2026-09-03','旧内容'),deletedAt:'now'},page('2026-09-04','乙')];
 assert.equal(book.getAdjacentOpenedPage(journals,'2026-09-01',1).dateKey,'2026-09-04');
 assert.deepEqual(book.buildDirectoryEntries(journals).map(x=>x.sequence),['01','02']);
});
