/* =====================================================================
   ROBOT ĐẤU TRƯỜNG — GIAO DIỆN (menu bằng HTML)
   Màn chào, sảnh với 5 thẻ: Giải đấu, Xưởng, Cửa hàng, Leo hạng, Nhiệm vụ.
   Các hộp thoại: chọn linh kiện, trước trận, kết quả, cài đặt, hướng dẫn.
   ===================================================================== */
var RDT = globalThis.RDT || (globalThis.RDT = {});

(function () {
  var $ = function (id) { return document.getElementById(id); };
  var UI = RDT.UI = { tab: 'giai', giai: 0, xemTruoc: [] };
  var MAU_BAC = ['#9aa3ad', '#4cc36b', '#3c8dde', '#a35be0', '#f08a1d'];

  function s() { return RDT.save; }
  function luu() { RDT.ghiSave(RDT.save); }
  function so(n) { return Math.round(n).toLocaleString('vi-VN'); }
  function bam() { RDT.amThanh.phat('bam'); }

  /* ---------------- Thông báo nhỏ ---------------- */
  UI.bao = function (txt, loai) {
    var d = document.createElement('div');
    d.className = 'bao ' + (loai || '');
    d.textContent = txt;
    $('thongBao').appendChild(d);
    setTimeout(function () { d.classList.add('mo'); }, 2000);
    setTimeout(function () { d.remove(); }, 2500);
  };

  /* ---------------- Canvas xem trước robot ----------------
     Đăng ký canvas để main.js vẽ robot chuyển động mỗi khung hình. */
  function canvasRobot(cs, rong, cao, huong, tinh) {
    var c = document.createElement('canvas');
    c.className = 'xemRobot';
    c.style.width = rong + 'px'; c.style.height = cao + 'px';
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = rong * dpr; c.height = cao * dpr;
    var muc = { c: c, cs: cs, huong: huong || 1, dpr: dpr, tinh: tinh };
    if (tinh) UI.veXemTruoc(muc, 0.8); else UI.xemTruoc.push(muc);
    return c;
  }
  UI.veXemTruoc = function (m, T) {
    var ctx = m.c.getContext('2d'), W = m.c.width, H = m.c.height;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);
    var sc = Math.min(W / 150, H / 175);
    if (!m.tinh) { sc *= 0.92; RDT.veBe(ctx, W / 2, H - 16 * sc, sc, T, m.huong > 0 ? '#3cc8ff' : '#ff4a5a'); }
    RDT.veRobot(ctx, m.cs, null, W / 2, H - 16 * sc, sc, m.huong, T);
  };

  function bacHTML(bac) { return '<span class="bac" style="background:' + MAU_BAC[bac - 1] + '">B' + bac + '</span>'; }
  function heHTML(he) { return '<span class="he" style="color:' + RDT.HE[he].mau + '">' + RDT.HE[he].icon + ' ' + RDT.HE[he].ten + '</span>'; }

  /* ---------------- Mô tả chỉ số một linh kiện ---------------- */
  UI.moTaLK = function (lk, cap) {
    var hs = RDT.heSo(lk, cap), m = [];
    switch (lk.loai) {
      case 'khung':
        m.push('❤️ Máu ' + so(lk.mau * hs * CB.MAU_NHAN), '🛡️ Giáp ' + Math.round(Math.min(CB.GIAP_TOI_DA, lk.giap + cap * CB.NANG_CAP_GIAP) * 100) + '%', '⚖️ Nặng ' + lk.kl, 'Hệ ' + RDT.HE[lk.he].icon + ' ' + RDT.HE[lk.he].ten);
        break;
      case 'chan':
        var tenK = { banh: 'Bánh xe', xich: 'Bánh xích (không bị đẩy lùi, +4% giáp)', chan: 'Hai chân', nhen: 'Chân nhện', bay: 'Đệm bay' }[lk.kieu];
        m.push('🏃 Tốc độ ' + Math.round(lk.tocDo * (1 + CB.NANG_CAP_TOC_DO * cap)), '🏋️ Tải ' + Math.round(lk.tai * (1 + CB.NANG_CAP_TAI * cap)), '💨 Né ' + Math.round((lk.ne + cap * 0.004) * 100) + '%', '❤️ Máu +' + so(lk.mau * hs * CB.MAU_NHAN), tenK);
        break;
      case 'vukhi':
        var k = RDT.KIEU_VK[lk.kieu];
        m.push('💥 ' + (lk.st * hs).toFixed(1) + ' mỗi đòn', '⏱️ ' + lk.hoi + ' giây/đòn', '📏 ' + (k.canChien ? 'Đánh gần' : 'Tầm ' + k.tam), '⚖️ Nặng ' + lk.kl, 'Hệ ' + RDT.HE[lk.he].icon + ' ' + RDT.HE[lk.he].ten);
        if (lk.choang) m.push('😵 Choáng ' + Math.round(lk.choang * 100) + '%');
        if (lk.he === 'lua') m.push('🔥 Gây cháy');
        if (k.day >= 20) m.push('↔️ Đẩy lùi');
        break;
      case 'loi':
        m.push('⚡ ' + RDT.ULT_TEN[lk.ult][0] + ': ' + RDT.ULT_TEN[lk.ult][1], '🔋 Nạp ' + (lk.hoiNL * (1 + 0.02 * cap)).toFixed(1) + '/giây', '🏋️ Tải +' + Math.round(lk.congSuat * (1 + CB.NANG_CAP_TAI * cap)), '💪 Sức mạnh tuyệt chiêu x' + hs.toFixed(2));
        break;
      case 'dau':
        m.push('🎯 Chí mạng ' + Math.round((lk.chiMang + cap * CB.NANG_CAP_CHI_MANG) * 100) + '%', '👁️ Chính xác ' + Math.round((lk.chinhXac + cap * 0.004) * 100) + '%', '❤️ Máu +' + so(lk.mau * hs * CB.MAU_NHAN), '⚖️ Nặng ' + lk.kl);
        break;
      case 'pk':
        m.push('🧰 ' + RDT.PK_TEN[lk.kieu], '⏱️ Hồi chiêu ' + (lk.hoi * (1 - CB.NANG_CAP_HOI_CHIEU * cap)).toFixed(1) + ' giây', '⚖️ Nặng ' + lk.kl);
        break;
    }
    return m;
  };

  /* ---------------- Đánh giá độ khó so với robot mình ---------------- */
  UI.danhGia = function (smMinh, smDich) {
    var r = smDich / smMinh;
    if (r < 0.75) return ['Dễ', '#4cd964'];
    if (r < 0.95) return ['Hơi dễ', '#a5e05a'];
    if (r < 1.08) return ['Ngang sức', '#ffcc00'];
    if (r < 1.25) return ['Khó', '#ff9500'];
    return ['Rất khó', '#ff3b30'];
  };

  /* =====================================================================
     MÀN CHÀO
     ===================================================================== */
  UI.manChao = function () {
    UI.xemTruoc = [];
    var mh = $('manHinh');
    mh.className = 'chao';
    var coChoi = s().tk.tran > 0;
    mh.innerHTML =
      '<div class="chaoKhung">' +
      '<h1><span>ROBOT</span> ĐẤU TRƯỜNG</h1>' +
      '<p class="phu">Lắp ráp robot • Tự động chiến đấu • Leo lên Siêu Cúp Vũ Trụ</p>' +
      '<div id="chaoRobot"></div>' +
      '<button class="nut lon vang" id="nutChoi">' + (coChoi ? '▶ Chơi tiếp' : '▶ Bắt đầu') + '</button>' +
      '<div class="hang"><button class="nut" id="nutHD">📖 Hướng dẫn</button><button class="nut" id="nutCD">⚙️ Cài đặt</button></div>' +
      '</div>';
    var cs = RDT.chiSoNguoiChoi(s());
    var cs2 = RDT.chiSoDoiThu(0, 7);
    var o = $('chaoRobot');
    o.appendChild(canvasRobot(cs, 170, 190, 1));
    var vs = document.createElement('b'); vs.textContent = 'VS'; o.appendChild(vs);
    o.appendChild(canvasRobot(cs2, 170, 190, -1));
    $('nutChoi').onclick = function () {
      bam(); RDT.amThanh.moKhoa();
      if (!s().daXemHuongDan) { s().daXemHuongDan = true; luu(); UI.huongDan(function () { UI.sanh('giai'); }); }
      else UI.sanh('giai');
    };
    $('nutHD').onclick = function () { bam(); RDT.amThanh.moKhoa(); UI.huongDan(); };
    $('nutCD').onclick = function () { bam(); RDT.amThanh.moKhoa(); UI.caiDat(); };
  };

  /* =====================================================================
     SẢNH (thanh trên + nội dung + thanh thẻ dưới)
     ===================================================================== */
  var THE = [
    ['giai', '🏆', 'Giải đấu'], ['xuong', '🔧', 'Xưởng'], ['cuahang', '🛒', 'Cửa hàng'],
    ['leo', '🪜', 'Leo hạng'], ['nhiemvu', '📜', 'Nhiệm vụ']
  ];
  UI.sanh = function (tab) {
    if (tab) UI.tab = tab;
    UI.xemTruoc = [];
    var mh = $('manHinh');
    mh.className = 'sanh';
    var sv = s(), nv = RDT.soNVChoNhan(sv);
    mh.innerHTML =
      '<header class="thanhTren">' +
      '<button class="nutIcon" id="nutVe" title="Màn chào">🏠</button>' +
      '<div class="tien"><span>🔩 <b id="soOc">' + so(sv.oc) + '</b></span><span>⭐ <b>' + RDT.tongSao(sv) + '</b></span></div>' +
      '<button class="nutIcon" id="nutCaiDat" title="Cài đặt">⚙️</button>' +
      '</header>' +
      '<main id="noiDung"></main>' +
      '<nav class="thanhThe">' + THE.map(function (t) {
        var khoa = t[0] === 'leo' && !RDT.leoHangMo(sv);
        var cham = t[0] === 'nhiemvu' && nv > 0 ? '<i class="cham">' + nv + '</i>' : '';
        return '<button data-the="' + t[0] + '" class="' + (UI.tab === t[0] ? 'chon' : '') + (khoa ? ' khoa' : '') + '"><span>' + t[1] + '</span>' + t[2] + cham + '</button>';
      }).join('') + '</nav>';
    $('nutVe').onclick = function () { bam(); UI.manChao(); };
    $('nutCaiDat').onclick = function () { bam(); UI.caiDat(); };
    mh.querySelectorAll('.thanhThe button').forEach(function (b) {
      b.onclick = function () { bam(); UI.sanh(b.dataset.the); };
    });
    ({ giai: UI.theGiai, xuong: UI.theXuong, cuahang: UI.theCuaHang, leo: UI.theLeo, nhiemvu: UI.theNhiemVu })[UI.tab]();
  };
  UI.capNhatOc = function () { var e = $('soOc'); if (e) e.textContent = so(s().oc); };

  /* ---------------- Thẻ Giải đấu ---------------- */
  UI.theGiai = function () {
    var sv = s(), nd = $('noiDung');
    // chọn giải mở cao nhất nếu chưa chọn
    if (!RDT.giaiMo(sv, UI.giai)) UI.giai = 0;
    var g = RDT.GIAI[UI.giai];
    var smMinh = RDT.sucManh(RDT.chiSoNguoiChoi(sv));
    var html = '<div class="chonGiai">' + RDT.GIAI.map(function (gi, i) {
      var mo = RDT.giaiMo(sv, i);
      return '<button data-g="' + i + '" class="' + (i === UI.giai ? 'chon' : '') + (mo ? '' : ' khoa') + '">' + (mo ? gi.icon : '🔒') + '<small>' + (i + 1) + '</small></button>';
    }).join('') + '</div>';
    html += '<div class="dauGiai" style="background:linear-gradient(135deg,' + g.nen[0] + ',' + g.nen[1] + ')"><h2>' + g.icon + ' ' + g.ten + '</h2><p>' + g.mo_ta + '</p>' +
      '<p class="nho">Đã hạ ' + sv.thang[UI.giai] + '/8 • Sức mạnh robot của bạn: <b>' + so(smMinh) + '</b></p></div>';
    html += '<div class="dsDoiThu">';
    g.doiThu.forEach(function (d, i) {
      var daThang = sv.thang[UI.giai] > i, moiNhat = sv.thang[UI.giai] === i, khoa = sv.thang[UI.giai] < i;
      var cs = RDT.chiSoDoiThu(UI.giai, i), sm = RDT.sucManh(cs), dg = UI.danhGia(smMinh, sm);
      var sao = sv.sao[UI.giai + '-' + i] || 0;
      html += '<div class="theDT ' + (khoa ? 'khoa' : '') + (moiNhat ? ' moi' : '') + (i === 7 ? ' trum' : '') + '" data-i="' + i + '">' +
        '<div class="anhDT" id="dt' + i + '"></div>' +
        '<div class="ttDT"><b>' + (i === 7 ? '👑 ' : (i + 1) + '. ') + (khoa ? '???' : d.ten) + '</b>' +
        (khoa ? '<small>Hạ đối thủ trước để mở</small>' :
          '<small>' + heHTML(cs.he) + ' • 💪 ' + so(sm) + ' • <span style="color:' + dg[1] + '">' + dg[0] + '</span></small>' +
          '<span class="saoDT">' + [0, 1, 2].map(function (k) { return k < sao ? '⭐' : '☆'; }).join('') + '</span>') +
        '</div>' +
        (khoa ? '' : '<button class="nut ' + (moiNhat ? 'vang' : '') + '" data-dau="' + i + '">' + (daThang ? 'Đấu lại' : 'Đấu!') + '</button>') +
        '</div>';
    });
    html += '</div>';
    nd.innerHTML = html;
    g.doiThu.forEach(function (d, i) {
      if (sv.thang[UI.giai] >= i) $('dt' + i).appendChild(canvasRobot(RDT.chiSoDoiThu(UI.giai, i), 64, 74, -1, true));
      else $('dt' + i).innerHTML = '<span class="bong">?</span>';
    });
    nd.querySelectorAll('.chonGiai button').forEach(function (b) {
      b.onclick = function () {
        bam();
        var gi = +b.dataset.g;
        if (!RDT.giaiMo(sv, gi)) { UI.bao('Hạ trùm giải ' + gi + ' để mở giải này!'); return; }
        UI.giai = gi; UI.theGiai();
      };
    });
    nd.querySelectorAll('[data-dau]').forEach(function (b) {
      b.onclick = function () { bam(); UI.truocTran({ loai: 'giai', g: UI.giai, i: +b.dataset.dau }); };
    });
  };

  /* ---------------- Thẻ Xưởng ---------------- */
  UI.theXuong = function () {
    var sv = s(), nd = $('noiDung');
    var cs = RDT.chiSoNguoiChoi(sv);
    var html = '<div class="xuong"><div class="xuongTrai"><div id="xuongRobot"></div>' +
      '<div class="tenRobot"><b>' + sv.tenRobot + '</b> <button class="nutNho" id="doiTen">✏️</button></div>' +
      '<div class="son">' + RDT.SON.map(function (p) {
        var mo = RDT.tongSao(sv) >= p.sao;
        return '<button data-son="' + p.mau + '" class="' + (sv.son === p.mau ? 'chon' : '') + (mo ? '' : ' khoa') + '" style="background:' + p.mau + '" title="' + (mo ? 'Sơn màu này' : 'Cần ' + p.sao + ' ⭐') + '">' + (mo ? '' : '🔒') + '</button>';
      }).join('') + '</div>' +
      '<div class="chiSo">' + bangChiSo(cs) + '</div></div>' +
      '<div class="xuongPhai"><h3>Linh kiện đang lắp</h3><div class="dsO">';
    RDT.O.forEach(function (o) {
      var id = sv.lap[o.id], lk = id ? RDT.LK[id] : null;
      html += '<button class="oLap" data-o="' + o.id + '"><span class="iconO">' + o.icon + '</span><span class="ttO"><small>' + o.ten + '</small>' +
        (lk ? '<b>' + lk.ten + ' <em>+' + sv.so_huu[id] + '</em></b><span>' + bacHTML(lk.bac) + (lk.he ? ' ' + heHTML(lk.he) : '') + '</span>' : '<b class="trong">— Trống —</b>') +
        '</span><span class="mui">›</span></button>';
    });
    html += '</div><p class="goiY">Bấm vào một ô để đổi hoặc nâng cấp linh kiện.</p></div></div>';
    nd.innerHTML = html;
    $('xuongRobot').appendChild(canvasRobot(cs, 200, 220, 1));
    nd.querySelectorAll('.oLap').forEach(function (b) { b.onclick = function () { bam(); UI.chonLK(b.dataset.o); }; });
    nd.querySelectorAll('[data-son]').forEach(function (b) {
      b.onclick = function () {
        bam();
        var p = RDT.SON.find(function (x) { return x.mau === b.dataset.son; });
        if (RDT.tongSao(sv) < p.sao) { UI.bao('Cần ' + p.sao + ' ⭐ để mở màu này'); return; }
        sv.son = p.mau; luu(); UI.theXuong();
      };
    });
    $('doiTen').onclick = function () {
      UI.hop('<h2>Đặt tên robot</h2><input id="oTen" maxlength="18" value="' + sv.tenRobot.replace(/"/g, '') + '"><div class="hang"><button class="nut vang" id="luuTen">Lưu</button><button class="nut" data-dong>Huỷ</button></div>');
      $('luuTen').onclick = function () {
        var t = $('oTen').value.trim().replace(/[<>&"]/g, '');
        if (t) { sv.tenRobot = t; luu(); }
        UI.dongHop(); UI.theXuong();
      };
    };
  };

  function bangChiSo(cs) {
    var qt = cs.quaTai > 1;
    var hang = [
      ['💪 Sức mạnh', so(RDT.sucManh(cs))],
      ['❤️ Máu', so(cs.mauToiDa)],
      ['💥 Sát thương/giây', cs.dps.toFixed(1)],
      ['🛡️ Giáp', Math.round(cs.giap * 100) + '%'],
      ['🏃 Tốc độ', Math.round(cs.tocDo)],
      ['💨 Né', Math.round(cs.ne * 100) + '%'],
      ['🎯 Chí mạng', Math.round(cs.chiMang * 100) + '%'],
      ['🏋️ Khối lượng / Tải', '<span class="' + (qt ? 'do' : '') + '">' + cs.kl + ' / ' + Math.round(cs.tai) + '</span>'],
      ['Hệ khung', RDT.HE[cs.he].icon + ' ' + RDT.HE[cs.he].ten]
    ];
    var h = hang.map(function (r) { return '<div><span>' + r[0] + '</span><b>' + r[1] + '</b></div>'; }).join('');
    if (qt) h += '<p class="canhBao">⚠️ Quá tải! Robot chạy chậm và đánh chậm. Dùng chân hoặc lõi có tải lớn hơn, hoặc linh kiện nhẹ hơn.</p>';
    return h;
  }

  /* Hộp chọn linh kiện cho một ô */
  UI.chonLK = function (oId) {
    var sv = s(), o = RDT.O.find(function (x) { return x.id === oId; });
    var dangLap = sv.lap[oId];
    var smHienTai = RDT.sucManh(RDT.chiSoNguoiChoi(sv));
    var ds = Object.keys(sv.so_huu).map(function (id) { return RDT.LK[id]; })
      .filter(function (lk) { return lk.loai === o.loai; })
      .sort(function (a, b) { return (b.id === dangLap) - (a.id === dangLap) || b.bac - a.bac || (sv.so_huu[b.id] - sv.so_huu[a.id]); });
    var html = '<h2>' + o.icon + ' ' + o.ten + '</h2><div class="dsLK">';
    ds.forEach(function (lk) {
      var cap = sv.so_huu[lk.id], la = lk.id === dangLap;
      var oKhac = o.loai === 'vukhi' && sv.lap[oId === 'tay1' ? 'tay2' : 'tay1'] === lk.id;
      // so sánh sức mạnh nếu lắp
      var thu = JSON.parse(JSON.stringify(sv)); RDT.lap(thu, oId, lk.id);
      var chenh = RDT.sucManh(RDT.chiSoNguoiChoi(thu)) - smHienTai;
      var gia = RDT.giaNangCap(lk, cap);
      html += '<div class="theLK ' + (la ? 'dangLap' : '') + '">' +
        '<div class="dauLK">' + bacHTML(lk.bac) + ' <b>' + lk.ten + '</b> <em>+' + cap + '</em>' + (la ? ' <i class="nhan">Đang lắp</i>' : oKhac ? ' <i class="nhan xam">Tay kia</i>' : '') + '</div>' +
        '<ul>' + UI.moTaLK(lk, cap).map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul>' +
        '<div class="nutLK">' +
        (la ? '' : '<button class="nut" data-lap="' + lk.id + '">Lắp <small class="' + (chenh >= 0 ? 'xanh' : 'do') + '">' + (chenh >= 0 ? '+' : '') + chenh + ' 💪</small></button>') +
        (cap >= CB.NANG_CAP_TOI_DA ? '<span class="max">TỐI ĐA</span>' :
          '<button class="nut vang' + (sv.oc < gia ? ' mo' : '') + '" data-nc="' + lk.id + '">⬆ +' + (cap + 1) + ' <small>🔩 ' + so(gia) + '</small></button>') +
        '</div></div>';
    });
    if ((oId === 'pk' && dangLap) || ((oId === 'tay1' || oId === 'tay2') && dangLap && sv.lap[oId === 'tay1' ? 'tay2' : 'tay1'])) {
      html += '<button class="nut" data-thao="1">Tháo ra (để trống)</button>';
    }
    html += '</div><p class="goiY">Có thêm linh kiện bằng cách thắng đối thủ mới, leo hạng hoặc mua ở Cửa hàng.</p><button class="nut" data-dong>Đóng</button>';
    UI.hop(html, 'rong');
    var h = $('hop');
    h.querySelectorAll('[data-lap]').forEach(function (b) {
      b.onclick = function () { bam(); RDT.lap(sv, oId, b.dataset.lap); luu(); UI.dongHop(); UI.sanh('xuong'); };
    });
    h.querySelectorAll('[data-nc]').forEach(function (b) {
      b.onclick = function () {
        if (RDT.nangCap(sv, b.dataset.nc)) {
          RDT.amThanh.phat('nangCap'); luu();
          var cuon = h.querySelector('.hopNoi').scrollTop;  // giữ vị trí cuộn
          UI.sanh('xuong'); UI.chonLK(oId);
          $('hop').querySelector('.hopNoi').scrollTop = cuon;
        }
        else UI.bao('Chưa đủ ốc vít 🔩. Thắng thêm trận để kiếm!');
      };
    });
    var t = h.querySelector('[data-thao]');
    if (t) t.onclick = function () { bam(); RDT.lap(sv, oId, null); luu(); UI.dongHop(); UI.sanh('xuong'); };
  };

  /* ---------------- Thẻ Cửa hàng ---------------- */
  UI.theCuaHang = function () {
    var sv = s(), nd = $('noiDung'), bac = RDT.bacCuaHang(sv);
    var html = '<div class="cuaHang"><p class="goiY">Cửa hàng bán linh kiện tới <b>bậc ' + bac + '</b>. Hạ trùm giải ' + (bac < 5 ? bac : 5) + (bac < 5 ? ' để mở bậc ' + (bac + 1) : '') + '.</p>';
    ['khung', 'chan', 'vukhi', 'loi', 'dau', 'pk'].forEach(function (loai) {
      var ds = RDT.DS_LK.filter(function (l) { return l.loai === loai && l.bac <= bac && sv.so_huu[l.id] === undefined; })
        .sort(function (a, b) { return b.bac - a.bac; });
      html += '<h3>' + RDT.TEN_LOAI[loai] + ' <small>(' + RDT.DS_LK.filter(function (l) { return l.loai === loai && sv.so_huu[l.id] !== undefined; }).length + '/' + RDT.DS_LK.filter(function (l) { return l.loai === loai; }).length + ' đã có)</small></h3>';
      if (!ds.length) { html += '<p class="nho">Đã có đủ linh kiện loại này ở các bậc đang mở.</p>'; return; }
      html += '<div class="luoiLK">';
      ds.forEach(function (lk) {
        var gia = RDT.giaMua(lk);
        html += '<div class="theLK"><div class="dauLK">' + bacHTML(lk.bac) + ' <b>' + lk.ten + '</b></div><ul>' +
          UI.moTaLK(lk, 0).map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul>' +
          '<button class="nut vang' + (sv.oc < gia ? ' mo' : '') + '" data-mua="' + lk.id + '">Mua 🔩 ' + so(gia) + '</button></div>';
      });
      html += '</div>';
    });
    html += '</div>';
    nd.innerHTML = html;
    nd.querySelectorAll('[data-mua]').forEach(function (b) {
      b.onclick = function () {
        var id = b.dataset.mua;
        if (RDT.mua(sv, id)) {
          RDT.amThanh.phat('xu'); luu();
          UI.bao('Đã mua ' + RDT.LK[id].ten + '! Vào Xưởng để lắp.', 'tot');
          UI.sanh('cuahang');
        } else UI.bao('Chưa đủ ốc vít 🔩');
      };
    });
  };

  /* ---------------- Thẻ Leo hạng ---------------- */
  UI.theLeo = function () {
    var sv = s(), nd = $('noiDung');
    if (!RDT.leoHangMo(sv)) {
      nd.innerHTML = '<div class="trongTam"><div class="toIcon">🔒</div><h2>Leo Hạng</h2><p>Hạ <b>Vua Đồng Nát</b> (trùm Giải Sân Sau) để mở Leo Hạng.</p><p class="nho">Leo Hạng là chuỗi đối thủ không giới hạn, càng lên cao càng mạnh và thưởng càng nhiều ốc vít. Rất hợp để kiếm ốc nâng cấp!</p></div>';
      return;
    }
    var cs = RDT.chiSoLeoHang(sv.hang), sm = RDT.sucManh(cs);
    var smMinh = RDT.sucManh(RDT.chiSoNguoiChoi(sv)), dg = UI.danhGia(smMinh, sm);
    nd.innerHTML = '<div class="leoHang"><h2>🪜 Hạng ' + sv.hang + '</h2>' +
      '<p class="nho">Hạng cao nhất đã thắng: ' + sv.hangCao + ' • Đối thủ bậc ' + cs.bacLeoHang + '</p>' +
      '<div class="leoDT"><div id="leoAnh"></div><div><b>' + cs.ten + '</b><br>' + heHTML(cs.he) + '<br>💪 ' + so(sm) + ' • <span style="color:' + dg[1] + '">' + dg[0] + '</span><br>' +
      '<small>' + cs.vuKhi.map(function (v) { return RDT.HE[v.he].icon + ' ' + v.ten; }).join(', ') + '</small></div></div>' +
      '<button class="nut lon vang" id="dauLeo">Đấu hạng ' + sv.hang + '</button>' +
      '<p class="goiY">Thắng để lên hạng và nhận ốc vít, có cơ hội rơi linh kiện mới. Thua không bị tụt hạng.</p>' +
      (sv.hang > 1 ? '<button class="nut" id="dauLai">Đấu lại hạng ' + (sv.hang - 1) + ' (dễ hơn)</button>' : '') +
      '</div>';
    $('leoAnh').appendChild(canvasRobot(cs, 130, 150, -1));
    $('dauLeo').onclick = function () { bam(); UI.truocTran({ loai: 'leo', hang: sv.hang }); };
    if ($('dauLai')) $('dauLai').onclick = function () { bam(); UI.truocTran({ loai: 'leo', hang: sv.hang - 1 }); };
  };

  /* ---------------- Thẻ Nhiệm vụ ---------------- */
  UI.theNhiemVu = function () {
    var sv = s(), nd = $('noiDung');
    var ds = RDT.NHIEM_VU.slice().sort(function (a, b) {
      var ka = sv.nvNhan[a.id] ? 2 : RDT.nvXong(sv, a) ? 0 : 1, kb = sv.nvNhan[b.id] ? 2 : RDT.nvXong(sv, b) ? 0 : 1;
      return ka - kb;
    });
    var xong = RDT.NHIEM_VU.filter(function (n) { return sv.nvNhan[n.id]; }).length;
    var html = '<div class="nhiemVu"><p class="goiY">Đã hoàn thành ' + xong + '/' + RDT.NHIEM_VU.length + ' nhiệm vụ</p>';
    ds.forEach(function (nv) {
      var td = Math.min(nv.can, RDT.tienDoNV(sv, nv)), nhan = sv.nvNhan[nv.id], ok = td >= nv.can;
      html += '<div class="theNV ' + (nhan ? 'xong' : ok ? 'san' : '') + '"><div><b>' + nv.ten + '</b>' +
        '<div class="thanhTD"><i style="width:' + (td / nv.can * 100) + '%"></i><span>' + td + '/' + nv.can + '</span></div></div>' +
        (nhan ? '<span class="daNhan">✔</span>' : '<button class="nut ' + (ok ? 'vang' : 'mo') + '" data-nv="' + nv.id + '">🔩 ' + so(nv.thuong) + '</button>') + '</div>';
    });
    html += '</div>';
    nd.innerHTML = html;
    nd.querySelectorAll('[data-nv]').forEach(function (b) {
      b.onclick = function () {
        if (RDT.nhanNV(sv, b.dataset.nv)) { RDT.amThanh.phat('xu'); luu(); UI.sanh('nhiemvu'); }
        else UI.bao('Chưa hoàn thành nhiệm vụ này');
      };
    });
  };

  /* =====================================================================
     HỘP THOẠI
     ===================================================================== */
  UI.hop = function (html, lop) {
    var h = $('hop');
    h.className = 'hien ' + (lop || '');
    h.innerHTML = '<div class="hopNoi">' + html + '</div>';
    h.querySelectorAll('[data-dong]').forEach(function (b) { b.onclick = function () { bam(); UI.dongHop(); }; });
    h.onclick = function (e) { if (e.target === h && !h.classList.contains('khoa')) UI.dongHop(); };
  };
  UI.dongHop = function () {
    var h = $('hop'); h.className = ''; h.innerHTML = '';
    UI.xemTruoc = UI.xemTruoc.filter(function (m) { return document.body.contains(m.c); });
  };
  UI.hopMo = function () { return $('hop').classList.contains('hien'); };

  /* Trước trận: xem đối thủ, gợi ý khắc chế */
  UI.truocTran = function (ctx) {
    var sv = s();
    var csB = ctx.loai === 'giai' ? RDT.chiSoDoiThu(ctx.g, ctx.i) : RDT.chiSoLeoHang(ctx.hang);
    var csA = RDT.chiSoNguoiChoi(sv);
    var smA = RDT.sucManh(csA), smB = RDT.sucManh(csB), dg = UI.danhGia(smA, smB);
    var loi = ctx.loai === 'giai' ? RDT.GIAI[ctx.g].doiThu[ctx.i].loi : 'Lên hạng không dễ đâu!';
    // gợi ý hệ
    var heTot = RDT.heKhac(csB.he);
    var goiY = ['Khung đối thủ hệ ' + RDT.HE[csB.he].icon + ' ' + RDT.HE[csB.he].ten + ': vũ khí ' + RDT.HE[heTot].icon + ' ' + RDT.HE[heTot].ten + ' gây thêm ' + Math.round((CB.KHAC_CHE_MANH - 1) * 100) + '% sát thương.'];
    var heVK = {}; csB.vuKhi.forEach(function (v) { heVK[v.he] = (heVK[v.he] || 0) + 1; });
    var heChinh = Object.keys(heVK).sort(function (a, b) { return heVK[b] - heVK[a]; })[0];
    var khungTot = RDT.KHAC[heChinh] ? Object.keys(RDT.KHAC).find(function (h) { return RDT.KHAC[h] === heChinh; }) : null;
    // khung chịu tốt hệ X là khung bị X yếu: X đánh vào khung Y yếu khi Y khắc X
    if (khungTot) goiY.push('Đối thủ dùng nhiều vũ khí ' + RDT.HE[heChinh].icon + ' ' + RDT.HE[heChinh].ten + ': khung ' + RDT.HE[khungTot].icon + ' ' + RDT.HE[khungTot].ten + ' chịu đòn tốt hơn.');
    var coVKTot = csA.vuKhi.some(function (v) { return v.he === heTot; });
    var html = '<div class="vs">' +
      '<div class="vsBen"><div id="vsA"></div><b>' + csA.ten + '</b><small>💪 ' + so(smA) + '</small></div>' +
      '<div class="vsChu">VS</div>' +
      '<div class="vsBen"><div id="vsB"></div><b>' + csB.ten + '</b><small>💪 ' + so(smB) + '</small></div></div>' +
      '<p class="loiChao">“' + loi + '”</p>' +
      '<p class="doKho">Độ khó: <b style="color:' + dg[1] + '">' + dg[0] + '</b></p>' +
      '<ul class="goiYHe">' + goiY.map(function (g) { return '<li>' + g + '</li>'; }).join('') + '</ul>' +
      (coVKTot ? '<p class="xanh nho">✔ Bạn đang lắp vũ khí khắc hệ đối thủ!</p>' : '') +
      '<div class="hang"><button class="nut lon vang" id="vaoTran">⚔️ Vào trận</button><button class="nut" id="veXuong">🔧 Xưởng</button></div>';
    UI.hop(html, 'truocTran');
    $('vsA').appendChild(canvasRobot(csA, 130, 150, 1));
    $('vsB').appendChild(canvasRobot(csB, 130, 150, -1));
    $('vaoTran').onclick = function () { bam(); UI.dongHop(); RDT.Game.vaoTran(ctx); };
    $('veXuong').onclick = function () { bam(); UI.dongHop(); UI.sanh('xuong'); };
  };

  /* Kết quả trận */
  UI.ketQua = function (ctx, kq, ra) {
    var sv = s();
    RDT.amThanh.phat(kq.thang ? 'thang' : 'thua');
    var html = '<h2 class="' + (kq.thang ? 'thang' : 'thua') + '">' + (kq.thang ? '🏆 CHIẾN THẮNG!' : '💥 THUA RỒI…') + '</h2>';
    if (ctx.loai === 'giai' && kq.thang) {
      html += '<div class="saoKQ">' + [0, 1, 2].map(function (k) { return '<span class="' + (k < ra.sao ? 'co' : '') + '" style="animation-delay:' + (k * 0.25) + 's">★</span>'; }).join('') + '</div>' +
        '<p class="nho">★ Thắng • ★ Còn ≥ 50% máu • ★ Thắng trong ' + CB.SAO_GIAY + ' giây</p>';
    }
    html += '<p class="thuong">🔩 +' + so(ra.oc) + ' ốc vít</p>';
    if (ra.lk) {
      var lk = RDT.LK[ra.lk];
      html += '<div class="roiLK">🎁 Nhận linh kiện mới: ' + bacHTML(lk.bac) + ' <b>' + lk.ten + '</b><br><small>' + UI.moTaLK(lk, 0).slice(0, 3).join(' • ') + '</small></div>';
    }
    if (ra.lenHang) html += '<p class="xanh">🪜 Lên hạng ' + sv.hang + '!</p>';
    if (ra.moGiai) html += '<p class="xanh">🔓 Mở giải mới: ' + RDT.GIAI[ctx.g + 1].ten + '! Cửa hàng có linh kiện bậc ' + (ctx.g + 2) + '.</p>';
    if (ra.moLeoHang) html += '<p class="xanh">🔓 Mở Leo Hạng!</p>';
    if (ctx.loai === 'giai' && kq.thang && ctx.g === 4 && ctx.i === 7) html += '<p class="vangChu">🎉 Bạn đã vô địch Siêu Cúp Vũ Trụ! Thử thu đủ 120 ⭐ và leo hạng thật cao nhé!</p>';
    if (!kq.thang) html += '<p class="meo">💡 ' + meoThua(ctx) + '</p>';
    var nv = RDT.soNVChoNhan(sv);
    if (nv) html += '<p class="xanh nho">📜 Có ' + nv + ' nhiệm vụ đã xong, vào thẻ Nhiệm vụ để nhận thưởng!</p>';
    html += '<div class="hang">';
    if (kq.thang && ctx.loai === 'giai') {
      var g = ctx.g, i = ctx.i;
      var tiep = sv.thang[g] < 8 ? { loai: 'giai', g: g, i: sv.thang[g] } : (g < 4 ? { loai: 'giai', g: g + 1, i: sv.thang[g + 1] } : null);
      if (tiep && RDT.giaiMo(sv, tiep.g) && tiep.i < 8) html += '<button class="nut lon vang" id="kqTiep">Trận tiếp ▶</button>';
    }
    if (kq.thang && ctx.loai === 'leo') html += '<button class="nut lon vang" id="kqTiepLeo">Hạng ' + sv.hang + ' ▶</button>';
    html += '<button class="nut' + (kq.thang ? '' : ' vang') + '" id="kqLai">↻ Đấu lại</button>' +
      '<button class="nut" id="kqXuong">🔧 Xưởng</button><button class="nut" id="kqSanh">🏠 Sảnh</button></div>';
    UI.hop(html, 'ketQua khoa');
    var ve = function (tab) { UI.dongHop(); RDT.Game.veSanh(tab); };
    if ($('kqTiep')) $('kqTiep').onclick = function () {
      bam(); var g2 = ctx.g, ii = sv.thang[g2]; if (ii >= 8) { g2++; ii = sv.thang[g2]; }
      UI.giai = g2; ve('giai'); UI.truocTran({ loai: 'giai', g: g2, i: ii });
    };
    if ($('kqTiepLeo')) $('kqTiepLeo').onclick = function () { bam(); ve('leo'); UI.truocTran({ loai: 'leo', hang: sv.hang }); };
    $('kqLai').onclick = function () { bam(); ve(ctx.loai === 'leo' ? 'leo' : 'giai'); UI.truocTran(ctx); };
    $('kqXuong').onclick = function () { bam(); ve('xuong'); };
    $('kqSanh').onclick = function () { bam(); ve(ctx.loai === 'leo' ? 'leo' : 'giai'); };
  };

  function meoThua(ctx) {
    var sv = s();
    var csB = ctx.loai === 'giai' ? RDT.chiSoDoiThu(ctx.g, ctx.i) : RDT.chiSoLeoHang(ctx.hang);
    var csA = RDT.chiSoNguoiChoi(sv);
    var heTot = RDT.heKhac(csB.he);
    var meo = [];
    if (!csA.vuKhi.some(function (v) { return v.he === heTot; })) {
      var co = Object.keys(sv.so_huu).some(function (id) { return RDT.LK[id].loai === 'vukhi' && RDT.LK[id].he === heTot; });
      meo.push('Đối thủ khung ' + RDT.HE[csB.he].ten + '. ' + (co ? 'Bạn có vũ khí ' : 'Hãy tìm vũ khí ') + RDT.HE[heTot].icon + ' ' + RDT.HE[heTot].ten + ' để gây thêm sát thương!');
    }
    if (csA.quaTai > 1) meo.push('Robot đang quá tải nên chạy chậm. Thử chân hoặc lõi có tải trọng lớn hơn.');
    var re = RDT.O.map(function (o) { return sv.lap[o.id]; }).filter(Boolean).some(function (id) { return sv.oc >= RDT.giaNangCap(RDT.LK[id], sv.so_huu[id]); });
    if (re) meo.push('Bạn đủ ốc vít để nâng cấp linh kiện trong Xưởng!');
    if (RDT.leoHangMo(sv)) meo.push('Đánh Leo Hạng hoặc đấu lại đối thủ cũ để kiếm thêm ốc vít.');
    else meo.push('Đấu lại các đối thủ đã thắng để kiếm thêm ốc vít nâng cấp.');
    meo.push('Tắt Auto và tự bấm Tuyệt chiêu / Phụ kiện đúng lúc (ví dụ bật khiên khi đối thủ tung tuyệt chiêu).');
    meo.push('Mua linh kiện bậc mới ở Cửa hàng: bậc cao mạnh hơn hẳn.');
    return meo[0];
  }

  /* Cài đặt */
  UI.caiDat = function () {
    var sv = s();
    var html = '<h2>⚙️ Cài đặt</h2>' +
      '<label class="dong"><span>🔊 Âm thanh</span><button class="nut" id="cdAm">' + (sv.caiDat.amThanh ? 'Bật' : 'Tắt') + '</button></label>' +
      '<label class="dong"><span>⏩ Tốc độ trận mặc định</span><button class="nut" id="cdToc">x' + sv.caiDat.tocDo + '</button></label>' +
      '<label class="dong"><span>🤖 Auto mặc định</span><button class="nut" id="cdAuto">' + (sv.caiDat.auto ? 'Bật' : 'Tắt') + '</button></label>' +
      '<p class="nho">Đã chơi ' + sv.tk.tran + ' trận • Thắng ' + sv.tk.thang + ' • ' + Math.round(sv.tk.giayChoi / 60) + ' phút trong trận</p>' +
      '<div class="hang"><button class="nut" id="cdHD">📖 Hướng dẫn</button><button class="nut do" id="cdXoa">🗑️ Chơi lại từ đầu</button></div>' +
      '<button class="nut vang" data-dong>Xong</button>';
    UI.hop(html);
    $('cdAm').onclick = function () { sv.caiDat.amThanh = !sv.caiDat.amThanh; RDT.amThanh.batTat(sv.caiDat.amThanh); luu(); bam(); UI.caiDat(); };
    $('cdToc').onclick = function () { sv.caiDat.tocDo = sv.caiDat.tocDo % 3 + 1; luu(); bam(); UI.caiDat(); };
    $('cdAuto').onclick = function () { sv.caiDat.auto = !sv.caiDat.auto; luu(); bam(); UI.caiDat(); };
    $('cdHD').onclick = function () { bam(); UI.huongDan(); };
    $('cdXoa').onclick = function () {
      bam();
      UI.hop('<h2>Xoá toàn bộ tiến trình?</h2><p>Mọi linh kiện, ốc vít, ngôi sao sẽ mất và không lấy lại được.</p><div class="hang"><button class="nut do" id="xoaThat">Xoá hết</button><button class="nut vang" data-dong>Không xoá</button></div>');
      $('xoaThat').onclick = function () { RDT.xoaSave(); RDT.save = RDT.saveMoi(); luu(); UI.dongHop(); UI.manChao(); };
    };
  };

  /* Hướng dẫn */
  UI.huongDan = function (sau) {
    var html = '<h2>📖 Cách chơi</h2><div class="hd">' +
      '<p>🔧 <b>Lắp ráp</b> robot trong <b>Xưởng</b>: Khung, Chân, 2 Vũ khí, Lõi, Đầu, Phụ kiện. Mỗi linh kiện nâng cấp được tới +10 bằng ốc vít 🔩.</p>' +
      '<p>⚔️ <b>Trận đấu</b>: robot tự chạy và tự đánh. Bạn bấm <b>⚡ Tuyệt chiêu</b> khi thanh năng lượng đầy và <b>🧰 Phụ kiện</b> khi hồi xong. Bật <b>🤖 Auto</b> để máy tự bấm giúp, <b>⏩</b> để xem nhanh x2, x3.</p>' +
      '<div class="tamGiac"><span>🔥 Lửa</span>→<span>🛡️ Thép</span>→<span>⚡ Điện</span>→<span>🔥 Lửa</span></div>' +
      '<p>🔺 <b>Khắc hệ</b>: vũ khí <b>Lửa</b> đánh khung <b>Thép</b> mạnh hơn 30%, <b>Thép</b> khắc <b>Điện</b>, <b>Điện</b> khắc <b>Lửa</b>. Bị khắc thì chỉ gây 80%. Lửa làm cháy, Điện làm choáng.</p>' +
      '<p>🏋️ <b>Tải trọng</b>: tổng khối lượng không được vượt tải của Chân + Lõi, nếu không robot sẽ chậm chạp.</p>' +
      '<p>🏆 Thắng 8 đối thủ mỗi giải (người thứ 8 là trùm) để mở giải mới và linh kiện bậc cao hơn ở Cửa hàng. Thắng lần đầu luôn nhận một linh kiện của đối thủ!</p>' +
      '<p>⭐ Mỗi trận có 3 sao: thắng, còn ≥ 50% máu, thắng trong ' + CB.SAO_GIAY + ' giây. Sao mở màu sơn mới.</p>' +
      '<p>⌨️ Phím: <b>Q</b> tuyệt chiêu, <b>W</b> phụ kiện, <b>A</b> auto, <b>F</b> tốc độ, <b>P/Esc</b> tạm dừng.</p>' +
      '</div><button class="nut vang" id="hdXong">Đã hiểu!</button>';
    UI.hop(html, 'rong');
    $('hdXong').onclick = function () { bam(); UI.dongHop(); if (sau) sau(); };
  };
})();
