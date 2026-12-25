import { banGoc } from './chung-tu.js'; import { giaKH, congDoan } from './san-xuat.js'; import { thangCua } from './theo-ngay.js';
const gon = s => String(s ?? '').normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim(), cach = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
/** Số tháng trong mẫu theo tháng mở nhập hằng ngày: chỉ các tháng trước đó mới nhập một lần, từ tháng mở trở đi lấy từ số nhập hằng ngày. */
export function moCN(cn, ch) {
  const m = thangCua(ch.mo_tu), chu = s => s.replaceAll('{mo_tu}', ch.mo_tu.split('-').reverse().join('/')).replaceAll('{thang}', String(m - 1)), bang = {};
  for (const [k, b] of Object.entries(cn.bang)) bang[k] = { ...b, mo_ta: chu(b.mo_ta), cot: [...b.cot, ...(b.cot_thang ? [...Array(m - 1)].map((_, i) => ({ ma: `t${i + 1}`, ten: `Tháng ${i + 1} (đồng)`, kieu: 'Số', nghin: true, rong: 17 })) : [])].map(c => c.truoc_mo ? { ...c, den: m - 1 } : c) };
  return { ...cn, thang_mo: m, nam0: `${ch.mo_tu.slice(0, 4)}-01-01`, huong_dan: cn.huong_dan.map(chu), bang };
}
/** Lỗi riêng của từng dòng mà khai cột không diễn tả được. */
export function loiDong(ma, d, bao) {
  if (ma === 'KE_HOACH') {
    if (d.tk === '621' && !['Nguyên liệu', 'Vật tư'].includes(d.nhanh)) bao('nhanh', 'TK 621 phải ghi Nguyên liệu hoặc Vật tư');
    if (d.tk === '632' && !['Giá vốn hàng hóa', 'Chênh lệch tồn'].includes(d.nhanh)) bao('nhanh', 'TK 632 phải ghi Giá vốn hàng hóa hoặc Chênh lệch tồn; giá vốn hàng sản xuất lấy từ 621, 622, 627');
    if (!['621', '632'].includes(d.tk) && d.nhanh) bao('nhanh', 'Chỉ dùng cho TK 621, 632'); if (d.tk === '511' && !d.nhom) bao('nhom', 'TK 511 phải ghi nhóm hàng');
    if (d.kh === undefined && !Object.keys(d).some(k => /^t\d+$/.test(k))) bao('kh', 'Dòng chưa có số kế hoạch hoặc số tháng nào');
  }
  if (ma === 'SO_DU_CU') { if (d.qua_han > (d.phai_thu ?? 0)) bao('qua_han', 'Lớn hơn phải thu'); if (d.ton === undefined && d.phai_thu === undefined) bao('ton', 'Dòng chưa có số nào'); }
}
const laTu = dong => dong.map(d => ({ tk: d.tk, tk_con: d.tk_con ?? '', nhanh: d.nhanh ?? '', khoan_muc: d.khoan_muc, bo_phan: d.bo_phan, nhom: d.nhom ?? '', kh: d.kh ?? null, th: [...Array(12)].map((_, i) => d[`t${i + 1}`] ?? null) }));
/** Kế hoạch đã nạp thay số gốc của đúng đơn vị đó; đơn vị chưa có trong bản gốc thì thêm vào. */
export function khoTuKH(goc, dl, dm) {
  const ra = { ...goc };
  for (const x of dl?.tien_no ?? []) if (x.bang === 'KE_HOACH' && x.dong.length) { const g = goc[x.don_vi], q = g ?? dm?.don_vi[x.don_vi]; if (!q) continue; ra[x.don_vi] = { ma: x.don_vi, ten: q.ten, nganh: q.nganh, tep: x.nguoi === 'Số minh họa' ? 'Số minh họa' : `Kế hoạch ${x.nguoi} nạp`, la: laTu(x.dong).map(d => ({ don_vi: q.ten, ...d })) }; }
  return ra;
}
/** Số dư cuối các tháng trước tháng mở, đúng dạng hàm gomSoDu cần (triệu đồng). */
export function lichSuTu(dl) {
  const don_vi = {}; for (const x of dl.tien_no) if (x.bang === 'SO_DU_CU') { const o = don_vi[x.don_vi] = { ton: [], phai_thu: [], qua_han: [] }; for (const d of x.dong) for (const k of Object.keys(o)) if (d[k] !== undefined) o[k][d.thang - 1] = d[k] / 1e6; } return { don_vi };
}
/** Tồn thành phẩm, hàng hóa đến ngày: danh sách gốc + nhập kho công đoạn cuối (theo giá thành kế hoạch) − bán hàng, trừ lô nhập trước. Chưa có danh sách gốc thì null. */
export function tonHang(dl, ct, vatTu, dv, ngay) {
  const g = banGoc(dl, dv, 'TON_HANG', ngay); if (!g) return null;
  const lo = g.dong.map(d => ({ ma: d.ma_hang, ten: d.ten_hang, dvt: d.dvt ?? '', ngay_nhap: d.ngay_nhap, sl: d.so_luong, gt: d.so_tien })), qua = new Set(), thieuGia = new Set(), cuoi = congDoan(ct, dv).at(-1)?.ten, hang = new Map([...(ct.sx?.mat_hang ?? []), ...dl.ct.filter(c => c.loai === 'MH' && !c.huy)].filter(h => h.don_vi === dv).map(h => [h.ma, h]));
  const lenh = new Map([...(dl.lenh_goc ?? []), ...dl.ct.filter(c => c.loai === 'LS' && !c.huy).map(c => ({ so: c.so_lenh || c.so_ct, don_vi: c.don_vi, ma_hang: c.ma_hang }))].filter(l => l.don_vi === dv).map(l => [l.so, l.ma_hang]));
  const viec = dl.ct.filter(c => c.don_vi === dv && !c.huy && c.ngay > g.ngay && c.ngay <= ngay && (c.loai === 'SL' || c.loai === 'BH')).sort((a, b) => a.ngay.localeCompare(b.ngay) || (a.loai === 'BH') - (b.loai === 'BH') || a.id - b.id); let nhap = 0, ban = 0;
  for (const c of viec) for (const d of c.dong) {
    if (c.loai === 'SL') { if (d.cong_doan !== cuoi || !(d.dat > 0)) continue; const m = lenh.get(d.lenh), h = hang.get(m); if (!h) continue; const gia = giaKH(ct, dl, vatTu, dv, m, c.ngay); if (!gia) thieuGia.add(h.ten); lo.push({ ma: m, ten: h.ten, dvt: h.dvt, ngay_nhap: c.ngay, sl: d.dat, gt: Math.round(d.dat * (gia?.tong ?? 0)) }); nhap++; continue; }
    let con = d.so_luong; const cua = lo.filter(l => l.sl > 0 && (d.ma_hang ? l.ma === d.ma_hang : gon(l.ten) === gon(d.ten_hang))).sort((a, b) => a.ngay_nhap.localeCompare(b.ngay_nhap));
    for (const l of cua) { if (con <= 1e-9) break; const q = Math.min(con, l.sl), t = Math.round(l.gt * q / l.sl); l.gt -= t; l.sl = Math.round((l.sl - q) * 1e6) / 1e6; con -= q; } if (con > 1e-6) qua.add(d.ten_hang); ban++;
  }
  const dong = lo.filter(l => l.sl > 1e-9).map(l => ({ ...l, sl: Math.round(l.sl * 1000) / 1000, tuoi: cach(l.ngay_nhap, ngay) }));
  return { goc: g, dong, nhap, ban, qua: [...qua], thieuGia: [...thieuGia], ton_155: dong.reduce((a, d) => a + d.gt, 0), ton_cham: dong.reduce((a, d) => a + (d.tuoi > 90 ? d.gt : 0), 0) };
}
/** Tồn 154, 155 từng đơn vị (triệu đồng), từ danh sách đã nhập; chưa nhập thì null, không coi là 0. */
export function tonTuSo(dl, ct, dmKho, vatTu, dvs, ngay) {
  const D = dmKho ? { ...dl, lenh_goc: dmKho.lenh } : dl, don_vi = {}, luu_y = [];
  for (const v of dvs) { const t = tonHang(D, ct, vatTu, v.ma, ngay), x = banGoc(dl, v.ma, 'DO_DANG', ngay); don_vi[v.ma] = { ton_154: x ? x.dong.reduce((a, d) => a + d.so_tien, 0) / 1e6 : null, ton_155: t && t.ton_155 / 1e6, ton_cham: t && t.ton_cham / 1e6 }; if (t?.qua.length) luu_y.push(`${v.ten}: đã bán nhiều hơn tồn đã nhập của ${t.qua.slice(0, 5).join(', ')}`); if (t?.thieuGia.length) luu_y.push(`${v.ten}: chưa có định mức nên chưa tính tiền hàng nhập kho của ${t.thieuGia.slice(0, 5).join(', ')}`); }
  return { don_vi, luu_y };
}
/** Tồn 152 đầu kỳ: danh sách trong mẫu đổi thành dòng tồn đầu của kho. */
export const tonDauTu = (don_vi, dong) => dong.map(d => ({ don_vi, bo_phan: d.bo_phan, ma_vt: d.ma_vt, lo: d.lo ?? '', so_luong: d.so_luong, gia_tri: d.so_tien }));
/** Số minh họa của các danh sách ban đầu, lấy từ chính bộ số minh họa đang có nên các báo cáo không đổi. */
export function dauKyMau({ kho, sdt, tonDau, nam0 }) {
  const ra = [], bo = o => Object.fromEntries(Object.entries(o).filter(([, x]) => x !== null && x !== undefined && x !== '')), them = (don_vi, bang, dong) => { if (dong.length) ra.push({ don_vi, ngay: nam0, bang, dong: dong.map(bo) }); };
  for (const v of Object.values(kho)) { them(v.ma, 'KE_HOACH', v.la.map(({ don_vi, th, ...d }) => ({ ...d, ...Object.fromEntries(th.map((x, i) => [`t${i + 1}`, x])) })));
    const s = sdt?.don_vi[v.ma]; if (s) them(v.ma, 'SO_DU_CU', s.ton.map((t, i) => ({ thang: i + 1, ton: t * 1e6, phai_thu: s.phai_thu[i] * 1e6, qua_han: s.qua_han[i] * 1e6 })));
    them(v.ma, 'TON_152', tonDau.filter(t => t.don_vi === v.ma).map(t => ({ bo_phan: t.bo_phan, ma_vt: t.ma_vt, lo: t.lo, so_luong: t.so_luong, so_tien: t.gia_tri }))); }
  return ra;
}
