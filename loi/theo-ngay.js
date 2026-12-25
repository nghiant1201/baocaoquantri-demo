import { dungCay } from './cay-tai-khoan.js'; import { dsDonVi } from './nhieu-don-vi.js'; import { tinhKho } from './kho-152.js';
const hai = n => String(n).padStart(2, '0');
export const thangCua = d => +d.slice(5, 7);
export const ngayCuoiThang = (nam, m) => `${nam}-${hai(m)}-${hai(new Date(Date.UTC(nam, m, 0)).getUTCDate())}`;
export function lichThang(nam, m, ch) {
  return [...Array(+ngayCuoiThang(nam, m).slice(8))].map((_, i) => { const ngay = `${nam}-${hai(m)}-${hai(i + 1)}`, thu = new Date(ngay + 'T00:00:00Z').getUTCDay(); return { ngay, thu, lam: !ch.nghi_thu.includes(thu) && !ch.ngay_le.includes(ngay.slice(5)) }; });
}
export function phanKeHoach(ngay, ch) {
  const m = thangCua(ngay), lam = lichThang(+ngay.slice(0, 4), m, ch).filter(d => d.lam), qua = lam.filter(d => d.ngay <= ngay).length, w = ch.trong_so_thang, tong = w.reduce((a, b) => a + b, 0);
  return { tongNgay: lam.length, daQua: qua, thang: w[m - 1] / tong, thangDen: w[m - 1] / tong * qua / lam.length, namDen: (w.slice(0, m - 1).reduce((a, b) => a + b, 0) + w[m - 1] * qua / lam.length) / tong };
}

