import { goi } from './nhap-ngay.js';
export const timGT = (dl, don_vi, thang, ma) => dl?.giai_trinh?.find(x => x.don_vi === don_vi && x.thang === thang && x.ma === ma);
export const chuHan = (x, cx, ngay) => { const tt = cx.CAY.trang_thai_giai_trinh, t = x?.trang_thai ?? tt[0], qua = x?.han && ngay && x.han < ngay && t !== tt.at(-1); return { t, han: x?.han ? x.han.split('-').reverse().join('/') : '', qua, lop: qua || t === tt[0] ? 'vuot' : t === tt.at(-1) ? 'tot2' : 'uoc' }; };
let nguoi = '';
export function moGiaiTrinh(cx, { ma_dv, don_vi, ma, ten, thang, phu_trach }, xong) {
  const { $, H, luaChon, CAY, mo } = cx, cu = timGT(cx.layDL(), ma_dv, thang, ma), tt = CAY.trang_thai_giai_trinh;
  mo(`<h2>${H(don_vi)}: ${H(ten)}, tháng ${thang}</h2><div id="gLoi"></div><div class="luoi gt"><label>Người phụ trách<input id="gPt" maxlength="100" value="${H(cu?.phu_trach || phu_trach || '')}"></label><label>Hạn xử lý<input id="gHan" type="date" value="${H(cu?.han ?? '')}"></label><label>Trạng thái<select id="gTt">${luaChon(tt.map(x => [x, x]), cu?.trang_thai ?? tt[1])}</select></label><label>Người ghi<input id="gNg" maxlength="100" value="${H(nguoi)}"></label><label class="rong">Nguyên nhân, hướng xử lý<textarea id="gNn" maxlength="500">${H(cu?.nguyen_nhan ?? '')}</textarea></label></div>${cu ? `<p>${H(cu.nguoi)} ghi lần ${cu.lan} lúc ${new Date(cu.luc).toLocaleString('vi-VN')}.</p>` : ''}<p><button class="chinh" id="gLuu">Lưu</button></p>`);
  $('#gLuu').onclick = async e => {
    const nut = e.target; nguoi = $('#gNg').value; nut.disabled = true;
    try { await goi('giai-trinh', { don_vi: ma_dv, thang, ma, phu_trach: $('#gPt').value, han: $('#gHan').value, trang_thai: $('#gTt').value, nguyen_nhan: $('#gNn').value, nguoi, lan: cu?.lan ?? 0 }); const d = await goi('ngay'); cx.layLai(d); $('#hop').close(); xong(); }
    catch (x) { nut.disabled = false; $('#gLoi').innerHTML = `<div class="loi" role="alert">${H(x.message)}</div>`; }
  };
}
