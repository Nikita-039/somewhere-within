'use client';
import { useEffect, useId, useRef, useState, type CSSProperties, type InputHTMLAttributes, type KeyboardEvent, type ReactNode, type RefObject } from 'react';
import { addDays, asDate, fmt, iso, today } from '@/lib/util';
import { Icon } from './ui';

/* Little paper menus, calendars and clocks, in place of the browser's own. */

/** Keeps a popover beside the thing that opened it, on whichever side has room. */
function usePop(anchor: RefObject<HTMLElement | null>) {
  const pop = useRef<HTMLDivElement>(null), [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const place = () => {
      const a = anchor.current?.getBoundingClientRect(), p = pop.current;
      if (!a || !p) return;
      p.style.minWidth = `${Math.min(a.width, innerWidth - 16)}px`; p.style.maxHeight = '';
      const below = innerHeight - a.bottom - 14, above = a.top - 14, up = p.offsetHeight > below && above > below;
      p.style.maxHeight = `${Math.max(150, up ? above : below)}px`;
      p.style.left = `${Math.max(8, Math.min(a.left, innerWidth - p.offsetWidth - 8))}px`;
      p.style.top = `${up ? Math.max(8, a.top - p.offsetHeight - 6) : a.bottom + 6}px`;
      p.dataset.side = up ? 'up' : 'down';
    };
    place();
    const moved = (e: Event) => { if (!pop.current?.contains(e.target as Node)) place(); };
    const size = new ResizeObserver(place); if (pop.current) size.observe(pop.current);
    addEventListener('scroll', moved, true); addEventListener('resize', place);
    return () => { size.disconnect(); removeEventListener('scroll', moved, true); removeEventListener('resize', place); };
  }, [open, anchor]);
  return { pop, open, props: { ref: pop, popover: 'auto' as const, className: 'pop', onToggle: (e: any) => setOpen(e.newState === 'open') } };
}

type Options = Record<string, string> | readonly (string | readonly [string, string])[];
/** Choose one thing from a list. Works with arrow keys, typing, Enter and Escape, like the browser's own. */
export function Pick({ value, onChange, options, id, label, className = 'field', mark, look }: {
  value: string; onChange: (v: string) => void; options: Options; id?: string; label?: string; className?: string;
  mark?: (v: string) => ReactNode; look?: (v: string) => CSSProperties | undefined;
}) {
  const list = Array.isArray(options) ? options.map((o): readonly [string, string] => (typeof o === 'string' ? [o, o] : o)) : Object.entries(options as Record<string, string>);
  const me = useId(), btn = useRef<HTMLButtonElement>(null), { pop, open, props } = usePop(btn);
  const now = list.findIndex(([k]) => k === value), [at, setAt] = useState(0), typed = useRef({ text: '', when: 0 });
  useEffect(() => { if (open) setAt(Math.max(0, now)); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (open) pop.current?.querySelector(`[data-i="${at}"]`)?.scrollIntoView({ block: 'nearest' }); }, [open, at, pop]);
  const choose = (i: number) => { pop.current?.hidePopover(); btn.current?.focus(); if (list[i] && list[i][0] !== value) onChange(list[i][0]); };
  const keys = (e: KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowUp: -1, PageDown: 8, PageUp: -8, Home: -1e4, End: 1e4 }[e.key];
    if (step) { e.preventDefault(); if (open) setAt(i => Math.max(0, Math.min(list.length - 1, i + step))); else btn.current?.click(); return; }
    if (open && (e.key === 'Enter' || (e.key === ' ' && Date.now() - typed.current.when > 700))) { e.preventDefault(); return choose(at); }
    if (open && e.key === 'Tab') { pop.current?.hidePopover(); return; }
    if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey || (!open && e.key === ' ')) return;
    e.preventDefault();
    const t = typed.current, text = (Date.now() - t.when < 700 ? t.text : '') + e.key.toLowerCase();
    typed.current = { text, when: Date.now() };
    const hit = list.findIndex(([, n]) => n.toLowerCase().startsWith(text));
    if (hit >= 0) { if (open) setAt(hit); else choose(hit); }
  };
  return <>
    <button ref={btn} type="button" id={id} role="combobox" aria-label={label} aria-haspopup="listbox" aria-expanded={open} aria-controls={`${me}l`} aria-activedescendant={open ? `${me}${at}` : undefined}
      popoverTarget={`${me}l`} onClick={() => btn.current?.focus()} onKeyDown={keys} data-value={value} className={`${className} pick`}>
      {mark?.(value)}<span className="min-w-0 flex-1 truncate" style={look?.(value)}>{list[now]?.[1] || value || 'Choose'}</span><Icon name="down" size={16} />
    </button>
    <div {...props} id={`${me}l`} role="listbox" aria-label={label}>{open && list.map(([k, n], i) => (
      <div key={k} id={`${me}${i}`} data-i={i} data-value={k} role="option" aria-selected={k === value} data-at={i === at || undefined} className="pick-one" style={look?.(k)}
        onPointerMove={() => { if (i !== at) setAt(i); }} onMouseDown={e => e.preventDefault()} onClick={() => choose(i)}>
        {mark?.(k)}<span className="min-w-0 flex-1">{n}</span>{k === value && <Icon name="heart" size={15} fill />}</div>
    ))}</div>
  </>;
}

