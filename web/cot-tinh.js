import { xoay, kiemCongThuc, hamCua } from '../loi/phan-tich.js'; import { HAM, LoiCongThuc, docCongThuc, doiTen, phanCua } from '../loi/cong-thuc.js';
const Y = { TONG: 'tổng của cả cột', CUNGKY: 'cùng kỳ năm trước', KEHOACH: 'kế hoạch', LUYKE: 'cộng dồn từ đầu năm' };
export const tenThanhPhan = (x, ten) => x.h ? `${ten}, ${Y[x.h]}` : ten;
/** sua: chỉ tiêu đang sửa hoặc null. luu(c), xoa(ma) do trang Phân tích lo; dungO(ma) trả về nơi đang dùng cột này. */
export function moCotTinh(cx, { sua = null, ds, mau, yc, giu, keHoach, tenDong, luu, xoa, dungO }) {
  const { $, H, so, luaChon, mo } = cx, khac = ds.filter(c => c.ma !== sua?.ma), dung = khac.filter(c => !hamCua(c.ma, ds).length), ten = m => ds.find(c => c.ma === m)?.ten ?? m;
  mo(`<h2>${sua ? 'Sửa cột tính' : 'Thêm cột tính'}</h2>
  ${sua ? '' : `<div class="hang cotmau"><label>Tính cho<select id="ctX">${luaChon(dung.map(c => [c.ma, c.ten]), yc.chi_tieu.find(m => dung.some(c => c.ma === m)) ?? dung[0].ma)}</select></label><div class="hang">${mau.map((m, i) => `<button data-mc="${i}">${H(m.ten)}</button>`).join('')}</div></div>`}
  <div class="luoi ctdau"><label>Tên cột<input id="ctTen" maxlength="60" value="${H(sua?.ten ?? '')}"></label><label>Hiển thị<select id="ctHien">${luaChon([['so', 'Số'], ['pt', 'Phần trăm']], sua?.hien ?? 'so')}</select></label><label>Số lẻ<select id="ctLe">${luaChon(['0', '1', '2', '3'].map(x => [x, x]), String(sua?.le ?? 1))}</select></label></div>
  <label>Công thức<input id="ctCt" maxlength="500" autocomplete="off" spellcheck="false" placeholder="Ví dụ: [Doanh thu] ÷ [Container quy đổi]" value="${H(sua ? doiTen(sua.cong_thuc, ds, 'ten') : '')}"></label>
  <div class="hang chen" role="group" aria-label="Chèn vào công thức">${khac.map(c => `<button data-ch="[${H(c.ten)}]">${H(c.ten)}</button>`).join('')}</div>
  <div class="hang chen phep" role="group" aria-label="Phép tính">${['+', '−', '×', '÷', '(', ')', '%'].map(x => `<button data-ch=" ${x} " aria-label="Chèn dấu ${x}">${x}</button>`).join('')}${Object.entries(HAM).map(([h, t]) => `<button data-ham="${t}" title="${H(Y[h])}">${H(t)}</button>`).join('')}</div>
  <p>TỔNG là tổng của cả cột, LŨY KẾ là cộng dồn từ đầu năm. Bấm TỔNG, CÙNG KỲ, KẾ HOẠCH hoặc LŨY KẾ rồi bấm một chỉ tiêu. Số lẻ viết bằng dấu phẩy.</p>
  <div id="ctThu" aria-live="polite"></div>
  <p class="hang"><button class="chinh" id="ctLuu">${sua ? 'Lưu' : 'Thêm vào bảng'}</button>${sua ? '<button id="ctXoa">Xóa hẳn cột này</button>' : ''}</p>`);
  const o = $('#ctCt'); let hop = null;
  const chen = s => { const a = o.selectionStart ?? o.value.length, b = o.selectionEnd ?? a; o.value = (o.value.slice(0, a) + s + o.value.slice(b)); const p = a + s.length; o.focus(); o.setSelectionRange(p, p); thu(); };
  const thu = () => {
    hop = null; $('#ctLuu').disabled = true; if (!o.value.trim()) { $('#ctThu').innerHTML = ''; return; }
    try {
      const chu = o.value.trim(); docCongThuc(chu, khac); const c = { ma: sua?.ma ?? 'rieng_' + Date.now(), ten: $('#ctTen').value.trim(), kieu: 'cong_thuc', cong_thuc: doiTen(chu, khac, 'ma'), hien: $('#ctHien').value, le: +$('#ctLe').value }, dvt = kiemCongThuc(c, khac); c.dvt = c.hien === 'pt' ? '%' : dvt;
      const phan = phanCua(docCongThuc(c.cong_thuc, khac)), DS = [...khac, c], k = xoay({ thucHien: giu, keHoach, chiTieu: DS, yc: { ...yc, cot: [], so_sanh: '', chi_tieu: [c.ma] } }), hang = [['Tổng cộng', k.tong[c.ma]], ...k.dong.slice(0, 4).map(d => [tenDong(d), d.tong[c.ma]])], duoi = c.hien === 'pt' ? '%' : '', trong = hang.every(h => h[1].th === null), vi = k.canhBao.length ? ' Kỳ đang xem chưa đủ số năm trước, hoặc kế hoạch chưa lập theo cách chia này.' : ' Có chỗ thiếu số, chia cho 0, hoặc đang gồm nhiều ngành khác đơn vị tính.';
      $('#ctThu').innerHTML = `<div class="tot"><b>Xem thử${c.hien === 'pt' ? ' (%)' : dvt ? ` (${H(dvt)})` : ''}</b>${trong ? `<br><b>Đang trống.</b>${vi}` : ''}</div><div class="cuon"><table><thead><tr><th></th>${phan.map(x => `<th class="so">${H(tenThanhPhan(x, ten(x.ma)))}</th>`).join('')}<th class="so">Kết quả</th></tr></thead><tbody>${hang.map(([t, x], i) => `<tr${i ? '' : ' class="tong"'}><th>${H(t)}</th>${x.phan().map(p => `<td class="so">${so(p.v, ds.find(c => c.ma === p.ma).le)}</td>`).join('')}<td class="so"><b>${x.th === null ? '–' : so(x.th, c.le) + duoi}</b></td></tr>`).join('')}</tbody></table></div>`;
      hop = c; $('#ctLuu').disabled = false;
    } catch (e) { if (!(e instanceof LoiCongThuc)) throw e; $('#ctThu').innerHTML = `<div class="canh">${H(e.message)}</div>`; }
  };
  o.oninput = $('#ctHien').onchange = $('#ctLe').onchange = thu;
  document.querySelectorAll('[data-ch]').forEach(b => b.onclick = () => chen(b.dataset.ch)); document.querySelectorAll('[data-ham]').forEach(b => b.onclick = () => { chen(`${b.dataset.ham}()`); const p = o.selectionStart - 1; o.setSelectionRange(p, p); });
  document.querySelectorAll('[data-mc]').forEach(b => b.onclick = () => { const m = mau[b.dataset.mc], x = ten($('#ctX').value); o.value = m.cong_thuc.replaceAll('{x}', `[${x}]`); $('#ctTen').value = `${x}, ${m.ten[0].toLowerCase()}${m.ten.slice(1)}`; $('#ctHien').value = m.hien; $('#ctLe').value = String(m.le ?? ds.find(c => c.ma === $('#ctX').value).le); thu(); });
  $('#ctLuu').onclick = () => { thu(); if (!hop) return; const t = $('#ctTen').value.trim(); if (!t) { $('#ctTen').focus(); return alert('Đặt tên cho cột.'); } if (/[[\]]/.test(t)) return alert('Tên cột không dùng dấu ngoặc vuông.'); if (khac.some(c => c.ten.trim().toLowerCase() === t.toLowerCase())) return alert('Tên này đã có, đặt tên khác.'); if (luu({ ...hop, ten: t })) $('#hop').close(); };
  if ($('#ctXoa')) $('#ctXoa').onclick = () => { const d = dungO(sua.ma); if (d.length) return alert(`Chưa xóa được, cột đang dùng ở: ${d.join(', ')}.`); if (!confirm(`Xóa hẳn cột "${sua.ten}"?`)) return; $('#hop').close(); xoa(sua.ma); };
  thu();
}
