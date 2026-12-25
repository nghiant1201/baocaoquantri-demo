import { chuanMa, dsKhach, ganNgung, gonTen } from './chung-tu.js'; import { ngayDung } from './ngay-thang.js'; import { layVT, traVT } from './danh-muc-vt.js';
const vn = d => d.split('-').reverse().join('/'), s1 = x => x.toLocaleString('vi-VN', { maximumFractionDigits: 3 }), TOI = 1e-6, tron = x => Math.round(x * 1e6) / 1e6;
export const LOAI_SX = ['DH', 'LS', 'DM', 'SL', 'XC', 'MH'];
const cua = (dl, loai, dv, ngay = '9999') => (dl?.ct ?? []).filter(c => c.loai === loai && !c.huy && (!dv || c.don_vi === dv) && c.ngay <= ngay);
export const dsHang = (ct, dl, dv) => ganNgung([...(ct.sx?.mat_hang ?? []), ...cua(dl, 'MH')].filter(x => !dv || x.don_vi === dv), dl, 'hang');
export const dsLenh = (dmKho, dl, dv) => [...(dmKho.lenh ?? []), ...cua(dl, 'LS').map(c => ({ so: c.so_lenh || c.so_ct, don_vi: c.don_vi, bo_phan: c.bo_phan, ma_hang: c.ma_hang, so_luong: c.so_luong, don_hang: c.don_hang, id: c.id }))].filter(x => !dv || x.don_vi === dv);
export const congDoan = (ct, dv) => ct.sx?.cong_doan[dv] ?? [];
export const dinhMuc = (dl, dv, ma_hang, ngay) => cua(dl, 'DM', dv, ngay).filter(c => c.ma_hang === ma_hang).sort((a, b) => b.ngay.localeCompare(a.ngay) || b.id - a.id)[0] ?? null;
/** Giá thành kế hoạch một đơn vị sản phẩm; chưa có định mức thì null, không coi là 0. */
export function giaKH(ct, dl, vatTu, dv, ma_hang, ngay) {
  const h = dsHang(ct, dl, dv).find(x => x.ma === ma_hang), dm = h && dinhMuc(dl, dv, ma_hang, ngay); if (!dm) return null;
  const vat_tu = Math.round(dm.dong.reduce((a, d) => a + d.so_luong * vatTu.find(x => x.ma === d.ma_vt).gia, 0)); return { vat_tu, nhan_cong: h.nhan_cong, chung: h.chung, tong: vat_tu + h.nhan_cong + h.chung, tu: dm.ngay };
}
/** Từng lệnh: mỗi công đoạn làm đạt, hỏng bao nhiêu, còn bao nhiêu chờ công đoạn sau. */
export function tienDo(dl, ct, dmKho, dv, ngay = '9999') {
  const cds = congDoan(ct, dv), hang = new Map(dsHang(ct, dl, dv).map(h => [h.ma, h])), r = new Map(dsLenh(dmKho, dl, dv).map(l => [l.so, { ...l, hang: hang.get(l.ma_hang), cd: cds.map(c => ({ ...c, dat: 0, hong: 0, cho: 0 })) }]));
  for (const c of cua(dl, 'SL', dv, ngay)) for (const d of c.dong) { const x = r.get(d.lenh)?.cd.find(y => y.ten === d.cong_doan); if (x) { x.dat = tron(x.dat + d.dat); x.hong = tron(x.hong + d.hong); } }
  for (const l of r.values()) l.cd.forEach((c, i) => { const sau = l.cd[i + 1]; c.cho = sau ? tron(c.dat - sau.dat - sau.hong) : 0; }); return [...r.values()];
}
/** Hàng đang làm dở (TK 154) ước theo giá thành kế hoạch và mức hoàn thành từng công đoạn. Đơn vị chưa nhập sản lượng công đoạn thì không có mặt. */
export function doDang(dl, ct, dmKho, vatTu, ngay) {
  const ra = {}; for (const dv of new Set(cua(dl, 'SL', '', ngay).filter(c => c.dong.length).map(c => c.don_vi))) { let tien = 0; const thieu = new Set(), dong = []; for (const l of tienDo(dl, ct, dmKho, dv, ngay)) { const cho = l.cd.filter(c => c.cho > 0); if (!cho.length) continue; const g = giaKH(ct, dl, vatTu, dv, l.ma_hang, ngay); if (!g) { thieu.add(l.hang?.ten ?? l.ma_hang); continue; } for (const c of cho) { const gt = c.cho * g.tong * c.muc; tien += gt; dong.push({ lenh: l.so, ten: l.hang?.ten ?? l.ma_hang, cong_doan: c.ten, sl: c.cho, dvt: l.hang?.dvt ?? '', gt }); } } ra[dv] = { tien: Math.round(tien), thieu: [...thieu], dong }; } return ra;
}
/** Từng đơn: đã giao, còn phải giao, tình trạng tính đến ngày xem. */
export function donHang(dl, ct, dmKho, ngay, dv = '') {
  const giao = new Map(), xong = new Map(), dvs = new Set(); for (const b of cua(dl, 'BH', dv, ngay)) if (b.don_hang) for (const d of b.dong) { const k = `${b.don_vi}|${b.don_hang}|${d.ma_hang}`; giao.set(k, (giao.get(k) ?? 0) + d.so_luong); }
  const ds = cua(dl, 'DH', dv, ngay); for (const c of ds) dvs.add(c.don_vi); for (const m of dvs) for (const l of tienDo(dl, ct, dmKho, m, ngay)) if (l.don_hang && l.cd.length) { const k = `${m}|${l.don_hang}|${l.ma_hang}`; xong.set(k, (xong.get(k) ?? 0) + l.cd.at(-1).dat); }
  return ds.map(c => { const dong = c.dong.map(d => { const k = `${c.don_vi}|${c.so_ct}|${d.ma_hang}`, g = giao.get(k) ?? 0, con = Math.max(0, tron(d.so_luong - g)); return { ...d, giao: g, con, xong: xong.get(k) ?? null, tien_con: Math.round(con * d.don_gia) }; }), con = dong.reduce((a, d) => a + d.tien_con, 0), het = dong.every(d => d.con < TOI), ngayCon = Math.round((Date.parse(c.ngay_giao) - Date.parse(ngay)) / 864e5);
    return { ...c, dong, con, het, ngay_con: ngayCon, tt: het ? 'xong' : ngayCon < 0 ? 'tre' : ngayCon <= ct.sx.sap_den_han ? 'sap' : 'trong' }; });
}
export function tongDon(dl, ct, dmKho, ngay) {
  const ra = {}; if (ct.sx) for (const d of donHang(dl, ct, dmKho, ngay)) { const x = (ra[d.don_vi] ??= { con: 0, tre: 0, den_30: 0, so_mo: 0, so_tre: 0 }); if (d.het) continue; x.so_mo++; x.con += d.con; if (d.tt === 'tre') { x.so_tre++; x.tre += d.con; } else if (d.ngay_con <= 30) x.den_30 += d.con; } return ra;
}
/** Vật tư đã xuất cho sản xuất và số còn nằm ở xưởng theo lần đếm gần nhất. dong: kết quả tinhKho. */
export function hangXuong(dl, dong, dv, bo_phan, ngay, vatTu = []) {
  const { be, he } = traVT(vatTu), q = (m, s) => s * (he(m, ngay) ?? 1), r = new Map(); for (const d of dong) if (d.bo_phan === bo_phan && d.ngay <= ngay && (d.loai === 'XS' || d.loai === 'NL')) { const b = be(d.ma_vt, ngay), x = r.get(b) ?? { ma_vt: b, sl: 0, gt: 0, con: null, ngay: '' }, k = d.loai === 'XS' ? 1 : -1; x.sl = tron(x.sl + k * q(d.ma_vt, d.sl)); x.gt += k * d.gt; r.set(b, x); }
  for (const c of cua(dl, 'XC', dv, ngay).filter(c => c.bo_phan === bo_phan).sort((a, b) => a.ngay.localeCompare(b.ngay) || a.id - b.id)) for (const [m, ds] of Map.groupBy(c.dong, d => be(d.ma_vt, ngay))) { const x = r.get(m); if (x) Object.assign(x, { con: tron(ds.reduce((a, d) => a + q(d.ma_vt, d.so_luong), 0)), ngay: c.ngay }); }
  return [...r.values()].map(x => ({ ...x, gt_con: x.con === null || !(x.sl > 0) ? null : Math.round(x.gt / x.sl * x.con) }));
}
/** Các phiếu không khớp nhau: giao quá đơn, công đoạn sau nhiều hơn công đoạn trước, đếm nhiều hơn số đã xuất, lệnh đã hủy mà còn dùng. */
export function loiSX(dl, ct, dmKho, dv, vatTu = []) {
  if (!ct.sx) return []; const loi = [], don = new Map(cua(dl, 'DH', dv).map(c => [c.so_ct, c])), giao = new Map(), lenh = new Map(dsLenh(dmKho, dl, dv).map(l => [l.so, l])), cds = congDoan(ct, dv), ten = m => dsHang(ct, dl, dv).find(h => h.ma === m)?.ten ?? m;
  for (const b of cua(dl, 'BH', dv)) if (b.don_hang) { if (!don.has(b.don_hang)) { loi.push(`${b.so_ct}: đơn hàng ${b.don_hang} không còn.`); continue; } for (const d of b.dong) { const k = `${b.don_hang}|${d.ma_hang}`; giao.set(k, (giao.get(k) ?? 0) + d.so_luong); } }
  for (const [k, g] of giao) { const [s, m] = k.split('|'), d = don.get(s).dong.find(x => x.ma_hang === m); if (!d) loi.push(`Đơn ${s}: không có mặt hàng ${ten(m)}.`); else if (g > d.so_luong * (1 + ct.sx.vuot_don) + TOI) loi.push(`Đơn ${s}: giao ${s1(g)} ${d.ten_hang}, đơn chỉ đặt ${s1(d.so_luong)}. Khách đặt thêm thì sửa đơn trước.`); }
  for (const l of lenh.values()) if (l.id && l.don_hang && !don.has(l.don_hang)) loi.push(`Lệnh ${l.so}: đơn hàng ${l.don_hang} không còn.`);
  for (const p of dl.phieu ?? []) if (p.don_vi === dv && !p.huy && p.lenh && !lenh.has(p.lenh)) loi.push(`Phiếu ${p.so_phieu}: lệnh ${p.lenh} không còn.`);
  const cong = new Map(); for (const [ngay, ds] of [...Map.groupBy(cua(dl, 'SL', dv), c => c.ngay)].sort(([a], [b]) => a.localeCompare(b))) {
    const cham = new Set(); for (const c of ds) for (const d of c.dong) { if (!lenh.has(d.lenh)) { loi.push(`${c.so_ct}: lệnh ${d.lenh} không còn.`); continue; } const x = cong.get(d.lenh) ?? cds.map(() => ({ dat: 0, hong: 0 })), i = cds.findIndex(y => y.ten === d.cong_doan); if (i < 0) continue; x[i].dat += d.dat; x[i].hong += d.hong; cong.set(d.lenh, x); cham.add(d.lenh); }
    for (const s of cham) cong.get(s).forEach((x, i, a) => { const lam = x.dat + x.hong, toi = i ? a[i - 1].dat : lenh.get(s).so_luong * (1 + ct.sx.vuot_lenh); if (lam > toi + TOI) loi.push(`Lệnh ${s}, đến ngày ${vn(ngay)}: ${cds[i].ten} làm ${s1(lam)}, ${i ? `${cds[i - 1].ten} mới xong ${s1(toi)}` : `lệnh cho phép tối đa ${s1(toi)}`}.`); });
  }
  const px = (dl.phieu ?? []).filter(p => p.don_vi === dv && !p.huy && (p.loai === 'XS' || p.loai === 'NL')); const { be, he } = traVT(vatTu), tenVT = m => vatTu.find(x => x.ma === m)?.ten ?? m; for (const c of cua(dl, 'XC', dv)) for (const [m, ds] of Map.groupBy(c.dong, d => be(d.ma_vt, c.ngay))) { const q = x => x.so_luong * (he(x.ma_vt, c.ngay) ?? 1), d = { so_luong: tron(ds.reduce((a, x) => a + q(x), 0)) }, da = px.filter(p => p.bo_phan === c.bo_phan && p.ngay <= c.ngay).reduce((a, p) => a + p.dong.filter(x => be(x.ma_vt, c.ngay) === m).reduce((b, x) => b + (p.loai === 'XS' ? 1 : -1) * q(x), 0), 0); if (d.so_luong > da + TOI) loi.push(`${c.so_ct}: đếm còn ${s1(d.so_luong)} ${tenVT(m)} ở ${c.bo_phan}, nhiều hơn số đã xuất ${s1(Math.max(0, da))}.`); }
  return loi;
}
/** Tóm tắt một phiếu để ghi lịch sử. */
export const tomSX = c => c.loai === 'DH' ? [{ nhan: `Giao ${vn(c.ngay_giao)}, giá trị`, gia_tri: c.tien }, ...c.dong.map(d => ({ nhan: d.ten_hang, gia_tri: d.so_luong }))] : c.loai === 'LS' ? [{ nhan: `Lệnh ${c.so_lenh || c.so_ct}, ${c.ma_hang}`, gia_tri: c.so_luong }] : c.loai === 'SL' ? (c.nghi ? [{ nhan: 'Không sản xuất', gia_tri: 0 }] : c.dong.map(d => ({ nhan: `${d.lenh}, ${d.cong_doan}`, gia_tri: d.dat }))) : c.loai === 'MH' ? [{ nhan: `${c.ma}, ${c.ten}`, gia_tri: c.quy_doi }] : c.dong.map(d => ({ nhan: `${c.ma_hang ?? c.bo_phan}, ${d.ma_vt}`, gia_tri: d.so_luong }));
/** Kiểm và chuẩn hóa một phiếu; sai thì gọi loi(). */
export function dungSX(b, { v, bps, ct, dmKho, dl, vatTu, loi }) {
  if (!ct.sx) loi('Chưa khai phần sản xuất.'); const L = b.loai, D = i => `Dòng ${i + 1}: `, chung = { loai: L, ngay: b.ngay, dien_giai: String(b.dien_giai ?? '').trim().slice(0, 200) }, cds = congDoan(ct, v.ma), hang = dsHang(ct, dl, v.ma);
  const chu = (x, ten, dai = 100, bat = true) => { const s = String(x ?? '').trim(); if (!s && bat) loi(`Chưa nhập ${ten}.`); if (s.length > dai) loi(`${ten} dài quá ${dai} ký tự.`); return s; }, so = (x, ten, tren0 = true) => typeof x === 'number' && isFinite(x) && (tren0 ? x > 0 : x >= 0) ? x : loi(`${ten} ${tren0 ? 'phải lớn hơn 0' : 'không đúng'}.`), nm = () => bps.includes(b.bo_phan) ? b.bo_phan : loi('Chọn nhà máy.');
  const mh = (m, d = '') => hang.find(h => chuanMa(h.ma) === chuanMa(m)) ?? loi(`${d}${m ? `mặt hàng "${m}" không có trong danh mục của ${v.ten}` : 'chưa chọn mặt hàng'}.`), vt = (m, i) => layVT(vatTu, v.nganh, m) ?? loi(`${D(i)}nhóm hoặc mã vật tư "${m ?? ''}" không có trong danh mục.`), nhieu = (bat = true) => { if (!Array.isArray(b.dong) || bat && !b.dong.length) loi('Phiếu chưa có dòng nào.'); if (b.dong.length > 200) loi('Một phiếu tối đa 200 dòng.'); return b.dong; }, trung = (ds, k, ten) => { const c = new Set(); ds.forEach((d, i) => { if (c.has(k(d))) loi(`${D(i)}${ten(d)} bị lặp.`); c.add(k(d)); }); return ds; };
  if (L === 'DH') {
    const k = dsKhach(ct, dl).find(x => chuanMa(x.ma) === chuanMa(chu(b.ma_kh, 'khách hàng'))) ?? loi(`Mã khách hàng "${b.ma_kh}" không có trong danh mục.`), bo_phan = nm(); if (!ngayDung(b.ngay_giao)) loi('Chưa có ngày giao.'); if (b.ngay_giao < b.ngay) loi('Ngày giao đang trước ngày nhận đơn.');
    const so_po = chu(b.so_po, 'Số đơn của khách', 40, false), cu = so_po && cua(dl, 'DH', v.ma).find(c => chuanMa(c.ma_kh) === chuanMa(k.ma) && chuanMa(c.so_po) === chuanMa(so_po)); if (cu) loi(`Đơn ${so_po} của ${k.ten} đã nhập ở ${cu.so_ct}.`);
    const dong = trung(nhieu().map((d, i) => { const h = mh(d.ma_hang, D(i)), sl = so(d.so_luong, D(i) + 'số lượng'), dg = so(d.don_gia, D(i) + 'đơn giá'); if (!ct.thue_suat.includes(d.thue_suat)) loi(`${D(i)}thuế suất phải là ${ct.thue_suat.join(', ')}%.`); return { ma_hang: h.ma, ten_hang: h.ten, dvt: h.dvt, so_luong: sl, don_gia: dg, thue_suat: d.thue_suat, tien: Math.round(sl * dg) }; }), d => d.ma_hang, d => d.ten_hang);
    return { ...chung, ma_kh: k.ma, bo_phan, ngay_giao: b.ngay_giao, so_po, dong, tien: dong.reduce((a, d) => a + d.tien, 0) };
  }
  if (L === 'LS') {
    const h = mh(b.ma_hang), bo_phan = nm(), so_lenh = chu(b.so_lenh, 'Số lệnh', 40, false); if (!cds.length) loi(`${v.ten} chưa khai công đoạn.`); if (so_lenh && dsLenh(dmKho, dl).some(l => chuanMa(l.so) === chuanMa(so_lenh))) loi(`Lệnh ${so_lenh} đã có.`);
    if (b.don_hang) { const d = cua(dl, 'DH', v.ma).find(c => c.so_ct === b.don_hang) ?? loi(`Không thấy đơn hàng ${b.don_hang}.`); if (!d.dong.some(x => x.ma_hang === h.ma)) loi(`Đơn ${b.don_hang} không có mặt hàng ${h.ten}.`); } return { ...chung, so_lenh, ma_hang: h.ma, so_luong: so(b.so_luong, 'Số lượng'), bo_phan, don_hang: b.don_hang || '' };
  }
  if (L === 'DM') { const h = mh(b.ma_hang); return { ...chung, ma_hang: h.ma, dong: trung(nhieu().map((d, i) => ({ cong_doan: cds.find(c => c.ten.toLowerCase() === String(d.cong_doan ?? '').trim().toLowerCase())?.ten ?? loi(`${D(i)}công đoạn phải là ${cds.map(c => c.ten).join(', ')}.`), ma_vt: vt(d.ma_vt, i).ma, so_luong: so(d.so_luong, D(i) + 'số lượng') })), d => `${d.cong_doan}|${d.ma_vt}`, d => `${d.ma_vt} ở ${d.cong_doan}`) }; }
  if (L === 'SL') {
    const bo_phan = nm(), ls = dsLenh(dmKho, dl, v.ma), dauKy = !!b.dau_ky; if (!cds.length) loi(`${v.ten} chưa khai công đoạn.`); if (dauKy && b.nghi) loi('Chọn một trong hai: Không sản xuất hoặc Hàng dở dang có sẵn.'); if (b.nghi) { if (b.dong?.length) loi('Đã chọn Không sản xuất thì không nhập sản lượng.'); if (cua(dl, 'SL', v.ma).some(c => c.ngay === b.ngay && c.bo_phan === bo_phan)) loi(`${bo_phan} đã có phiếu sản lượng ngày ${vn(b.ngay)}.`); return { ...chung, bo_phan, nghi: true, dong: [], san_luong: 0 }; }
    const cu = cua(dl, 'SL', v.ma).find(c => c.nghi && c.ngay === b.ngay && c.bo_phan === bo_phan); if (cu) loi(`Ngày này đang ghi Không sản xuất ở ${cu.so_ct}. Hủy phiếu đó trước.`);
    const dong = trung(nhieu().map((d, i) => { const l = ls.find(x => chuanMa(x.so) === chuanMa(d.lenh)) ?? loi(`${D(i)}không thấy lệnh "${d.lenh ?? ''}".`); if (l.bo_phan !== bo_phan) loi(`${D(i)}lệnh ${l.so} của ${l.bo_phan}.`); const c = cds.find(x => x.ten.toLowerCase() === String(d.cong_doan ?? '').trim().toLowerCase()) ?? loi(`${D(i)}công đoạn phải là ${cds.map(x => x.ten).join(', ')}.`), dat = so(d.dat ?? 0, D(i) + 'số đạt', false), hong = so(d.hong ?? 0, D(i) + 'số hỏng', false); if (!dat && !hong) loi(`${D(i)}chưa có số đạt hoặc số hỏng.`); if (dauKy && (hong || c.ten === cds.at(-1).ten)) loi(`${D(i)}hàng dở dang có sẵn chỉ ghi số đạt, không ghi công đoạn cuối.`); return { lenh: l.so, cong_doan: c.ten, dat, hong }; }), d => `${d.lenh}|${d.cong_doan}`, d => `${d.lenh}, ${d.cong_doan}`);
    return { ...chung, bo_phan, ...(dauKy ? { dau_ky: true } : {}), dong, san_luong: Math.round(dong.filter(d => d.cong_doan === cds.at(-1).ten).reduce((a, d) => a + d.dat * (hang.find(h => h.ma === ls.find(l => l.so === d.lenh).ma_hang)?.quy_doi ?? 0), 0) * 1000) / 1000 };
  }
  if (L === 'XC') return { ...chung, bo_phan: nm(), dong: trung(nhieu().map((d, i) => ({ ma_vt: vt(d.ma_vt, i).ma, so_luong: so(d.so_luong, D(i) + 'số còn lại', false) })), d => d.ma_vt, d => d.ma_vt) };
  const ma = chu(b.ma, 'mã mặt hàng', 40); if (dsHang(ct, dl).some(h => chuanMa(h.ma) === chuanMa(ma))) loi(`Mã mặt hàng ${ma} đã có.`); const ten = chu(b.ten, 'tên mặt hàng', 200), giong = !b.van_them && hang.find(h => gonTen(h.ten) === gonTen(ten)); if (giong) loi(`Tên này trùng với ${giong.ma}, ${giong.ten}. Đúng là mặt hàng khác thì bấm thêm lần nữa.`); return { ...chung, ma, ten, dvt: chu(b.dvt, 'đơn vị tính', 30), quy_doi: so(b.quy_doi, 'Quy đổi'), nhan_cong: so(b.nhan_cong, 'Nhân công kế hoạch', false), chung: so(b.chung, 'Chi phí chung kế hoạch', false) };
}