type When = Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value' | 'type' | 'children'> & { value: string; onChange: (v: string) => void };
/** On a touch screen the whole field opens our own picker, instead of the phone's. */
const useTouch = () => { const [t, set] = useState(false); useEffect(() => set(matchMedia('(pointer: coarse)').matches), []); return t; };
function WhenBox({ kind, value, onChange, className = 'field', children, ...rest }: When & { kind: 'date' | 'time'; children: (close: () => void) => ReactNode }) {
  const box = useRef<HTMLSpanElement>(null), btn = useRef<HTMLButtonElement>(null), id = useId(), touch = useTouch(), { pop, open, props } = usePop(box);
  return <span ref={box} className={`when ${className.includes('!w-auto') ? '!w-auto' : ''}`}>
    <input {...rest} type={kind} value={value} readOnly={touch} onClick={touch ? () => btn.current?.click() : undefined} onChange={e => onChange(e.target.value)} className={className} />
    <button ref={btn} type="button" popoverTarget={id} aria-label={kind === 'date' ? 'Open the calendar' : 'Open the clock'} aria-expanded={open}><Icon name={kind === 'date' ? 'calendar' : 'loop'} size={18} /></button>
    <div {...props} id={id} role="dialog" aria-label={kind === 'date' ? 'Choose a date' : 'Choose a time'} onClick={e => e.preventDefault()}>{open && children(() => pop.current?.hidePopover())}</div>
  </span>;
}

