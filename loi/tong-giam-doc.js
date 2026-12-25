import { dungCay } from './cay-tai-khoan.js'; import { dsDonVi, giaiTrinhNhieu } from './nhieu-don-vi.js'; import { phanCoSo } from './theo-ngay.js'; import { tinhKho } from './kho-152.js';
const MUC = ['Tốt', 'Cần theo dõi', 'Cần xử lý'], TRUONG = ['tien', 'thu_30', 'chi_30', 'den_han_30', 'vay_ngan', 'vay_dai', 'han_muc', 'phai_thu', 'qua_han', 'ton_154', 'ton_155', 'ton_cham'];
export { MUC };
export function ton152(dl, vatTu, ngay) {
  const ra = {}; for (const ma of new Set(dl.ton_dau.map(t => t.don_vi))) ra[ma] = Object.values(tinhKho({ tonDau: dl.ton_dau.filter(t => t.don_vi === ma), phieu: dl.phieu.filter(p => p.don_vi === ma && p.ngay <= ngay), vatTu }).ton).reduce((a, x) => a + x.gt, 0); return ra;
}
export function tongGiamDoc({ kho, dm, cauHinh, ch, tg, tienNo = null, t152 = null, thang, ngay = '' }) {
  const cong = (ds, f) => ds.reduce((a, d) => { const x = f(d); return x === null || x === undefined ? a : (a ?? 0) + x; }, null);
  const dv = dsDonVi(kho, dm).map(v => {
    if (!v.la) return { ma: v.ma, ten: v.ten, nganh: v.nganh, co: false, so: null };
    const { tim } = dungCay(v.la, cauHinh, { thang }), p = phanCoSo(v, cauHinh, ch, { thang, ngay }), lay = k => ({ th: tim[k].luyKe, kh: tim[k].kh === null ? null : tim[k].kh * p.nam }), x = tienNo?.don_vi[v.ma], so = x ? Object.fromEntries(TRUONG.map(k => [k, x[k] === null || x[k] === undefined ? null : x[k] * 1e6])) : null;
    if (so) { so.ton_152 = t152?.[v.ma] ?? null; so.con_30 = [so.tien, so.thu_30, so.chi_30, so.den_han_30].includes(null) ? null : so.tien + so.thu_30 - so.chi_30 - so.den_han_30; so.ton = cong([so.ton_152, so.ton_154, so.ton_155], x => x); }
    return { ma: v.ma, ten: v.ten, nganh: v.nganh, co: tim[cauHinh.thu_nhap].luyKe !== null || tim[cauHinh.chi_phi].luyKe !== null, thu: lay(cauHinh.thu_nhap), dt: lay(cauHinh.doanh_thu), ln: lay('LN'), so };
  });

  const gop = ds => { const co = ds.filter(d => d.co), r = { coSo: co.length, tong: ds.length }; for (const k of ['thu', 'dt', 'ln']) r[k] = { th: cong(co, d => d[k].th), kh: cong(co, d => d[k].kh) }; const s = ds.filter(d => d.so); r.so = s.length ? Object.fromEntries([...TRUONG, 'ton_152', 'con_30', 'ton'].map(k => [k, cong(s, d => d.so[k])])) : null; r.thieu152 = s.filter(d => d.so.ton_152 === null).map(d => d.ten); return r; };
  const xet = (g, ds) => {
    if (!g.coSo) return { muc: null, ly: [] }; const ly = [], them = (muc, chu) => ly.push({ muc, chu }), { th, kh } = g.ln;
    if (kh > 0) { const d = th / kh; if (d < tg.dat.theo_doi) them(2, `lợi nhuận đạt ${Math.round(d * 100)}%`); else if (d < tg.dat.tot) them(1, `lợi nhuận đạt ${Math.round(d * 100)}%`); } else if (kh !== null && th < kh) them(2, 'lợi nhuận thấp hơn kế hoạch');
    if (g.so?.phai_thu) { const q = g.so.qua_han / g.so.phai_thu; if (q >= tg.qua_han.theo_doi) them(q >= tg.qua_han.xu_ly ? 2 : 1, `quá hạn ${Math.round(q * 100)}% phải thu`); }
    const am = ds.filter(d => d.so && d.so.con_30 !== null && d.so.con_30 < tg.tien_toi_thieu); if (am.length) them(2, `${am.length === 1 ? am[0].ten : am.length + ' đơn vị'} thiếu tiền 30 ngày tới`);
    ly.sort((a, b) => b.muc - a.muc); return { muc: ly[0]?.muc ?? 0, ly };
  };
  const nganh = [...new Set([...dm.nganh, ...dv.map(d => d.nganh)])].map(ten => { const ds = dv.filter(d => d.nganh === ten), g = gop(ds); return { ten, ...g, ...xet(g, ds) }; });
  const viec = [], dua = (loai, d, tien, them = {}) => { const q = tg.viec[loai]; if (tien >= q.nguong) viec.push({ loai, ma: loai, ma_dv: d.ma ?? d.ma_dv, don_vi: d.ten ?? d.don_vi, tien, diem: tien / q.nguong, phu_trach: q.phu_trach, ten: q.ten, cau: q.cau, ...them }); };
  for (const d of dv) { if (d.co && d.dt.kh !== null) dua('DOANH_THU', d, d.dt.kh - (d.dt.th ?? 0)); if (d.so) { if (d.so.con_30 !== null) dua('DONG_TIEN', d, tg.tien_toi_thieu - d.so.con_30); dua('QUA_HAN', d, d.so.qua_han); dua('TON_CHAM', d, d.so.ton_cham); } }
  for (const x of giaiTrinhNhieu(dsDonVi(kho, dm), cauHinh, thang)) if (x.muc === 'vuot') dua('CHI_PHI', { ma: x.ma_dv, ten: x.don_vi }, -x.anhHuong, { ma: x.ma, ten: `${x.ten} vượt kế hoạch`, phu_trach: x.nganh });
  viec.sort((a, b) => b.diem - a.diem); const dem = {}, dau = viec.filter(v => (dem[v.loai] = (dem[v.loai] ?? 0) + 1) <= tg.moi_loai_truoc), chon = [...dau, ...viec.filter(v => !dau.includes(v))].slice(0, tg.so_viec).sort((a, b) => b.diem - a.diem);
  return { dv, tong: gop(dv), nganh, viec: chon, conLai: viec.filter(v => !chon.includes(v)) };
}
