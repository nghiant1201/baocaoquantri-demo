const dvtGon = s => String(s ?? '').trim().toLowerCase();
export function gopVatTu({ vat_tu, nhom_dinh_gia, kieu_gia, nhom_vat_tu = [] }) {
  const G = new Map(nhom_vat_tu.map(n => [n.ma, n])), them = x => { const n = nhom_dinh_gia[x.nhom_dg]; return { ...x, hien: x.ma_sap || x.ma, tk152: n?.tk152 ?? '', tk621: n?.tk621 ?? '', nghiep_vu_bp: n?.nghiep_vu_bp ?? '', ten_gia: kieu_gia[x.kieu_gia] ?? '', bang_tien: x.dvt === 'đồng', ...(x.nhom_dg && !n ? { vuong: `chưa khai nhóm định giá ${x.nhom_dg}` } : {}) }; };
  const ma = vat_tu.map(x => { const n = G.get(x.nhom), y = them(x), sai = !n ? (x.nhom ? `chưa khai nhóm ${x.nhom}` : 'chưa có nhóm') : n.nganh !== x.nganh ? `nhóm ${n.ten} của ngành khác` : (n.nhom_dg || '') !== (x.nhom_dg || '') ? `nhóm ${n.ten} thuộc TK 152 khác` : ''; return { ...y, goc_nhom: sai ? '' : n.ma, ...(sai ? { vuong: sai } : {}) }; });
  return capVatTu([...ma, ...nhom_vat_tu.map(n => ({ ...them({ ...n, quan_ly_lo: false, kieu_gia: 'V' }), nhom: n.ma, la_nhom: true }))]);
}
/** Ghép mã mới lấy từ SAP và các lần gán nhóm đã duyệt vào danh mục gốc. lich: từng nhóm của mã và ngày bắt đầu. */
export function capVatTu(vatTu, { vt_moi = [], gan_nhom = [] } = {}) {
  const nhom = vatTu.filter(x => x.la_nhom && !x.chua_xep), G = new Map(nhom.map(n => [n.ma, n])), chua = new Map(), gan = Map.groupBy(gan_nhom.filter(g => g.trang_thai === 'duyet'), g => g.ma_vt), daCo = new Set(vatTu.map(x => x.ma));
  const xep = x => { const ma = `CHUA-XEP.${x.nganh}.${x.tk152}`; if (!chua.has(ma)) chua.set(ma, { ma, nhom: ma, hien: '', ten: 'Chưa xếp nhóm', dvt: 'đồng', bang_tien: true, nganh: x.nganh, nhanh: x.nhanh, khoan_muc: 'Chưa xếp nhóm', nhom_dg: x.nhom_dg, tk152: x.tk152, tk621: x.tk621, nghiep_vu_bp: x.nghiep_vu_bp, kieu_gia: 'V', ten_gia: '', quan_ly_lo: false, con_dung: true, gia: 1, la_nhom: true, chua_xep: true }); return ma; };
  const moi = vt_moi.filter(r => !daCo.has(r.ma)).map(r => { const m = nhom.find(n => n.tk152 === r.tk152 && n.nganh === r.nganh); return { ma: r.ma, ma_sap: r.ma, hien: r.ma, ten: r.ten, dvt: r.dvt, bang_tien: false, nganh: r.nganh, nhanh: m?.nhanh ?? (r.tk152.startsWith('15201') ? 'Nguyên liệu' : 'Vật tư'), nhom_dg: m?.nhom_dg ?? '', tk152: r.tk152, tk621: m?.tk621 ?? '', nghiep_vu_bp: m?.nghiep_vu_bp ?? '', kieu_gia: 'V', ten_gia: '', quan_ly_lo: false, con_dung: true, gia: r.gia ?? 0, quy_doi: JSON.parse(r.quy_doi || '{}'), goc_nhom: '', vuong: 'chưa có nhóm', moi: true }; });
  const ma = [...vatTu.filter(x => !x.la_nhom), ...moi].map(x => { const lich = [{ tu: '', nhom: x.goc_nhom || xep(x) }]; for (const g of (gan.get(x.ma) ?? []).sort((a, b) => a.tu_ngay.localeCompare(b.tu_ngay) || a.id - b.id)) { if (!G.has(g.nhom)) continue; if (lich.at(-1).tu === g.tu_ngay) lich.pop(); lich.push({ tu: g.tu_ngay, nhom: g.nhom }); } const n = G.get(lich.at(-1).nhom) ?? chua.get(lich.at(-1).nhom); return { ...x, lich, nhom: n.ma, nhanh: n.nhanh, khoan_muc: n.khoan_muc }; });
  return [...ma, ...nhom, ...chua.values()];
}
/** Danh mục như ở một ngày: bỏ các lần đổi nhóm có hiệu lực sau ngày đó. */
export const vtNgay = (vatTu, ngay) => { const M = new Map(vatTu.map(x => [x.ma, x])); return vatTu.map(x => { if (!x.lich || x.lich.every(l => l.tu <= ngay)) return x; const lich = x.lich.filter(l => l.tu <= ngay), n = M.get(lich.at(-1).nhom); return { ...x, lich, nhom: n.ma, nhanh: n.nhanh, khoan_muc: n.khoan_muc }; }); };
/** Tra một mã ở một ngày. N: nhóm. he: 1 đơn vị của mã bằng mấy đơn vị của nhóm, null = không đổi được. be: nơi tính giá bình quân, mã không đổi được đơn vị thì tính giá riêng. slN: số lượng theo đơn vị nhóm. */
export function traVT(vatTu) {
  const M = new Map(vatTu.map(x => [x.ma, x])), N = (ma, ngay = '9999') => { const x = M.get(ma); if (!x?.lich) return x?.nhom || ma; let r = x.lich[0].nhom; for (const l of x.lich) if (l.tu <= ngay) r = l.nhom; return r; };
  const he = (ma, ngay) => { const x = M.get(ma), n = M.get(N(ma, ngay)); if (!x || !n || x.la_nhom || dvtGon(x.dvt) === dvtGon(n.dvt)) return 1; const q = Object.entries(x.quy_doi ?? {}).find(([d]) => dvtGon(d) === dvtGon(n.dvt))?.[1]; return q > 0 ? q : null; };
  const thieu = (ma, ngay) => he(ma, ngay) === null && !M.get(N(ma, ngay)).bang_tien;
  return { M, N, he, thieu, be: (ma, ngay) => he(ma, ngay) === null ? ma : N(ma, ngay), slN: (ma, ngay, sl, gt) => { if (M.get(N(ma, ngay))?.bang_tien) return gt; const h = he(ma, ngay); return h === null ? null : sl * h; },
    dm: (ma, ngay) => { const h = he(ma, ngay), g = M.get(N(ma, ngay))?.gia; return h ?? (g > 0 ? (M.get(ma).gia ?? 0) / g : 0); } };
}
/** Nhóm của một mã ở một ngày; mã lạ thì coi chính nó là một nhóm. */
export const nhomCua = vatTu => traVT(vatTu).N;
export const dsNhom = (vatTu, nganh) => vatTu.filter(x => x.la_nhom && !x.chua_xep && x.nganh === nganh && x.con_dung);
export const nhanVT = x => x.la_nhom ? x.ten : `${x.hien} – ${x.ten}`;
const gon = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().trim();
/** Tệp Excel ghi mã nhóm, tên nhóm hoặc mã vật tư đều nhận. */
export const layVT = (vatTu, nganh, s) => { const g = gon(s).replace(/[\s-]+/g, ''), k = y => y && gon(y).replace(/[\s-]+/g, '') === g, ds = vatTu.filter(x => x.nganh === nganh); return g ? ds.find(x => k(x.ma) || k(x.ma_sap)) ?? ds.find(x => x.la_nhom && !x.chua_xep && k(x.ten)) : undefined; };
export function timVatTu(ds, s, caNgung = () => false) {
  const g = gon(s); if (!g) return { loi: 'chưa chọn mã vật tư' };
  let k = ds.filter(x => [x.ma, x.ma_sap, x.ten, nhanVT(x)].some(y => y && gon(y) === g)); if (!k.length) k = ds.filter(x => gon(`${x.hien} ${x.ma} ${x.ten}`).includes(g));
  const dung = k.filter(x => x.con_dung || caNgung(x)); if (dung.length === 1) return { vt: dung[0] };
  return { loi: dung.length ? `có ${dung.length} mã giống "${s}", chọn rõ một mã` : k.length ? `mã ${k[0].hien} đã ngừng dùng` : `không có mã "${s}" trong danh mục` };
}
export function dienDong(p, x, ch) {
  const l = ch.loai_phieu[p.loai], tk = k => k === '152' ? x.tk152 : k === '621' ? x.tk621 : k === '331' ? ch.tk_phai_tra : '';
  return { tk_no: tk(l.no), tk_co: tk(l.co), nghiep_vu: p.bo_phan_cp ? (p.loai === 'XS' ? x.nghiep_vu_bp : '') : l.nghiep_vu };
}
