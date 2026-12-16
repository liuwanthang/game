'use strict';
/* ==========================================================================
   GIAO DIỆN HTML: màn hình tiêu đề, menu, cửa hàng, tượng trăng, hộp nhận đồ
   ========================================================================== */
const lop = document.getElementById('lop');
const UI = {
  dangMo: null,        // tên màn hình đang mở
  dongDuoc: true,      // bấm Esc để đóng được không
  hangCho: [],         // các hộp thoại chờ hiện lần lượt
  theMenu: 'trangBi',
  caiDat: docCaiDat(),
};

function htmlAnToan(s) { return String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch])); }
function moLop(ten, html, dongDuoc, trongSuot) {
  UI.dangMo = ten; UI.dongDuoc = dongDuoc !== false;
  lop.innerHTML = `<div class="phu${trongSuot ? ' trongSuot' : ''}">${html}</div>`;
  nhaHetNut();
  if (G.trangThai === 'choi') G.trangThai = 'menu';
  hienDieuKhien(false);
}
function dongLop() {
  lop.innerHTML = '';
  UI.dangMo = null;
  nhaHetNut();
  if (UI.hangCho.length) { const f = UI.hangCho.shift(); f(); return; }
  if (G.trangThai === 'menu') G.trangThai = 'choi';
  hienDieuKhien(G.trangThai === 'choi');
}
function hienDieuKhien(hien) {
  document.getElementById('hudNut').classList.toggle('an', !hien);
  document.getElementById('camUng').classList.toggle('an', !(hien && laCamUng()));
}
function gan(id, f) { const el = document.getElementById(id); if (el) el.onclick = e => { e.preventDefault(); AT.khoiDong(); AT.phat('chon'); f(e); }; }

