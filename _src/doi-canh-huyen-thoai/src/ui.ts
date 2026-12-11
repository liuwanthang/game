// Giao diện HTML: HUD, các bảng (túi đồ, nhân vật, skill, auto, bản đồ, cửa hàng, thợ rèn, hệ thống), màn chọn nhân vật.

const $ = (id: string) => document.getElementById(id);

// ---------- Thông báo ----------
function toast(msg: string, kind = '') {
  const box = $('toasts');
  if (!box) return;
  const d = document.createElement('div');
  d.className = 'toast ' + kind;
  d.textContent = msg;
  box.appendChild(d);
  while (box.children.length > 4) box.firstChild.remove();
  setTimeout(() => d.remove(), 3000);
}

// ---------- Modal ----------
let modalHandler: (act: string, el: HTMLElement) => void = null;
function showModal(html: string, handler?: (act: string, el: HTMLElement) => void) {
  $('modalbox').innerHTML = html;
  modalHandler = handler || null;
  $('modal').classList.remove('hidden');
}
function hideModal() { $('modal').classList.add('hidden'); modalHandler = null; }
function confirmModal(title: string, msg: string, yesLabel: string, onYes: () => void) {
  showModal(`<h3>${title}</h3><p class="muted">${msg}</p><div class="row"><button class="btn danger" data-m="yes">${yesLabel}</button><button class="btn" data-m="close">Hủy</button></div>`, (a) => {
    hideModal();
    if (a === 'yes') onYes();
  });
}

// ---------- HUD ----------
let hudT = 0;
function updateHud(dt: number) {
  hudT -= dt;
  if (hudT > 0) return;
  hudT = 0.1;
  const p = G.player, d = D();
  $('pname').innerHTML = `${escapeHtml(p.name)} <small>· ${CLASSES[p.cls].name} · Cấp ${p.level}</small>`;
  $('hpfill').style.width = `${clamp(p.hp / d.maxHp, 0, 1) * 100}%`;
  $('hptext').textContent = `${fmt(p.hp)} / ${fmt(d.maxHp)}`;
  $('mpfill').style.width = `${clamp(p.mp / d.maxMp, 0, 1) * 100}%`;
  $('mptext').textContent = `${fmt(p.mp)} / ${fmt(d.maxMp)}`;
  const need = expToNext(p.level);
  $('expfill').style.width = `${p.level >= MAX_LEVEL ? 100 : clamp(p.exp / need, 0, 1) * 100}%`;
  $('exptext').textContent = p.level >= MAX_LEVEL ? 'Cấp tối đa' : `EXP ${(p.exp / need * 100).toFixed(2).replace('.', ',')}% · ${fmtShort(p.exp)} / ${fmtShort(need)}`;
  $('gold').textContent = `${fmt(p.gold)} vàng`;
  $('cnt-hp').textContent = String(countStack('hp'));
  $('cnt-mp').textContent = String(countStack('mp'));
  $('ptdot').classList.toggle('hidden', p.free <= 0);
  $('skdot').classList.toggle('hidden', !(p.skillPts > 0 && CLASSES[p.cls].skills.some((id) => skillUnlocked(p, id) && (p.skills[id] || 0) < 20)));
  const buffs = Object.entries(p.buffs).filter(([, v]) => v > G.time)
    .map(([k, v]) => `<span class="buff">${{ roar: 'Gầm', shield: 'Khiên', spirit: 'Tinh linh' }[k] || k} ${Math.ceil(v - G.time)}s</span>`).join('');
  if ($('buffs').innerHTML !== buffs) $('buffs').innerHTML = buffs;
  // nút skill
  for (const b of Array.from(document.querySelectorAll<HTMLElement>('#skillbtns .skill'))) {
    const id = b.dataset.skill, s = SKILLS[id];
    const unlocked = skillUnlocked(p, id);
    b.classList.toggle('locked', !unlocked);
    b.classList.toggle('nomp', unlocked && p.mp < skillMpCost(id));
    const cd = (p.cds[id] || 0) - G.time;
    const cdv = b.querySelector('.cdv') as HTMLElement;
    if (!unlocked) { cdv.textContent = String(s.unlock); cdv.style.display = 'flex'; }
    else if (cd > 0) { cdv.textContent = cd >= 1 ? String(Math.ceil(cd)) : cd.toFixed(1); cdv.style.display = 'flex'; }
    else cdv.style.display = 'none';
  }
  // NPC gần
  const pr = $('prompt');
  let near: Npc = null;
  for (const n of G.map.npcs) if (dist(p.x, p.y, n.x, n.y) < 80) near = n;
  if (near) {
    if (pr.dataset.npc !== near.id) { pr.dataset.npc = near.id; pr.innerHTML = `<button data-open="${near.open}">Mở ${escapeHtml(near.name)}</button>`; }
    pr.classList.remove('hidden');
  } else { pr.classList.add('hidden'); pr.dataset.npc = ''; }
  const rl = riftHudLines(), ri = $('riftinfo');
  if (rl) {
    const html = `<div class="${rl[2] ? 'bad' : ''}"><b>${rl[0]}</b></div><div class="row" style="margin:2px 0 0"><span class="grow muted">${rl[1]}</span><button class="btn" data-rift="leave">Rời</button></div>`;
    if (ri.innerHTML !== html) ri.innerHTML = html;
    ri.classList.remove('hidden');
  } else ri.classList.add('hidden');
  if (panelName && panelLive.includes(panelName)) { panelLiveT -= 0.1; if (panelLiveT <= 0) { panelLiveT = 1; renderPanel(); } }
}
const panelLive = ['char'];
let panelLiveT = 1;

