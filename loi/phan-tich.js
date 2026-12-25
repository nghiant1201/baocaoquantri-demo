import { docCongThuc, phanCua, tinhCay, donViCay, vietDonVi, LoiCongThuc } from './cong-thuc.js';
const TRONG = '(chưa khai)';
const nho = new WeakMap(), cayCua = (c, ds) => { const x = nho.get(c); if (x?.chu === c.cong_thuc) return x.cay; const cay = docCongThuc(c.cong_thuc, ds); nho.set(c, { chu: c.cong_thuc, cay }); return cay; };
const thanhPhan = (c, ds) => c.kieu === 'ti_le' ? [c.tu, c.mau] : c.kieu === 'cong_thuc' ? phanCua(cayCua(c, ds)).map(x => x.ma) : [];
/** Hàm một chỉ tiêu dùng tới, kể cả qua chỉ tiêu khác. */
export const hamCua = (ma, ds, da = []) => { const c = ds.find(x => x.ma === ma); return !c || da.includes(ma) || c.kieu !== 'cong_thuc' ? [] : [...new Set(phanCua(cayCua(c, ds)).flatMap(x => [x.h, ...hamCua(x.ma, ds, [...da, ma])]).filter(Boolean))]; };
export const giaTriChieu = (d, c) => {
  if (d[c] !== undefined && d[c] !== '' && d[c] !== null) return String(d[c]);
  const n = d.ngay || '', ky = d.ky || n.slice(0, 7);
  if (c === 'nam' && ky) return ky.slice(0, 4);
  if (c === 'thang' && ky) return ky;
  if (c === 'quy' && ky) return `${ky.slice(0, 4)}-Q${Math.ceil(+ky.slice(5, 7) / 3)}`;
  return TRONG;
};
export function nguonChinhThuc(quyTac, donVi, ky) {
  return quyTac.filter(q => q.don_vi === donVi && q.tu_ky <= ky).sort((a, b) => a.tu_ky < b.tu_ky ? 1 : -1)[0]?.nguon ?? null;
}
export function locNguon(ds, quyTac) {
  const giu = [], bo = [];
  for (const d of ds) (nguonChinhThuc(quyTac, d.don_vi, (d.ky || d.ngay).slice(0, 7)) === d.nguon ? giu : bo).push(d);
  return { giu, bo };
}

