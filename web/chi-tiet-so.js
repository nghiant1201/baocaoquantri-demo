import { chiTietSo, SO_XEM } from '../loi/chi-tiet-so.js';
const TRANG = 200;
/** dvs: [{ ma, ten, nganh, so }] như trang đang dùng; loc: { dv, nganh } để mở sẵn một đơn vị hoặc một ngành. */
export function moChiTietSo(cx, ma, { dvs, ngay, loc = {} }) {
  const { $, H, so, luaChon, mo, layDL, CN, CT, DMK, VT, TNO } = cx, S = SO_XEM[ma], vn = d => d.split('-').reverse().join('/'), ty = (x, le = 1) => so(x === null || x === undefined ? null : x / 1e6, le);
  const trongPV = dvs.filter(d => d.so && (!loc.nganh || d.nganh === loc.nganh)), tat = chiTietSo(ma, { dl: layDL(), cn: CN, ct: CT, dmKho: DMK, vatTu: VT, no: TNO, dvs: trongPV, ngay });
  const chua = trongPV.filter(d => d.so[ma] === null).map(d => d.ten), dvCo = [...new Map(tat.map(d => [d.ma_dv, d.don_vi]))], cong = ds => ds.reduce((a, d) => a + d.gt, 0);
  const o = (c, x) => x === null || x === undefined || x === '' ? '–' : c.kieu === 'ngay' ? vn(x) : c.kieu === 'tien' ? ty(x) : c.kieu === 'so' ? so(x, Math.abs(x % 1) > 1e-6 ? 1 : 0) : H(x);
  let chon = loc.dv ?? '';
  mo(`<h2>${H(S.ten)}${loc.nganh ? `, ngành ${H(loc.nganh)}` : ''}, tính đến ${vn(ngay)} (triệu đồng)</h2>${S.ghi_chu ? `<p><b>${H(S.ghi_chu)}</b></p>` : ''}${chua.length ? `<p>Chưa có số: ${H(chua.join(', '))}.</p>` : ''}${dvCo.length > 1 ? `<label class="chondv">Đơn vị<select id="ctDv">${luaChon(dvCo.map(([m, t]) => [m, `${t}: ${ty(cong(tat.filter(d => d.ma_dv === m)))}`]), chon, `Tất cả ${dvCo.length} đơn vị: ${ty(cong(tat))}`)}</select></label>` : ''}<div id="ctBang"></div>`);
  const ve = () => { const ds = chon ? tat.filter(d => d.ma_dv === chon) : tat, phu = c => c.kieu === 'so' || c.kieu === 'tien' ? 'so' : '';
    $('#ctBang').innerHTML = !ds.length ? '<p>Không có khoản nào.</p>' : `<div class="cuon"><table class="khoan"><thead><tr><th>Đơn vị</th>${S.cot.map(c => `<th class="${phu(c)}">${H(c.ten)}</th>`).join('')}<th class="so">${H(S.cot_tien ?? 'Số tiền')}</th></tr></thead><tbody><tr class="tong"><th>Tổng cộng, ${ds.length} khoản</th>${S.cot.map(c => `<td data-ten="${H(c.ten)}" class="${phu(c)}${c.kieu === 'tien' ? '' : ' rong0'}">${c.kieu === 'tien' ? ty(cong(ds.map(d => ({ gt: d[c.ma] ?? 0 })))) : ''}</td>`).join('')}<td class="so" data-ten="${H(S.cot_tien ?? 'Số tiền')}">${ty(cong(ds))}</td></tr>${ds.slice(0, TRANG).map(d => `<tr><th>${H(d.don_vi)}</th>${S.cot.map(c => `<td class="${phu(c)}${c.kieu === 'chu' ? ' xuongdong' : ''}" data-ten="${H(c.ten)}">${o(c, d[c.ma])}</td>`).join('')}<td class="so${d.gt < 0 ? ' vuot' : ''}" data-ten="${H(S.cot_tien ?? 'Số tiền')}">${ty(d.gt)}</td></tr>`).join('')}</tbody></table></div>${ds.length > TRANG ? `<p>Hiện ${TRANG} khoản đầu, tổng vẫn tính đủ ${ds.length} khoản.</p>` : ''}`; };
  ve(); if ($('#ctDv')) $('#ctDv').onchange = e => { chon = e.target.value; ve(); };
}