function onMapChanged() {
  $('mapname').textContent = `${G.map.def.name}${G.map.def.safe ? '' : ` (${G.map.def.min}–${G.map.def.max})`}`;
  for (const b of Array.from(document.querySelectorAll<HTMLElement>('.town-only'))) b.classList.toggle('hidden', !G.map.def.safe);
  if (panelName === 'shop' || panelName === 'smith') { if (!G.map.def.safe) closePanel(); }
  if (panelName === 'maps') closePanel();
}
function updateAutoButton() { $('btn-auto').classList.toggle('on', G.auto.on); if (panelName === 'auto') renderPanel(); }
function showDeath(on: boolean) { $('deathscreen').classList.toggle('hidden', !on); }
function setDeathCount(n: number) { $('deathcount').textContent = String(Math.max(0, n)); }

function buildSkillButtons() {
  const p = G.player, box = $('skillbtns');
  box.innerHTML = CLASSES[p.cls].skills.map((id, i) =>
    `<button class="act skill s${i}" data-skill="${id}" style="border-color:${CLASSES[p.cls].color}"><span class="sn">${escapeHtml(SKILLS[id].short)}</span><kbd>${i + 1}</kbd><span class="cdv"></span></button>`).join('');
  for (const b of Array.from(box.querySelectorAll<HTMLElement>('.skill'))) {
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); castSkill(b.dataset.skill, monById(G.input.targetId)); });
  }
}

// ---------- Bảng ----------
let panelName = '';
function openPanel(name: string) {
  if ((name === 'shop' || name === 'smith') && !G.map.def.safe) { toast('Chỉ dùng được trong thành'); return; }
  if (panelName === name) { closePanel(); return; }
  panelName = name;
  $('panel').classList.remove('hidden');
  $('pbody').scrollTop = 0;
  renderPanel();
}
function closePanel() { panelName = ''; $('panel').classList.add('hidden'); }
function renderPanel() {
  if (!panelName || !G.player) return;
  const body = $('pbody'), st = body.scrollTop;
  const [title, html] = PANELS[panelName]();
  $('ptitle').textContent = title;
  body.innerHTML = html;
  body.scrollTop = st;
}

const STAT_INFO: Record<StatKey, string> = { str: 'Sức mạnh', agi: 'Nhanh nhẹn', vit: 'Thể lực', ene: 'Năng lượng' };
function statHelp(cls: ClassId, k: StatKey): string {
  const main = CLASSES[cls].main;
  if (k === 'str') return main === 'str' ? '+1 công mỗi 4 điểm' : main === 'agi' ? '+1 công mỗi 8 điểm' : main === 'hybrid' ? '+1 công mỗi 5 điểm' : 'Ít tác dụng với class này';
  if (k === 'agi') return main === 'agi' ? '+1 công mỗi 4 điểm, +phòng thủ, +tốc đánh' : '+1 phòng thủ mỗi 3 điểm, +tốc đánh';
  if (k === 'vit') return '+3 máu tối đa mỗi điểm';
  return main === 'ene' ? '+1 công phép mỗi 4 điểm, +2 mana' : main === 'hybrid' ? '+1 công mỗi 5 điểm, +2 mana' : '+2 mana mỗi điểm';
}

function gainBadge(it: Item): string {
  if (it.kind !== 'equip') return '';
  const g = itemGain(it), p = G.player;
  const need = reqLevel(it) > p.level ? ` <span class="bad">cần cấp ${reqLevel(it)}</span>` : '';
  if (g === null) return '<span class="gain muted">class khác</span>';
  const pct = Math.abs(g * 100) < 10 ? Math.abs(g * 100).toFixed(1).replace('.', ',') : String(Math.round(Math.abs(g * 100)));
  if (g > 0.002) return `<span class="gain up">▲ ${pct}%</span>${need}`;
  if (g < -0.002) return `<span class="gain down">▼ ${pct}%</span>${need}`;
  return `<span class="gain muted">ngang đồ đang mặc</span>${need}`;
}

