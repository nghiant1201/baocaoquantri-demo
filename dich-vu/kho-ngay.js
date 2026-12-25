import { DatabaseSync } from 'node:sqlite'; import { tinhKho } from '../loi/kho-152.js'; import { dienDong } from '../loi/danh-muc-vt.js'; import { tinhChot, soKTMau } from '../loi/chot-ky.js'; import { ngayCuoiThang, thangCua } from '../loi/theo-ngay.js';
export class LoiNhap extends Error {}
const loi = s => { throw new LoiNhap(s); }, chu = (v, ten, dai = 100) => { const s = String(v ?? '').trim(); if (!s) loi(`Chưa nhập ${ten}.`); if (s.length > dai) loi(`${ten} dài quá ${dai} ký tự.`); return s; };

export function moKho(tep, { ch, vatTu, kho, mau, mauDu, dmKho, cc, cauHinh }) {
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
    CREATE TABLE IF NOT EXISTS lich_su(id INTEGER PRIMARY KEY AUTOINCREMENT, luc TEXT, nguoi TEXT, don_vi TEXT, ngay TEXT, viec TEXT, cu TEXT, moi TEXT);`);
  const gd = f => { db.exec('BEGIN IMMEDIATE'); try { const k = f(); db.exec('COMMIT'); return k; } catch (e) { db.exec('ROLLBACK'); throw e; } }, luc = () => new Date().toISOString();
  const ghiLS = (nguoi, dv, ngay, viec, cu, moi) => db.prepare('INSERT INTO lich_su(luc,nguoi,don_vi,ngay,viec,cu,moi) VALUES(?,?,?,?,?,?,?)').run(luc(), nguoi, dv, ngay, viec, cu === null ? null : JSON.stringify(cu), moi === null ? null : JSON.stringify(moi));
  const napMau = (mau) => {
    for (const s of mau.so) db.prepare('INSERT INTO so VALUES(?,?,?,?,?)').run(s.don_vi, s.bo_phan, s.ngay, s.chi_tieu, s.gia_tri);
    for (const k of new Set(mau.so.map(s => `${s.don_vi}|${s.ngay}`))) db.prepare('INSERT INTO nop VALUES(?,?,1,?,?)').run(...k.split('|'), 'Số minh họa', luc());
    for (const t of mau.ton_dau) db.prepare('INSERT INTO ton_dau VALUES(?,?,?,?,?,?)').run(t.don_vi, t.bo_phan, t.ma_vt, t.lo ?? '', t.so_luong, t.gia_tri);
    for (const p of mau.phieu) themPhieu(p, p.so_phieu);
  };
  const themPhieu = (p, so) => {
    const cd = dmKho.lenh.find(l => l.so === p.lenh)?.cong_doan ?? '', id = Number(db.prepare('INSERT INTO phieu(don_vi,so_phieu,loai,ngay,bo_phan,ncc,don_mua,lenh,bo_phan_cp,cong_doan,dien_giai,nguoi,luc) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)').run(p.don_vi, so, p.loai, p.ngay, p.bo_phan, p.ncc ?? '', p.don_mua ?? '', p.lenh ?? '', p.bo_phan_cp ?? '', cd, p.dien_giai ?? '', p.nguoi, luc()).lastInsertRowid);
    for (const d of p.dong) { const t = dienDong(p, vatTu.find(x => x.ma === d.ma_vt), ch); db.prepare('INSERT INTO phieu_dong VALUES(?,?,?,?,?,?,?,?)').run(id, d.ma_vt, d.lo ?? '', d.so_luong, d.don_gia, t.tk_no, t.tk_co, t.nghiep_vu); } return id;
  };
  const docPhieu = dv => { const d = Map.groupBy(db.prepare('SELECT * FROM phieu_dong ORDER BY rowid').all(), x => x.phieu); return db.prepare(`SELECT * FROM phieu ${dv ? 'WHERE don_vi=?' : ''} ORDER BY ngay, id`).all(...(dv ? [dv] : [])).map(p => ({ ...p, dong: (d.get(p.id) ?? []).map(({ phieu, ...x }) => x) })); };
  const tonDau = dv => db.prepare('SELECT * FROM ton_dau WHERE don_vi=?').all(dv);
  if (!db.prepare('SELECT 1 FROM nop LIMIT 1').get() && !db.prepare('SELECT 1 FROM lich_su LIMIT 1').get()) gd(() => napMau(mau));

  const dangChot = (dv, t) => db.prepare('SELECT * FROM ban_chot WHERE don_vi=? AND thang=? AND mo_luc IS NULL').get(dv, t), conMo = (dv, t) => { if (dangChot(dv, t)) loi(`Tháng ${t} của ${kho[dv].ten} đã chốt. Muốn sửa phải mở lại kỳ ở trang Chốt kỳ.`); };
  const thangHop = t => Number.isInteger(t) && t >= thangCua(ch.mo_tu) && t <= 12 ? t : loi('Tháng không đúng.'), ban = r => { const { du_lieu, ...x } = r; return { ...x, ...JSON.parse(du_lieu) }; };
  const tatCa = () => { const b = db.prepare('SELECT * FROM ban_chot ORDER BY id').all().map(ban); return { nop: db.prepare('SELECT * FROM nop').all(), so: db.prepare('SELECT * FROM so').all(), ton_dau: db.prepare('SELECT * FROM ton_dau').all(), phieu: docPhieu(), so_kt: db.prepare('SELECT * FROM so_kt').all(), xac_nhan: db.prepare('SELECT * FROM xac_nhan').all(), chot: b.filter(x => !x.mo_luc), chot_cu: b.filter(x => x.mo_luc) }; };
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
  }, viecKy = f => b => gd(() => f(donVi(b.don_vi), thangHop(b.thang), chu(b.nguoi, 'họ tên người làm'), b)), xoaHet = () => { for (const t of ['phieu_dong', 'phieu', 'so', 'nop', 'ton_dau', 'lich_su', 'so_kt', 'xac_nhan', 'ban_chot']) db.exec(`DELETE FROM ${t}`); };
  const donVi = ma => kho[ma] ?? loi('Đơn vị này chưa có kế hoạch nên chưa nhập được.'), boPhan = v => [...new Set(v.la.map(d => d.bo_phan))];
  const ngayHop = (n, dv) => { if (!/^\d{4}-\d{2}-\d{2}$/.test(n ?? '') || isNaN(Date.parse(n)) || new Date(n + 'T00:00:00Z').toISOString().slice(0, 10) !== n) loi('Ngày không đúng.'); if (n < ch.mo_tu) loi(`Kỳ trước ${ch.mo_tu.split('-').reverse().join('/')} đã khóa.`); if (+n.slice(0, 4) !== nam) loi(`Chỉ nhập được năm ${nam}.`); conMo(dv, thangCua(n)); return n; };
  const soCu = (dv, ngay) => db.prepare('SELECT bo_phan,chi_tieu,gia_tri FROM so WHERE don_vi=? AND ngay=? ORDER BY 1,2').all(dv, ngay);
  const kiemTon = dv => { const k = tinhKho({ tonDau: tonDau(dv), phieu: docPhieu(dv), vatTu }); if (k.loi.length) loi(k.loi[0]); };

  return {
    dong: () => db.close(),
    tatCa, ghiSoKT: viecKy(ky.so), xacNhan: viecKy(ky.xacNhan), chotKy: viecKy(ky.chot), moLai: viecKy(ky.moLai),
    lichSu: dv => db.prepare('SELECT * FROM lich_su WHERE don_vi=? ORDER BY id DESC LIMIT 50').all(dv),
    ghiSo: b => gd(() => {
      const v = donVi(b.don_vi), ngay = ngayHop(b.ngay, v.ma), nguoi = chu(b.nguoi, 'người nhập'), cu = db.prepare('SELECT * FROM nop WHERE don_vi=? AND ngay=?').get(v.ma, ngay);
      if ((cu?.lan ?? 0) !== b.lan) loi('Ngày này vừa có người khác sửa. Bấm Tải lại để xem số mới rồi nhập tiếp.');
      const truoc = soCu(v.ma, ngay); db.prepare('DELETE FROM so WHERE don_vi=? AND ngay=?').run(v.ma, ngay);
      for (const bp of boPhan(v)) for (const c of ch.chi_tieu) { const g = b.so?.[bp]?.[c.ma]; if (typeof g !== 'number' || !isFinite(g)) loi(`${bp}: chưa nhập ${c.ten}. Không phát sinh thì ghi 0.`); if (g < 0 && c.ma !== 'doanh_thu') loi(`${bp}: ${c.ten} không được âm.`); db.prepare('INSERT INTO so VALUES(?,?,?,?,?)').run(v.ma, bp, ngay, c.ma, g); }
      db.prepare('INSERT INTO nop VALUES(?,?,?,?,?) ON CONFLICT(don_vi,ngay) DO UPDATE SET lan=excluded.lan,nguoi=excluded.nguoi,luc=excluded.luc').run(v.ma, ngay, (cu?.lan ?? 0) + 1, nguoi, luc());
      ghiLS(nguoi, v.ma, ngay, cu ? 'Sửa số trong ngày' : 'Nhập số trong ngày', cu ? truoc : null, soCu(v.ma, ngay)); return { lan: (cu?.lan ?? 0) + 1 };
    }),
    ghiPhieu: b => gd(() => {
      const v = donVi(b.don_vi), ngay = ngayHop(b.ngay, v.ma), nguoi = chu(b.nguoi, 'người nhập'), l = Object.hasOwn(ch.loai_phieu, b.loai) ? ch.loai_phieu[b.loai] : loi('Loại phiếu không đúng.'), bp = b.bo_phan, can = l.bat_buoc, laNM = b.loai === 'NM', cho = b.loai === 'XS' || b.loai === 'NL';
      if (!boPhan(v).includes(bp)) loi('Chọn nhà máy.');
      const chon = (ma, ds, ten, bat) => { if (!ma) return bat ? loi(`Chưa chọn ${ten}.`) : undefined; return ds.find(x => (x.so ?? x.ma) === ma) ?? loi(`${ten[0].toUpperCase()}${ten.slice(1)} không có trong danh mục của ${bp}.`); }, cuaNM = ds => ds.filter(x => x.don_vi === v.ma && x.bo_phan === bp);
      const dm = laNM ? chon(b.don_mua, dmKho.don_mua.filter(x => x.don_vi === v.ma), 'đơn mua', can.includes('don_mua')) : undefined, ncc = laNM ? chon(dm?.ncc ?? b.ncc, dmKho.nha_cung_cap, 'nhà cung cấp', can.includes('ncc')) : undefined;
      if (dm && b.ncc && b.ncc !== dm.ncc) loi('Nhà cung cấp không khớp với đơn mua.'); if (cho && b.lenh && b.bo_phan_cp) loi('Chỉ chọn lệnh sản xuất hoặc bộ phận, không chọn cả hai.');
      const lenh = cho ? chon(b.lenh, cuaNM(dmKho.lenh), 'lệnh sản xuất', false) : undefined, cp = cho ? chon(b.bo_phan_cp, cuaNM(dmKho.bo_phan_cp), 'bộ phận', false) : undefined; if (cho && can.includes('noi_nhan') && !lenh && !cp) loi('Chưa chọn lệnh sản xuất hoặc bộ phận.');
      const dg = can.includes('dien_giai') || b.dien_giai ? chu(b.dien_giai, 'diễn giải', 200) : '';
      if (!Array.isArray(b.dong) || !b.dong.length) loi('Phiếu chưa có dòng vật tư nào.'); if (b.dong.length > 200) loi('Một phiếu tối đa 200 dòng.');
      const dong = b.dong.map((d, i) => { const x = vatTu.find(y => y.ma === d.ma_vt && y.nganh === v.nganh) ?? loi(`Dòng ${i + 1}: mã vật tư không có trong danh mục ngành ${v.nganh}.`); if (!x.con_dung && laNM) loi(`Dòng ${i + 1}: mã ${x.hien} đã ngừng dùng.`); const lo = x.quan_ly_lo ? chu(d.lo, `số lô ở dòng ${i + 1}`, 30) : ''; if (!x.quan_ly_lo && d.lo) loi(`Dòng ${i + 1}: mã ${x.hien} không quản lý lô.`); if (lo.includes('|')) loi(`Dòng ${i + 1}: số lô không dùng dấu |.`); if (!(d.so_luong > 0) || !isFinite(d.so_luong)) loi(`Dòng ${i + 1}: số lượng phải lớn hơn 0.`); if (b.loai === 'NM' && (!(d.don_gia > 0) || !isFinite(d.don_gia))) loi(`Dòng ${i + 1}: đơn giá phải lớn hơn 0.`); return { ma_vt: x.ma, lo, so_luong: d.so_luong, don_gia: b.loai === 'NM' ? d.don_gia : 0 }; });
      const dau = `${b.loai}-${ngay.slice(2, 4)}${ngay.slice(5, 7)}-`, n = db.prepare("SELECT COUNT(*) n FROM phieu WHERE don_vi=? AND so_phieu LIKE ? || '%'").get(v.ma, dau).n + 1, so = dau + String(n).padStart(3, '0');
      const id = themPhieu({ don_vi: v.ma, loai: b.loai, ngay, bo_phan: bp, ncc: ncc?.ma, don_mua: dm?.so, lenh: lenh?.so, bo_phan_cp: cp?.ma, dien_giai: dg, nguoi, dong }, so); kiemTon(v.ma); ghiLS(nguoi, v.ma, ngay, `${l.ten}: ${so}`, null, dong); return { id, so_phieu: so };
    }),
    huyPhieu: b => gd(() => {
      const nguoi = chu(b.nguoi, 'người hủy'), ly = chu(b.ly_do, 'lý do hủy', 200), p = db.prepare('SELECT * FROM phieu WHERE id=?').get(b.id ?? 0) ?? loi('Không tìm thấy phiếu.'); if (p.huy) loi('Phiếu này đã hủy rồi.'); ngayHop(p.ngay, p.don_vi);
      db.prepare('UPDATE phieu SET huy=1 WHERE id=?').run(p.id); kiemTon(p.don_vi); ghiLS(nguoi, p.don_vi, p.ngay, `Hủy phiếu ${p.so_phieu}: ${ly}`, null, null); return { ok: true };
    }),
    khoiPhuc: () => gd(() => { xoaHet(); napMau(mau); return { ok: true }; }),
    napThuChot: () => gd(() => {
      xoaHet(); napMau(mauDu()); const N = 'Số minh họa', t = 10, nap = (v, hs) => { const T = tinh(v, t); ky.so(v, t, N, { dau: T.dauSo, o: soKTMau(T, cauHinh, hs) }); }, xn = (v, ds) => ds.forEach(m => ky.xacNhan(v, t, N, { bo_phan: m, dau: tinh(v, t).xacNhan.find(b => b.ma === m).dau }));
      nap(kho.GO_3, 1.002); xn(kho.GO_3, cc.bo_phan.map(b => b.ma)); ky.chot(kho.GO_3, t, N, { dau: tinh(kho.GO_3, t).dau, ly_do: 'Lệch nhỏ do giá xuất, số minh họa' }); nap(kho.GO_1, 1.012); xn(kho.GO_1, ['KD', 'NS']); return { ok: true };
    })
  };
}
