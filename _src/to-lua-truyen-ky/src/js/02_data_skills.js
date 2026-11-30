// ===== Hệ tinh thông & skill =====
G.MASTERIES = {
  sword: { name: 'Kiếm Khiên', kind: 'võ', color: '#e9f0f8', weapon: 'sword', desc: 'Cận chiến chống chịu: chém liên hoàn, đỡ đòn, làm choáng.' },
  spear: { name: 'Trường Thương', kind: 'võ', color: '#e2584f', weapon: 'spear', desc: 'Cận chiến diện rộng: quét vòng, đâm xuyên hàng.' },
  bow: { name: 'Cung Tiễn', kind: 'võ', color: '#3fd0c9', weapon: 'bow', desc: 'Tầm xa: bắn đa tiễn, bắn xuyên, mưa tên.' },
  ice: { name: 'Băng', kind: 'khí công', color: '#9edcff', desc: 'Khống chế: làm chậm, đóng băng, giáp băng.' },
  light: { name: 'Lôi', kind: 'khí công', color: '#f3dc4a', desc: 'Bùng nổ: sét lan nhiều mục tiêu, gây choáng.' },
  fire: { name: 'Hoả', kind: 'khí công', color: '#ff7a2e', desc: 'Thiêu đốt: sát thương theo thời gian, tăng công.' },
  heal: { name: 'Y Thuật', kind: 'hỗ trợ', color: '#6fe08a', desc: 'Hồi phục, giải trạng thái. Mở bằng nhiệm vụ, không tốn điểm.' },
};
G.WEAPON_MASTERIES = ['sword', 'spear', 'bow'];
G.FORCE_MASTERIES = ['ice', 'light', 'fire'];

