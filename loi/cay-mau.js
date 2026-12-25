export function taoCayMau() {
  let h = 20270101; const r = () => (h = (h * 1103515245 + 12345) % 2147483648) / 2147483648, la = [];
  const them = (tk, nhanh, khoan_muc, nhom, kh, lech = 1, tk_con = '') => ['Nhà máy A', 'Nhà máy B'].forEach((bo_phan, i) => { const k = Math.round(kh * (i ? .4 : .6)) * 1e6; la.push({ don_vi: 'Đơn vị mẫu', tk, tk_con, nhanh, khoan_muc, bo_phan, nhom, kh: k, th: [...Array(12)].map((_, t) => t < 9 ? Math.round(k / 12 * lech * (.93 + r() * .14)) : null) }); });
  for (const [n, v] of [['Gỗ tinh chế sản xuất', 60000], ['Gỗ tinh chế gia công', 20000], ['Nệm', 14000], ['Dây đan', 6000]]) them('511', '', n, n, v);
  for (const [n, v, l, c] of [['Gỗ keo', 24000, 1.13, '6219000001'], ['Gỗ bạch đàn', 14000, 1.07, '6219000001'], ['Ván teak mua ngoài', 8000, 1]]) them('621', 'Nguyên liệu', n, '', v, l, c);
  for (const [n, v, l, c] of [['Dầu màu, sơn', 5000, 1, '6219000002'], ['Bao bì, thùng carton', 4500, .97, '6219000003'], ['Keo', 1500, 1, '6219000004'], ['Inox, sắt', 2500, 1.02, '6219000005']]) them('621', 'Vật tư', n, '', v, l, c);
  for (const [n, v] of [['Lương công nhân', 10500], ['Các khoản theo lương', 4200]]) them('622', '', n, '', v, .98);
  for (const [n, v] of [['Khấu hao', 1700], ['Điện', 1400], ['Lương quản lý', 900]]) them('627', '', n, '', v);
  them('635', '', 'Lãi vay', '', 1100, 1.12); them('641', '', 'Xuất hàng', '', 4600, 1.02); them('641', '', 'Vận chuyển', '', 900); them('642', '', 'Lương, quản lý', '', 3000, .92); them('515', '', 'Chênh lệch tỷ giá', '', 300); them('711', '', 'Thanh lý phế liệu', '', 150); them('811', '', 'Chi phí khác', '', 100);
  for (const [bo_phan, kh] of [['Nhà máy A', 6000], ['Nhà máy B', 4000]]) la.push({ don_vi: 'Đơn vị mẫu', tk: 'SL', tk_con: '', nhanh: '', khoan_muc: 'Sản lượng', bo_phan, nhom: '', kh, th: Array(12).fill(null) });
  return la;
}
const NHAN = { 'Đá': ['Đá granite', 'Đá thạch anh', 'Đá gia công', 'Đá khác', 'Đá khối', 'Bột đá', 'Đá tấm mua ngoài', 'Hóa chất', 'Bao bì', 'Lưỡi cắt', 'Vật tư khác'], 'Ô tô': ['Bán xe', 'Dịch vụ sửa chữa', 'Phụ tùng', 'Bảo hiểm, khác', 'Xe nhập mua', 'Phụ tùng nhập', 'Phụ kiện', 'Dầu nhớt', 'Vật tư sơn', 'Vật tư phụ', 'Vật tư khác'] };
export function taoKhoMau(dm) {
  const goc = taoCayMau(), cu = [...new Set(goc.filter(d => ['511', '621'].includes(d.tk)).map(d => d.khoan_muc))], kho = {};
  for (const [ma, heSo, chiPhi, den] of [['XNTL', 1, 1, 9], ['NHOM_SAT', .3, .96, 9], ['DA_BD', .7, .93, 9], ['TOYOTA_BD', 1.4, 1.02, 8]]) {
    const v = dm.don_vi[ma]; if (!v) continue; const doi = s => { const i = cu.indexOf(s); return i < 0 ? s : NHAN[v.nganh]?.[i] ?? s; };
    kho[ma] = { ma, ten: v.ten, nganh: v.nganh, tep: 'Số minh họa', la: goc.map(d => { const k = heSo * (d.tk === '511' ? 1 : chiPhi); return { ...d, don_vi: v.ten, khoan_muc: doi(d.khoan_muc), tk_con: v.nganh === 'Gỗ' ? d.tk_con : '', nhom: doi(d.nhom), kh: Math.round(d.kh * heSo), th: d.th.map((x, i) => x === null || i >= den ? null : Math.round(x * k)) }; }) };
  }
  return kho;
}
