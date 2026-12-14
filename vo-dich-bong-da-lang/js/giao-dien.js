/* =====================================================================
 * GIAO DIỆN HTML: màn hình chính, tạo đội, trụ sở (trận đấu, bảng xếp
 * hạng, đội hình, chuyển nhượng, luyện tập, cơ sở, nhiệm vụ), các
 * bảng nghỉ giữa hiệp, tạm dừng, kết quả, kết thúc mùa, cài đặt.
 * ===================================================================== */
(function (VD) {
  'use strict';
  const CB = VD.CAN_BANG;
  const UI = {};
  VD.UI = UI;
  const G = () => VD.Game;
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  UI.esc = esc;
  const so = (n) => Math.round(n).toLocaleString('vi-VN');

  function hien(html, lop) {
    const ui = $('#ui');
    ui.className = lop || '';
    ui.innerHTML = html;
    ui.scrollTop = 0;
  }
  UI.an = () => { $('#ui').className = 'an'; $('#ui').innerHTML = ''; };

  UI.toast = function (chu, loai) {
    const el = document.createElement('div');
    el.className = 'toast ' + (loai || '');
    el.textContent = chu;
    $('#toasts').appendChild(el);
    setTimeout(() => el.classList.add('di'), 2200);
    setTimeout(() => el.remove(), 2700);
  };

  /* ---------- Huy hiệu đội ---------- */
  function huyHieu(ten, mau, phu, co) {
    co = co || 34;
    const chu = esc(ten.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase());
    return `<span class="huy" style="width:${co}px;height:${co}px;background:${mau};color:${phu};border-color:${phu};font-size:${co * 0.38}px">${chu}</span>`;
  }
  UI.huyHieu = huyHieu;

  function vtTag(vt) { const v = VD.VI_TRI[vt]; return `<span class="vt" style="background:${v.mau}">${v.ngan}</span>`; }
  function thanhChiSo(c) {
    return '<div class="cs">' + VD.CAC_CHI_SO.map((k) => {
      const v = c.cs[k];
      const m = v >= 75 ? '#34c759' : v >= 55 ? '#9fe870' : v >= 40 ? '#ffcc00' : '#ff8a5c';
      return `<span title="${VD.TEN_CHI_SO[k]}"><i>${VD.TEN_CHI_SO[k].slice(0, 3)}</i><b style="color:${m}">${v}</b></span>`;
    }).join('') + '</div>';
  }
  function mucAI(s) {
    if (s < 0.2) return ['Rất dễ', '#34c759'];
    if (s < 0.5) return ['Vừa sức', '#9fe870'];
    if (s < 0.7) return ['Mạnh', '#ffcc00'];
    if (s < 0.88) return ['Rất mạnh', '#ff8a5c'];
    return ['Cực mạnh', '#ff3b30'];
  }

  /* ================= MÀN HÌNH CHÍNH ================= */
  UI.manChinh = function () {
    const g = G();
    const coSN = !!g.sn;
    hien(`
      <div class="man-chinh">
        <div class="logo">
          <div class="bong-logo">⚽</div>
          <h1>Vô Địch<br><span>Bóng Đá Làng</span></h1>
          <p>Bóng đá 7 người · góc nhìn truyền hình · từ sân làng tới SVĐ Quốc Gia</p>
        </div>
        <div class="nut-doc">
          ${coSN ? `<button class="nut chinh" data-act="tiepTuc">▶ Tiếp tục sự nghiệp<small>${esc(g.sn.tenDoi)} · Mùa ${g.sn.mua} · ${VD.GIAI[g.sn.hang].ten}</small></button>` : ''}
          <button class="nut ${coSN ? '' : 'chinh'}" data-act="moTaoMoi">${coSN ? '✨ Sự nghiệp mới' : '▶ Bắt đầu sự nghiệp'}</button>
          <button class="nut" data-act="huongDan">❓ Cách chơi</button>
          <button class="nut" data-act="caiDat">⚙️ Cài đặt</button>
        </div>
        <p class="chan">Tiến trình tự lưu trên máy này</p>
      </div>`, 'phu-nen');
  };

  /* ================= TẠO ĐỘI ================= */
  UI.taoMoi = function () {
    const g = G();
    const ao = g.taoAo || 0, kho = g.taoKho || 'thuong';
    hien(`
      <div class="hop hop-giua">
        <h2>Lập đội bóng của làng</h2>
        ${g.sn ? '<p class="canh-bao">⚠️ Sự nghiệp cũ sẽ bị thay thế.</p>' : ''}
        <label class="nhan">Tên đội</label>
        <input id="ten-doi" maxlength="18" value="${esc(g.taoTen || 'Làng Đông')}" autocomplete="off">
        <label class="nhan">Màu áo</label>
        <div class="luoi-ao">${VD.AO_DAU.map((a, i) => `
          <button class="ao ${i === ao ? 'chon' : ''}" data-act="chonAo" data-i="${i}" title="${a.ten}">
            <svg viewBox="0 0 40 40"><path d="M12 6 L4 12 L8 19 L12 16 L12 34 L28 34 L28 16 L32 19 L36 12 L28 6 L24 9 L16 9 Z" fill="${a.mau}" stroke="${a.phu}" stroke-width="2"/></svg>
          </button>`).join('')}</div>
        <label class="nhan">Mức khó</label>
        <div class="chon-ngang">${['de', 'thuong', 'kho'].map((k) => `<button class="chip ${k === kho ? 'chon' : ''}" data-act="chonKho" data-k="${k}">${CB.DO_KHO[k].ten}</button>`).join('')}</div>
        <p class="goi-y">${kho === 'de' ? 'Đối thủ hiền hơn, cầu thủ của bạn chạy nhanh hơn một chút — hợp cho trẻ em.' : kho === 'kho' ? 'Đối thủ khôn và nhanh ngay từ đầu — dành cho người đã quen tay.' : 'Mười phút đầu dễ để làm quen, sau đó đối thủ mạnh dần rõ rệt.'} Có thể đổi trong Cài đặt.</p>
        <div class="hang-nut">
          <button class="nut" data-act="veChinh">Quay lại</button>
          <button class="nut chinh" data-act="lapDoi">Lập đội ⚽</button>
        </div>
      </div>`, 'phu-nen');
    const inp = $('#ten-doi');
    inp.addEventListener('input', () => { g.taoTen = inp.value; });
  };

  /* ================= TRỤ SỞ ================= */
  const TAB = [['tran', '⚽', 'Trận đấu'], ['bxh', '🏆', 'Xếp hạng'], ['doi', '👕', 'Đội hình'], ['cho', '💰', 'Chuyển nhượng'], ['tap', '🏋️', 'Luyện tập'], ['coso', '🏟️', 'Cơ sở'], ['nv', '🎯', 'Nhiệm vụ']];

  UI.truSo = function (tab) {
    const g = G(); const sn = g.sn;
    g.tab = tab || g.tab || 'tran';
    const nv = VD.soNhiemVuChoNhan(sn);
    const nguoi = VD.layDoi(sn, 'nguoi');
    let noiDung = '';
    switch (g.tab) {
      case 'tran': noiDung = tabTran(sn); break;
      case 'bxh': noiDung = tabBxh(sn); break;
      case 'doi': noiDung = tabDoi(sn); break;
      case 'cho': noiDung = tabCho(sn); break;
      case 'tap': noiDung = tabTap(sn); break;
      case 'coso': noiDung = tabCoSo(sn); break;
      case 'nv': noiDung = tabNv(sn); break;
    }
    hien(`
      <div class="tru-so">
        <header class="dau">
          <div class="doi-ten">${huyHieu(sn.tenDoi, sn.mau, sn.phu, 38)}
            <div><b>${esc(sn.tenDoi)}</b><small>Mùa ${sn.mua} · ${VD.GIAI[sn.hang].ten} · Sức mạnh ${nguoi.diem}</small></div></div>
          <div class="vi">
            <span class="tien" title="Tiền">💰 ${so(sn.tien)}</span>
            <span class="tien" title="Điểm tập">🏋️ ${sn.diemTap}</span>
            <button class="nut-nho" data-act="caiDat" title="Cài đặt">⚙️</button>
            <button class="nut-nho" data-act="veChinh" title="Màn hình chính">🏠</button>
          </div>
        </header>
        <nav class="tabs">${TAB.map(([k, ic, ten]) => `<button class="${g.tab === k ? 'chon' : ''}" data-act="tab" data-k="${k}">${ic}<span>${ten}</span>${k === 'nv' && nv ? `<em>${nv}</em>` : ''}</button>`).join('')}</nav>
        <main class="than">${noiDung}</main>
      </div>`, 'tru-so-nen');
  };

  function tabTran(sn) {
    const tr = VD.tranTiepTheo(sn);
    if (!tr) {
      return `<div class="the the-lon"><h3>Mùa ${sn.mua} đã kết thúc</h3>
        <p>Xem kết quả, thưởng cuối mùa và lên/xuống hạng.</p>
        <button class="nut chinh" data-act="ketThucMua">Tổng kết mùa giải ➜</button></div>`;
    }
    const nguoi = VD.layDoi(sn, 'nguoi'), dt = VD.layDoi(sn, tr.doiThu);
    const s = VD.tinhSucManhAI(sn, tr);
    const [mucTen, mucMau] = mucAI(s);
    const nha = tr.nha;
    const A = nha ? nguoi : dt, B = nha ? dt : nguoi;
    const bang = VD.bangXepHang(sn);
    const viTri = bang.findIndex((r) => r.id === 'nguoi') + 1;
    const ketQuaGan = (sn.ganDay || []).slice(0, 5);
    return `
      <div class="the the-lon tran-toi">
        <div class="giai-ten">${tr.loai === 'cup' ? '🏆 ' : ''}${esc(tr.ten)}</div>
        <div class="doi-dau">
          <div class="ben">${huyHieu(A.ten, A.mau, A.phu, 56)}<b>${esc(A.ten)}</b><small>Sức mạnh ${A.diem}</small></div>
          <div class="vs">VS</div>
          <div class="ben">${huyHieu(B.ten, B.mau, B.phu, 56)}<b>${esc(B.ten)}</b><small>Sức mạnh ${B.diem}</small></div>
        </div>
        <div class="thong-tin">🏟️ ${VD.SAN[tr.san].ten} · Đối thủ: <b style="color:${mucMau}">${mucTen}</b></div>
        ${tr.loai === 'lamQuen' ? '<p class="goi-y">Trận giao hữu để làm quen cách điều khiển. Có hướng dẫn ngay trên sân.</p>' : ''}
        ${dsThuThach(sn, tr)}
        <div class="hang-nut">
          <button class="nut chinh to" data-act="daTran">⚽ Vào sân</button>
          ${tr.loai !== 'lamQuen' ? `<button class="nut" data-act="moPhong">⏩ Mô phỏng nhanh<small>nhận ${Math.round(CB.HE_SO_MO_PHONG * 100)}% thưởng</small></button>` : ''}
        </div>
      </div>
      <div class="hai-cot">
        <div class="the">
          <h4>📊 ${VD.GIAI[sn.hang].ten}</h4>
          <p>Đang đứng thứ <b>${viTri}</b>/8 · ${sn.bxh.nguoi.diem} điểm sau ${sn.bxh.nguoi.tran} trận</p>
          <p class="nho">${sn.hang < 3 ? 'Top 2 được lên hạng' : 'Vô địch để đoạt cúp Quốc gia'}${sn.hang > 0 ? ' · 2 đội cuối xuống hạng' : ''}</p>
          <p class="nho">Cúp: ${sn.cup.biLoai ? 'đã bị loại' : sn.cup.voDich === 'nguoi' ? '🏆 vô địch!' : 'còn thi đấu (' + VD.TEN_VONG_CUP[Math.min(2, sn.cup.vong)] + ')'}</p>
          ${ketQuaGan.length ? '<div class="phong-do">' + ketQuaGan.map((k) => `<span class="${k.a > k.b ? 'th' : k.a === k.b ? 'ho' : 'tu'}" title="${esc(k.doi)}">${k.a}-${k.b}</span>`).join('') + '</div>' : ''}
        </div>
        <div class="the">
          <h4>📰 Tin tức</h4>
          ${sn.tinTuc.length ? '<ul class="tin">' + sn.tinTuc.slice(0, 5).map((x) => `<li>${esc(x)}</li>`).join('') + '</ul>' : '<p class="nho">Chưa có tin gì. Ra sân thôi!</p>'}
          <button class="nut-nho rong" data-act="giaoHuu">🤝 Đá giao hữu (không tính điểm)</button>
        </div>
      </div>`;
  }

  function dsThuThach(sn, tr, ketQua) {
    const ds = ketQua || VD.thuThachTran(sn, tr).map((id) => ({ id, ten: VD.THU_THACH[id].ten }));
    if (!ds.length) return '';
    const moi = VD.thuongThuThach(sn, tr);
    return `<div class="thu-thach"><b>🎯 Thử thách trận</b> <small>+${moi} xu mỗi mục, đủ 3 mục thưởng thêm 50% · chỉ tính khi tự đá</small>
      <ul>${ds.map((x) => `<li class="${x.dat === true ? 'dat' : x.dat === false ? 'truot' : ''}">${x.dat === true ? '✔' : x.dat === false ? '✘' : '○'} ${esc(x.ten)}</li>`).join('')}</ul></div>`;
  }
  UI.dsThuThach = dsThuThach;

  function tabBxh(sn) {
    const bang = VD.bangXepHang(sn);
    const rows = bang.map((r, i) => {
      const lop = (r.id === 'nguoi' ? 'toi ' : '') + (sn.hang < 3 && i < 2 ? 'len' : sn.hang > 0 && i >= 6 ? 'xuong' : '');
      const d = VD.layDoi(sn, r.id);
      return `<tr class="${lop}"><td>${i + 1}</td><td class="ten">${huyHieu(d.ten, d.mau, d.phu, 20)} ${esc(r.ten)}</td><td>${r.tran}</td><td>${r.thang}</td><td>${r.hoa}</td><td>${r.thua}</td><td>${r.bt - r.bb > 0 ? '+' : ''}${r.bt - r.bb}</td><td><b>${r.diem}</b></td></tr>`;
    }).join('');
    const cup = sn.cup.ketQua.slice(-7).map((k) => {
      const x = VD.layDoi(sn, k.x).ten, y = VD.layDoi(sn, k.y).ten;
      return `<li><small>${VD.TEN_VONG_CUP[k.vong]}</small> ${esc(x)} <b>${k.a}-${k.b}</b>${k.pen ? ` <small>(pen ${k.pen[0]}-${k.pen[1]})</small>` : ''} ${esc(y)}</li>`;
    }).join('');
    const lichSu = sn.lichSu.slice(-6).reverse().map((l) => `<li>Mùa ${l.mua}: ${VD.GIAI[l.hang].ten} — hạng ${l.viTri}${l.cup ? ' · 🏆 Cúp' : ''}</li>`).join('');
    return `
      <div class="the"><h4>${VD.GIAI[sn.hang].ten} — Mùa ${sn.mua}</h4>
        <table class="bxh"><thead><tr><th>#</th><th class="ten">Đội</th><th>Tr</th><th>T</th><th>H</th><th>B</th><th>HS</th><th>Đ</th></tr></thead><tbody>${rows}</tbody></table>
        <p class="nho"><span class="o len"></span> lên hạng ${sn.hang > 0 ? '<span class="o xuong"></span> xuống hạng' : ''}</p>
      </div>
      <div class="hai-cot">
        <div class="the"><h4>🏆 ${VD.TEN_CUP}</h4>${cup ? '<ul class="tin">' + cup + '</ul>' : '<p class="nho">Tứ kết diễn ra sau vòng 4.</p>'}</div>
        <div class="the"><h4>📜 Lịch sử</h4>${lichSu ? '<ul class="tin">' + lichSu + '</ul>' : '<p class="nho">Mùa đầu tiên của đội.</p>'}
          <p class="nho">Tổng: ${sn.tk.tran} trận · ${sn.tk.thang} thắng · ${sn.tk.banThang} bàn</p></div>
      </div>`;
  }

  function dongCauThu(c, opt) {
    const ovr = VD.chiSoTong(c);
    return `<div class="ct ${opt.lop || ''}" ${opt.act ? `data-act="${opt.act}" data-id="${c.id}"` : ''}>
      <span class="so-ao">${c.so || ''}</span>${vtTag(c.vt)}
      <div class="ct-ten"><b>${esc(c.ten)}</b><small>${c.tuoi} tuổi · tiềm năng ${c.tiemNang}${c.tkMua && c.tkMua.tran && G().sn && c.tkMua.mua === G().sn.mua ? ` · mùa này: ${c.tkMua.tran} trận, ${c.tkMua.ban} ⚽, ${c.tkMua.kt} 🅰️, điểm ${(c.tkMua.diem / c.tkMua.tran).toFixed(1)}` : ''}</small></div>
      <span class="ovr">${ovr}</span>
      ${thanhChiSo(c)}
      ${opt.phai || ''}
    </div>`;
  }

  function tabDoi(sn) {
    const g = G(); const dn = sn.doiNguoi;
    const sd = VD.SO_DO[dn.soDo];
    const chinh = dn.doiHinh.map((id) => dn.cauThu.find((c) => c.id === id));
    const duBi = dn.cauThu.filter((c) => !dn.doiHinh.includes(c.id));
    // sơ đồ sân nhìn từ trên
    const o = sd.o.map(([fx, fy], i) => {
      const c = chinh[i];
      const lech = c && c.vt !== sd.vt[i];
      return `<button class="o-san ${g.chonCT === (c && c.id) ? 'chon' : ''}" style="left:${8 + fx * 84}%;top:${92 - fy * 84}%" data-act="chonCT" data-id="${c ? c.id : ''}">
        <span class="tron" style="background:${i === 0 ? '#2ecc71' : sn.mau};color:${i === 0 ? '#111' : sn.phu}">${c ? c.so : '?'}</span>
        <small>${sd.vt[i] === 'TD' ? 'TĐ' : sd.vt[i]}${lech ? ' ⚠️' : ''}</small><em>${c ? esc(c.ten.split(' ').slice(-1)[0]) : ''}</em></button>`;
    }).join('');
    return `
      <div class="the">
        <h4>Sơ đồ chiến thuật</h4>
        <div class="chon-ngang">${Object.keys(VD.SO_DO).map((k) => {
          const s = VD.SO_DO[k]; const khoa = s.hangMo && sn.hang < s.hangMo;
          return `<button class="chip ${dn.soDo === k ? 'chon' : ''} ${khoa ? 'khoa' : ''}" data-act="soDo" data-k="${k}" title="${s.moTa}">${khoa ? '🔒 ' : ''}${s.ten}</button>`;
        }).join('')}</div>
        <p class="goi-y">Bấm một cầu thủ rồi bấm người khác (trên sân hoặc dự bị) để đổi chỗ. ⚠️ = đá trái sở trường (vẫn đá được).</p>
        <div class="san-nho">${o}<div class="vach-giua"></div></div>
        <button class="nut-nho" data-act="tuXep">✨ Tự xếp đội hình mạnh nhất</button>
      </div>
      <div class="the"><h4>Đá chính</h4>${chinh.map((c) => dongCauThu(c, { act: 'chonCT', lop: g.chonCT === c.id ? 'chon' : '' })).join('')}</div>
      <div class="the"><h4>Dự bị (${duBi.length})</h4>${duBi.length ? duBi.map((c) => dongCauThu(c, { act: 'chonCT', lop: g.chonCT === c.id ? 'chon' : '' })).join('') : '<p class="nho">Chưa có dự bị. Mua thêm ở Chuyển nhượng.</p>'}</div>`;
  }

  function tabCho(sn) {
    const g = G();
    const ds = sn.cho.slice().sort((a, b) => VD.chiSoTong(b) - VD.chiSoTong(a));
    const doi = sn.doiNguoi.cauThu.slice().sort((a, b) => VD.chiSoTong(b) - VD.chiSoTong(a));
    return `
      <div class="the"><h4>Chợ cầu thủ <small>(${sn.doiNguoi.cauThu.length}/${CB.SO_CAU_THU_TOI_DA} người · làm mới sau mỗi 4 vòng)</small></h4>
        ${ds.length ? ds.map((c) => {
          const gia = VD.giaCauThu(c);
          return dongCauThu(c, { phai: `<button class="mua ${sn.tien < gia ? 'thieu' : ''}" data-act="mua" data-id="${c.id}">Mua<br><b>${so(gia)}</b></button>` });
        }).join('') : '<p class="nho">Chợ tạm hết người.</p>'}
      </div>
      <div class="the"><h4>Bán cầu thủ <small>(nhận ${Math.round(CB.HE_SO_BAN * 100)}% giá)</small></h4>
        ${doi.map((c) => {
          const gia = Math.round(VD.giaCauThu(c) * CB.HE_SO_BAN);
          const xn = g.xacNhanBan === c.id;
          return dongCauThu(c, { phai: `<button class="ban ${xn ? 'xn' : ''}" data-act="ban" data-id="${c.id}">${xn ? 'Chắc chắn?' : 'Bán'}<br><b>${so(gia)}</b></button>` });
        }).join('')}
      </div>`;
  }

  function tabTap(sn) {
    const g = G();
    const gia = VD.giaLuyenTap(sn);
    const ds = sn.doiNguoi.cauThu.slice().sort((a, b) => (sn.doiNguoi.doiHinh.includes(b.id) - sn.doiNguoi.doiHinh.includes(a.id)) || VD.chiSoTong(b) - VD.chiSoTong(a));
    const chon = ds.find((c) => c.id === g.tapCT) || ds[0];
    g.tapCT = chon.id;
    const daMax = VD.chiSoTong(chon) >= chon.tiemNang;
    return `
      <div class="the">
        <h4>Luyện tập</h4>
        <p>Mỗi buổi: <b>${CB.LUYEN_TAP_DIEM}</b> điểm tập 🏋️ + <b>${so(gia)}</b> xu → tăng 1–3 điểm một chỉ số (không vượt tiềm năng). Điểm tập có được sau mỗi trận.</p>
        <div class="tap-chon">
          ${dongCauThu(chon, { lop: 'chon' })}
          <div class="tap-nut">${VD.CAC_CHI_SO.map((k) => `<button class="nut-cs" data-act="tap" data-k="${k}" ${daMax ? 'disabled' : ''}>${VD.TEN_CHI_SO[k]}<b>${chon.cs[k]}</b><span>+</span></button>`).join('')}</div>
          ${daMax ? '<p class="canh-bao">Cầu thủ này đã đạt tiềm năng tối đa.</p>' : ''}
        </div>
      </div>
      <div class="the"><h4>Chọn cầu thủ</h4>${ds.map((c) => dongCauThu(c, { act: 'chonTap', lop: c.id === chon.id ? 'chon' : '' })).join('')}</div>`;
  }

  function tabCoSo(sn) {
    return '<div class="luoi-co-so">' + Object.keys(VD.CO_SO).map((k) => {
      const cs = VD.CO_SO[k]; const cap = sn.coSo[k]; const gia = VD.giaNangCap(sn, k);
      let hieuQua = '';
      if (k === 'khanDai') hieuQua = `+${Math.round(cap * CB.KHAN_DAI_THUONG * 100)}% tiền thưởng`;
      if (k === 'yTe') hieuQua = `+${Math.round(cap * CB.Y_TE_HOI_THE_LUC * 100)}% hồi thể lực`;
      if (k === 'sanTap') hieuQua = `-${Math.round(cap * CB.SAN_TAP_TIET_KIEM * 100)}% phí tập${cap >= 3 ? ', +1 điểm/buổi' : ''}`;
      return `<div class="the co-so">
        <div class="icon">${cs.icon}</div><h4>${cs.ten}</h4>
        <div class="cap">${[0, 1, 2, 3, 4].map((i) => `<i class="${i < cap ? 'co' : ''}"></i>`).join('')}</div>
        <p class="nho">${cs.moTa}</p><p><b>${hieuQua}</b></p>
        ${gia == null ? '<p class="xong">Đã tối đa</p>' : `<button class="nut ${sn.tien < gia ? 'thieu' : 'chinh'}" data-act="nangCap" data-k="${k}">Nâng cấp · ${so(gia)} xu</button>`}
      </div>`;
    }).join('') + '</div>';
  }

  function tabNv(sn) {
    const ds = VD.trangThaiNhiemVu(sn).sort((a, b) => (a.daNhan - b.daNhan) || ((b.xong && !b.daNhan) - (a.xong && !a.daNhan)));
    return '<div class="the">' + ds.map((nv) => {
      const pt = Math.round(nv.co / nv.can * 100);
      return `<div class="nv ${nv.daNhan ? 'da-nhan' : ''}">
        <div class="nv-ten"><b>${esc(nv.ten)}</b><div class="tien-do"><i style="width:${pt}%"></i></div><small>${nv.co}/${nv.can}</small></div>
        ${nv.daNhan ? '<span class="xong">✔</span>' : nv.xong ? `<button class="nut chinh" data-act="nhanNv" data-id="${nv.id}">Nhận ${so(nv.thuong)}</button>` : `<span class="thuong">💰 ${so(nv.thuong)}</span>`}
      </div>`;
    }).join('') + '</div>';
  }

  /* ================= GIAO HỮU ================= */
  UI.giaoHuu = function () {
    const sn = G().sn;
    const ds = sn.doiAI.filter((d) => d.hang <= Math.min(3, sn.hang + 1)).map((d) => VD.layDoi(sn, d.id)).sort((a, b) => a.diem - b.diem);
    hien(`<div class="hop hop-giua"><h2>🤝 Đá giao hữu</h2><p class="goi-y">Không tính vào giải, không có thưởng. Chọn đối thủ:</p>
      <div class="ds-doi">${ds.map((d) => `<button class="doi-chon" data-act="daGiaoHuu" data-id="${d.id}">${huyHieu(d.ten, d.mau, d.phu, 28)}<b>${esc(d.ten)}</b><small>${VD.GIAI[d.hang].ngan} · ${d.diem}</small></button>`).join('')}</div>
      <button class="nut" data-act="tab" data-k="tran">Quay lại</button></div>`, 'phu-nen');
  };

  /* ================= TRONG TRẬN ================= */
  UI.nghiHiep = function (t) {
    hien(`<div class="hop hop-giua nho-gon"><h2>Hết hiệp 1</h2>
      <div class="ti-so">${esc(t.doi[0].ten)} <b>${t.doi[0].banThang} - ${t.doi[1].banThang}</b> ${esc(t.doi[1].ten)}</div>
      ${bangThongKe(t)}
      <button class="nut chinh to" data-act="hiep2">Đá hiệp 2 ➜</button></div>`, 'phu-mo');
  };

  function bangThongKe(t) {
    const tk = t.thongKe;
    const ks = tk.kiemSoat[0] + tk.kiemSoat[1] || 1;
    const dong = (ten, a, b) => `<tr><td>${a}</td><th>${ten}</th><td>${b}</td></tr>`;
    return `<table class="tk">${dong('Kiểm soát bóng', Math.round(tk.kiemSoat[0] / ks * 100) + '%', Math.round(tk.kiemSoat[1] / ks * 100) + '%')}
      ${dong('Sút', tk.sut[0], tk.sut[1])}${dong('Trúng đích', tk.trungDich[0], tk.trungDich[1])}
      ${tk.xg ? dong('Cơ hội ghi bàn (xG)', tk.xg[0].toFixed(1), tk.xg[1].toFixed(1)) : ''}
      ${(() => { const cp = (i) => { let c = 0, ct = 0; for (const p of t.cauThu) if (p.doi === i && p.tk) { c += p.tk.chuyen; ct += p.tk.chuyenTrung; } return c ? Math.round(ct / c * 100) + '%' : '-'; }; return dong('Chuyền chính xác', cp(0), cp(1)); })()}${dong('Phạm lỗi', tk.phamLoi[0], tk.phamLoi[1])}</table>`;
  }
  UI.bangThongKe = bangThongKe;

  UI.tamDung = function (laLamQuen) {
    const g = G();
    hien(`<div class="hop hop-giua nho-gon"><h2>⏸ Tạm dừng</h2>
      ${g.sn && g.tranInfo ? dsThuThach(g.sn, g.tranInfo) : ''}
      <div class="nut-doc">
        <button class="nut chinh" data-act="tiepTucTran">▶ Đá tiếp</button>
        <button class="nut" data-act="moPhongConLai">⏩ Mô phỏng phần còn lại</button>
        <button class="nut" data-act="huongDanTrongTran">❓ Cách điều khiển</button>
        <button class="nut" data-act="batTatAm">${VD.AmThanh.bat ? '🔊 Âm thanh: bật' : '🔇 Âm thanh: tắt'}</button>
        <button class="nut do" data-act="boTran">${laLamQuen ? '🚪 Bỏ qua trận làm quen' : '🏳️ Bỏ cuộc (thua 0-3)'}</button>
      </div></div>`, 'phu-mo');
  };

  UI.ketQua = function (info) {
    const { t, tom, tran, kq } = info;
    const sn = G().sn;
    const a = kq.a, b = kq.b;
    const thang = a > b || (kq.pen && kq.pen[0] > kq.pen[1]);
    const hoa = a === b && !kq.pen;
    const tieuDe = tran.loai === 'giaoHuu' || tran.loai === 'lamQuen' ? 'Kết thúc trận' : thang ? '🎉 Chiến thắng!' : hoa ? 'Hoà' : 'Thất bại';
    const ghi = (kq.ghiBan || []).map((g) => `<li class="${g.doi === 0 ? 'ta' : 'dich'}">⚽ ${g.phut}' ${esc(g.ten)}${g.phanLuoi ? ' (phản lưới)' : ''}${g.kienTao ? `<small> · kiến tạo: ${esc(g.kienTao)}</small>` : ''}</li>`).join('');
    const tenB = VD.layDoi(sn, tran.doiThu).ten;
    const bd = info.bangDiem;
    const motm = bd ? `<div class="motm">⭐ Cầu thủ xuất sắc nhất trận: <b>${esc(bd.motm.ten)}</b> <small>(${esc(bd.motm.doi === 0 ? sn.tenDoi : tenB)})</small> <span class="diem-ct">${bd.motm.diem.toFixed(1)}</span></div>` : '';
    const bangDiem = bd ? '<div class="bang-diem">' + bd.ds.filter((x) => x.doi === 0).sort((x, y) => y.diem - x.diem).map((x) =>
      `<div class="dong-diem"><span class="vt" style="background:${VD.VI_TRI[x.vt].mau}">${VD.VI_TRI[x.vt].ngan}</span><span class="ten">${esc(x.ten)}${x.ban ? ' ⚽'.repeat(Math.min(3, x.ban)) : ''}${x.kt ? ' 🅰️' : ''}</span><span class="diem-ct ${x.diem >= 7.5 ? 'cao' : x.diem < 6 ? 'thap' : ''}">${x.diem.toFixed(1)}</span></div>`).join('') + '</div>' : '';
    hien(`<div class="hop hop-giua"><h2 class="${thang ? 'xanh' : hoa ? '' : 'do'}">${tieuDe}</h2>
      <div class="ti-so lon">${huyHieu(sn.tenDoi, sn.mau, sn.phu, 40)} <b>${a} - ${b}</b> ${huyHieu(tenB, VD.layDoi(sn, tran.doiThu).mau, VD.layDoi(sn, tran.doiThu).phu, 40)}</div>
      <div class="nho">${esc(sn.tenDoi)} vs ${esc(tenB)}${kq.pen ? ` · Luân lưu ${kq.pen[0]}-${kq.pen[1]}` : ''}${kq.moPhong ? ' · mô phỏng' : ''}</div>
      ${ghi ? '<ul class="ghi-ban">' + ghi + '</ul>' : ''}
      ${motm}
      ${t ? bangThongKe(t) : ''}
      ${bangDiem}
      ${tom && tom.thuThach && tom.thuThach.length ? dsThuThach(sn, tran, tom.thuThach) : ''}
      ${tom && (tom.tien || tom.diemTap) ? `<div class="thuong-tran">💰 +${so(tom.tien + (tom.tienThuThach || 0))} xu${tom.tienThuThach ? ` <small>(gồm ${so(tom.tienThuThach)} từ thử thách)</small>` : ''} &nbsp; 🏋️ +${tom.diemTap} điểm tập</div>` : ''}
      ${tom && tom.cup ? `<p class="${tom.cup.thang ? 'xanh' : 'do'}">${tom.cup.voDich ? '🏆 VÔ ĐỊCH CÚP!' : tom.cup.thang ? 'Đi tiếp ở cúp!' : 'Dừng bước ở cúp.'}</p>` : ''}
      ${info.nvMoi ? `<p class="xanh">🎯 Có ${info.nvMoi} nhiệm vụ hoàn thành — vào tab Nhiệm vụ để nhận thưởng</p>` : ''}
      <button class="nut chinh to" data-act="veTruSo">Tiếp tục ➜</button></div>`, 'phu-mo');
  };

  UI.ketThucMua = function (tom) {
    const sn = G().sn;
    const rows = tom.bang.map((r, i) => `<tr class="${r.id === 'nguoi' ? 'toi' : ''}"><td>${i + 1}</td><td class="ten">${esc(r.ten)}</td><td>${r.diem}</td></tr>`).join('');
    const cupTen = tom.cupVoDich ? VD.layDoi(sn, tom.cupVoDich).ten : '?';
    hien(`<div class="hop hop-giua"><h2>Tổng kết mùa ${tom.mua}</h2>
      <p>${VD.GIAI[tom.hang].ten}: về thứ <b>${tom.viTri}</b> · thưởng <b>💰 ${so(tom.thuong)}</b></p>
      ${tom.lenHang ? `<p class="xanh to-chu">⬆️ LÊN ${VD.GIAI[sn.hang].ten.toUpperCase()}!</p>` : ''}
      ${tom.xuongHang ? `<p class="do to-chu">⬇️ Xuống ${VD.GIAI[sn.hang].ten}</p>` : ''}
      ${tom.hang === 3 && tom.viTri === 1 ? '<p class="xanh to-chu">🏆 VÔ ĐỊCH QUỐC GIA!</p>' : ''}
      <p>🏆 ${VD.TEN_CUP}: ${tom.nguoiVoDichCup ? '<b class="xanh">Đội bạn vô địch!</b>' : esc(cupTen) + ' vô địch'}</p>
      <table class="bxh gon"><tbody>${rows}</tbody></table>
      <p class="goi-y">${sn.hang === 3 ? 'Ở hạng cao nhất, mỗi mùa đối thủ lại mạnh thêm. Giữ vững ngôi vương nhé!' : 'Mùa mới: chợ cầu thủ đã làm mới, đối thủ mạnh hơn.'}</p>
      <button class="nut chinh to" data-act="veTruSo">Bắt đầu mùa ${sn.mua} ➜</button></div>`, 'phu-nen');
  };

  /* ================= CÀI ĐẶT & HƯỚNG DẪN ================= */
  UI.caiDat = function (quayLai) {
    const g = G(); const cd = g.cd;
    G().quayLaiCaiDat = quayLai || (g.sn && g.cheDo === 'truSo' ? 'truSo' : 'chinh');
    hien(`<div class="hop hop-giua"><h2>⚙️ Cài đặt</h2>
      <label class="nhan">Thời lượng mỗi hiệp</label>
      <div class="chon-ngang">${[2, 3, 4].map((p) => `<button class="chip ${cd.phutMoiHiep === p ? 'chon' : ''}" data-act="cdPhut" data-v="${p}">${p} phút</button>`).join('')}</div>
      ${g.sn ? `<label class="nhan">Mức khó (sự nghiệp hiện tại)</label>
      <div class="chon-ngang">${['de', 'thuong', 'kho'].map((k) => `<button class="chip ${g.sn.doKho === k ? 'chon' : ''}" data-act="cdKho" data-k="${k}">${CB.DO_KHO[k].ten}</button>`).join('')}</div>` : ''}
      <label class="nhan">Âm thanh</label>
      <div class="chon-ngang"><button class="chip ${cd.amThanh ? 'chon' : ''}" data-act="cdAm" data-v="1">Bật</button><button class="chip ${!cd.amThanh ? 'chon' : ''}" data-act="cdAm" data-v="0">Tắt</button></div>
      <label class="nhan">Gợi ý nút theo tình huống</label>
      <div class="chon-ngang"><button class="chip ${cd.goiYNut !== false ? 'chon' : ''}" data-act="cdGoiY" data-v="1">Bật</button><button class="chip ${cd.goiYNut === false ? 'chon' : ''}" data-act="cdGoiY" data-v="0">Tắt</button></div>
      <label class="nhan">Phát lại bàn thắng</label>
      <div class="chon-ngang"><button class="chip ${cd.phatLai !== false ? 'chon' : ''}" data-act="cdPhatLai" data-v="1">Bật</button><button class="chip ${cd.phatLai === false ? 'chon' : ''}" data-act="cdPhatLai" data-v="0">Tắt</button></div>
      <label class="nhan">Tự đổi người khi phòng ngự</label>
      <div class="chon-ngang"><button class="chip ${cd.tuDoiNguoi ? 'chon' : ''}" data-act="cdDoi" data-v="1">Bật</button><button class="chip ${!cd.tuDoiNguoi ? 'chon' : ''}" data-act="cdDoi" data-v="0">Tắt</button></div>
      ${g.sn ? '<label class="nhan">Dữ liệu</label><button class="nut-nho do" data-act="xoaSN">' + (g.xacNhanXoa ? 'Bấm lần nữa để xoá hẳn' : '🗑️ Xoá sự nghiệp') + '</button>' : ''}
      <div class="hang-nut"><button class="nut chinh" data-act="dongCaiDat">Xong</button></div></div>`, 'phu-nen');
  };

  UI.huongDan = function (trongTran) {
    hien(`<div class="hop hop-giua"><h2>❓ Cách chơi</h2>
      <p>Bạn dẫn dắt đội bóng làng đá 7 người, leo từ <b>Hạng Xã</b> lên <b>Vô Địch Quốc Gia</b>. Mỗi mùa 14 vòng; top 2 lên hạng, 2 đội cuối xuống hạng. Xen giữa là <b>${VD.TEN_CUP}</b> đấu loại trực tiếp.</p>
      <p class="goi-y">Nút bố trí hình thoi như tay cầm PES: <b>dưới</b> Chuyền · <b>trái</b> Sút · <b>trên</b> Chọc khe · <b>phải</b> Chuyền bổng. Bàn phím dùng I / J / K / L theo đúng hình thoi đó.</p>
      <table class="phim">
        <tr><th></th><th>Máy tính</th><th>Điện thoại</th><th>Tay cầm</th></tr>
        <tr><td>Di chuyển</td><td>Mũi tên / WASD</td><td>Kéo ở nửa trái</td><td>Cần trái</td></tr>
        <tr><td>Chuyền sệt</td><td>K</td><td>Nút dưới</td><td>A</td></tr>
        <tr><td>Sút</td><td>J</td><td>Nút trái</td><td>X</td></tr>
        <tr><td>Chọc khe</td><td>I</td><td>Nút trên</td><td>Y</td></tr>
        <tr><td>Chuyền bổng / tạt</td><td>L</td><td>Nút phải</td><td>B</td></tr>
        <tr><td>Tăng tốc</td><td>Shift / Space</td><td>Nút Tăng tốc</td><td>RB</td></tr>
        <tr><td>Áp sát (phòng ngự)</td><td>Giữ K</td><td>Giữ nút dưới</td><td>Giữ A</td></tr>
        <tr><td>Xoạc / tắc</td><td>J</td><td>Nút trái</td><td>X</td></tr>
        <tr><td>Gọi đồng đội áp sát</td><td>Giữ I</td><td>Giữ nút trên</td><td>Giữ Y</td></tr>
        <tr><td>Đổi người</td><td>L hoặc Q</td><td>Nút phải</td><td>B / LB</td></tr>
        <tr><td>Tạm dừng</td><td>P / Esc</td><td>Nút ⏸</td><td></td></tr>
      </table>
      <ul class="tin">
        <li><b>Thanh lực:</b> mọi cú chuyền và sút đều giữ nút để lấy lực rồi thả. Chạm nhẹ = chuyền cho người gần, giữ lâu = chuyền xa và căng hơn. Vòng nét đứt dưới sân cho biết ai sẽ nhận bóng.</li>
        <li>Bấm hướng cùng lúc để chọn người nhận. Không có ai ở hướng đó thì bóng đi vào khoảng trống. Người nhận tự chạy ra đón bóng.</li>
        <li><b>Đồng đội tự chạy chỗ:</b> bạn dẫn bóng ở một cánh thì tiền đạo dạt sang cánh xa hoặc chạy chéo vào khoảng trống; gần biên ngang thì có người chiếm cột gần, cột xa để đón tạt. Người có dấu <b>»</b> trên đầu đang chạy chỗ, chuyền cho họ là dễ ghi bàn nhất. Chuyền xong, cầu thủ của bạn tự chạy tiếp để nhận lại (bật tường).</li>
        <li>Hướng sút: bấm <b>lên/xuống</b> lúc thả nút sút để đặt bóng vào góc xa/góc gần. Không bấm thì game tự chọn góc trống hơn (xa thủ môn).</li>
        <li><b>Chạm một:</b> bấm Chuyền/Sút ngay khi bóng đang lăn tới chân → cầu thủ đá luôn khi nhận bóng, không cần khống chế.</li>
        <li><b>Lắc người:</b> đang dẫn bóng, gạt hướng gắt (vuông góc hoặc ngược lại) → bứt tốc ngắn, rất khó bị cướp bóng.</li>
        <li><b>Kiểu sút theo lực:</b> lực nhẹ = <b>đặt lòng</b> (chính xác, xoáy cong, hợp khi gần); lực mạnh = <b>sút căng</b> (hợp khi xa); lực nhẹ lúc thủ môn lao ra = <b>lốp bóng</b>. Dấu ngắm hiện trên khung thành khi giữ nút.</li>
        <li><b>Tạt & đánh đầu:</b> ở sát biên 1/3 cuối, bấm Chuyền bổng để tạt vào người trong vòng cấm; bấm Sút khi bóng đang bay tới để đánh đầu / vô lê.</li>
        <li><b>Chọc khe:</b> giữ nút lâu hơn một chút để tiền đạo kịp bứt tốc (mũi tên » chuyển vàng) rồi mới thả. Vòng nét đứt xanh = đường chuyền an toàn, vàng = rủi ro, đỏ = dễ bị cắt.</li>
        <li><b>Nút sáng nhấp nháy</b> là nút nên bấm lúc đó (máy tính: nhãn phím hiện trên đầu cầu thủ). Tắt được trong Cài đặt.</li>
        <li>Khi phòng ngự, <b>tam giác vàng rỗng</b> đánh dấu người sẽ được chọn nếu bấm Đổi người.</li>
        <li>Mỗi trận tự đá có <b>3 thử thách</b> thưởng xu. Cúp hoà sau 2 hiệp thì tự đá <b>luân lưu</b>.</li>
        <li>Giữ nút sút quá lâu (thanh đỏ) bóng dễ bay vọt xà.</li>
        <li>Tắc bóng sát người thì dễ; xoạc từ phía sau trúng người là phạm lỗi, trong vòng cấm là phạt đền.</li>
        <li>Phạt đền: bấm lên/xuống để chọn góc, giữ rồi thả nút Sút. Khi bắt phạt đền: bấm lên/xuống để chọn hướng bay người.</li>
        <li>Giữa các trận: mua cầu thủ, luyện tập, nâng cấp cơ sở. Không muốn đá trận nào thì <b>Mô phỏng nhanh</b>.</li>
      </ul>
      <button class="nut chinh" data-act="${trongTran ? 'quayTamDung' : 'dongHuongDan'}">Đã hiểu</button></div>`, trongTran ? 'phu-mo' : 'phu-nen');
  };

  /* ---------- Lời nhắc trong trận làm quen ---------- */
  // [tiêu đề, chữ cho máy tính, chữ ngắn cho điện thoại]
  const NHAC = [
    ['Di chuyển', 'Mũi tên hoặc WASD', 'Kéo ngón cái ở nửa trái'],
    ['Chuyền', 'Giữ K rồi thả: nhẹ = người gần, lâu = người xa', 'Giữ nút Chuyền rồi thả'],
    ['Sút', 'Giữ J rồi thả, lên/xuống chọn góc', 'Giữ nút Sút rồi thả'],
    ['Chọc khe · Bổng', 'I chọc khe · L chuyền bổng', 'Nút trên chọc khe · nút phải bổng'],
    ['Phòng ngự', 'Giữ K áp sát · J xoạc · L đổi người', 'Giữ nút dưới áp sát · nút trái xoạc'],
    ['Chạm một', 'Bấm Chuyền/Sút khi bóng đang lăn tới', 'Bấm nút khi bóng đang lăn tới'],
    ['Lắc người', 'Đang dẫn bóng, đổi hướng thật gắt', 'Gạt cần đổi hướng thật gắt'],
    ['Kiểu sút', 'Lực nhẹ = đặt lòng chính xác · mạnh = sút căng', 'Lực nhẹ = đặt lòng · mạnh = căng'],
    ['Vòng nhắm', 'Xanh = chuyền an toàn · đỏ = dễ bị cắt', 'Xanh = an toàn · đỏ = dễ bị cắt'],
    ['Mẹo', 'Nút sáng là nút nên bấm · P để tạm dừng', 'Nút sáng là nút nên bấm']
  ];
  UI.capNhatNhac = function (giay) {
    const el = $('#nhac');
    if (giay < 0) { el.classList.remove('hien'); return; }
    const i = Math.floor(giay / 9);
    if (i >= NHAC.length) { el.classList.remove('hien'); return; }
    if (el.dataset.i !== String(i)) {
      el.dataset.i = String(i);
      const dt = VD.DieuKhien && VD.DieuKhien.camUng;
      el.innerHTML = `<b>${NHAC[i][0]}</b><span>${dt ? NHAC[i][2] : NHAC[i][1]}</span>`;
    }
    el.classList.add('hien');
  };
})(globalThis.VD = globalThis.VD || {});
