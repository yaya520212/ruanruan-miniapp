const{test}=require('node:test');const assert=require('node:assert/strict');const{createCloudReply}=require('../adapter/cloudReply.cjs');
test('cancel does not send a record; later agreement sends only selected record and nickname',async()=>{
 let agree=false,calls=0,saved=null;
 const reply=createCloudReply({isReady:()=>true,storage:{getItem:()=>saved,setItem:(k,v)=>saved=v},wx:{showModal:o=>o.success({confirm:agree}),cloud:{callFunction:async args=>{calls++;assert.equal(args.name,'ruanruanReply');assert.deepEqual(args.data,{text:'test',nickname:''});return{result:{ok:true,reply:'收到'}}}}}});
 await assert.rejects(reply({text:'test',nickname:''}),/AI_CONSENT_REQUIRED/);assert.equal(calls,0);assert.equal(saved,null);
 agree=true;assert.equal(await reply({text:'test',nickname:''}),'收到');assert.equal(saved,'1');assert.equal(calls,1);
});
test('account readiness and duplicate calls block before transmission; errors allow retry',async()=>{
 let ready=false,finish,calls=0;
 const reply=createCloudReply({isReady:()=>ready,storage:{getItem:()=>'1'},wx:{cloud:{callFunction:()=>{calls++;return new Promise(r=>finish=r)}}}});
 await assert.rejects(reply({}),/BACKUP_LOGIN_REQUIRED/);ready=true;const first=reply({});await assert.rejects(reply({}),/REPLY_IN_PROGRESS/);assert.equal(calls,1);finish({result:{ok:false,code:'RATE_LIMITED'}});await assert.rejects(first,/RATE_LIMITED/);
 const next=reply({});finish({result:{ok:true,reply:'好'}});assert.equal(await next,'好');
});
