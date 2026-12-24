export const pick = <T,>(a: readonly T[]): T | undefined => a[Math.floor(Math.random() * a.length)];
export const plural = (n: number, w: string, ws = `${w}s`) => `${n} ${n === 1 ? w : ws}`;
const p2 = (n: number) => String(n).padStart(2, '0');
export const iso = (d: Date) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const today = () => iso(new Date());
export const asDate = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d || 1); };
export const addDays = (s: string, n: number) => { const d = asDate(s); d.setDate(d.getDate() + n); return iso(d); };
export const daysBetween = (a: string, b: string) => Math.round((asDate(b).getTime() - asDate(a).getTime()) / 864e5);
export const fmt = (s: string | null | undefined, o: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }) => (s ? asDate(s).toLocaleDateString('en-GB', o) : '');
export const longDate = (s: string) => fmt(s, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
export const monthName = (s: string) => fmt(`${s.slice(0, 7)}-01`, { month: 'long', year: 'numeric' });

export function elapsed(from: string, to = today()) {
  if (from > to) return `in ${plural(daysBetween(to, from), 'day')}`;
  if (from === to) return 'today';
  const a = asDate(from), b = asDate(to);
  let m = (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth();
  if (b.getDate() < a.getDate()) m--;
  const y = Math.floor(m / 12); m %= 12;
  if (!y && !m) return `${plural(daysBetween(from, to), 'day')} ago`;
  return `${[y && plural(y, 'year'), m && plural(m, 'month')].filter(Boolean).join(' and ')} ago`;
}
export const until = (s: string) => { const n = daysBetween(today(), s); return n === 0 ? 'today' : n === 1 ? 'tomorrow' : n > 0 ? `in ${n} days` : elapsed(s); };
/** The next time a yearly date comes round. 29 February is kept on 28 February in other years. */
export function nextYearly(s: string) {
  const now = today(), [, m, d] = s.split('-').map(Number);
  for (let y = Number(now.slice(0, 4)); ; y++) {
    const last = new Date(y, m, 0).getDate(), n = `${y}-${p2(m)}-${p2(Math.min(d, last))}`;
    if (n >= now) return n;
  }
}
/** Stays the same all day, and differs from day to day. */
export const ofTheDay = <T,>(a: readonly T[], salt = 0): T | undefined => a[(daysBetween('2020-01-01', today()) * 7 + salt) % a.length];
export const money = (n: number, cur = '₹') => `${cur}${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
export const has = (q: string, ...parts: (string | null | undefined | string[])[]) => {
  const hay = parts.flat().join(' ').toLowerCase();
  return q.trim().toLowerCase().split(/\s+/).every(w => hay.includes(w));
};
export function km(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const r = Math.PI / 180, x = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lng - a.lng) * r / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(x));
}
export const safeLink = (s: string) => { try { const u = new URL(/^https?:/i.test(s) ? s : `https://${s}`); return /^https?:$/.test(u.protocol) ? u.href : null; } catch { return null; } };
export const download = (data: Blob, name: string) => {
  const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
};
