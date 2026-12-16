'use strict';
/* ==========================================================================
   LƯU TIẾN TRÌNH (localStorage, tiền tố "ldat_")
   ========================================================================== */
const KHOA_LUU = 'ldat_luu_v1';
const KHOA_CAI_DAT = 'ldat_cai_dat';

function taoDuLieuMoi(doKhoChon) {
  return {
    pb: 1, doKho: doKhoChon || 'thuong',
    cap: 1, xp: 0, xu: 0, mau: null, mana: null,
    binhMau: 0, binhMana: 0, thuoc: CB.THUOC_BAT_DAU,
    kn: {}, trum: [], manh: 0,
    ruong: {}, congVo: {}, tham: {},
    do: { kiemGo: true, aoVai: true }, phepCo: {},
    mac: { vk: 'kiemGo', giap: 'aoVai', pk1: null, pk2: null }, phep: null,
    tuong: 0, tuongThay: { 0: true },
    tg: 0, chet: 0, giet: 0, xong: false,
  };
}

function luuGame() {
  if (!S) return;
  try { localStorage.setItem(KHOA_LUU, JSON.stringify(S)); } catch (e) { /* bộ nhớ đầy hoặc bị chặn */ }
}
function docLuu() {
  try {
    const s = localStorage.getItem(KHOA_LUU);
    if (!s) return null;
    const d = JSON.parse(s);
    if (!d || d.pb !== 1) return null;
    return Object.assign(taoDuLieuMoi(d.doKho), d);
  } catch (e) { return null; }
}
function xoaLuu() { try { localStorage.removeItem(KHOA_LUU); } catch (e) { /* bỏ qua */ } }

function docCaiDat() {
  const md = { nhac: true, amThanh: true, hienNut: 'tuDong' };
  try { return Object.assign(md, JSON.parse(localStorage.getItem(KHOA_CAI_DAT) || '{}')); } catch (e) { return md; }
}
function luuCaiDat(c) { try { localStorage.setItem(KHOA_CAI_DAT, JSON.stringify(c)); } catch (e) { /* bỏ qua */ } }