export const locDong = (ds, loc = {}) => {
  const k = Object.entries(loc).filter(([, v]) => v?.length);
  return ds.filter(d => k.every(([c, v]) => v.includes(giaTriChieu(d, c))));
};
const Q = c => '_chia_' + c.ma;
export function chiaDem(ds, dsChiTieu) {
  const cs = dsChiTieu.filter(c => c.kieu === 'dem_chia'); if (!cs.length) return ds;
  const nhom = cs.map(c => { const m = new Map(); for (const d of ds) { const k = d[c.truong]; if (!k) continue; const x = m.get(k) ?? { so: 0, tong: 0 }; x.so++; x.tong += Math.max(0, +d[c.theo] || 0); m.set(k, x); } return m; });
  return ds.map(d => { const ra = { ...d }; cs.forEach((c, i) => { const x = nhom[i].get(d[c.truong]); ra[Q(c)] = !x ? 0 : x.tong ? Math.max(0, +d[c.theo] || 0) / x.tong : 1 / x.so; }); return ra; });
}
export function donViTinh(ma, dsChiTieu, nganh) {
  const c = dsChiTieu.find(x => x.ma === ma);
  if (c.kieu === 'theo_nganh') { const s = new Set([...nganh].map(n => c.nganh[n]?.dvt ?? '')); return s.size === 1 ? [...s][0] : ''; }
  if (c.kieu === 'cong_thuc') { if (c.hien === 'pt') return '%'; const d = donViMu(ma, dsChiTieu, nganh); return d ? vietDonVi(d) : ''; }
  if (c.kieu !== 'ti_le' || !theoNganh(ma, dsChiTieu)) return c.dvt;
  const a = donViTinh(c.tu, dsChiTieu, nganh), b = donViTinh(c.mau, dsChiTieu, nganh); return a && b ? `${a}/${b}` : '';
}
function donViMu(ma, ds, nganh = null, da = []) {
  const c = ds.find(x => x.ma === ma); if (da.includes(ma)) throw new LoiCongThuc('Công thức tự gọi lại chính nó.'); const con = m => donViMu(m, ds, nganh, [...da, ma]);
  if (c.kieu === 'ti_le') { const a = con(c.tu), b = con(c.mau); return a && b ? donViCay({ l: '/', a: { l: 'ct', ma: 0 }, b: { l: 'ct', ma: 1 } }, i => [a, b][i]) : null; }
  if (c.kieu === 'cong_thuc') { const d = new Map(); for (const x of phanCua(cayCua(c, ds))) { const v = con(x.ma); if (!v) return null; d.set(x.ma, v); } return donViCay(cayCua(c, ds), m => d.get(m)); }
  const t = c.kieu === 'theo_nganh' ? nganh ? donViTinh(ma, ds, nganh) : 'đơn vị sản lượng' : c.dvt; return t ? { [t]: 1 } : null;
}
/** Kiểm một chỉ tiêu công thức trước khi lưu; sai thì ném LoiCongThuc. Trả về đơn vị tính. */
export function kiemCongThuc(c, ds) {
  const DS = [...ds.filter(x => x.ma !== c.ma), c], cay = docCongThuc(c.cong_thuc, DS); for (const x of phanCua(cay)) if (x.h && hamCua(x.ma, DS).length) throw new LoiCongThuc('Trong TỔNG, CÙNG KỲ, KẾ HOẠCH, LŨY KẾ không dùng cột đã có các hàm này.');
  if (!phanCua(cay).length) throw new LoiCongThuc('Công thức phải có ít nhất một chỉ tiêu.'); const d = donViMu(c.ma, DS); if (c.hien === 'pt' && Object.keys(d).length) throw new LoiCongThuc(`Kết quả là ${vietDonVi(d)}, không phải tỷ lệ, nên không hiện phần trăm được.`); return vietDonVi(d);
}
export const theoNganh = (ma, ds, da = []) => { const c = ds.find(x => x.ma === ma); return !!c && !da.includes(ma) && (c.kieu === 'theo_nganh' || thanhPhan(c, ds).some(m => theoNganh(m, ds, [...da, ma]))); };
export function tinhChiTieu(ds, ma, dsChiTieu, dangTinh = [], ngu = null) {
  const c = dsChiTieu.find(x => x.ma === ma);
  if (!c) throw new Error(`Không có chỉ tiêu ${ma}`);
  if (dangTinh.includes(ma)) throw new Error(`Chỉ tiêu ${ma} tự tham chiếu vòng`);
  if (c.kieu === 'tong') return ds.reduce((s, d) => s + (+d[c.truong] || 0), 0) / (c.chia || 1);
  if (c.kieu === 'dem') return new Set(ds.map(d => d[c.truong]).filter(Boolean)).size;
  if (c.kieu === 'dem_chia') return (ds.every(d => d[Q(c)] !== undefined) ? ds : chiaDem(ds, [c])).reduce((s, d) => s + d[Q(c)], 0);
  if (c.kieu === 'theo_nganh') { if (!ds.length) return 0; if (!donViTinh(ma, dsChiTieu, new Set(ds.map(d => d.nganh)))) return null; return ds.reduce((s, d) => s + (+d[c.nganh[d.nganh].truong] || 0), 0); }
  if (c.kieu === 'cong_thuc') { const v = tinhCay(cayCua(c, dsChiTieu), (m, h) => { if (!h) return tinhChiTieu(ds, m, dsChiTieu, [...dangTinh, ma], ngu); const x = ngu?.[h]?.(m); return x ? tinhChiTieu(x, m, dsChiTieu, [...dangTinh, ma]) : null; }); return v === null ? null : c.hien === 'pt' ? v * 100 : v; }
  const t = tinhChiTieu(ds, c.tu, dsChiTieu, [...dangTinh, ma]), m = tinhChiTieu(ds, c.mau, dsChiTieu, [...dangTinh, ma]);
  return m && t !== null ? t / m : null;
}

const congNam = (s, n) => `${+s.slice(0, 4) + n}${s.slice(4)}`;
const dichNam = d => ({ ...d, ngay: d.ngay && congNam(d.ngay, 1), ky: d.ky && congNam(d.ky, 1) });
const NOI = '\u0001';
const khoa = (d, cs) => cs.map(c => giaTriChieu(d, c)).join(NOI);
const gom = (ds, cs) => { const m = new Map(); for (const d of ds) { const k = khoa(d, cs); m.has(k) ? m.get(k).push(d) : m.set(k, [d]); } return m; };