/* ---------- Màn hình tiêu đề ---------- */
UI.manTieuDe = function () {
  G.trangThai = 'tieuDe';
  hienDieuKhien(false);
  const luu = docLuu();
  UI.dangMo = 'tieuDe'; UI.dongDuoc = false;
  lop.innerHTML = `<div class="phu trongSuot"><div class="tieuDe">
    <h1>Lâu Đài Ánh Trăng</h1>
    <div class="phuDe">Hiệp sĩ nhỏ Nguyệt đi tìm 7 Mảnh Trăng</div>
    <div class="cot">
      ${luu ? `<button class="nut vang" id="tdTiep">▶ Chơi tiếp <small>(Cấp ${luu.cap} · ${luu.manh}/7 🌙)</small></button>` : ''}
      <button class="nut" id="tdMoi">✨ Chơi mới</button>
      <button class="nut phu2" id="tdHuongDan">📖 Cách chơi</button>
    </div>
  </div><div class="chuKy">Tiến trình tự lưu trên trình duyệt này</div></div>`;
  gan('tdTiep', () => { S = luu; lop.innerHTML = ''; UI.dangMo = null; tiepTuc(); hienDieuKhien(true); });
  gan('tdMoi', () => {
    if (!luu) { UI.chonDoKho(); return; }
    // hộp xác nhận tự vẽ (confirm() bị chặn trong một số khung nhúng)
    lop.innerHTML = `<div class="phu"><div class="khung nho">
      <h2>Chơi mới?</h2>
      <p>Chơi mới sẽ xoá tiến trình cũ (Cấp ${luu.cap} · ${luu.manh}/7 🌙). Bạn chắc chứ?</p>
      <div class="hangNut"><button class="nut vang" id="xnCo">Xoá và chơi mới</button><button class="nut phu2" id="xnKhong">Quay lại</button></div>
    </div></div>`;
    gan('xnCo', () => UI.chonDoKho());
    gan('xnKhong', () => UI.manTieuDe());
  });
  gan('tdHuongDan', () => UI.huongDan(() => UI.manTieuDe()));
};
UI.chonDoKho = function () {
  lop.innerHTML = `<div class="phu"><div class="khung nho">
    <h2>Chọn độ khó</h2>
    <div class="chonDoKho">
      <button class="theDoKho" data-dk="de"><b>🌱 Dễ</b><br><span class="mo">Quái đánh nhẹ hơn một nửa, máu quái ít hơn. Hợp với bé mới chơi.</span></button>
      <button class="theDoKho" data-dk="thuong"><b>⚔️ Thường</b><br><span class="mo">Đúng như thiết kế: 2 vùng đầu dễ, từ vùng 3 trở đi thử thách thật sự.</span></button>
      <button class="theDoKho" data-dk="kho"><b>🔥 Khó</b><br><span class="mo">Quái đánh đau và nhanh hơn. Dành cho anh chị và bố mẹ.</span></button>
    </div>
    <div class="hangNut"><button class="nut phu2" id="dkQuay">Quay lại</button></div>
  </div></div>`;
  lop.querySelectorAll('[data-dk]').forEach(b => b.onclick = () => { AT.khoiDong(); AT.phat('chon'); UI.cauChuyen(b.dataset.dk); });
  gan('dkQuay', () => UI.manTieuDe());
};
UI.cauChuyen = function (dk) {
  lop.innerHTML = `<div class="phu"><div class="khung nho cauChuyen">
    ${CAU_CHUYEN.map(s => `<p>${htmlAnToan(s)}</p>`).join('')}
    <div class="hangNut"><button class="nut vang" id="ccBatDau">Bước vào lâu đài ▶</button></div>
  </div></div>`;
  gan('ccBatDau', () => {
    xoaLuu();
    lop.innerHTML = ''; UI.dangMo = null;
    batDauMoi(dk);
    hienDieuKhien(true);
    G.banner = { text: VUNG[0].ten, phu: '', tg: 0, song: 2.5 };
    setTimeout(() => { if (G.trangThai === 'choi') goiY(laCamUng() ? 'Kéo cần trái để đi, nút ⬆ để nhảy, ⚔️ để đánh!' : '← → để đi, Z/Space nhảy, X đánh, ↑+X chém lên'); }, 2600);
  });
};
UI.huongDan = function (quayLai) {
  const html = `<div class="khung">
    <h2>Cách chơi</h2>
    <p>Khám phá lâu đài rộng lớn, hạ quái để lên cấp, tìm rương báu. Mỗi trùm cho bạn 1 <b>Mảnh Trăng</b> và (6 trùm đầu) một <b>năng lực mới</b> để mở những lối đi trước đó bị chặn. Gom đủ 7 Mảnh Trăng để mở <b>Điện Ánh Trăng</b>.</p>
    <h3>Máy tính</h3>
    <div class="phim">
      <kbd>← → / A D</kbd><span>Đi trái, phải</span>
      <kbd>Z / Space / J</kbd><span>Nhảy (giữ lâu nhảy cao hơn)</span>
      <kbd>X / K</kbd><span>Đánh · giữ ↑ để chém lên · trên không giữ ↓ để chém xuống (nảy lên khi trúng)</span>
      <kbd>C / L</kbd><span>Dùng phép (tốn mana) · <kbd>E</kbd> đổi phép</span>
      <kbd>Shift / O</kbd><span>Lướt (khi có Áo Choàng Gió)</span>
      <kbd>V / U</kbd><span>Đặc biệt: Hoá Sương hoặc Móc Xích</span>
      <kbd>↑ / W</kbd><span>Nói chuyện với Bà Mèo, dùng Tượng Trăng</span>
      <kbd>↓ + Nhảy</kbd><span>Xuống khỏi sàn gỗ</span>
      <kbd>Q</kbd><span>Uống thuốc · <kbd>M</kbd> bản đồ · <kbd>Esc</kbd> menu</span>
    </div>
    <h3>Điện thoại</h3>
    <p>Cần điều hướng bên trái (đẩy lên/xuống để chém lên/xuống). Nút bên phải: ⬆ Nhảy, ⚔️ Đánh, ✨ Phép, 💨 Lướt, ✦ Đặc biệt. Nên xoay ngang máy.</p>
    <h3>Mẹo</h3>
    <p>🌙 Chạm Tượng Trăng để hồi đầy máu và lưu. Bấm ↑ ở tượng để dịch chuyển tới tượng khác.<br>
    🔴 Cửa màu đỏ trên bản đồ là lối cần năng lực — nhớ quay lại sau!<br>
    🧪 Bà Mèo bán thuốc và trang bị. Quái rơi xu, quả cầu hồi máu và mana.</p>
    <div class="hangNut"><button class="nut" id="hdDong">Đã hiểu</button></div>
  </div>`;
  if (quayLai) { lop.innerHTML = `<div class="phu">${html}</div>`; gan('hdDong', quayLai); }
  else { moLop('huongDan', html); gan('hdDong', () => UI.moMenu('caiDat')); }
};

