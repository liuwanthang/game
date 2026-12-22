// Đặc tả 60 màn: kích thước, loại kẻ canh, kỹ năng, độ khó mục tiêu.
// Màn 1–18 (30% đầu) dễ, từ màn 19 khó dần rõ rệt.
const HAND = {
  1: {
    id: 1,
    map: [
      '#########',
      '#F..*...#',
      '#.##.##.#',
      '#.......#',
      '#.##.##.#',
      '#S..*...#',
      '#########',
    ],
    guards: [{ t: 'quay', x: 4, y: 3, s: '1133', k: 0 }],
    skills: {},
  },
};

const Z = {
  1: { W: 9, H: 9, bsp: 2, bush: 4, furn: 2 },
  2: { W: 10, H: 10, bush: 4, fence: 0.65 },
  3: { W: 10, H: 10, bush: 3, furn: 3 },
  4: { W: 11, H: 10, bush: 3, furn: 2 },
  5: { W: 11, H: 11, bsp: 3, bush: 4, furn: 2 },
};

// [màn]: thông số riêng
const L = {
  2: { g: { bv: 1 }, mustType: 'bv', W: 8, H: 8 },
  3: { g: { cho: 1, bv: 1 }, mustType: 'cho', W: 8, H: 9 },
  4: { g: { quay: 1, bv: 1 }, sk: { meo: 2 }, need: ['meo'] },
  5: { g: { bv: 2 }, sk: { meo: 1 } },
  6: { g: { bv: 1, quay: 1, cho: 1 }, sk: { meo: 1 }, collar: 1 },
  7: { g: { bv: 2, quay: 1 }, sk: { meo: 1 }, W: 10, H: 10 },
  8: { g: { bv: 1, cho: 2 }, sk: { meo: 1 }, collar: 1 },
  9: { g: { bv: 2, quay: 1 }, sk: { meo: 2 }, exitSame: false, W: 10, H: 10 },
  10: { g: { bv: 2, cho: 1, quay: 1 }, sk: { meo: 2 }, collar: 1, W: 10, H: 10 },
  11: { g: { bv: 3 }, sk: { meo: 2 }, W: 10, H: 10 },
  12: { boss: 1, g: { boss: 1, bv: 1, quay: 1 }, sk: { meo: 2 }, W: 11, H: 11, collar: 1 },

  13: { g: { bv: 1, quay: 1 }, sk: { meo: 1, nhay: 2 }, need: ['nhay'], farSide: 1 },
  14: { g: { bv: 2, quay: 1 }, sk: { meo: 1, nhay: 2 }, collar: 1 },
  15: { g: { den: 1, bv: 1 }, sk: { meo: 1, nhay: 1 }, mustType: 'den' },
  16: { g: { den: 2, bv: 1 }, sk: { meo: 1, nhay: 1, gam: 1 }, need: ['gam'] },
  17: { g: { den: 1, bv: 1, cho: 1 }, sk: { meo: 1, nhay: 1, gam: 1 }, collar: 1 },
  18: { g: { ti: 1, bv: 1 }, sk: { meo: 1, nhay: 1, gam: 1 }, mustType: 'ti' },
  19: { g: { ti: 1, den: 1, bv: 2 }, sk: { meo: 2, nhay: 2, gam: 1 }, W: 11, H: 11 },
  20: { g: { bv: 2, quay: 1, cho: 1, den: 1 }, sk: { meo: 2, nhay: 2, gam: 1 }, collar: 1, W: 11, H: 11 },
  21: { g: { ti: 2, den: 1, bv: 1 }, sk: { meo: 2, nhay: 2, gam: 1 }, W: 11, H: 11 },
  22: { g: { bv: 2, den: 1, quay: 1 }, sk: { meo: 2, nhay: 2, gam: 1 }, nF: 2, collar: 1, W: 11, H: 11 },
  23: { g: { ti: 1, bv: 2, den: 1, cho: 1 }, sk: { meo: 2, nhay: 2, gam: 1 }, W: 11, H: 12 },
  24: { boss: 2, g: { boss: 1, ti: 1, den: 1, bv: 1 }, sk: { meo: 2, nhay: 2, gam: 1 }, W: 12, H: 12, collar: 1 },

  25: { g: { bv: 1 }, sk: { meo: 1, nhay: 0 }, crates: 3, need: ['push'], farSide: 1, bridge: 0, W: 9, H: 9 },
  26: { g: { bv: 2, quay: 1 }, sk: { meo: 1, nhay: 1 }, crates: 3, collar: 1 },
  27: { g: { ngong: 1, bv: 1 }, sk: { meo: 1, nhay: 1 }, crates: 1, mustType: 'ngong' },
  28: { g: { ngong: 1, bv: 1, den: 1 }, sk: { meo: 1, nhay: 1, gam: 1 }, crates: 2, collar: 1, W: 11, H: 11 },
  29: { g: { bv: 2 }, sk: { meo: 1, len: 2 }, need: ['len'], crates: 1 },
  30: { g: { ngong: 2, bv: 1 }, sk: { meo: 1, len: 1, nhay: 1 }, crates: 2, W: 11, H: 11 },
  31: { g: { bv: 2, den: 1, cho: 1 }, sk: { meo: 1, len: 1, nhay: 1, gam: 1 }, crates: 2, collar: 1, W: 11, H: 11 },
  32: { g: { ti: 1, ngong: 1, bv: 1 }, sk: { meo: 1, len: 1, nhay: 1 }, crates: 2, W: 11, H: 11 },
  33: { g: { bv: 2, ngong: 1, quay: 1 }, sk: { meo: 2, len: 1, nhay: 1 }, crates: 2, collar: 1, W: 11, H: 12 },
  34: { g: { bv: 2, ti: 1, den: 1 }, sk: { meo: 1, len: 1, nhay: 1, gam: 1 }, nF: 2, crates: 2, W: 12, H: 11 },
  35: { g: { ngong: 2, bv: 2 }, sk: { meo: 2, len: 1, nhay: 1 }, crates: 2, collar: 1, W: 12, H: 12 },
  36: { boss: 3, g: { boss: 1, ngong: 1, bv: 1, den: 1 }, sk: { meo: 2, len: 1, nhay: 1, gam: 1 }, crates: 2, W: 12, H: 12, collar: 1 },

  37: { g: { bv: 1, quay: 1 }, sk: { meo: 1 }, slip: 3, need: ['slip'] },
  38: { g: { bv: 2, cho: 1 }, sk: { meo: 1, len: 1 }, slip: 2, collar: 1 },
  39: { g: { bv: 1, quay: 1 }, sk: { meo: 1 }, pipes: 1, need: ['pipe'] },
  40: { g: { bv: 2, den: 1 }, sk: { meo: 1, gam: 1, nhay: 1 }, pipes: 1, slip: 2, collar: 1 },
  41: { g: { bv: 2 }, sk: { meo: 1, dung: 2 }, need: ['dung'] },
  42: { g: { ngong: 1, bv: 2 }, sk: { meo: 1, dung: 1, len: 1 }, slip: 1, collar: 1, W: 12, H: 11 },
  43: { g: { ti: 1, bv: 1, den: 1 }, sk: { meo: 1, dung: 1, gam: 1 }, pipes: 2, W: 12, H: 11 },
  44: { g: { bv: 2, quay: 1, cho: 1 }, sk: { meo: 1, dung: 1, nhay: 1 }, slip: 3, collar: 1, W: 12, H: 11 },
  45: { g: { bv: 3, den: 1 }, sk: { meo: 1, dung: 1, len: 1, gam: 1 }, W: 12, H: 11 },
  46: { g: { ti: 1, ngong: 1, bv: 2 }, sk: { meo: 1, dung: 1, len: 1 }, nF: 2, collar: 1, W: 12, H: 12 },
  47: { g: { bv: 2, den: 1, quay: 1 }, sk: { meo: 1, dung: 1, gam: 1, nhay: 1 }, pipes: 1, slip: 2, W: 12, H: 12 },
  48: { boss: 4, g: { boss: 1, bv: 1, ti: 1 }, sk: { meo: 1, dung: 1, len: 1 }, slip: 2, pipes: 1, W: 12, H: 11, collar: 1 },

  49: { g: { robot: 1, bv: 1 }, sk: { meo: 1, len: 1 }, mustType: 'robot' },
  50: { g: { robot: 2, quay: 1 }, sk: { meo: 1, len: 1, dung: 1 }, collar: 1 },
  51: { g: { robot: 1, bv: 2, den: 1 }, sk: { meo: 1, len: 1, dung: 1, gam: 1 } },
  52: { g: { robot: 1, ngong: 1, bv: 1, cho: 1 }, sk: { meo: 1, len: 1, dung: 1 }, collar: 1, W: 12, H: 12 },
  53: { g: { bv: 3, den: 1 }, sk: { meo: 1, len: 1, gam: 1 }, crates: 2, W: 12, H: 11 },
  54: { g: { robot: 2, ti: 1, bv: 1 }, sk: { meo: 1, len: 1, dung: 1 }, collar: 1, W: 12, H: 12 },
  55: { g: { bv: 2, den: 2, robot: 1 }, sk: { meo: 1, len: 1, dung: 1, gam: 1 }, nF: 2, W: 12, H: 12 },
  56: { g: { ngong: 1, ti: 1, bv: 2 }, sk: { meo: 1, len: 1, dung: 1 }, collar: 1, W: 11, H: 12 },
  57: { g: { robot: 1, bv: 2, cho: 1, den: 1 }, sk: { meo: 1, len: 1, dung: 1, gam: 1 }, pipes: 1, W: 12, H: 13 },
  58: { g: { bv: 2, robot: 1, ti: 1 }, sk: { meo: 1, len: 1, dung: 1 }, collar: 1, W: 12, H: 11 },
  59: { g: { bv: 2, den: 1, robot: 1 }, sk: { meo: 1, len: 1, gam: 1 }, nF: 2, W: 12, H: 11 },
  60: { boss: 5, g: { boss: 1, bv: 2, den: 1, robot: 1 }, sk: { meo: 1, len: 1, dung: 1, gam: 1 }, W: 12, H: 12, collar: 1 },
};

function spec(n) {
  const zone = Math.ceil(n / 12);
  const o = L[n] || {};
  const hard = n >= 19;
  const s = Object.assign({}, Z[zone], {
    zone, n, hard,
    g: o.g || {},
    skills: Object.assign({ meo: 0, nhay: 0, len: 0, dung: 0, gam: 0 }, o.sk || {}),
    target: hard ? 24 + (n - 19) * 0.5 : 9 + (n - 2) * 0.5,
    minDelta: hard ? Math.min(5, 3 + Math.floor((n - 19) / 10)) : n < 5 ? 0 : 1,
    minL: hard ? 14 : n < 6 ? 6 : 9,
    maxL: hard ? 70 : 34,
    nO: n < 4 ? 1 : n < 19 ? 2 : 3,
    exitSame: o.exitSame !== undefined ? o.exitSame : (n % 3 !== 0),
  }, o);
  if (o.boss) { s.target += 4; s.minL = Math.max(s.minL, 18); }
  if (o.sk) s.keep = Object.keys(o.sk).filter((k) => o.sk[k] > 0 && (o.need || []).includes(k));
  if (HAND[n]) { s.hand = HAND[n]; s.allowTrivial = true; }
  return s;
}
module.exports = { spec };
