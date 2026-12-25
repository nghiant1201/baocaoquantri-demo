const so = v => typeof v === 'number' && isFinite(v) ? v : null;
const cong = ds => ds.reduce((a, b) => b === null ? a : (a ?? 0) + b, null);
export function docChiTiet(bang, nam) {
  const d = (bang ?? []).findIndex(r => r?.some(x => String(x).trim() === 'TK') && r.some(x => String(x).trim() === 'T1'));
  if (d < 0) throw new Error('Không thấy dòng tiêu đề có cột TK và T1 trong sheet Nhập chi tiết.');
  const ten = bang[d].map(x => String(x ?? '').replace(/\s+/g, ' ').trim()), cot = t => { const i = ten.findIndex(x => x.startsWith(t)); if (i < 0) throw new Error(`Thiếu cột ${t}.`); return i; }, chu = v => String(v ?? '').trim();
  const c = { dv: cot('Đơn vị'), tk: ten.indexOf('TK'), con: cot('TK con'), nhanh: cot('Nhánh'), km: cot('Khoản mục'), bp: cot('Bộ phận'), nhom: cot('Nhóm hàng'), kh: cot('Kế hoạch'), t: ten.indexOf('T1') };
  const namTep = ten[c.kh].match(/20\d\d/)?.[0]; if (nam && namTep && +namTep !== nam) throw new Error(`Tệp là số năm ${namTep}, đang xem năm ${nam}.`);
  const ds = bang.slice(d + 1).filter(r => chu(r?.[c.tk])).map((r, i) => {
    const th = [...Array(12)].map((_, k) => { const v = r[c.t + k]; if (v !== undefined && v !== null && v !== '' && so(v) === null) throw new Error(`Dòng dữ liệu ${i + 1}, tháng ${k + 1}: "${v}" không phải số.`); return so(v); });
    return { don_vi: chu(r[c.dv]), tk: chu(r[c.tk]), tk_con: chu(r[c.con]), nhanh: chu(r[c.nhanh]), khoan_muc: chu(r[c.km]), bo_phan: chu(r[c.bp]), nhom: chu(r[c.nhom]), kh: so(r[c.kh]), th };
  });
  if (!ds.length) throw new Error('Sheet Nhập chi tiết không có dòng nào.');
  return ds;
}

export const ma152 = (d, cauHinh) => String(d.tk_con).split(',').map(x => cauHinh.tk152_tu_621?.[x.trim()]).find(Boolean) ?? '';

export function dungCay(la, cauHinh, { thang = 12, boPhan = '' } = {}) {
  const ds = la.filter(d => !boPhan || d.bo_phan === boPhan), dung = new Set();
  const tong = x => ({ kh: cong(x.map(d => d.kh)), thang: cong(x.map(d => d.th[thang - 1])), luyKe: cong(x.map(d => cong(d.th.slice(0, thang)))), tungThang: [...Array(12)].map((_, i) => cong(x.map(d => d.th[i]))) });
  const nut = (n, cap) => {
    let con;
    if (n.con) con = n.con.map(x => nut(x, cap + 1));
    else {
      const x = ds.filter(d => d.tk === n.tk && (n.nhanh ? d.nhanh === n.nhanh : n.ma !== '632')); x.forEach(d => dung.add(d));
      const nhom = new Map(); for (const d of x) { const k = d[n.theo] || '(chưa khai)'; if (!nhom.has(k)) nhom.set(k, []); nhom.get(k).push(d); }
      const laCon = (nhom, goc, cap) => [...nhom].map(([k, y]) => ({ ma: `${goc}|${k}`, tk: [...new Set(y.map(d => d.tk_con).filter(Boolean))].join(', '), ten: k, cap, con: [], ...tong(y) }));
      if (n.qua_152) { // 621 xuống từng đầu TK 152 trước, rồi mới tới khoản mục.
        const dau = new Map(); for (const [k, y] of nhom) for (const d of y) { const t = ma152(d, cauHinh); if (!dau.has(t)) dau.set(t, new Map()); const z = dau.get(t); if (!z.has(k)) z.set(k, []); z.get(k).push(d); }
        con = [...dau].sort(([a], [b]) => (a === '') - (b === '') || a.localeCompare(b)).map(([t, z]) => ({ ma: `${n.ma}|152|${t}`, tk: t || '152', tk152: t, ten: t ? cauHinh.tk152_ten[t] ?? t : 'Chờ Kế toán gắn mã 152', cap: cap + 1, con: laCon(z, `${n.ma}|152|${t}`, cap + 2), ...tong([...z.values()].flat()) }));
      } else con = laCon(nhom, n.ma, cap + 1);
    }
    const g = f => cong(con.map(x => f(x) === null ? null : (x.dau ?? 1) * f(x)));
    return { ma: n.ma, tk: n.tk, ten: n.ten, dau: n.dau ?? 1, cap, con, ...(n.an_khi_trong && !con.length ? { an: true } : {}), kh: g(x => x.kh), thang: g(x => x.thang), luyKe: g(x => x.luyKe), tungThang: [...Array(12)].map((_, i) => g(x => x.tungThang[i])) };
  };
  const cay = cauHinh.cay.map(n => nut(n, 0)), tim = {}; (function di(x) { for (const n of x) { tim[n.ma] = n; di(n.con); } })(cay);
  const tru = f => { const a = f(tim[cauHinh.thu_nhap]), b = f(tim[cauHinh.chi_phi]); return a === null && b === null ? null : (a ?? 0) - (b ?? 0); };
  const loiNhuan = { ma: 'LN', tk: '421', ten: 'Lợi nhuận', cap: 0, con: [], kh: tru(x => x.kh), thang: tru(x => x.thang), luyKe: tru(x => x.luyKe), tungThang: [...Array(12)].map((_, i) => tru(x => x.tungThang[i])) };
  const boSot = ds.filter(d => d.tk !== 'SL' && !dung.has(d));
  return { cay: [...cay, loiNhuan], tim: { ...tim, LN: loiNhuan }, boSot };
}
export function diemGiaiTrinh({ tim }, cauHinh) {
  const dt = tim[cauHinh.doanh_thu]; if (!dt.kh || !dt.luyKe) return [];
  return Object.entries(cauHinh.giai_trinh).map(([ma, nganh]) => { const n = tim[ma]; if (!n?.kh || n.luyKe === null) return null;
    const kh = n.kh / dt.kh, th = n.luyKe / dt.luyKe, lech = th / kh - 1; return { ma, tk: n.tk, ten: n.ten, nganh, kh, th, lech, anhHuong: (kh - th) * dt.luyKe, muc: lech > cauHinh.nguong_lech ? 'vuot' : lech < -cauHinh.nguong_lech ? 'thap' : 'trong' };
  }).filter(Boolean).sort((a, b) => a.anhHuong - b.anhHuong);
}
