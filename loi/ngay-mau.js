import { lichThang } from './theo-ngay.js'; import { khoaTon } from './kho-152.js';
export function taoNgayMau(kho, vatTu, ch, dmKho, den = '2027-10-18') {
  let h = 71027; const r = () => (h = (h * 1103515245 + 12345) % 2147483648) / 2147483648, so = [], phieu = [], ton_dau = [], lam = lichThang(2027, 10, ch).filter(d => d.lam), qua = lam.filter(d => d.ngay <= den); let id = 0;
  const tron = (x, le = 0) => Math.round(x * 10 ** le) / 10 ** le;
  for (const [ma, nhip, thieu] of [['DV_GO1', 1.02, 0], ['DV_GO3', .95, 0], ['DV_DA2', 1.01, 2]]) {
    const v = kho[ma]; if (!v) continue; const bps = [...new Set(v.la.map(d => d.bo_phan))], kh = (tk, bp, km) => v.la.filter(d => d.tk === tk && d.bo_phan === bp && (!km || d.khoan_muc === km)).reduce((a, d) => a + (d.kh ?? 0), 0) / 12 / lam.length, dsVT = vatTu.filter(x => x.nganh === v.nganh && x.con_dung && !x.la_nhom), conLo = {}, cua = (ds, bp) => ds.filter(x => x.don_vi === ma && x.bo_phan === bp);
    const ngayDung = (x, bp) => kh('621', bp, x.khoan_muc) / dsVT.filter(y => y.khoan_muc === x.khoan_muc).length / x.gia;
    const vaoLo = (bp, x, lo, sl) => { if (lo) (conLo[`${ma}|${khoaTon(bp, x.ma)}`] ??= []).push({ lo, sl }); };
    const xuatLo = (bp, x, sl) => { if (!x.quan_ly_lo) return [{ ma_vt: x.ma, so_luong: sl, don_gia: 0 }]; const ra = []; for (const l of conLo[`${ma}|${khoaTon(bp, x.ma)}`]) { const q = tron(Math.min(l.sl, sl), 1); if (q <= 0) continue; l.sl = tron(l.sl - q, 1); sl = tron(sl - q, 1); ra.push({ ma_vt: x.ma, lo: l.lo, so_luong: q, don_gia: 0 }); if (sl <= 0) break; } return ra; };
    for (const bp of bps) for (const x of dsVT) { const sl = Math.max(1, tron(ngayDung(x, bp) * 8, 1)), lo = x.quan_ly_lo ? 'L2709-01' : ''; vaoLo(bp, x, lo, sl); ton_dau.push({ don_vi: ma, bo_phan: bp, ma_vt: x.ma, lo, so_luong: sl, gia_tri: Math.round(sl * x.gia) }); }
    const them = (loai, ngay, bo_phan, o, dong) => { const n = phieu.filter(p => p.don_vi === ma && p.loai === loai).length + 1; phieu.push({ id: ++id, don_vi: ma, so_phieu: `${loai}-2710-${String(n).padStart(3, '0')}`, loai, ngay, bo_phan, ...o, nguoi: 'Số minh họa', huy: 0, dong }); };
    qua.slice(0, qua.length - thieu).forEach(({ ngay }, i) => {
      if (i % 3 === 0) for (const bp of bps) { const dm = dmKho.don_mua.filter(d => d.don_vi === ma)[i % 2], lo = `L2710-${ngay.slice(8)}`; them('NM', ngay, bp, { don_mua: dm.so, ncc: dm.ncc }, dsVT.map(x => ({ x, sl: Math.max(.5, tron(ngayDung(x, bp) * 3.3, 1)) })).map(({ x, sl }) => { vaoLo(bp, x, x.quan_ly_lo ? lo : '', sl); return { ma_vt: x.ma, lo: x.quan_ly_lo ? lo : '', so_luong: sl, don_gia: Math.round(x.gia * (.98 + r() * .06) / 100) * 100 }; })); }
      for (const bp of bps) {
        const k = nhip * (.9 + r() * .2);
        for (const [chi_tieu, g] of [['san_luong', tron(kh('SL', bp) * k, 1)], ['doanh_thu', Math.round(kh('511', bp) * nhip * (.85 + r() * .3) / 1e6) * 1e6], ['xuat_hang', Math.round(kh('641', bp, 'Xuất hàng') * (.85 + r() * .3) / 1e5) * 1e5]]) so.push({ don_vi: ma, bo_phan: bp, ngay, chi_tieu, gia_tri: g });
        for (const [nhanh, o] of [['Nguyên liệu', { lenh: cua(dmKho.lenh, bp)[i % cua(dmKho.lenh, bp).length].so }], ['Vật tư', { bo_phan_cp: cua(dmKho.bo_phan_cp, bp)[0].ma }]]) them('XS', ngay, bp, o, dsVT.filter(x => x.nhanh === nhanh).flatMap(x => xuatLo(bp, x, Math.max(.1, tron(ngayDung(x, bp) * k * 1.03, 1)))));
      }
      if (ma === 'DV_GO1' && i === 6) them('NL', ngay, bps[0], { bo_phan_cp: cua(dmKho.bo_phan_cp, bps[0])[0].ma, dien_giai: 'Dùng không hết' }, [{ ma_vt: 'BB-THUNG', so_luong: 20, don_gia: 0 }]);
      if (ma === 'DV_GO1' && i === 9) them('XK', ngay, bps[0], { dien_giai: 'Bán vật tư' }, [{ ma_vt: 'KEO-GHEP', so_luong: 10, don_gia: 0 }]);
    });
  }
  return { so, phieu, ton_dau };
}
