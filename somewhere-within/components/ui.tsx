'use client';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { SCHEMA, type Row, type Table } from '@/lib/schema';
import { save } from '@/lib/data/store';
import { MOODS, moodColour, moodName } from '@/lib/words';
import { DateBox, Pick, TimeBox } from './Pick';

const ICONS = {
  home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', book: 'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11', photo: 'M4 6h16v13H4zM4 16l5-5 4 4 3-3 4 4M15.500 9.500h.010',
  star: 'M12 4l2.300 5.200 5.700.500-4.300 3.800 1.300 5.500L12 16l-5 3 1.300-5.500L4 9.700l5.700-.5z', map: 'M9 5L4 7v12l5-2 6 2 5-2V5l-5 2zM9 5v12M15 7v12', shelf: 'M5 4h4v16H5zM9 7h4v13H9zM14.500 7.500l3.500-1 3.500 12.500-3.500 1z',
  loop: 'M12 4a8 8 0 1 0 8 8M12 8v4l3 2M16 4h4v4', people: 'M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM3 20c0-4 3-6 6-6s6 2 6 6M16 5a3 3 0 0 1 0 6M18 14.500c2 .8 3 2.500 3 5.500', note: 'M6 4h12v11l-5 5H6zM18 15h-5v5M9 8h6M9 11h4',
  letter: 'M4 6h16v12H4zM4 7l8 7 8-7', line: 'M12 3v18M12 7h6M12 12H6M12 17h6', gear: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.100 2.100M16.300 16.300l2.100 2.100M18.400 5.600l-2.100 2.100M7.700 16.300l-2.100 2.100',
  calendar: 'M4 6h16v14H4zM4 10.500h16M8.500 3.500v4M15.500 3.500v4',
  sprig: 'M12 21V9M12 14c-5 0-7.500-3-7.500-7.500C9.500 6.500 12 9 12 14zM12 11c0-4.500 2.500-7 7.500-7 0 5-2.500 7.500-7.500 7.500',
  shoe: 'M4 7.500V17h16v-2c0-2-1.500-2.700-4-3.300L12 7.500l-2 1.300c-2 1-4.500.400-6-1.300zM4 14h16', weights: 'M7 7v10M4 9.500v5M17 7v10M20 9.500v5M7 12h10',
  bowl: 'M4 12h16a8 8 0 0 1-16 0zM8.500 20h7M9 9c0-1.500 1-1.500 1-3M14 9c0-1.500 1-1.500 1-3', apple: 'M12 8.500C9 6.500 5 8 5 12.500c0 4 3 7.500 5 7.500 1 0 1.300-.500 2-.500s1 .500 2 .500c2 0 5-3.500 5-7.500 0-4.500-4-6-7-4zM12 8.500c0-2.500 1-4 3-4.500',
  drop: 'M12 3.500c4 4.700 6 7.600 6 10.500a6 6 0 0 1-12 0c0-2.900 2-5.800 6-10.500z', pencil: 'M5 19l1-4L16 5l3 3L9 18zM13.500 7.500l3 3',
  heart: 'M12 20C2 13 5 5 12 9c7-4 10 4 0 11z', plus: 'M12 5v14M5 12h14', x: 'M6 6l12 12M18 6L6 18', bin: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', more: 'M4 7h16M4 12h16M4 17h16', search: 'M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13zM15.500 15.500L20 20', pin: 'M9 4h6l-1 6 3 3H7l3-3zM12 13v7', left: 'M14 6l-6 6 6 6', right: 'M10 6l6 6-6 6', up: 'M6 14l6-6 6 6', down: 'M6 10l6 6 6-6', check: 'M5 12l5 5 9-11', lock: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3', shuffle: 'M4 7h3c5 0 5 10 10 10h3M4 17h3c2 0 3-1.500 4-3.500M13 9.500C14 8 15 7 17 7h3M18 4.500L20.500 7 18 9.500M18 14.500l2.500 2.500-2.500 2.500',
} as const;
export type IconName = keyof typeof ICONS;
export const Icon = ({ name, size = 20, fill }: { name: IconName; size?: number; fill?: boolean }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={fill ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="flex-none"><path d={ICONS[name]} /></svg>
);
export const IconBtn = ({ icon, label, on, onClick, fill }: { icon: IconName; label: string; on?: boolean; onClick: () => void; fill?: boolean }) => (
  <button type="button" className="icon-btn" aria-label={label} title={label} aria-pressed={on} onClick={onClick}><Icon name={icon} fill={fill ?? on} /></button>
);
export const Fav = ({ on, onClick }: { on: boolean; onClick: () => void }) => <IconBtn icon="heart" on={on} label={on ? 'Remove from favourites' : 'Add to favourites'} onClick={onClick} />;

const LEAVES = [[60, 40, -1], [60, 62, 1], [61, 92, -1], [61, 114, 1], [61, 146, -1], [60, 168, 1], [59, 200, -1], [59, 218, 1]];
export const Leaf = ({ className = '' }: { className?: string }) => (
  <svg className={`leaf ${className}`} viewBox="0 0 120 260" aria-hidden="true"><path className="stem" d="M60 256C56 190 66 110 58 14" />
    {LEAVES.map(([x, y, s], i) => { const l = 26 + i * 3; return <path key={i} d={`M${x} ${y + 14}C${x + s * 8} ${y - 12} ${x + s * l} ${y - 22} ${x + s * (l + 14)} ${y - 18}C${x + s * (l + 8)} ${y + 4} ${x + s * 22} ${y + 18} ${x} ${y + 14}Z`} />; })}
    <path d="M58 30C46 18 50 4 58 0c8 6 10 20 0 30z" /></svg>
);
export const MoodMark = ({ mood, size = 30 }: { mood: string; size?: number }) => !mood ? null : (
  <svg viewBox="0 0 32 32" width={size} height={size} className="flex-none rounded-full" style={{ background: moodColour(mood), padding: size * .16 }} fill="none" stroke="#fffaf1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" role="img" aria-label={moodName(mood)}
    dangerouslySetInnerHTML={{ __html: MOODS[mood]?.art ?? '<circle cx="16" cy="16" r="4"/>' }} />
);
export function MoodPicker({ value, onPick }: { value: string; onPick: (m: string) => void }) {
  const [own, setOwn] = useState<string | null>(null);
  const custom = value && !MOODS[value];
  return (
    <div className="flex flex-wrap gap-1">
      {Object.entries(MOODS).map(([k, m]) => (
        <button key={k} type="button" aria-pressed={value === k} onClick={() => onPick(value === k ? '' : k)}
          className="grid w-[86px] justify-items-center gap-1 rounded-2xl px-1 py-2 text-sm transition hover:bg-wash aria-pressed:bg-wash aria-pressed:font-medium"><MoodMark mood={k} size={36} />{m.name}</button>
      ))}
      {own === null
        ? <button type="button" aria-pressed={!!custom} onClick={() => setOwn(custom ? value : '')} className="grid w-[86px] justify-items-center gap-1 rounded-2xl px-1 py-2 text-sm transition hover:bg-wash aria-pressed:bg-wash"><span className="grid size-9 place-items-center rounded-full border border-dashed border-soft"><Icon name="plus" size={16} /></span><span className="max-w-full truncate">{custom ? value : 'My own'}</span></button>
        : <form className="flex items-center gap-2 pl-2" onSubmit={e => { e.preventDefault(); onPick(own.trim()); setOwn(null); }}><input autoFocus className="field !w-40" aria-label="Your own mood" placeholder="In your words" maxLength={40} value={own} onChange={e => setOwn(e.target.value)} /><button className="btn">Set</button></form>}
    </div>
  );
}

export const Head = ({ title, line, children }: { title: string; line?: string; children?: ReactNode }) => (
  <header className="mb-7 flex flex-wrap items-end justify-between gap-x-6 gap-y-3"><div><h1>{title}</h1>{line && <p className="mt-2 max-w-[60ch] text-soft">{line}</p>}</div>{children && <div className="no-print flex flex-wrap items-center gap-2">{children}</div>}</header>
);
export const Empty = ({ title, line, children, art = 'letter' }: { title: string; line: string; children?: ReactNode; art?: 'letter' | 'leaf' }) => (
  <div className="grid justify-items-center gap-3 py-14 text-center">{art === 'leaf' ? <Leaf className="sprout h-32" /> : <span className="mini mb-2"><i /></span>}<h2>{title}</h2><p className="max-w-[46ch] text-soft">{line}</p>{children}</div>
);
export const Tabs = <T extends string>({ items, value, onPick, label }: { items: Record<T, string>; value: T; onPick: (v: T) => void; label: string }) => (
  <div role="group" aria-label={label} className="no-print flex flex-wrap gap-2">{(Object.entries(items) as [T, string][]).map(([k, n]) => <button type="button" key={k} className="chip" aria-pressed={k === value} onClick={() => onPick(k)}>{n}</button>)}</div>
);
export const Back = ({ href, children }: { href: string; children: ReactNode }) => <Link href={href} className="link no-print -ml-1 mb-2"><Icon name="left" size={16} />{children}</Link>;

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current; if (open && d && !d.open) d.showModal(); if (!open && d?.open) d.close(); }, [open]);
  return (
    <dialog ref={ref} onClose={onClose} aria-label={title} onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}
      className={`m-auto max-h-[92dvh] w-[calc(100vw-24px)] overflow-auto bg-transparent p-1 text-ink ${wide ? 'max-w-[980px]' : 'max-w-[620px]'}`}>
      {open && <div className="paper unfold p-5 sm:p-8"><div className="mb-4 flex items-start justify-between gap-4"><h2>{title}</h2><IconBtn icon="x" label="Close" onClick={onClose} /></div>{children}</div>}
    </dialog>
  );
}
let ask: ((a: { title: string; line: string; yes: string } | null, r?: (v: boolean) => void) => void) | null = null;
export const confirmGently = (title: string, line: string, yes: string) => new Promise<boolean>(r => (ask ? ask({ title, line, yes }, r) : r(window.confirm(`${title} ${line}`))));
export function ConfirmHost() {
  const [q, setQ] = useState<{ title: string; line: string; yes: string } | null>(null);
  const answer = useRef<((v: boolean) => void) | undefined>(undefined);
  useEffect(() => { ask = (a, r) => { answer.current = r; setQ(a); }; return () => { ask = null; }; }, []);
  const done = (v: boolean) => { answer.current?.(v); answer.current = undefined; setQ(null); };
  return <Modal open={!!q} onClose={() => done(false)} title={q?.title ?? ''}><p className="text-soft">{q?.line}</p><div className="mt-6 flex flex-wrap gap-3"><button className="btn" onClick={() => done(true)}>{q?.yes}</button><button className="btn ghost" onClick={() => done(false)}>Not now</button></div></Modal>;
}