const PANELS: Record<string, () => [string, string]> = {
  bag() {
    const p = G.player;
    const eq = SLOTS.map((s) => {
      const it = p.equip[s];
      return `<button class="slot" data-act="eq" data-slot="${s}"><div class="sl">${SLOT_NAMES[s]}</div>${it ? itemLabelHtml(it) : '<span class="muted">—</span>'}</button>`;
    }).join('');
    const best = new Set(bestPerSlot().values());
    const bag = p.bag.map((it) => {
      const cls = best.has(it.uid) ? 'best' : (it.kind === 'equip' && isUpgrade(it) ? 'up' : '');
      return `<button class="it ${cls}" data-act="bagitem" data-uid="${it.uid}">${best.has(it.uid) ? '<span class="badge">Tốt nhất</span>' : ''}${itemLabelHtml(it)}${it.kind === 'equip' ? `<div class="muted">${SLOT_NAMES[it.slot]} · cấp ${it.ilvl}</div><div>${gainBadge(it)}</div>` : ''}</button>`;
    }).join('');
    return ['Túi đồ', `<h4>Đang mặc</h4><div class="equip">${eq}</div>
      <div class="row" style="margin-top:12px"><h4 class="grow" style="margin:0">Túi (${p.bag.length}/${BAG_SIZE})</h4><span class="goldc">${fmt(p.gold)} vàng</span></div>
      <div class="row"><button class="btn" data-act="sort">Sắp xếp theo sức mạnh</button><button class="btn primary" data-act="equipbest" ${best.size ? '' : 'disabled'}>Mặc đồ tốt nhất (${best.size})</button></div>
      <p class="muted" style="margin:2px 0 6px">▲/▼ là sức mạnh tăng/giảm nếu thay món đó vào chỗ đồ đang mặc (tính cả công và độ trâu). Viền vàng: món mạnh nhất cho ô đó.</p>
      <div class="bag">${bag || '<span class="muted">Túi trống</span>'}</div>`];
  },
  char() {
    const p = G.player, d = D();
    const rows = (['str', 'agi', 'vit', 'ene'] as StatKey[]).map((k) => `<div class="stat"><div><b>${STAT_INFO[k]}</b><div class="muted">${statHelp(p.cls, k)}</div></div>
      <b>${p.stats[k]}</b><span>${p.free > 0 ? `<button class="btn" data-act="addstat" data-k="${k}" data-n="1">+1</button> <button class="btn" data-act="addstat" data-k="${k}" data-n="10">+10</button>` : ''}</span></div>`).join('');
    const kv: [string, string][] = [
      ['Công', fmt(d.atk)], ['Phòng thủ', fmt(d.def)], ['Máu tối đa', fmt(d.maxHp)], ['Mana tối đa', fmt(d.maxMp)],
      ['Chí mạng', `${Math.round(d.crit * 100)}%`], ['Thời gian giữa 2 đòn thường', `${d.atkInterval.toFixed(2)} giây`],
      ['Sát thương cộng thêm', `${Math.round(d.dmgPct * 100)}%`], ['Giảm sát thương nhận', `${Math.round(d.dmgRed * 100)}%`],
      ['Hút máu', `${Math.round(d.lifesteal * 100)}%`], ['Món đồ bộ đang mặc', String(d.setCount)],
    ];
    const pt = Math.floor(p.playTime / 60);
    return ['Nhân vật', `<div class="row"><b class="grow">${escapeHtml(p.name)} · ${CLASSES[p.cls].name} · Cấp ${p.level}</b>
      <span class="${p.free ? 'goldc' : 'muted'}">Điểm chưa cộng: ${p.free}</span></div>
      ${rows}<h4>Chỉ số chiến đấu</h4><div class="kv">${kv.map(([a, b]) => `<span>${a}</span><span>${b}</span>`).join('')}</div>
      <h4>Thành tích</h4><div class="kv"><span>Quái đã hạ</span><span>${fmt(p.kills)}</span><span>Thời gian chơi</span><span>${Math.floor(pt / 60)} giờ ${pt % 60} phút</span></div>`];
  },
  skills() {
    const p = G.player;
    const rows = CLASSES[p.cls].skills.map((id) => {
      const s = SKILLS[id], lv = p.skills[id] || 0, un = skillUnlocked(p, id);
      const can = un && lv < 20 && p.skillPts > 0;
      return `<div class="skillrow"><div><b>${s.name}</b> ${un ? `<span class="goldc">Cấp ${lv}/20</span>` : `<span class="bad">Mở ở cấp ${s.unlock}</span>`}
        <div class="d">${s.desc}. Mana ${skillMpCost(id)} · hồi chiêu ${s.cd} giây${s.k ? ` · hệ số ${skillK(id).toFixed(2).replace('.', ',')}` : ''}</div></div>
        <div>${can ? `<button class="btn primary" data-act="skillup" data-id="${id}">+1</button>` : ''}</div></div>`;
    }).join('');
    return ['Skill', `<div class="row"><span class="grow muted">Mỗi cấp skill +5% sức mạnh. Lên cấp nhân vật được 1 điểm skill.</span><b class="goldc">Điểm skill: ${p.skillPts}</b></div>${rows}`];
  },
  auto() {
    const p = G.player, a = p.auto;
    const chk = (key: string, on: boolean, label: string) => `<label class="chk"><input type="checkbox" data-set="${key}" ${on ? 'checked' : ''}>${label}</label>`;
    const range = (key: string, v: number, lo: number, hi: number, step: number, label: string, unit: string) =>
      `<div><div class="row"><span class="grow">${label}</span><b>${v}${unit}</b></div><input type="range" data-set="${key}" min="${lo}" max="${hi}" step="${step}" value="${v}"></div>`;
    const skills = CLASSES[p.cls].skills.map((id) => chk('skill:' + id, a.skills[id] !== false, SKILLS[id].name + (skillUnlocked(p, id) ? '' : ` (cấp ${SKILLS[id].unlock})`))).join('');
    return ['Auto train', `<div class="row"><button class="btn primary grow" data-act="autotoggle">${G.auto.on ? 'Tắt Auto' : 'Bật Auto tại chỗ này'}</button></div>
      <p class="muted">Auto đánh quái trong vòng tròn quanh chỗ bật. Di chuyển tay sẽ đặt lại điểm train.</p>
      <h4>Phạm vi</h4>${range('radius', a.radius, 3, 15, 1, 'Bán kính tìm quái', ' ô')}
      <h4>Skill được dùng</h4>${skills}<p class="muted">Có từ 3 quái trở lên quanh mình thì ưu tiên skill diện rộng. Skill buff tự dùng lại khi hết hạn.</p>
      <h4>Thuốc</h4>${range('hpPct', a.hpPct, 10, 80, 5, 'Uống bình máu khi máu dưới', '%')}${range('mpPct', a.mpPct, 5, 80, 5, 'Uống bình mana khi mana dưới', '%')}
      <h4>Nhặt đồ</h4>${chk('pickStone', a.pickStone, 'Đá nâng cấp')}${chk('pickPotion', a.pickPotion, 'Bình thuốc')}
      ${RARITY.map((r, i) => chk('rar:' + i, a.pickRarity[i] !== false, `<span class="r${i}">${r.name}</span>`)).join('')}
      ${chk('pickClassOnly', a.pickClassOnly, 'Chỉ nhặt vũ khí hợp class')}${chk('pickUpgrades', a.pickUpgrades !== false, 'Luôn nhặt đồ mạnh hơn đồ đang mặc')}
      <p class="muted">Vàng và Chìa khóa Bí Cảnh luôn được nhặt.</p>
      <h4>Về thành tiếp tế</h4>${chk('returnTown', a.returnTown, 'Tự về thành khi hết bình máu hoặc túi đầy')}${chk('sellNormal', a.sellNormal, 'Tự bán đồ Thường (giữ lại món mạnh nhất cho mỗi ô nếu mạnh hơn đồ đang mặc)')}
      ${range('buyHp', a.buyHp, 0, 300, 10, 'Mua đủ bình máu', ' bình')}${range('buyMp', a.buyMp, 0, 300, 10, 'Mua đủ bình mana', ' bình')}`];
  },
  maps() {
    const p = G.player;
    const rows = MAPS.filter((m) => !m.hidden).map((m) => {
      const cost = teleCost(m), here = G.map.def.id === m.id, ok = p.level >= m.min || m.safe;
      return `<div class="maprow"><div><b>${m.name}</b> <span class="muted">${m.safe ? 'An toàn, có cửa hàng và thợ rèn' : `Cấp ${m.min}–${m.max}`}</span>
        <div class="muted">${m.boss ? `Boss: ${m.boss.name} · ` : ''}${cost ? `${fmt(cost)} vàng` : 'Miễn phí'}</div></div>
        <button class="btn ${ok && !here ? 'primary' : ''}" data-act="goto" data-id="${m.id}" ${!ok || here ? 'disabled' : ''}>${here ? 'Đang ở đây' : ok ? 'Đi' : `Cần cấp ${m.min}`}</button></div>`;
    }).join('');
    return ['Dịch chuyển', riftPanelHtml() + '<h4>Bản đồ</h4>' + rows];
  },
  shop() {
    const p = G.player;
    const buy = (sid: string, ns: number[]) => `<div class="row"><span class="grow">${STACKS[sid].name} <span class="muted">${STACKS[sid].desc} · ${fmt(STACKS[sid].price)} vàng</span></span>
      ${ns.map((n) => `<button class="btn" data-act="buy" data-sid="${sid}" data-n="${n}" ${p.gold < STACKS[sid].price * n ? 'disabled' : ''}>×${n}</button>`).join('')}</div>`;
    const sell = p.bag.map((it) => `<div class="row"><span class="grow">${itemLabelHtml(it)} ${gainBadge(it)}</span><span class="goldc">${fmt(sellPrice(it))}</span>
      <button class="btn" data-act="sell" data-uid="${it.uid}">Bán</button></div>`).join('');
    const keep = keepUids();
    const normals = p.bag.filter((it) => sellableNormal(it, keep));
    return ['Cửa hàng', `<div class="row"><span class="grow muted">Bạn có</span><b class="goldc">${fmt(p.gold)} vàng</b></div>
      <h4>Mua</h4>${buy('hp', [10, 50, 100])}${buy('mp', [10, 50, 100])}${buy('st_cuong', [1, 5])}
      <h4>Bán</h4><div class="row"><button class="btn" data-act="sellnormal" ${normals.length ? '' : 'disabled'}>Bán đồ Thường, trừ món mạnh nhất cho mỗi ô (${normals.length} món, ${fmt(normals.reduce((s, it) => s + sellPrice(it), 0))} vàng)</button></div>
      ${sell || '<span class="muted">Túi trống</span>'}`];
  },
  smith() {
    const p = G.player;
    const items: { it: Item; where: string }[] = [];
    for (const s of SLOTS) if (p.equip[s]) items.push({ it: p.equip[s], where: 'Đang mặc' });
    for (const it of p.bag) if (it.kind === 'equip') items.push({ it, where: 'Trong túi' });
    const sel = items.find((x) => x.it.uid === smithSel)?.it;
    let detail = '<p class="muted">Chọn một món đồ bên dưới để nâng cấp.</p>';
    if (sel) {
      const rule = upgradeRule(sel.plus || 0);
      if (!rule) detail = `<p>${itemLabelHtml(sel)} đã đạt +15, mức tối đa.</p>`;
      else {
        const failTxt = { none: '—', minus1: 'Tụt 1 cấp', to7: 'Tụt về +7', keep: 'Giữ nguyên cấp' }[rule.fail];
        const have = rule.stones.every((s) => countStack(s) > 0);
        detail = `<div class="slot"><div>${itemLabelHtml(sel)} → <span class="plus">+${(sel.plus || 0) + 1}</span></div>
          <div class="muted">${itemStatLines(sel).slice(0, 2).join(' · ')}</div>
          <div>Cần: ${rule.stones.map((s) => `${STACKS[s].name} (có ${countStack(s)})`).join(' + ')}</div>
          <div>Tỉ lệ thành công: <b>${Math.round(rule.rate * 100)}%</b> · Khi thất bại: ${failTxt}</div>
          <div class="row"><button class="btn primary" data-act="upgrade" ${have ? '' : 'disabled'}>Nâng cấp</button></div></div>`;
      }
    }
    const list = items.map(({ it, where }) => `<button class="it ${it.uid === smithSel ? 'sel' : ''}" data-act="smithsel" data-uid="${it.uid}">${itemLabelHtml(it)}<div class="muted">${where}</div></button>`).join('');
    return ['Thợ rèn', `${detail}<h4>Đá đang có</h4><div class="muted">${['st_cuong', 'st_linh', 'st_hon', 'st_bao'].map((s) => `${STACKS[s].name}: ${countStack(s)}`).join(' · ')}</div>
      <h4>Chọn đồ</h4><div class="bag">${list || '<span class="muted">Chưa có đồ</span>'}</div>`];
  },
  system() {
    return ['Hệ thống', `<div class="row"><button class="btn primary" data-act="savenow">Lưu ngay</button><button class="btn" data-act="export">Xuất file save</button></div>
      <p class="muted">Game tự lưu mỗi 60 giây, khi lên cấp, đổi map, nâng cấp đồ và khi bạn rời trang. Đang lưu bằng: ${storageKind}.
      Hãy thỉnh thoảng xuất file save để dự phòng, vì trình duyệt có thể xóa dữ liệu web.</p>
      <div class="row"><button class="btn" data-act="toselect">Về màn chọn nhân vật</button></div>
      <h4>Điều khiển</h4><ul class="muted" style="padding-left:18px;margin:4px 0">
      <li>Điện thoại: kéo ngón tay ở nửa trái màn hình để di chuyển, chạm vào quái để đánh, giữ nút Đánh để tự đánh quái gần nhất.</li>
      <li>Máy tính: WASD hoặc phím mũi tên để đi, bấm chuột để đi tới hoặc đánh, Space để đánh, 1–4 dùng skill, Q bình máu, E bình mana, Z bật Auto, F nhặt đồ.</li></ul>
      <p class="muted">Bản ${BUILD_ID}</p>`];
  },
};
let smithSel = '';

