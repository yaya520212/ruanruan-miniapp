const {test}=require('node:test');const assert=require('node:assert/strict');
const {prepareImages}=require('../adapter/prepareImages.cjs');
test('copies and checks every target image before reporting ready',async()=>{
 const calls=[];const wx={getFileSystemManager:()=>({access:o=>o.fail({}),copyFile:o=>{calls.push(o.srcPath);o.success({})}}),getImageInfo:o=>{calls.push(o.src);o.success({width:10,height:20})}};
 await prepareImages(wx,[{source:'/a',target:'wxfile://a'},{source:'/b',target:'wxfile://b'}]);
 assert.deepEqual(calls.slice().sort(),['/a','/b','wxfile://a','wxfile://b'].sort());
});
test('rejects failed copy; never marks incomplete resources as ready',async()=>{
 const wx={getFileSystemManager:()=>({access:o=>o.fail({}),copyFile:o=>o.fail({errMsg:'disk full'})})};
 await assert.rejects(prepareImages(wx,[{source:'/a',target:'wxfile://a'}]),/disk full/);
});
test('valid cached resources are checked without copying again',async()=>{
 let copies=0;const wx={getFileSystemManager:()=>({access:o=>o.success({}),copyFile:o=>{copies++;o.success({})}}),getImageInfo:o=>o.success({width:10,height:20})};
 await prepareImages(wx,[{source:'/a',target:'wxfile://a'}]);assert.equal(copies,0);
});
