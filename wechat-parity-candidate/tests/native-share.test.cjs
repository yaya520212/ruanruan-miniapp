const test = require('node:test');
const assert = require('node:assert/strict');
const config = require('../dist/config.js');

test('built pages keep both native WeChat share menu entries enabled', () => {
  for (const [name, page] of Object.entries(config.pages)) {
    assert.equal(page.share, true, `${name}: forwarding to friends must be enabled`);
    assert.equal(page.shareTimeline, true, `${name}: timeline sharing must be enabled`);
  }
});
