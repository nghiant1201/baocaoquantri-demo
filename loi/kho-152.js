import { traVT } from './danh-muc-vt.js';
const THU_TU = { TD: -1, NM: 0, NL: 1, XS: 1, XK: 1 }, TOI_THIEU = 1e-6, VAO = new Set(['TD', 'NM', 'NL']);
const soVN = x => x.toLocaleString('vi-VN', { maximumFractionDigits: 3 }), vn = d => d.split('-').reverse().join('/');
export const khoaTon = (bo_phan, ma_vt, lo) => `${bo_phan}|${ma_vt}${lo ? `|${lo}` : ''}`, tuSAP = d => d.gia_tri !== null && d.gia_tri !== undefined;
export function tinhKho({ tonDau = [], phieu = [], vatTu, den = '9999' }) {
  const T = traVT(vatTu), ton = {}, be = {}, sap = {}, lo = {}, loXuat = {}, dong = [], loi = [], daXuat = {}, conMa = {}, xuatMa = {}, o = (b, k) => (b[k] ??= { sl: 0, gt: 0 }), cong = (b, k, x) => { b[k] = (b[k] ?? 0) + x; };
  const vaoTon = (bp, ma, ngay, sl, gt, dau) => { const n = T.N(ma, ngay), s = T.slN(ma, ngay, sl, gt), x = o(ton, khoaTon(bp, n)); x.gt += dau * gt; if (s === null) (x.thieu ??= new Set()).add(ma); else x.sl += dau * s; return { nhom: n, slN: s }; };
  for (const t of tonDau) { const h = T.he(t.ma_vt, '') ?? 1, x = o(be, khoaTon(t.bo_phan, T.be(t.ma_vt, ''))); x.sl += t.so_luong * h; x.gt += t.gia_tri; vaoTon(t.bo_phan, t.ma_vt, '', t.so_luong, t.gia_tri, 1); cong(conMa, khoaTon(t.bo_phan, t.ma_vt), t.so_luong); if (t.lo) cong(lo, khoaTon(t.bo_phan, t.ma_vt, t.lo), t.so_luong); }
  const ds = phieu.filter(p => !p.huy).sort((a, b) => a.ngay.localeCompare(b.ngay) || THU_TU[a.loai] - THU_TU[b.loai] || a.id - b.id);
  const doi = vatTu.flatMap(x => (x.lich ?? []).slice(1).map((l, i) => ({ ma: x.ma, tu: l.tu, truoc: x.lich[i].tu }))).filter(x => x.tu <= den).sort((a, b) => a.tu.localeCompare(b.tu)), bps = new Set([...tonDau, ...phieu].map(x => x.bo_phan)); let dDoi = 0;
  const chuyen = (kho, dem, bp, { ma, tu, truoc }) => { const km = khoaTon(bp, ma), q = dem[km] ?? 0, k0 = khoaTon(bp, T.be(ma, truoc)), k1 = khoaTon(bp, T.be(ma, tu)), x = kho[k0]; if (!(q > TOI_THIEU)) return null; if (!x || !(x.sl > TOI_THIEU)) { dem[km] = 0; return null; } const h0 = T.he(ma, truoc) ?? 1, s0 = Math.min(q * h0, x.sl), gt = Math.abs(x.sl - s0) < TOI_THIEU ? x.gt : Math.round(x.gt / x.sl * s0), sl = s0 / h0; if (k0 !== k1) { x.sl -= s0; x.gt -= gt; const y = o(kho, k1); y.sl += sl * (T.he(ma, tu) ?? 1); y.gt += gt; } dem[km] = sl; return { sl, gt }; };
  const denNgay = ngay => { for (; dDoi < doi.length && doi[dDoi].tu <= ngay; dDoi++) { const d = doi[dDoi]; for (const bp of bps) { const a = chuyen(be, conMa, bp, d), s = sap[khoaTon(bp, d.ma)], sl = (a?.sl ?? 0) + (s?.sl ?? 0), gt = (a?.gt ?? 0) + (s?.gt ?? 0); chuyen(daXuat, xuatMa, bp, d); if (!sl && !gt) continue; for (const [n, c] of [[d.truoc, -1], [d.tu, 1]]) { const r = vaoTon(bp, d.ma, n, sl, gt, c); dong.push({ phieu: 0, ngay: d.tu, loai: 'CN', bo_phan: bp, ma_vt: d.ma, nhom: r.nhom, lo: '', sl: c * sl, slN: r.slN === null ? null : c * r.slN, gt: c * gt }); } } } };
  for (const p of ds) { denNgay(p.ngay); for (const d of p.dong) {
    const c = VAO.has(p.loai) ? 1 : -1, km = khoaTon(p.bo_phan, d.ma_vt); let gt;
    if (tuSAP(d)) { gt = d.gia_tri; const x = o(sap, km); x.sl += c * d.so_luong; x.gt += c * gt; }
    else {
      const k = khoaTon(p.bo_phan, T.be(d.ma_vt, p.ngay)), h = T.he(d.ma_vt, p.ngay) ?? 1, q = d.so_luong * h, kl = d.lo ? khoaTon(p.bo_phan, d.ma_vt, d.lo) : '', t = o(be, k), v = T.M.get(d.ma_vt), dvt = v?.dvt ?? '', noi = `${v?.ten ?? d.ma_vt}${d.lo ? ` lô ${d.lo}` : ''}, ${p.bo_phan} ngày ${vn(p.ngay)}`;
      if (p.loai === 'NM') gt = Math.round(d.so_luong * d.don_gia);
      else if (p.loai === 'NL') { // Nhập lại theo giá bình quân của số đã xuất cho chính nhà máy đó.
        const x = daXuat[k]; if (!x || x.sl + TOI_THIEU < q || kl && (loXuat[kl] ?? 0) + TOI_THIEU < d.so_luong) { loi.push(`${noi}: nhập lại ${soVN(d.so_luong)} ${dvt}, nhiều hơn số đã xuất.`); continue; }
        gt = Math.abs(x.sl - q) < TOI_THIEU ? x.gt : Math.round(x.gt / x.sl * q); x.sl -= q; x.gt -= gt; cong(xuatMa, km, -d.so_luong); if (kl) loXuat[kl] -= d.so_luong;
      } else {
        const con = kl ? Math.min(t.sl / h, lo[kl] ?? 0) : t.sl / h; if (con + TOI_THIEU < d.so_luong) { loi.push(`${noi}: xuất ${soVN(d.so_luong)} ${dvt}, tồn chỉ còn ${soVN(con)}.`); continue; }
        gt = Math.abs(t.sl - q) < TOI_THIEU ? t.gt : Math.round(t.gt / t.sl * q);
        if (p.loai === 'XS') { const x = o(daXuat, k); x.sl += q; x.gt += gt; cong(xuatMa, km, d.so_luong); if (kl) cong(loXuat, kl, d.so_luong); }
      }
      t.sl += c * q; t.gt += c * gt; cong(conMa, km, c * d.so_luong); if (kl) cong(lo, kl, c * d.so_luong);
    }
    const r = vaoTon(p.bo_phan, d.ma_vt, p.ngay, d.so_luong, gt, c); dong.push({ phieu: p.id, ngay: p.ngay, loai: p.loai, bo_phan: p.bo_phan, ma_vt: d.ma_vt, nhom: r.nhom, lo: d.lo ?? '', sl: d.so_luong, slN: r.slN, gt });
  } }
  denNgay(den); return { ton, be, lo, loXuat, dong, loi };
}
export const dsLo = (bang, bo_phan, ma_vt) => { const d = khoaTon(bo_phan, ma_vt) + '|'; return Object.entries(bang).filter(([k, s]) => k.startsWith(d) && s > TOI_THIEU).map(([k, s]) => ({ lo: k.slice(d.length), sl: s })); };
/** Nhập, xuất, tồn theo nhóm. thieu: các mã chưa đổi được ra đơn vị của nhóm, chỉ có mặt ở phần tiền. Chuyển nhóm tính vào tồn đầu. */
export function bangTon(tonDau, dong, tu, den, vatTu = []) {
  const T = traVT(vatTu), khong = () => ({ sl: 0, gt: 0 }), b = {}, o = ma => (b[ma] ??= { ma, dau: khong(), NM: khong(), NL: khong(), XS: khong(), XK: khong(), cuoi: khong(), thieu: new Set() });
  const cong = (x, cot, ma, sl, gt) => { for (const k of cot) { x[k[0]].gt += k[1] * gt; if (sl !== null) x[k[0]].sl += k[1] * sl; } if (sl === null) x.thieu.add(ma); };
  for (const t of tonDau) cong(o(T.N(t.ma_vt, '')), [['dau', 1], ['cuoi', 1]], t.ma_vt, T.slN(t.ma_vt, '', t.so_luong, t.gia_tri), t.gia_tri);
  for (const d of dong) { if (d.ngay > den) continue; const c = VAO.has(d.loai) || d.loai === 'CN' ? 1 : -1, x = o(d.nhom); cong(x, [d.ngay < tu || d.loai === 'CN' || d.loai === 'TD' ? ['dau', c] : [d.loai, 1], ['cuoi', c]], d.ma_vt, d.slN, d.gt); }
  return Object.values(b);
}
