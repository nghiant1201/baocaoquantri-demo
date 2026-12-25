const co = x => x !== null && x !== undefined && Number.isFinite(x), GAN = 1e-9;
export const chiTieuTT = (cfg, ma) => cfg.chi_tieu.find(c => c.ma === ma);
/** Lần đổi sau cùng có hiệu lực đến tháng đang xem; tháng trước ngày hiệu lực vẫn theo lần chọn cũ. */
export const hieuLuc = (rows, pham_vi, ma, thang) => (rows ?? []).filter(r => r.pham_vi === pham_vi && r.ma === ma && r.tu_thang <= thang).sort((a, b) => a.id - b.id).at(-1) ?? null;
const noiDung = r => r?.noi_dung ? JSON.parse(r.noi_dung) : null;
/** Trọng tâm của ngành, hoặc của đơn vị nếu đơn vị chọn riêng. */
export function chonCho({ cfg, rows, thang }, { nganh, dv = '' }) {
  const rN = hieuLuc(rows, 'NGANH', nganh, thang), n = noiDung(rN) ?? { ...(cfg.nganh[nganh] ?? { nhom: 'NGAN_SACH', chi_tieu: ['DT_KH'] }), muc: {} }, rD = dv ? hieuLuc(rows, 'DON_VI', dv, thang) : null, d = noiDung(rD);
  return { ...(d ?? n), rieng: !!d, goc: !(d ? rD : noiDung(rN) && rN), tu: d ? rD : noiDung(rN) ? rN : null };
}
/** Mức cảnh báo: đơn vị sửa riêng, không có thì theo ngành, không có nữa thì theo cấu hình gốc. */
export function mucCho({ cfg, rows, thang, dol, tg }, ma, { nganh, dv = '' }) {
  const c = chiTieuTT(cfg, ma); if (c.khoa) return { tot: tg.dat.tot * 100, xu_ly: tg.dat.theo_doi * 100 };
  const d = dv ? noiDung(hieuLuc(rows, 'DON_VI', dv, thang))?.muc?.[ma] : null, n = noiDung(hieuLuc(rows, 'NGANH', nganh, thang))?.muc?.[ma]; if (d ?? n) return d ?? n;
  const k = { TON_NGAY: 'ton', THU_NGAY: 'thu' }[ma]; if (k) { const m = dol.muc[nganh]?.[k]; return m ? { tot: m, xu_ly: Math.round(m * dol.he_so_xu_ly * 10) / 10 } : { tot: null, xu_ly: null }; }
  return { tot: c.tot, xu_ly: c.xu_ly };
}
/** Số ngày mục tiêu từng đơn vị cho trang Đo lường, để mọi trang dùng chung một mức. */
export const mucNgay = (o, dvs) => Object.fromEntries(dvs.map(v => { const a = mucCho(o, 'TON_NGAY', { nganh: v.nganh, dv: v.ma }), b = mucCho(o, 'THU_NGAY', { nganh: v.nganh, dv: v.ma }); return [v.ma, { ton: a.tot, ton_xl: a.xu_ly, thu: b.tot, thu_xl: b.xu_ly }]; }));
export const xepTT = (c, diem, m) => !co(diem) || !co(m?.tot) || !co(m?.xu_ly) ? null : c.chieu === 'cao' ? (diem >= m.tot - GAN ? 0 : diem >= m.xu_ly - GAN ? 1 : 2) : diem <= m.tot + GAN ? 0 : diem <= m.xu_ly + GAN ? 1 : 2;