/* ---------- Menu tạm dừng ---------- */
UI.moMenu = function (the) {
  if (the) UI.theMenu = the;
  const ds = [['trangBi', '⚔️ Trang bị'], ['phep', '✨ Phép'], ['banDo', '🗺️ Bản đồ'], ['nhanVat', '🛡️ Nhân vật'], ['caiDat', '⚙️ Cài đặt']];
  moLop('menu', `<div class="khung">
    <div class="the">${ds.map(([k, t]) => `<button data-the="${k}" class="${k === UI.theMenu ? 'chon' : ''}">${t}</button>`).join('')}</div>
    <div id="noiDungMenu"></div>
    <div class="hangNut"><button class="nut vang" id="mnTiep">▶ Chơi tiếp</button></div>
  </div>`);
  lop.querySelectorAll('[data-the]').forEach(b => b.onclick = () => { AT.phat('chon'); UI.moMenu(b.dataset.the); });
  gan('mnTiep', dongLop);
  const nd = document.getElementById('noiDungMenu');
  ({ trangBi: theTrangBi, phep: thePhep, banDo: theBanDo, nhanVat: theNhanVat, caiDat: theCaiDat })[UI.theMenu](nd);
};
function moTaDo(d) {
  if (d.loai === 'vk') return `Công +${d.cong} · tầm ${d.tam}` + (d.toc !== 1 ? ` · tốc ${d.toc > 1 ? 'nhanh' : 'chậm'}` : '');
  if (d.loai === 'giap') return `Thủ +${d.thu}` + (d.mana ? ` · Mana +${d.mana}` : '');
  return d.mo;
}
function theTrangBi(nd) {
  const o = (slot, ten) => { const k = S.mac[slot]; const d = k && DO[k]; return `<div class="oDo dangMac"><div class="ct">${ten}</div><div class="ten">${d ? d.icon + ' ' + d.ten : '— trống —'}</div></div>`; };
  let h = `<div class="oMac">${o('vk', 'Vũ khí')}${o('giap', 'Áo giáp')}${o('pk1', 'Phụ kiện 1')}${o('pk2', 'Phụ kiện 2')}</div>
    <p class="mo">Bấm vào món đồ để mặc. Bấm phụ kiện đang đeo để tháo ra.</p>`;
  for (const [loai, ten] of [['vk', 'Vũ khí'], ['giap', 'Áo giáp'], ['pk', 'Phụ kiện']]) {
    const ds = Object.keys(DO).filter(k => DO[k].loai === loai);
    const co = ds.filter(k => S.do[k]).length;
    h += `<h3>${ten} (${co}/${ds.length})</h3><div class="luoiDo">`;
    for (const k of ds) {
      const d = DO[k], co1 = S.do[k];
      const mac = S.mac.vk === k || S.mac.giap === k || S.mac.pk1 === k || S.mac.pk2 === k;
      h += co1 ? `<button class="oDo${mac ? ' dangMac' : ''}" data-do="${k}"><span class="icon">${d.icon}</span><span class="ten">${d.ten}</span><div class="ct">${htmlAnToan(moTaDo(d))}</div></button>`
        : `<div class="oDo khoa"><span class="icon">❔</span><span class="ten">???</span><div class="ct">Chưa tìm thấy</div></div>`;
    }
    h += '</div>';
  }
  nd.innerHTML = h;
  nd.querySelectorAll('[data-do]').forEach(b => b.onclick = () => {
    const k = b.dataset.do, d = DO[k];
    if (d.loai === 'vk') S.mac.vk = k;
    else if (d.loai === 'giap') S.mac.giap = k;
    else if (S.mac.pk1 === k) S.mac.pk1 = null;
    else if (S.mac.pk2 === k) S.mac.pk2 = null;
    else if (!S.mac.pk1) S.mac.pk1 = k;
    else if (!S.mac.pk2) S.mac.pk2 = k;
    else { S.mac.pk2 = S.mac.pk1; S.mac.pk1 = k; }
    tinhChiSo(); luuGame(); AT.phat('chon');
    theTrangBi(nd);
  });
}
function thePhep(nd) {
  let h = '<p class="mo">Chọn phép mang theo. Bấm nút Phép (C) để dùng, tốn mana.</p><div class="luoiDo">';
  for (const k of Object.keys(PHEP)) {
    const p = PHEP[k];
    h += S.phepCo[k] ? `<button class="oDo${S.phep === k ? ' dangMac' : ''}" data-phep="${k}"><span class="icon">${p.icon}</span><span class="ten">${p.ten}</span><div class="ct">${p.mana} mana · ${htmlAnToan(p.mo)}</div></button>`
      : `<div class="oDo khoa"><span class="icon">❔</span><span class="ten">???</span><div class="ct">Chưa học</div></div>`;
  }
  nd.innerHTML = h + '</div>';
  nd.querySelectorAll('[data-phep]').forEach(b => b.onclick = () => { S.phep = b.dataset.phep; luuGame(); AT.phat('chon'); thePhep(nd); });
}
function theBanDo(nd) {
  const vung = VUNG[Math.min(G.phong.z, 7)].ten;
  const daTham = Object.keys(S.tham).length;
  nd.innerHTML = `<canvas id="bdLon"></canvas>
    <div class="chuGiai">Đang ở: <b>${vung}</b> · Đã khám phá ${daTham}/${G.tg.phong.length} phòng<br>🌙 Tượng Trăng · 🐱 Bà Mèo · 💀 Trùm · ⭐ Rương · <span style="color:#ff6a6a">▬</span> lối cần năng lực</div>`;
  requestAnimationFrame(() => { const cvs = document.getElementById('bdLon'); if (cvs) veBanDoLon(cvs); });
}
function theNhanVat(nd) {
  const tongRuong = G.tg.phong.filter(p => p.ruong).length;
  const moRuong = Object.keys(S.ruong).length;
  const gio = Math.floor(S.tg / 3600), phut = Math.floor(S.tg / 60) % 60;
  let h = `<div class="chiSo">
    <span>Cấp: <b>${S.cap}</b></span><span>Kinh nghiệm: <b>${S.xp}/${CB.XP_CAP(S.cap)}</b></span>
    <span>Máu: <b>${Math.ceil(S.mau)}/${CS.mauMax}</b></span><span>Mana: <b>${Math.floor(S.mana)}/${CS.manaMax}</b></span>
    <span>Công: <b>${Math.round(CS.cong)}</b></span><span>Thủ: <b>${Math.round(CS.thu)}</b></span>
    <span>Xu: <b>${S.xu}</b></span><span>Thuốc: <b>${S.thuoc}/${CB.THUOC_TOI_DA}</b></span>
    <span>Mảnh Trăng: <b>${S.manh}/7</b></span><span>Trùm đã hạ: <b>${S.trum.filter(Boolean).length}/8</b></span>
    <span>Bình Sinh Lực: <b>${S.binhMau}/12</b></span><span>Bình Ma Lực: <b>${S.binhMana}/8</b></span>
    <span>Rương đã mở: <b>${moRuong}/${tongRuong}</b></span><span>Quái đã hạ: <b>${S.giet}</b></span>
    <span>Thời gian chơi: <b>${gio} giờ ${phut} phút</b></span><span>Độ khó: <b>${doKho().ten}</b></span>
  </div><h3>Năng lực</h3><div class="luoiDo">`;
  for (const k of THU_TU_KHA_NANG) {
    const n = KHA_NANG[k];
    h += S.kn[k] ? `<div class="oDo dangMac"><span class="icon">${n.icon}</span><span class="ten">${n.ten} — ${n.viec}</span><div class="ct">${htmlAnToan(n.mo)}</div></div>`
      : `<div class="oDo khoa"><span class="icon">❔</span><span class="ten">???</span><div class="ct">Hạ trùm để nhận</div></div>`;
  }
  nd.innerHTML = h + '</div>';
}
function theCaiDat(nd) {
  const cd = UI.caiDat;
  nd.innerHTML = `
    <div class="bat"><span>🎵 Nhạc nền</span><button class="nut phu2" id="cdNhac">${cd.nhac ? 'Bật' : 'Tắt'}</button></div>
    <div class="bat"><span>🔊 Âm thanh</span><button class="nut phu2" id="cdAm">${cd.amThanh ? 'Bật' : 'Tắt'}</button></div>
    <div class="bat"><span>📱 Nút cảm ứng</span><button class="nut phu2" id="cdNut">${cd.hienNut === 'bat' ? 'Luôn hiện' : cd.hienNut === 'tat' ? 'Ẩn' : 'Tự động'}</button></div>
    <div class="hangNut">
      <button class="nut phu2" id="cdHD">📖 Cách chơi</button>
      <button class="nut phu2" id="cdThoat">🏠 Về màn hình chính</button>
    </div>`;
  gan('cdNhac', () => { cd.nhac = !cd.nhac; apDungCaiDat(); theCaiDat(nd); });
  gan('cdAm', () => { cd.amThanh = !cd.amThanh; apDungCaiDat(); theCaiDat(nd); });
  gan('cdNut', () => { cd.hienNut = cd.hienNut === 'tuDong' ? 'bat' : cd.hienNut === 'bat' ? 'tat' : 'tuDong'; apDungCaiDat(); theCaiDat(nd); });
  gan('cdHD', () => UI.huongDan());
  gan('cdThoat', () => { luuGame(); lop.innerHTML = ''; G.phong = null; UI.manTieuDe(); });
}
function apDungCaiDat() {
  luuCaiDat(UI.caiDat);
  AT.datBat(UI.caiDat.nhac, UI.caiDat.amThanh);
}

