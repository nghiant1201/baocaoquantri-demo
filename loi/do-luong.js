import { dungCay } from './cay-tai-khoan.js'; import { ngayCuoiThang } from './theo-ngay.js';
const cong = (ds, f) => ds.reduce((a, d) => { const x = f(d); return x === null || x === undefined ? a : (a ?? 0) + x; }, null), chia = (a, b) => a === null || a === undefined || !b ? null : a / b;
/** Từng tháng của một đơn vị. phan: phần tháng đã có đủ số, từ 0 đến 1; tháng đang chạy tính theo số ngày đã đủ số. */
export function tungThang(v, cauHinh, thang) {
  const { tim } = dungCay(v.la, cauHinh, { thang }), lay = k => tim[k].tungThang, thu = lay(cauHinh.thu_nhap), chi = lay(cauHinh.chi_phi), dt = lay(cauHinh.doanh_thu), gv = lay('632'), n = v.tam && !v.chot ? v.tam : null;
  return [...Array(thang)].map((_, i) => { const co = thu[i] !== null || chi[i] !== null, phan = !co ? 0 : i === thang - 1 && n ? n.soNgay / n.tongNgay : 1; return { thang: i + 1, co, phan, soNgay: +ngayCuoiThang(cauHinh.nam, i + 1).slice(8) * phan, tam: i === thang - 1 && n ? n.soNgay : null, thu: thu[i], chi: chi[i], dt: dt[i], gv: gv[i], ln: co ? (thu[i] ?? 0) - (chi[i] ?? 0) : null }; });
}
/** Các tháng gần nhất dùng để tính bình quân; tháng đang chạy phải đủ số ngày tối thiểu mới được tính. */
export const cuaSo = (ds, q) => ds.filter(t => t.co && t.phan > 0 && (t.tam === null || t.tam >= q.ngay_toi_thieu)).slice(-q.so_thang_da);
const xepMuc = (x, muc, xl) => x === null || !muc ? null : x <= muc * (1 + 1e-9) ? 0 : x <= xl * (1 + 1e-9) ? 1 : 2;

/** soDu[ma][i] = { ton, phai_thu, qua_han } cuối tháng i + 1 (đồng), thiếu thì null. */
export function doLuong({ dvs, cauHinh, q, soDu = {}, thang }) {
  const dv = dvs.filter(v => v.la).map(v => ({ v, th: tungThang(v, cauHinh, thang), du: soDu[v.ma] ?? [], muc: q.muc_dv?.[v.ma] ?? q.muc[v.nganh] ?? {} })).filter(d => d.th.some(t => t.co));
  const tai = (ds, t) => {
    const x = ds.map(d => { const c = cuaSo(d.th.slice(0, t), q), ng = c.reduce((a, y) => a + y.soNgay, 0), s = d.du[t - 1] ?? {}; return { d, s, gvNgay: ng ? chia(cong(c, y => y.gv), ng) : null, dtNgay: ng ? chia(cong(c, y => y.dt), ng) : null }; });
    const ngay = (k, f, m) => { const co = x.filter(y => y.s[k] !== null && y.s[k] !== undefined && y[f] > 0), mau = cong(co, y => y[f]), cm = co.length > 0 && co.every(y => y.d.muc[m]); return { gt: chia(cong(co, y => y.s[k]), mau), muc: cm ? cong(co, y => y.d.muc[m] * y[f]) / mau : null, xl: cm ? cong(co, y => (y.d.muc[m + '_xl'] ?? y.d.muc[m] * q.he_so_xu_ly) * y[f]) / mau : null }; };
    const ton = ngay('ton', 'gvNgay', 'ton'), thu = ngay('phai_thu', 'dtNgay', 'thu'), lk = k => cong(ds, d => cong(d.th.slice(0, t), y => y[k]));
    const co = x.filter(y => (y.s.phai_thu ?? null) !== null && (y.s.qua_han ?? null) !== null);
    return { thang: t, ton_ngay: ton.gt, ton_muc: ton.muc, ton_xl: ton.xl, thu_ngay: thu.gt, thu_muc: thu.muc, thu_xl: thu.xl, qua_han: chia(cong(co, y => y.s.qua_han), cong(co, y => y.s.phai_thu)), lai: chia(lk('ln'), lk('dt')), ton: cong(x, y => y.s.ton), phai_thu: cong(x, y => y.s.phai_thu) };
  };
  const nhom = ds => { const chuoi = [...Array(thang)].map((_, i) => tai(ds, i + 1)), nay = chuoi.at(-1), truoc = chuoi[thang - 1 - q.cach_so] ?? null; return { chuoi, nay, truoc, muc: { ton: xepMuc(nay.ton_ngay, nay.ton_muc, nay.ton_xl), thu: xepMuc(nay.thu_ngay, nay.thu_muc, nay.thu_xl) } }; };
  const duDV = dv.filter(d => d.th.every(t => t.co && t.phan > 0) && d.th.every((_, i) => (d.du[i]?.ton ?? null) !== null && (d.du[i]?.phai_thu ?? null) !== null));
  const xu = ds => !ds.length ? [] : [...Array(thang)].map((_, i) => ({ thang: i + 1, ton: cong(ds, d => d.du[i].ton), phai_thu: cong(ds, d => d.du[i].phai_thu), dt_thang: cong(ds, d => chia(d.th[i].dt, d.th[i].phan)), tam: ds.some(d => d.th[i].tam !== null) })), xuHuong = xu(duDV);
  return { tong: nhom(dv), dv: dv.map(d => ({ ma: d.v.ma, ten: d.v.ten, nganh: d.v.nganh, cu: cuaSo(d.th, q).at(-1)?.thang ?? null, xh: duDV.includes(d) ? xu([d]) : [], ...nhom([d]) })), xuHuong, duDV: duDV.map(d => d.v.ten), thieuDV: dv.filter(d => !duDV.includes(d)).map(d => d.v.ten) };
}
/** So hai chuỗi: nói rõ tồn kho hay phải thu có tăng nhanh hơn bán hàng không. */
export function nhanXu(xh, k, q) {
  const a = xh.at(-1 - q.cach_so), b = xh.at(-1); if (!a || !b || !(a[k] > 0) || !(a.dt_thang > 0) || b.dt_thang === null) return null;
  const tang = b[k] / a[k] - 1, ban = b.dt_thang / a.dt_thang - 1; return { tu: a.thang, tang, ban, muc: tang > q.di_ngang && tang - ban > q.di_ngang ? 1 : 0 };
}

