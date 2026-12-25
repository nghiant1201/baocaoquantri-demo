import { chuanHD } from './chung-tu.js';
const giai = s => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>|&(#x?[0-9a-f]+|lt|gt|quot|apos|amp);/gi, (_, c, e) => c ?? (e[0] === '#' ? String.fromCodePoint(/^#x/i.test(e) ? parseInt(e.slice(2), 16) : +e.slice(1)) : { lt: '<', gt: '>', quot: '"', apos: "'", amp: '&' }[e.toLowerCase()]));
function cay(s) {
  if (/<!DOCTYPE|<!ENTITY/i.test(s)) throw new Error('Tệp XML có phần khai báo lạ, không nhận.');
  const goc = { ten: '', con: [], chu: '' }, chong = [goc]; let cuoi = 0; const re = /<!\[CDATA\[[\s\S]*?\]\]>|<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<(\/?)([\w:.-]+)((?:"[^"]*"|'[^']*'|[^>"'])*)>/g;
  for (let m; (m = re.exec(s));) { if (!m[2]) continue; const t = m[2].split(':').at(-1), o = chong.at(-1); if (m[1]) { if (o.ten !== t) throw new Error('Tệp XML bị hỏng.'); o.chu = o.con.length ? '' : giai(s.slice(o.tu, m.index)).trim(); chong.pop(); } else { const n = { ten: t, con: [], chu: '', tu: re.lastIndex }; o.con.push(n); if (!/\/\s*$/.test(m[3])) chong.push(n); } }
  if (chong.length !== 1 || !goc.con.length) throw new Error('Tệp XML bị hỏng.'); return goc;
}
const tim = (n, t) => { for (const c of n?.con ?? []) { if (c.ten === t) return c; const x = tim(c, t); if (x) return x; } return null; }, con = (n, t) => n?.con.find(c => c.ten === t)?.chu ?? '';
const so = (s, ten, batBuoc = true) => { if (s === '' && !batBuoc) return null; const x = Number(s); if (s === '' || !isFinite(x)) throw new Error(`Hóa đơn thiếu hoặc sai "${ten}".`); return x; };
export function docHoaDon(chu, dungSai) {
  const g = tim(cay(chu.replace(/^\uFEFF/, '')), 'DLHDon'); if (!g) throw new Error('Không phải tệp XML hóa đơn điện tử (thiếu phần dữ liệu hóa đơn).');
  const c = g.con.find(x => x.ten === 'TTChung'), n = g.con.find(x => x.ten === 'NDHDon'), ban = tim(n, 'NBan'), mua = tim(n, 'NMua'), t = tim(n, 'TToan'); if (!c || !n || !ban || !mua || !t) throw new Error('Hóa đơn thiếu phần thông tin chung, người bán, người mua hoặc tổng tiền.');
  const lq = tim(c, 'TTHDLQuan'); if (lq?.con.length) throw new Error('Đây là hóa đơn thay thế hoặc điều chỉnh, chưa đọc tự động được. Hãy xử lý bằng tay.');
  const te = con(c, 'DVTTe') || 'VND'; if (te !== 'VND') throw new Error(`Hóa đơn bằng ${te}, hiện chỉ nhận hóa đơn VND.`);
  const kh = con(c, 'KHHDon'), sh = con(c, 'SHDon'), ngay = con(c, 'NLap').slice(0, 10); if (!kh || !sh) throw new Error('Hóa đơn thiếu ký hiệu hoặc số.'); if (!/^\d{4}-\d{2}-\d{2}$/.test(ngay)) throw new Error('Hóa đơn thiếu ngày lập.');
  const dong = (tim(n, 'DSHHDVu')?.con ?? []).filter(x => x.ten === 'HHDVu' && con(x, 'TChat') !== '4').map(x => { const ck = con(x, 'TChat') === '3', tt = so(con(x, 'ThTien'), 'thành tiền', con(x, 'TChat') !== '2') ?? 0, ts = con(x, 'TSuat'), p = /^\d+(\.\d+)?%?$/.test(ts) ? parseFloat(ts) : 0; return { ten_hang: con(x, 'THHDVu') || 'Không ghi tên', dvt: con(x, 'DVTinh'), so_luong: so(con(x, 'SLuong'), 'số lượng', false) ?? 1, don_gia: so(con(x, 'DGia'), 'đơn giá', false) ?? Math.abs(tt), tien: ck ? -Math.abs(tt) : tt, thue_suat: p }; });
  if (!dong.length) throw new Error('Hóa đơn không có dòng hàng nào.');
  const tong = so(con(t, 'TgTTTBSo'), 'tổng tiền thanh toán'), thue = so(con(t, 'TgTThue'), 'tiền thuế', false) ?? 0, tien = so(con(t, 'TgTCThue'), 'tiền chưa thuế', false) ?? tong - thue, cong = dong.reduce((a, d) => a + d.tien, 0), vn = x => Math.round(x).toLocaleString('vi-VN');
  if (Math.abs(cong - tien) > dungSai) throw new Error(`Cộng các dòng hàng được ${vn(cong)}, hóa đơn ghi ${vn(tien)} đồng.`); if (Math.abs(tien + thue - tong) > dungSai) throw new Error(`Tiền hàng cộng thuế được ${vn(tien + thue)}, tổng thanh toán ghi ${vn(tong)} đồng.`);
  const ben = x => ({ ten: con(x, 'Ten') || con(x, 'HVTNMHang'), mst: con(x, 'MST').replace(/\s/g, '') });
  return { so_hd: chuanHD(`${kh}-${sh}`), ngay_hd: ngay, ban: ben(ban), mua: ben(mua), dong, tien, thue, tong };
}
