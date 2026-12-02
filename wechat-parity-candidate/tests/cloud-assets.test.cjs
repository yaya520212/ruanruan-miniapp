const {test}=require('node:test');const assert=require('node:assert/strict');
const {cacheAsset}=require('../adapter/cloudAssets.cjs');
test('deduplicates simultaneous downloads and reuses the persisted file',async()=>{
 let downloads=0,copies=0,exists=false;
 const wx={cloud:{downloadFile:o=>{downloads++;setImmediate(()=>o.success({statusCode:200,tempFilePath:'/tmp/a'}))}},getFileSystemManager:()=>({access:o=>exists?o.success({}):o.fail({}),copyFile:o=>{copies++;exists=true;o.success({})}})};
 const a={source:'cloud://test/a',target:'/saved/a'};
 assert.deepEqual(await Promise.all([cacheAsset(wx,a),cacheAsset(wx,a)]),['/saved/a','/saved/a']);
 await cacheAsset(wx,a);assert.equal(downloads,1);assert.equal(copies,1);
});
test('a failed cloud download is not cached and can be retried',async()=>{
 let succeed=false,copies=0;
 const wx={cloud:{downloadFile:o=>succeed?o.success({statusCode:200,tempFilePath:'/tmp/b'}):o.fail({errMsg:'offline'})},getFileSystemManager:()=>({access:o=>o.fail({}),copyFile:o=>{copies++;o.success({})}})};
 const a={source:'cloud://test/b',target:'/saved/b'};
 await assert.rejects(cacheAsset(wx,a),/offline/);assert.equal(copies,0);
 succeed=true;assert.equal(await cacheAsset(wx,a),'/saved/b');
});
