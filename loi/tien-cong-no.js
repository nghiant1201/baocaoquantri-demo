import { kiemTra } from './nhap-lieu.js'; import { loiDong } from './so-dau-ky.js';
import { themNgay } from './ngay-thang.js'; import { soDen } from './chung-tu.js'; export { themNgay, soDen };
const vn = d => d.split('-').reverse().join('/'), cachNgay = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
/** bang: các dòng ô thô, có dòng tiêu đề là tên hoặc mã cột. Lỗi trả về theo số dòng của bảng đó. */
export function kiemBang(cn, ma, bang, ngay) {
  const b = cn.bang[ma], r = kiemTra(bang, { cot: b.cot }), loi = [...r.loi]; for (const t of r.cotLa ?? []) loi.push({ dong: r.dongDau, cot: t, noi_dung: 'Cột này không có trong mẫu' });
  if (r.soDong > cn.toi_da_dong) loi.push({ dong: 0, cot: '', noi_dung: `Tối đa ${cn.toi_da_dong} dòng một danh sách` });
  if (loi.length) return { dong: [], loi, soDong: r.soDong };
  const thay = new Map(), ten = m => b.cot.find(c => c.ma === m).ten;
  r.dong.forEach((d, i) => {
    const bao = (c, t) => loi.push({ dong: r.viTri[i], cot: ten(c), noi_dung: t });
    for (const c of b.cot) { const v = d[c.ma]; if (v === undefined) continue;
      if (c.duong && !(v > 0)) bao(c.ma, 'Phải lớn hơn 0'); if (c.khong_am && v < 0) bao(c.ma, 'Không được âm');
      if (typeof v === 'string' && v.length > 200) bao(c.ma, 'Dài quá 200 ký tự'); if (c.sau_cot && v < d[c.sau_cot]) bao(c.ma, `Đang trước ${ten(c.sau_cot).toLowerCase()}`);
      if (c.so_ngay === 'qua' && v > ngay) bao(c.ma, `Đang sau ngày số liệu ${vn(ngay)}`); if (c.so_ngay === 'toi' && v < ngay) bao(c.ma, `Đang trước ngày số liệu ${vn(ngay)}`); }
    for (const c of b.cot) if (c.truoc_mo && d[c.ma] !== undefined && (!Number.isInteger(d[c.ma]) || d[c.ma] < 1 || d[c.ma] > (c.den ?? 12))) bao(c.ma, `Phải là tháng từ 1 đến ${c.den ?? 12}`);
    loiDong(ma, d, bao);
    if (ma === 'TIEN') { if (d.loai_tien !== 'VND' && d.ty_gia === undefined) bao('ty_gia', `Tiền ${d.loai_tien} phải có tỷ giá`); if (d.loai_tien === 'VND' && d.ty_gia !== undefined && d.ty_gia !== 1) bao('ty_gia', 'Tiền VND thì để trống'); }
    if (ma === 'VAY' && d.goc_tra > d.du_no) bao('goc_tra', 'Lớn hơn dư nợ');
    if (b.khoa.length) { const k = JSON.stringify(b.khoa.map(x => String(d[x] ?? '').toLowerCase())); if (thay.has(k)) bao(b.khoa.at(-1), `Trùng với dòng ${thay.get(k)}`); else thay.set(k, r.viTri[i]); }
  });
  return { dong: loi.length ? [] : r.dong, loi, soDong: r.soDong };
}
/** Các danh sách theo ngày phải có và phải còn mới; danh sách cả năm và danh sách tùy chọn thì không nhắc. */
export const bangXet = cn => Object.entries(cn.bang).filter(([, b]) => !b.nam && !b.tuy_chon);
/** Cộng một danh sách, đơn vị đồng. Quá hạn và 30 ngày tới tính từ ngày của chính danh sách đó. */
export function tongBang(ma, dong, ngay) {
  const den = themNgay(ngay, 30), cong = (f, loc = () => true) => dong.filter(loc).reduce((a, d) => a + f(d), 0), tien = d => d.so_tien;
  const kq = f => cong(d => (['511', '515', '711'].includes(d.tk) ? 1 : -1) * f(d), d => d.tk !== 'SL'), thang = d => Object.keys(d).filter(k => /^t\d+$/.test(k)).reduce((a, k) => a + d[k], 0), cuoi = k => dong.toSorted((a, b) => b.thang - a.thang).find(d => d[k] !== undefined)?.[k] ?? 0;
  return { KE_HOACH: () => ({ kh_dt: cong(d => d.kh ?? 0, d => d.tk === '511'), kh_ln: kq(d => d.kh ?? 0), th_dt: cong(thang, d => d.tk === '511'), th_ln: kq(thang) }), SO_DU_CU: () => ({ ton_cu: cuoi('ton'), thu_cu: cuoi('phai_thu'), han_cu: cuoi('qua_han') }), TON_152: () => ({ ton_152: cong(tien) }), TON_HANG: () => ({ ton_155: cong(tien), ton_cham: cong(tien, d => cachNgay(d.ngay_nhap, ngay) > 90) }), DO_DANG: () => ({ ton_154: cong(tien) }),
    TIEN: () => ({ tien: cong(d => d.so_du * (d.ty_gia ?? 1)) }),
    VAY: () => ({ vay_ngan: cong(d => d.du_no, d => d.loai === 'Ngắn hạn'), vay_dai: cong(d => d.du_no, d => d.loai === 'Dài hạn'), den_han_30: cong(d => d.goc_tra + d.lai_tra, d => d.ngay_tra <= den), vay_qua_han: cong(d => d.goc_tra + d.lai_tra, d => d.ngay_tra < ngay) }),
    HAN_MUC: () => ({ han_muc: cong(d => d.han_muc, d => !d.het_han || d.het_han >= ngay) }),
    PHAI_THU: () => ({ phai_thu: cong(tien), qua_han: cong(tien, d => d.han_tt < ngay), thu_hd: cong(tien, d => { const n = d.ngay_du_kien ?? (d.han_tt >= ngay ? d.han_tt : ''); return n && n <= den; }) }),
    PHAI_TRA: () => ({ phai_tra: cong(tien), tra_qua_han: cong(tien, d => d.han_tt < ngay), chi_hd: cong(tien, d => (d.ngay_du_kien ?? d.han_tt) <= den) }),
    KHAC: () => ({ thu_khac: cong(tien, d => d.loai === 'Thu' && d.ngay >= ngay && d.ngay <= den), chi_khac: cong(tien, d => d.loai === 'Chi' && d.ngay >= ngay && d.ngay <= den) }) }[ma]();
}
/** Danh sách mới nhất của một đơn vị tính đến ngày đang xem. */
export const banMoi = (ds, ma_dv, bang, ngay) => ds.filter(x => x.don_vi === ma_dv && x.bang === bang && x.ngay <= ngay).sort((a, b) => a.ngay < b.ngay ? 1 : -1)[0] ?? null;
/** dl: { tien_no, ct, phieu, doi_tac }. Số tính đến ngày đang xem = danh sách gốc + phiếu sau đó. Ra đúng dạng trang Tổng giám đốc đang dùng (triệu đồng). Danh sách chưa nhập thì để trống, không coi là 0. */
export function gopTienNo(ds, cn, dvs, ngay, ton = null, ct = { khach_hang: [], ncc_them: {} }, dmKho = { nha_cung_cap: [] }) {
  const dl = Array.isArray(ds) ? { tien_no: ds } : ds;
  const don_vi = {}, thieu = [], cu = [], cacNgay = new Set();
  for (const v of dvs) {
    const t = {}, chua = [], qua = []; for (const [m, b] of bangXet(cn)) { const x = soDen(dl, ct, dmKho, v.ma, m, ngay); if (!x) { chua.push(b.ten); continue; } cacNgay.add(x.cap); if (cachNgay(x.cap, ngay) > (b.cu_sau_ngay ?? cn.cu_sau_ngay)) qua.push(`${b.ten} ngày ${vn(x.cap)}`); Object.assign(t, tongBang(m, x.dong, ngay)); }
    const cong = (a, b) => a === undefined || b === undefined ? undefined : a + b, tr = k => t[k] === undefined ? null : t[k] / 1e6; t.thu_30 = cong(t.thu_hd, t.thu_khac); t.chi_30 = cong(t.chi_hd, t.chi_khac);
    don_vi[v.ma] = { ...Object.fromEntries(['tien', 'thu_30', 'chi_30', 'den_han_30', 'vay_ngan', 'vay_dai', 'han_muc', 'phai_thu', 'qua_han'].map(k => [k, tr(k)])), ...Object.fromEntries(['ton_154', 'ton_155', 'ton_cham'].map(k => [k, ton?.don_vi[v.ma]?.[k] ?? null])) };
    if (chua.length) thieu.push({ ten: v.ten, bang: chua.length === bangXet(cn).length ? [] : chua }); if (qua.length) cu.push({ ten: v.ten, bang: qua });
  }
  return { don_vi, thieu, cu, ngay: [...cacNgay].sort() };
}
/** Tuổi nợ theo từng khách hoặc nhà cung cấp, xếp theo số quá hạn. */
export function tuoiNo(dong, ngay, muc, ma = 'ma_kh', ten = 'ten_kh') {
  return [...Map.groupBy(dong, d => d[ma])].map(([m, ds]) => { const o = Array(muc.length + 2).fill(0); for (const d of ds) { const q = cachNgay(d.han_tt, ngay); o[q <= 0 ? 0 : muc.findIndex(x => q <= x) + 1 || muc.length + 1] += d.so_tien; } const tong = o.reduce((a, x) => a + x, 0); return { ma: m, ten: ds[0][ten], o, tong, qua: tong - o[0] }; }).sort((a, b) => b.qua - a.qua || b.tong - a.tong);
}
/** Tồn hàng để bán theo mặt hàng, số minh họa: chia ton_155 và ton_cham của từng đơn vị ra các lô, cộng lại đúng bằng số đó. */
export function hangMau(no, ma) {
  const x = no?.don_vi[ma], hang = no?.hang?.[ma]; if (!x?.ton_155 || !hang?.length) return [];
  const lo = (tong, chia) => { let con = Math.round(tong * 1e6); return chia.map(([i, tuoi, ty], k) => { const gt = k === chia.length - 1 ? con : Math.round(tong * ty) * 1e6; con -= gt; const h = hang[i % hang.length]; return { ma: h.ma, ten: h.ten, dvt: h.dvt, sl: Math.max(1, Math.round(gt / h.gia)), ngay_nhap: themNgay(no.ngay, -tuoi), tuoi, gt }; }).filter(d => d.gt > 0); };
  return [...lo(x.ton_cham ?? 0, [[1, 128, .45], [0, 175, .3], [2, 240, 0]]), ...lo(x.ton_155 - (x.ton_cham ?? 0), [[0, 12, .4], [1, 34, .3], [2, 58, .2], [0, 81, 0]])];
}
/** Số minh họa: chi tiết tự đặt, cộng lại đúng bằng tổng trong tien-no-mau.json. */
export function taoTienNoMau(no) {
  const n = no.ngay, ng = k => themNgay(n, k), ra = [];
  for (const [don_vi, x] of Object.entries(no.don_vi)) {
    const tr = v => Math.round(v) * 1e6, chia = (t, ...ty) => { const o = ty.map(q => Math.round(t * q)); return [...o, t - o.reduce((a, b) => a + b, 0)].map(tr); }, day = don_vi.length;
    const usd = x.tien > 6000 ? 50000 : 0, [qu, n1, n2] = chia(x.tien - usd * 25400 / 1e6, .03, .6), [v1, v2] = chia(x.vay_ngan, .6), [g1, l1, g2, l2] = chia(x.den_han_30, .9, .03, .05), [h1, h2] = chia(x.han_muc, .6);
    const trong = x.phai_thu - x.qua_han, gan = Math.round(Math.min(trong * .6, x.thu_30 * .85)), [a1, a2] = chia(gan, .55), [b1, b2] = chia(trong - gan, .7), [q1, q2, q3] = chia(x.qua_han, .45, .3), tra = Math.round(x.chi_30 * .65), [t1, t2, t3] = chia(tra, .5, .35), [c1, c2, c3] = chia(x.chi_30 - tra, .6, .25);
    const hd = (k, t, lui, han, tien, dk) => ({ [k]: t[0], [k === 'ma_kh' ? 'ten_kh' : 'ten_ncc']: t[1], so_hd: `HD-${String(lui * 7 + day).padStart(4, '0')}`, ngay_hd: ng(-lui), han_tt: ng(han), so_tien: tien, ...(dk ? { ngay_du_kien: ng(dk) } : {}) }), K = c => [`KH0${'ABCD'.indexOf(c) + 1}`, `Khách hàng ${c}`], C = c => [`NCC0${'ABC'.indexOf(c) + 1}`, `Nhà cung cấp ${c}`];
    const luu = (bang, dong) => ra.push({ don_vi, ngay: n, bang, dong: dong.filter(d => !('so_tien' in d) || d.so_tien > 0) });
    luu('TIEN', [{ tk: '111', noi_giu: 'Quỹ tiền mặt', loai_tien: 'VND', so_du: qu }, { tk: '112', noi_giu: 'Ngân hàng 1, TK minh họa 01', loai_tien: 'VND', so_du: n1 }, { tk: '112', noi_giu: 'Ngân hàng 2, TK minh họa 02', loai_tien: 'VND', so_du: n2 }, ...(usd ? [{ tk: '112', noi_giu: 'Ngân hàng 1, TK minh họa 03', loai_tien: 'USD', so_du: usd, ty_gia: 25400 }] : [])]);
    luu('VAY', [{ ngan_hang: 'Ngân hàng 1', khe_uoc: 'KU-NH-01', loai: 'Ngắn hạn', du_no: v1, ngay_tra: ng(18), goc_tra: g1, lai_tra: l1 }, { ngan_hang: 'Ngân hàng 2', khe_uoc: 'KU-NH-02', loai: 'Ngắn hạn', du_no: v2, ngay_tra: ng(63), goc_tra: v2, lai_tra: 0 }, { ngan_hang: 'Ngân hàng 1', khe_uoc: 'KU-DH-01', loai: 'Dài hạn', du_no: tr(x.vay_dai), ngay_tra: ng(23), goc_tra: g2, lai_tra: l2 }]);
    luu('HAN_MUC', [{ ngan_hang: 'Ngân hàng 1', han_muc: h1, het_han: ng(200) }, { ngan_hang: 'Ngân hàng 2', han_muc: h2, het_han: ng(260) }]);
    luu('PHAI_THU', [hd('ma_kh', K('A'), 40, 8, a1), hd('ma_kh', K('B'), 25, 20, a2), hd('ma_kh', K('A'), 10, 50, b1), hd('ma_kh', K('D'), 5, 55, b2), hd('ma_kh', K('B'), 60, -15, q1), hd('ma_kh', K('C'), 105, -45, q2), hd('ma_kh', K('C'), 160, -100, q3)]);
    luu('PHAI_TRA', [hd('ma_ncc', C('A'), 35, 10, t1), hd('ma_ncc', C('B'), 28, 22, t2), hd('ma_ncc', C('C'), 65, -5, t3), hd('ma_ncc', C('A'), 8, 52, t1)]);
    if (no.hang) luu('TON_HANG', hangMau(no, don_vi).map(h => ({ ma_hang: h.ma, ten_hang: h.ten, dvt: h.dvt, ngay_nhap: h.ngay_nhap, so_luong: h.sl, so_tien: h.gt }))); if (no.hang) luu('DO_DANG', x.ton_154 ? [{ bo_phan: 'Toàn đơn vị', noi_dung: 'Hàng đang làm dở', so_tien: tr(x.ton_154) }] : []);
    luu('KHAC', [{ ngay: ng(12), loai: 'Thu', noi_dung: 'Bán hàng thu tiền ngay', so_tien: tr(x.thu_30 - gan) }, { ngay: ng(13), loai: 'Chi', noi_dung: 'Trả lương tháng 10', so_tien: c1 }, { ngay: ng(20), loai: 'Chi', noi_dung: 'Nộp thuế', so_tien: c2 }, { ngay: ng(7), loai: 'Chi', noi_dung: 'Tiền điện, chi phí khác', so_tien: c3 }]);
  }
  return ra;
}