export const DateBox = (p: When) => <WhenBox {...p} kind="date" max={p.max ?? '9999-12-31'}>{close => <Calendar value={p.value} min={p.min as string | undefined} required={p.required} onPick={v => { p.onChange(v); close(); }} />}</WhenBox>;
function Calendar({ value, min, required, onPick }: { value: string; min?: string; required?: boolean; onPick: (v: string) => void }) {
  const now = today(), [day, setDay] = useState(value || (min && min > now ? min : now)), [view, setView] = useState<'days' | 'months' | 'years'>('days'), moved = useRef(true), grid = useRef<HTMLDivElement>(null);
  const [y, m] = day.split('-').map(Number), pad = (n: number, l = 2) => String(n).padStart(l, '0');
  const to = (yy: number, mm: number) => { const d = new Date(yy, mm - 1, 1), last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); setDay(iso(new Date(d.getFullYear(), d.getMonth(), Math.min(last, +day.slice(8))))); };
  const off = (d: string) => !!min && d < min;
  useEffect(() => { if (moved.current) { grid.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus(); moved.current = false; } }, [day, view]);
  const first = iso(new Date(y, m - 1, 1)), start = addDays(first, -((asDate(first).getDay() + 6) % 7)), cells = Array.from({ length: 42 }, (_, i) => addDays(start, i)), y0 = Math.floor(y / 12) * 12;
  const keys = (e: KeyboardEvent) => {
    const s = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key], pg = { PageUp: -1, PageDown: 1 }[e.key];
    if (view !== 'days' || !(s || pg)) return;
    e.preventDefault(); moved.current = true;
    if (s) setDay(addDays(day, s)); else to(y, m + pg!);
  };
  const turn = (n: number) => (view === 'days' ? to(y, m + n) : to(y + n * (view === 'months' ? 1 : 12), m));
  return <div className="cal" onKeyDown={keys}>
    <div className="flex items-center justify-between"><button type="button" className="icon-btn" aria-label="Earlier" onClick={() => turn(-1)}><Icon name="left" size={18} /></button>
      <button type="button" className="cal-title" aria-live="polite" onClick={() => setView(view === 'days' ? 'years' : 'days')}>{view === 'days' ? fmt(first, { month: 'long', year: 'numeric' }) : view === 'months' ? y : `${y0} to ${y0 + 11}`}<Icon name={view === 'days' ? 'down' : 'up'} size={14} /></button>
      <button type="button" className="icon-btn" aria-label="Later" onClick={() => turn(1)}><Icon name="right" size={18} /></button></div>
    {view === 'days' ? <div ref={grid} className="cal-days">{['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <span key={i} aria-hidden="true">{d}</span>)}
      {cells.map(d => <button type="button" key={d} data-day={d} tabIndex={d === day ? 0 : -1} disabled={off(d)} aria-label={fmt(d, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} aria-pressed={d === value} aria-current={d === now ? 'date' : undefined} data-out={d.slice(0, 7) !== first.slice(0, 7) || undefined} onClick={() => onPick(d)}>{+d.slice(8)}</button>)}</div>
      : <div className="cal-wide">{view === 'years' ? Array.from({ length: 12 }, (_, i) => y0 + i).map(n => <button type="button" key={n} aria-pressed={n === y} onClick={() => { to(n, m); setView('months'); }}>{n}</button>)
        : Array.from({ length: 12 }, (_, i) => i + 1).map(n => <button type="button" key={n} aria-pressed={n === m} onClick={() => { to(y, n); setView('days'); }}>{fmt(`2024-${pad(n)}-01`, { month: 'short' })}</button>)}</div>}
    <div className="flex justify-between border-t border-line pt-1">{!required ? <button type="button" className="link text-sm" onClick={() => onPick('')}>Clear</button> : <span />}<button type="button" className="link text-sm" disabled={off(now)} onClick={() => onPick(now)}>Today</button></div>
  </div>;
}

export const TimeBox = (p: When) => <WhenBox {...p} kind="time">{close => <Clock value={p.value} onChange={p.onChange} close={close} />}</WhenBox>;
function Clock({ value, onChange, close }: { value: string; onChange: (v: string) => void; close: () => void }) {
  const [h, min] = value ? value.split(':').map(Number) : [null, null], pm = h !== null && h >= 12, p2 = (n: number) => String(n).padStart(2, '0'), box = useRef<HTMLDivElement>(null);
  useEffect(() => { box.current?.querySelectorAll('[aria-pressed=true]').forEach(e => { const c = e.parentElement!; c.scrollTop = (e as HTMLElement).offsetTop - c.clientHeight / 2 + 20; }); }, []);
  const set = (hour: number, minute: number) => onChange(`${p2(hour)}:${p2(minute)}`), mins = [...new Set([...Array.from({ length: 12 }, (_, i) => i * 5), ...(min === null ? [] : [min])])].sort((a, b) => a - b);
  return <div className="cal"><div ref={box} className="clock">
    <div role="group" aria-label="Hour">{[12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(n => <button type="button" key={n} aria-pressed={h !== null && (h % 12 || 12) === n} onClick={() => set(n % 12 + (pm ? 12 : 0), min ?? 0)}>{n}</button>)}</div>
    <div role="group" aria-label="Minutes">{mins.map(n => <button type="button" key={n} aria-pressed={min === n} onClick={() => set(h ?? 9, n)}>{p2(n)}</button>)}</div>
    <div role="group" aria-label="Morning or evening">{['am', 'pm'].map((n, i) => <button type="button" key={n} aria-pressed={h !== null && pm === !!i} onClick={() => set((h ?? 9) % 12 + i * 12, min ?? 0)}>{n}</button>)}</div>
  </div><div className="flex justify-between border-t border-line pt-1"><button type="button" className="link text-sm" onClick={() => { onChange(''); close(); }}>Clear</button><button type="button" className="link text-sm" onClick={close}>Done</button></div></div>;
}
