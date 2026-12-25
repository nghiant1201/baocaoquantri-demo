import { dungCay, diemGiaiTrinh } from './cay-tai-khoan.js';
export const CHUA_KHAI = 'Chưa khai ngành';
const chuan = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().replace(/^xi nghiep /, 'xn ');
export function timDonVi(ten, dm) {
  const k = chuan(ten), x = Object.entries(dm.don_vi).find(([ma, d]) => chuan(ma) === k || chuan(d.ten) === k);
  return x ? { ma: x[0], ten: x[1].ten, nganh: x[1].nganh } : { ma: `?${k}`, ten: String(ten).trim(), nganh: CHUA_KHAI };
}
export function gopTep(kho, { tep, la }, dm) {
  const moi = {}, thay = [];
  for (const d of la) {
    if (!d.don_vi) throw new Error('Có dòng chưa ghi cột Đơn vị.');
    const v = timDonVi(d.don_vi, dm); (moi[v.ma] ??= { ...v, tep, la: [] }).la.push(d);
  }
  for (const v of Object.values(moi)) if (kho[v.ma]) thay.push(`${v.ten}: dùng tệp ${tep}, thay tệp ${kho[v.ma].tep}`);
  return { kho: { ...kho, ...moi }, thay };
}

export function dsDonVi(kho, dm, { nganh = '', donVi = '' } = {}) {
  const khai = Object.entries(dm.don_vi).map(([ma, d]) => kho[ma] ?? { ma, ten: d.ten, nganh: d.nganh, tep: '', la: null });
  return [...khai, ...Object.values(kho).filter(v => !dm.don_vi[v.ma])].filter(v => (!nganh || v.nganh === nganh) && (!donVi || v.ma === donVi));
}
export function tinhTrangNop(v, cauHinh, thang) {
  if (!v.la) return { ma: 'khong_tep', du: false, chu: 'Chưa có tệp' };
  if (v.chot) return { ma: 'chot', du: true, chu: `Đã chốt lần ${v.chot.lan}` };
  if (v.tam) { const g = d => d.split('-').reverse().slice(0, 2).join('/'), x = [v.tam.thieuNgay.length && `Thiếu số ngày ${v.tam.thieuNgay.map(g).join(', ')}`, v.tam.thieuXuat.length && `chưa có phiếu xuất ngày ${v.tam.thieuXuat.map(g).join(', ')}`].filter(Boolean).join('; '); return x ? { ma: 'thieu', du: false, chu: x[0].toUpperCase() + x.slice(1) } : { ma: 'du', du: true, chu: `Tạm tính đến ${g(v.tam.ngay)}` }; }
  const { tim } = dungCay(v.la, cauHinh, { thang }), thu = tim[cauHinh.thu_nhap].tungThang, chi = tim[cauHinh.chi_phi].tungThang, i = thang - 1;
  if (thu[i] === null && chi[i] === null) return { ma: 'chua_nop', du: false, chu: `Chưa có số tháng ${thang}` };
  const thieu = [...Array(i)].map((_, k) => k).filter(k => thu[k] === null || chi[k] === null).map(k => k + 1);
  const loi = [thu[i] === null && `tháng ${thang} thiếu doanh thu`, chi[i] === null && `tháng ${thang} thiếu chi phí`, thieu.length && `thiếu số tháng ${thieu.join(', ')}`].filter(Boolean).join('; ');
  return loi ? { ma: 'thieu', du: false, chu: loi[0].toUpperCase() + loi.slice(1) } : { ma: 'du', du: true, chu: 'Đã nộp' };
}
export function soSanh(kho, dm, cauHinh, { nganh = '', donVi = '', thang, phan = null }) {
  const dv = dsDonVi(kho, dm, { nganh, donVi }), la = x => x.flatMap(v => v.la ?? []);
  const dong = (ma, ten, x, rieng) => { const soLieu = rieng ?? la(x), { tim: T } = dungCay(soLieu, cauHinh, { thang }), tung = phan ? (rieng ? [[T, x[0]]] : x.filter(v => v.la).map(v => [dungCay(v.la, cauHinh, { thang }).tim, v])) : [], g = k => ({ kh: T[k].kh, luyKe: T[k].luyKe, khCung: phan ? tung.reduce((a, [t, v]) => t[k].kh === null ? a : (a ?? 0) + t[k].kh * phan(v), null) : null }); return { ma, ten, coSo: soLieu.length > 0, nop: x.filter(v => tinhTrangNop(v, cauHinh, thang).du).length, tongDV: x.length, thu: g(cauHinh.thu_nhap), chi: g(cauHinh.chi_phi), ln: g('LN'), dt: g(cauHinh.doanh_thu) }; };
  let tang, ds;
  if (donVi) { const l = la(dv); tang = 'nha_may'; ds = [...new Set(l.map(d => d.bo_phan))].map(b => dong(b, b || '(chưa ghi bộ phận)', dv, l.filter(d => d.bo_phan === b))); }
  else if (nganh) { tang = 'don_vi'; ds = dv.map(v => dong(v.ma, v.ten, [v])); }
  else { tang = 'nganh'; ds = [...new Set([...dm.nganh, ...dv.map(v => v.nganh)])].map(n => dong(n, n, dv.filter(v => v.nganh === n))); }
  return { tang, ds, tong: dong('', 'Tổng cộng', dv) };
}
export const giaiTrinhNhieu = (dv, cauHinh, thang) => dv.filter(v => v.la).flatMap(v => diemGiaiTrinh(dungCay(v.la, cauHinh, { thang }), cauHinh).map(x => ({ ...x, don_vi: v.ten, ma_dv: v.ma }))).sort((a, b) => a.anhHuong - b.anhHuong);
export const chiaGiaiTrinh = (g, cauHinh) => { const vuot = g.filter(x => x.muc === 'vuot'), lon = x => -x.anhHuong >= cauHinh.nguong_tien; return { lon: vuot.filter(lon), nho: vuot.filter(x => !lon(x)), thap: g.filter(x => x.muc === 'thap').sort((a, b) => b.anhHuong - a.anhHuong) }; };