/** Các ngày đã đủ số: mọi nhà máy có kế hoạch sản lượng đều đã nhập sản lượng (hoặc ghi không sản xuất). Đơn vị không sản xuất thì có phiếu bất kỳ là đủ. */
export function ngayDu(v, so, ch) {
  if (ch.khong_san_xuat?.includes(v.nganh)) return new Set(so.map(d => d.ngay)); const bps = [...new Set(v.la.filter(d => d.tk === 'SL' && d.kh).map(d => d.bo_phan))], r = new Map(); for (const d of so) if (!d.chi_phieu) { if (!r.has(d.ngay)) r.set(d.ngay, new Set()); r.get(d.ngay).add(d.bo_phan); } return new Set([...r].filter(([, x]) => bps.every(b => x.has(b))).map(([g]) => g));
}
export function apNgay(kho, dl, ngay, ch, vatTu) {
  const nam = +ngay.slice(0, 4), m = thangCua(ngay), ra = {};
  for (const v of Object.values(kho)) {
    const so = dl.so.filter(d => d.don_vi === v.ma && d.ngay <= ngay), phieu = dl.phieu.filter(p => p.don_vi === v.ma && p.ngay <= ngay && !p.huy), chot = (dl.chot ?? []).filter(c => c.don_vi === v.ma), kyChot = t => chot.find(c => c.thang === t);
    if (!so.length && !phieu.length && !chot.length || m < thangCua(ch.mo_tu)) { ra[v.ma] = v; continue; }
    const la = v.la.map(d => ({ ...d, th: [...d.th] })), dong = tinhKho({ tonDau: dl.ton_dau.filter(t => t.don_vi === v.ma), phieu, vatTu, den: ngay }).dong, vt = Object.fromEntries(vatTu.map(x => [x.ma, x])); let tam = null;
    const cong = (tim, moi, k, x) => { let d = la.find(tim); if (!d) la.push(d = { don_vi: v.ten, tk_con: '', nhanh: '', nhom: '', bo_phan: '', kh: null, th: Array(12).fill(null), ...moi }); d.th[k] = (d.th[k] ?? 0) + x; };
    for (let t = thangCua(ch.mo_tu); t <= m; t++) {
      for (const d of la) d.th[t - 1] = null;
      if (kyChot(t)) { for (const { gia_tri, don_vi, ...x } of kyChot(t).la) cong(d => ['tk', 'tk_con', 'nhanh', 'khoan_muc', 'nhom', 'bo_phan'].every(f => d[f] === x[f]), x, t - 1, gia_tri); continue; }
      const k = t - 1, dau = `${nam}-${hai(t)}-01`, den = t === m ? ngay : ngayCuoiThang(nam, t), trong = d => d.ngay >= dau && d.ngay <= den, sT = so.filter(trong), xT = dong.filter(trong), lam = lichThang(nam, t, ch).filter(d => d.lam), coSo = ngayDu(v, sT, ch), soNgay = lam.filter(d => coSo.has(d.ngay)).length;
      const lay = (ma, bp) => sT.filter(d => d.chi_tieu === ma && d.bo_phan === bp).reduce((a, d) => a + d.gia_tri, 0), khThang = d => d.kh * ch.trong_so_thang[k] / ch.trong_so_thang.reduce((a, b) => a + b, 0);
      if (sT.length) for (const bp of new Set(sT.map(d => d.bo_phan))) {
        const TEN = 'Theo ngày, chưa chia nhóm hàng'; cong(d => d.tk === '511' && d.bo_phan === bp && d.khoan_muc === TEN, { tk: '511', khoan_muc: TEN, nhom: TEN, bo_phan: bp }, k, lay('doanh_thu', bp));
        cong(d => d.tk === '641' && d.bo_phan === bp && d.khoan_muc === ch.khoan_muc_641_that, { tk: '641', khoan_muc: ch.khoan_muc_641_that, bo_phan: bp }, k, lay('xuat_hang', bp));
        const khSL = v.la.filter(d => d.tk === 'SL' && d.bo_phan === bp).reduce((a, d) => a + (d.kh ?? 0), 0);
        const khDT = v.la.filter(d => d.tk === '511' && d.bo_phan === bp).reduce((a, d) => a + (d.kh ?? 0), 0); for (const d of la) if (d.bo_phan === bp && d.kh && khDT && ch.theo_doanh_thu?.includes(d.nhanh)) d.th[k] = Math.round(d.kh / khDT * lay('doanh_thu', bp));
        for (const d of la) if (d.bo_phan === bp && d.kh && ch.theo_san_luong.includes(d.tk) && khSL) d.th[k] = d.kh / khSL * lay('san_luong', bp);
      }
      if (soNgay) for (const d of la) if (d.kh && ch.theo_ngay_ke_hoach.includes(d.tk) && !(d.tk === '641' && d.khoan_muc === ch.khoan_muc_641_that)) d.th[k] = khThang(d) * soNgay / lam.length;
      for (const x of xT) if (x.loai === 'XS' || x.loai === 'NL') { const q = vt[x.nhom] ?? vt[x.ma_vt]; cong(d => d.tk === '621' && d.bo_phan === x.bo_phan && d.nhanh === q.nhanh && d.khoan_muc === q.khoan_muc, { tk: '621', nhanh: q.nhanh, khoan_muc: q.khoan_muc, bo_phan: x.bo_phan }, k, x.loai === 'XS' ? x.gt : -x.gt); }
      const thieuNgay = lam.filter(d => d.ngay <= den && !coSo.has(d.ngay)).map(d => d.ngay), thieuXuat = [...coSo].filter(g => sT.some(d => d.ngay === g && d.chi_tieu === 'san_luong' && d.gia_tri > 0 && !phieu.some(p => p.loai === 'XS' && p.ngay === g && p.bo_phan === d.bo_phan))).sort();
      if (t === m) tam = { ngay, soNgay, tongNgay: lam.length, thieuNgay, thieuXuat };
    }
    const c = kyChot(m); ra[v.ma] = { ...v, la, tam, chot: c ? { lan: c.lan, nguoi: c.nguoi, luc: c.luc } : null };
  }
  return ra;
}
export function phanCoSo(v, cauHinh, ch, { thang, ngay = '' }) {
  const { tim } = dungCay(v.la, cauHinh, { thang }), thu = tim[cauHinh.thu_nhap].tungThang, chi = tim[cauHinh.chi_phi].tungThang, co = i => thu[i] !== null || chi[i] !== null, w = ch.trong_so_thang, tong = w.reduce((a, b) => a + b, 0), ds = [...Array(thang)].map((_, i) => i), cuoi = thang - 1;
  const caThang = co(cuoi) ? w[cuoi] / tong : 0, den = !co(cuoi) ? 0 : ngay && !v.chot ? phanKeHoach(ngay, ch).thangDen : caThang;
  return { nam: ds.slice(0, cuoi).filter(co).reduce((a, i) => a + w[i] / tong, 0) + den, thang: den, caThang, thieu: ds.filter(i => !co(i)).map(i => i + 1) };
}
export function keHoachCungKy(dv, cauHinh, ch, { thang, ngay = '', boPhan = '' }) {
  const co = dv.filter(v => v.la).map(v => ({ v, p: phanCoSo(v, cauHinh, ch, { thang, ngay }), tim: dungCay(v.la, cauHinh, { thang, boPhan }).tim }));
  return { cua: ma => co.reduce((a, x) => x.tim[ma].kh === null ? a : (a ?? 0) + x.tim[ma].kh * x.p.nam, null), chuaGom: co.filter(x => x.p.thieu.length).map(x => ({ ma: x.v.ma, ten: x.v.ten, thang: x.p.thieu })) };
}
export const thieuTonDoDang = (dv, cauHinh, thang) => dv.filter(v => v.la).filter(v => { const { tim } = dungCay(v.la, cauHinh, { thang }); return tim[cauHinh.chi_phi].tungThang.slice(0, thang).some((x, i) => x !== null && (tim[cauHinh.chenh_lech_ton]?.tungThang[i] ?? null) === null); }).map(v => v.ten);
export function ketQuaThang(khoNgay, dm, cauHinh, ch, { nganh = '', donVi = '', boPhan = '', ngay }) {
  const p = phanKeHoach(ngay, ch), m = thangCua(ngay), chua = [], o = Object.fromEntries(['THU', 'CHI', 'LN', 'DT'].map(k => [k, { th: null, khDen: null, khThang: null, duBao: null }])), cong = (x, k, v) => { if (v !== null) x[k] = (x[k] ?? 0) + v; };
  for (const v of dsDonVi(khoNgay, dm, { nganh, donVi })) if (v.la) {
    const co = phanCoSo(v, cauHinh, ch, { thang: m, ngay }); if (!co.caThang) { chua.push(v.ten); continue; }
    const { tim } = dungCay(v.la, cauHinh, { thang: m, boPhan });
    for (const [k, n] of [['THU', tim[cauHinh.thu_nhap]], ['CHI', tim[cauHinh.chi_phi]], ['DT', tim[cauHinh.doanh_thu]]]) { const x = o[k]; cong(x, 'th', n.thang); cong(x, 'khThang', n.kh === null ? null : n.kh * co.caThang); cong(x, 'khDen', n.kh === null ? null : n.kh * co.thang); cong(x, 'duBao', n.thang === null ? null : v.tam ? (v.tam.soNgay ? n.thang / v.tam.soNgay * v.tam.tongNgay : null) : n.thang); }
  }
  for (const k of ['th', 'khDen', 'khThang', 'duBao']) o.LN[k] = o.THU[k] === null && o.CHI[k] === null ? null : (o.THU[k] ?? 0) - (o.CHI[k] ?? 0);
  return { ...o, phan: p, chua };
}
