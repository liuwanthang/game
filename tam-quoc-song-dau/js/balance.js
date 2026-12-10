/* =====================================================================
   TAM QUỐC SONG ĐẤU — KHỐI HẰNG SỐ CÂN BẰNG
   ---------------------------------------------------------------------
   Mọi con số ảnh hưởng tới độ khó đều nằm ở đây để dễ chỉnh.
   - 4 trận đầu (≈ 30% chiến dịch, ≈ 30–40 phút chơi) là giai đoạn làm quen:
     địch yếu, tướng địch phản xạ chậm, ít đỡ đòn.
   - Từ trận 5 trở đi độ khó tăng rõ rệt: hệ số sức mạnh nhảy vọt,
     lính đông hơn, có cung/nỏ/hoả binh, tướng địch đỡ đòn và ra chiêu nhiều.
   ===================================================================== */
var TQ = globalThis.TQ = globalThis.TQ || {};

TQ.CB = {
  /* ---------- Tướng của người chơi ---------- */
  HERO_LV_MAX: 40,
  HERO_GROW_HP: 0.085,      // +8,5% máu gốc mỗi cấp
  HERO_GROW_ATK: 0.075,     // +7,5% công gốc mỗi cấp
  HERO_GROW_DEF: 0.06,      // +6% thủ gốc mỗi cấp
  XP_NEED: lv => Math.floor(60 * Math.pow(lv, 1.5)), // kinh nghiệm cần để lên cấp kế tiếp
  SKILL_UNLOCK_LV: [1, 1, 4, 8, 13, 18],               // cấp mở 6 chiêu của mỗi tướng
  DEF_K: 100,               // sát thương nhận = gốc × DEF_K / (DEF_K + thủ)
  CRIT_BASE: 0.06, CRIT_MULT: 1.6,

  /* ---------- Rèn đồ (Doanh trại) ---------- */
  WPN_MAX: 10, WPN_ATK: 0.08,            // mỗi cấp vũ khí +8% công
  WPN_COST: l => 120 + l * l * 90,       // giá rèn lên cấp l+1
  ARM_MAX: 10, ARM_HP: 0.07, ARM_DEF: 4, // mỗi cấp giáp +7% máu, +4 thủ
  ARM_COST: l => 100 + l * l * 80,
  HORSE_MAX: 5, HORSE_SPD: 0.06,         // mỗi cấp ngựa +6% tốc chạy ở chiến trường
  HORSE_COST: l => 200 + l * 260,
  TREASURE_SLOTS: 2,
  LOOT_SLOTS: 2,                       // số chiến lợi phẩm tướng đeo cùng lúc
  LOOT_UP_CHANCE: 0.4,                // hạ lại tướng đã có đồ: 40% nâng đồ lên 1 cấp (tối đa 3)
  LOOT_LV_BONUS: 0.5,                 // mỗi cấp đồ +50% hiệu quả gốc
  ARENA_LOOT_CHANCE: 0.25,            // thắng ở đấu trường: 25% rơi đồ của đối thủ

  /* ---------- Chiến trường (phiêu lưu) ---------- */
  FIELD_HERO_SPEED: 190,      // px/giây
  FIELD_DASH_TIME: 0.22, FIELD_DASH_SPEED: 620, FIELD_DASH_CD: 0.7,
  FIELD_COMBO: [1.0, 1.05, 1.5],      // hệ số 3 nhát đánh thường
  FIELD_HEAVY: 2.2,                   // đánh nặng (xoay vòng)
  FIELD_RAGE_PER_KO: 2.2, FIELD_RAGE_PER_HIT_TAKEN: 1.5, // nộ (Vô Song) 0..100
  FIELD_ULT_MULT: 1.0,
  FIELD_REGEN_OUTPOST: 0.25,          // chiếm đồn hồi 25% máu
  FIELD_MAX_ENEMIES: 90, FIELD_MAX_ALLIES: 18,
  FIELD_DUEL_RANGE: 80,               // đến gần tướng địch bao nhiêu thì vào đối kháng
  FIELD_LOSE_DUEL_HP: 0.35,           // thua đối kháng: quay về chiến trường còn 35% máu
  CAPTURE_TIME: 4.0,                  // giây đứng trong đồn (không còn lính địch trong đồn) để chiếm
  DROP_BUN: 0.035, DROP_WINE: 0.03, DROP_GOLD: 0.12, // tỉ lệ rơi đồ khi hạ lính

  /* Độ mạnh của lính được tính theo "tướng chuẩn" của trận (cấp đề xuất lv trong js/data.js + đồ rèn chuẩn),
     nên khi đổi cấp đề xuất thì lính và tướng địch tự mạnh lên theo. Các mảng dưới đây có 15 phần tử = 15 trận. */
  REF_GEAR: bi => Math.floor(bi * 0.7),      // cấp vũ khí/giáp người chơi được giả định có ở trận bi
  SOLDIER_HITS: [1.1, 1.3, 1.5, 1.7, 2.6, 2.8, 2.9, 3.0, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.8], // số nhát đánh thường để hạ 1 lính giáo
  SOLDIER_HIT_PCT: [0.010, 0.012, 0.014, 0.016, 0.030, 0.032, 0.034, 0.036, 0.038, 0.040, 0.042, 0.044, 0.046, 0.048, 0.050], // % máu tướng mất mỗi nhát của lính giáo
  SPAWN_EVERY:   [3.0, 2.8, 2.6, 2.4, 1.7, 1.6, 1.5, 1.4, 1.35, 1.3, 1.25, 1.2, 1.15, 1.1, 1.0], // giây / đợt / đồn
  SPAWN_GROUP:   [2, 2, 3, 3, 4, 4, 4, 5, 5, 5, 5, 6, 6, 6, 6],
  CAPTAIN_HP: 14,                       // đội trưởng = 14 lần máu lính giáo

  /* ---------- Đối kháng (song đấu) ---------- */
  DUEL_ROUND_TIME: 60, DUEL_ROUNDS_TO_WIN: 2,
  DUEL_HP_MULT: 1.5,                  // máu khi đối kháng = máu tướng × hệ số này
  DUEL_MOVES: {                       // hệ số sát thương các đòn cơ bản
    L1: 0.55, L2: 0.6, L3: 0.95, H: 1.35, LH: 1.1, cL: 0.45, cH: 1.0, jL: 0.7, jH: 1.15,
  },
  DUEL_BLOCK_TAKE: 0.12,              // đỡ đòn chỉ mất 12% sát thương
  DUEL_JUGGLE_DECAY: 0.82,            // mỗi đòn tung hứng giảm còn 82%
  DUEL_CD_MULT: 0.75,                 // hồi chiêu khi đối kháng = hồi chiêu gốc × hệ số
  DUEL_SKILL_MULT: 0.55,              // chiêu khi đối kháng gây sát thương bằng hệ số này × chiêu ở chiến trường
  DUEL_RAGE_DEAL: 1.5, DUEL_RAGE_TAKE: 1.9, // gây/nhận 10% máu đối thủ → +15 / +19 nộ (tối đa 100)
  DUEL_ULT_MULT: 0.6,
  DUEL_FINISH_TIME: 3.5,              // thời gian ra đòn Kết Liễu

  /* Sức mạnh tướng địch so với "tướng chuẩn" của trận. Các số được dò bằng test/calib.js:
     4 trận đầu người chơi trung bình thắng ~100%; từ trận 5 chỉ còn ~55% nếu không luyện thêm cấp / rèn đồ.
     (Tướng máy càng về sau càng giỏi đỡ đòn và ra chiêu nên hệ số cuối giảm dần mà vẫn khó hơn.) */
  GENERAL_POWER: [1.0, 0.75, 0.85, 0.8, 1.47, 1.3, 1.22, 1.15, 1.3, 1.17, 1.15, 1.13, 0.9, 0.96, 0.78],
  SUB_GENERAL_POWER: 0.85,            // tướng phụ (canh đồn) yếu hơn chủ tướng
  AI_LEVEL: [ // react: giây phản ứng · block: tỉ lệ đỡ · skill: tỉ lệ dùng chiêu · aggr: độ hung hãn · combo: số đòn liên hoàn
    { react: 0.55, block: 0.10, skill: 0.10, aggr: 0.40, combo: 1 },
    { react: 0.50, block: 0.14, skill: 0.14, aggr: 0.45, combo: 2 },
    { react: 0.46, block: 0.18, skill: 0.18, aggr: 0.50, combo: 2 },
    { react: 0.42, block: 0.22, skill: 0.22, aggr: 0.55, combo: 2 },
    { react: 0.28, block: 0.40, skill: 0.35, aggr: 0.65, combo: 3 },
    { react: 0.26, block: 0.42, skill: 0.38, aggr: 0.67, combo: 3 },
    { react: 0.24, block: 0.45, skill: 0.40, aggr: 0.70, combo: 3 },
    { react: 0.22, block: 0.47, skill: 0.42, aggr: 0.72, combo: 3 },
    { react: 0.21, block: 0.50, skill: 0.45, aggr: 0.74, combo: 3 },
    { react: 0.20, block: 0.52, skill: 0.47, aggr: 0.76, combo: 3 },
    { react: 0.19, block: 0.54, skill: 0.50, aggr: 0.78, combo: 3 },
    { react: 0.18, block: 0.56, skill: 0.52, aggr: 0.80, combo: 3 },
    { react: 0.17, block: 0.58, skill: 0.55, aggr: 0.82, combo: 3 },
    { react: 0.16, block: 0.60, skill: 0.58, aggr: 0.84, combo: 3 },
    { react: 0.15, block: 0.62, skill: 0.60, aggr: 0.86, combo: 3 },
  ],

  /* ---------- Độ khó "Ác chiến" (mở khi đã thắng trận ở mức Thường) ---------- */
  HARD_MULT: 1.45, HARD_REWARD: 1.8, HARD_AI_BONUS: 0.08,

  /* ---------- Phần thưởng ---------- */
  XP_SHARE: 0.3,                      // tướng không ra trận vẫn nhận 30% kinh nghiệm
  XP_PER_KO: 3, XP_PER_CAPTAIN: 25, XP_PER_GENERAL: 140, XP_WIN_BASE: 120, XP_WIN_PER_BATTLE: 55,
  GOLD_WIN_BASE: 150, GOLD_WIN_PER_BATTLE: 70, GOLD_PER_GENERAL: 60, GOLD_BAG: 12,
  GOLD_FINISHER: 40,                  // thưởng thêm khi ra đòn Kết Liễu
  REPLAY_REWARD: 0.5,                 // đánh lại trận đã thắng: 50% thưởng

  /* ---------- Đấu trường (thử thách song đấu liên tiếp) ---------- */
  ARENA_FIGHTS: 10,
  ARENA_POWER: i => 0.9 + i * 0.22,   // sức mạnh đối thủ thứ i (0..9) – nhân thêm theo cấp tướng
  ARENA_GOLD: i => 50 + i * 35,
};
