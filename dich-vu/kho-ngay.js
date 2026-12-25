import { DatabaseSync } from 'node:sqlite'; import { tinhKho } from '../loi/kho-152.js'; import { dienDong } from '../loi/danh-muc-vt.js'; import { tinhChot, soKTMau } from '../loi/chot-ky.js'; import { ngayCuoiThang, thangCua } from '../loi/theo-ngay.js'; import { kiemBang, tongBang } from '../loi/tien-cong-no.js'; import { congBH, dsKhach, dsNCC, soCoPhieu, chuanMa, TU_PHIEU } from '../loi/chung-tu.js'; import { dungCT, loiSo, loiMoi, soMoi, nhacPhieu } from '../loi/kiem-chung-tu.js'; import { taoCTMau } from '../loi/chung-tu-mau.js'; import { LOAI_SX, loiSX, tomSX, dsLenh } from '../loi/san-xuat.js';
export class LoiNhap extends Error {}
const loi = s => { throw new LoiNhap(s); }, chu = (v, ten, dai = 100) => { const s = String(v ?? '').trim(); if (!s) loi(`Chưa nhập ${ten}.`); if (s.length > dai) loi(`${ten} dài quá ${dai} ký tự.`); return s; };

export function moKho(tep, { dm = null, ch, vatTu, kho, mau, mauDu, dmKho, cc, cauHinh, tgd, cn, cnMau = [], ct = { khach_hang: [], ncc_them: {} } }) {
  const db = new DatabaseSync(tep), nam = cauHinh.nam;
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;
    CREATE TABLE IF NOT EXISTS nop(don_vi TEXT, ngay TEXT, lan INTEGER, nguoi TEXT, luc TEXT, PRIMARY KEY(don_vi, ngay));
    CREATE TABLE IF NOT EXISTS so(don_vi TEXT, bo_phan TEXT, ngay TEXT, chi_tieu TEXT, gia_tri REAL NOT NULL, PRIMARY KEY(don_vi, ngay, bo_phan, chi_tieu));
    CREATE TABLE IF NOT EXISTS ton_dau(don_vi TEXT, bo_phan TEXT, ma_vt TEXT, lo TEXT, so_luong REAL, gia_tri REAL, PRIMARY KEY(don_vi, bo_phan, ma_vt, lo));
    CREATE TABLE IF NOT EXISTS phieu(id INTEGER PRIMARY KEY AUTOINCREMENT, don_vi TEXT, so_phieu TEXT, loai TEXT, ngay TEXT, bo_phan TEXT, ncc TEXT, don_mua TEXT, lenh TEXT, bo_phan_cp TEXT, cong_doan TEXT, dien_giai TEXT, nguoi TEXT, luc TEXT, huy INTEGER DEFAULT 0, UNIQUE(don_vi, so_phieu));
    CREATE TABLE IF NOT EXISTS phieu_dong(phieu INTEGER REFERENCES phieu(id), ma_vt TEXT, lo TEXT, so_luong REAL, don_gia REAL, tk_no TEXT, tk_co TEXT, nghiep_vu TEXT);
    CREATE TABLE IF NOT EXISTS so_kt(don_vi TEXT, thang INTEGER, khoa TEXT, bo_phan TEXT, gia_tri REAL NOT NULL, PRIMARY KEY(don_vi, thang, khoa, bo_phan));
    CREATE TABLE IF NOT EXISTS xac_nhan(don_vi TEXT, thang INTEGER, bo_phan TEXT, nguoi TEXT, luc TEXT, dau TEXT, PRIMARY KEY(don_vi, thang, bo_phan));
    CREATE TABLE IF NOT EXISTS ban_chot(id INTEGER PRIMARY KEY AUTOINCREMENT, don_vi TEXT, thang INTEGER, lan INTEGER, nguoi TEXT, luc TEXT, ly_do TEXT, du_lieu TEXT, mo_nguoi TEXT, mo_luc TEXT, mo_ly_do TEXT, UNIQUE(don_vi, thang, lan));
    CREATE TABLE IF NOT EXISTS giai_trinh(don_vi TEXT, thang INTEGER, ma TEXT, nguyen_nhan TEXT, phu_trach TEXT, han TEXT, trang_thai TEXT, lan INTEGER, nguoi TEXT, luc TEXT, PRIMARY KEY(don_vi, thang, ma));
    CREATE TABLE IF NOT EXISTS cn_nop(don_vi TEXT, ngay TEXT, bang TEXT, lan INTEGER, nguoi TEXT, luc TEXT, PRIMARY KEY(don_vi, ngay, bang));
    CREATE TABLE IF NOT EXISTS cn_dong(don_vi TEXT, ngay TEXT, bang TEXT, stt INTEGER, du_lieu TEXT, PRIMARY KEY(don_vi, ngay, bang, stt));
    CREATE TABLE IF NOT EXISTS cn_dc(don_vi TEXT, ngay TEXT, bang TEXT, PRIMARY KEY(don_vi, ngay, bang));
    CREATE TABLE IF NOT EXISTS ct(id INTEGER PRIMARY KEY AUTOINCREMENT, don_vi TEXT, so_ct TEXT, loai TEXT, ngay TEXT, du_lieu TEXT, tep INTEGER, nguoi TEXT, luc TEXT, huy INTEGER DEFAULT 0, UNIQUE(don_vi, so_ct));
    CREATE TABLE IF NOT EXISTS ct_tep(id INTEGER PRIMARY KEY AUTOINCREMENT, don_vi TEXT, ten TEXT, noi_dung TEXT, nguoi TEXT, luc TEXT);
    CREATE TABLE IF NOT EXISTS doi_tac(loai TEXT, ma TEXT, ten TEXT, mst TEXT, han_no INTEGER, nguoi TEXT, luc TEXT, PRIMARY KEY(loai, ma));
    CREATE TABLE IF NOT EXISTS ma_hang(nganh TEXT, ncc TEXT, ten_hang TEXT, ma_vt TEXT, PRIMARY KEY(nganh, ncc, ten_hang));
    CREATE TABLE IF NOT EXISTS lich_su(id INTEGER PRIMARY KEY AUTOINCREMENT, luc TEXT, nguoi TEXT, don_vi TEXT, ngay TEXT, viec TEXT, cu TEXT, moi TEXT);`);
  const gd = f => { db.exec('BEGIN IMMEDIATE'); try { const k = f(); db.exec('COMMIT'); return k; } catch (e) { db.exec('ROLLBACK'); throw e; } }, luc = () => new Date().toISOString();
  const ghiLS = (nguoi, dv, ngay, viec, cu, moi) => db.prepare('INSERT INTO lich_su(luc,nguoi,don_vi,ngay,viec,cu,moi) VALUES(?,?,?,?,?,?,?)').run(luc(), nguoi, dv, ngay, viec, cu === null ? null : JSON.stringify(cu), moi === null ? null : JSON.stringify(moi));
  const luuCN = (dv, ngay, bang, dong, nguoi, lan) => { db.prepare('DELETE FROM cn_dong WHERE don_vi=? AND ngay=? AND bang=?').run(dv, ngay, bang); dong.forEach((d, i) => db.prepare('INSERT INTO cn_dong VALUES(?,?,?,?,?)').run(dv, ngay, bang, i + 1, JSON.stringify(d))); db.prepare('INSERT INTO cn_nop VALUES(?,?,?,?,?,?) ON CONFLICT(don_vi,ngay,bang) DO UPDATE SET lan=excluded.lan,nguoi=excluded.nguoi,luc=excluded.luc').run(dv, ngay, bang, lan, nguoi, luc()); };
  const napCN = () => { for (const x of cnMau) luuCN(x.don_vi, x.ngay, x.bang, x.dong, 'Số minh họa', 1); };
  const docCN = () => { const dc = new Set(db.prepare('SELECT * FROM cn_dc').all().map(x => `${x.don_vi}|${x.ngay}|${x.bang}`)), d = Map.groupBy(db.prepare('SELECT * FROM cn_dong ORDER BY don_vi, ngay, bang, stt').all(), x => `${x.don_vi}|${x.ngay}|${x.bang}`); return db.prepare('SELECT * FROM cn_nop').all().map(n => ({ ...n, lam_goc: !dc.has(`${n.don_vi}|${n.ngay}|${n.bang}`), dong: (d.get(`${n.don_vi}|${n.ngay}|${n.bang}`) ?? []).map(x => JSON.parse(x.du_lieu)) })); };
  const themCT = c => { const { don_vi, so_ct, loai, ngay, tep, nguoi, ...o } = c; return Number(db.prepare('INSERT INTO ct(don_vi,so_ct,loai,ngay,du_lieu,tep,nguoi,luc) VALUES(?,?,?,?,?,?,?,?)').run(don_vi, so_ct, loai, ngay, JSON.stringify(o), tep ?? 0, nguoi, luc()).lastInsertRowid); }, docCT = () => db.prepare('SELECT * FROM ct ORDER BY ngay, id').all().map(({ du_lieu, ...x }) => ({ ...JSON.parse(du_lieu), ...x }));
  const dsMau = () => { const M = x => x.nguoi === 'Số minh họa', N = new Set(db.prepare('SELECT * FROM nop').all().filter(M).map(x => `${x.don_vi}|${x.ngay}`)); return taoCTMau(db.prepare('SELECT * FROM so').all().filter(s => N.has(`${s.don_vi}|${s.ngay}`)), cnMau, ct, congBH, dmKho, docPhieu().filter(M)); };
  const napCT = () => { if (ct.loai) for (const c of dsMau()) themCT({ ...c, nguoi: 'Số minh họa' }); };
  const napSX = () => { if (!ct.sx) return; const cu = new Map(docCT().filter(c => c.nguoi === 'Số minh họa' && c.loai === 'BH' && !c.huy).map(c => [`${c.don_vi}|${c.ngay}|${c.bo_phan}|${c.tien}`, c])); for (const c of dsMau()) { if (LOAI_SX.includes(c.loai)) themCT({ ...c, nguoi: 'Số minh họa' }); else if (c.loai === 'BH') { const x = cu.get(`${c.don_vi}|${c.ngay}|${c.bo_phan}|${c.tien}`); if (x) { const { don_vi, so_ct, loai, ngay, ...o } = c; db.prepare('UPDATE ct SET du_lieu=? WHERE id=?').run(JSON.stringify({ ...o, so_hd: x.so_hd, ma_kh: x.ma_kh, han_tt: x.han_tt }), x.id); } } } };
  const napMau = (mau) => {
    for (const s of mau.so) db.prepare('INSERT INTO so VALUES(?,?,?,?,?)').run(s.don_vi, s.bo_phan, s.ngay, s.chi_tieu, s.gia_tri);
    for (const k of new Set(mau.so.map(s => `${s.don_vi}|${s.ngay}`))) db.prepare('INSERT INTO nop VALUES(?,?,1,?,?)').run(...k.split('|'), 'Số minh họa', luc());
    for (const t of mau.ton_dau) db.prepare('INSERT INTO ton_dau VALUES(?,?,?,?,?,?)').run(t.don_vi, t.bo_phan, t.ma_vt, t.lo ?? '', t.so_luong, t.gia_tri);
    for (const p of mau.phieu) themPhieu(p, p.so_phieu); napCN(); napCT();
  };
  const themPhieu = (p, so) => {
    const id = Number(db.prepare('INSERT INTO phieu(don_vi,so_phieu,loai,ngay,bo_phan,ncc,don_mua,lenh,bo_phan_cp,cong_doan,dien_giai,nguoi,luc) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)').run(p.don_vi, so, p.loai, p.ngay, p.bo_phan, p.ncc ?? '', p.don_mua ?? '', p.lenh ?? '', p.bo_phan_cp ?? '', '', p.dien_giai ?? '', p.nguoi, luc()).lastInsertRowid);
    for (const d of p.dong) { const t = dienDong(p, vatTu.find(x => x.ma === d.ma_vt), ch); db.prepare('INSERT INTO phieu_dong VALUES(?,?,?,?,?,?,?,?)').run(id, d.ma_vt, d.lo ?? '', d.so_luong, d.don_gia, t.tk_no, t.tk_co, t.nghiep_vu); } return id;
  };
  const docPhieu = dv => { const d = Map.groupBy(db.prepare('SELECT * FROM phieu_dong ORDER BY rowid').all(), x => x.phieu); return db.prepare(`SELECT * FROM phieu ${dv ? 'WHERE don_vi=?' : ''} ORDER BY ngay, id`).all(...(dv ? [dv] : [])).map(p => ({ ...p, dong: (d.get(p.id) ?? []).map(({ phieu, ...x }) => x) })); };
  const tonDau = dv => db.prepare('SELECT * FROM ton_dau WHERE don_vi=?').all(dv);
  if (!db.prepare('SELECT 1 FROM nop LIMIT 1').get() && !db.prepare('SELECT 1 FROM lich_su LIMIT 1').get()) gd(() => napMau(mau));
  if (!db.prepare('SELECT 1 FROM cn_nop LIMIT 1').get()) gd(napCN); // Kho đã có từ trước: chỉ thêm phần tiền, công nợ, không đụng số cũ.
  if (!db.prepare('SELECT 1 FROM ct LIMIT 1').get()) gd(napCT); else if (!db.prepare('SELECT 1 FROM ct WHERE loai=? LIMIT 1').get('DM')) gd(napSX);

  const dangChot = (dv, t) => db.prepare('SELECT * FROM ban_chot WHERE don_vi=? AND thang=? AND mo_luc IS NULL').get(dv, t), conMo = (dv, t) => { if (dangChot(dv, t)) loi(`Tháng ${t} của ${kho[dv].ten} đã chốt. Muốn sửa phải mở lại kỳ ở trang Chốt kỳ.`); };
  const thangHop = t => Number.isInteger(t) && t >= thangCua(ch.mo_tu) && t <= 12 ? t : loi('Tháng không đúng.'), ban = r => { const { du_lieu, ...x } = r; return { ...x, ...JSON.parse(du_lieu) }; };
  const tatCa = () => { const dsCT = docCT(), b = db.prepare('SELECT * FROM ban_chot ORDER BY id').all().map(ban); return { nop: db.prepare('SELECT * FROM nop').all(), so: soCoPhieu(db.prepare('SELECT * FROM so').all(), dsCT), ct: dsCT, doi_tac: db.prepare('SELECT * FROM doi_tac').all(), ma_hang: db.prepare('SELECT * FROM ma_hang').all(), tep: db.prepare('SELECT id,ten FROM ct_tep').all(), ton_dau: db.prepare('SELECT * FROM ton_dau').all(), phieu: docPhieu(), so_kt: db.prepare('SELECT * FROM so_kt').all(), xac_nhan: db.prepare('SELECT * FROM xac_nhan').all(), giai_trinh: db.prepare('SELECT * FROM giai_trinh').all(), tien_no: docCN(), chot: b.filter(x => !x.mo_luc), chot_cu: b.filter(x => x.mo_luc) }; };
  const tinh = (v, thang) => tinhChot({ v, dl: tatCa(), thang, ch, cc, cauHinh, vatTu }), DOI = 'Số vừa có người khác sửa. Bấm Tải lại để xem số mới rồi làm tiếp.';
  const ky = {
    so: (v, t, nguoi, b) => { conMo(v.ma, t); const T = tinh(v, t); if (b.dau !== T.dauSo) loi(DOI); if (!Array.isArray(b.o) || !b.o.length) loi('Chưa có ô nào thay đổi.'); const cu = [], moi = [];
      for (const x of b.o) { const d = T.dong.find(y => y.khoa === x.khoa && y.bps.includes(x.bo_phan)) ?? loi('Có dòng không nằm trong danh sách phải chốt.'), nhan = `TK ${d.tk} ${d.khoan_muc}, ${x.bo_phan}`; if (x.gia_tri !== null && (typeof x.gia_tri !== 'number' || !isFinite(x.gia_tri))) loi(`${nhan}: số không đúng.`); cu.push({ nhan, gia_tri: T.lay(d, x.bo_phan) }); moi.push({ nhan, gia_tri: x.gia_tri });
        if (x.gia_tri === null) db.prepare('DELETE FROM so_kt WHERE don_vi=? AND thang=? AND khoa=? AND bo_phan=?').run(v.ma, t, x.khoa, x.bo_phan); else db.prepare('INSERT INTO so_kt VALUES(?,?,?,?,?) ON CONFLICT DO UPDATE SET gia_tri=excluded.gia_tri').run(v.ma, t, x.khoa, x.bo_phan, x.gia_tri); }
      ghiLS(nguoi, v.ma, ngayCuoiThang(nam, t), `Nhập số Kế toán tháng ${t}`, cu, moi); return { so_o: b.o.length }; },
    xacNhan: (v, t, nguoi, b) => { conMo(v.ma, t); const x = tinh(v, t).xacNhan.find(y => y.ma === b.bo_phan) ?? loi('Chọn bộ phận xác nhận.'); if (b.dau !== x.dau) loi(DOI); if (x.thieu) loi(`${x.ten}: còn ${x.thieu} ô chưa có số, chưa xác nhận được.`); if (x.con) loi(`${x.ten} đã xác nhận rồi.`);
      db.prepare('INSERT INTO xac_nhan VALUES(?,?,?,?,?,?) ON CONFLICT DO UPDATE SET nguoi=excluded.nguoi,luc=excluded.luc,dau=excluded.dau').run(v.ma, t, x.ma, nguoi, luc(), x.dau); ghiLS(nguoi, v.ma, ngayCuoiThang(nam, t), `${x.ten} xác nhận số tháng ${t}`, null, null); return { ten: x.ten }; },
    chot: (v, t, nguoi, b) => { conMo(v.ma, t); const T = tinh(v, t); if (b.dau !== T.dau) loi(DOI); if (T.chan.length) loi(`Chưa chốt được. ${T.chan.join(' ')}`); const ly = T.canLyDo.length || b.ly_do ? chu(b.ly_do, 'lý do lệch', 500) : '', lan = db.prepare('SELECT COUNT(*) n FROM ban_chot WHERE don_vi=? AND thang=?').get(v.ma, t).n + 1;
      db.prepare('INSERT INTO ban_chot(don_vi,thang,lan,nguoi,luc,ly_do,du_lieu) VALUES(?,?,?,?,?,?,?)').run(v.ma, t, lan, nguoi, luc(), ly, JSON.stringify({ la: T.la, kiem: T.kiem, so_sanh: T.soSanh, xac_nhan: T.xacNhan.map(({ ma, ten, nguoi, luc }) => ({ ma, ten, nguoi, luc })) })); ghiLS(nguoi, v.ma, ngayCuoiThang(nam, t), `Chốt tháng ${t} lần ${lan}${ly ? `: ${ly}` : ''}`, null, null); return { lan }; },
    moLai: (v, t, nguoi, b) => { const c = dangChot(v.ma, t) ?? loi(`Tháng ${t} chưa chốt.`), ly = chu(b.ly_do, 'lý do mở lại', 500), sau = db.prepare('SELECT MAX(thang) t FROM ban_chot WHERE don_vi=? AND mo_luc IS NULL').get(v.ma).t; if (cc.theo_thu_tu && sau > t) loi(`Phải mở lại tháng ${sau} trước.`);
      db.prepare('UPDATE ban_chot SET mo_nguoi=?,mo_luc=?,mo_ly_do=? WHERE id=?').run(nguoi, luc(), ly, c.id); db.prepare('DELETE FROM xac_nhan WHERE don_vi=? AND thang=?').run(v.ma, t); ghiLS(nguoi, v.ma, ngayCuoiThang(nam, t), `Mở lại tháng ${t}, sau lần chốt ${c.lan}: ${ly}`, null, null); return { lan: c.lan }; }
  }, viecKy = f => b => gd(() => f(donVi(b.don_vi), thangHop(b.thang), chu(b.nguoi, 'họ tên người làm'), b)), xoaHet = () => { for (const t of ['phieu_dong', 'phieu', 'so', 'nop', 'ton_dau', 'lich_su', 'so_kt', 'xac_nhan', 'ban_chot', 'giai_trinh', 'cn_dong', 'cn_nop', 'cn_dc', 'ct', 'ct_tep', 'doi_tac', 'ma_hang']) db.exec(`DELETE FROM ${t}`); };
  const donVi = ma => kho[ma] ?? loi('Đơn vị này chưa có kế hoạch nên chưa nhập được.'), boPhan = v => [...new Set(v.la.map(d => d.bo_phan))];
  const ngayHop = (n, dv) => { if (!/^\d{4}-\d{2}-\d{2}$/.test(n ?? '') || isNaN(Date.parse(n)) || new Date(n + 'T00:00:00Z').toISOString().slice(0, 10) !== n) loi('Ngày không đúng.'); if (n < ch.mo_tu) loi(`Kỳ trước ${ch.mo_tu.split('-').reverse().join('/')} đã khóa.`); if (+n.slice(0, 4) !== nam) loi(`Chỉ nhập được năm ${nam}.`); conMo(dv, thangCua(n)); return n; };
  const soCu = (dv, ngay) => db.prepare('SELECT bo_phan,chi_tieu,gia_tri FROM so WHERE don_vi=? AND ngay=? ORDER BY 1,2').all(dv, ngay);
  const kiemTon = dv => { const k = tinhKho({ tonDau: tonDau(dv), phieu: docPhieu(dv), vatTu }); if (k.loi.length) loi(k.loi[0]); };

  const dungPhieu = (b, v, dl) => {
      const ngay = ngayHop(b.ngay, v.ma), l = Object.hasOwn(ch.loai_phieu, b.loai) ? ch.loai_phieu[b.loai] : loi('Loại phiếu không đúng.'), bp = b.bo_phan, can = l.bat_buoc, laNM = b.loai === 'NM', cho = b.loai === 'XS' || b.loai === 'NL';
      if (!boPhan(v).includes(bp)) loi('Chọn nhà máy.');
      const chon = (ma, ds, ten, bat) => { if (!ma) return bat ? loi(`Chưa chọn ${ten}.`) : undefined; return ds.find(x => (x.so ?? x.ma) === ma) ?? loi(`${ten[0].toUpperCase()}${ten.slice(1)} không có trong danh mục của ${bp}.`); }, cuaNM = ds => ds.filter(x => x.don_vi === v.ma && x.bo_phan === bp);
      const dm = laNM ? chon(b.don_mua, dmKho.don_mua.filter(x => x.don_vi === v.ma), 'đơn mua', can.includes('don_mua')) : undefined, ncc = laNM ? chon(dm?.ncc ?? b.ncc, dsNCC(ct, dmKho, dl), 'nhà cung cấp', can.includes('ncc')) : undefined;
      if (dm && b.ncc && b.ncc !== dm.ncc) loi('Nhà cung cấp không khớp với đơn mua.'); if (cho && b.lenh && b.bo_phan_cp) loi('Chỉ chọn lệnh sản xuất hoặc bộ phận, không chọn cả hai.');
      const lenh = cho ? chon(b.lenh, cuaNM(dsLenh(dmKho, dl)), 'lệnh sản xuất', false) : undefined, cp = cho ? chon(b.bo_phan_cp, cuaNM(dmKho.bo_phan_cp), 'bộ phận', false) : undefined; if (cho && can.includes('noi_nhan') && !lenh && !cp) loi('Chưa chọn lệnh sản xuất hoặc bộ phận.');
      const dg = can.includes('dien_giai') || b.dien_giai ? chu(b.dien_giai, 'diễn giải', 200) : '';
      if (!Array.isArray(b.dong) || !b.dong.length) loi('Phiếu chưa có dòng vật tư nào.'); if (b.dong.length > 200) loi('Một phiếu tối đa 200 dòng.');
      const dong = b.dong.map((d, i) => { const x = vatTu.find(y => y.ma === d.ma_vt && y.nganh === v.nganh) ?? loi(`Dòng ${i + 1}: mã vật tư không có trong danh mục ngành ${v.nganh}.`); if (!x.con_dung && laNM) loi(`Dòng ${i + 1}: mã ${x.hien} đã ngừng dùng.`); const lo = x.quan_ly_lo ? chu(d.lo, `số lô ở dòng ${i + 1}`, 30) : ''; if (!x.quan_ly_lo && d.lo) loi(`Dòng ${i + 1}: mã ${x.hien} không quản lý lô.`); if (lo.includes('|')) loi(`Dòng ${i + 1}: số lô không dùng dấu |.`); if (!(d.so_luong > 0) || !isFinite(d.so_luong)) loi(`Dòng ${i + 1}: số lượng phải lớn hơn 0.`); if (b.loai === 'NM' && (!(d.don_gia > 0) || !isFinite(d.don_gia))) loi(`Dòng ${i + 1}: đơn giá phải lớn hơn 0.`); return { ma_vt: x.ma, lo, so_luong: d.so_luong, don_gia: b.loai === 'NM' ? d.don_gia : 0 }; });
      return { don_vi: v.ma, loai: b.loai, ngay, bo_phan: bp, ncc: ncc?.ma, don_mua: dm?.so, lenh: lenh?.so, bo_phan_cp: cp?.ma, dien_giai: dg, dong };
  }, dauPhieu = p => `${p.loai}-${p.ngay.slice(2, 4)}${p.ngay.slice(5, 7)}-`, loiCT = (dl, v) => ct.loai ? [...loiSo(dl, ct, dmKho, v.ma, nam), ...loiSX(dl, ct, dmKho, v.ma)] : [];
  const lapCT = (v, b) => {
    if (!Array.isArray(b.ds) || !b.ds.length) loi('Chưa có phiếu nào để lưu.'); if (b.ds.length > ct.toi_da_phieu) loi(`Mỗi lần tối đa ${ct.toi_da_phieu} phiếu.`); let dl = tatCa(), cu = loiCT(dl, v), so = 1e9;
    return b.ds.map(x => { try {
      x = Object(x); ngayHop(x.ngay, v.ma); let nm = null, th = dl; const nho = [];
      if (x.loai === 'HM' && x.nhap && !x.phieu?.length && !x.tk_cp) { const p = dungPhieu({ ...x.nhap, loai: 'NM', don_vi: v.ma, ngay: x.ngay, ncc: dsNCC(ct, dmKho, dl).find(y => chuanMa(y.ma) === chuanMa(x.ma_ncc))?.ma ?? x.ma_ncc }, v, dl); nm = { ...p, id: ++so, huy: 0, so_phieu: soMoi(dl.phieu, 'so_phieu', v.ma, dauPhieu(p)) }; th = { ...dl, phieu: [...dl.phieu, nm] }; x.nhap.dong.forEach((d, i) => { if (d.ten_hang) nho.push([String(d.ten_hang).slice(0, 200), p.dong[i].ma_vt]); }); x = { ...x, phieu: [nm.so_phieu] }; }
      const o = dungCT(x, { v, bps: boPhan(v), ct, dmKho, dl: th, vatTu, loi }), c = { ...o, don_vi: v.ma, id: ++so, huy: 0, so_ct: soMoi(dl.ct, 'so_ct', v.ma, dauPhieu(o)) }; th = { ...th, ct: [...th.ct, c] }; const sau = loiCT(th, v), m = loiMoi(cu, sau); if (m.length) loi(m[0]);
      dl = th; cu = sau; return { nm, c, nho, nhac: nhacPhieu(dl, cn, c) };
    } catch (e) { if (e instanceof LoiNhap) return { loi: e.message }; throw e; } });
  };

  return {
    dong: () => db.close(),
    tatCa, ghiSoKT: viecKy(ky.so), xacNhan: viecKy(ky.xacNhan), chotKy: viecKy(ky.chot), moLai: viecKy(ky.moLai),
    lichSu: dv => db.prepare('SELECT * FROM lich_su WHERE don_vi=? ORDER BY id DESC LIMIT 50').all(dv),
    ghiSo: b => gd(() => {
      const v = donVi(b.don_vi), ngay = ngayHop(b.ngay, v.ma), nguoi = chu(b.nguoi, 'người nhập'), cu = db.prepare('SELECT * FROM nop WHERE don_vi=? AND ngay=?').get(v.ma, ngay);
      if ((cu?.lan ?? 0) !== b.lan) loi('Ngày này vừa có người khác sửa. Bấm Tải lại để xem số mới rồi nhập tiếp.');
      const coBH = new Set(docCT().filter(c => c.loai === 'BH' && !c.huy && c.don_vi === v.ma && c.ngay === ngay).map(c => c.bo_phan));
      const truoc = soCu(v.ma, ngay); db.prepare('DELETE FROM so WHERE don_vi=? AND ngay=?').run(v.ma, ngay);
      for (const bp of boPhan(v)) for (const c of ch.chi_tieu) { const g = c.ma === 'doanh_thu' && coBH.has(bp) ? truoc.find(x => x.bo_phan === bp && x.chi_tieu === c.ma)?.gia_tri ?? 0 : b.so?.[bp]?.[c.ma]; if (typeof g !== 'number' || !isFinite(g)) loi(`${bp}: chưa nhập ${c.ten}. Không phát sinh thì ghi 0.`); if (g < 0 && c.ma !== 'doanh_thu') loi(`${bp}: ${c.ten} không được âm.`); db.prepare('INSERT INTO so VALUES(?,?,?,?,?)').run(v.ma, bp, ngay, c.ma, g); }
      db.prepare('INSERT INTO nop VALUES(?,?,?,?,?) ON CONFLICT(don_vi,ngay) DO UPDATE SET lan=excluded.lan,nguoi=excluded.nguoi,luc=excluded.luc').run(v.ma, ngay, (cu?.lan ?? 0) + 1, nguoi, luc());
      ghiLS(nguoi, v.ma, ngay, cu ? 'Sửa số trong ngày' : 'Nhập số trong ngày', cu ? truoc : null, soCu(v.ma, ngay)); return { lan: (cu?.lan ?? 0) + 1 };
    }),
    ghiPhieu: b => gd(() => {
      const v = donVi(b.don_vi), nguoi = chu(b.nguoi, 'người nhập'), dl = tatCa(), cu = loiCT(dl, v), p = dungPhieu(b, v, dl); const so = soMoi(dl.phieu, 'so_phieu', v.ma, dauPhieu(p)), id = themPhieu({ ...p, nguoi }, so); kiemTon(v.ma); { const m = loiMoi(cu, loiCT(tatCa(), v)); if (m.length) loi(m[0]); } ghiLS(nguoi, v.ma, p.ngay, `${ch.loai_phieu[p.loai].ten}: ${so}`, null, p.dong); return { id, so_phieu: so };
    }),
    huyPhieu: b => gd(() => {
      const nguoi = chu(b.nguoi, 'người hủy'), ly = chu(b.ly_do, 'lý do hủy', 200), p = db.prepare('SELECT * FROM phieu WHERE id=?').get(b.id ?? 0) ?? loi('Không tìm thấy phiếu.'); if (p.huy) loi('Phiếu này đã hủy rồi.'); ngayHop(p.ngay, p.don_vi); const cu = loiCT(tatCa(), kho[p.don_vi]);
      db.prepare('UPDATE phieu SET huy=1 WHERE id=?').run(p.id); kiemTon(p.don_vi); const m = loiMoi(cu, loiCT(tatCa(), kho[p.don_vi])); if (m.length) loi(`Chưa hủy được. ${m[0]}`); ghiLS(nguoi, p.don_vi, p.ngay, `Hủy phiếu ${p.so_phieu}: ${ly}`, null, null); return { ok: true };
    }),
    ghiCT: b => gd(() => { const v = donVi(b.don_vi), nguoi = chu(b.nguoi, 'người nhập'), r = lapCT(v, b); r.forEach((x, i) => { if (x.loi) loi(r.length > 1 ? `Phiếu thứ ${i + 1}: ${x.loi}` : x.loi); });
      let tep = 0; if (b.tep) { const nd = String(b.tep.noi_dung ?? ''); if (!/^[A-Za-z0-9+/]+=*$/.test(nd)) loi('Tệp gốc không đọc được.'); if (nd.length > ct.toi_da_tep * 4 / 3 + 4) loi(`Tệp gốc lớn quá ${Math.round(ct.toi_da_tep / 1e6)} MB.`); tep = Number(db.prepare('INSERT INTO ct_tep(don_vi,ten,noi_dung,nguoi,luc) VALUES(?,?,?,?,?)').run(v.ma, chu(b.tep.ten, 'tên tệp', 200), nd, nguoi, luc()).lastInsertRowid); }
      for (const { nm, c, nho } of r) { if (nm) { const { so_phieu, id, huy, ...p } = nm; themPhieu({ ...p, nguoi }, so_phieu); ghiLS(nguoi, v.ma, p.ngay, `${ch.loai_phieu.NM.ten}: ${so_phieu}`, null, p.dong); } for (const [t, m] of nho) db.prepare('INSERT INTO ma_hang VALUES(?,?,?,?) ON CONFLICT(nganh,ncc,ten_hang) DO UPDATE SET ma_vt=excluded.ma_vt').run(v.nganh, c.ma_ncc, t, m); const { id, huy, ...x } = c; themCT({ ...x, tep, nguoi }); ghiLS(nguoi, v.ma, c.ngay, `${ct.loai[c.loai].ten}: ${c.so_ct}`, null, LOAI_SX.includes(c.loai) ? tomSX(c) : [{ nhan: c.so_hd ? `Hóa đơn ${c.so_hd}` : 'Số tiền', gia_tri: c.tong ?? c.so_tien }]); }
      return { ds: r.map(x => ({ so_ct: x.c.so_ct, so_phieu: x.nm?.so_phieu ?? '', nhac: x.nhac })) };
    }),
    suaCT: b => gd(() => {
      const nguoi = chu(b.nguoi, 'người sửa'), dl = tatCa(), c = dl.ct.find(x => x.id === b.id) ?? loi('Không tìm thấy phiếu.'); if (c.huy) loi('Phiếu này đã hủy.'); if (!['DH', 'LS'].includes(c.loai)) loi('Loại phiếu này không sửa được, hãy hủy rồi nhập lại.'); if (c.luc !== b.luc) loi('Phiếu này vừa có người khác sửa. Bấm Tải lại để xem số mới.');
      const v = donVi(c.don_vi), bo = { ...dl, ct: dl.ct.filter(x => x.id !== c.id) }, o = dungCT({ ...Object(b.phieu), loai: c.loai, ngay: c.ngay }, { v, bps: boPhan(v), ct, dmKho, dl: bo, vatTu, loi }), m = loiMoi(loiCT(dl, v), loiCT({ ...dl, ct: [...bo.ct, { ...c, ...o }] }, v)); if (m.length) loi(m[0]); const { loai, ngay, ...x } = o;
      db.prepare('UPDATE ct SET du_lieu=?,nguoi=?,luc=? WHERE id=?').run(JSON.stringify(x), nguoi, luc(), c.id); ghiLS(nguoi, v.ma, c.ngay, `Sửa ${ct.loai[c.loai].ten.toLowerCase()} ${c.so_ct}`, tomSX(c), tomSX({ ...c, ...o })); return { so_ct: c.so_ct };
    }),
    kiemCT: b => ({ ds: lapCT(donVi(b.don_vi), b).map(x => ({ loi: x.loi ?? '', nhac: x.nhac ?? [] })) }),
    huyCT: b => gd(() => {
      const nguoi = chu(b.nguoi, 'người hủy'), ly = chu(b.ly_do, 'lý do hủy', 200), dl = tatCa(), c = dl.ct.find(x => x.id === b.id) ?? loi('Không tìm thấy phiếu.'); if (c.huy) loi('Phiếu này đã hủy rồi.'); ngayHop(c.ngay, c.don_vi); const v = donVi(c.don_vi), cu = loiCT(dl, v);
      db.prepare('UPDATE ct SET huy=1 WHERE id=?').run(c.id); const m = loiMoi(cu, loiCT(tatCa(), v)); if (m.length) loi(`Chưa hủy được, phiếu khác đang dùng số này. ${m[0]}`); ghiLS(nguoi, c.don_vi, c.ngay, `Hủy phiếu ${c.so_ct}: ${ly}`, null, null); return { ok: true };
    }),
    ghiDoiTac: b => gd(() => {
      const nguoi = chu(b.nguoi, 'người nhập'), L = ['khach', 'ncc'].includes(b.loai) ? b.loai : loi('Loại không đúng.'), ten = chu(b.ten, 'tên', 200), mst = String(b.mst ?? '').replace(/\s/g, ''), dl = tatCa(), ds = L === 'khach' ? dsKhach(ct, dl) : dsNCC(ct, dmKho, dl); if (mst && !/^\d{10}(-?\d{3})?$|^\d{12}$/.test(mst)) loi('Mã số thuế không đúng.'); const cu = ds.find(x => mst && x.mst === mst); if (cu) loi(`Mã số thuế này đã có: ${cu.ma}, ${cu.ten}.`);
      const han = b.han_no ?? ct.han_no; if (!Number.isInteger(han) || han < 0 || han > 365) loi('Số ngày nợ phải từ 0 đến 365.'); const D = L === 'khach' ? 'KH' : 'NCC-', n = ds.reduce((a, x) => Math.max(a, +(/(\d+)$/.exec(x.ma)?.[1] ?? 0)), 0) + 1, ma = D + String(n).padStart(2, '0'); db.prepare('INSERT INTO doi_tac VALUES(?,?,?,?,?,?,?)').run(L, ma, ten, mst, han, nguoi, luc()); return { ma };
    }),
    docTep: id => db.prepare('SELECT * FROM ct_tep WHERE id=?').get(id) ?? loi('Không tìm thấy tệp.'),
    ghiGiaiTrinh: b => gd(() => {
      const nhacNop = b.ma === 'THIEU_SO' && tgd?.thieu_so, v = nhacNop && dm && Object.hasOwn(dm.don_vi, b.don_vi) ? { ma: b.don_vi } : donVi(b.don_vi), t = Number.isInteger(b.thang) && b.thang >= 1 && b.thang <= 12 ? b.thang : loi('Tháng không đúng.'), nguoi = chu(b.nguoi, 'người ghi'), tt = cauHinh.trang_thai_giai_trinh;
      const viec = nhacNop ? nhacNop.ten.toLowerCase() : Object.hasOwn(cauHinh.giai_trinh, b.ma) ? `giải trình ${b.ma}` : Object.hasOwn(tgd?.viec ?? {}, b.ma) ? tgd.viec[b.ma].ten.toLowerCase() : loi('Khoản này không nằm trong danh sách phải giải trình.');
      if (!tt.includes(b.trang_thai)) loi('Chọn trạng thái.'); const lam = b.trang_thai !== tt[0], nn = lam || b.nguyen_nhan ? chu(b.nguyen_nhan, 'nguyên nhân', 500) : '', pt = lam || b.phu_trach ? chu(b.phu_trach, 'người phụ trách') : '', han = b.han || (lam ? loi('Chưa chọn hạn xử lý.') : '');
      if (han && (!/^\d{4}-\d{2}-\d{2}$/.test(han) || isNaN(Date.parse(han)) || new Date(han + 'T00:00:00Z').toISOString().slice(0, 10) !== han)) loi('Hạn xử lý không đúng.');
      const cu = db.prepare('SELECT * FROM giai_trinh WHERE don_vi=? AND thang=? AND ma=?').get(v.ma, t, b.ma); if ((cu?.lan ?? 0) !== b.lan) loi('Khoản này vừa có người khác sửa. Đóng lại rồi mở ra để xem nội dung mới.');
      db.prepare('INSERT INTO giai_trinh VALUES(?,?,?,?,?,?,?,?,?,?) ON CONFLICT DO UPDATE SET nguyen_nhan=excluded.nguyen_nhan,phu_trach=excluded.phu_trach,han=excluded.han,trang_thai=excluded.trang_thai,lan=excluded.lan,nguoi=excluded.nguoi,luc=excluded.luc').run(v.ma, t, b.ma, nn, pt, han, b.trang_thai, (cu?.lan ?? 0) + 1, nguoi, luc());
      const ta = x => `${x.trang_thai}${x.han ? `, hạn ${x.han.split('-').reverse().join('/')}` : ''}${x.nguyen_nhan ? `, ${x.nguyen_nhan}` : ''}`; ghiLS(nguoi, v.ma, ngayCuoiThang(nam, t), `Tháng ${t}, ${viec}: ${ta({ trang_thai: b.trang_thai, han, nguyen_nhan: nn })}${cu ? ` (trước đó: ${ta(cu)})` : ''}`, null, null); return { lan: (cu?.lan ?? 0) + 1 };
    }),
    ghiTienNo: b => gd(() => {
      const v = donVi(b.don_vi), ngay = ngayHop(b.ngay, v.ma), nguoi = chu(b.nguoi, 'người nhập'), ds = Object.entries(Object(b.bang)); if (!ds.length) loi('Chưa có danh sách nào để lưu.'); const ra = {}, loiCu = loiCT(tatCa(), v);
      for (const [m, dong] of ds) {
        const q = Object.hasOwn(cn.bang, m) ? cn.bang[m] : loi('Danh sách không đúng.'); if (!Array.isArray(dong)) loi(`${q.ten}: dữ liệu không đúng.`);
        const cu = db.prepare('SELECT * FROM cn_nop WHERE don_vi=? AND ngay=? AND bang=?').get(v.ma, ngay, m); if ((cu?.lan ?? 0) !== b.lan?.[m]) loi(`Danh sách ${q.ten} vừa có người khác sửa. Bấm Tải lại để xem số mới rồi nhập tiếp.`);
        const r = kiemBang(cn, m, [q.cot.map(c => c.ma), ...dong.map(d => q.cot.map(c => ['string', 'number'].includes(typeof d?.[c.ma]) ? d[c.ma] : ''))], ngay); if (r.loi.length) { const x = r.loi[0]; loi(`${q.ten}, dòng ${x.dong - 1}, ${x.cot}: ${x.noi_dung}.`); } if (r.soDong !== dong.length) loi(`${q.ten}: có dòng trống.`);
        const ta = ds => [{ nhan: `${q.ten}, số dòng`, gia_tri: ds.length }, ...Object.entries(tongBang(m, ds, ngay)).slice(0, 2).map(([k, g]) => ({ nhan: { tien: 'Tổng tiền', vay_ngan: 'Vay ngắn hạn', vay_dai: 'Vay dài hạn', han_muc: 'Hạn mức', phai_thu: 'Phải thu', qua_han: 'Quá hạn', phai_tra: 'Phải trả', tra_qua_han: 'Quá hạn', thu_khac: 'Thu', chi_khac: 'Chi' }[k], gia_tri: g }))];
        const truoc = cu ? db.prepare('SELECT * FROM cn_dong WHERE don_vi=? AND ngay=? AND bang=? ORDER BY stt').all(v.ma, ngay, m).map(x => JSON.parse(x.du_lieu)) : null; ra[m] = (cu?.lan ?? 0) + 1; luuCN(v.ma, ngay, m, r.dong, nguoi, ra[m]); db.prepare('DELETE FROM cn_dc WHERE don_vi=? AND ngay=? AND bang=?').run(v.ma, ngay, m); const dc = !!b.doi_chieu && TU_PHIEU.includes(m) && docCN().some(x => x.don_vi === v.ma && x.bang === m && x.ngay < ngay && x.lam_goc); if (dc) db.prepare('INSERT INTO cn_dc VALUES(?,?,?)').run(v.ma, ngay, m); ghiLS(nguoi, v.ma, ngay, `${cu ? 'Sửa' : 'Nhập'} danh sách ${q.ten}${dc ? ' (chỉ để đối chiếu)' : ''}`, truoc && ta(truoc), ta(r.dong));
      }
      const m = loiMoi(loiCu, loiCT(tatCa(), v)); if (m.length) loi(`Danh sách này không khớp với phiếu đã nhập. ${m[0]}`); return { lan: ra };
    }),
    khoiPhuc: () => gd(() => { xoaHet(); napMau(mau); return { ok: true }; }),
    napThuChot: () => gd(() => {
      xoaHet(); napMau(mauDu()); const N = 'Số minh họa', t = 10, nap = (v, hs) => { const T = tinh(v, t); ky.so(v, t, N, { dau: T.dauSo, o: soKTMau(T, cauHinh, hs) }); }, xn = (v, ds) => ds.forEach(m => ky.xacNhan(v, t, N, { bo_phan: m, dau: tinh(v, t).xacNhan.find(b => b.ma === m).dau }));
      nap(kho.DV_GO3, 1.002); xn(kho.DV_GO3, cc.bo_phan.map(b => b.ma)); ky.chot(kho.DV_GO3, t, N, { dau: tinh(kho.DV_GO3, t).dau, ly_do: 'Lệch nhỏ do giá xuất, số minh họa' }); nap(kho.DV_GO1, 1.012); xn(kho.DV_GO1, ['KD', 'NS']); return { ok: true };
    })
  };
}