function findItem(uid: string): { it: Item; slot?: Slot } | null {
  const p = G.player;
  for (const s of SLOTS) if (p.equip[s] && p.equip[s].uid === uid) return { it: p.equip[s], slot: s };
  const it = p.bag.find((b) => b.uid === uid);
  return it ? { it } : null;
}

function showItemModal(it: Item, equippedSlot?: Slot) {
  const p = G.player;
  const lines = itemStatLines(it).map((l) => `<li>${l}</li>`).join('');
  let head = itemLabelHtml(it), sub = '';
  if (it.kind === 'equip') {
    sub = `${SLOT_NAMES[it.slot]}${it.slot === 'weapon' ? ` · ${CLASSES[it.cls as ClassId].name}` : ''} · Cấp đồ ${it.ilvl} · <span class="r${it.rarity}">${RARITY[it.rarity].name}</span>`;
    const why = canEquip(p, it);
    if (why) sub += ` · <span class="bad">${why}</span>`; else sub += ` · Cần cấp ${reqLevel(it)}`;
  }
  let cmp = '';
  if (it.kind === 'equip' && !equippedSlot) {
    const g = itemGain(it);
    if (g !== null) cmp += `<div class="cmp">Nếu mặc: ${g > 0.002 ? `<b class="good">mạnh hơn ${Math.round(g * 1000) / 10}%</b>` : g < -0.002 ? `<span class="bad">yếu hơn ${Math.round(-g * 1000) / 10}%</span>` : 'ngang đồ đang mặc'}</div>`;
  }
  if (it.kind === 'equip' && !equippedSlot && p.equip[it.slot]) {
    const cur = p.equip[it.slot];
    const diff = (a: number, b: number, n: string) => a !== b ? `<div>${n}: <span class="${a > b ? 'good' : 'bad'}">${a > b ? '+' : ''}${fmt(a - b)}</span></div>` : '';
    cmp = `<div class="cmp muted">So với đang mặc (${itemLabelHtml(cur)}):${diff(itemAtk(it), itemAtk(cur), 'Công')}${diff(itemDef(it), itemDef(cur), 'Phòng thủ')}${diff(itemHp(it), itemHp(cur), 'Máu')}</div>`;
  }
  const btns: string[] = [];
  if (it.kind === 'equip') btns.push(equippedSlot ? '<button class="btn" data-m="unequip">Tháo</button>' : `<button class="btn primary" data-m="equip" ${canEquip(p, it) ? 'disabled' : ''}>Mặc</button>`);
  if (it.kind === 'stack' && STACKS[it.sid].cls === 'potion') btns.push('<button class="btn primary" data-m="use">Dùng</button>');
  if (!equippedSlot) btns.push('<button class="btn danger" data-m="drop">Vứt</button>');
  btns.push('<button class="btn" data-m="close">Đóng</button>');
  showModal(`<h3>${head}</h3><div class="muted">${sub}</div><ul>${lines}</ul>${cmp}<div class="row">${btns.join('')}</div>`, (act) => {
    if (act === 'equip') { const e = equipItem(it); if (e) toast(e, 'bad'); }
    else if (act === 'unequip') { const e = unequip(equippedSlot); if (e) toast(e, 'bad'); }
    else if (act === 'use') usePotion(it.sid as 'hp' | 'mp');
    else if (act === 'drop') {
      confirmModal(`Vứt ${escapeHtml(itemName(it))}?`, 'Món đồ sẽ mất hẳn, không lấy lại được.', 'Vứt', () => { removeFromBag(it); saveSoon(); renderPanel(); });
      return;
    }
    hideModal(); renderPanel();
  });
}

