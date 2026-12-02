// Run against the candidate's preface using the official automator service.
const assert = require('node:assert/strict');
const automator = require('../../release-evidence/2026-09-13/automation/node_modules/miniprogram-automator');
(async () => {
  const timer = setTimeout(() => process.exit(2), 20000);
  const app = await automator.connect({ wsEndpoint: 'ws://127.0.0.1:9431' });
  let input, confirm, originalName;
  try {
    const page = await app.currentPage();
    const body = await page.$('.h5-body');
    input = await body.$('.nickname-form .h5-input');
    assert.ok(input, 'Open the preface before running this test');
    originalName = await input.value();
    confirm = await body.$('.nickname-form .h5-button');
    await input.input('调试称呼');
    await confirm.tap();
    await new Promise(resolve => setTimeout(resolve, 500));
    const state = await app.evaluate(() => {
      const d = getCurrentPages()[0].document;
      return { preface: !!d.querySelector('.preface-paper'), reply: d.querySelector('.nickname-reply')?.textContent };
    });
    assert.equal(state.preface, true, 'Confirming a name must not turn the page');
    assert.ok(state.reply?.includes('调试称呼'), 'Real input and tap must produce a reply using the name');
    console.log('PASS: native input + tap keeps preface and acknowledges the chosen name');
  } finally {
    if (input && confirm && originalName !== undefined) {
      await input.input(originalName);
      await confirm.tap();
    }
    await app.disconnect();
    clearTimeout(timer);
  }
})().catch(error => { console.error(error.message); process.exit(1); });
