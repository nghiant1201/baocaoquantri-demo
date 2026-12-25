import { cauXu } from './do-luong.js';
export function nhanDinh(cx, G, S) {
  const { so, TG } = cx, { R, T, s } = G, cau = [], tr = v => so(v === null || v === undefined ? null : v / 1e6), pt = (a, b) => a === null || a === undefined || !(b > 0) ? '–' : so(a / b * 100, 1) + '%', them = (loai, muc, chu) => cau.push({ loai, muc, chu }), B = S.duBao.tong.LN, n = S.do.tong.nay, N = R.nhanTong, xau = (x, dau = ', nặng nhất ') => x?.xau && R.dv.filter(d => d.co).length > 1 ? `${dau}${x.xau.ten} ${x.xau.chu}` : '';
  if (T.ln.th !== null && T.ln.kh > 0) them('ln', N.ln.muc, `Lợi nhuận lũy kế ${tr(T.ln.th)} triệu đồng, đạt ${pt(T.ln.th, T.ln.kh)} kế hoạch cùng thời gian${xau(N.ln, ', thấp nhất ')}.`);
  if (B.duBao !== null && B.kh > 0) them('du_bao', S.dat(B.duBao / B.kh), `Dự báo cả năm ${tr(B.duBao)} triệu đồng, đạt ${pt(B.duBao, B.kh)} kế hoạch, ${B.duBao < B.kh ? 'thiếu' : 'vượt'} ${tr(Math.abs(B.duBao - B.kh))} triệu.`);
  if (s && s.con_30 !== null) { const am = R.dv.filter(d => d.so && d.so.con_30 !== null && d.so.con_30 < TG.tien_toi_thieu); them('tien', am.length ? 2 : 0, am.length ? `${am.map(d => `${d.ten} dự kiến ${d.so.con_30 < 0 ? 'thiếu' : 'chỉ còn'} ${tr(Math.abs(d.so.con_30))} triệu đồng`).join(', ')} trong 30 ngày tới.` : `Mọi đơn vị đủ tiền trong 30 ngày tới, dự kiến còn ${tr(s.con_30)} triệu đồng.`); }
  if (s?.phai_thu) them('no', N.no.muc, `Phải thu ${tr(s.phai_thu)} triệu đồng, quá hạn ${tr(s.qua_han)}, bằng ${pt(s.qua_han, s.phai_thu)}${xau(N.no)}${n.thu_ngay === null ? '' : `; thu nợ bình quân ${so(n.thu_ngay)} ngày`}.`);
  if (s?.ton) { const x = cauXu(cx, S, 'ton'); them('ton', Math.max(S.do.tong.muc.ton ?? 0, x?.muc ?? 0), `Tồn kho ${tr(s.ton)} triệu đồng${n.ton_ngay === null ? '' : `, đủ dùng ${so(n.ton_ngay)} ngày`}.${x ? ` Riêng ${S.do.duDV.length} đơn vị đủ số: ${x.chu[0].toLowerCase() + x.chu.slice(1)}` : ''}`); }
  return cau.sort((a, b) => (b.muc ?? -1) - (a.muc ?? -1));
}