function handlePanelAct(act: string, el: HTMLElement) {
  const p = G.player, ds = el.dataset;
  switch (act) {
    case 'eq': { const it = p.equip[ds.slot as Slot]; if (it) showItemModal(it, ds.slot as Slot); break; }
    case 'bagitem': { const f = findItem(ds.uid); if (f) showItemModal(f.it); break; }
    case 'sort': sortBag(); renderPanel(); break;
    case 'equipbest': { const n = equipBest(); toast(n ? `Đã mặc ${n} món mạnh hơn` : 'Không có món nào mạnh hơn', n ? 'good' : ''); sortBag(); renderPanel(); break; }
    case 'addstat': {
      const n = Math.min(Number(ds.n), p.free);
      if (n > 0) { p.stats[ds.k as StatKey] += n; p.free -= n; invalidateStats(); saveSoon(); renderPanel(); }
      break;
    }
    case 'skillup': {
      const id = ds.id;
      if (p.skillPts > 0 && skillUnlocked(p, id) && (p.skills[id] || 0) < 20) { p.skills[id] = (p.skills[id] || 0) + 1; p.skillPts--; saveSoon(); renderPanel(); }
      break;
    }
    case 'autotoggle': setAuto(!G.auto.on); if (G.auto.on) closePanel(); break;
    case 'goto': {
      const m = mapById(ds.id), cost = teleCost(m);
      if (p.gold < cost) { toast('Không đủ vàng', 'bad'); break; }
      p.gold -= cost;
      if (G.auto.on) setAuto(false);
      closePanel();
      enterMap(m.id);
      toast(`Đã đến ${m.name}`);
      break;
    }
    case 'buy': {
      const sid = ds.sid, n = Number(ds.n), cost = STACKS[sid].price * n;
      if (p.gold < cost) { toast('Không đủ vàng', 'bad'); break; }
      if (!addToBag(makeStack(sid, n))) { toast('Túi đầy', 'bad'); break; }
      p.gold -= cost; saveSoon(); renderPanel();
      break;
    }
    case 'sell': {
      const f = findItem(ds.uid);
      if (!f || f.slot) break;
      const doSell = () => { p.gold += sellPrice(f.it); removeFromBag(f.it); saveSoon(); renderPanel(); };
      if (f.it.kind === 'equip' && f.it.rarity >= 2) confirmModal(`Bán ${escapeHtml(itemName(f.it))}?`, `Đồ ${RARITY[f.it.rarity].name}, giá ${fmt(sellPrice(f.it))} vàng.`, 'Bán', doSell);
      else doSell();
      break;
    }
    case 'sellnormal': {
      let g = 0;
      const keep = keepUids();
      for (const it of [...p.bag]) if (sellableNormal(it, keep)) { g += sellPrice(it); removeFromBag(it); }
      p.gold += g; toast(`Bán được ${fmt(g)} vàng`, 'gold'); saveSoon(); renderPanel();
      break;
    }
    case 'smithsel': smithSel = ds.uid; renderPanel(); break;
    case 'rift': enterRift(Number(ds.d)); break;
    case 'upgrade': {
      const f = findItem(smithSel);
      if (!f) break;
      const r = tryUpgrade(f.it);
      toast(r.msg, r.ok ? 'gold' : 'bad');
      G.fx.push({ kind: r.ok ? 'levelup' : 'ring', x: p.x, y: p.y, t: 0, life: 0.9, color: r.ok ? '#ffd84a' : '#ff5a4a', r: 40 });
      saveNow();
      renderPanel();
      break;
    }
    case 'savenow': saveNow(true); break;
    case 'export': saveNow().then(() => exportSave({ version: SAVE_VERSION, savedAt: Date.now(), player: serializePlayer(p) })); break;
    case 'toselect': exitToSelect(); break;
  }
}

