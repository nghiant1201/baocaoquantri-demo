export function gopVatTu({ vat_tu, nhom_dinh_gia, kieu_gia, nhom_vat_tu = [] }) {
  const nhom = new Map(nhom_vat_tu.map(n => [n.ma, n]));
  for (const x of vat_tu) if (nhom.size) { const n = nhom.get(x.nhom); if (!n) throw new Error(`Mã ${x.ma}: chưa khai nhóm vật tư ${x.nhom}.`); for (const c of ['nganh', 'dvt', 'nhanh', 'khoan_muc', 'nhom_dg']) if (x[c] !== n[c]) throw new Error(`Mã ${x.ma} và nhóm ${n.ten} khác nhau ở ${c}.`); }
  return [...vat_tu, ...nhom_vat_tu.map(n => ({ ...n, nhom: n.ma, la_nhom: true, quan_ly_lo: false, kieu_gia: 'V' }))].map(x => { const n = nhom_dinh_gia[x.nhom_dg]; if (x.nhom_dg && !n) throw new Error(`Mã ${x.ma}: chưa khai nhóm định giá ${x.nhom_dg}.`); return { ...x, hien: x.ma_sap || x.ma, tk152: n?.tk152 ?? '', tk621: n?.tk621 ?? '', nghiep_vu_bp: n?.nghiep_vu_bp ?? '', ten_gia: kieu_gia[x.kieu_gia] ?? '', bang_tien: x.dvt === 'đồng' }; });
}
/** Nhóm của một mã; mã lạ thì coi chính nó là một nhóm. */
export const nhomCua = vatTu => { const m = new Map(vatTu.map(x => [x.ma, x.nhom || x.ma])); return ma => m.get(ma) ?? ma; };
export const dsNhom = (vatTu, nganh) => vatTu.filter(x => x.la_nhom && x.nganh === nganh && x.con_dung);
export const nhanVT = x => x.la_nhom ? x.ten : `${x.hien} – ${x.ten}`;
const gon = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().trim();
/** Tệp Excel ghi mã nhóm, tên nhóm hoặc mã vật tư đều nhận. */
export const layVT = (vatTu, nganh, s) => { const g = gon(s).replace(/[\s-]+/g, ''), k = y => y && gon(y).replace(/[\s-]+/g, '') === g, ds = vatTu.filter(x => x.nganh === nganh); return g ? ds.find(x => k(x.ma) || k(x.ma_sap)) ?? ds.find(x => x.la_nhom && k(x.ten)) : undefined; };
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
