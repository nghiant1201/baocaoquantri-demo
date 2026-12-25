export const themNgay = (n, k) => new Date(Date.parse(n + 'T00:00:00Z') + k * 864e5).toISOString().slice(0, 10);
export const ngayDung = n => /^\d{4}-\d{2}-\d{2}$/.test(n ?? '') && !isNaN(Date.parse(n)) && new Date(n + 'T00:00:00Z').toISOString().slice(0, 10) === n;
