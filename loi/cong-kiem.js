import { traVT } from './danh-muc-vt.js'; import { chuanMa, chuanHD, soDen, tienNM } from './chung-tu.js'; import { tongBang } from './tien-cong-no.js'; import { themNgay } from './ngay-thang.js';
const vn = d => d.split('-').reverse().join('/'), S = (x, l = 0) => x.toLocaleString('vi-VN', { maximumFractionDigits: l }), pt = x => S(x * 100) + '%', giua = a => { const s = [...a].sort((x, y) => x - y), n = s.length >> 1; return s.length % 2 ? s[n] : (s[n - 1] + s[n]) / 2; }, lech = (a, b) => Math.abs(a / b - 1);
const cong = (ds, f) => ds.reduce((a, x) => a + f(x), 0), trongHan = (a, b, n) => themNgay(a, n) >= b && themNgay(b, n) >= a;
/** Khóa của một nghi ngờ: người quản trị đã xem khóa nào thì chỉ khóa mới phát sinh mới phải xem lại. */
export const khoaNghi = n => `${n.luat}#${n.phieu ?? 0}#${n.dong ?? 0}`;
const dongKho = p => p.dong.map(d => `${d.ma_vt}:${d.lo ?? ''}:${d.so_luong}`).sort().join(';');
const dauKho = p => [p.loai, p.bo_phan, p.lenh ?? '', p.bo_phan_cp ?? '', dongKho(p)].join('|');
const xaNgay = (dl, dv, ngay, ck) => { if (!(ck.ngay_xa > 0)) return []; const m = [...dl.phieu, ...dl.ct].filter(x => x.don_vi === dv && !x.huy).reduce((a, x) => x.ngay > a ? x.ngay : a, ''); return m && ngay > themNgay(m, ck.ngay_xa) ? [{ luat: 'NGAY', noi_dung: `Ngày ${vn(ngay)} cách ngày có số gần nhất (${vn(m)}) quá ${ck.ngay_xa} ngày` }] : []; };