/* ---------- Tượng Trăng ---------- */
UI.moTuong = function () {
  const ds = Object.keys(S.tuongThay).map(Number).filter(id => id !== G.phong.id && G.tg.phong[id]);
  ds.sort((a, b) => G.tg.phong[a].z - G.tg.phong[b].z || a - b);
  const dem = {};
  const nut = ds.map(id => { const p = G.tg.phong[id]; dem[p.z] = (dem[p.z] || 0) + 1; return `<button class="nut phu2" data-tuong="${id}">🌙 ${VUNG[Math.min(p.z, 7)].ten} ${dem[p.z]}${p.cua.some(c => G.tg.phong[c.toi].loai === 'trum') ? ' (trước trùm)' : ''}</button>`; }).join('');
  moLop('tuong', `<div class="khung nho">
    <h2>🌙 Tượng Trăng</h2>
    <p>Máu và mana đã hồi đầy. Tiến trình đã được lưu.</p>
    ${ds.length ? `<h3>Dịch chuyển tới tượng khác</h3><div class="dsTuong">${nut}</div>` : '<p class="mo">Tìm thêm Tượng Trăng để có thể dịch chuyển qua lại.</p>'}
    <div class="hangNut"><button class="nut vang" id="tgDong">Đóng</button></div>
  </div>`);
  gan('tgDong', dongLop);
  lop.querySelectorAll('[data-tuong]').forEach(b => b.onclick = () => { AT.phat('chon'); dongLop(); dichChuyenToi(Number(b.dataset.tuong)); });
};