/** Dự báo cả năm: số đã có + phần năm còn lại nhân bình quân các tháng gần nhất. coKH: nếu phần còn lại đạt đúng kế hoạch. */
export function duBaoNam({ dvs, cauHinh, ch, q, thang }) {
  const w = ch.trong_so_thang, tongW = w.reduce((a, b) => a + b, 0), K = { THU: 'thu', CHI: 'chi', DT: 'dt' }, ma = { THU: cauHinh.thu_nhap, CHI: cauHinh.chi_phi, DT: cauHinh.doanh_thu };
  const dv = dvs.filter(v => v.la).map(v => {
    const th = tungThang(v, cauHinh, thang), c = cuaSo(th, q), wc = c.reduce((a, t) => a + w[t.thang - 1] * t.phan, 0), { tim } = dungCay(v.la, cauHinh, { thang }), con = w.map((x, i) => x * (1 - (th[i]?.phan ?? 0))), conW = con.reduce((a, b) => a + b, 0);
    if (!wc) return { ma: v.ma, ten: v.ten, nganh: v.nganh, co: false };
    const so = {}; for (const [k, f] of Object.entries(K)) { const da = cong(th, t => t[f]), bq = (cong(c, t => t[f]) ?? 0) / wc, kh = tim[ma[k]].kh; so[k] = { da: da ?? 0, kh, bq, duBao: (da ?? 0) + bq * conW, coKH: kh === null ? null : (da ?? 0) + kh / tongW * conW }; }
    const tru = f => so.THU[f] === null || so.CHI[f] === null ? null : so.THU[f] - so.CHI[f]; so.LN = Object.fromEntries(['da', 'kh', 'bq', 'duBao', 'coKH'].map(f => [f, tru(f)]));
    return { ma: v.ma, ten: v.ten, nganh: v.nganh, co: true, so, con, conThang: conW / tongW * 12, thieu: th.filter(t => !t.co).map(t => t.thang), dung: c.map(t => t.thang), th };
  });
  const co = dv.filter(d => d.co), tong = {}; for (const k of ['THU', 'CHI', 'LN', 'DT']) tong[k] = Object.fromEntries(['da', 'kh', 'duBao', 'coKH'].map(f => [f, cong(co, d => d.so[k][f])]));
  const phanCuoi = co.length ? Math.max(...co.map(d => d.th.at(-1).phan)) : 0, x0 = thang - 1 + phanCuoi, luy = [...Array(13)].map((_, i) => w.slice(0, i).reduce((a, b) => a + b, 0) / tongW);
  const that = [{ x: 0, y: 0 }]; for (let i = 0; i < thang; i++) { const t = cong(co, d => d.th[i].ln); if (t !== null) that.push({ x: i === thang - 1 ? x0 : i + 1, y: that.at(-1).y + t }); }
  const du = [that.at(-1)]; let cu = that.at(-1).y; for (let i = 0; i < 12; i++) { cu += co.reduce((a, d) => a + d.con[i] * d.so.LN.bq, 0); if (i + 1 >= thang && i + 1 > du[0].x) du.push({ x: i + 1, y: cu }); }
  return { dv, co: co.length, tong, duong: { that, du, kh: tong.LN.kh === null ? [] : luy.map((p, i) => ({ x: i, y: tong.LN.kh * p })) }, thieu: co.filter(d => d.thieu.length).map(d => ({ ten: d.ten, thang: d.thieu })) };
}
/** Mỗi tháng còn lại phải đạt bao nhiêu mới tới kế hoạch, so với bình quân đang có. */
export const canDat = (d, k) => { const s = d.so[k]; return s.kh === null || !(d.conThang > 0) ? null : { can: (s.kh - s.da) / d.conThang, dang: (s.duBao - s.da) / d.conThang }; };
/** Số dư cuối từng tháng: trước tháng mở nhập theo ngày lấy số lịch sử, từ tháng đó trở đi tính từ số đã nhập bằng hàm layNgay(ngày). */
export function gomSoDu({ dvs, lichSu, thang, moTu, nam, xemDen, layNgay }) {
  const ra = Object.fromEntries(dvs.map(v => [v.ma, []])), tr = x => x === null || x === undefined ? null : x * 1e6;
  for (let t = 1; t <= thang; t++) {
    const cuoi = ngayCuoiThang(nam, t), s = t >= moTu && layNgay ? layNgay(cuoi < xemDen ? cuoi : xemDen) : null;
    for (const v of dvs) { const l = lichSu?.don_vi[v.ma]; ra[v.ma].push(t < moTu ? { ton: tr(l?.ton[t - 1]), phai_thu: tr(l?.phai_thu[t - 1]), qua_han: tr(l?.qua_han[t - 1]) } : s?.[v.ma] ?? { ton: null, phai_thu: null, qua_han: null }); }
  }
  return ra;
}
