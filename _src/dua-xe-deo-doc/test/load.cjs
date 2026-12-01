// Nạp các file logic của game vào Node (không cần trình duyệt)
const fs = require('fs'), vm = require('vm'), path = require('path');
const GAME = path.join(__dirname, '../../../dua-xe-deo-doc');
module.exports = function load(files) {
  const ctx = { console, Math, Date };
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  for (const f of files || ['js/data.js', 'js/track.js', 'js/sim.js']) vm.runInContext(fs.readFileSync(path.join(GAME, f), 'utf8'), ctx, { filename: f });
  return ctx.DX;
};