/* ---------- Cửa hàng Bà Mèo ---------- */
UI.moCuaHang = function (i) {
  const ch = CUA_HANG[i];
  const gia = h => h.k === 'thuoc' ? CB.GIA_THUOC[i] : h.gia;
  const daCo = h => h.k === 'thuoc' ? S.thuoc >= CB.THUOC_TOI_DA : h.k.startsWith('p:') ? S.phepCo[h.k.slice(2)] : S.do[h.k];
  const ve = () => {
    moLop('cuaHang', `<div class="khung nho">
      <h2>🐱 Bà Mèo Buôn</h2>
      <p class="mo">"Meo~ Hàng tốt giá phải chăng đây cháu ơi!"</p>
      <p>Bạn có: <b style="color:#ffd25a">💰 ${S.xu} xu</b> · 🧪 ${S.thuoc}/${CB.THUOC_TOI_DA}</p>
      ${ch.hang.map((h, j) => `<div class="hang"><span style="text-align:left">${iconVatPham(h.k)} <b>${tenVatPham(h.k)}</b><br><span class="mo">${htmlAnToan(h.k === 'thuoc' ? 'Hồi 50% máu (phím Q)' : h.k.startsWith('p:') ? PHEP[h.k.slice(2)].mo : moTaDo(DO[h.k]))}</span></span>
        ${daCo(h) ? `<button class="nut phu2" disabled>${h.k === 'thuoc' ? 'Đầy' : 'Đã có'}</button>` : `<button class="nut" data-mua="${j}" ${S.xu < gia(h) ? 'disabled' : ''}>💰 ${gia(h)}</button>`}</div>`).join('')}
      <div class="hangNut"><button class="nut vang" id="chDong">Tạm biệt</button></div>
    </div>`);
    gan('chDong', dongLop);
    lop.querySelectorAll('[data-mua]').forEach(b => b.onclick = () => {
      const h = ch.hang[Number(b.dataset.mua)];
      if (S.xu < gia(h)) return;
      S.xu -= gia(h);
      nhanVatPham(h.k, G.phong.z);
      AT.phat('mua'); luuGame(); ve();
    });
  };
  ve();
};