function handleAutoSetting(el: HTMLInputElement) {
  const a = G.player.auto, key = el.dataset.set;
  const val = el.type === 'checkbox' ? el.checked : Number(el.value);
  if (key.startsWith('skill:')) a.skills[key.slice(6)] = val as boolean;
  else if (key.startsWith('rar:')) a.pickRarity[Number(key.slice(4))] = val as boolean;
  else (a as any)[key] = val;
  saveSoon();
  if (el.type === 'range') { const b = el.parentElement.querySelector('b'); if (b) b.textContent = b.textContent.replace(/^\d+/, String(val)); }
}

// ---------- Màn chọn nhân vật ----------
let selectSaves: (SaveData | null)[] = [];
async function showSelect() {
  G.running = false;
  $('hud').classList.add('hidden');
  closePanel();
  $('screen-select').classList.remove('hidden');
  $('screen-select').innerHTML = '<div><h1 class="logo">ĐÔI CÁNH<br>HUYỀN THOẠI</h1><p class="sub">Đang tải…</p></div>';
  selectSaves = await listSlots();
  renderSelect();
}
function renderSelect() {
  const cards = selectSaves.map((s, i) => {
    if (!s) return `<div class="slotcard"><div class="grow"><b>Ô ${i + 1}: trống</b></div>
      <button class="btn primary" data-sel="create" data-i="${i}">Tạo nhân vật</button><button class="btn" data-sel="import" data-i="${i}">Nhập save</button></div>`;
    const p = s.player;
    return `<div class="slotcard"><span class="cdot" style="background:${CLASSES[p.cls].color}"></span><div class="grow"><b>${escapeHtml(p.name)}</b>
      <div class="muted">${CLASSES[p.cls].name} · Cấp ${p.level} · ${mapById(p.mapId).name}</div></div>
      <button class="btn primary" data-sel="play" data-i="${i}">Chơi</button><button class="btn" data-sel="export" data-i="${i}">Xuất</button><button class="btn danger" data-sel="delete" data-i="${i}">Xóa</button></div>`;
  }).join('');
  $('screen-select').innerHTML = `<div><h1 class="logo">ĐÔI CÁNH<br>HUYỀN THOẠI</h1><p class="sub">Train quái · Nhặt đồ · Nâng cấp +15</p>${cards}
    <p class="muted" style="text-align:center">Dữ liệu lưu ngay trong trình duyệt này. Hãy xuất file save để chuyển sang máy khác.</p></div>`;
}
function gladiatorUnlocked(): boolean { return selectSaves.some((s) => s && s.player.level >= 150); }

