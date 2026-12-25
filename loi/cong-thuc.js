export const HAM = { TONG: 'TỔNG', CUNGKY: 'CÙNG KỲ', KEHOACH: 'KẾ HOẠCH', LUYKE: 'LŨY KẾ' };
const boDau = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toUpperCase(), gon = s => s.trim().toLowerCase().replace(/\s+/g, ' ');
export class LoiCongThuc extends Error {}
const hong = t => { throw new LoiCongThuc(t); };
/** Cây công thức; ds là các chỉ tiêu, tìm theo mã hoặc tên. */
export function docCongThuc(chu, ds) {
  if (chu.length > 500) hong('Công thức dài quá 500 ký tự.');
  const t = []; let i = 0;
  while (i < chu.length) {
    const c = chu[i], con = chu.slice(i); let m;
    if (/\s/.test(c)) i++;
    else if (c === '[') { const k = chu.indexOf(']', i); if (k < 0) hong('Thiếu dấu ] sau tên chỉ tiêu.'); const ten = chu.slice(i + 1, k), x = ds.find(d => d.ma === ten.trim()) ?? ds.find(d => gon(d.ten ?? '') === gon(ten)); if (!x) hong(`Không có chỉ tiêu "${ten.trim()}".`); t.push({ l: 'ct', ma: x.ma }); i = k + 1; }
    else if ((m = /^\d[\d.,]*/.exec(con))) { const s = m[0]; let v; if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) v = +s.replace(/\./g, '').replace(',', '.'); else if (/^\d+(,\d+)?$/.test(s)) v = +s.replace(',', '.'); else hong(`Số "${s}" viết chưa rõ. Dấu phẩy là phần lẻ, dấu chấm là hàng nghìn, ví dụ 1.000 hoặc 0,5.`); t.push({ l: 'so', v }); i += s.length; }
    else if ('+-*/×÷()%:−–'.includes(c)) { t.push({ l: { '×': '*', '÷': '/', ':': '/', '−': '-', '–': '-' }[c] ?? c }); i++; }
    else if ((m = /^[\p{L}\p{M}]+(?:\s+[\p{L}\p{M}]+)*/u.exec(con))) { const h = boDau(m[0]).replace(/\s/g, ''); if (!Object.hasOwn(HAM, h)) hong(`Không hiểu "${m[0]}". Tên chỉ tiêu phải đặt trong ngoặc vuông, ví dụ [Doanh thu].`); t.push({ l: 'ham', h }); i += m[0].length; }
    else hong(`Không dùng được ký tự "${c}".`);
  }
  if (!t.length) hong('Chưa có công thức.');
  let p = 0, sau = 0; const la = l => t[p]?.l === l, TEN = { ct: 'tên chỉ tiêu', so: 'số', ham: 'hàm' };
  const cong = () => { let a = nhan(); while (la('+') || la('-')) { const l = t[p++].l; a = { l, a, b: nhan() }; } return a; };
  const nhan = () => { let a = dau(); while (la('*') || la('/')) { const l = t[p++].l; a = { l, a, b: dau() }; } return a; };
  const dau = () => { if (la('-') || la('+')) { const am = t[p++].l === '-', a = dau(); return am ? { l: 'am', a } : a; } let a = goc(); while (la('%')) { p++; a = { l: '%', a }; } return a; };
  const goc = () => {
    if (++sau > 200) hong('Công thức quá dài.'); const x = t[p++]; if (!x) hong('Công thức chưa viết xong.');
    if (x.l === 'so' || x.l === 'ct') return x;
    if (x.l === '(') { const a = cong(); if (!la(')')) hong('Thiếu dấu đóng ngoặc ).'); p++; return a; }
    if (x.l === 'ham') { if (!la('(')) hong(`Sau ${HAM[x.h]} phải có ngoặc, ví dụ ${HAM[x.h]}([Doanh thu]).`); p++; const a = t[p++]; if (a?.l !== 'ct' || !la(')')) hong(`${HAM[x.h]} chỉ nhận một chỉ tiêu, ví dụ ${HAM[x.h]}([Doanh thu]).`); p++; return { l: 'ham', h: x.h, ma: a.ma }; }
    return hong(`Dấu ${x.l} đặt sai chỗ.`);
  };
  const cay = cong(); if (p < t.length) hong(`Thiếu phép tính trước ${TEN[t[p].l] ?? `dấu ${t[p].l}`} thứ ${p + 1}.`); return cay;
}
const di = (c, f) => { f(c); if (c.a) di(c.a, f); if (c.b) di(c.b, f); };
/** Các chỉ tiêu và hàm công thức dùng tới. */
export const phanCua = cay => { const ra = []; di(cay, x => { if (x.l === 'ct') ra.push({ ma: x.ma, h: '' }); if (x.l === 'ham') ra.push({ ma: x.ma, h: x.h }); }); return ra.filter((x, i) => ra.findIndex(y => y.ma === x.ma && y.h === x.h) === i); };
/** Ghi công thức theo mã để đổi tên chỉ tiêu không làm hỏng, và ngược lại ghi theo tên để người đọc. */
export const doiTen = (chu, ds, sang) => chu.replace(/\[([^\]]*)\]/g, (g, ten) => { const x = ds.find(d => d.ma === ten.trim()) ?? ds.find(d => gon(d.ten ?? '') === gon(ten)); return x ? `[${x[sang]}]` : g; });
/** Thiếu số hoặc chia cho 0 thì để trống. lay(ma, hàm) trả về giá trị một chỉ tiêu. */
export function tinhCay(c, lay) {
  const T = x => { if (x.l === 'so') return x.v; if (x.l === 'ct') return lay(x.ma, ''); if (x.l === 'ham') return lay(x.ma, x.h); const a = T(x.a); if (a === null || a === undefined) return null; if (x.l === 'am') return -a; if (x.l === '%') return a / 100; const b = T(x.b); if (b === null || b === undefined) return null; if (x.l === '+') return a + b; if (x.l === '-') return a - b; if (x.l === '*') return a * b; return b ? a / b : null; };
  const v = T(c); return v === null || !Number.isFinite(v) ? null : v;
}
const gop = (a, b, k) => { const r = { ...a }; for (const [m, n] of Object.entries(b)) { r[m] = (r[m] ?? 0) + k * n; if (!r[m]) delete r[m]; } return r; }, giong = (a, b) => JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort());
/** dvCua(ma) trả về đơn vị dạng { 'triệu đồng': 1, 'm³': -1 }. Cộng trừ khác đơn vị thì báo lỗi. */
export function donViCay(c, dvCua, viet = vietDonVi) {
  const D = x => { if (x.l === 'so') return null; if (x.l === 'ct' || x.l === 'ham') return dvCua(x.ma); if (x.l === 'am' || x.l === '%') return D(x.a); const a = D(x.a), b = D(x.b); if (x.l === '+' || x.l === '-') { if (a && b && !giong(a, b)) hong(`Không ${x.l === '+' ? 'cộng' : 'trừ'} được ${viet(a) || 'tỷ lệ'} với ${viet(b) || 'tỷ lệ'}, khác đơn vị tính.`); return a ?? b; } return a || b ? gop(a ?? {}, b ?? {}, x.l === '*' ? 1 : -1) : null; };
  return D(c) ?? {};
}
export function vietDonVi(d) { const v = k => Object.entries(d).filter(([, n]) => n * k > 0).map(([m, n]) => m + (Math.abs(n) > 1 ? ` mũ ${Math.abs(n)}` : '')).join(' × '), t = v(1), m = v(-1); return !t && !m ? '' : m ? `${t || '1'}/${m}` : t; }
