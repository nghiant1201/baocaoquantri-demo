import { themNgay } from './ngay-thang.js';
const vn = d => d.split('-').reverse().join('/'), tien = x => Math.round(x).toLocaleString('vi-VN');
export const chuanHD = s => String(s ?? '').trim().toUpperCase().replace(/\s+/g, '');
export const chuanMa = s => String(s ?? '').toUpperCase().replace(/[\s-]+/g, ''); // NCC-01 và NCC01 là một.
export const TU_PHIEU = ['TIEN', 'VAY', 'PHAI_THU', 'PHAI_TRA'];
export const tienDong = d => d.tien ?? Math.round(d.so_luong * d.don_gia), congBH = dong => { const t = dong.reduce((a, d) => a + tienDong(d), 0), theo = Map.groupBy(dong, d => d.thue_suat), thue = [...theo].reduce((a, [ts, ds]) => a + Math.round(ds.reduce((b, d) => b + tienDong(d), 0) * ts / 100), 0); return { tien: t, thue, tong: t + thue }; };
export const tienNM = p => p.dong.reduce((a, d) => a + Math.round(d.so_luong * d.don_gia), 0), khoaTien = d => `${d.tk}|${d.noi_giu}|${d.loai_tien}`, khoaVay = d => `${d.ngan_hang}|${d.khe_uoc}`;
const themGoc = (ds, dl, bang, M, T) => { const co = new Set(ds.map(x => chuanMa(x.ma))); for (const x of dl?.tien_no ?? []) if (x.bang === bang) for (const d of x.dong) if (!co.has(chuanMa(d[M]))) { co.add(chuanMa(d[M])); ds.push({ ma: d[M], ten: d[T] }); } return ds; };
/** Đối tượng đã ngừng dùng mang thêm ngung = true: không cho lập đơn, phiếu mới nhưng vẫn thu, chi được nợ cũ. */
export const ganNgung = (ds, dl, loai) => { const n = new Set((dl?.ngung ?? []).filter(x => x.loai === loai).map(x => chuanMa(x.ma))); return n.size ? ds.map(x => n.has(chuanMa(x.ma)) ? { ...x, ngung: true } : x) : ds; };
export const gonTen = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]+/g, ' ').replace(/\b(cong ty|cty|cong|ty|co phan|cp|tnhh|trach nhiem huu han|mtv|mot thanh vien|1tv|dntn|doanh nghiep tu nhan|company|co ltd|ltd|jsc|inc|llc)\b/g, ' ').replace(/\s+/g, '');
export const dsKhach = (ct, dl) => ganNgung(themGoc([...ct.khach_hang, ...(dl?.doi_tac ?? []).filter(x => x.loai === 'khach')], dl, 'PHAI_THU', 'ma_kh', 'ten_kh'), dl, 'khach'), dsNCC = (ct, dmKho, dl) => ganNgung(themGoc([...dmKho.nha_cung_cap.map(x => ({ ...x, ...ct.ncc_them[x.ma] })), ...(dl?.doi_tac ?? []).filter(x => x.loai === 'ncc')], dl, 'PHAI_TRA', 'ma_ncc', 'ten_ncc'), dl, 'ncc');
export const banGoc = (dl, ma_dv, bang, ngay) => dl.tien_no.filter(x => x.don_vi === ma_dv && x.bang === bang && x.ngay <= ngay && x.lam_goc !== false && x.lam_goc !== 0).sort((a, b) => a.ngay < b.ngay ? 1 : -1)[0] ?? null;
/** Phiếu nào làm đổi danh sách nào. */
export const chamBang = c => !['BH', 'HM', 'NM', 'PT', 'PC'].includes(c.loai) ? [] : c.loai === 'BH' ? ['PHAI_THU'] : c.loai === 'HM' || c.loai === 'NM' ? ['PHAI_TRA'] : ['TIEN', ...({ THU_KHACH: ['PHAI_THU'], TRA_NCC: ['PHAI_TRA'], NHAN_VAY: ['VAY'], TRA_VAY: ['VAY'] }[c.nghiep_vu] ?? [])];
const THU_TU = { NM: 0, BH: 0, HM: 1, PT: 2, PC: 3 };
/** Trả về { dong, goc, cap, soPhieu, loi, ung }; null nếu chưa có danh sách gốc. */
export function soDen(dl, ct, dmKho, ma_dv, bang, ngay) {
  const g = banGoc(dl, ma_dv, bang, ngay); if (!g) return null; if (!TU_PHIEU.includes(bang)) return { dong: g.dong, goc: g, cap: g.ngay, soPhieu: 0, loi: [], ung: 0 };
  const cua = x => x.don_vi === ma_dv && !x.huy && x.ngay > g.ngay && x.ngay <= ngay, ds = [...(dl.ct ?? []).filter(cua), ...(bang === 'PHAI_TRA' ? (dl.phieu ?? []).filter(p => p.loai === 'NM' && !p.tu_sap && cua(p)) : [])].filter(c => chamBang(c).includes(bang)).sort((a, b) => a.ngay.localeCompare(b.ngay) || THU_TU[a.loai] - THU_TU[b.loai] || a.id - b.id);
  const loi = [], r = new Map(), du = []; let ung = 0;
  if (bang === 'TIEN') {
    for (const d of g.dong) r.set(khoaTien(d), { ...d }); const doi = (c, k, x) => { const d = r.get(k); if (!d) return loi.push(`${c.so_ct}: quỹ, tài khoản "${k.split('|')[1]}" không có trong danh sách Tiền ngày ${vn(g.ngay)}.`); if (d.loai_tien !== 'VND') return loi.push(`${c.so_ct}: tài khoản ngoại tệ chưa dùng được cho phiếu thu, chi.`); d.so_du += x; if (x < 0 && ct.chan_am_tien && d.so_du < 0) loi.push(`${c.so_ct}: ${d.noi_giu} không đủ tiền ngày ${vn(c.ngay)}, thiếu ${tien(-d.so_du)} đồng.`); };
    for (const c of ds) { doi(c, c.noi, c.loai === 'PT' ? c.so_tien : -c.so_tien); if (c.nghiep_vu === 'CHUYEN') doi(c, c.noi_den, c.so_tien); }
  } else if (bang === 'VAY') {
    for (const d of g.dong) r.set(khoaVay(d), { ...d });
    for (const c of ds) { const d = r.get(c.khe_uoc); if (!d) { loi.push(`${c.so_ct}: khế ước không có trong danh sách Nợ vay ngày ${vn(g.ngay)}.`); continue; } if (c.loai === 'PT') { d.du_no += c.so_tien; continue; } const goc = c.so_tien - c.lai; if (goc > d.du_no) loi.push(`${c.so_ct}: trả gốc ${tien(goc)} nhiều hơn dư nợ ${tien(d.du_no)}.`); d.du_no -= goc; d.goc_tra = Math.max(0, d.goc_tra - goc); d.lai_tra = Math.max(0, d.lai_tra - c.lai); }
    for (const [k, d] of r) if (d.du_no <= 0) r.delete(k);
  } else {
    const thu = bang === 'PHAI_THU', M = thu ? 'ma_kh' : 'ma_ncc', T = thu ? 'ten_kh' : 'ten_ncc', danh = thu ? dsKhach(ct, dl) : dsNCC(ct, dmKho, dl), tim = m => danh.find(x => chuanMa(x.ma) === chuanMa(m)), ten = m => tim(m)?.ten ?? m, han = m => tim(m)?.han_no ?? ct.han_no, k = (m, h) => `${chuanMa(m)}|${chuanHD(h)}`;
    for (const d of g.dong) r.set(k(d[M], d.so_hd), { ...d, goc: d.so_tien });
    const them = (c, m, o) => { const x = k(m, o.so_hd); if (r.has(x)) loi.push(`${c.so_ct ?? c.so_phieu}: hóa đơn ${o.so_hd} của ${ten(m)} đã có rồi.`); else r.set(x, { [M]: m, [T]: ten(m), ...o, goc: o.so_tien }); };
    for (const c of ds) {
      if (c.loai === 'BH') them(c, c.ma_kh, { so_hd: c.so_hd, ngay_hd: c.ngay_hd, han_tt: c.han_tt, so_tien: c.tong });
      else if (c.loai === 'NM') them(c, c.ncc, { so_hd: c.so_phieu, ngay_hd: c.ngay, han_tt: themNgay(c.ngay, han(c.ncc)), so_tien: tienNM(c), cho_hd: true });
      else if (c.loai === 'HM') { let tra = 0; for (const s of c.phieu) { const x = k(c.ma_ncc, s), d = r.get(x); if (!d || !d.cho_hd && !/^NM-/.test(d.so_hd)) { loi.push(`${c.so_ct}: phiếu nhập ${s} đã hủy, đã có hóa đơn, hoặc đã nằm trong danh sách phải trả gốc.`); continue; } tra += d.goc - d.so_tien; r.delete(x); } them(c, c.ma_ncc, { so_hd: c.so_hd, ngay_hd: c.ngay_hd, han_tt: c.han_tt, so_tien: c.tong }); const d = r.get(k(c.ma_ncc, c.so_hd)); if (d) d.so_tien -= tra; }
      else { const m = c[M]; if (!c.so_hd) { du.push({ m, con: c.so_tien }); continue; } const d = r.get(k(m, c.so_hd)); if (!d) loi.push(`${c.so_ct}: không thấy hóa đơn ${c.so_hd} của ${ten(m)} đến ngày ${vn(c.ngay)}.`); else { if (c.so_tien > d.so_tien) loi.push(`${c.so_ct}: ghi ${tien(c.so_tien)} nhưng hóa đơn ${c.so_hd} chỉ còn ${tien(d.so_tien)}.`); d.so_tien -= c.so_tien; } }
    }
    const mo = [...r.values()].sort((a, b) => a.han_tt.localeCompare(b.han_tt)); for (const x of du) { for (const d of mo) if (chuanMa(d[M]) === chuanMa(x.m) && x.con > 0 && d.so_tien > 0) { const t = Math.min(d.so_tien, x.con); d.so_tien -= t; x.con -= t; } ung += x.con; }
    for (const [x, d] of r) if (d.so_tien === 0) r.delete(x); else delete d.goc;
  }
  return { dong: [...r.values()], goc: g, cap: ds.at(-1)?.ngay ?? g.ngay, soPhieu: ds.length, loi, ung };
}
/** So danh sách người dùng gửi với số tính từ phiếu: chỉ trả các khoản lệch. */
export function doiChieu(bang, tinh, thuc) {
  const [k, g, t] = { TIEN: [khoaTien, 'so_du', d => d.noi_giu], VAY: [khoaVay, 'du_no', d => `${d.khe_uoc}, ${d.ngan_hang}`], PHAI_THU: [d => `${chuanMa(d.ma_kh)}|${chuanHD(d.so_hd)}`, 'so_tien', d => `${d.ten_kh}, hóa đơn ${d.so_hd}`], PHAI_TRA: [d => `${chuanMa(d.ma_ncc)}|${chuanHD(d.so_hd)}`, 'so_tien', d => `${d.ten_ncc}, ${/^NM-/.test(d.so_hd) ? 'phiếu nhập' : 'hóa đơn'} ${d.so_hd}`] }[bang], r = new Map();
  for (const [ds, c] of [[tinh, 'tinh'], [thuc, 'thuc']]) for (const d of ds) { const x = r.get(k(d)) ?? { ten: t(d), tinh: 0, thuc: 0 }; x[c] += d[g]; r.set(k(d), x); } return [...r.values()].map(x => ({ ...x, lech: x.thuc - x.tinh })).filter(x => Math.abs(x.lech) >= 1).sort((a, b) => Math.abs(b.lech) - Math.abs(a.lech));
}
/** Số trong ngày lấy từ phiếu: doanh thu từ phiếu bán, sản lượng từ công đoạn cuối, chi phí xuất hàng từ hóa đơn dịch vụ và phiếu chi TK 641. Có phiếu thì không cộng thêm số gõ tay. */
export function soCoPhieu(so, ct) {
  const p = new Map(), lay = c => c.loai === 'BH' ? ['doanh_thu', c.tien] : c.loai === 'SL' ? (c.dau_ky ? null : ['san_luong', c.san_luong]) : c.loai === 'HM' && c.tk_cp === '641' ? ['xuat_hang', c.tien] : c.loai === 'PC' && c.tk_du === '641' && c.bo_phan ? ['xuat_hang', c.so_tien] : null;
  for (const c of ct) { const x = c.huy ? null : lay(c); if (!x) continue; const k = `${c.don_vi}|${c.bo_phan}|${c.ngay}|${x[0]}`; p.set(k, Math.round(((p.get(k) ?? 0) + x[1]) * 1e6) / 1e6); } if (!p.size) return so;
  const ra = so.map(s => { const k = `${s.don_vi}|${s.bo_phan}|${s.ngay}|${s.chi_tieu}`; if (!p.has(k)) return s; const g = p.get(k); p.delete(k); return { ...s, gia_tri: g, gia_tri_go: s.gia_tri }; });
  for (const [k, g] of p) { const [don_vi, bo_phan, ngay, chi_tieu] = k.split('|'); ra.push({ don_vi, bo_phan, ngay, chi_tieu, gia_tri: g, ...(chi_tieu === 'san_luong' ? {} : { chi_phieu: true }) }); } return ra;
}
/** Bút toán để người nhập xem trước khi lưu. */
export function butToan(c, ct) {
  const k = ct.tk, tkQ = s => s?.split('|')[0] || '111, 112'; if (c.loai === 'BH') return [['Nợ', k.phai_thu, c.tong], ['Có', k.doanh_thu, c.tien], ...(c.thue ? [['Có', k.thue_ra, c.thue]] : [])];
  if (c.loai === 'HM') return [...(c.thue ? [['Nợ', k.thue_vao, c.thue]] : []), ['Nợ', c.tk_cp || '152 (đã ghi ở phiếu nhập)', c.tien], ['Có', k.phai_tra, c.tong]];
  if (c.loai === 'PT') return [['Nợ', tkQ(c.noi), c.so_tien], ['Có', { THU_KHACH: k.phai_thu, NHAN_VAY: k.vay }[c.nghiep_vu] ?? c.tk_du, c.so_tien]];
  return [...(c.nghiep_vu === 'TRA_VAY' ? [['Nợ', k.vay, c.so_tien - c.lai], ...(c.lai ? [['Nợ', k.lai, c.lai]] : [])] : [['Nợ', { TRA_NCC: k.phai_tra, CHUYEN: tkQ(c.noi_den) }[c.nghiep_vu] ?? c.tk_du, c.so_tien]]), ['Có', tkQ(c.noi), c.so_tien]];
}
