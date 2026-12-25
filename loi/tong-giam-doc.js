import { dungCay } from './cay-tai-khoan.js'; import { dsDonVi, giaiTrinhNhieu } from './nhieu-don-vi.js'; import { phanCoSo } from './theo-ngay.js'; import { tinhKho } from './kho-152.js';
const MUC = ['Tốt', 'Cần theo dõi', 'Cần xử lý'], TRUONG = ['tien', 'thu_30', 'chi_30', 'den_han_30', 'vay_ngan', 'vay_dai', 'han_muc', 'phai_thu', 'qua_han', 'ton_154', 'ton_155', 'ton_cham'];
export { MUC };
export function ton152(dl, vatTu, ngay) {
  const ra = {}; for (const ma of new Set(dl.ton_dau.map(t => t.don_vi))) ra[ma] = Object.values(tinhKho({ tonDau: dl.ton_dau.filter(t => t.don_vi === ma), phieu: dl.phieu.filter(p => p.don_vi === ma && p.ngay <= ngay), vatTu }).ton).reduce((a, x) => a + x.gt, 0); return ra;
}
export function tongGiamDoc({ kho, dm, cauHinh, ch, tg, tienNo = null, t152 = null, t154 = null, don = null, thang, ngay = '' }) {
  const cong = (ds, f) => ds.reduce((a, d) => { const x = f(d); return x === null || x === undefined ? a : (a ?? 0) + x; }, null);
  const dv = dsDonVi(kho, dm).map(v => {
    if (!v.la) return { ma: v.ma, ten: v.ten, nganh: v.nganh, co: false, so: null };
    const { tim } = dungCay(v.la, cauHinh, { thang }), p = phanCoSo(v, cauHinh, ch, { thang, ngay }), lay = k => ({ th: tim[k].luyKe, kh: tim[k].kh === null ? null : tim[k].kh * p.nam }), x = tienNo?.don_vi[v.ma], so = x ? Object.fromEntries(TRUONG.map(k => [k, x[k] === null || x[k] === undefined ? null : x[k] * 1e6])) : null;
    if (so) { so.ton_152 = t152?.[v.ma] ?? null; if (t154?.[v.ma]) so.ton_154 = t154[v.ma].tien; so.con_han = [so.han_muc, so.vay_ngan].includes(null) ? null : so.han_muc - so.vay_ngan; so.con_30 = [so.tien, so.thu_30, so.chi_30, so.den_han_30].includes(null) ? null : so.tien + so.thu_30 - so.chi_30 - so.den_han_30; so.ton = cong([so.ton_152, so.ton_154, so.ton_155], x => x); }
    return { ma: v.ma, ten: v.ten, nganh: v.nganh, thieuThang: p.thieu, co: tim[cauHinh.thu_nhap].luyKe !== null || tim[cauHinh.chi_phi].luyKe !== null, thu: lay(cauHinh.thu_nhap), dt: lay(cauHinh.doanh_thu), ln: lay('LN'), so, don: don?.[v.ma] ?? null };
  });

  const gop = ds => { const co = ds.filter(d => d.co), r = { coSo: co.length, tong: ds.length }; for (const k of ['thu', 'dt', 'ln']) r[k] = { th: cong(co, d => d[k].th), kh: cong(co, d => d[k].kh) }; const s = ds.filter(d => d.so); r.so = s.length ? Object.fromEntries([...TRUONG, 'ton_152', 'con_30', 'con_han', 'ton'].map(k => [k, cong(s, d => d.so[k])])) : null; const dh = ds.filter(d => d.don); r.don = dh.length ? Object.fromEntries(['con', 'tre', 'den_30', 'so_mo', 'so_tre'].map(k => [k, dh.reduce((a, d) => a + d.don[k], 0)])) : null; r.thieu152 = s.filter(d => d.so.ton_152 === null).map(d => d.ten); return r; };
  const ptr = x => `${(x * 100).toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%`, tr = x => (x / 1e6).toLocaleString('vi-VN', { maximumFractionDigits: 0 });
  const xet = (g, ds) => {
    const { th, kh } = g.ln, d = kh > 0 ? th / kh : null, chua = { muc: null, ly: ['Chưa có số.'] };
    const mLN = (a, b) => a === null || b === null ? null : b > 0 ? (a / b < tg.dat.theo_doi ? 2 : a / b < tg.dat.tot ? 1 : 0) : a < b ? 2 : 0, mNo = (a, b) => !(b > 0) || a === null ? 0 : a / b < tg.qua_han.theo_doi ? 0 : a / b < tg.qua_han.xu_ly ? 1 : 2, nang = (x, y) => y.muc - x.muc || y.do - x.do;
    const eLN = ds.filter(x => x.co && x.ln.th !== null && x.ln.kh !== null).map(x => ({ ma: x.ma, ten: x.ten, muc: mLN(x.ln.th, x.ln.kh), do: x.ln.kh > 0 ? -x.ln.th / x.ln.kh : 0, chu: x.ln.kh > 0 ? ptr(x.ln.th / x.ln.kh) : tr(x.ln.th) })).sort(nang), eNo = ds.filter(x => x.so?.phai_thu > 0 && x.so.qua_han !== null).map(x => ({ ma: x.ma, ten: x.ten, muc: mNo(x.so.qua_han, x.so.phai_thu), do: x.so.qua_han / x.so.phai_thu, chu: ptr(x.so.qua_han / x.so.phai_thu) })).sort(nang), xauNhat = e => e[0]?.muc > 0 ? e[0] : null;
    const ln = !g.coSo || th === null || kh === null ? chua : { muc: Math.max(mLN(th, kh), eLN[0]?.muc ?? 0), xau: xauNhat(eLN), ly: [d === null ? `Lợi nhuận ${tr(th)}, kế hoạch cùng thời gian ${tr(kh)} triệu đồng.` : `Lợi nhuận đạt ${ptr(d)} kế hoạch cùng thời gian: ${tr(th)} trên ${tr(kh)} triệu đồng.`, ...(ds.filter(x => x.co).length > 1 ? eLN.map(x => `${x.ten}: ${x.chu}.`) : [])] };
    const co = ds.filter(x => x.so && x.so.con_30 !== null), am = co.filter(x => x.so.con_30 < tg.tien_toi_thieu);
    const tien = !co.length ? chua : { muc: am.length ? 2 : 0, xau: am.length ? (x => ({ ma: x.ma, ten: x.ten, muc: 2, chu: `${x.so.con_30 < 0 ? 'thiếu' : 'còn'} ${tr(Math.abs(x.so.con_30))}` }))([...am].sort((a, b) => a.so.con_30 - b.so.con_30)[0]) : null, ly: co.map(x => `${x.ten}: dự kiến ${x.so.con_30 < 0 ? 'thiếu' : 'còn'} ${tr(Math.abs(x.so.con_30))} triệu đồng sau 30 ngày${x.so.con_han === null ? '' : `, hạn mức vay còn ${tr(x.so.con_han)} theo hợp đồng`}.`) };
    const no = !g.so || g.so.phai_thu === null || g.so.qua_han === null ? chua : { muc: Math.max(mNo(g.so.qua_han, g.so.phai_thu), eNo[0]?.muc ?? 0), xau: xauNhat(eNo), ly: ds.filter(x => x.so?.phai_thu).map(x => `${x.ten}: quá hạn ${tr(x.so.qua_han)} trên ${tr(x.so.phai_thu)} triệu đồng phải thu, bằng ${ptr(x.so.qua_han / x.so.phai_thu)}.`) };
    return { nhan: { ln, tien, no } };
  };
  const thieuSo = dv.filter(d => !d.co || d.thieuThang?.length).map(d => ({ ma_dv: d.ma, don_vi: d.ten, nganh: d.nganh, thang: d.co ? d.thieuThang : null, ma: 'THIEU_SO', ten: tg.thieu_so.ten, phu_trach: tg.thieu_so.phu_trach }));
  const nganh = [...new Set([...dm.nganh, ...dv.map(d => d.nganh)])].map(ten => { const ds = dv.filter(d => d.nganh === ten), g = gop(ds); return { ten, ...g, ...xet(g, ds) }; });
  const viec = [], dua = (loai, d, tien, them = {}) => { const q = tg.viec[loai]; if (tien >= q.nguong) viec.push({ loai, ma: loai, ma_dv: d.ma ?? d.ma_dv, don_vi: d.ten ?? d.don_vi, tien, diem: tien / q.nguong, nguong: q.nguong, phu_trach: q.phu_trach, ten: q.ten, cau: q.cau, ...them }); };
  for (const d of dv) { if (d.don && tg.viec.DON_TRE) dua('DON_TRE', d, d.don.tre); if (d.co && d.dt.kh !== null) dua('DOANH_THU', d, d.dt.kh - (d.dt.th ?? 0)); if (d.so) { if (d.so.con_30 !== null) dua('DONG_TIEN', d, tg.tien_toi_thieu - d.so.con_30, { con_han: d.so.con_han, qua_han: d.so.qua_han }); dua('QUA_HAN', d, d.so.qua_han); dua('TON_CHAM', d, d.so.ton_cham); } }
  for (const x of giaiTrinhNhieu(dsDonVi(kho, dm), cauHinh, thang)) if (x.muc === 'vuot') dua('CHI_PHI', { ma: x.ma_dv, ten: x.don_vi }, -x.anhHuong, { ma: x.ma, ten: `${x.ten} vượt kế hoạch`, phu_trach: x.nganh });
  viec.sort((a, b) => b.diem - a.diem); const dem = {}, dau = viec.filter(v => (dem[v.loai] = (dem[v.loai] ?? 0) + 1) <= tg.moi_loai_truoc), chon = [...dau, ...viec.filter(v => !dau.includes(v))].slice(0, tg.so_viec).sort((a, b) => b.diem - a.diem);
  return { dv, tong: gop(dv), nhanTong: xet(gop(dv), dv).nhan, nganh, thieuSo, viec: chon, conLai: viec.filter(v => !chon.includes(v)) };
}