/** Nghi ngờ của các phiếu kho. sap = true: số lượng do SAP quản lý nên chỉ xét trùng và đơn giá. */
export function nghiKho(ps, { dl, vatTu, dmKho, ck, sap = false }) {
  const T = traVT(vatTu), dv = ps[0]?.don_vi, cu = dl.phieu.filter(p => p.don_vi === dv && !p.huy), ra = [], ten = m => T.M.get(m)?.ten ?? m, dvt = m => T.M.get(m)?.dvt ?? '', dau = Map.groupBy(cu, dauKho), sl = new Map(), slN = new Map(), gia = new Map(), them = (M, k, x) => M.has(k) ? M.get(k).push(x) : M.set(k, [x]);
  for (const p of cu) for (const d of p.dong) { if (!(Math.abs(d.so_luong) > 0)) continue; const k = `${p.loai}|${p.bo_phan}|`; them(sl, k + d.ma_vt, d.so_luong); const q = T.slN(d.ma_vt, p.ngay, d.so_luong, d.gia_tri ?? 0); if (q && !T.M.get(T.N(d.ma_vt, p.ngay))?.bang_tien) them(slN, k + T.N(d.ma_vt, p.ngay), q); const g = d.gia_tri ? d.gia_tri / d.so_luong : p.loai === 'NM' ? d.don_gia : 0; if (g > 0 && (p.loai === 'NM' || sap)) them(gia, d.ma_vt, g); }
  const giaTep = new Map(); if (sap) ps.forEach((p, i) => p.dong.forEach((d, j) => { if (d.so_luong && d.gia_tri) them(giaTep, d.ma_vt, { k: `${i}|${j}`, g: d.gia_tri / d.so_luong }); }));
  ps.forEach((p, i) => {
    const bao = (luat, noi_dung, dong) => ra.push({ luat, phieu: i, ...(dong ? { dong } : {}), noi_dung }), n = ck.trung[p.loai], ncc = x => chuanMa(x.ncc ?? '');
    if (n !== undefined) { const t = (dau.get(dauKho(p)) ?? []).find(x => !(sap && x.tu_sap) && trongHan(x.ngay, p.ngay, n) && (!ncc(x) || !ncc(p) || ncc(x) === ncc(p))); if (t) bao('TRUNG', `Giống hệt phiếu ${t.so_phieu} ngày ${vn(t.ngay)}, người nhập ${t.nguoi}`); }
    if (!sap) for (const x of xaNgay(dl, dv, p.ngay, ck)) bao(x.luat, x.noi_dung);
    p.dong.forEach((d, j) => {
      const x = T.M.get(d.ma_vt), D = `Dòng ${j + 1}, ${ten(d.ma_vt)}: `, k = `${p.loai}|${p.bo_phan}|`;
      if (sap) { const g = d.so_luong && d.gia_tri ? d.gia_tri / d.so_luong : 0; if (!(g > 0) || !(ck.gia_sap_gap > 1)) return; const lk = gia.get(d.ma_vt), khac = (giaTep.get(d.ma_vt) ?? []).filter(y => y.k !== `${i}|${j}`).map(y => y.g), m = lk ? giua(lk) : khac.length ? giua(khac) : x?.gia; if (m > 0 && (g / m > ck.gia_sap_gap || m / g > ck.gia_sap_gap)) bao('GIA_SAP', `${p.so_phieu}, ${D}đơn giá ${S(g)}, ${lk ? 'các lần trước' : khac.length ? 'dòng khác cùng mã trong tệp' : 'giá tham khảo'} ${S(m)} đồng`, j + 1); return; }
      const mau = [[sl.get(k + d.ma_vt), d.so_luong, dvt(d.ma_vt)], [slN.get(k + T.N(d.ma_vt, p.ngay)), T.slN(d.ma_vt, p.ngay, d.so_luong, d.so_luong * d.don_gia), dvt(T.N(d.ma_vt, p.ngay))]].find(y => y[0]?.length >= ck.so_luong.toi_thieu_mau && y[1] > 0); if (mau) { const m = giua(mau[0]); if (m > 0 && mau[1] > m * ck.so_luong.gap) bao('SO_LUONG', `${D}số lượng ${S(mau[1], 1)} ${mau[2]}, gấp ${S(mau[1] / m, 1)} lần mức thường gặp ${S(m, 1)}`, j + 1); }
      if (p.loai !== 'NM' || x?.bang_tien || !(d.don_gia > 0)) return;
      const dm = dmKho.don_mua.find(y => y.so === p.don_mua)?.dong ?? [], o = dm.find(y => y.ma_vt === d.ma_vt) ?? (x?.la_nhom ? dm.find(y => T.N(y.ma_vt, p.ngay) === d.ma_vt && T.he(y.ma_vt, p.ngay) === 1) : undefined);
      if (o?.don_gia > 0) { if (lech(d.don_gia, o.don_gia) > ck.gia_mua.lech_don_mua + 1e-9) bao('GIA_MUA', `${D}đơn giá ${S(d.don_gia)}, đơn mua ${p.don_mua} ghi ${S(o.don_gia)}, lệch ${pt(lech(d.don_gia, o.don_gia))}`, j + 1); return; }
      const lk = gia.get(d.ma_vt)?.slice(-10), du = lk?.length >= ck.gia_mua.toi_thieu_mau, m = du ? giua(lk) : x?.gia; if (m > 0 && lech(d.don_gia, m) > ck.gia_mua.lech) bao('GIA_MUA', `${D}đơn giá ${S(d.don_gia)}, ${du ? 'các lần mua gần đây' : 'giá tham khảo'} ${S(m)}, lệch ${pt(lech(d.don_gia, m))}`, j + 1);
    });
  }); return ra;
}

