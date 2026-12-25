const NHO = 'bcqt-demo-6', coNho = () => { try { return typeof document === 'undefined' ? null : localStorage; } catch { return null; } };
const tach = s => { const r = []; let n = 0, d = ''; for (const c of s) { if (c === '(') n++; if (c === ')') n--; if (c === ',' && !n) { r.push(d.trim()); d = ''; } else d += c; } r.push(d.trim()); return r; }, hong = s => { throw new Error('Chưa hỗ trợ câu lệnh: ' + s); };
const ss = (a, b) => a === b ? 0 : a === null ? -1 : b === null ? 1 : a < b ? -1 : 1;
export class DatabaseSync {
  constructor() { this.bang = {}; this.du = {}; this.cu = null; let x = null; try { x = JSON.parse(coNho()?.getItem(NHO) ?? 'null'); } catch { } this.san = x; }
  close() { }
  exec(sql) {
    for (const s of sql.split(';').map(x => x.trim()).filter(Boolean)) {
      if (/^PRAGMA/.test(s)) continue; if (/^BEGIN/.test(s)) { this.cu = JSON.stringify(this.du); continue; } if (s === 'ROLLBACK') { this.du = JSON.parse(this.cu); continue; } if (s === 'COMMIT') { try { coNho()?.setItem(NHO, JSON.stringify(this.du)); } catch { } continue; }
      const tc = /^ALTER TABLE (\w+) ADD COLUMN (\w+) \w+$/.exec(s); if (tc) { const [, t, c] = tc, b = this.bang[t] ?? hong(s); if (!b.cot.includes(c)) { b.cot.push(c); b.md[c] = null; } for (const r of this.du[t].ds) r[c] ??= null; continue; }
      const m = /^CREATE TABLE IF NOT EXISTS (\w+)\s*\(([\s\S]*)\)$/.exec(s); if (!m) { this.prepare(s).run(); continue; }
      const b = { cot: [], md: {}, khoa: [], tu: '' }; for (const c of tach(m[2])) { const k = /^(PRIMARY KEY|UNIQUE)\s*\((.*)\)$/.exec(c); if (k) { b.khoa.push(k[2].split(',').map(x => x.trim())); continue; } const ten = c.split(/\s+/)[0]; b.cot.push(ten); if (/AUTOINCREMENT/.test(c)) b.tu = ten; const d = /DEFAULT (\d+)/.exec(c); b.md[ten] = d ? +d[1] : null; }
      this.bang[m[1]] = b; this.du[m[1]] = this.san?.[m[1]] ?? { seq: 0, ds: [] };
    }
  }
  loc(w, sql) { // Điều kiện nối bằng AND: cột = ?, cột IS NULL, cột LIKE ? || '%'
    if (!w) return () => () => true; const dk = w.split(/ AND /).map(x => { let m; if ((m = /^(\w+)=\?$/.exec(x))) return (r, a) => r[m[1]] === a.shift(); if ((m = /^(\w+) IS NULL$/.exec(x))) return r => r[m[1]] === null; if ((m = /^(\w+) LIKE \? \|\| '%'$/.exec(x))) return (r, a) => String(r[m[1]]).startsWith(a.shift()); return hong(sql); });
    return a => r => { const c = [...a]; return dk.map(f => f(r, c)).every(Boolean); };
  }
  prepare(sql) {
    const db = this, s = sql.trim().replace(/\s+/g, ' '); let m; const T = t => db.du[t] ?? hong(sql);
    if ((m = /^SELECT (.+?) FROM (\w+)(?: WHERE (.+?))?(?: ORDER BY (.+?))?(?: LIMIT (\d+))?$/.exec(s))) {
      const [, chon, t, w, thu, gh] = m, f = db.loc(w, sql), g = /^(COUNT|MAX)\((\*|\w+)\) (\w+)$/.exec(chon), cot = chon === '*' || chon === '1' || g ? null : chon.split(',').map(x => x.trim());
      const all = (...a) => { let ds = T(t).ds.filter(f(a)); if (g) return [{ [g[3]]: g[1] === 'COUNT' ? ds.length : ds.reduce((x, r) => x === null || r[g[2]] > x ? r[g[2]] : x, null) }];
        if (thu && thu !== 'rowid') { const ks = thu.split(',').map(x => { const [c, h] = x.trim().split(' '); return [/^\d+$/.test(c) ? cot[c - 1] : c, h === 'DESC' ? -1 : 1]; }); ds = [...ds].sort((p, q) => { for (const [c, h] of ks) { const d = ss(p[c], q[c]); if (d) return d * h; } return 0; }); }
        if (gh) ds = ds.slice(0, +gh); return ds.map(r => cot ? Object.fromEntries(cot.map(c => [c, r[c]])) : { ...r }); };
      return { all, get: (...a) => all(...a)[0] };
    }
    if ((m = /^INSERT INTO (\w+)(?:\(([^)]*)\))? VALUES\(([^)]*)\)(?: ON CONFLICT(?:\([^)]*\))? DO UPDATE SET (.+))?$/.exec(s))) {
      const [, t, c, v, up] = m, b = db.bang[t] ?? hong(sql), cot = c ? c.split(',').map(x => x.trim()) : b.cot, gt = v.split(',').map(x => x.trim()); if (gt.length !== cot.length) throw new Error(`Bảng ${t} có ${cot.length} cột, câu lệnh ghi ${gt.length} giá trị`);
      return { run: (...a) => { const B = T(t), r = { ...b.md }; gt.forEach((g, i) => { r[cot[i]] = g === '?' ? a.shift() : +g; }); if (b.tu) r[b.tu] = ++B.seq; const tr = B.ds.find(x => b.khoa.some(k => k.every(y => x[y] === r[y]))); if (tr) { if (!up) throw new Error('Trùng khóa ở bảng ' + t); for (const y of up.split(',')) { const z = /^(\w+)=excluded\.(\w+)$/.exec(y.trim()) ?? hong(sql); tr[z[1]] = r[z[2]]; } } else B.ds.push(r); return { lastInsertRowid: r[b.tu] }; } };
    }
    if ((m = /^DELETE FROM (\w+)(?: WHERE (.+))?$/.exec(s))) { const f = db.loc(m[2], sql); return { run: (...a) => { const B = T(m[1]), g = f(a); B.ds = B.ds.filter(r => !g(r)); } }; }
    if ((m = /^UPDATE (\w+) SET (.+?) WHERE (.+)$/.exec(s))) { const f = db.loc(m[3], sql), g = m[2].split(',').map(x => x.trim().split('=')); return { run: (...a) => { const v = g.map(([c, x]) => [c, x === '?' ? a.shift() : +x]), q = f(a); for (const r of T(m[1]).ds) if (q(r)) for (const [c, x] of v) r[c] = x; } }; }
    return hong(sql);
  }
}
