const assert=require('node:assert/strict');const fs=require('node:fs');
const auto=require('../../release-evidence/2026-09-13/automation/node_modules/miniprogram-automator');
(async()=>{const app=await auto.connect({wsEndpoint:'ws://127.0.0.1:9431'});let backup;
try {
backup=await app.evaluate(()=>{const w=getCurrentPages()[0].window;const d=new Date();const key=`ruanruan_journal_${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;return {key,value:w.localStorage.getItem(key)}});
fs.writeFileSync('release-evidence/2026-09-27/journal-backup.json',JSON.stringify(backup));
await app.evaluate(({key})=>{getCurrentPages()[0].window.localStorage.setItem(key,JSON.stringify({dateKey:key.replace('ruanruan_journal_',''),pageNumber:1,openedAt:'2026-09-27T01:00:00.000Z',isDawnStarted:true,entries:[],cloudBalance:1,feedbackReviewedEntryIds:[],weatherId:'cloudy',todos:[]}));},backup);
await app.reLaunch('/pages/index/index');let page=await app.currentPage();await page.waitFor(1000);console.log('AFTER RELOAD',await app.evaluate(({key})=>getCurrentPages()[0].window.localStorage.getItem(key),backup));let body=await page.$('.h5-body');await(await body.$('.daily-todo-tool')).tap();await page.waitFor(600);await(await body.$('.ai-pencil-tool')).tap();await page.waitFor(300);
const input=await body.$('.pencil-writing-area .h5-textarea');assert.ok(input,'record input visible');await input.input('今天终于把拖了三天的报告交完了。');await(await body.$('.pencil-writing-actions .ink-action')).tap();await page.waitFor(400);
let state=await app.evaluate(({key})=>JSON.parse(getCurrentPages()[0].window.localStorage.getItem(key)),backup);assert.equal(state.entries.length,1,'native textarea input saves one record');console.log('PASS native record saved');
await(await body.$('.ai-pencil-tool')).tap();await page.waitFor(200);const tabs=await body.$$('.pencil-choice-strip .h5-button');console.log('TABS',await Promise.all(tabs.map(t=>t.text())));await tabs[1].tap();await page.waitFor(700);console.log(await app.evaluate(()=>getCurrentPages()[0].document.querySelector('.pencil-writing-area')?.textContent));
// Simulate a transport failure, verify UI preserves content and credit.
await app.evaluate(()=>{const w=getCurrentPages()[0].window;w.__savedReply=w.__ruanruanCloudReply;w.__ruanruanCloudReply=async()=>{throw Error('TEST_NETWORK_FAILURE')}});
await(await body.$('.feedback-preview .ink-action')).tap();await page.waitFor(300);
state=await app.evaluate(({key})=>({journal:JSON.parse(getCurrentPages()[0].window.localStorage.getItem(key)),error:getCurrentPages()[0].document.querySelector('.form-error')?.textContent}),backup);
assert.equal(state.journal.cloudBalance,1);assert.equal(state.journal.entries.length,1);assert.ok(state.error.includes('可以再试一次'));console.log('PASS failure preserves record and credit');
await app.evaluate(()=>{const w=getCurrentPages()[0].window;w.__ruanruanCloudReply=w.__savedReply;delete w.__savedReply});
await(await body.$('.feedback-preview .ink-action')).tap();
for(let i=0;i<35;i++){await page.waitFor(2000);state=await app.evaluate(({key})=>({journal:JSON.parse(getCurrentPages()[0].window.localStorage.getItem(key)),error:getCurrentPages()[0].document.querySelector('.form-error')?.textContent}),backup);if(!state.journal.feedbackRequest)break;}
fs.writeFileSync('release-evidence/2026-09-27/journal-ai-result.json',JSON.stringify(state,null,2));assert.equal(state.journal.cloudBalance,0,'successful reply spends one credit');assert.equal(state.journal.entries.length,1);assert.ok(state.journal.entries[0].liveReply);const shown=await app.evaluate(()=>getCurrentPages()[0].document.querySelector(".ai-handwritten-annotation")?.textContent);assert.equal(shown,state.journal.entries[0].liveReply);await app.screenshot({path:'release-evidence/2026-09-27/journal-ai-success.png'});console.log('PASS live reply saved and one credit spent');
} finally {if(backup){await app.evaluate(({key,value})=>{const w=getCurrentPages()[0].window;value===null?w.localStorage.removeItem(key):w.localStorage.setItem(key,value);if(w.__savedReply)w.__ruanruanCloudReply=w.__savedReply;},backup);await app.reLaunch('/pages/index/index');}await app.disconnect()}
})().catch(e=>{console.error(e.stack);process.exit(1)});
