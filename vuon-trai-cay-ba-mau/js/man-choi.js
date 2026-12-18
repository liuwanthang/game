/* =====================================================================
 * 150 MÀN CHƠI — được tạo theo công thức cố định (cùng hạt giống → cùng
 * màn), rồi số lượt và mốc điểm được hiệu chỉnh bằng bot (js/hieu-chinh.js).
 * ---------------------------------------------------------------------
 * Ký hiệu bố cục (o):  . quả thường   x ô trống   c/C/K thùng 1/2/3 lớp
 *   l quả bị dây leo   m bùn   s/S đá thần 1/2 lớp   g hộp quà
 *   n hạt dẻ           t quả hẹn giờ
 * Lớp băng (ice): 0 không có, 1 băng mỏng, 2 băng dày.
 * Mục tiêu (goals): {t:'color',c,n} {t:'ice'} {t:'crate'} {t:'lock'}
 *   {t:'mud'} {t:'stone'} {t:'gift'} {t:'seed',n}
 * ===================================================================== */
(function (G) {
  'use strict';
  var CB = G.CB, VC = G.VAT_CAN;
  var TONG_MAN = 150;

  // Mẹo hiện ở đầu một số màn để dạy cách chơi
  var MEO = {
    1: 'Vuốt (hoặc kéo) một quả sang ô bên cạnh để xếp 3 quả cùng loại thành hàng.',
    2: 'Xếp 4 quả thẳng hàng sẽ tạo QUẢ SỌC: phá cả một hàng hoặc một cột!',
    4: 'Xếp hình chữ L hoặc T để tạo BOM HOA, nổ tung một vùng xung quanh.',
    5: 'Xếp 4 quả thành hình vuông để tạo ONG MẬT: ong tự bay tới chỗ cần phá nhất.',
    7: 'Xếp 5 quả thẳng hàng tạo CẦU VỒNG. Đổi chỗ cầu vồng với một quả để phá hết quả cùng màu!',
    9: 'Đổi chỗ hai quả đặc biệt cạnh nhau để tạo tổ hợp cực mạnh.',
  };

  // ---------- Hình dạng bàn cờ ----------
  function hinhDang(ten, R, C) {
    var m = [], r, c, cr = (R - 1) / 2, cc = (C - 1) / 2;
    for (r = 0; r < R; r++) {
      var s = '';
      for (c = 0; c < C; c++) {
        var on = true, dr = Math.abs(r - cr), dc = Math.abs(c - cc);
        switch (ten) {
          case 'goc': on = !((r === 0 || r === R - 1) && (c === 0 || c === C - 1)); break;
          case 'goc2': on = (Math.min(r, R - 1 - r) + Math.min(c, C - 1 - c)) >= 2; break;
          case 'thoi': on = dr + dc <= Math.max(R, C) / 2 + 0.6; break;
          case 'vong': on = !(dr <= 0.6 && dc <= 0.6); break;
          case 'vong3': on = !(dr <= 1 && dc <= 1 && R >= 8); break;
          case 'dongho': on = !(dr <= 1.2 && dc >= cc - 0.5 && dc > 0.6); break;
          case 'chuthap': on = !(dr >= cr - 1.4 && dc >= cc - 1.4); break;
          case 'doi': on = !(dc <= 0.6 && r < R - 2 && r > 1); break;
          case 'chuU': on = !(r < R / 2 - 0.5 && dc <= 1.2 && r >= 1); break;
          case 'tim': {
            var top = (r === 0 && (dc < 0.6 || dc > cc - 0.6)) || (r === R - 1 && dc > 1.2) || (r === R - 2 && dc > 2.2) || (r === R - 3 && dc > 3.2 && C >= 9);
            on = !top; break;
          }
          case 'baccau': on = !(r < 2 && dc > cc - 1.6) && !(r === 2 && dc > cc - 0.6); break;
          default: on = true;
        }
        s += on ? '.' : 'x';
      }
      m.push(s);
    }
    return m;
  }
  var HINH = ['vuong', 'goc', 'thoi', 'vong', 'dongho', 'chuthap', 'doi', 'chuU', 'tim', 'baccau', 'vong3', 'goc2'];

  // ---------- Tiện ích đặt ô đối xứng ----------
  function setCh(rows, r, c, ch) {
    rows[r] = rows[r].substring(0, c) + ch + rows[r].substring(c + 1);
  }
  function setSym(rows, r, c, ch, C) {
    if (rows[r].charAt(c) !== '.') return;
    setCh(rows, r, c, ch);
    var m = C - 1 - c;
    if (rows[r].charAt(m) === '.') setCh(rows, r, m, ch);
  }

  // ---------- Tạo một màn ----------
  function taoMan(i, qty) {
    var rng = G.taoRng(i * 7919 + 1234);
    function ri(a, b) { return a + Math.floor(rng() * (b - a + 1)); }
    function pick(arr) { return arr[Math.floor(rng() * arr.length)]; }

    var de = i <= CB.MAN_DE_TOI;
    var moiGT = Object.keys(VC).some(function (k) { return VC[k].man === i; });
    // "Màn khó": mỗi màn chẵn chục (và màn đuôi 5 sau màn 90), trừ màn giới thiệu vật cản mới
    var kho = !de && !moiGT && (i % 10 === 0 || i % 10 === 5 && i > 90);
    var vung = Math.floor((i - 1) / 30);

    // kích thước
    var R, C;
    if (i <= 6) { R = 7; C = 7; }
    else if (i <= 20) { R = 8; C = 8; }
    else if (i <= 45) { R = pick([8, 9]); C = pick([8, 9]); }
    else { R = 9; C = 9; }
    if (C === 8 && R === 9 && rng() < 0.5) R = 8;

    // hình dạng
    var hinh = 'vuong';
    if (i > 3) hinh = (i <= 12) ? pick(['vuong', 'goc', 'vuong']) : pick(HINH);
    var o = hinhDang(hinh, R, C);
    var ice = o.map(function (s) { return s.replace(/./g, '0'); });

    // số màu

    // cơ chế đã mở
    var mo = Object.keys(VC).filter(function (k) { return VC[k].man <= i; });
    var gioiThieu = null;
    Object.keys(VC).forEach(function (k) { if (VC[k].man === i) gioiThieu = k; });

    // chọn loại mục tiêu
    var loai = [];
    if (gioiThieu) loai.push(gioiThieu === 'timer' ? 'color' : gioiThieu);
    else if (i <= 2) loai.push('color');
    else {
      var soMT = de ? (rng() < 0.3 ? 2 : 1) : (kho ? 2 + (i > 100 ? 1 : 0) : (rng() < 0.55 ? 2 : 1));
      var pool = ['color'].concat(mo.filter(function (k) { return k !== 'timer'; }));
      // ưu tiên cơ chế mới mở gần đây
      while (loai.length < soMT && pool.length) {
        var k2 = (rng() < 0.35 && mo.length) ? pick(mo.slice(-3)) : pick(pool);
        if (k2 === 'timer') k2 = 'color';
        if (loai.indexOf(k2) < 0) loai.push(k2);
        else pool = pool.filter(function (x) { return x !== k2; });
      }
    }

    // hộp quà mở ra quả đặc biệt nên dễ — luôn đi kèm một mục tiêu khác
    if (loai.length === 1 && loai[0] === 'gift') loai.push(i % 2 ? 'color' : (mo.indexOf('ice') >= 0 ? 'ice' : 'color'));

    // số màu: 6 màu chỉ dùng cho màn không có đá thần / hạt dẻ / bùn (quá khó)
    var mau = 4;
    if (i > 12) mau = 5;
    var nang6 = loai.some(function (k) { return k === 'stone' || k === 'seed' || k === 'mud'; });
    if (!de && !nang6 && (kho || (i > 100 && i % 3 === 0))) mau = 6;

    // ô hợp lệ (không phải ô trống)
    function cells(filter) {
      var out = [];
      for (var r = 0; r < R; r++) for (var c = 0; c < C; c++)
        if (o[r].charAt(c) === '.' && (!filter || filter(r, c))) out.push([r, c]);
      return out;
    }
    var nang = de ? 0 : Math.min(1, (i - CB.MAN_DE_TOI) / 90); // 0 → 1 theo tiến độ
    var goals = [];
    var level = { so: i, rows: R, cols: C, colors: mau, kho: kho, vung: vung, hinh: hinh };
    var Q = qty || 1; // hệ số lượng mục tiêu (bot hiệu chỉnh)

    // mỗi phần dùng một bộ ngẫu nhiên riêng để thay Q không làm đổi phần khác
    function rs(ten) { var h = 0; for (var z = 0; z < ten.length; z++) h = (h * 31 + ten.charCodeAt(z)) | 0; return G.taoRng(i * 7919 + h); }
    function tron(list, rr) { for (var z = list.length - 1; z > 0; z--) { var j = Math.floor(rr() * (z + 1)); var t = list[z]; list[z] = list[j]; list[j] = t; } return list; }
    // đặt ký tự lên n ô đầu danh sách (kèm ô đối xứng)
    function datO(rows, list, n, ch, sym) {
      var dat = 0;
      for (var z = 0; z < list.length && dat < n; z++) {
        var rc = list[z];
        if (rows === o ? o[rc[0]].charAt(rc[1]) !== '.' : rows[rc[0]].charAt(rc[1]) !== '0') continue;
        setCh(rows, rc[0], rc[1], ch); dat++;
        var m = C - 1 - rc[1];
        if (sym && m !== rc[1] && o[rc[0]].charAt(m) === '.' && (rows === o || rows[rc[0]].charAt(m) === '0')) { setCh(rows, rc[0], m, ch); dat++; }
      }
      return dat;
    }

    loai.forEach(function (t) {
      var rr = rs(t);
      function ri2(a, b) { return a + Math.floor(rr() * (b - a + 1)); }
      switch (t) {
        case 'color': {
          var soMau = (de || rr() < 0.5) ? 1 : 2;
          var used = {};
          for (var k = 0; k < soMau; k++) {
            var cc;
            do { cc = ri2(0, mau - 1); } while (used[cc]);
            used[cc] = 1;
            var n = de ? ri2(14, 22) + Math.floor(i / 2) : ri2(30, 40) + Math.floor(nang * 20);
            if (soMau === 2) n = n * 0.7;
            goals.push({ t: 'color', c: cc, n: Math.max(6, Math.round(n * Q)) });
          }
          break;
        }
        case 'ice': {
          var kieu = ['duoi', 'banco', 'giua', 'ngaunhien'][ri2(0, 3)];
          var day = (!de && rr() < 0.3 + nang * 0.5) ? '2' : '1';
          var uu = tron(cells(function (r, c) {
            if (kieu === 'duoi') return r >= R - 4;
            if (kieu === 'banco') return (r + c) % 2 === 0 && r >= 2;
            if (kieu === 'giua') return Math.abs(r - (R - 1) / 2) <= 2.1 && Math.abs(c - (C - 1) / 2) <= 2.6;
            return false;
          }), rr);
          var con = tron(cells(), rr);
          var base = de ? 14 : 22;
          datO(ice, uu.concat(con), Math.max(4, Math.round(base * Q)), day, true);
          goals.push({ t: 'ice' });
          break;
        }
        case 'crate': {
          var hp = de ? 'c' : ['c', 'C', 'C', 'K'][ri2(0, nang > 0.4 ? 3 : 1)];
          var ds = cells(function (r) { return r >= 3; });
          ds.sort(function (a, b) { return b[0] - a[0] || Math.abs(a[1] - (C - 1) / 2) - Math.abs(b[1] - (C - 1) / 2); });
          var nC = Math.max(3, Math.round((de ? 10 : 16) * Q));
          datO(o, ds, nC, hp, true);
          goals.push({ t: 'crate' });
          break;
        }
        case 'lock': {
          var nL = Math.max(3, Math.round((de ? 10 : 16) * Q));
          datO(o, tron(cells(), rr), nL, 'l', true);
          goals.push({ t: 'lock' });
          break;
        }
        case 'seed': {
          var nS = Math.max(1, Math.round((de ? 2.5 : 3.5) * Q));
          var top = cells(function (r, c) { return r === 0 || (r === 1 && o[0].charAt(c) === 'x'); });
          var sp = top[Math.floor(rr() * top.length)];
          if (sp) setCh(o, sp[0], sp[1], 'n');
          goals.push({ t: 'seed', n: nS });
          break;
        }
        case 'gift': {
          var nG = de ? 6 : 8; // không nhân Q: hộp quà làm màn dễ hơn
          datO(o, tron(cells(function (r) { return r >= 2; }), rr), nG, 'g', true);
          goals.push({ t: 'gift' });
          break;
        }
        case 'mud': {
          var nM = Math.max(2, Math.round((4 + nang * 4) * Q));
          var dsM = tron(cells(function (r) { return r >= R - 3; }), rr);
          dsM.sort(function (a, b) { return b[0] - a[0]; });
          datO(o, dsM, nM, 'm', true);
          goals.push({ t: 'mud' });
          break;
        }
        case 'stone': {
          var nSt = Math.max(2, Math.round((4 + nang * 3) * Q));
          var hpS = nang > 0.5 && rr() < 0.5 ? 'S' : 's';
          datO(o, tron(cells(function (r) { return r >= 2 && r < R - 1; }), rr), nSt, hpS, true);
          goals.push({ t: 'stone' });
          break;
        }
      }
    });

    // Vật cản phụ (không phải mục tiêu) cho màn sau giai đoạn dễ
    rng = rs('phu');
    if (!de && rng() < 0.35 + nang * 0.3) {
      var phu = pick(mo.filter(function (k) { return k === 'crate' || k === 'lock' || k === 'stone'; }));
      if (phu && loai.indexOf(phu) < 0) {
        var ch = phu === 'crate' ? 'c' : phu === 'lock' ? 'l' : 's';
        var nP = ri(2, 4);
        for (var f = 0; f < nP; f++) {
          var pp = pick(cells(function (r) { return r >= 3; }));
          if (pp) setSym(o, pp[0], pp[1], ch, C);
        }
      }
    }

    // Quả hẹn giờ (từ màn giới thiệu trở đi, thỉnh thoảng)
    rng = rs('hengio');
    if (i === VC.timer.man || (i > VC.timer.man && (kho || rng() < 0.3))) {
      var nT = i === VC.timer.man ? 1 : ri(1, 2);
      for (var h = 0; h < nT; h++) {
        var tt = pick(cells(function (r) { return r >= 1 && r <= 3; }));
        if (tt) setCh(o, tt[0], tt[1], 't');
      }
      level.timer = i === VC.timer.man ? 18 : Math.max(9, 16 - Math.floor(nang * 6));
      level.timers = nT + (i === VC.timer.man ? 1 : ri(1, 3));
    }

    // đảm bảo mục tiêu màu luôn hợp lệ, gộp mục tiêu trùng
    level.o = o;
    level.ice = ice;
    level.goals = goals.slice(0, 3);
    level.gioiThieu = gioiThieu;
    level.meo = MEO[i] || (gioiThieu ? VC[gioiThieu].mo : null);

    // số lượt tạm (được ghi đè bởi bảng hiệu chỉnh)
    level.moves = de ? 30 : 25;
    level.sc = 3000;
    var hc = G.HIEU_CHINH && G.HIEU_CHINH[i];
    if (hc && qty == null) return taoMan(i, hc[2]);
    if (hc) {
      level.moves = hc[0]; level.sc = hc[1];
      // sau giai đoạn làm quen: bớt dần lượt để độ khó tăng theo tiến độ (×0.97 → ×0.90)
      if (!de) level.moves = Math.max(8, Math.round(hc[0] * (CB.HE_SO_LUOT_SAU_DE - CB.GIAM_LUOT_THEO_TIEN_DO * nang)));
    }
    return level;
  }

  var cache = {};
  function layMan(i) {
    if (!cache[i]) cache[i] = taoMan(i);
    // trả bản sao nông để phần chơi có thể đổi số lượt
    var L = cache[i], o = {};
    for (var k in L) o[k] = L[k];
    return o;
  }

  // số lượt thực tế theo mức độ khó người chơi chọn
  function soLuot(level, doKho) {
    var hs = CB.HE_SO_LUOT[doKho] || 1;
    return Math.max(CB.LUOT_TOI_THIEU, Math.round(level.moves * hs));
  }

  G.TONG_MAN = TONG_MAN;
  G.layMan = layMan;
  G.taoMan = taoMan;
  G.soLuot = soLuot;
  G.hinhDang = hinhDang;
})(typeof window !== 'undefined' ? (window.VTC = window.VTC || {}) : (global.VTC = global.VTC || {}));
