const giai = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&amp;/g, '&');
const chu = x => [...x.replace(/<rPh[\s\S]*?<\/rPh>/g, '').matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map(m => giai(m[1])).join('');
async function moZip(buf) {
  const v = new DataView(buf), u = new Uint8Array(buf); let e = buf.byteLength - 22;
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('Tệp không phải .xlsx (nếu là .xls cũ, hãy lưu lại dạng .xlsx)');
  let p = v.getUint32(e + 16, true); const n = v.getUint16(e + 10, true), tep = {};
  for (let i = 0; i < n; i++) {
    const kieu = v.getUint16(p + 10, true), nen = v.getUint32(p + 20, true), a = v.getUint16(p + 28, true), b = v.getUint16(p + 30, true), c = v.getUint16(p + 32, true), o = v.getUint32(p + 42, true);
    const ten = new TextDecoder().decode(u.subarray(p + 46, p + 46 + a));
    tep[ten] = async () => {
      const d = o + 30 + v.getUint16(o + 26, true) + v.getUint16(o + 28, true), duLieu = u.slice(d, d + nen);
      if (!kieu) return new TextDecoder().decode(duLieu);
      return new Response(new Blob([duLieu]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
    };
    p += 46 + a + b + c;
  }
  return tep;
}
const soCot = r => [...r.replace(/\d/g, '')].reduce((s, c) => s * 26 + c.charCodeAt(0) - 64, 0) - 1;
/** Trả về { tenSheet: [[ô, ô...], ...] } */
export async function docXlsx(buf) {
  const z = await moZip(buf), wb = await z['xl/workbook.xml'](), rel = await z['xl/_rels/workbook.xml.rels']();
  const ss = z['xl/sharedStrings.xml'] ? [...(await z['xl/sharedStrings.xml']()).matchAll(/<si>([\s\S]*?)<\/si>|<si\/>/g)].map(m => chu(m[1] || '')) : [];
  const duong = Object.fromEntries([...rel.matchAll(/<Relationship\s[^>]*>/g)].map(m => [/\sId="([^"]+)"/.exec(m[0])[1], /Target="([^"]+)"/.exec(m[0])[1]]));
  const kq = {};
  for (const m of wb.matchAll(/<sheet\s[^>]*>/g)) {
    const t = duong[/r:id="([^"]+)"/.exec(m[0])[1]], tep = z[t.startsWith('/') ? t.slice(1) : 'xl/' + t]; if (!tep) continue;
    const bang = [];
    for (const r of (await tep()).matchAll(/<row\s[^>]*?(?:\/>|>([\s\S]*?)<\/row>)/g)) {
      const h = [];
      for (const c of (r[1] || '').matchAll(/<c\s([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const kieu = /\bt="(\w+)"/.exec(c[1])?.[1], v = /<v>([\s\S]*?)<\/v>/.exec(c[2] || '')?.[1];
        h[soCot(/\br="([A-Z]+)/.exec(c[1])[1])] = kieu === 's' ? ss[+v] : kieu === 'inlineStr' ? chu(c[2] || '') : v === undefined ? '' : kieu === 'str' || kieu === 'e' ? giai(v) : +v;
      }
      bang.push(Array.from(h, x => x ?? ''));
    }
    kq[giai(/name="([^"]*)"/.exec(m[0])[1])] = bang;
  }
  return kq;
}
export function docVanBan(s) { // CSV hoặc dán từ Excel (tab)
  s = s.replace(/^\uFEFF/, ''); const dau = s.split('\n')[0], ng = dau.includes('\t') ? '\t' : (dau.split(';').length > dau.split(',').length ? ';' : ',');
  const kq = [[]]; let o = '', nhay = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (nhay) { if (c === '"' && s[i + 1] === '"') { o += '"'; i++; } else if (c === '"') nhay = false; else o += c; }
    else if (c === '"' && o === '') nhay = true;
    else if (c === ng) { kq.at(-1).push(o); o = ''; }
    else if (c === '\n') { kq.at(-1).push(o.replace(/\r$/, '')); o = ''; kq.push([]); }
    else o += c;
  }
  kq.at(-1).push(o.replace(/\r$/, '')); return kq.filter(r => r.some(x => x !== ''));
}
