import { nhomCua } from './danh-muc-vt.js';
const THU_TU = { NM: 0, NL: 1, XS: 1, XK: 1 }, TOI_THIEU = 1e-6;
const soVN = x => x.toLocaleString('vi-VN', { maximumFractionDigits: 3 }), vn = d => d.split('-').reverse().join('/');
export const khoaTon = (bo_phan, ma_vt, lo) => `${bo_phan}|${ma_vt}${lo ? `|${lo}` : ''}`;
export function tinhKho({ tonDau = [], phieu = [], vatTu }) {
  const ton = {}, lo = {}, loXuat = {}, dong = [], loi = [], daXuat = {}, ten = Object.fromEntries(vatTu.map(v => [v.ma, v])), N = nhomCua(vatTu);
  for (const t of tonDau) { const x = (ton[khoaTon(t.bo_phan, N(t.ma_vt))] ??= { sl: 0, gt: 0 }); x.sl += t.so_luong; x.gt += t.gia_tri; if (t.lo) { const k = khoaTon(t.bo_phan, t.ma_vt, t.lo); lo[k] = (lo[k] ?? 0) + t.so_luong; } }
  const ds = phieu.filter(p => !p.huy).sort((a, b) => a.ngay.localeCompare(b.ngay) || THU_TU[a.loai] - THU_TU[b.loai] || a.id - b.id);
  for (const p of ds) for (const d of p.dong) {
    const nhom = N(d.ma_vt), k = khoaTon(p.bo_phan, nhom), kl = d.lo ? khoaTon(p.bo_phan, d.ma_vt, d.lo) : '', t = (ton[k] ??= { sl: 0, gt: 0 }), v = ten[d.ma_vt], dvt = v?.dvt ?? '', noi = `${v?.ten ?? d.ma_vt}${d.lo ? ` lô ${d.lo}` : ''}, ${p.bo_phan} ngày ${vn(p.ngay)}`; let gt;
    if (p.loai === 'NM') gt = Math.round(d.so_luong * d.don_gia);
    else if (p.loai === 'NL') { // Nhập lại theo giá bình quân của số đã xuất cho chính nhà máy đó.
      const x = daXuat[k]; if (!x || x.sl + TOI_THIEU < d.so_luong || kl && (loXuat[kl] ?? 0) + TOI_THIEU < d.so_luong) { loi.push(`${noi}: nhập lại ${soVN(d.so_luong)} ${dvt}, nhiều hơn số đã xuất.`); continue; }
      gt = Math.abs(x.sl - d.so_luong) < TOI_THIEU ? x.gt : Math.round(x.gt / x.sl * d.so_luong); x.sl -= d.so_luong; x.gt -= gt; if (kl) loXuat[kl] -= d.so_luong;
    } else {
      const con = kl ? Math.min(t.sl, lo[kl] ?? 0) : t.sl; if (con + TOI_THIEU < d.so_luong) { loi.push(`${noi}: xuất ${soVN(d.so_luong)} ${dvt}, tồn chỉ còn ${soVN(con)}.`); continue; }
      gt = Math.abs(t.sl - d.so_luong) < TOI_THIEU ? t.gt : Math.round(t.gt / t.sl * d.so_luong);
      if (p.loai === 'XS') { const x = (daXuat[k] ??= { sl: 0, gt: 0 }); x.sl += d.so_luong; x.gt += gt; if (kl) loXuat[kl] = (loXuat[kl] ?? 0) + d.so_luong; }
    }
    const c = p.loai === 'NM' || p.loai === 'NL' ? 1 : -1; t.sl += c * d.so_luong; t.gt += c * gt; if (kl) lo[kl] = (lo[kl] ?? 0) + c * d.so_luong;
    dong.push({ phieu: p.id, ngay: p.ngay, loai: p.loai, bo_phan: p.bo_phan, ma_vt: d.ma_vt, nhom, lo: d.lo ?? '', sl: d.so_luong, gt });
  }
  return { ton, lo, loXuat, dong, loi };
}
export const dsLo = (bang, bo_phan, ma_vt) => { const d = khoaTon(bo_phan, ma_vt) + '|'; return Object.entries(bang).filter(([k, s]) => k.startsWith(d) && s > TOI_THIEU).map(([k, s]) => ({ lo: k.slice(d.length), sl: s })); };
export function bangTon(tonDau, dong, tu, den, vatTu = []) {
  const N = nhomCua(vatTu);
  const b = {}, o = ma => (b[ma] ??= { ma, dau: { sl: 0, gt: 0 }, NM: { sl: 0, gt: 0 }, NL: { sl: 0, gt: 0 }, XS: { sl: 0, gt: 0 }, XK: { sl: 0, gt: 0 }, cuoi: { sl: 0, gt: 0 } });
  const cong = (x, sl, gt) => { x.sl += sl; x.gt += gt; };
  for (const t of tonDau) { cong(o(N(t.ma_vt)).dau, t.so_luong, t.gia_tri); cong(o(N(t.ma_vt)).cuoi, t.so_luong, t.gia_tri); }
  for (const d of dong) { if (d.ngay > den) continue; const c = d.loai === 'NM' || d.loai === 'NL' ? 1 : -1, x = o(d.nhom); if (d.ngay < tu) cong(x.dau, c * d.sl, c * d.gt); else cong(x[d.loai], d.sl, d.gt); cong(x.cuoi, c * d.sl, c * d.gt); }
  return Object.values(b);
}