/** Các phần cộng được của một đơn vị. Thiếu một phần thì bỏ cả chỉ tiêu, không coi là 0. */
export function phanTT(cfg, { d, dl, db, cp, gt, cachSo }) {
  const n = dl?.nay, xh = dl?.xh ?? [], a = xh.at(-1 - cachSo), b = xh.at(-1), ngay = (s, x) => co(s) && x > 0 ? { t: s, m: s / x } : null, chia = (t, m) => co(t) && m > 0 ? { t, m } : null, xu = k => a && b && a[k] > 0 && co(b[k]) && a.dt_thang > 0 && co(b.dt_thang) ? { m: a[k], t: b[k], d0: a.dt_thang, d1: b.dt_thang } : null;
  const P = { DT_KH: chia(d.dt?.th, d.dt?.kh), DU_BAO: chia(db?.so?.LN.duBao, db?.so?.LN.kh), XU_DT: a && b && co(b.dt_thang) ? chia(b.dt_thang, a.dt_thang) : null, XU_TON: xu('ton'), XU_THU: xu('phai_thu'), TON_NGAY: ngay(n?.ton, n?.ton_ngay), THU_NGAY: ngay(n?.phai_thu, n?.thu_ngay), TON_CHAM: chia(d.so?.ton_cham, d.so?.ton_155), DON_TRE: chia(d.don?.tre, d.don?.con), GIA_THANH: chia(gt?.t, gt?.m) };
  for (const c of cfg.chi_tieu) if (c.so_ke_hoach) { const x = cp?.[c.so_ke_hoach], y = cp?.dt; P[c.ma] = x && y && co(x.th) && x.kh > 0 && y.th > 0 && y.kh > 0 ? { t: x.th, m: y.th, kt: x.kh, km: y.kh } : null; }
  return P;
}
const congP = ps => ps.reduce((a, p) => { for (const k in p) a[k] = (a[k] ?? 0) + p[k]; return a; }, {});
/** gt: số hiện ra màn hình; kh: tỷ lệ kế hoạch nếu có; diem: số đem so với mức cảnh báo. */
export function giaTriTT(c, p) {
  if (!p) return { gt: null, kh: null, diem: null }; if (c.so_ke_hoach) { const gt = p.t / p.m * 100, kh = p.kt / p.km * 100; return { gt, kh, diem: gt / kh * 100 }; }
  const gt = c.dang === 'ngày' ? p.t / p.m : 'd0' in p ? (p.t / p.m - p.d1 / p.d0) * 100 : c.dang === '+%' ? (p.t / p.m - 1) * 100 : p.t / p.m * 100; return { gt, kh: null, diem: gt };
}
/** Một chỉ tiêu của một nhóm đơn vị: cộng phần rồi mới chia; mức xếp lấy theo chỗ xấu nhất để số chung không che đơn vị yếu. */
export function tinhTT(o, ma, ds, nganh) {
  const c = chiTieuTT(o.cfg, ma), coSo = ds.filter(d => d.phan[ma]), dv = coSo.map(d => { const g = giaTriTT(c, d.phan[ma]), m = mucCho(o, ma, { nganh: d.nganh, dv: d.ma }); return { ma: d.ma, ten: d.ten, ...g, nguong: m, muc: xepTT(c, g.diem, m), w: d.phan[ma].m }; });
  const g = giaTriTT(c, coSo.length ? congP(coSo.map(d => d.phan[ma])) : null), w = dv.reduce((a, x) => a + x.w, 0), bq = k => dv.length && dv.every(x => co(x.nguong[k])) ? dv.reduce((a, x) => a + x.nguong[k] * x.w, 0) / w : null, nguong = dv.length ? { tot: bq('tot'), xu_ly: bq('xu_ly') } : mucCho(o, ma, { nganh });
  const chung = xepTT(c, g.diem, nguong), lech = x => (x.diem - x.nguong.tot) * (c.chieu === 'cao' ? -1 : 1) / (Math.abs(x.nguong.tot) || 1), xau = dv.filter(x => x.muc > 0).sort((a, b) => b.muc - a.muc || lech(b) - lech(a))[0] ?? null, ms = [chung, ...dv.map(x => x.muc)].filter(x => x !== null);
  return { ma, ten: c.ten, dang: c.dang, ...g, nguong, chung, muc: ms.length ? Math.max(...ms) : null, xau, dv };
}
/** Bảng trọng tâm các ngành. ngoai: chỉ tiêu ngoài trọng tâm nhưng đang ở mức Cần xử lý, vẫn phải báo lên. rieng: đơn vị chọn khác ngành. */
export function bangTT(o, dvs) {
  return [...new Set(dvs.map(d => d.nganh))].map(nganh => {
    const ds = dvs.filter(d => d.nganh === nganh && d.phan), chon = chonCho(o, { nganh }), trong = chon.chi_tieu.map(m => tinhTT(o, m, ds, nganh));
    const rieng = ds.map(d => ({ d, c: chonCho(o, { nganh, dv: d.ma }) })).filter(x => x.c.rieng).map(x => ({ ma: x.d.ma, ten: x.d.ten, nhom: x.c.nhom, ds: x.c.chi_tieu.map(m => tinhTT(o, m, [x.d], nganh)) }));
    const daCo = new Set(chon.chi_tieu), ngoai = o.cfg.chi_tieu.filter(c => !daCo.has(c.ma)).map(c => tinhTT(o, c.ma, ds, nganh)).map(x => ({ ...x, dv: x.dv.filter(y => y.muc === 2 && !rieng.some(r => r.ma === y.ma && r.ds.some(z => z.ma === x.ma))) })).filter(x => x.dv.length);
    return { nganh, co: ds.length, chon, trong, rieng, ngoai };
  });
}
/** Kiểm nội dung gửi lên trước khi lưu; sai thì trả câu báo lỗi. */
export function kiemTT(cfg, nd) {
  if (!nd || typeof nd !== 'object' || !Object.hasOwn(cfg.nhom, nd.nhom)) return { loi: 'Chọn nhóm chính.' }; const ds = nd.chi_tieu;
  if (!Array.isArray(ds) || !ds.length) return { loi: 'Chọn ít nhất một chỉ tiêu.' }; if (ds.length > cfg.toi_da) return { loi: `Chọn tối đa ${cfg.toi_da} chỉ tiêu.` }; if (new Set(ds).size < ds.length || ds.some(m => !chiTieuTT(cfg, m))) return { loi: 'Danh sách chỉ tiêu không đúng.' };
  if (!ds.some(m => chiTieuTT(cfg, m).nhom === nd.nhom)) return { loi: `Phải có ít nhất một chỉ tiêu thuộc nhóm chính ${cfg.nhom[nd.nhom]}.` };
  const muc = {}; for (const [m, x] of Object.entries(nd.muc ?? {})) { const c = chiTieuTT(cfg, m); if (!c) return { loi: 'Danh sách chỉ tiêu không đúng.' }; if (c.khoa) return { loi: `${c.ten} dùng mức chung toàn công ty, không sửa riêng.` }; if (![x?.tot, x?.xu_ly].every(v => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= 1000) || c.dang !== '+%' && !(x.tot > 0 && x.xu_ly > 0)) return { loi: `${c.ten}: nhập đủ hai mức, từ trên 0 đến 1.000.` }; if (c.chieu === 'cao' ? x.xu_ly >= x.tot : x.xu_ly <= x.tot) return { loi: `${c.ten}: mức Cần xử lý phải ${c.chieu === 'cao' ? 'thấp' : 'cao'} hơn mức Tốt.` }; muc[m] = { tot: x.tot, xu_ly: x.xu_ly }; }
  return { nd: { nhom: nd.nhom, chi_tieu: [...ds], muc } };
}
