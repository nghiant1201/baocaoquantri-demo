export function gopVatTu({ vat_tu, nhom_dinh_gia, kieu_gia }) {
  return vat_tu.map(x => { const n = nhom_dinh_gia[x.nhom_dg]; if (x.nhom_dg && !n) throw new Error(`Mã ${x.ma}: chưa khai nhóm định giá ${x.nhom_dg}.`); return { ...x, hien: x.ma_sap || x.ma, tk152: n?.tk152 ?? '', tk621: n?.tk621 ?? '', nghiep_vu_bp: n?.nghiep_vu_bp ?? '', ten_gia: kieu_gia[x.kieu_gia] ?? '' }; });
}
export const nhanVT = x => `${x.hien} – ${x.ten}`;
const gon = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().trim();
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
