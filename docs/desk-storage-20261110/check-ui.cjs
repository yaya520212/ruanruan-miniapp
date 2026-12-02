const {chromium}=require('/Users/ya/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const fs=require('fs'); const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true,channel:'chrome'});
 const report={sizes:[],interactions:[],errors:[]};
 for(const [width,height] of [[320,568],[390,844],[430,932]]){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:2});
  page.on('pageerror',e=>report.errors.push(e.message));
  await page.goto('http://127.0.0.1:5178/'); await page.locator('.book-frame').waitFor();
  await page.locator('.cloud-pencil-case-art img').evaluate(img=>img.decode());
  const geometry=await page.evaluate(()=>{
   const rect=s=>{const r=document.querySelector(s).getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height}};
   const controls=['.daily-todo-tool','.sound-shell-tool','.ruanruan-eraser-tool','.ai-pencil-tool','.warm-cloud-cup-tool'];
   return {book:rect('.book-frame'),row:rect('.desk-storage-row'),box:rect('.cloud-pencil-case'),cup:rect('.warm-cloud-cup-companion'),controls:controls.map(s=>{const r=rect(s); const hit=document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2);return {selector:s,...r,hit:!!hit?.closest(s)}})};
  });
  assert.ok(Math.abs(geometry.book.left-geometry.row.left)<0.2);
  assert.ok(Math.abs(geometry.book.right-geometry.row.right)<0.2);
  assert.ok(geometry.box.top>=0); assert.ok(geometry.cup.left>geometry.box.right);
  assert.ok(geometry.cup.right<=geometry.book.right+0.2);
  assert.ok(geometry.controls.every(x=>x.hit),'All tool centers must receive their own click');
  if(width===390){
   await page.screenshot({path:__dirname+'/cover-390.png'});
   await page.locator('.daily-todo-tool').click();
   await page.getByRole('button',{name:'打开随手记录',exact:true}).waitFor();
   await page.waitForFunction(()=>!document.querySelector('.turning-sheet'));
   await page.locator('.daily-todo-tool').click();
   await page.getByRole('dialog',{name:'今天想做的小事'}).waitFor();
   assert.equal(await page.locator('.daily-todo-panel input').count(),5);
   await page.getByRole('button',{name:'收起今日小事'}).click();
   report.interactions.push('便利贴：封面进入今天、再次打开五项待办、关闭');
   await page.locator('.sound-shell-tool').click();
   await page.getByRole('button',{name:'收起声音页'}).waitFor();
   await page.getByRole('button',{name:'收起声音页'}).click();
   report.interactions.push('海螺：打开及收起声音页');
   await page.locator('.warm-cloud-cup-tool').click();
   await page.getByRole('button',{name:'开始凝云'}).waitFor();
   await page.waitForFunction(()=>getComputedStyle(document.querySelector('.eraser-cloud-dialog')).opacity==='1');
   await page.screenshot({path:__dirname+'/cup-dialog-390.png'});
   await page.getByRole('button',{name:'收起软软说明'}).click();
   report.interactions.push('杯子：点击显示原计时说明与开始入口');
   await page.locator('.ruanruan-eraser-tool').click();
   assert.equal(await page.locator('.eraser-companion.is-speaking').count(),1);
   await page.waitForFunction(()=>getComputedStyle(document.querySelector('.eraser-cloud-dialog')).opacity==='1');
   await page.screenshot({path:__dirname+'/eraser-dialog-390.png'});
   if(await page.getByRole('button',{name:'收起软软说明'}).count())await page.getByRole('button',{name:'收起软软说明'}).click();
   report.interactions.push('软软：原短按说明仍可触发');
   await page.locator('.ai-pencil-tool').click();
   await page.getByRole('region',{name:'云端笔写作区'}).waitFor();
   report.interactions.push('铅笔：今天页可打开真实写作区');
   // Fresh isolated context for the final resting page, with no test entry saved.
   await page.reload();await page.locator('.daily-todo-tool').click();
   await page.getByRole('button',{name:'打开随手记录',exact:true}).waitFor();
   await page.waitForFunction(()=>!document.querySelector('.turning-sheet'));
   await page.screenshot({path:__dirname+'/today-390.png'});
  }else {
   await page.screenshot({path:__dirname+`/cover-${width}.png`});
   if(width===320){
    await page.locator('.warm-cloud-cup-tool').click();
    await page.waitForFunction(()=>getComputedStyle(document.querySelector('.eraser-cloud-dialog')).opacity==='1');
    const dialog=await page.locator('.eraser-cloud-dialog').boundingBox();
    assert.ok(dialog.y>=0&&dialog.x>=0&&dialog.x+dialog.width<=width,'Short-screen dialog must fit');
    await page.screenshot({path:__dirname+'/cup-dialog-320.png'});
   }
  }
  report.sizes.push({width,height,...geometry});await page.close();
 }
 assert.equal(report.errors.length,0);
 fs.writeFileSync(__dirname+'/ui-check.json',JSON.stringify(report,null,2));
 console.log(JSON.stringify({sizes:report.sizes.map(x=>[x.width,x.height]),interactions:report.interactions,errors:report.errors}));
 await browser.close();
})().catch(e=>{console.error(e);process.exitCode=1;});
