const test=require('node:test');const assert=require('node:assert/strict');
const {installStorageEnumeration}=require('../adapter/runtime.cjs');
test('cold-start enumeration sees saved journals without first writing another key',()=>{
 const values=new Map([['ruanruan_journal_2026-09-26','saved']]);
 const storage={get length(){return 0},key:()=>null,getItem:k=>values.get(k)};
 installStorageEnumeration(storage,{getStorageInfoSync:()=>({keys:[...values.keys()]})});
 assert.equal(storage.length,1);assert.equal(storage.getItem(storage.key(0)),'saved');
 values.set('new','record');assert.equal(storage.length,2);assert.equal(storage.key(1),'new');assert.equal(storage.key(2),null);
});
