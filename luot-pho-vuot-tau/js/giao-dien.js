/* =====================================================================
   GIAO DIỆN: trang chủ, cửa hàng, nhiệm vụ, cài đặt, tạm dừng, hồi sinh, kết quả, HUD
   Các nút dùng thuộc tính data-act, xử lý tập trung trong LP.UI.bam()
   ===================================================================== */
var LP = globalThis.LP = globalThis.LP || {};

LP.UI = (function () {
  var $ = function (id) { return document.getElementById(id); };
  var manHinh, hud, thongBao, G; // G: trạng thái chung do main.js đưa vào
  var tabCH = 'nv', xacNhanXoa = false;

  function so(n) { return Math.floor(n).toLocaleString('vi-VN'); }
  function nvDangChon() { return LP.NV.find(function (c) { return c.id === G.luu.nvChon; }) || LP.NV[0]; }
  function vanDangChon() { return LP.VAN.find(function (c) { return c.id === G.luu.vanChon; }) || LP.VAN[0]; }

  function thanhTren() {
    var l = G.luu;
    return '<div class="thanhTren">' +
      '<span class="tui" title="Xu">🪙 ' + so(l.xu) + '</span>' +
      '<span class="tui" title="Tim để hồi sinh">❤️ ' + l.tim + '</span>' +
      '<span class="tui" title="Lượt ván trượt">🛹 ' + l.luotVan + '</span>' +
      '<span class="tui heSo" title="Hệ số điểm">✖' + LP.heSo(l) + '</span>' +
      '</div>';
  }

  function hien(html, lop) {
    manHinh.className = 'hien ' + (lop || '');
    manHinh.innerHTML = html;
    var nut = manHinh.querySelector('[data-chinh]');
    if (nut && matchMedia('(hover: hover)').matches) try { nut.focus({ preventScroll: true }); } catch (e) { }
  }
  function an() { manHinh.className = ''; manHinh.innerHTML = ''; }

  /* ---------- Trang chủ ---------- */
  function trangChu() {
    var l = G.luu; LP.capNhatNgay(l);
    var vi = l.vungChon, v = LP.VUNG[vi], mo = LP.vungMo(l, vi);
    var hc = l.huyChuong[vi].map(function (x, i) { return '<span class="' + (x ? 'co' : 'chua') + '">' + ['🥉', '🥈', '🥇'][i] + '</span>'; }).join('');
    var bo = LP.layBoNV(l.bo);
    var nv = bo.map(function (m, i) {
      var td = Math.min(m.n, LP.tienDoNV(l, i)), xong = l.nvXong[i];
      return '<li class="' + (xong ? 'xong' : '') + '"><span>' + (xong ? '✅ ' : '') + LP.moTaNV(m) + '</span><b>' + (xong ? '' : so(td) + '/' + so(m.n)) + '</b><i style="width:' + (xong ? 100 : td / m.n * 100) + '%"></i></li>';
    }).join('');
    var tu = LP.tuHomNay(), chu = '';
    for (var i = 0; i < tu.w.length; i++) chu += '<span class="' + (i < l.sanChu.co ? 'co' : '') + '">' + tu.w[i] + '</span>';
    var trum = v.trum >= 0 ? '<div class="trumTag">👹 ' + LP.TRUM[v.trum].ten + ' ở mét ' + v.trumO + (l.trumHa[v.trum] ? ' · đã thắng ' + l.trumHa[v.trum] + ' lần' : '') + '</div>' : '';
    hien(thanhTren() +
      '<div class="tieuDe"><h1>Lướt Phố<br><em>Vượt Tàu</em></h1></div>' +
      '<div class="theVung' + (mo ? '' : ' khoa') + '">' +
        '<button class="mui" data-act="vung-" aria-label="Vùng trước">◀</button>' +
        '<div class="giuaVung"><h2>' + (mo ? '' : '🔒 ') + v.ten + '</h2><p>' + v.mota + '</p>' +
          (mo ? '<div class="kyLuc">Kỷ lục: ' + so(l.kyLucVung[vi]) + ' m <span class="hc">' + hc + '</span></div>' + trum
              : '<div class="kyLuc">Xong ' + v.mo + ' bộ nhiệm vụ để mở (đã xong ' + l.bo + ')</div>') +
        '</div>' +
        '<button class="mui" data-act="vung+" aria-label="Vùng sau">▶</button>' +
      '</div>' +
      '<button class="nutChay" data-act="chay" data-chinh ' + (mo ? '' : 'disabled') + '>CHẠY!</button>' +
      '<div class="hangNut">' +
        '<button data-act="ch-nv">🧒<span>Nhân vật</span></button>' +
        '<button data-act="ch-van">🛹<span>Ván trượt</span></button>' +
        '<button data-act="ch-nc">⚡<span>Nâng cấp</span></button>' +
        '<button data-act="nhiemvu">📋<span>Nhiệm vụ</span></button>' +
        '<button data-act="caidat">⚙️<span>Cài đặt</span></button>' +
      '</div>' +
      '<div class="hopNho"><div class="nhan">Bộ nhiệm vụ ' + (l.bo + 1) + ' · xong cả 3 để hệ số ✖' + Math.min(LP.CB.HE_SO_MAX, l.bo + 2) + '</div><ul class="dsNV">' + nv + '</ul></div>' +
      '<div class="hopNho sanChu"><div class="nhan">Săn Chữ hôm nay: <b>' + tu.ten + '</b>' + (l.sanChu.xong ? ' ✅' : ' (mỗi lượt 1 chữ)') + '</div><div class="chuCai">' + chu + '</div></div>' +
      '<div class="meo">' + (matchMedia('(pointer: coarse)').matches ? 'Vuốt ← → ↑ ↓ để chạy · chạm 2 lần để lướt ván' : 'Phím ← → ↑ ↓ (hoặc WASD, Space) · B để lướt ván · P tạm dừng') + '</div>',
      'trangChu');
  }

  /* ---------- Cửa hàng ---------- */
  function cuaHang(tab) {
    tabCH = tab || tabCH;
    var l = G.luu, noiDung = '';
    if (tabCH === 'nv') {
      noiDung = LP.NV.map(function (c) {
        var co = l.nvCo.indexOf(c.id) >= 0, dang = l.nvChon === c.id, nut;
        if (dang) nut = '<button disabled>Đang dùng</button>';
        else if (co) nut = '<button data-act="chon-nv" data-id="' + c.id + '">Chọn</button>';
        else if (c.gia < 0) {
          var du = l.trumHa.every(function (x) { return x > 0; });
          nut = du ? '<button class="mua" data-act="mua-nv" data-id="' + c.id + '">Nhận</button>' : '<button disabled>Hạ 3 trùm</button>';
        } else nut = '<button class="mua" data-act="mua-nv" data-id="' + c.id + '" ' + (l.xu >= c.gia ? '' : 'disabled') + '>🪙 ' + so(c.gia) + '</button>';
        return '<div class="the' + (dang ? ' dang' : '') + '"><canvas class="xem" data-nv="' + c.id + '" width="120" height="140"></canvas><h3>' + c.ten + '</h3><p>' + c.mota + '</p>' + nut + '</div>';
      }).join('');
    } else if (tabCH === 'van') {
      noiDung = LP.VAN.map(function (v) {
        var co = l.vanCo.indexOf(v.id) >= 0, dang = l.vanChon === v.id, nut;
        if (dang) nut = '<button disabled>Đang dùng</button>';
        else if (co) nut = '<button data-act="chon-van" data-id="' + v.id + '">Chọn</button>';
        else nut = '<button class="mua" data-act="mua-van" data-id="' + v.id + '" ' + (l.xu >= v.gia ? '' : 'disabled') + '>🪙 ' + so(v.gia) + '</button>';
        return '<div class="the' + (dang ? ' dang' : '') + '"><canvas class="xem" data-van="' + v.id + '" width="120" height="80"></canvas><h3>' + v.ten + '</h3><p>' + v.mota + '</p>' + nut + '</div>';
      }).join('') +
      '<div class="the rong"><h3>🛹 Mua lượt ván</h3><p>Có ' + l.luotVan + ' lượt. Mỗi lượt ' + LP.CB.VAN_TG + ' giây, đỡ 1 lần đâm.</p><button class="mua" data-act="mua-luotvan" ' + (l.xu >= LP.CB.VAN_GIA_3 ? '' : 'disabled') + '>3 lượt · 🪙 ' + LP.CB.VAN_GIA_3 + '</button></div>' +
      '<div class="the rong"><h3>❤️ Mua tim</h3><p>Có ' + l.tim + ' tim. Dùng để chạy tiếp khi bị ngã.</p><button class="mua" data-act="mua-tim" ' + (l.xu >= LP.CB.TIM_GIA ? '' : 'disabled') + '>1 tim · 🪙 ' + LP.CB.TIM_GIA + '</button></div>';
    } else {
      noiDung = LP.VP_DS.map(function (k) {
        var vp = LP.VP[k], cap = l.nangCap[k], gia = LP.GIA_NANG_CAP[cap];
        var pip = ''; for (var i = 0; i < 10; i++) pip += '<i class="' + (i < cap ? 'co' : '') + '"></i>';
        var nut = cap >= 10 ? '<button disabled>Tối đa</button>' : '<button class="mua" data-act="nang-cap" data-id="' + k + '" ' + (l.xu >= gia ? '' : 'disabled') + '>🪙 ' + so(gia) + '</button>';
        return '<div class="the nc"><div class="icon" style="background:' + vp.mau + '">' + vp.icon + '</div><h3>' + vp.ten + '</h3><p>' + vp.mota + '<br><b>' + LP.thoiLuongVP(l, k).toFixed(1) + ' giây</b></p><div class="pip">' + pip + '</div>' + nut + '</div>';
      }).join('');
    }
    hien(thanhTren() +
      '<div class="dauTrang"><button data-act="ve" data-chinh>◀ Về</button><h2>Cửa hàng</h2></div>' +
      '<div class="tab">' +
        '<button class="' + (tabCH === 'nv' ? 'chon' : '') + '" data-act="ch-nv">🧒 Nhân vật</button>' +
        '<button class="' + (tabCH === 'van' ? 'chon' : '') + '" data-act="ch-van">🛹 Ván & đồ</button>' +
        '<button class="' + (tabCH === 'nc' ? 'chon' : '') + '" data-act="ch-nc">⚡ Nâng cấp</button>' +
      '</div><div class="luoi">' + noiDung + '</div>', 'cuaHang');
    veXem();
  }
  // Vẽ hình xem trước nhân vật/ván trong cửa hàng
  function veXem() {
    manHinh.querySelectorAll('canvas.xem').forEach(function (cv) {
      var g = cv.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1);
      var w = cv.width, h = cv.height;
      cv.width = w * dpr; cv.height = h * dpr; cv.style.width = w + 'px'; cv.style.height = h + 'px';
      g.scale(dpr, dpr);
      if (cv.dataset.nv) {
        var c = LP.NV.find(function (x) { return x.id === cv.dataset.nv; });
        g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(w / 2, h - 12, 26, 7, 0, 0, 6.3); g.fill();
        LP.veNguoi(g, w / 2, h - 12, 62, c.hinh, { kieu: 'dung', pha: 0 });
      } else {
        var v = LP.VAN.find(function (x) { return x.id === cv.dataset.van; });
        LP.veVanXem(g, w / 2, h / 2 + 6, 110, v, 0);
      }
    });
  }

  /* ---------- Nhiệm vụ & thành tích ---------- */
  function nhiemVu() {
    var l = G.luu, bo = LP.layBoNV(l.bo);
    var ds = bo.map(function (m, i) {
      var td = Math.min(m.n, LP.tienDoNV(l, i)), xong = l.nvXong[i];
      return '<li class="' + (xong ? 'xong' : '') + '"><span>' + (xong ? '✅ ' : '') + LP.moTaNV(m) + '</span><b>' + so(td) + '/' + so(m.n) + '</b><i style="width:' + (xong ? 100 : td / m.n * 100) + '%"></i></li>';
    }).join('');
    var vung = LP.VUNG.map(function (v, i) {
      var mo = LP.vungMo(l, i);
      return '<tr><td>' + (mo ? '' : '🔒 ') + v.ten + '</td><td>' + (mo ? so(l.kyLucVung[i]) + ' m' : 'mở ở bộ ' + v.mo) + '</td><td>' + l.huyChuong[i].map(function (x, k) { return x ? ['🥉', '🥈', '🥇'][k] : '·'; }).join(' ') + '</td></tr>';
    }).join('');
    var trum = LP.TRUM.map(function (t, i) { return '<li>' + (l.trumHa[i] ? '🏆 ' : '❔ ') + t.ten + (l.trumHa[i] ? ' · thắng ' + l.trumHa[i] + ' lần' : ' · chưa thắng') + '</li>'; }).join('');
    hien(thanhTren() +
      '<div class="dauTrang"><button data-act="ve" data-chinh>◀ Về</button><h2>Nhiệm vụ</h2></div>' +
      '<div class="hopNho"><div class="nhan">Bộ ' + (l.bo + 1) + (l.bo >= LP.NHIEM_VU.length ? ' (Siêu Thử Thách)' : ' / ' + LP.NHIEM_VU.length) + ' · Hệ số điểm hiện tại ✖' + LP.heSo(l) + '</div><ul class="dsNV">' + ds + '</ul>' +
      '<p class="nho">Nhiệm vụ "trong 1 lượt" phải làm trong cùng một lượt chạy. Các nhiệm vụ khác được cộng dồn.</p></div>' +
      '<div class="hopNho"><div class="nhan">Huy chương theo vùng (' + LP.CB.HUY_CHUONG_M.join(' / ') + ' m)</div><table class="bang">' + vung + '</table></div>' +
      '<div class="hopNho"><div class="nhan">Trùm rượt đuổi</div><ul class="dsTrum">' + trum + '</ul></div>' +
      '<div class="hopNho"><div class="nhan">Kỷ lục</div><p>Điểm cao nhất: <b>' + so(l.kyLuc.diem) + '</b> · Xa nhất: <b>' + so(l.kyLuc.met) + ' m</b><br>Tổng: ' + so(l.tong.met) + ' m · ' + so(l.tong.xu) + ' xu · ' + l.tong.luot + ' lượt</p></div>',
      'nhiemVuMH');
  }

  /* ---------- Cài đặt ---------- */
  function caiDat() {
    var c = G.luu.caiDat;
    hien(thanhTren() +
      '<div class="dauTrang"><button data-act="ve" data-chinh>◀ Về</button><h2>Cài đặt</h2></div>' +
      '<div class="hopNho caiDat">' +
        '<label><input type="checkbox" data-act="cd-de" ' + (c.de ? 'checked' : '') + '> <b>Chế độ Dễ</b> — chạy chậm hơn, vật cản thưa hơn, được hồi sinh miễn phí 1 lần mỗi lượt</label>' +
        '<label><input type="checkbox" data-act="cd-nhac" ' + (c.nhac ? 'checked' : '') + '> Nhạc nền</label>' +
        '<label><input type="checkbox" data-act="cd-td" ' + (c.tiengDong ? 'checked' : '') + '> Tiếng động</label>' +
        '<button data-act="xem-hd">Chơi lại phần hướng dẫn</button>' +
        '<button class="nguyHiem" data-act="xoa">' + (xacNhanXoa ? 'Bấm lần nữa để XOÁ HẾT tiến trình' : 'Xoá tiến trình') + '</button>' +
      '</div>' +
      '<div class="hopNho"><div class="nhan">Cách chơi</div><p class="nho">' +
        'Chạy càng xa càng tốt. Đổi làn để tránh tàu và thùng hàng, nhảy qua rào thấp, trượt người dưới biển báo treo. ' +
        'Chạy lên dốc để leo nóc tàu. Va bên hông thì bị vấp, con ngỗng sẽ đuổi sát. Vấp 2 lần liền là bị bắt! ' +
        'Ván trượt và Khiên Bong Bóng đỡ được 1 lần đâm. Xong 3 nhiệm vụ để tăng hệ số điểm và mở vùng mới.<br><br>' +
        '<b>Điện thoại:</b> vuốt ← → ↑ ↓, chạm 2 lần để lướt ván.<br>' +
        '<b>Máy tính:</b> phím mũi tên hoặc W A S D, Space để nhảy, B để lướt ván, P để tạm dừng.</p></div>',
      'caiDatMH');
  }

  /* ---------- Tạm dừng, hồi sinh, kết quả ---------- */
  function tamDung() {
    var l = G.luu, bo = LP.layBoNV(l.bo), L = G.L;
    var ds = bo.map(function (m, i) {
      var td = Math.min(m.n, LP.tienDoNV(l, i, L.tk)), xong = l.nvXong[i] || td >= m.n;
      return '<li class="' + (xong ? 'xong' : '') + '"><span>' + (xong ? '✅ ' : '') + LP.moTaNV(m) + '</span><b>' + so(td) + '/' + so(m.n) + '</b><i style="width:' + (xong ? 100 : td / m.n * 100) + '%"></i></li>';
    }).join('');
    hien('<div class="hopGiua"><h2>Tạm dừng</h2><ul class="dsNV">' + ds + '</ul>' +
      '<button class="nutChay" data-act="tiep" data-chinh>Chạy tiếp</button>' +
      '<button data-act="bo-luot">Kết thúc lượt</button></div>', 'phu');
  }

  function hoiSinh(giaTim, tg) {
    var l = G.luu, du = l.tim >= giaTim;
    var nut = giaTim === 0 ? '<button class="nutChay" data-act="hoi-sinh" data-chinh>Chạy tiếp miễn phí!</button>'
      : '<button class="nutChay" data-act="hoi-sinh" data-chinh ' + (du ? '' : 'disabled') + '>❤️ ' + giaTim + ' · Chạy tiếp</button>';
    hien('<div class="hopGiua"><h2>' + (G.L.lyDo === 'bat' ? 'Bị ngỗng bắt rồi!' : 'Ui da!') + '</h2>' +
      '<p>Bạn có ❤️ ' + l.tim + ' tim</p>' + nut +
      (du || giaTim === 0 ? '' : '<p class="nho">Không đủ tim. Tim có trong hộp quà bí ẩn hoặc mua ở cửa hàng.</p>') +
      '<div class="demNguoc"><i id="demNguoc"></i></div>' +
      '<button data-act="thoi">Thôi, xem kết quả</button></div>', 'phu');
  }
  function capNhatDemNguoc(u) { var e = $('demNguoc'); if (e) e.style.width = (u * 100) + '%'; }

  function ketQua(kq) {
    var l = G.luu;
    var them = kq.ghiChu.map(function (s) { return '<li>' + s + '</li>'; }).join('');
    hien('<div class="hopGiua ketQua">' +
      '<h2>' + (kq.kyLuc ? '🎉 Kỷ lục mới!' : 'Kết quả') + '</h2>' +
      '<div class="soLon">' + so(kq.diem) + '<small>điểm</small></div>' +
      '<div class="hang3"><div><b>' + so(kq.met) + ' m</b><span>quãng đường</span></div><div><b>🪙 ' + so(kq.xu) + '</b><span>xu nhặt' + (kq.xuThem ? ' +' + so(kq.xuThem) + ' thưởng' : '') + '</span></div><div><b>✖' + kq.heSo + '</b><span>hệ số</span></div></div>' +
      (them ? '<ul class="dsThem">' + them + '</ul>' : '') +
      '<button class="nutChay" data-act="chay" data-chinh>Chạy lại</button>' +
      '<button data-act="ve">Trang chủ</button></div>', 'phu');
  }

  /* ---------- HUD khi đang chạy ---------- */
  var hudCu = {};
  function capNhatHud(L) {
    if (!hud) return;
    var d = Math.floor(L.diem), xu = L.xu;
    if (hudCu.d !== d) { $('hudDiem').textContent = so(d); hudCu.d = d; }
    if (hudCu.xu !== xu) { $('hudXu').textContent = '🪙 ' + so(xu); hudCu.xu = xu; }
    var hs = L.heSoDiem();
    if (hudCu.hs !== hs) { $('hudHeSo').textContent = '✖' + hs; $('hudHeSo').classList.toggle('doi', L.vp.x2 > 0); hudCu.hs = hs; }
    $('hudMet').textContent = so(L.p.z) + ' m';
    // Thanh thời gian vật phẩm
    var html = '';
    LP.VP_DS.forEach(function (k) {
      if (L.vp[k] > 0) html += '<div class="thanhVP"><span style="background:' + LP.VP[k].mau + '">' + LP.VP[k].icon + '</span><i style="width:' + Math.min(100, L.vp[k] / L.cfg.tl[k] * 100) + '%;background:' + LP.VP[k].mau + '"></i></div>';
    });
    if (L.van > 0) html += '<div class="thanhVP"><span style="background:#c98a4b">🛹</span><i style="width:' + Math.min(100, L.van / (L.vanMax || LP.CB.VAN_TG) * 100) + '%;background:#ffb02e"></i></div>';
    if (hudCu.vp !== html) { $('hudVP').innerHTML = html; hudCu.vp = html; }
    var nv = $('nutVan');
    var txt = '🛹<b>' + L.luotVan + '</b>';
    if (hudCu.van !== txt + (L.van > 0)) { nv.innerHTML = txt; nv.classList.toggle('mo', L.van > 0 || L.luotVan <= 0); hudCu.van = txt + (L.van > 0); }
    // Gợi ý hướng dẫn
    var gy = L.goiYHien || '';
    if (hudCu.gy !== gy) { $('goiY').textContent = gy; $('goiY').className = gy ? 'hien' : ''; hudCu.gy = gy; }
    // Thanh trùm
    var tr = L.trum, tb = $('hudTrum');
    if (tr && tr.pha !== 'thua') {
      var B = LP.TRUM[tr.i];
      tb.className = 'hien';
      tb.innerHTML = '<span>👹 ' + B.ten + ' — trụ vững!</span><i style="width:' + (100 - Math.min(100, tr.t / B.tg * 100)) + '%"></i>';
    } else if (tb.className) tb.className = '';
    // Ngỗng đuổi sát
    $('canhBao').className = (L.ngong.tg > 0 && L.trangThai === 'chay') ? 'hien' : '';
  }
  function datLaiHud() { hudCu = {}; }

  /* ---------- Thông báo nổi ---------- */
  function bao(chu, lop) {
    var e = document.createElement('div');
    e.className = 'bao ' + (lop || '');
    e.innerHTML = chu;
    thongBao.appendChild(e);
    setTimeout(function () { e.classList.add('tat'); }, 2200);
    setTimeout(function () { e.remove(); }, 2700);
    while (thongBao.children.length > 4) thongBao.firstChild.remove();
  }

  /* ---------- Xử lý bấm nút ---------- */
  function bam(act, nut) {
    var l = G.luu;
    LP.AmThanh.mo();
    LP.AmThanh.phat('bam');
    switch (act) {
      case 'vung-': case 'vung+':
        l.vungChon = (l.vungChon + (act === 'vung+' ? 1 : LP.VUNG.length - 1)) % LP.VUNG.length;
        LP.ghiLuu(l); G.doiVungDemo(l.vungChon); trangChu(); break;
      case 'chay': G.batDau(); break;
      case 'ch-nv': cuaHang('nv'); break;
      case 'ch-van': cuaHang('van'); break;
      case 'ch-nc': cuaHang('nc'); break;
      case 'nhiemvu': nhiemVu(); break;
      case 'caidat': xacNhanXoa = false; caiDat(); break;
      case 've': G.veTrangChu(); break;
      case 'chon-nv': l.nvChon = nut.dataset.id; LP.ghiLuu(l); cuaHang(); break;
      case 'mua-nv': {
        var c = LP.NV.find(function (x) { return x.id === nut.dataset.id; });
        if (c.gia > 0 && l.xu < c.gia) { LP.AmThanh.phat('loi'); return; }
        if (c.gia > 0) l.xu -= c.gia;
        l.nvCo.push(c.id); l.nvChon = c.id; LP.ghiLuu(l); LP.AmThanh.phat('mua'); bao('Đã có ' + c.ten + '!'); cuaHang(); break;
      }
      case 'chon-van': l.vanChon = nut.dataset.id; LP.ghiLuu(l); cuaHang(); break;
      case 'mua-van': {
        var v = LP.VAN.find(function (x) { return x.id === nut.dataset.id; });
        if (l.xu < v.gia) { LP.AmThanh.phat('loi'); return; }
        l.xu -= v.gia; l.vanCo.push(v.id); l.vanChon = v.id; LP.ghiLuu(l); LP.AmThanh.phat('mua'); bao('Đã có ' + v.ten + '!'); cuaHang(); break;
      }
      case 'mua-luotvan':
        if (l.xu < LP.CB.VAN_GIA_3) return;
        l.xu -= LP.CB.VAN_GIA_3; l.luotVan += 3; LP.ghiLuu(l); LP.AmThanh.phat('mua'); cuaHang(); break;
      case 'mua-tim':
        if (l.xu < LP.CB.TIM_GIA) return;
        l.xu -= LP.CB.TIM_GIA; l.tim += 1; LP.ghiLuu(l); LP.AmThanh.phat('mua'); cuaHang(); break;
      case 'nang-cap': {
        var k = nut.dataset.id, cap = l.nangCap[k], gia = LP.GIA_NANG_CAP[cap];
        if (cap >= 10 || l.xu < gia) return;
        l.xu -= gia; l.nangCap[k] = cap + 1; LP.ghiLuu(l); LP.AmThanh.phat('mua'); cuaHang(); break;
      }
      case 'cd-de': l.caiDat.de = nut.checked; LP.ghiLuu(l); break;
      case 'cd-nhac': l.caiDat.nhac = nut.checked; LP.ghiLuu(l); LP.AmThanh.caiDat(l.caiDat.nhac, l.caiDat.tiengDong); break;
      case 'cd-td': l.caiDat.tiengDong = nut.checked; LP.ghiLuu(l); LP.AmThanh.caiDat(l.caiDat.nhac, l.caiDat.tiengDong); break;
      case 'xem-hd': l.daHuongDan = false; l.vungChon = 0; LP.ghiLuu(l); G.doiVungDemo(0); bao('Lượt tới ở Phố Cổ sẽ có hướng dẫn'); break;
      case 'xoa':
        if (!xacNhanXoa) { xacNhanXoa = true; caiDat(); return; }
        LP.xoaLuu(); G.luu = LP.luuMacDinh(); LP.ghiLuu(G.luu); xacNhanXoa = false; G.doiVungDemo(0); bao('Đã xoá tiến trình'); G.veTrangChu(); break;
      case 'tiep': G.tiepTuc(); break;
      case 'bo-luot': G.ketThuc(); break;
      case 'hoi-sinh': G.hoiSinh(); break;
      case 'thoi': G.ketThuc(); break;
    }
  }

  function khoiTao(g) {
    G = g;
    manHinh = $('manHinh'); hud = $('hud'); thongBao = $('thongBao');
    manHinh.addEventListener('click', function (e) {
      var nut = e.target.closest('[data-act]');
      if (!nut || nut.disabled) return;
      if (nut.tagName === 'INPUT') return;
      bam(nut.dataset.act, nut);
    });
    manHinh.addEventListener('change', function (e) {
      var nut = e.target.closest('input[data-act]');
      if (nut) bam(nut.dataset.act, nut);
    });
  }

  return {
    khoiTao: khoiTao, trangChu: trangChu, cuaHang: cuaHang, nhiemVu: nhiemVu, caiDat: caiDat,
    tamDung: tamDung, hoiSinh: hoiSinh, capNhatDemNguoc: capNhatDemNguoc, ketQua: ketQua, an: an,
    capNhatHud: capNhatHud, datLaiHud: datLaiHud, bao: bao,
    dangMo: function () { return manHinh.className.indexOf('hien') >= 0; },
    nutChinh: function () { var n = manHinh.querySelector('[data-chinh]'); if (n && !n.disabled) n.click(); },
  };
})();