/** yc = {dong:[], cot:[], chi_tieu:[], loc:{}, so_sanh:''|'ke_hoach'|'cung_ky'} */
export function xoay({ thucHien, keHoach = [], chiTieu, yc }) {
  const { dong = [], cot = [], loc = {}, so_sanh = '' } = yc;
  thucHien = chiaDem(thucHien, chiTieu); let nen = locDong(thucHien, loc), goc = [], canhBao = [];
  if (so_sanh === 'cung_ky') {
    const dich = thucHien.map(dichNam), coGoc = new Set(dich.map(d => giaTriChieu(d, 'thang'))), thieu = [...new Set(nen.map(d => giaTriChieu(d, 'thang')).filter(t => !coGoc.has(t)))].sort();
    if (thieu.length) { canhBao.push({ loai: 'cung_ky_thieu_thang', thang: thieu }); nen = nen.filter(d => coGoc.has(giaTriChieu(d, 'thang'))); }
    goc = locDong(dich, loc);
  }
  if (so_sanh === 'ke_hoach') {
    goc = keHoach;
    const thieu = [...new Set([...dong, ...cot, ...Object.keys(loc).filter(k => loc[k]?.length)])]
      .filter(c => !keHoach.some(d => giaTriChieu(d, c) !== TRONG));
    if (thieu.length) { goc = null; canhBao.push({ loai: 'ke_hoach_thieu_chieu', chieu: thieu }); }
    else goc = locDong(goc, loc);
  }
  const coSS = m => so_sanh && goc && !hamCua(m, chiTieu).length && !(so_sanh === 'ke_hoach' && !keHoachCo(m, chiTieu, keHoach));
  const kyCo = new Set(nen.map(d => giaTriChieu(d, 'thang')));
  if (goc) goc = goc.filter(d => kyCo.has(giaTriChieu(d, 'thang')));
  const hams = new Set(yc.chi_tieu.flatMap(m => hamCua(m, chiTieu))), chieuO = [...dong, ...cot], thangCua = ds => new Set(ds.map(d => giaTriChieu(d, 'thang')));
  const CK = hams.has('CUNGKY') ? thucHien.map(dichNam) : [], thangCK = thangCua(CK), nenCK = locDong(CK, loc).filter(d => kyCo.has(giaTriChieu(d, 'thang')));
  const chieuKH = [...new Set([...chieuO, ...Object.keys(loc).filter(k => loc[k]?.length)])], thieuKH = hams.has('KEHOACH') ? chieuKH.filter(c => !keHoach.some(d => giaTriChieu(d, c) !== TRONG)) : [], nenKH = locDong(keHoach, loc).filter(d => kyCo.has(giaTriChieu(d, 'thang')));
  if (thieuKH.length && so_sanh !== 'ke_hoach') canhBao.push({ loai: 'ke_hoach_thieu_chieu', chieu: thieuKH });
  if (hams.has('CUNGKY')) { const t = [...kyCo].filter(x => !thangCK.has(x)).sort(); if (t.length) canhBao.push({ loai: 'cong_thuc_thieu_cung_ky', thang: t }); }
  const tg = ['ngay', 'thang', 'quy', 'nam'].find(c => chieuO.includes(c)), khop = (ds, dk) => ds.filter(d => dk.every(([c, v]) => giaTriChieu(d, c) === v));
  const phamVi = dk => hams.size ? {
    TONG: () => khop(nen, dk.filter(([c]) => cot.includes(c))),
    CUNGKY: () => { const can = [...kyCo].filter(t => dk.every(([c, v]) => !THOI_GIAN.includes(c) || (c === 'ngay' ? v.slice(0, 7) === t : giaTriChieu({ ky: t }, c) === v))); return !can.length || can.some(t => !thangCK.has(t)) ? null : khop(nenCK, dk); },
    KEHOACH: m => thieuKH.length || !keHoachCo(m, chiTieu, keHoach) ? null : khop(nenKH, dk),
    LUYKE: () => { const k = tg && tg !== 'nam' ? dk.find(([c]) => c === tg)?.[1] : null; return k ? khop(nen, dk.filter(([c]) => !THOI_GIAN.includes(c))).filter(d => { const v = giaTriChieu(d, tg); return v.slice(0, 4) === k.slice(0, 4) && v <= k; }) : khop(nen, dk); }
  } : null;
  const themDong = [...(goc || []), ...nenCK, ...(hams.has('KEHOACH') && !thieuKH.length ? nenKH : [])];
  const cots = [...new Set([...nen, ...themDong].map(d => khoa(d, cot)))].sort();
  const g1 = gom(nen, [...dong, ...cot]), g2 = gom(goc || [], [...dong, ...cot]);
  const t1 = gom(nen, dong), t2 = gom(goc || [], dong), c1 = gom(nen, cot), c2 = gom(goc || [], cot);
  const o = (a = [], b = [], dk = []) => Object.fromEntries(yc.chi_tieu.map(m => {
    const th = tinhChiTieu(a, m, chiTieu, [], phamVi(dk)), ss = coSS(m) ? tinhChiTieu(b, m, chiTieu) : null;
    return [m, { th, ss, pt: ss && th !== null ? th / ss * 100 : null, dvt: theoNganh(m, chiTieu) ? donViTinh(m, chiTieu, new Set((a.length ? a : b).map(d => d.nganh))) : '', phan: () => phanCuaO(m, a, phamVi(dk), chiTieu) }];
  }));
  const dkDong = k => k === '' && !dong.length ? [] : k.split(NOI).map((v, i) => [dong[i], v]), dkCot = k => cot.length ? k.split(NOI).map((v, i) => [cot[i], v]) : [];
  const noi = (a, b) => dong.length && cot.length ? a + NOI + b : a + b;
  const dongs = [...new Set([...t1.keys(), ...gom(themDong, dong).keys()])].map(k => ({
    khoa: dong.length ? k.split(NOI) : ['Tổng'],
    o: cots.map(c => o(g1.get(noi(k, c)), g2.get(noi(k, c)), [...dkDong(k), ...dkCot(c)])), tong: o(t1.get(k), t2.get(k), dkDong(k))
  }));

  const chinh = yc.chi_tieu[0], thoiGian = THOI_GIAN;
  dongs.sort((a, b) => {
    for (let i = 0; i < dong.length - 1; i++) if (a.khoa[i] !== b.khoa[i]) return a.khoa[i] < b.khoa[i] ? -1 : 1;
    return thoiGian.includes(dong.at(-1)) ? (a.khoa.at(-1) < b.khoa.at(-1) ? -1 : 1) : (b.tong[chinh].th ?? 0) - (a.tong[chinh].th ?? 0);
  });
  return { cot: cot.length ? cots.map(c => c.split(NOI)) : [[]], dong: dongs, tongCot: cots.map(c => o(c1.get(c), c2.get(c), dkCot(c))), tong: o(nen, goc || []), soDong: nen.length, canhBao, nganh: [...new Set(nen.map(d => d.nganh))] };
}
const THOI_GIAN = ['nam', 'quy', 'thang', 'ngay'];
const keHoachCo = (ma, ds, kh) => {
  const c = ds.find(x => x.ma === ma); if (c.kieu === 'cong_thuc') return !hamCua(ma, ds).length && thanhPhan(c, ds).every(m => keHoachCo(m, ds, kh));
  return c.kieu === 'ti_le' ? keHoachCo(c.tu, ds, kh) && keHoachCo(c.mau, ds, kh) : c.kieu === 'theo_nganh' ? kh.some(d => d[c.nganh[d.nganh]?.truong] !== undefined) : kh.some(d => d[c.truong] !== undefined);
};
const phanCuaO = (m, a, ngu, ds) => { const c = ds.find(x => x.ma === m); return c.kieu !== 'cong_thuc' ? [] : phanCua(cayCua(c, ds)).map(x => { const y = x.h ? ngu?.[x.h]?.(x.ma) : a; return { ...x, v: y ? tinhChiTieu(y, x.ma, ds, [], x.h ? null : ngu) : null }; }); };
export const dongLon = (k, yc, so) => ['nam', 'quy', 'thang', 'ngay'].includes(yc.dong.at(-1)) ? k.dong.slice(0, so) : [...k.dong].sort((a, b) => (b.tong[yc.chi_tieu[0]].th ?? -Infinity) - (a.tong[yc.chi_tieu[0]].th ?? -Infinity)).slice(0, so);
export const xemChiTiet = (ds, loc, dieuKien) => locDong(ds, loc).filter(d => Object.entries(dieuKien).every(([c, v]) => giaTriChieu(d, c) === v));