/** Nghi ngờ của một phiếu bán hàng, hóa đơn mua, thu, chi, đơn hàng, sản lượng. dl: số có trước phiếu này. */
export function nghiCT(c, { dl, ct, dmKho, ck }) {
  const cu = dl.ct.filter(x => x.don_vi === c.don_vi && !x.huy && x.loai === c.loai), ra = [], bao = (luat, noi_dung, dong) => ra.push({ luat, ...(dong ? { dong } : {}), noi_dung }), n = ck.trung[c.loai], hang = x => (x.dong ?? []).map(d => `${chuanMa(d.ma_hang ?? d.ten_hang ?? '')}:${d.lenh ?? ''}:${d.cong_doan ?? ''}:${d.so_luong ?? d.dat}`).sort().join(';'), dt = x => chuanMa(x.ma_kh ?? x.ma_ncc ?? x.khe_uoc ?? '');
  const dau = { PT: x => [x.nghiep_vu, x.noi, x.so_tien, dt(x), x.tk_du ?? ''], PC: x => [x.nghiep_vu, x.noi, x.so_tien, dt(x), x.tk_du ?? '', x.noi_den ?? ''], BH: x => [dt(x), x.bo_phan, x.don_hang ?? '', hang(x)], DH: x => [dt(x), x.bo_phan, hang(x)], HM: x => [dt(x), x.tien, x.tk_cp ?? ''], SL: x => x.dau_ky ? [x.id] : [x.bo_phan, hang(x)] }[c.loai];
  if (n !== undefined && dau && (c.dong?.length !== 0)) { const k = dau(c).join('|'), t = cu.find(x => trongHan(x.ngay, c.ngay, n) && dau(x).join('|') === k && !(['PT', 'PC'].includes(c.loai) && x.so_hd && c.so_hd && chuanHD(x.so_hd) !== chuanHD(c.so_hd))); if (t) bao('TRUNG', `Giống phiếu ${t.so_ct} ngày ${vn(t.ngay)}${t.so_hd ? `, hóa đơn ${t.so_hd}` : ''}, người nhập ${t.nguoi}`); }
  if (['BH', 'HM', 'PT', 'PC', 'SL', 'DH'].includes(c.loai)) for (const x of xaNgay(dl, c.don_vi, c.ngay, ck)) bao(x.luat, x.noi_dung);
  if (c.loai === 'PT' || c.loai === 'PC') {
    const thu = c.nghiep_vu === 'THU_KHACH'; if ((thu || c.nghiep_vu === 'TRA_NCC') && !c.so_hd) { const no = soDen(dl, ct, dmKho, c.don_vi, thu ? 'PHAI_THU' : 'PHAI_TRA', c.ngay), con = no && cong(no.dong.filter(d => dt(d) === dt(c)), d => d.so_tien); if (no && c.so_tien > con + ct.dung_sai) bao('VUOT_NO', `${thu ? 'Thu' : 'Trả'} ${S(c.so_tien)} đồng, nhiều hơn số còn ${thu ? 'phải thu' : 'phải trả'} ${S(con)}`); }
    const mau = cu.filter(x => x.nghiep_vu === c.nghiep_vu && (x.tk_du ?? '') === (c.tk_du ?? '')).map(x => x.so_tien); if (mau.length >= ck.so_tien.toi_thieu_mau && c.so_tien > giua(mau) * ck.so_tien.gap) bao('SO_TIEN', `Số tiền ${S(c.so_tien)}, gấp ${S(c.so_tien / giua(mau), 1)} lần mức thường gặp ${S(giua(mau))}`);
  }
  if (c.loai === 'BH' || c.loai === 'DH') { const don = c.don_hang && dl.ct.find(x => x.loai === 'DH' && !x.huy && x.don_vi === c.don_vi && x.so_ct === c.don_hang), dh = dl.ct.filter(x => x.loai === 'DH' && !x.huy && x.don_vi === c.don_vi).flatMap(x => x.dong);
    c.dong.forEach((d, i) => { if (!d.ma_hang || !(d.don_gia > 0)) return; const la = y => chuanMa(y.ma_hang ?? '') === chuanMa(d.ma_hang), o = don && don.dong.find(la), m = o ? o.don_gia : giua(dh.filter(la).map(y => y.don_gia)); if (m > 0 && lech(d.don_gia, m) > (o ? ck.gia_ban.lech_don : ck.gia_ban.lech)) bao('GIA_BAN', `Dòng ${i + 1}, ${d.ten_hang}: đơn giá ${S(d.don_gia)}, ${o ? `đơn ${don.so_ct} ghi` : 'các đơn trước'} ${S(m)} đồng`, i + 1); }); }
  if (c.loai === 'HM' && c.phieu?.length) { const kho = cong(dl.phieu.filter(p => p.don_vi === c.don_vi && c.phieu.includes(p.so_phieu)), tienNM); if (kho > 0 && lech(c.tien, kho) > ck.hoa_don_lech_kho) bao('HOA_DON', `Hóa đơn ${S(c.tien)}, phiếu nhập kho ${S(kho)} đồng, lệch ${pt(lech(c.tien, kho))}`); }
  if (c.loai === 'SL' && !c.dau_ky) for (const [cd, ds] of Map.groupBy(c.dong, d => d.cong_doan)) { const t = cong(ds, d => d.dat), mau = cu.filter(x => !x.dau_ky && x.bo_phan === c.bo_phan).map(x => cong(x.dong.filter(d => d.cong_doan === cd), d => d.dat)).filter(x => x > 0); if (mau.length >= ck.so_luong.toi_thieu_mau && t > giua(mau) * ck.so_luong.gap) bao('SO_LUONG', `${cd}: sản lượng ${S(t)}, gấp ${S(t / giua(mau), 1)} lần mức thường gặp ${S(giua(mau))}`, c.dong.indexOf(ds[0]) + 1); }
  return ra;
}

/** Danh sách tiền, công nợ thay đổi quá nhiều so với danh sách gần nhất trước đó. */
export function nghiDanhSach(v, ngay, bang, dl, cn, ck) {
  return Object.entries(bang).flatMap(([m, dong], i) => { const cu = dl.tien_no.filter(x => x.don_vi === v.ma && x.bang === m && x.ngay <= ngay).sort((a, b) => a.ngay.localeCompare(b.ngay)).at(-1); if (!cu) return []; const [a, b] = [tongBang(m, dong, ngay), tongBang(m, cu.dong, cu.ngay)].map(o => Object.values(o)[0]); return b > 0 && lech(a, b) > ck.danh_sach_lech ? [{ luat: 'DANH_SACH', dong: i + 1, noi_dung: `${cn.bang[m].ten}: tổng ${S(a)}, danh sách ngày ${vn(cu.ngay)} là ${S(b)} đồng` }] : []; });
}