/* ---------- Hộp nhận đồ, phần thưởng trùm ---------- */
UI.hienNhanDo = function (k, moTa, tieuDe) {
  const hien = () => {
    moLop('nhanDo', `<div class="khung nho">
      <h2>${htmlAnToan(tieuDe || 'Bạn nhận được')}</h2>
      <div class="iconTo">${iconVatPham(k)}</div>
      <h3 style="text-align:center;color:#ffe66a">${htmlAnToan(tenVatPham(k))}</h3>
      <p>${htmlAnToan(moTa || '')}</p>
      <div class="hangNut"><button class="nut vang" id="ndOk">Tuyệt! ▶</button></div>
    </div>`);
    gan('ndOk', dongLop);
  };
  if (UI.dangMo) UI.hangCho.push(hien); else hien();
};
UI.hienPhanThuong = function (qua, tenTrum) {
  qua.forEach((q, i) => UI.hienNhanDo(q.k, q.mo, i === 0 ? 'Đã hạ ' + tenTrum + '!' : 'Bạn nhận được'));
};

/* ---------- Gục ngã, kết thúc ---------- */
UI.hienChet = function () {
  moLop('chet', `<div class="khung nho">
    <h2>Nguyệt đã gục ngã…</h2>
    <p>Đừng lo! Bạn sẽ tỉnh dậy ở Tượng Trăng gần nhất với đầy đủ đồ đạc, cấp độ và xu.</p>
    <p class="mo">Mẹo: lên thêm vài cấp, mua thuốc ở Bà Mèo hoặc thay trang bị tốt hơn rồi quay lại nhé.</p>
    <div class="hangNut"><button class="nut vang" id="chHoiSinh">🌙 Hồi sinh</button></div>
  </div>`, false);
  gan('chHoiSinh', () => { lop.innerHTML = ''; UI.dangMo = null; hoiSinh(); hienDieuKhien(true); });
};
UI.ketThuc = function () {
  const gio = Math.floor(S.tg / 3600), phut = Math.floor(S.tg / 60) % 60;
  const tongRuong = G.tg.phong.filter(p => p.ruong).length;
  moLop('ketThuc', `<div class="khung nho cauChuyen">
    <h2>🌕 Mặt Trăng đã trở lại!</h2>
    <p>Vua Bóng Đêm tan biến. 7 Mảnh Trăng ghép lại, ánh trăng dịu dàng phủ khắp lâu đài.</p>
    <p>Hiệp sĩ Nguyệt đã trở thành người hùng của Đêm Trung Thu!</p>
    <p class="mo">Thời gian: ${gio} giờ ${phut} phút · Cấp ${S.cap} · Rương ${Object.keys(S.ruong).length}/${tongRuong} · Khám phá ${Object.keys(S.tham).length}/${G.tg.phong.length} phòng · Gục ngã ${S.chet} lần</p>
    <div class="hangNut">
      <button class="nut vang" id="ktTiep">Tiếp tục khám phá</button>
      <button class="nut phu2" id="ktVe">🏠 Màn hình chính</button>
    </div>
  </div>`, false);
  gan('ktTiep', () => { dongLop(); hoiSinh(); hienDieuKhien(true); });
  gan('ktVe', () => { lop.innerHTML = ''; G.phong = null; UI.manTieuDe(); });
};

// Phím tắt khi đang mở hộp thoại
function khiBamNut(h) {
  if (!UI.dangMo || UI.dangMo === 'tieuDe') return;
  if (h === 'menu' && UI.dongDuoc) { dongLop(); return; }
  if (UI.dangMo === 'nhanDo' && (h === 'nhay' || h === 'danh')) { setTimeout(dongLop, 0); return; }
  if (UI.dangMo === 'menu' && h === 'banDo') { if (UI.theMenu === 'banDo') dongLop(); else UI.moMenu('banDo'); }
}
