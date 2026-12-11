// Lưu game trong trình duyệt bằng IndexedDB (dự phòng: localStorage, rồi bộ nhớ tạm).
// Mỗi ô lưu giữ 2 bản: bản mới nhất và bản trước đó, để khôi phục khi bản mới bị hỏng.

const SAVE_VERSION = 1;
const SLOT_COUNT = 3;
// Giữ khoá 'mu-lite' (tên cũ của game) để người đã chơi không mất tiến trình.
const DB_NAME = 'mu-lite';
const DB_STORE = 'slots';

interface SaveData { version: number; savedAt: number; player: Player; }
interface SlotRecord { current: SaveData | null; previous: SaveData | null; }

let dbPromise: Promise<IDBDatabase | null> = null;
const memStore: Record<string, SlotRecord> = {};
let storageKind = 'IndexedDB';

function openDb(): Promise<IDBDatabase | null> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(DB_STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
      setTimeout(() => resolve(null), 3000);
    } catch { resolve(null); }
  });
  return dbPromise;
}

async function readRecord(slot: number): Promise<SlotRecord | null> {
  const key = 'slot' + slot;
  const db = await openDb();
  if (db) {
    try {
      return await new Promise<SlotRecord | null>((resolve, reject) => {
        const req = db.transaction(DB_STORE, 'readonly').objectStore(DB_STORE).get(key);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });
    } catch { /* thử cách khác */ }
  }
  try {
    const raw = localStorage.getItem('mu-lite-' + key);
    if (raw) { storageKind = 'localStorage'; return JSON.parse(raw); }
  } catch { /* bỏ qua */ }
  return memStore[key] || null;
}

async function writeRecord(slot: number, rec: SlotRecord | null): Promise<boolean> {
  const key = 'slot' + slot;
  const db = await openDb();
  if (db) {
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(DB_STORE, 'readwrite');
        const st = tx.objectStore(DB_STORE);
        if (rec) st.put(rec, key); else st.delete(key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      });
      storageKind = 'IndexedDB';
      return true;
    } catch { /* thử cách khác */ }
  }
  try {
    if (rec) localStorage.setItem('mu-lite-' + key, JSON.stringify(rec)); else localStorage.removeItem('mu-lite-' + key);
    storageKind = 'localStorage';
    return true;
  } catch { /* bỏ qua */ }
  if (rec) memStore[key] = rec; else delete memStore[key];
  storageKind = 'bộ nhớ tạm (sẽ mất khi tải lại trang)';
  return true;
}

function validSave(d: any): boolean {
  return d && typeof d === 'object' && typeof d.version === 'number' && d.player && typeof d.player.name === 'string'
    && CLASSES[d.player.cls] && typeof d.player.level === 'number' && d.player.stats && Array.isArray(d.player.bag);
}

/** Nâng cấp dữ liệu lưu từ phiên bản cũ, bổ sung trường mới bằng giá trị mặc định. */
function migrateSave(d: SaveData): SaveData {
  const p = d.player;
  p.auto = Object.assign(defaultAuto(p.cls), p.auto || {});
  p.auto.skills = Object.assign(defaultAuto(p.cls).skills, (p.auto && p.auto.skills) || {});
  while (p.auto.pickRarity.length < RARITY.length) p.auto.pickRarity.push(true);
  if (p.auto.pickUpgrades === undefined) p.auto.pickUpgrades = true;
  p.riftClears = p.riftClears || [0, 0, 0];
  p.riftReadyAt = p.riftReadyAt || 0;
  p.skills = p.skills || {};
  p.equip = p.equip || {};
  p.bossTimers = p.bossTimers || {};
  p.kills = p.kills || 0;
  p.playTime = p.playTime || 0;
  p.free = p.free || 0;
  p.skillPts = p.skillPts || 0;
  if (!mapById(p.mapId) || p.mapId !== mapById(p.mapId).id) p.mapId = 'town';
  d.version = SAVE_VERSION;
  return d;
}