function showCreate(slot: number) {
  let cls: ClassId = 'warrior';
  const glad = gladiatorUnlocked();
  const cards = () => (Object.keys(CLASSES) as ClassId[]).map((id) => {
    const c = CLASSES[id], locked = id === 'gladiator' && !glad;
    return `<button class="ccard ${id === cls ? 'sel' : ''} ${locked ? 'locked' : ''}" data-m="cls:${id}" ${locked ? 'disabled' : ''}>
      <b style="color:${c.color}">${c.name}</b><span class="muted">${c.desc}</span></button>`;
  }).join('');
  const draw = () => showModal(`<h3>Tạo nhân vật (ô ${slot + 1})</h3><input id="newname" type="text" maxlength="14" placeholder="Tên nhân vật" value="${escapeHtml(($('newname') as HTMLInputElement)?.value || '')}">
    <div class="class-cards">${cards()}</div><div class="row"><button class="btn primary" data-m="ok">Tạo</button><button class="btn" data-m="close">Hủy</button></div>`, (act) => {
    if (act.startsWith('cls:')) { cls = act.slice(4) as ClassId; draw(); return; }
    if (act === 'ok') {
      const name = (($('newname') as HTMLInputElement).value || '').trim();
      if (name.length < 2) { toast('Tên cần ít nhất 2 ký tự', 'bad'); return; }
      hideModal();
      const p = createPlayer(name, cls);
      const data: SaveData = { version: SAVE_VERSION, savedAt: Date.now(), player: p };
      writeSlot(slot, data).then(() => startGame(slot, data));
      return;
    }
    hideModal();
  });
  draw();
}

