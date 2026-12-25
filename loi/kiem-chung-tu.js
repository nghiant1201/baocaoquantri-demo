import { soDen, banGoc, chamBang, congBH, tienNM, chuanHD, chuanMa, dsKhach, dsNCC, TU_PHIEU } from './chung-tu.js'; import { themNgay, ngayDung } from './ngay-thang.js'; import { LOAI_SX, dungSX, dsHang } from './san-xuat.js';
const vn = d => d.split('-').reverse().join('/'), tien = x => Math.round(x).toLocaleString('vi-VN');
/** Lỗi số dư của một đơn vị, tính riêng từng đoạn giữa hai danh sách gốc. */
export function loiSo(dl, ct, dmKho, dv, nam) {
  return TU_PHIEU.flatMap(bang => { const g = dl.tien_no.filter(x => x.don_vi === dv && x.bang === bang && x.lam_goc !== false).map(x => x.ngay).sort(); return g.flatMap((_, i) => soDen(dl, ct, dmKho, dv, bang, i + 1 < g.length ? themNgay(g[i + 1], -1) : `${nam}-12-31`).loi); });
}
/** Lỗi mới sinh ra do một thao tác; lỗi có từ trước thì không chặn. */
export const loiMoi = (truoc, sau) => { const c = [...truoc]; return sau.filter(x => { const i = c.indexOf(x); if (i < 0) return true; c.splice(i, 1); return false; }); };
export const soMoi = (ds, cot, dv, dau) => dau + String(ds.filter(x => x.don_vi === dv && x[cot].startsWith(dau)).reduce((a, x) => Math.max(a, +x[cot].slice(dau.length) || 0), 0) + 1).padStart(3, '0');
/** Nhắc khi phiếu nằm trong khoảng danh sách gốc đã gồm, hoặc chưa có danh sách gốc. */
export function nhacPhieu(dl, cn, c) {
  return chamBang(c).flatMap(b => { const ten = cn.bang[b].ten, g = dl.tien_no.filter(x => x.don_vi === c.don_vi && x.bang === b && x.lam_goc !== false).map(x => x.ngay).sort().at(-1); return !g ? [`Chưa có danh sách ${ten} làm số đầu kỳ nên chưa tính được số còn lại.`] : g >= c.ngay ? [`Danh sách ${ten} ngày ${vn(g)} đã gồm phiếu này, số còn lại không đổi.`] : []; });
}
/** Trả về phiếu đã chuẩn hóa; sai thì gọi loi(). */
export function dungCT(b, mt) {
  const { v, bps, ct, dmKho, dl, loi } = mt; if (LOAI_SX.includes(b.loai)) return dungSX(b, mt);
  const chu = (x, ten, dai = 100, bat = true) => { const s = String(x ?? '').trim(); if (!s) return bat ? loi(`Chưa nhập ${ten}.`) : ''; if (s.length > dai) loi(`${ten} dài quá ${dai} ký tự.`); return s; }, so = (x, ten, am = false) => typeof x === 'number' && isFinite(x) && (am || x >= 0) ? x : loi(`${ten} không đúng.`), ngay = (x, ten) => ngayDung(x) ? x : loi(`${ten} không đúng.`);
  if (!Object.hasOwn(ct.loai, b.loai)) loi('Loại phiếu không đúng.'); const L = b.loai, chung = { loai: L, ngay: b.ngay, dien_giai: chu(b.dien_giai, 'Diễn giải', 200, false) };
  const doiTac = (ds, ma, ten) => ds.find(x => chuanMa(x.ma) === chuanMa(chu(ma, `mã ${ten}`))) ?? loi(`Mã ${ten} "${ma}" không có trong danh mục.`), khach = () => doiTac(dsKhach(ct, dl), b.ma_kh, 'khách hàng'), ncc = () => doiTac(dsNCC(ct, dmKho, dl), b.ma_ncc, 'nhà cung cấp');
  if (L === 'BH') {
    const dh = b.don_hang ? dl.ct.find(c => c.loai === 'DH' && !c.huy && c.don_vi === v.ma && c.so_ct === b.don_hang) ?? loi(`Không thấy đơn hàng ${b.don_hang}.`) : null; if (!dh && ct.sx?.bat_buoc_don && dsHang(ct, dl, v.ma).length) loi('Chưa chọn đơn hàng.');
    if (dh) { b = { ...b, ma_kh: b.ma_kh || dh.ma_kh, bo_phan: b.bo_phan || dh.bo_phan, dong: Array.isArray(b.dong) ? b.dong.map((d, i) => { const x = dh.dong.find(y => chuanMa(y.ma_hang) === chuanMa(d.ma_hang)) ?? loi(`Dòng ${i + 1}: chọn mặt hàng của đơn ${dh.so_ct}.`); return { ...d, ma_hang: x.ma_hang, ten_hang: d.ten_hang || x.ten_hang, dvt: d.dvt || x.dvt, don_gia: d.don_gia ?? x.don_gia, thue_suat: d.thue_suat ?? x.thue_suat }; }) : b.dong }; if (chuanMa(b.ma_kh) !== chuanMa(dh.ma_kh)) loi(`Đơn ${dh.so_ct} của khách khác.`); }
    const k = khach(), so_hd = chu(b.so_hd, 'số hóa đơn', 40); if (!bps.includes(b.bo_phan)) loi('Chọn nhà máy.');
    const cu = dl.ct.find(c => c.loai === 'BH' && !c.huy && c.don_vi === v.ma && chuanHD(c.so_hd) === chuanHD(so_hd)); if (cu) loi(`Hóa đơn ${so_hd} đã nhập ở phiếu ${cu.so_ct}.`);
    if (!Array.isArray(b.dong) || !b.dong.length) loi('Phiếu chưa có dòng hàng nào.'); if (b.dong.length > 200) loi('Một phiếu tối đa 200 dòng.');
    const dong = b.dong.map((d, i) => { const D = `Dòng ${i + 1}: `, sl = so(d.so_luong, D + 'số lượng'), dg = so(d.don_gia, D + 'đơn giá'), nhan = Math.round(sl * dg), t = d.tien === undefined ? nhan : so(d.tien, D + 'thành tiền', true); if (d.tien === undefined && !(sl > 0 && dg > 0)) loi(D + 'số lượng, đơn giá phải lớn hơn 0.'); if (t > 0 && Math.abs(t - nhan) > ct.dung_sai) loi(`${D}thành tiền ${tien(t)}, số lượng nhân đơn giá được ${tien(nhan)}.`); if (!ct.thue_suat.includes(d.thue_suat)) loi(`${D}thuế suất phải là ${ct.thue_suat.join(', ')}%.`); if (d.ma_hang && !dh && !dsHang(ct, dl, v.ma).some(h => h.ma === d.ma_hang)) loi(`${D}mã mặt hàng "${d.ma_hang}" không có trong danh mục.`); return { ...(d.ma_hang ? { ma_hang: d.ma_hang } : {}), ten_hang: chu(d.ten_hang, `tên hàng ở dòng ${i + 1}`, 200), dvt: chu(d.dvt, D + 'đơn vị tính', 30, false), so_luong: sl, don_gia: dg, thue_suat: d.thue_suat, tien: t }; });
    const c = congBH(dong), thue = b.thue === undefined ? c.thue : so(b.thue, 'Tiền thuế'); if (Math.abs(thue - c.thue) > ct.dung_sai) loi(`Tiền thuế ${tien(thue)}, tính theo dòng được ${tien(c.thue)}.`); if (!(c.tien > 0)) loi('Tổng tiền hàng phải lớn hơn 0.');
    const han_tt = b.han_tt ? ngay(b.han_tt, 'Hạn thanh toán') : themNgay(b.ngay, k.han_no ?? ct.han_no); if (han_tt < b.ngay) loi('Hạn thanh toán đang trước ngày hóa đơn.');
    return { ...chung, ...(dh ? { don_hang: dh.so_ct } : {}), so_hd, ngay_hd: b.ngay, han_tt, ma_kh: k.ma, bo_phan: b.bo_phan, dong, tien: c.tien, thue, tong: c.tien + thue };
  }
  if (L === 'HM') {
    const n = ncc(), so_hd = chu(b.so_hd, 'số hóa đơn', 40), ngay_hd = ngay(b.ngay_hd, 'Ngày hóa đơn'); if (ngay_hd > b.ngay) loi('Ngày hóa đơn đang sau ngày ghi nhận.');
    const cu = dl.ct.find(c => c.loai === 'HM' && !c.huy && chuanMa(c.ma_ncc) === chuanMa(n.ma) && chuanHD(c.so_hd) === chuanHD(so_hd)); if (cu) loi(`Hóa đơn ${so_hd} của ${n.ten} đã nhập ở phiếu ${cu.so_ct}.`);
    const t = so(b.tien, 'Tiền hàng'), thue = so(b.thue, 'Tiền thuế'); if (!(t > 0)) loi('Tiền hàng phải lớn hơn 0.'); if (thue > t * Math.max(...ct.thue_suat) / 100 + ct.dung_sai) loi(`Tiền thuế ${tien(thue)} lớn hơn mức thuế cao nhất.`);
    const han_tt = b.han_tt ? ngay(b.han_tt, 'Hạn thanh toán') : themNgay(ngay_hd, n.han_no ?? ct.han_no); if (han_tt < ngay_hd) loi('Hạn thanh toán đang trước ngày hóa đơn.');
    if (b.tk_cp) { if (!Object.hasOwn(ct.tk_dich_vu ?? {}, b.tk_cp)) loi('Chọn tài khoản chi phí.'); if (!bps.includes(b.bo_phan)) loi('Chọn nhà máy chịu chi phí.'); return { ...chung, so_hd, ngay_hd, han_tt, ma_ncc: n.ma, tk_cp: b.tk_cp, bo_phan: b.bo_phan, phieu: [], tien: t, thue, tong: t + thue }; }
    const phieu = [...new Set(b.phieu ?? [])]; if (!phieu.length) loi('Chưa có phiếu nhập kho cho hóa đơn này.'); let kho = 0;
    for (const s of phieu) { const p = dl.phieu.find(x => x.don_vi === v.ma && x.so_phieu === s && x.loai === 'NM' && !x.huy) ?? loi(`Không thấy phiếu nhập ${s}.`), da = dl.ct.find(c => c.loai === 'HM' && !c.huy && c.don_vi === v.ma && c.phieu.includes(s)); if (da) loi(`Phiếu nhập ${s} đã có hóa đơn ${da.so_hd}.`); if (chuanMa(p.ncc) !== chuanMa(n.ma)) loi(`Phiếu nhập ${s} của nhà cung cấp khác.`); if (p.ngay > b.ngay) loi(`Phiếu nhập ${s} ngày ${vn(p.ngay)}, sau ngày ghi nhận hóa đơn.`); kho += tienNM(p); }
    if (Math.abs(kho - t) > ct.dung_sai && !chung.dien_giai) loi(`Hóa đơn ${tien(t)} nhưng phiếu nhập kho ${tien(kho)} đồng. Ghi lý do lệch vào ô Diễn giải.`);
    return { ...chung, so_hd, ngay_hd, han_tt, ma_ncc: n.ma, phieu, tien: t, thue, tong: t + thue };
  }
  const nv = b.nghiep_vu, o = Object.hasOwn(ct.nghiep_vu, nv ?? '') && ct.nghiep_vu[nv].phieu === L ? nv : loi(`Chọn loại ${L === 'PT' ? 'thu' : 'chi'}.`), so_tien = so(b.so_tien, 'Số tiền'); if (!(so_tien > 0) || !Number.isInteger(so_tien)) loi('Số tiền phải là số đồng chẵn, lớn hơn 0.');
  const g = banGoc(dl, v.ma, 'TIEN', b.ngay) ?? dl.tien_no.find(x => x.don_vi === v.ma && x.bang === 'TIEN') ?? loi('Chưa có danh sách Tiền của đơn vị. Nhập danh sách này ở mục Số dư, kế hoạch trước.'), quy = (k, ten) => g.dong.some(d => `${d.tk}|${d.noi_giu}|${d.loai_tien}` === k) ? k : loi(`Chọn ${ten}.`);
  const ra = { ...chung, nghiep_vu: o, noi: quy(b.noi, 'quỹ hoặc tài khoản ngân hàng'), so_tien }; if (b.so_hd && (o === 'THU_KHACH' || o === 'TRA_NCC')) ra.so_hd = chu(b.so_hd, 'số hóa đơn', 40);
  if (o === 'THU_KHACH') ra.ma_kh = khach().ma; else if (o === 'TRA_NCC') ra.ma_ncc = ncc().ma;
  else if (o === 'NHAN_VAY' || o === 'TRA_VAY') { ra.khe_uoc = chu(b.khe_uoc, 'khế ước'); if (!dl.tien_no.some(x => x.don_vi === v.ma && x.bang === 'VAY' && x.dong.some(d => `${d.ngan_hang}|${d.khe_uoc}` === ra.khe_uoc))) loi('Khế ước không có trong danh sách Nợ vay.'); if (o === 'TRA_VAY') { ra.lai = so(b.lai ?? 0, 'Tiền lãi'); if (ra.lai > so_tien) loi('Tiền lãi lớn hơn số tiền chi.'); } }
  else if (o === 'CHUYEN') { ra.noi_den = quy(b.noi_den, 'quỹ, tài khoản nhận'); if (ra.noi_den === ra.noi) loi('Nơi chuyển và nơi nhận trùng nhau.'); }
  else { ra.tk_du = Object.hasOwn(ct.tk_khac[L], b.tk_du ?? '') ? b.tk_du : loi('Chọn tài khoản đối ứng.'); if (!chung.dien_giai) loi('Chưa nhập nội dung.'); if (ra.tk_du === '641') ra.bo_phan = bps.includes(b.bo_phan) ? b.bo_phan : loi('Chọn nhà máy chịu chi phí xuất hàng.'); } return ra;
}