// mul: [hệ số cấp 1, tăng mỗi bậc]; mp: [MP cấp 1, tăng mỗi bậc]
G.SKILLS = {
  // --- Kiếm Khiên
  s_slash: { name: 'Trảm Phong Kiếm', m: 'sword', req: 1, dmg: 'p', shape: 'melee', range: 50, mul: [1.6, 0.15], mp: [6, 2], cd: 1.4, desc: 'Một nhát chém mạnh.' },
  s_combo: { name: 'Liên Hoàn Trảm', m: 'sword', req: 6, dmg: 'p', shape: 'combo', hits: 3, range: 50, mul: [0.95, 0.1], mp: [14, 3], cd: 4, desc: 'Chuỗi 3 nhát chém liên tiếp.' },
  s_bash: { name: 'Khiên Chấn', m: 'sword', req: 12, dmg: 'p', shape: 'cone', range: 80, arc: 1.3, mul: [1.5, 0.12], mp: [22, 4], cd: 8, effect: { stun: 1.6 }, needShield: true, desc: 'Dập khiên phía trước, làm choáng. Cần cầm khiên.' },
  s_wall: { name: 'Thiết Bích', m: 'sword', req: 18, type: 'buff', mp: [40, 6], cd: 30, dur: 150, buff: { defPct: [30, 5], block: [10, 2] }, desc: 'Tăng phòng thủ và tỉ lệ đỡ đòn.' },
  s_whirl: { name: 'Toàn Phong Trảm', m: 'sword', req: 26, dmg: 'p', shape: 'aoeSelf', radius: 95, mul: [1.9, 0.2], mp: [45, 8], cd: 7, desc: 'Xoay kiếm chém mọi kẻ địch xung quanh.' },
  // --- Trường Thương
  p_thrust: { name: 'Đột Thích', m: 'spear', req: 1, dmg: 'p', shape: 'line', range: 120, width: 34, mul: [1.6, 0.15], mp: [7, 2], cd: 1.6, desc: 'Đâm thẳng xuyên qua các kẻ địch trên đường.' },
  p_sweep: { name: 'Hoành Tảo', m: 'spear', req: 6, dmg: 'p', shape: 'aoeSelf', radius: 100, mul: [1.25, 0.12], mp: [16, 3], cd: 4.5, desc: 'Quét thương một vòng quanh thân.' },
  p_dragon: { name: 'Long Quyển', m: 'spear', req: 12, dmg: 'p', shape: 'aoeTarget', range: 110, radius: 85, mul: [2.0, 0.18], mp: [26, 5], cd: 8, effect: { stun: 0.8 }, desc: 'Lốc xoáy đánh vào vùng mục tiêu, choáng ngắn.' },
  p_might: { name: 'Bá Thể', m: 'spear', req: 18, type: 'buff', mp: [40, 6], cd: 30, dur: 150, buff: { atkPct: [20, 4] }, desc: 'Tăng sát thương vật lý.' },
  p_break: { name: 'Thiên Quân Phá', m: 'spear', req: 26, dmg: 'p', shape: 'cone', range: 150, arc: 1.2, mul: [3.0, 0.25], mp: [55, 9], cd: 11, desc: 'Một đòn bổ hình nón cực mạnh phía trước.' },
  // --- Cung Tiễn
  b_shot: { name: 'Truy Tiễn', m: 'bow', req: 1, dmg: 'p', shape: 'proj', range: 260, mul: [1.6, 0.15], mp: [6, 2], cd: 1.4, desc: 'Bắn một mũi tên mạnh.' },
  b_triple: { name: 'Tam Liên Tiễn', m: 'bow', req: 6, dmg: 'p', shape: 'multiProj', count: 3, spread: 0.28, range: 260, mul: [1.0, 0.1], mp: [15, 3], cd: 4, desc: 'Bắn 3 mũi tên toả ra.' },
  b_pierce: { name: 'Xuyên Vân Tiễn', m: 'bow', req: 12, dmg: 'p', shape: 'pierce', range: 330, mul: [2.4, 0.2], mp: [24, 5], cd: 6, desc: 'Mũi tên xuyên qua mọi kẻ địch trên đường bay.' },
  b_eagle: { name: 'Ưng Nhãn', m: 'bow', req: 18, type: 'buff', mp: [38, 6], cd: 30, dur: 150, buff: { crit: [12, 2], rangePct: [15, 2] }, desc: 'Tăng chí mạng và tầm bắn.' },
  b_rain: { name: 'Tiễn Vũ', m: 'bow', req: 26, dmg: 'p', shape: 'rain', range: 260, radius: 90, ticks: 5, mul: [0.8, 0.08], mp: [50, 8], cd: 11, desc: 'Mưa tên trút xuống vùng mục tiêu trong 2,5 giây.' },
  // --- Băng
  i_needle: { name: 'Băng Châm', m: 'ice', req: 1, dmg: 'm', shape: 'proj', range: 230, mul: [1.5, 0.15], mp: [8, 2], cd: 1.6, effect: { slow: 2 }, desc: 'Kim băng gây sát thương và làm chậm.' },
  i_armor: { name: 'Hàn Băng Giáp', m: 'ice', req: 6, type: 'buff', mp: [30, 5], cd: 20, dur: 180, buff: { defPct: [20, 4], chill: [1, 0] }, desc: 'Tăng phòng thủ; kẻ đánh bạn bị làm chậm.' },
  i_storm: { name: 'Băng Phong Bạo', m: 'ice', req: 12, dmg: 'm', shape: 'aoeTarget', range: 220, radius: 90, mul: [1.9, 0.18], mp: [28, 5], cd: 7, effect: { slow: 3 }, desc: 'Bão băng giáng xuống vùng mục tiêu.' },
  i_freeze: { name: 'Băng Phong Ấn', m: 'ice', req: 20, dmg: 'm', shape: 'aoeSelf', radius: 110, mul: [1.6, 0.15], mp: [45, 7], cd: 14, effect: { freeze: 2.2 }, desc: 'Đóng băng mọi kẻ địch xung quanh.' },
  // --- Lôi
  l_bolt: { name: 'Lôi Kích', m: 'light', req: 1, dmg: 'm', shape: 'instant', range: 220, mul: [1.7, 0.16], mp: [9, 2], cd: 1.8, desc: 'Sét đánh thẳng vào mục tiêu.' },
  l_chain: { name: 'Liên Hoàn Lôi', m: 'light', req: 6, dmg: 'm', shape: 'chain', range: 220, jumps: 4, mul: [1.35, 0.12], mp: [18, 4], cd: 5, desc: 'Sét nhảy qua tối đa 4 mục tiêu.' },
  l_haste: { name: 'Lôi Thần Hộ Thể', m: 'light', req: 12, type: 'buff', mp: [35, 5], cd: 30, dur: 150, buff: { haste: [15, 3], speedPct: [8, 1] }, desc: 'Giảm hồi chiêu, tăng tốc chạy.' },
  l_thunder: { name: 'Thiên Lôi', m: 'light', req: 20, dmg: 'm', shape: 'aoeTarget', range: 230, radius: 95, mul: [2.8, 0.22], mp: [48, 8], cd: 12, effect: { stun: 1.2 }, desc: 'Sấm sét giáng xuống vùng mục tiêu, gây choáng.' },
  // --- Hoả
  f_ball: { name: 'Hoả Cầu', m: 'fire', req: 1, dmg: 'm', shape: 'proj', range: 230, mul: [1.5, 0.15], mp: [8, 2], cd: 1.6, effect: { burn: 3 }, desc: 'Cầu lửa gây bỏng theo thời gian.' },
  f_ring: { name: 'Liệt Hoả Hoàn', m: 'fire', req: 6, dmg: 'm', shape: 'aoeSelf', radius: 100, mul: [1.4, 0.13], mp: [18, 4], cd: 5, effect: { burn: 3 }, desc: 'Vòng lửa bùng quanh thân.' },
  f_power: { name: 'Hoả Thần Lực', m: 'fire', req: 12, type: 'buff', mp: [35, 5], cd: 30, dur: 150, buff: { atkPct: [15, 3], matkPct: [15, 3] }, desc: 'Tăng mọi sát thương.' },
  f_phoenix: { name: 'Phượng Hoàng Hoả', m: 'fire', req: 20, dmg: 'm', shape: 'aoeTarget', range: 230, radius: 100, mul: [3.0, 0.24], mp: [52, 8], cd: 14, effect: { burn: 4 }, desc: 'Phượng lửa lao xuống, thiêu cả vùng.' },
  // --- Y Thuật (theo cấp nhân vật)
  h_heal: { name: 'Hồi Xuân Thuật', m: 'heal', req: 5, type: 'heal', mp: [20, 6], cd: 10, healPct: [28, 3], desc: 'Hồi phục ngay một phần HP tối đa.' },
  h_cleanse: { name: 'Thanh Tâm Quyết', m: 'heal', req: 15, type: 'buff', mp: [30, 5], cd: 25, dur: 30, buff: { regenPct: [2, 0.4] }, cleanse: true, desc: 'Giải mọi trạng thái xấu, hồi HP liên tục 30 giây.' },
};
G.SKILL_MAX_RANK = 5;
G.skillCost = (sk, rank) => Math.round((20 + sk.req * 14) * rank); // SP để học/nâng lên bậc `rank`
G.skillVal = (pair, rank) => pair[0] + pair[1] * (rank - 1);

// Đòn đánh thường theo vũ khí
G.BASIC = {
  sword: { shape: 'melee', range: 46, cd: 0.9 },
  spear: { shape: 'melee', range: 62, cd: 1.05 },
  bow: { shape: 'proj', range: 240, cd: 1.0 },
  none: { shape: 'melee', range: 40, cd: 0.9 },
};