function handleSelectAct(act: string, i: number) {
  const s = selectSaves[i];
  if (act === 'create') showCreate(i);
  else if (act === 'play' && s) startGame(i, s);
  else if (act === 'export' && s) exportSave(s);
  else if (act === 'delete' && s) {
    confirmModal(`Xóa ${escapeHtml(s.player.name)}?`, `Nhân vật cấp ${s.player.level} sẽ bị xóa khỏi trình duyệt này. Không khôi phục được nếu chưa xuất file save.`, 'Xóa',
      () => { deleteSlot(i).then(showSelect); });
  } else if (act === 'import') {
    const inp = $('importfile') as HTMLInputElement;
    inp.value = '';
    inp.onchange = () => { if (inp.files && inp.files[0]) importSaveFile(inp.files[0], i, showSelect); };
    inp.click();
  }
}

function createPlayer(name: string, cls: ClassId): Player {
  const c = CLASSES[cls];
  const p: Player = {
    name, cls, level: 1, exp: 0, stats: { ...c.base }, free: 0, skillPts: 0, skills: { [c.skills[0]]: 1 },
    mapId: 'village', x: 0, y: 0, hp: 1, mp: 1, gold: 500, equip: {}, bag: [], auto: defaultAuto(cls),
    createdAt: Date.now(), playTime: 0, kills: 0, bossTimers: {},
  };
  p.equip.weapon = makeEquip('weapon', 1, 0, cls);
  p.equip.armor = makeEquip('armor', 1, 0);
  p.equip.pants = makeEquip('pants', 1, 0);
  p.bag.push(makeStack('hp', 30), makeStack('mp', 20));
  const d = computeStats(Object.assign({}, p, { buffs: {} }));
  p.hp = d.maxHp; p.mp = d.maxMp;
  const e = mapEntry(mapById('village'));
  p.x = e.x; p.y = e.y;
  return p;
}

function initRuntime(p: Player) {
  p.buffs = {}; p.cds = {}; p.facing = 1; p.anim = 0; p.atkAnim = 0; p.atkTimer = 0; p.dashT = 0; p.dead = false; p.moving = false;
  for (const id of CLASSES[p.cls].skills) if (skillUnlocked(p, id) && !p.skills[id]) p.skills[id] = 1;
}

function startGame(slot: number, data: SaveData) {
  hideModal();
  G.slot = slot;
  G.player = data.player;
  initRuntime(G.player);
  invalidateStats();
  G.auto.on = false;
  G.time = 0; G.lastSave = 0;
  $('screen-select').classList.add('hidden');
  $('hud').classList.remove('hidden');
  buildSkillButtons();
  updateAutoButton();
  const p = G.player;
  const d = D();
  if (p.hp <= 1) p.hp = d.maxHp;
  enterMap(p.mapId, p.x || undefined, p.y || undefined);
  G.running = true;
  requestPersist();
  if (p.level === 1 && p.kills === 0) {
    toast(`Chào ${p.name}! Đánh quái quanh đây để lên cấp.`, 'gold');
    setTimeout(() => toast('Giữ nút Đánh để tự đánh quái gần nhất. Nút AUTO để train tự động.'), 1500);
  }
}

async function exitToSelect() {
  setAuto(false);
  await saveNow();
  G.player = null; G.map = null; G.slot = -1;
  showSelect();
}

function initUi() {
  document.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    const open = t.closest('[data-open]') as HTMLElement;
    if (open) { openPanel(open.dataset.open); return; }
    const act = t.closest('#pbody [data-act]') as HTMLElement;
    if (act) { handlePanelAct(act.dataset.act, act); return; }
    const m = t.closest('#modalbox [data-m]') as HTMLElement;
    if (m) { if (m.dataset.m === 'close') hideModal(); else if (modalHandler) modalHandler(m.dataset.m, m); return; }
    if (t.closest('[data-rift]')) { leaveRiftAsk(); return; }
    const sel = t.closest('[data-sel]') as HTMLElement;
    if (sel) { handleSelectAct(sel.dataset.sel, Number(sel.dataset.i)); return; }
    if (t.id === 'modal') hideModal();
  });
  $('pbody').addEventListener('input', (e) => { const t = e.target as HTMLInputElement; if (t.dataset.set) handleAutoSetting(t); });
  $('pbody').addEventListener('change', (e) => { const t = e.target as HTMLInputElement; if (t.dataset.set) handleAutoSetting(t); });
  $('pclose').addEventListener('click', closePanel);
}
