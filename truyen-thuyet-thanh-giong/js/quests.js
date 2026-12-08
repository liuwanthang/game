/* =====================================================================
   HỘI THOẠI NPC, NHIỆM VỤ PHỤ, CỬA HÀNG, LÒ RÈN
   ===================================================================== */
'use strict';
(function () {
  var B = TG.BALANCE;

  // Lời thoại thường ngày (gợi ý cách chơi)
  var IDLE = {
    me: ['Con đi đường cẩn thận nhé. Mệt thì về nhà, mẹ nấu cơm cho.'],
    thoren: ['Lò rèn của bác luôn đỏ lửa. Có Mảnh Sắt Thần thì mang về đây!'],
    ongdo: ['Chữ nghĩa cũng như võ nghệ, phải luyện mỗi ngày.'],
    truonglang: ['Giặc Ân đang kéo đến. Cả làng trông cậy vào cháu đấy!',
      'Nghe nói trong Hang Rừng Tre có chiếc Nón Lá thần, ném ra rồi tự bay về.'],
    hangxen: [],
    hangnuoc: ['Uống bát nước chè xanh cho mát nào! Mệt thì nghỉ chút đã.'],
    laido: ['Ngày xưa sông này có cầu, nay giặc phá mất rồi. May có công tắc hạ cầu bên bờ đông.'],
    beti: ['Anh Gióng ơi, chém bụi cỏ hay rơi ra tiền đấy!'],
    thaylang: ['Rừng Thẳm tối lắm, nhiều Ma Trơi. Ma Trơi sợ lửa của Đèn Dầu.'],
    thosan: ['Phía tây rừng có vực sâu. Người ta đồn có đôi Giày Cỏ thần nhảy qua được.'],
    thoda: ['Mỏ Đá bị đá nứt chắn cửa. Phải có Roi Sắt mới đập vỡ được.'],
    haisen: ['Thủy Cung nằm dưới đáy Hồ Tây. Thuồng Luồng ở đó dữ lắm.'],
    nguda: ['Cua Đá bò ngang nhanh lắm, cháu đứng chặn đầu mà đánh.'],
    trinhsat: ['Thành Giặc Ân ở phía tây Núi Sóc, cổng thành rất chắc chắn.'],
  };

  function say(g, id, lines, choices) {
    g.ui.dialog({ title: TG.NPCS[id].name, lines: lines, choices: choices, npc: id });
  }

  // Trạng thái nhiệm vụ đã đủ điều kiện trả chưa
  function questReady(s, qid) {
    var q = s.quests[qid], Q = TG.QUESTS[qid];
    if (!q || q.st !== 'active') return false;
    if (Q.type === 'kill') return q.n >= Q.count;
    if (Q.type === 'fetch') return Object.keys(q.got || {}).length >= Q.items.length;
    return false;
  }
  TG.questReady = questReady;

  function giveReward(g, qid) {
    var s = g.save, Q = TG.QUESTS[qid], r = Q.reward;
    s.quests[qid].st = 'done';
    var msgs = [];
    if (r.coins) { g.addCoins(r.coins); msgs.push('+' + r.coins + ' xu'); }
    if (r.bottle) { s.bottles += r.bottle; s.potions += r.bottle; msgs.push('+1 bình thuốc'); }
    if (r.sharpen) { s.staffLv = Math.min(3, s.staffLv + 1); msgs.push('Gậy sắc hơn'); }
    if (msgs.length) g.ui.toast('Phần thưởng: ' + msgs.join(', '));
    g.ui.sfx('fanfare');
    if (r.heart) g.gainPiece('q:' + r.heart);
    g.ui.hud();
    g.autosave();
  }

  TG.talk = function (g, id) {
    var s = g.save;
    // 1. Người nhận thư / mật thư
    for (var qid in TG.QUESTS) {
      var Q = TG.QUESTS[qid];
      if (Q.type === 'deliver' && Q.to === id && s.quests[qid] && s.quests[qid].st === 'active') {
        say(g, id, [Q.done]);
        giveReward(g, qid);
        return;
      }
    }
    // 2. Cửa hàng & lò rèn
    if (id === 'hangxen') return shop(g);
    if (id === 'thoren') return smith(g);
    // 3. Người giao nhiệm vụ
    for (qid in TG.QUESTS) {
      Q = TG.QUESTS[qid];
      if (Q.giver !== id) continue;
      var q = s.quests[qid];
      if (!q) {
        // nhận nhiệm vụ
        say(g, id, [Q.ask], [
          { label: 'Cháu sẽ giúp!', act: function () {
            s.quests[qid] = { st: 'active', n: 0, got: {} };
            g.ui.toast('Nhận nhiệm vụ: ' + Q.name);
            g.ui.sfx('tick');
            // hiện đồ nhiệm vụ ở màn hiện tại (nếu có)
            g.refreshItems();
            g.autosave();
          } },
          { label: 'Để sau ạ', act: function () {} },
        ]);
        return;
      }
      if (q.st === 'active') {
        if (questReady(s, qid)) { say(g, id, [Q.done]); giveReward(g, qid); return; }
        var prog = Q.type === 'kill' ? ('Đã diệt ' + q.n + '/' + Q.count + ' ' + TG.ENEMIES[Q.target].name + '.') :
          Q.type === 'fetch' ? ('Đã tìm được ' + Object.keys(q.got || {}).length + '/' + Q.items.length + ' ' + Q.itemName + '.') :
          ('Hãy mang ' + Q.itemName + ' tới ' + TG.NPCS[Q.to].name + '.');
        say(g, id, [Q.ask, prog]);
        return;
      }
    }
    // 4. Nói chuyện thường
    var lines = (IDLE[id] || ['Chào cháu!']).slice();
    if (id === 'me') lines = [lines[0], 'Mẹ nghe nói: ' + TG.mainGoal(s)];
    var line = lines.length > 1 && id !== 'me' ? [lines[Math.floor(Math.random() * lines.length)]] : lines;
    say(g, id, line);
  };

  /* ---------- Cửa hàng Cô Hàng Xén ---------- */
  function shop(g) {
    var s = g.save, id = 'hangxen';
    var choices = [];
    if (s.bottles > s.potions) {
      choices.push({ label: 'Đổ đầy 1 bình thuốc (' + B.PRICE_POTION + ' xu)', act: function () {
        if (s.coins < B.PRICE_POTION) { g.ui.toast('Chưa đủ tiền!'); return; }
        g.addCoins(-B.PRICE_POTION); s.potions++; g.ui.sfx('coin'); g.ui.toast('Đã đổ đầy bình thuốc 🧪'); g.ui.hud(); g.autosave();
      } });
    }
    choices.push({ label: 'Chào cô ạ', act: function () {} });
    var lines = ['Cô có thuốc quý đựng trong bình. Khi cháu ngất đi, thuốc sẽ tự hồi đầy máu.'];
    if (!s.bottles) lines.push('Nhưng cháu chưa có bình đựng. Mẹ cháu có một chiếc bình đấy, giúp mẹ việc gì đó đi.');
    else lines.push('Cháu đang có ' + s.potions + '/' + s.bottles + ' bình đầy.');
    say(g, id, lines, choices);
  }

  /* ---------- Lò rèn Bác Thợ Rèn ---------- */
  function smith(g) {
    var s = g.save, id = 'thoren', it = s.items;
    var forge = null;
    if (s.iron >= B.FORGE_STAFF && !it.roi) forge = { item: 'roi', text: 'Hai Mảnh Sắt Thần! Để bác rèn cho cháu cây Roi Sắt. Đánh mạnh gấp đôi, đập vỡ được đá nứt!' };
    else if (s.iron >= B.FORGE_ARMOR && !it.giap) forge = { item: 'giap', text: 'Bốn mảnh rồi! Bác rèn cho cháu bộ Áo Giáp Sắt, giặc đánh chỉ đau một nửa!' };
    else if (s.iron >= B.FORGE_HORSE && !it.ngua) forge = { item: 'ngua', text: 'Đủ sáu mảnh! Đây là Ngựa Sắt biết phun lửa! Cháu hãy vươn vai thành tráng sĩ, ra trận đánh giặc Ân!' };
    if (forge) {
      say(g, id, [forge.text], [{ label: 'Rèn ngay!', act: function () {
        s.items[forge.item] = true;
        g.ui.sfx('anvil');
        var I = TG.ITEMS[forge.item];
        g.ui.dialog({ title: 'Bảo vật: ' + I.name, lines: [I.desc], icon: forge.item });
        g.ui.hud(); g.autosave();
      } }]);
      return;
    }
    var choices = [];
    var shopLv = s.flags.sharpenBought || 0;
    if (shopLv < B.PRICE_SHARPEN.length && s.staffLv < 3) {
      var price = B.PRICE_SHARPEN[shopLv];
      choices.push({ label: 'Mài gậy sắc hơn (' + price + ' xu)', act: function () {
        if (s.coins < price) { g.ui.toast('Chưa đủ tiền!'); return; }
        g.addCoins(-price); s.staffLv++; s.flags.sharpenBought = shopLv + 1;
        g.ui.sfx('anvil'); g.ui.toast('Gậy đã sắc hơn! Sát thương +1'); g.ui.hud(); g.autosave();
      } });
    }
    choices.push({ label: 'Cháu chào bác', act: function () {} });
    var need = !it.roi ? 'Mang về 2 Mảnh Sắt Thần, bác rèn Roi Sắt.' : !it.giap ? 'Có 4 Mảnh Sắt Thần, bác rèn Áo Giáp Sắt.' : !it.ngua ? 'Đủ 6 Mảnh Sắt Thần, bác rèn Ngựa Sắt!' : 'Bác đã rèn đủ cả rồi. Ra trận thôi!';
    say(g, id, ['Cháu đang có ' + s.iron + '/6 Mảnh Sắt Thần. ' + need, 'Bác cũng mài gậy cho sắc hơn nếu cháu có tiền.'], choices);
  }

  /* ---------- Danh sách nhiệm vụ cho menu ---------- */
  TG.questLog = function (s) {
    var out = [];
    TG.QUEST_ORDER.forEach(function (qid) {
      var q = s.quests[qid], Q = TG.QUESTS[qid];
      if (!q) return;
      var prog = '';
      if (q.st === 'done') prog = 'Hoàn thành ✔';
      else if (Q.type === 'kill') prog = q.n + '/' + Q.count + ' ' + TG.ENEMIES[Q.target].name + (questReady(s, qid) ? ' — về gặp ' + TG.NPCS[Q.giver].name : '');
      else if (Q.type === 'fetch') prog = Object.keys(q.got || {}).length + '/' + Q.items.length + ' ' + Q.itemName + (questReady(s, qid) ? ' — về gặp ' + TG.NPCS[Q.giver].name : '');
      else prog = 'Mang ' + Q.itemName + ' tới ' + TG.NPCS[Q.to].name;
      out.push({ name: Q.name, giver: TG.NPCS[Q.giver].name, prog: prog, done: q.st === 'done' });
    });
    return out;
  };
})();
