// Development-only, fixed-input integration probe. Not the public product API.
const cloud = require('wx-server-sdk');
const { createProbe } = require('./probe');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV, timeout: 150000 });
exports.main = createProbe(cloud);
