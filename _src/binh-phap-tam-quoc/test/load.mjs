// Nạp các file game vào Node để kiểm thử (không cần trình duyệt)
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'binh-phap-tam-quoc', 'js');
export function load() {
  const ctx = { console, Math, JSON, Map, Set };
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  for (const f of ['data.js', 'battles.js', 'engine.js']) vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), ctx, { filename: f });
  return ctx.BP;
}
