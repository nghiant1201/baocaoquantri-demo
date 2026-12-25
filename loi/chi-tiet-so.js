import { soDen, themNgay } from './tien-cong-no.js'; import { tinhKho } from './kho-152.js'; import { doDang } from './san-xuat.js'; import { tonHang } from './so-dau-ky.js';
const cach = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5), CHU = (ma, ten) => ({ ma, ten, kieu: 'chu' }), NGAY = (ma, ten) => ({ ma, ten, kieu: 'ngay' }), TIEN = (ma, ten) => ({ ma, ten, kieu: 'tien' }), SO = (ma, ten) => ({ ma, ten, kieu: 'so' });
const VAY = [CHU('ngan_hang', 'Ngân hàng'), CHU('khe_uoc', 'Khế ước'), CHU('loai', 'Loại'), NGAY('ngay_tra', 'Ngày phải trả'), TIEN('goc_tra', 'Gốc trả lần này'), TIEN('lai_tra', 'Lãi trả lần này')], HD = [CHU('khach', 'Khách hàng'), CHU('so_hd', 'Hóa đơn'), NGAY('ngay_hd', 'Ngày hóa đơn'), NGAY('han_tt', 'Hạn thanh toán'), SO('tre', 'Trễ (ngày)')], DUKIEN = [CHU('nguon', 'Khoản'), CHU('noi_dung', 'Nội dung'), NGAY('ngay', 'Ngày dự kiến')], HANG = [CHU('ten', 'Mặt hàng'), SO('sl', 'Số lượng'), CHU('dvt', 'ĐVT'), NGAY('ngay_nhap', 'Ngày nhập kho'), SO('tuoi', 'Số ngày tồn')], MAU = 'Tính từ danh sách Tồn hàng để bán đã nhập, cộng nhập kho thành phẩm theo giá thành kế hoạch, trừ hàng đã bán.';
export const SO_XEM = {
  tien: { ten: 'Tiền', cot: [CHU('noi_giu', 'Quỹ, tài khoản'), CHU('loai_tien', 'Loại tiền'), SO('so_du', 'Số dư nguyên tệ')] },
  thu_30: { ten: 'Dự kiến thu 30 ngày tới', cot: DUKIEN }, chi_30: { ten: 'Dự kiến chi hoạt động 30 ngày tới', cot: DUKIEN },
  den_han_30: { ten: 'Nợ vay phải trả 30 ngày tới', cot: VAY }, con_30: { cot_tien: 'Dự kiến còn',  ten: 'Dự kiến tiền còn sau 30 ngày', cot: [TIEN('tien', 'Tiền hiện có'), TIEN('thu_30', 'Cộng: sẽ thu'), TIEN('chi_30', 'Trừ: chi hoạt động'), TIEN('den_han_30', 'Trừ: trả nợ vay')] },
  vay: { ten: 'Nợ vay', cot: VAY }, vay_ngan: { ten: 'Vay ngắn hạn', cot: VAY }, vay_dai: { ten: 'Vay dài hạn', cot: VAY }, con_han: { cot_tien: 'Còn lại', ten: 'Hạn mức vay còn lại theo hợp đồng', cot: [CHU('ngan_hang', 'Ngân hàng'), NGAY('het_han', 'Hết hạn'), TIEN('han_muc', 'Hạn mức'), TIEN('da_vay', 'Đã vay ngắn hạn')] },
  phai_thu: { ten: 'Phải thu', cot: HD }, trong_han: { ten: 'Phải thu trong hạn', cot: HD }, qua_han: { ten: 'Phải thu quá hạn', cot: HD },
  ton: { ten: 'Tồn kho', cot: [TIEN('ton_152', 'Nguyên liệu 152'), TIEN('ton_154', 'Dở dang 154'), TIEN('ton_155', 'Hàng để bán')], ghi_chu: 'Bấm từng loại tồn trên trang để xem chi tiết.' },
  ton_152: { ten: 'Tồn nguyên liệu, vật tư TK 152', cot: [CHU('bo_phan', 'Kho của'), CHU('ten', 'Vật tư'), SO('sl', 'Số lượng'), CHU('dvt', 'ĐVT')] },
  ton_154: { ten: 'Dở dang TK 154', cot: [CHU('lenh', 'Lệnh sản xuất'), CHU('ten', 'Mặt hàng'), CHU('cong_doan', 'Xong công đoạn'), SO('sl', 'Số lượng'), CHU('dvt', 'ĐVT')], ghi_chu: 'Ước theo sản lượng công đoạn và giá thành kế hoạch. Đơn vị không nhập sản lượng thì lấy danh sách Tồn dở dang đã nhập.' },
  ton_155: { ten: 'Thành phẩm, hàng hóa để bán', cot: HANG, ghi_chu: MAU }, ton_cham: { ten: 'Hàng tồn chậm trên 90 ngày', cot: HANG, ghi_chu: MAU }
};
/** so: số từng đơn vị trang Tổng giám đốc đang dùng (đồng). Trả về các dòng { don_vi, ..., gt }, gt tính bằng đồng. */
export function chiTietSo(ma, { dl, ct, dmKho, vatTu, dvs, ngay }) {
  const ra = [], den = themNgay(ngay, 30), t154 = ma === 'ton_154' && ct.sx ? doDang(dl, ct, dmKho, vatTu, ngay) : {};
  for (const v of dvs.filter(d => d.so)) {
    const them = d => ra.push({ don_vi: v.ten, ma_dv: v.ma, ...d }), bang = m => soDen(dl, ct, dmKho, v.ma, m, ngay)?.dong ?? [], s = v.so;
    if (ma === 'tien') for (const d of bang('TIEN')) them({ ...d, gt: d.so_du * (d.ty_gia ?? 1) });
    else if (ma === 'thu_30' || ma === 'chi_30') { const thu = ma === 'thu_30';
      for (const d of bang(thu ? 'PHAI_THU' : 'PHAI_TRA')) { const n = d.ngay_du_kien ?? (!thu || d.han_tt >= ngay ? d.han_tt : ''); if (n && n <= den) them({ nguon: thu ? 'Thu nợ khách' : 'Trả nhà cung cấp', noi_dung: `${d.ten_kh ?? d.ten_ncc}, hóa đơn ${d.so_hd}`, ngay: n, gt: d.so_tien }); }
      for (const d of bang('KHAC')) if (d.loai === (thu ? 'Thu' : 'Chi') && d.ngay >= ngay && d.ngay <= den) them({ nguon: thu ? 'Thu khác' : 'Chi khác', noi_dung: d.noi_dung, ngay: d.ngay, gt: d.so_tien }); }
    else if (ma === 'den_han_30') { for (const d of bang('VAY')) if (d.ngay_tra <= den) them({ ...d, gt: d.goc_tra + d.lai_tra }); }
    else if (ma === 'con_30') { if (s.con_30 !== null) them({ tien: s.tien, thu_30: s.thu_30, chi_30: s.chi_30, den_han_30: s.den_han_30, gt: s.con_30 }); }
    else if (ma === 'ton') { if (s.ton !== null) them({ ton_152: s.ton_152, ton_154: s.ton_154, ton_155: s.ton_155, gt: s.ton }); }
    else if (ma === 'vay' || ma === 'vay_ngan' || ma === 'vay_dai') { for (const d of bang('VAY')) if (ma === 'vay' || d.loai === (ma === 'vay_ngan' ? 'Ngắn hạn' : 'Dài hạn')) them({ ...d, gt: d.du_no }); }
    else if (ma === 'con_han') { if (s.con_han === null) continue; const b = new Map(), o = n => { const k = String(n).toLowerCase(); if (!b.has(k)) b.set(k, { ngan_hang: n, han_muc: 0, da_vay: 0 }); return b.get(k); };
      for (const d of bang('HAN_MUC')) if (!d.het_han || d.het_han >= ngay) Object.assign(o(d.ngan_hang), { han_muc: o(d.ngan_hang).han_muc + d.han_muc, het_han: d.het_han }); for (const d of bang('VAY')) if (d.loai === 'Ngắn hạn') o(d.ngan_hang).da_vay += d.du_no; for (const d of b.values()) them({ ...d, gt: d.han_muc - d.da_vay }); }
    else if (['phai_thu', 'trong_han', 'qua_han'].includes(ma)) { for (const d of bang('PHAI_THU')) { const tre = cach(d.han_tt, ngay); if (ma === 'phai_thu' || tre > 0 === (ma === 'qua_han')) them({ khach: d.ten_kh, so_hd: d.so_hd, ngay_hd: d.ngay_hd, han_tt: d.han_tt, tre: tre > 0 ? tre : null, gt: d.so_tien }); } }
    else if (ma === 'ton_152') { if (s.ton_152 === null) continue; const T = tinhKho({ tonDau: dl.ton_dau.filter(t => t.don_vi === v.ma), phieu: dl.phieu.filter(p => p.don_vi === v.ma && p.ngay <= ngay), vatTu, den: ngay }).ton; for (const [k, x] of Object.entries(T)) { const [bo_phan, m] = k.split('|'), vt = vatTu.find(y => y.ma === m); if (x.gt || x.sl > 1e-6) them({ bo_phan, ten: (vt?.ten ?? m) + (x.thieu ? `, số lượng chưa gồm ${x.thieu.size} mã thiếu quy đổi` : ''), dvt: vt?.dvt ?? '', sl: x.sl, gt: x.gt }); } }
    else if (ma === 'ton_154') { const t = t154[v.ma]; if (t) for (const d of t.dong) them(d); else for (const d of bang('DO_DANG')) them({ lenh: d.bo_phan, ten: d.noi_dung, cong_doan: '', sl: null, dvt: '', gt: d.so_tien }); }
    else if (ma === 'ton_155' || ma === 'ton_cham') for (const d of tonHang({ ...dl, lenh_goc: dmKho.lenh }, ct, vatTu, v.ma, ngay)?.dong ?? []) if (ma === 'ton_155' || d.tuoi > 90) them(d);
  }
  return ra.sort((a, b) => ma === 'qua_han' ? b.tre - a.tre : ['thu_30', 'chi_30'].includes(ma) ? a.ngay.localeCompare(b.ngay) : ma === 'den_han_30' ? a.ngay_tra.localeCompare(b.ngay_tra) : ma === 'ton_cham' ? b.tuoi - a.tuoi : ma === 'con_30' || ma === 'con_han' ? a.gt - b.gt : b.gt - a.gt);
}
