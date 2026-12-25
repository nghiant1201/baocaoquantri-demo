const TRONG = '(chưa khai)';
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

export function tinhChiTieu(ds, ma, dsChiTieu, dangTinh = []) {
  const c = dsChiTieu.find(x => x.ma === ma);
  if (!c) throw new Error(`Không có chỉ tiêu ${ma}`);
  if (dangTinh.includes(ma)) throw new Error(`Chỉ tiêu ${ma} tự tham chiếu vòng`);
  if (c.kieu === 'tong') return ds.reduce((s, d) => s + (+d[c.truong] || 0), 0) / (c.chia || 1);
  if (c.kieu === 'dem') return new Set(ds.map(d => d[c.truong]).filter(Boolean)).size;
  const t = tinhChiTieu(ds, c.tu, dsChiTieu, [...dangTinh, ma]), m = tinhChiTieu(ds, c.mau, dsChiTieu, [...dangTinh, ma]);
  return m ? t / m : null;
}

const congNam = (s, n) => `${+s.slice(0, 4) + n}${s.slice(4)}`;
const dichNam = d => ({ ...d, ngay: d.ngay && congNam(d.ngay, 1), ky: d.ky && congNam(d.ky, 1) });
const NOI = '\u0001';
const khoa = (d, cs) => cs.map(c => giaTriChieu(d, c)).join(NOI);
const gom = (ds, cs) => { const m = new Map(); for (const d of ds) { const k = khoa(d, cs); m.has(k) ? m.get(k).push(d) : m.set(k, [d]); } return m; };

/** yc = {dong:[], cot:[], chi_tieu:[], loc:{}, so_sanh:''|'ke_hoach'|'cung_ky'} */
export function xoay({ thucHien, keHoach = [], chiTieu, yc }) {
  const { dong = [], cot = [], loc = {}, so_sanh = '' } = yc;
  let nen = locDong(thucHien, loc), goc = [], canhBao = [];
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
  const coSS = m => so_sanh && goc && !(so_sanh === 'ke_hoach' && !keHoachCo(m, chiTieu, keHoach));
  const kyCo = new Set(nen.map(d => giaTriChieu(d, 'thang')));
  if (goc) goc = goc.filter(d => kyCo.has(giaTriChieu(d, 'thang')));
  const cots = [...new Set([...nen, ...(goc || [])].map(d => khoa(d, cot)))].sort();
  const g1 = gom(nen, [...dong, ...cot]), g2 = gom(goc || [], [...dong, ...cot]);
  const t1 = gom(nen, dong), t2 = gom(goc || [], dong), c1 = gom(nen, cot), c2 = gom(goc || [], cot);
  const o = (a = [], b = []) => Object.fromEntries(yc.chi_tieu.map(m => {
    const th = tinhChiTieu(a, m, chiTieu), ss = coSS(m) ? tinhChiTieu(b, m, chiTieu) : null;
    return [m, { th, ss, pt: ss ? th / ss * 100 : null }];
  }));
  const noi = (a, b) => dong.length && cot.length ? a + NOI + b : a + b;
  const dongs = [...new Set([...t1.keys(), ...t2.keys()])].map(k => ({
    khoa: dong.length ? k.split(NOI) : ['Tổng'],
    o: cots.map(c => o(g1.get(noi(k, c)), g2.get(noi(k, c)))), tong: o(t1.get(k), t2.get(k))
  }));
  const chinh = yc.chi_tieu[0], thoiGian = ['nam', 'quy', 'thang', 'ngay'];
  dongs.sort((a, b) => {
    for (let i = 0; i < dong.length - 1; i++) if (a.khoa[i] !== b.khoa[i]) return a.khoa[i] < b.khoa[i] ? -1 : 1;
    return thoiGian.includes(dong.at(-1)) ? (a.khoa.at(-1) < b.khoa.at(-1) ? -1 : 1) : (b.tong[chinh].th ?? 0) - (a.tong[chinh].th ?? 0);
  });
  return { cot: cot.length ? cots.map(c => c.split(NOI)) : [[]], dong: dongs, tongCot: cots.map(c => o(c1.get(c), c2.get(c))), tong: o(nen, goc || []), soDong: nen.length, canhBao };
}
const keHoachCo = (ma, ds, kh) => {
  const c = ds.find(x => x.ma === ma);
  return c.kieu === 'ti_le' ? keHoachCo(c.tu, ds, kh) && keHoachCo(c.mau, ds, kh) : kh.some(d => d[c.truong] !== undefined);
};
/** Các dòng nguồn tạo nên một ô. */
export const xemChiTiet = (ds, loc, dieuKien) => locDong(ds, loc).filter(d => Object.entries(dieuKien).every(([c, v]) => giaTriChieu(d, c) === v));
