import { dungCay } from './cay-tai-khoan.js'; import { apNgay, ngayCuoiThang, thangCua } from './theo-ngay.js'; import { tinhKho } from './kho-152.js';
const cong = ds => ds.reduce((a, x) => x === null || x === undefined ? a : (a ?? 0) + x, null), vnd = d => d.split('-').reverse().slice(0, 2).join('/');
export const khoaDong = d => [d.tk, d.tk_con, d.nhanh, d.khoan_muc, d.nhom].map(x => x ?? '').join('|');
export const hanChot = (nam, thang, cc) => { const d = new Date(Date.UTC(nam, thang, cc.han_ngay)); return d.toISOString().slice(0, 10); };
export function dongChot(v, cc) {
  const bps = [...new Set(v.la.map(d => d.bo_phan))], r = new Map(), chu = tk => (cc.bo_phan.find(b => b.tk.includes(tk)) ?? cc.bo_phan.at(-1)).ma;
  const them = (d, bp, kiem = false) => { const o = { tk: d.tk, tk_con: d.tk_con ?? '', nhanh: d.nhanh ?? '', khoan_muc: d.khoan_muc, nhom: d.nhom ?? '' }, k = (kiem ? 'KIEM|' : '') + khoaDong(o); if (!r.has(k)) r.set(k, { ...o, khoa: k, kiem, chu: chu(d.tk), bps: [] }); const x = r.get(k); if (!x.bps.includes(bp)) x.bps.push(bp); };
  for (const d of v.la) if (d.tk !== 'SL') them(d, d.bo_phan);
  for (const d of cc.dong_them) for (const bp of bps) them(d, bp);
  const ds = [...r.values()].sort((a, b) => a.tk.localeCompare(b.tk)); r.clear();
  for (const d of cc.dong_kiem) for (const bp of bps) them(d, bp, true);
  return [...ds, ...r.values()];
}
export function tinhChot({ v, dl, thang, ch, cc, cauHinh, vatTu }) {
  const k = thang - 1, cuoi = ngayCuoiThang(cauHinh.nam, thang), cua = x => x.don_vi === v.ma, kyNay = x => cua(x) && x.thang === thang;
  const uoc = apNgay({ [v.ma]: v }, { ...dl, chot: (dl.chot ?? []).filter(c => !kyNay(c)) }, cuoi, ch, vatTu)[v.ma], tam = uoc.tam ?? null;
  const so = new Map(dl.so_kt.filter(kyNay).map(x => [`${x.khoa}#${x.bo_phan}`, x.gia_tri])), lay = (d, bp) => so.get(`${d.khoa}#${bp}`) ?? null, dong = dongChot(v, cc), bps = [...new Set(v.la.map(d => d.bo_phan))];
  const la = dong.filter(d => !d.kiem).flatMap(d => d.bps.map(bo_phan => ({ don_vi: v.ten, tk: d.tk, tk_con: d.tk_con, nhanh: d.nhanh, khoan_muc: d.khoan_muc, nhom: d.nhom, bo_phan, gia_tri: lay(d, bo_phan) })));
  const cay = dungCay(la.map(d => ({ ...d, kh: null, th: Array(12).fill(null).with(k, d.gia_tri) })), cauHinh, { thang }), cayUoc = dungCay(uoc.la, cauHinh, { thang });
  const tongKT = tk => cong(la.filter(d => d.tk === tk).map(d => d.gia_tri)), tongUoc = tk => cong(uoc.la.filter(d => d.tk === tk).map(d => d.th[k])), kiemSoat = tk => cong(dong.filter(d => d.kiem && d.tk === tk).flatMap(d => d.bps.map(b => lay(d, b))));
  const kho = tinhKho({ tonDau: dl.ton_dau.filter(cua), phieu: dl.phieu.filter(p => cua(p) && p.ngay <= cuoi), vatTu, den: cuoi }), tonBP = b => Object.entries(kho.ton).filter(([m]) => m.startsWith(b + '|')).reduce((a, [, x]) => a + x.gt, 0);
  const cap = { '511': () => [tongKT('511'), tongUoc('511')], '621': () => [tongKT('621'), tongUoc('621')], '152': () => [kiemSoat('152'), bps.reduce((a, b) => a + tonBP(b), 0)], '632': () => [kiemSoat('632'), cay.tim['632'].thang], '421': () => [kiemSoat('421'), cay.tim.LN.thang] };
  const chuaXep = new Set(kho.dong.filter(d => d.nhom.startsWith('CHUA-XEP.') && d.loai !== 'CN' && thangCua(d.ngay) === thang).map(d => d.ma_vt));
  const kiem = cc.doi_chieu.map(q => {
    if (q.ma === 'chua_xep') return { ...q, dem: true, so_sach: null, so_doi: null, chenh: null, dat: !chuaXep.size, chu_thich: chuaXep.size ? `${chuaXep.size} mã có phát sinh trong tháng mà chưa xếp nhóm` : 'Đủ' };
    if (q.ma === 'du_ngay') { const loi = !tam?.soNgay ? 'Chưa có số ngày nào' : [tam.thieuNgay.length && `Thiếu số ngày ${tam.thieuNgay.map(vnd).join(', ')}`, tam.thieuXuat.length && `chưa có phiếu xuất ngày ${tam.thieuXuat.map(vnd).join(', ')}`].filter(Boolean).join('; '); return { ...q, dem: true, so_sach: null, so_doi: null, chenh: null, dat: !loi, chu_thich: loi || 'Đủ' }; }
    const [a, b] = cap[q.ma](), chenh = a === null || b === null ? null : a - b; return { ...q, so_sach: a, so_doi: b, chenh, dat: chenh !== null && Math.abs(chenh) <= Math.max(cc.lam_tron, Math.abs(b) * q.lech), chu_thich: chenh === null ? 'Chưa đủ số để so' : '' };
  });
  const tron = x => x === null ? null : Math.round(x), o = d => d.bps.map(b => [d.khoa, b, tron(lay(d, b))]);
  const xacNhan = cc.bo_phan.map(b => { const phan = dong.filter(d => d.chu === b.ma), dau = JSON.stringify([phan.flatMap(o), kiem.filter(q => q.chu === b.ma && !(q.ma === 'chua_xep' && q.dat)).map(q => [q.ma, tron(q.so_doi), q.dem ? q.chu_thich : ''])]), x = dl.xac_nhan.find(y => kyNay(y) && y.bo_phan === b.ma); return { ma: b.ma, ten: b.ten, tk: b.tk, thieu: phan.flatMap(o).filter(y => y[2] === null).length, dau, nguoi: x?.nguoi ?? '', luc: x?.luc ?? '', con: !!x && x.dau === dau, het: !!x && x.dau !== dau }; });
  const thieu = xacNhan.reduce((a, b) => a + b.thieu, 0), chan = [], truoc = [];
  for (let t = thangCua(ch.mo_tu); cc.theo_thu_tu && t < thang; t++) if (!(dl.chot ?? []).some(c => cua(c) && c.thang === t)) truoc.push(t);
  if (truoc.length) chan.push(`Chưa chốt tháng ${truoc.join(', ')}.`); if (thieu) chan.push(`Còn ${thieu} ô chưa có số Kế toán.`);
  else for (const q of kiem) if (!q.dat && q.xu_ly === 'chan') chan.push(`${q.ten}: đang lệch, phải sửa cho khớp.`);
  const tamCho = (dl.cho_duyet ?? []).filter(c => cua(c) && c.trang_thai === 'cho' && thangCua(c.ngay) === thang).length; if (tamCho) chan.push(`Còn ${tamCho} phiếu ở bảng tạm chờ người quản trị xác nhận.`);
  const cho = xacNhan.filter(b => !b.con); if (cho.length) chan.push(`Chờ xác nhận: ${cho.map(b => b.ten + (b.het ? ' (số đã đổi, xác nhận lại)' : '')).join(', ')}.`);
  const soSanh = ['511', '521', '515', '711', '621', '622', '627', 'CL', '635', '641', '642', '811', '821', 'LN'].map(m => ({ ma: m, tk: m === 'CL' ? '632' : cay.tim[m].tk, ten: cay.tim[m].ten, uoc: cayUoc.tim[m].thang, that: cay.tim[m].thang })).filter(x => x.uoc !== null || x.that !== null);
  return { thang, tam, uoc, dong, bps, lay, la, kiem, xacNhan, chan, thieu, canLyDo: kiem.filter(q => !q.dat && q.xu_ly === 'ly_do').map(q => q.ten), soSanh, tonBP, dauSo: JSON.stringify(dong.flatMap(o)), dau: JSON.stringify([xacNhan.map(b => b.dau), kiem.map(q => q.dat)]) };
}
export function soKTMau(T, cauHinh, heSo621 = 1.012) {
  const hs = { '621': heSo621, '622': 1.06, '627': .97, '635': 1.03, '642': .95 }, ra = [], them = (d, bo_phan, x) => ra.push({ khoa: d.khoa, bo_phan, gia_tri: Math.round(x) }), i = T.thang - 1;
  for (const bp of T.bps) {
    const la = T.uoc.la.filter(d => d.bo_phan === bp), co = T.dong.filter(d => !d.kiem && d.bps.includes(bp)), t511 = cong(la.filter(d => d.tk === '511').map(d => d.th[i])) ?? 0, kh = d => la.find(x => khoaDong(x) === d.khoa), ds511 = co.filter(d => d.tk === '511'), tKH = ds511.reduce((a, d) => a + (kh(d)?.kh ?? 0), 0), dat = []; let con = Math.round(t511), t621 = 0, u621 = 0;
    for (const d of co) { const x = kh(d); let g; if (d.tk === '511') { g = d === ds511.at(-1) ? con : Math.round(t511 * x.kh / tKH); con -= g; } else if (d.tk === '632') g = 0; else { const u = x?.th[i] ?? (x?.kh ?? 0) / 12; g = Math.round(u * (hs[d.tk] ?? 1)); if (d.tk === '621') { t621 += g; u621 += u; } } them(d, bp, g); dat.push({ ...d, bo_phan: bp, kh: null, th: Array(12).fill(null).with(i, g) }); }
    const c = dungCay(dat, cauHinh, { thang: i + 1 }).tim, ks = { '152': T.tonBP(bp) + u621 - t621, '632': c['632'].thang, '421': c.LN.thang };
    for (const d of T.dong) if (d.kiem) them(d, bp, ks[d.tk]);
  }
  return ra;
}
