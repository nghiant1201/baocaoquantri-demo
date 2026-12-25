import { moKho, LoiNhap } from '../dich-vu/kho-ngay.js'; import { taoKhoMau } from '../loi/cay-mau.js'; import { taoNgayMau } from '../loi/ngay-mau.js'; import { gopVatTu } from '../loi/danh-muc-vt.js';
const goc = window.fetch.bind(window), doc = f => goc(`../cau-hinh/${f}.json`).then(r => r.json());
const san = Promise.all(['theo-ngay', 'vat-tu', 'danh-muc-kho', 'danh-muc', 'chot-ky', 'cay-tai-khoan'].map(doc)).then(([ch, vt, dmKho, dm, cc, cauHinh]) => { const vatTu = gopVatTu(vt), kho = taoKhoMau(dm); return moKho('demo', { ch, vatTu, dmKho, kho, mau: taoNgayMau(kho, vatTu, ch, dmKho), mauDu: () => taoNgayMau(kho, vatTu, ch, dmKho, '2027-10-31'), cc, cauHinh }); });
const viec = { 'so-ngay': 'ghiSo', phieu: 'ghiPhieu', 'huy-phieu': 'huyPhieu', 'khoi-phuc': 'khoiPhuc', 'so-ke-toan': 'ghiSoKT', 'xac-nhan': 'xacNhan', 'chot-ky': 'chotKy', 'mo-lai': 'moLai', 'thu-chot': 'napThuChot' };
const tra = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json' } });
window.fetch = async (u, o) => {
  if (!String(u).startsWith('../api/')) return goc(u, o); const [t, q] = String(u).slice(7).split('?');
  try { const K = await san; if (t === 'ngay') return tra(K.tatCa()); if (t === 'lich-su') return tra(K.lichSu(new URLSearchParams(q).get('don_vi') ?? '')); return Object.hasOwn(viec, t) ? tra(K[viec[t]](JSON.parse(o.body))) : tra({ loi: 'Không có.' }, 404); }
  catch (e) { if (e instanceof LoiNhap) return tra({ loi: e.message }, 400); console.error(e); return tra({ loi: 'Bản demo gặp lỗi, số chưa được lưu.' }, 500); }
};