export function Tags({ value, onChange, label = 'Tags' }: { value: string[]; onChange: (v: string[]) => void; label?: string }) {
  const [t, setT] = useState(''), id = useId();
  const add = () => { const n = t.split(',').map(x => x.replace(/^#/, '').trim()).filter(Boolean); if (n.length) onChange([...new Set([...value, ...n])]); setT(''); };
  return <div className="flex flex-wrap items-center gap-2"><label htmlFor={id} className="sr-only">{label}</label>
    {value.map(x => <button type="button" key={x} className="chip !min-h-8 text-sm" title="Remove this tag" onClick={() => onChange(value.filter(y => y !== x))}>{x}<Icon name="x" size={12} /></button>)}
    <input id={id} className="bare min-h-9 !w-32" placeholder="Add a tag" value={t} onChange={e => setT(e.target.value)} onBlur={add} onKeyDown={e => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(); } }} /></div>;
}

function NumInput({ value, onChange, ...rest }: { value: number | null; onChange: (n: number | null) => void } & Record<string, any>) {
  const [s, setS] = useState(value === null ? '' : String(value));
  useEffect(() => { setS(x => ((x === '' ? null : Number(x)) === value ? x : value === null ? '' : String(value))); }, [value]);
  return <input type="number" inputMode="decimal" step="any" {...rest} value={s} onChange={e => { setS(e.target.value); onChange(e.target.value === '' ? null : Number(e.target.value)); }} />;
}
type FieldProps<T extends Table> = { table: T; row: Row<T>; k: keyof Row<T> & string; label: string; area?: boolean; options?: Record<string, string>; hide?: boolean; placeholder?: string; type?: string; className?: string; bare?: boolean; onSaved?: (v: any) => void };
/** One input wired straight to one column. It saves by itself. */
export function F<T extends Table>({ table, row, k, label, area, options, hide, placeholder, type, className = '', bare, onSaved }: FieldProps<T>) {
  const id = useId(), col = (SCHEMA[table] as any)[k], v = (row as any)[k];
  const set = (x: any) => { save(table, { id: row.id, [k]: x } as any); onSaved?.(x); };
  const c = `${bare ? 'bare' : 'field'} ${className}`;
  const common = { id, placeholder, className: c };
  return <div className="min-w-0"><label htmlFor={id} className={hide ? 'sr-only' : 'mb-1 block text-sm text-soft'}>{label}</label>
    {options ? <Pick id={id} className={c} value={String(v ?? '')} options={options} onChange={set} />
      : area ? <textarea {...common} value={v} onChange={e => set(e.target.value)} />
      : col.t === 'num' || col.t === 'int' ? <NumInput {...common} min={col.min ?? 0} max={col.max} value={v} onChange={set} />
      : col.t === 'date' ? <DateBox {...common} value={v ?? ''} onChange={set} />
      : type === 'time' ? <TimeBox {...common} value={v ?? ''} onChange={set} />
      : <input {...common} type={type ?? 'text'} value={v ?? ''} onChange={e => set(e.target.value)} />}</div>;
}
export function Check({ on, onChange, children, label }: { on: boolean; onChange: (v: boolean) => void; children?: ReactNode; label?: string }) {
  return <label className="flex min-h-11 min-w-0 items-center gap-3"><input type="checkbox" checked={on} aria-label={label} onChange={e => onChange(e.target.checked)} className="size-5 flex-none accent-accent" />{children}</label>;
}
export function AddLine({ placeholder, onAdd, label, button = 'Add' }: { placeholder: string; onAdd: (t: string) => void; label?: string; button?: string }) {
  const [t, setT] = useState('');
  return <form className="flex w-full gap-2" onSubmit={e => { e.preventDefault(); if (t.trim()) { onAdd(t.trim()); setT(''); } }}><input className="field" aria-label={label ?? placeholder} placeholder={placeholder} value={t} onChange={e => setT(e.target.value)} /><button className="btn ghost">{button}</button></form>;
}
export const Bar = ({ v, label }: { v: number; label: string }) => <div role="img" aria-label={label} className="h-1.5 overflow-hidden rounded-full bg-wash"><div className="h-full rounded-full bg-accent transition-[width] duration-500" style={{ width: `${Math.min(100, Math.max(0, v))}%` }} /></div>;
