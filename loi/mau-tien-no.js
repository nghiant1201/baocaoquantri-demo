import { taoXlsx, KIEU, soNgay } from './ghi-xlsx.js'; import { docNgay } from './nhap-lieu.js'; import { kiemBang } from './tien-cong-no.js';
const TT = 'Thông tin', vn = d => d.split('-').reverse().join('/');
export function tepTienNo(cn, v, ngay, so = {}) {
  const k = c => c.kieu.startsWith('Ngày') ? KIEU.ngay : c.kieu.startsWith('Số') ? KIEU.so : KIEU.chu, c1 = (v, k = 0) => [{ v, k }];
  const dau = { ten: TT, cot: [{ rong: 24 }, { rong: 90 }], dong: [c1(cn.tieu_de ?? 'MẪU NHẬP LIỆU CHUNG CHO MỌI NGÀNH', KIEU.tieuDe), [], [{ v: 'Mã đơn vị', k: KIEU.cot }, { v: v.ma, k: KIEU.chu }], [{ v: 'Tên đơn vị', k: KIEU.cot }, { v: v.ten, k: KIEU.chu }], ...(cn.tieu_de ? [] : [[{ v: 'Ngày số liệu', k: KIEU.cot }, { v: vn(ngay), k: KIEU.chu }]]), [], ...(cn.huong_dan ? cn.huong_dan.map(x => c1(x)) : [ c1('Mỗi sheet là toàn bộ các khoản còn lại tại ngày số liệu, tính bằng đồng, không ghi triệu đồng.'), c1('Cột tiêu đề đậm màu là bắt buộc, cột nhạt màu có thể để trống. Không đổi tên cột, tên sheet.'), c1('Danh sách không có khoản nào thì để trống các dòng, vẫn giữ sheet. Xóa sheet nào thì danh sách đó không được cập nhật.')]), [], ...Object.values(cn.bang).map(b => [{ v: b.ten, k: KIEU.cot }, { v: b.mo_ta, k: KIEU.chu }])] };
  return taoXlsx([dau, ...Object.entries(cn.bang).map(([m, b]) => ({ ten: b.ten, khoa: 3, cot: b.cot.map(c => ({ rong: c.rong ?? 20, kieu: k(c) })), chon: b.cot.flatMap((c, i) => c.danh_muc ? [{ cot: i, tu: 4, ds: Object.keys(c.danh_muc) }] : []),
    dong: [b.cot.map((_, i) => ({ v: i ? '' : `${b.ten}, ${v.ten}${cn.tieu_de ? '' : b.nam ? `, năm ${ngay.slice(0, 4)}` : `, ngày ${vn(ngay)}`}`, k: KIEU.tieuDe })), b.cot.map((_, i) => ({ v: i ? '' : b.mo_ta, k: KIEU.ghiChu })), b.cot.map(c => ({ v: c.ten, k: c.bat_buoc ? KIEU.cotCan : KIEU.cot })), ...(so[m] ?? []).map(d => b.cot.map(c => ({ v: d[c.ma] === undefined ? '' : c.kieu.startsWith('Ngày') ? soNgay(d[c.ma]) : d[c.ma], k: k(c) })))] }))]);
}
/** w: kết quả docXlsx. Có một lỗi thì không nhận danh sách nào. */
export function docTepTienNo(cn, w, v, ngay) {
  const loi = [], bang = {}, bao = (sheet, noi_dung) => loi.push({ sheet, dong: '', cot: '', noi_dung }), tim = t => w[TT]?.find(r => String(r[0]).trim() === t)?.[1] ?? '';
  if (!w[TT]) bao(TT, 'Thiếu sheet này nên không biết tệp của đơn vị nào. Hãy dùng tệp mẫu tải từ đây.');
  else { const ma = String(tim('Mã đơn vị')).trim(), n = docNgay(tim('Ngày số liệu')); if (ma !== v.ma) bao(TT, `Tệp của đơn vị "${ma}", đang chọn ${v.ten} (${v.ma}).`); if (!cn.tieu_de && n !== ngay) bao(TT, `Tệp ghi ngày ${n ? vn(n) : 'không đúng'}, đang chọn ngày ${vn(ngay)}.`); }
  for (const [m, b] of Object.entries(cn.bang)) { if (!w[b.ten]) continue; const r = kiemBang(cn, m, w[b.ten], ngay); if (b.nam && !r.soDong && !r.loi.length) continue; loi.push(...r.loi.map(x => ({ sheet: b.ten, ...x }))); bang[m] = r.dong; }
  const la = Object.keys(w).filter(t => t !== TT && !Object.values(cn.bang).some(b => b.ten === t)); for (const t of la) bao(t, 'Sheet này không có trong mẫu.'); if (!Object.keys(bang).length) bao('', 'Tệp không có danh sách nào của mẫu.');
  return { bang: loi.length ? {} : bang, loi };
}