async function loadSlot(slot: number): Promise<SaveData | null> {
  const rec = await readRecord(slot);
  if (!rec) return null;
  for (const d of [rec.current, rec.previous]) {
    try { if (validSave(d)) return migrateSave(JSON.parse(JSON.stringify(d))); } catch { /* thử bản trước */ }
  }
  return null;
}
async function listSlots(): Promise<(SaveData | null)[]> {
  const out: (SaveData | null)[] = [];
  for (let i = 0; i < SLOT_COUNT; i++) out.push(await loadSlot(i));
  return out;
}
async function writeSlot(slot: number, data: SaveData): Promise<boolean> {
  const old = await readRecord(slot);
  const prev = old && validSave(old.current) ? old.current : (old ? old.previous : null);
  return writeRecord(slot, { current: data, previous: prev });
}
async function deleteSlot(slot: number) { await writeRecord(slot, null); }

function serializePlayer(p: Player): Player {
  const keys: (keyof Player)[] = ['name', 'cls', 'level', 'exp', 'stats', 'free', 'skillPts', 'skills', 'mapId', 'x', 'y', 'hp', 'mp',
    'gold', 'equip', 'bag', 'auto', 'createdAt', 'playTime', 'kills', 'bossTimers', 'riftReadyAt', 'riftClears'];
  const o: any = {};
  for (const k of keys) o[k] = p[k];
  return JSON.parse(JSON.stringify(o));
}

let saving = false, saveQueued = false;
function saveSoon() { saveQueued = true; }
async function saveNow(showToast = false) {
  const p = G.player;
  if (!p || G.slot < 0) return;
  if (saving) { saveQueued = true; return; }
  saving = true; saveQueued = false;
  try {
    const snap = serializePlayer(p);
    if (p.dead) { snap.mapId = 'town'; snap.hp = 1; }
    if (snap.mapId === 'rift') { snap.mapId = 'town'; snap.x = 0; snap.y = 0; }
    await writeSlot(G.slot, { version: SAVE_VERSION, savedAt: Date.now(), player: snap });
    G.lastSave = G.time;
    if (showToast) toast(`Đã lưu (${storageKind})`, 'good');
  } finally { saving = false; }
}
function tickSave() {
  if (!G.running) return;
  if (saveQueued && !saving) saveNow();
  else if (G.time - G.lastSave > 60) saveNow();
}

async function requestPersist() {
  try { if (navigator.storage && navigator.storage.persist) await navigator.storage.persist(); } catch { /* bỏ qua */ }
}

function exportSave(data: SaveData) {
  const json = JSON.stringify(data, null, 1);
  const name = `doi-canh-${data.player.name}-cap${data.player.level}.json`.replace(/[^\w.\-À-ỹ]/g, '_');
  const showCopy = (why: string) => showModal(`<h3>Sao chép dữ liệu save</h3><p class="muted">${why}</p>
      <textarea id="savetext" readonly style="width:100%;height:150px;background:#0d0b14;color:#ddd;border:1px solid #6a5590;border-radius:8px">${escapeHtml(json)}</textarea>
      <div class="row"><button class="btn primary" data-m="copy">Sao chép</button><button class="btn" data-m="close">Đóng</button></div>`, (act) => {
    if (act !== 'copy') return;
    const ta = document.getElementById('savetext') as HTMLTextAreaElement;
    const done = () => toast('Đã sao chép, hãy dán vào một file .json để lưu', 'good');
    try { navigator.clipboard.writeText(json).then(done, () => { ta.select(); document.execCommand('copy'); done(); }); }
    catch { ta.select(); document.execCommand('copy'); done(); }
  });
  if ((window as any).__SINGLE__) { showCopy(`Bản chơi thử không tải file được. Sao chép đoạn dưới, dán vào file tên ${escapeHtml(name)} để lưu.`); return; }
  try {
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    toast('Đã xuất file save', 'good');
  } catch {
    showCopy('Trình duyệt chặn tải file. Hãy sao chép đoạn dưới và lưu lại.');
  }
}

function importSaveFile(file: File, slot: number, done: () => void) {
  const fr = new FileReader();
  fr.onload = async () => {
    try {
      const d = JSON.parse(String(fr.result));
      if (!validSave(d)) throw new Error('bad');
      await writeSlot(slot, migrateSave(d));
      toast(`Đã nhập save của ${d.player.name} vào ô ${slot + 1}`, 'good');
      done();
    } catch { toast('File save không hợp lệ', 'bad'); }
  };
  fr.readAsText(file);
}
