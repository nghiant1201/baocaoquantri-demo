export function taoDuLieuMau() {
  let h = 20261225; const r = () => (h = (h * 1103515245 + 12345) % 2147483648) / 2147483648, chon = a => a[Math.floor(r() * a.length)], hai = n => String(n).padStart(2, '0');
  const K = [['Khách A', 'Mỹ'], ['Khách B', 'Mỹ'], ['Khách C', 'Pháp'], ['Khách D', 'Đức'], ['Khách E', 'Anh'], ['Khách F', 'Úc'], ['Khách G', 'Việt Nam']];
  const DV = [
    { ma: 'DV_GO1', nganh: 'Gỗ', nm: ['9102', '9103'], hang: [['Bàn', 'Gỗ tinh chế'], ['Ghế', 'Gỗ tinh chế'], ['Ghế băng', 'Gỗ tinh chế'], ['Bộ nệm', 'Nệm'], ['Ghế dây đan', 'Dây đan']], go: ['Keo FSC', 'Keo non FSC', 'Bạch đàn'], gia: 62e6, m3: 1.4, n: 14 },
    { ma: 'DV_DA1', nganh: 'Đá', nm: [], hang: [['Đá ốp', 'Đá tấm'], ['Đá lát', 'Đá quy cách']], go: [], gia: 14e6, m3: 5, n: 8 },
    { ma: 'DV_VN1', nganh: 'Viên nén', nm: [], hang: [['Viên nén', 'Viên nén']], go: [], gia: 2.6e6, m3: 40, n: 4 }];
  const nguon = (dv, ky) => dv === 'DV_GO1' ? (ky >= '2026-07' ? 'SAP' : 'EXCEL') : dv === 'DV_DA1' ? 'VERP' : 'EXCEL';
  const rieng = (nganh, m3) => nganh === 'Đá' ? { m2: +(m3 * 50).toFixed(1) } : nganh === 'Viên nén' ? { tan: +(m3 * .65).toFixed(2) } : {};
  const thucHien = [], keHoach = []; let so = 0;
  for (const nam of [2025, 2026]) for (let t = 1; t <= 12; t++) for (const d of DV) {
    const ky = `${nam}-${hai(t)}`, tang = nam === 2026 ? 1.08 : 1;
    for (let i = 0; i < d.n; i++) {
      const [sp, nhom] = chon(d.hang), k = chon(K), m3 = +(d.m3 * (0.5 + r()) * tang).toFixed(3), dt = Math.round(m3 * d.gia * (0.85 + r() * 0.3)), nn = k[1] !== 'Việt Nam';
      const x = { ngay: `${ky}-${hai(1 + Math.floor(r() * 27))}`, don_vi: d.ma, nganh: d.nganh, nha_may: chon(d.nm.length ? d.nm : ['']), khach: k[0], thi_truong: k[1], san_pham: sp, nhom_hang: nhom, loai_go: nhom === 'Gỗ tinh chế' ? chon(d.go) : '', loai_sx: d.ma === 'DV_GO1' ? (r() < 0.85 ? 'Sản xuất' : 'Gia công') : '', khong_gian: d.ma === 'DV_GO1' ? (r() < 0.75 ? 'Ngoài trời' : 'Trong nhà') : '', nguon: nguon(d.ma, ky), so_luong: Math.round(m3 * 40), m3, ...rieng(d.nganh, m3), doanh_thu: dt, usd: nn ? Math.round(dt / 26000) : 0, container: `MAU${hai(d.n)}${String(so++ >> 1).padStart(5, '0')}` };
      thucHien.push(x);
      if (d.ma === 'DV_GO1' && ky === '2026-07') thucHien.push({ ...x, nguon: 'EXCEL' });
    }
    for (const nhom of new Set(d.hang.map(x => x[1]))) { const m = +(d.m3 * d.n / new Set(d.hang.map(x => x[1])).size * tang).toFixed(1); keHoach.push({ ky, don_vi: d.ma, nganh: d.nganh, nhom_hang: nhom, m3: m, ...rieng(d.nganh, m), doanh_thu: Math.round(m * d.gia) }); }
  }
  return { thucHien, keHoach };
}
