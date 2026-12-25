const hai = n => String(n).padStart(2, '0');
export function docNgay(v) {
  if (typeof v === 'number') { const d = new Date(Math.round((v - 25569) * 864e5)); return isNaN(d) ? null : d.toISOString().slice(0, 10); }
  const s = String(v).trim(); let m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s), y, t, n;
  if (m) [, n, t, y] = m; else if ((m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s))) [, y, t, n] = m; else return null;
  const d = new Date(Date.UTC(+y, t - 1, +n)); return d.getUTCMonth() === t - 1 && d.getUTCDate() === +n ? `${y}-${hai(t)}-${hai(n)}` : null;
}
export function docSo(v) {
  if (typeof v === 'number') return { so: v };
  const s = String(v).trim().replace(/\s/g, '');
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) return /^-?\d{1,3}\.\d{3}$/.test(s) ? { loi: `"${s}" chưa rõ là hàng nghìn hay thập phân` } : { so: +s.replace(/\./g, '').replace(',', '.') };
  if (/^-?\d+(,\d+)?$/.test(s)) return { so: +s.replace(',', '.') };
  if (/^-?\d+\.\d+$/.test(s)) return { so: +s };
  return { loi: `"${s}" không phải số` };
}
/** Nhận bảng ô thô; dòng tiêu đề là dòng chứa mã cột (hoặc tên cột) của mẫu. */
export function kiemTra(bang, sheet) {
  const chuan = x => String(x).trim().toLowerCase().normalize('NFC');
  const khop = r => r.map(x => sheet.cot.find(c => chuan(c.ma) === chuan(x) || chuan(c.ten) === chuan(x)));
  let vt = -1, cot = [], diem = 0;
  bang.slice(0, 10).forEach((r, i) => { const k = khop(r), n = k.filter(Boolean).length; if (n && n >= diem) { vt = i; cot = k; diem = n; } });
  if (vt < 0) return { dong: [], loi: [{ dong: 0, cot: '', noi_dung: 'Không thấy dòng tiêu đề có mã cột của mẫu' }], soDong: 0 };
  const loi = sheet.cot.filter(c => c.bat_buoc && !cot.includes(c)).map(c => ({ dong: vt + 1, cot: c.ten, noi_dung: 'Thiếu cột bắt buộc' }));
  const dong = [], viTri = []; let soDong = 0;
  bang.slice(vt + 1).forEach((r, i) => {
    if (!r.some(x => String(x ?? '').trim() !== '')) return;
    soDong++; const d = {}, truoc = loi.length, bao = (c, t) => loi.push({ dong: vt + i + 2, cot: c.ten, noi_dung: t });
    cot.forEach((c, j) => {
      if (!c) return; const v = r[j] ?? '';
      if (String(v).trim() === '') { if (c.bat_buoc) bao(c, 'Bắt buộc nhập'); return; }
      if (c.kieu.startsWith('Ngày')) { const n = docNgay(v); n ? d[c.ma] = n : bao(c, `"${v}" không phải ngày dd/mm/yyyy`); }
      else if (c.kieu.startsWith('Số')) { const s = c.nghin && /^\d{1,3}\.\d{3}$/.test(String(v).trim()) && typeof v !== 'number' ? { so: +String(v).trim().replace('.', '') } : docSo(v); s.loi ? bao(c, s.loi) : c.kieu === 'Số nguyên' && !Number.isInteger(s.so) ? bao(c, 'Phải là số nguyên') : d[c.ma] = s.so; }
      else { const s = String(v).trim(); c.danh_muc && !(s in c.danh_muc) ? bao(c, `"${s}" không có trong danh sách: ${Object.keys(c.danh_muc).join(', ')}`) : d[c.ma] = s; }
    });
    if (loi.length === truoc) { dong.push(d); viTri.push(vt + i + 2); }
  });
  return { dong, loi, soDong, viTri, dongDau: vt + 1, cotLa: bang[vt].filter((x, j) => !cot[j] && String(x ?? '').trim() !== '').map(String) };
}
/** Chỉ thay các ngày có trong tệp mới: tải ngày 2 không làm mất ngày 1. */
export function ghiTheoNgay(cu, moi, cotNgay) {
  const ngay = new Set(moi.map(d => d[cotNgay])); const giu = cu.filter(d => !ngay.has(d[cotNgay]));
  return { ds: [...giu, ...moi], thayThe: cu.length - giu.length, ngay: [...ngay].sort() };
}
/** Bốc hàng × đơn giá đơn hàng × tỷ giá → dòng bán hàng chi tiết. Thiếu dữ liệu nền thì báo, không tự cho bằng 0. */
export function ghepBanHang(kho, { donVi, nganh, nguon }) {
  const T = k => kho[k] || [], thieu = [], tim = (ds, f) => ds.find(f);
  const [dvSL, truongSL, tenSL] = { 'Đá': ['M2', 'm2', 'm²'], 'Viên nén': ['TAN', 'tan', 'tấn'], 'Ô tô': ['XE', 'so_xe', 'xe'] }[nganh] ?? ['M3', 'm3', 'm³'];
  const ds = T('TPL-21/BOC_HANG').map((b, i) => {
    const bao = t => thieu.push({ dong: i + 1, noi_dung: t });
    const lan = T('TPL-19/CHI_TIET').filter(x => x.sales_order_code === b.sales_order_code && x.product_code === b.product_code).sort((x, y) => y.revision_no - x.revision_no)[0];
    const dh = lan && tim(T('TPL-19/DON_HANG'), x => x.sales_order_code === b.sales_order_code && x.revision_no === lan.revision_no);
    const tg = dh && (dh.currency_code === 'VND' ? { buy_rate: 1 } : T('TPL-18/TY_GIA').filter(x => x.currency_code === dh.currency_code && x.rate_date <= b.loading_date).sort((x, y) => x.rate_date < y.rate_date ? 1 : -1)[0]);
    const kh = tim(T('TPL-02/KHACH_HANG'), x => x.customer_code === b.customer_code), sp = tim(T('TPL-06/SAN_PHAM'), x => x.product_code === b.product_code);
    const quy = u => tim(T('TPL-06/QUY_DOI_SAN_LUONG'), x => x.product_code === b.product_code && x.uom_code === u), qd = quy('M3'), qdSL = quy(dvSL), lsx = tim(T('TPL-20/LENH_SAN_XUAT'), x => x.production_order_code === b.production_order_code && x.product_code === b.product_code);
    if (!lan || !dh) bao(`Chưa có đơn giá: đơn ${b.sales_order_code}, mã ${b.product_code} (TPL-19)`); else if (!tg) bao(`Chưa có tỷ giá ${dh.currency_code} đến ngày ${b.loading_date} (TPL-18)`);
    if (!qdSL) bao(`Chưa có quy đổi ${tenSL} của mã ${b.product_code} (TPL-06)`);
    const nt = lan ? b.quantity * lan.unit_price : undefined;
    return { ngay: b.loading_date, don_vi: donVi, nganh, nguon, nha_may: b.plant_code, khach: kh?.customer_name ?? b.customer_code, thi_truong: kh?.country_name, san_pham: sp?.product_name ?? b.product_code,
      nhom_hang: undefined, loai_go: lsx?.material_group_code, so_luong: b.quantity, m3: qd && b.quantity * qd.qty_per_product_uom, ...(truongSL === 'm3' ? {} : { [truongSL]: qdSL && b.quantity * qdSL.qty_per_product_uom }), usd: dh?.currency_code === 'USD' ? nt : undefined, doanh_thu: tg && nt * tg.buy_rate, container: b.container_no || b.vehicle_no };
  });
  return { ds, thieu };
}
