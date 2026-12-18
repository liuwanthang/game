/* =====================================================================
 * GIAO DIỆN (DOM): HUD màn chơi, hộp thoại trước/sau màn, sửa vườn,
 * chọn màn, nhiệm vụ hằng ngày, cửa hàng, cài đặt, lời kể chuyện.
 * ===================================================================== */
(function (G) {
  'use strict';
  var CB = G.CB, TG = G.TRO_GIUP, HV = G.HV;
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  var UI = {};

  // ---------- Hộp thoại chung ----------
  var dongCb = null;
  UI.hop = function (o) {
    var h = $('hopThoai'), pm = $('phuMo');
    h.className = o.rong ? 'rong' : '';
    var html = '';
    if (o.dong !== false) html += '<button class="nut-dong" data-dong="1" aria-label="Đóng">✕</button>';
    if (o.tieuDe) html += '<div class="dai-tieu-de ' + (o.mau || '') + '"><h2>' + o.tieuDe + '</h2></div>';
    html += o.html || '';
    if (o.nut && o.nut.length) {
      html += '<div class="nut-hang">';
      o.nut.forEach(function (n, i) { html += '<button class="nut ' + (n.cls || 'nut-vua') + '" data-nut="' + i + '">' + n.txt + '</button>'; });
      html += '</div>';
    }
    h.innerHTML = html;
    h.classList.remove('an'); pm.classList.remove('an');
    h.scrollTop = 0;
    dongCb = o.khiDong || null;
    h.onclick = function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.dong) { G.AM.nut(); UI.dongHop(true); return; }
      if (b.dataset.nut != null) {
        var n = o.nut[+b.dataset.nut]; G.AM.nut();
        if (n.giu !== true) UI.dongHop(false);
        if (n.fn) n.fn(b);
      }
    };
    pm.onclick = function () { if (o.dong !== false) UI.dongHop(true); };
    if (o.sauKhiHien) o.sauKhiHien(h);
    return h;
  };
  UI.dongHop = function (goiCb) {
    $('hopThoai').classList.add('an'); $('phuMo').classList.add('an');
    var cb = dongCb; dongCb = null;
    if (goiCb && cb) cb();
  };
  UI.dangMoHop = function () { return !$('hopThoai').classList.contains('an'); };
  UI.thongBao = function (txt) {
    var d = document.createElement('div'); d.className = 'tb'; d.textContent = txt;
    $('thongBao').appendChild(d);
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 2500);
  };

  // ---------- Biểu tượng mục tiêu ----------
  function veIcon(cv, g0) {
    var S = 96; cv.width = cv.height = S;
    var g = cv.getContext('2d');
    g.clearRect(0, 0, S, S);
    var t = g0.t;
    if (t === 'color') g.drawImage(HV.quaSprite(g0.c, S), 0, 0);
    else if (t === 'ice') g.drawImage(HV.bangSprite(2, S), 0, 0);
    else if (t === 'lock') { g.drawImage(HV.quaSprite(3, S), 0, 0); g.drawImage(HV.dayLeoSprite(S), 0, 0); }
    else if (t === 'crate') g.drawImage(HV.thungSprite(1, S), 0, 0);
    else if (t === 'mud') g.drawImage(HV.bunSprite(S), 0, 0);
    else if (t === 'stone') g.drawImage(HV.daSprite(1, S), 0, 0);
    else if (t === 'gift') g.drawImage(HV.quaTangSprite(S), 0, 0);
    else if (t === 'seed') g.drawImage(HV.hatSprite(S), 0, 0);
  }
  UI.veIcon = veIcon;
  var TEN_MT = { color: 'Thu', ice: 'Phá băng', lock: 'Cắt dây leo', crate: 'Đập thùng', mud: 'Dọn bùn', stone: 'Phá đá thần', gift: 'Mở quà', seed: 'Đưa hạt dẻ về' };

  // ---------- HUD màn chơi ----------
  UI.dungHud = function (choi) {
    var b = choi.board, mt = $('mucTieu');
    mt.innerHTML = '';
    b.goals.forEach(function (g0, i) {
      var d = document.createElement('div'); d.className = 'muc-tieu'; d.id = 'mt' + i;
      var cv = document.createElement('canvas'); veIcon(cv, g0);
      var so = document.createElement('b'); so.textContent = b.goalLeft(g0);
      d.appendChild(cv); d.appendChild(so); mt.appendChild(d);
    });
    var tm = $('theMan');
    tm.textContent = (choi.level.kho ? '🔥 ' : '') + 'Màn ' + choi.soMan;
    tm.className = 'the-man' + (choi.level.kho ? ' kho' : '');
    UI.dungTroGiup(choi);
    UI.capNhatHud(choi);
  };
  UI.capNhatHud = function (choi) {
    if (!choi) return;
    var b = choi.board;
    $('soLuot').textContent = Math.max(0, b.moves);
    $('soLuot').parentNode.className = 'hud-luot' + (b.moves <= 5 && !choi.dangThuong ? ' it' : '');
    b.goals.forEach(function (g0, i) {
      var d = $('mt' + i); if (!d) return;
      var con = b.goalLeft(g0);
      d.querySelector('b').textContent = con > 0 ? con : '✔';
      d.classList.toggle('xong', con <= 0);
    });
    var base = choi.level.sc || 3000, max = base * CB.NGUONG_3_SAO * 1.08;
    $('diemDay').style.width = Math.min(100, b.score / max * 100) + '%';
    var moc = document.querySelectorAll('.thanh-diem .moc');
    [1, CB.NGUONG_2_SAO, CB.NGUONG_3_SAO].forEach(function (k, i) {
      moc[i].style.left = Math.min(100, (i === 0 ? base * 0.6 : base * k) / max * 100) + '%';
      moc[i].classList.toggle('dat', i === 0 ? b.isWon() || choi.dangThuong : b.score >= base * k);
    });
    $('soDiem').textContent = b.score.toLocaleString('vi-VN');
    UI.capNhatTroGiup(choi);
  };
  UI.nayMucTieu = function () {
    var ds = document.querySelectorAll('.hud-muc-tieu .muc-tieu');
    ds.forEach(function (d) { d.classList.remove('nay'); void d.offsetWidth; d.classList.add('nay'); });
  };

  // thanh trợ giúp
  var DS_TG = ['bua', 'doiCho', 'caoHang', 'xengCot'];
  UI.dungTroGiup = function (choi) {
    var w = $('troGiup'); w.innerHTML = '';
    DS_TG.forEach(function (k) {
      var b = document.createElement('button'); b.className = 'nut-tg'; b.id = 'tg_' + k; b.title = TG[k].ten + ': ' + TG[k].mo;
      b.innerHTML = TG[k].icon + '<span class="so"></span>';
      b.onclick = function () { G.app.bamTroGiup(k); };
      w.appendChild(b);
    });
    var h = document.createElement('button'); h.className = 'nut-tg'; h.id = 'tg_goiY'; h.title = 'Gợi ý nước đi (phím H)';
    h.innerHTML = '💡'; h.onclick = function () { G.AM.nut(); choi.goiYNgay(); };
    w.appendChild(h);
  };
  UI.capNhatTroGiup = function (choi) {
    var L = G.app.luu;
    DS_TG.forEach(function (k) {
      var b = $('tg_' + k); if (!b) return;
      var mo = L.manMo >= TG[k].man || choi.soMan >= TG[k].man;
      b.classList.toggle('khoa', !mo);
      b.classList.toggle('dang', choi.congCu === k);
      var so = b.querySelector('.so');
      if (!mo) { so.textContent = '🔒'; so.className = 'so'; }
      else if (L.tg[k] > 0) { so.textContent = L.tg[k]; so.className = 'so'; }
      else { so.textContent = '+'; so.className = 'so mua'; }
    });
  };

  // ---------- Trước màn ----------
  UI.truocMan = function (so) {
    var L = G.app.luu, lv = G.layMan(so), moves = G.soLuot(lv, L.caiDat.doKho);
    var b = new G.Board(lv, { seed: 1, moves: moves });
    var html = '<p><b>' + moves + ' lượt</b> · ' + (lv.kho ? '<b style="color:#c62828">Màn khó 🔥</b>' : (so <= CB.MAN_DE_TOI ? 'Dễ' : 'Thử thách')) + '</p>';
    html += '<div class="ds-muc-tieu">';
    b.goals.forEach(function (g0, i) {
      html += '<div class="muc-tieu"><canvas id="tm' + i + '"></canvas><b>' + b.goalLeft(g0) + '</b><small style="font-weight:700;color:#8d6e63">' + TEN_MT[g0.t] + '</small></div>';
    });
    html += '</div>';
    var meo = lv.meo && !L.meoDaXem[so] ? lv.meo : (lv.meo && so <= 10 ? lv.meo : null);
    if (lv.gioiThieu) html += '<div class="meo"><canvas id="meoIcon"></canvas><div><b>Mới: ' + G.VAT_CAN[lv.gioiThieu].ten + '</b><br>' + esc(G.VAT_CAN[lv.gioiThieu].mo) + '</div></div>';
    else if (meo) html += '<div class="meo">💡<div>' + esc(meo) + '</div></div>';
    var coKD = so >= TG.khoiDau.man;
    if (coKD) {
      var co = L.tg.khoiDau > 0;
      html += '<label class="cai-dat-dong" style="cursor:pointer"><span>🎁 Khởi đầu hoa <small style="display:block;font-weight:600;color:#8d6e63">Bom hoa + quả sọc lúc bắt đầu · ' +
        (co ? 'còn ' + L.tg.khoiDau : CB.GIA.khoiDau + ' xu') + '</small></span><input type="checkbox" id="chonKD" style="width:26px;height:26px"></label>';
    }
    UI.hop({
      tieuDe: 'Màn ' + so, mau: lv.kho ? 'do' : '', html: html,
      nut: [{ txt: 'Chơi!', cls: 'nut-lon nut-xanh', fn: function () {
        var kd = coKD && $('chonKD') && $('chonKD').checked;
        L.meoDaXem[so] = 1;
        G.app.vaoMan(so, kd);
      } }],
      sauKhiHien: function () {
        b.goals.forEach(function (g0, i) { veIcon($('tm' + i), g0); });
        if (lv.gioiThieu) veIcon($('meoIcon'), { t: lv.gioiThieu === 'timer' ? 'color' : lv.gioiThieu, c: 1 });
      },
    });
  };

  // ---------- Kết quả ----------
  UI.ketQua = function (thang, choi, kq) {
    var L = G.app.luu, so = choi.soMan;
    if (thang) {
      var html = '<div class="hoa-ket"><span>✿</span><span>✿</span><span>✿</span></div>';
      html += '<p>Điểm: <b>' + choi.board.score.toLocaleString('vi-VN') + '</b></p>';
      html += '<div class="phan-thuong">' + (kq.sao ? '<span>+' + kq.sao + ' ★</span>' : '') + '<span>+' + kq.xu + ' 🪙</span></div>';
      if (kq.sao) html += '<p style="font-size:15px;color:#6d4c41">Dùng ★ để sửa vườn cho bà Tư nhé!</p>';
      var nut = [];
      nut.push({ txt: '🏡 Về vườn', cls: 'nut-vua', fn: function () { G.app.veVuon(); } });
      if (so < G.TONG_MAN) nut.push({ txt: 'Màn ' + (so + 1) + ' ▶', cls: 'nut-vua nut-xanh', fn: function () { UI.truocMan(so + 1); } });
      UI.hop({ tieuDe: 'Hoàn thành!', html: html, nut: nut, dong: false,
        sauKhiHien: function (h) {
          var hs = h.querySelectorAll('.hoa-ket span');
          for (var i = 0; i < kq.hoa; i++) (function (i) { setTimeout(function () { hs[i].classList.add('dat'); G.AM.sao(i); }, 300 + i * 350); })(i);
        } });
    } else {
      var lyDo = choi.board.lost === 'timer' ? 'Quả hẹn giờ đã nổ!' : 'Hết lượt rồi!';
      var con = choi.board.goals.map(function (g0) { return choi.board.goalLeft(g0); });
      var html2 = '<p style="font-size:20px"><b>' + lyDo + '</b></p><div class="ds-muc-tieu">';
      choi.board.goals.forEach(function (g0, i) { html2 += '<div class="muc-tieu' + (con[i] <= 0 ? ' xong' : '') + '"><canvas id="kq' + i + '"></canvas><b>' + (con[i] > 0 ? con[i] : '✔') + '</b></div>'; });
      html2 += '</div>';
      var gia = CB.GIA.themLuot + choi.lanMuaLuot * CB.THEM_LUOT_TANG_GIA;
      var coSan = L.tg.themLuot > 0;
      html2 += '<p style="font-size:15px">Chỉ còn một chút nữa thôi!</p>';
      UI.hop({ tieuDe: 'Ôi, tiếc quá!', mau: 'cam', html: html2, dong: false,
        nut: [
          { txt: '+' + CB.THEM_LUOT_SO + ' lượt (' + (coSan ? 'còn ' + L.tg.themLuot : gia + ' 🪙') + ')', cls: 'nut-vua nut-xanh', giu: true, fn: function () {
            if (G.app.muaThemLuot(choi, gia)) UI.dongHop(false);
          } },
          { txt: '↻ Chơi lại', cls: 'nut-vua', fn: function () { G.app.thuaHan(choi); UI.truocMan(so); } },
          { txt: '🏡 Về vườn', cls: 'nut-vua nut-xam', fn: function () { G.app.thuaHan(choi); G.app.veVuon(); } },
        ],
        sauKhiHien: function () { choi.board.goals.forEach(function (g0, i) { veIcon($('kq' + i), g0); }); } });
    }
  };

  // ---------- Tạm dừng ----------
  UI.tamDung = function (choi) {
    var L = G.app.luu;
    UI.hop({ tieuDe: 'Tạm dừng', html: '<p>Màn ' + choi.soMan + '</p>' + dongAmThanh(L), nut: [
      { txt: '▶ Chơi tiếp', cls: 'nut-lon nut-xanh' },
      { txt: '↻ Chơi lại', cls: 'nut-vua', fn: function () { G.app.thuaHan(choi); UI.truocMan(choi.soMan); } },
      { txt: '🏡 Về vườn', cls: 'nut-vua nut-xam', fn: function () { G.app.thuaHan(choi); G.app.veVuon(); } },
    ], sauKhiHien: ganAmThanh });
  };
  function dongAmThanh(L) {
    return '<div class="cai-dat-dong"><span>🔊 Âm thanh</span><div class="phan-doan" id="pdAm"><button data-v="1" class="' + (L.caiDat.am ? 'chon' : '') + '">Bật</button><button data-v="0" class="' + (!L.caiDat.am ? 'chon' : '') + '">Tắt</button></div></div>';
  }
  function ganAmThanh() {
    var pd = $('pdAm'); if (!pd) return;
    pd.onclick = function (e) {
      var b = e.target.closest('button'); if (!b) return; e.stopPropagation();
      G.app.datCaiDat('am', b.dataset.v === '1');
      pd.querySelectorAll('button').forEach(function (x) { x.classList.toggle('chon', x === b); });
    };
  }

  // ---------- Sửa vườn ----------
  UI.suaVuon = function () {
    var L = G.app.luu, k = G.app.khuXem, khu = G.KHU_VUON[k];
    var html = '<p>Bạn có <b>' + L.sao + ' ★</b></p>';
    khu.mon.forEach(function (m, i) {
      var xong = L.vuon[m.id] != null, du = L.sao >= m.gia;
      html += '<div class="dong-viec' + (xong ? ' xong' : '') + '"><div class="ten">' + esc(m.ten) + '<small>' + (xong ? 'Đã sửa · kiểu ' + G.BIEN_THE[L.vuon[m.id]] : 'Cần ' + m.gia + ' ★') + '</small></div>' +
        '<button class="nut nut-nho ' + (xong ? 'nut-xam' : du ? 'nut-xanh' : '') + '" data-mon="' + i + '">' + (xong ? 'Đổi kiểu' : m.gia + ' ★') + '</button></div>';
    });
    var h = UI.hop({ tieuDe: '🔨 ' + khu.ten, html: html });
    h.querySelectorAll('[data-mon]').forEach(function (b) {
      b.onclick = function (e) {
        e.stopPropagation(); G.AM.nut();
        var m = khu.mon[+b.dataset.mon];
        if (L.vuon[m.id] == null && L.sao < m.gia) { UI.thongBao('Chưa đủ ★. Chơi thêm màn để nhận sao nhé!'); return; }
        UI.chonKieu(m);
      };
    });
  };
  UI.chonKieu = function (m) {
    var L = G.app.luu, chon = L.vuon[m.id] != null ? L.vuon[m.id] : 0, daSua = L.vuon[m.id] != null;
    var html = '<p>Chọn kiểu cho <b>' + esc(m.ten) + '</b></p><div class="chon-kieu">';
    for (var i = 0; i < 3; i++) html += '<button data-k="' + i + '" class="' + (i === chon ? 'chon' : '') + '"><canvas id="ck' + i + '" width="200" height="200"></canvas>' + G.BIEN_THE[i] + '</button>';
    html += '</div>';
    var raf = 0, t0 = performance.now();
    function veXem() {
      for (var i = 0; i < 3; i++) {
        var cv = $('ck' + i); if (!cv) { cancelAnimationFrame(raf); return; }
        var g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 200, 200);
        var gr = g.createLinearGradient(0, 0, 0, 200); gr.addColorStop(0, '#e3f6ff'); gr.addColorStop(1, '#c8e6c9'); g.fillStyle = gr; g.fillRect(0, 0, 200, 200);
        var vp = khungXem(m);
        g.setTransform(vp.s, 0, 0, vp.s, 100 - m.x * vp.s, 190 - (m.y + vp.dy) * vp.s);
        try { G.VE_MON[m.id](g, G.BANG_MAU_MON[i], (performance.now() - t0) / 1000, m.x, m.y); } catch (e) {}
      }
      raf = requestAnimationFrame(veXem);
    }
    UI.hop({ tieuDe: daSua ? 'Đổi kiểu' : 'Sửa ' + m.ten, mau: 'cam', html: html,
      nut: [{ txt: daSua ? 'Đổi kiểu' : 'Sửa (' + m.gia + ' ★)', cls: 'nut-lon nut-xanh', fn: function () { cancelAnimationFrame(raf); G.app.suaMon(m, chon); } }],
      khiDong: function () { cancelAnimationFrame(raf); },
      sauKhiHien: function (h) {
        h.querySelectorAll('[data-k]').forEach(function (b) {
          b.onclick = function (e) { e.stopPropagation(); chon = +b.dataset.k; G.AM.nut(); h.querySelectorAll('[data-k]').forEach(function (x) { x.classList.toggle('chon', x === b); }); };
        });
        veXem();
      } });
  };
  // khung xem trước cho từng món (tỉ lệ thu phóng)
  function khungXem(m) {
    var lon = { loiDi: [0.32, 140], hangRao: [0.2, 0], matAo: [0.3, 0], daVen: [0.28, 0], hoaSen: [0.32, 0], caKoi: [0.3, 0], cauTre: [0.55, 0],
      khungKinh: [0.42, 40], keCay: [0.6, 0], denDay: [0.3, 40], phaoHoa: [0.35, 120], dieu: [0.6, 60], buom: [0.45, 60], bacDa: [0.42, -80], toChim: [0.9, 20], choi: [0.5, 0] };
    var v = lon[m.id] || [0.78, 0];
    return { s: v[0], dy: v[1] };
  }

  // ---------- Chọn màn ----------
  UI.chonMan = function () {
    var L = G.app.luu, html = '';
    G.KHU_VUON.forEach(function (khu, k) {
      html += '<div class="nhom-khu">' + (k + 1) + '. ' + khu.ten + '</div><div class="luoi-man">';
      for (var i = khu.man[0]; i <= khu.man[1]; i++) {
        var mo = i <= L.manMo, h = L.hoa[i] || 0, lv = G.layMan(i);
        html += '<button class="o-man' + (!mo ? ' khoa' : '') + (i === L.manMo ? ' hien-tai' : '') + (lv.kho ? ' kho' : '') + '" data-so="' + i + '"' + (mo ? '' : ' disabled') + '>' + i +
          '<small>' + (mo ? (h ? '✿'.repeat(h) : '') : '🔒') + '</small></button>';
      }
      html += '</div>';
    });
    var h = UI.hop({ tieuDe: '🗺️ Chọn màn', html: html, rong: true });
    h.querySelectorAll('[data-so]').forEach(function (b) {
      b.onclick = function (e) { e.stopPropagation(); G.AM.nut(); UI.truocMan(+b.dataset.so); };
    });
    var ht = h.querySelector('.hien-tai'); if (ht) setTimeout(function () { ht.scrollIntoView({ block: 'center' }); }, 30);
  };

  // ---------- Nhiệm vụ hằng ngày ----------
  UI.hangNgay = function () {
    var nv = G.app.nhiemVuNgay(), html = '<p>Nhiệm vụ mới mỗi ngày. Hoàn thành để nhận quà!</p>';
    nv.ds.forEach(function (q, i) {
      var d = G.NHIEM_VU_NGAY[q.i], xong = q.tien >= q.n;
      var thuong = [];
      if (d.thuong.xu) thuong.push(d.thuong.xu + ' 🪙');
      if (d.thuong.sao) thuong.push(d.thuong.sao + ' ★');
      if (d.thuong.tg) thuong.push('1 ' + TG[d.thuong.tg].icon);
      html += '<div class="dong-viec' + (q.nhan ? ' xong' : '') + '"><div class="ten">' + d.mo.replace('{n}', q.n) + '<small>' + Math.min(q.tien, q.n) + '/' + q.n + ' · Quà: ' + thuong.join(' + ') + '</small>' +
        '<div class="tien-do"><i style="width:' + Math.min(100, q.tien / q.n * 100) + '%"></i></div></div>' +
        '<button class="nut nut-nho ' + (q.nhan ? 'nut-xam' : xong ? 'nut-xanh' : 'nut-xam') + '" data-nv="' + i + '"' + (!xong || q.nhan ? ' disabled' : '') + '>' + (q.nhan ? 'Đã nhận' : 'Nhận') + '</button></div>';
    });
    var h = UI.hop({ tieuDe: '📅 Hằng ngày', mau: 'tim', html: html });
    h.querySelectorAll('[data-nv]').forEach(function (b) {
      b.onclick = function (e) { e.stopPropagation(); G.app.nhanNhiemVu(+b.dataset.nv); UI.hangNgay(); };
    });
  };

  // ---------- Cửa hàng ----------
  UI.cuaHang = function (chiMot) {
    var L = G.app.luu, html = '<p>Bạn có <b>' + L.xu + ' 🪙</b></p>';
    ['bua', 'doiCho', 'caoHang', 'xengCot', 'khoiDau', 'themLuot'].forEach(function (k) {
      if (chiMot && chiMot !== k) return;
      var mo = L.manMo >= TG[k].man;
      html += '<div class="dong-viec"><div style="font-size:32px">' + TG[k].icon + '</div><div class="ten">' + TG[k].ten + ' <small>' + esc(TG[k].mo) + (mo ? ' · Đang có: ' + L.tg[k] : ' · Mở ở màn ' + TG[k].man) + '</small></div>' +
        '<button class="nut nut-nho ' + (mo && L.xu >= CB.GIA[k] ? 'nut-xanh' : 'nut-xam') + '" data-mua="' + k + '"' + (mo ? '' : ' disabled') + '>' + CB.GIA[k] + ' 🪙</button></div>';
    });
    var h = UI.hop({ tieuDe: '🛒 Cửa hàng', mau: 'cam', html: html });
    h.querySelectorAll('[data-mua]').forEach(function (b) {
      b.onclick = function (e) {
        e.stopPropagation();
        if (G.app.muaTroGiup(b.dataset.mua)) { if (chiMot) UI.dongHop(false); else UI.cuaHang(); }
      };
    });
  };

  // ---------- Cài đặt ----------
  UI.caiDat = function () {
    var L = G.app.luu, dk = L.caiDat.doKho;
    var html = dongAmThanh(L) +
      '<div class="cai-dat-dong"><span>🎯 Độ khó<small style="display:block;font-weight:600;color:#8d6e63">Dễ: thêm 30% lượt · Khó: bớt lượt</small></span><div class="phan-doan" id="pdKho">' +
      ['de', 'thuong', 'kho'].map(function (k) { return '<button data-v="' + k + '" class="' + (dk === k ? 'chon' : '') + '">' + { de: 'Dễ', thuong: 'Thường', kho: 'Khó' }[k] + '</button>'; }).join('') + '</div></div>' +
      '<p style="font-size:14px;color:#6d4c41">Tiến trình tự lưu trên trình duyệt này.<br>Đã thắng ' + L.tk.thang + ' màn · ' + Object.keys(L.vuon).length + '/40 món đã sửa.</p>';
    UI.hop({ tieuDe: '⚙️ Cài đặt', html: html, nut: [
      { txt: 'Xoá tiến trình', cls: 'nut-nho nut-do', fn: function () {
        UI.hop({ tieuDe: 'Xoá hết?', mau: 'do', html: '<p>Mọi màn đã qua, sao, xu và khu vườn sẽ bị xoá. Không thể khôi phục.</p>', nut: [
          { txt: 'Giữ lại', cls: 'nut-vua nut-xanh' },
          { txt: 'Xoá', cls: 'nut-vua nut-do', fn: function () { G.app.xoaTienTrinh(); } },
        ] });
      } },
      { txt: 'Xong', cls: 'nut-vua nut-xanh' },
    ], sauKhiHien: function () {
      ganAmThanh();
      var pd = $('pdKho');
      pd.onclick = function (e) {
        var b = e.target.closest('button'); if (!b) return; e.stopPropagation();
        G.app.datCaiDat('doKho', b.dataset.v);
        pd.querySelectorAll('button').forEach(function (x) { x.classList.toggle('chon', x === b); });
      };
    } });
  };

  // ---------- Lời kể (bà Tư) ----------
  UI.truyen = function (tieuDe, loi, xong) {
    var html = '<div class="nhan-vat"><canvas id="cvBa" width="168" height="220"></canvas><p>' + esc(loi) + '</p></div>';
    var raf = 0, t0 = performance.now();
    function ve() {
      var cv = $('cvBa'); if (!cv) return;
      var g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 168, 220);
      g.setTransform(1.4, 0, 0, 1.4, 0, 0);
      var t = (performance.now() - t0) / 1000;
      G.veBaTu(g, 40, 150, t); G.veBeNa(g, 92, 154, t);
      raf = requestAnimationFrame(ve);
    }
    UI.hop({ tieuDe: tieuDe, html: html, dong: false, nut: [{ txt: 'Tiếp tục', cls: 'nut-vua nut-xanh', fn: function () { cancelAnimationFrame(raf); if (xong) xong(); } }], sauKhiHien: ve });
  };

  G.UI = UI;
})(window.VTC = window.VTC || {});
