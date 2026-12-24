'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import type { Row } from '@/lib/schema';
import { thumbUrl, remove, save, toast, useAll, usePhotosOf } from '@/lib/data/store';
import { CATEGORIES, moodColour as MOOD, moodName } from '@/lib/words';
import { elapsed, fmt, iso, longDate, plural, today } from '@/lib/util';
import { Fav, IconBtn, Modal, MoodMark } from './ui';
import { PhotoStrip } from './photos';
import { Words } from './Rich';

export type Entry = Row<'entries'>;
export const entryTitle = (e: Entry) => e.title || e.text.trim().split('\n')[0].slice(0, 70) || (e.mood ? `A ${moodName(e.mood).toLowerCase()} day` : 'An untitled page');
export const byDate = (a: Entry, b: Entry) => (b.date ?? '').localeCompare(a.date ?? '') || b.created_at.localeCompare(a.created_at);
export const newEntry = (p: Partial<Entry> = {}) => save('entries', { date: today(), font: localStorage.getItem('font') || 'serif', ...p });

export function EntryLine({ e }: { e: Entry }) {
  const pics = usePhotosOf({ entry_id: e.id }), n = e.date ? new Date(`${e.date}T12:00`) : null;
  return <Link href={`/journal/${e.id}`} className="group grid grid-cols-[52px_minmax(0,1fr)_auto] items-start gap-4 border-b border-line py-5 transition hover:bg-wash/50 sm:px-3">
    <span className="text-center leading-tight"><b className="block font-serif text-3xl font-normal">{n?.getDate() ?? '·'}</b><span className="text-sm text-soft">{n?.toLocaleDateString('en-GB', { weekday: 'short' })}</span></span>
    <span className="min-w-0"><span className="block font-serif text-[21px] leading-snug group-hover:text-accent">{entryTitle(e)}</span>{e.title && e.text && <span className="mt-1 line-clamp-2 text-soft">{e.text}</span>}
      <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-soft">{e.mood && <span className="flex items-center gap-1.5"><MoodMark mood={e.mood} size={20} />{moodName(e.mood)}</span>}{CATEGORIES[e.category] && <span>{CATEGORIES[e.category].name}</span>}{e.location && <span>{e.location}</span>}{e.tags.map(t => <span key={t}>#{t}</span>)}{e.favourite && <span className="text-rose">Favourite</span>}</span></span>
    {pics[0] ? <img src={thumbUrl(pics[0].photo)} alt="" loading="lazy" className="size-20 rotate-2 border-4 border-[var(--polaroid)] object-cover shadow-md" /> : <span />}
  </Link>;
}

/** An entry exactly as it was written. Nothing here can change the original words. */
export function Letter({ e, visiting }: { e: Entry; visiting?: boolean }) {
  const entries = useAll('entries'), replies = useAll('replies').filter(r => r.entry_id === e.id).sort((a, b) => a.created_at.localeCompare(b.created_at));
  const since = useMemo(() => entries.filter(x => x.id !== e.id && x.date && e.date && x.date > e.date).sort(byDate), [entries, e]);
  const [kind, setKind] = useState<'reply' | 'reflection'>(visiting ? 'reflection' : 'reply'), [text, setText] = useState('');
  const latest = since.find(x => x.mood);
  return <article className="paper mx-auto max-w-[780px] px-6 py-8 sm:px-14 sm:py-12"><i className="tape" />
    <div className="flex items-start justify-between gap-3"><div className="text-soft"><p>{e.date ? longDate(e.date) : 'No date'}{e.location && `, ${e.location}`}</p>{e.date && <p className="text-sm">{elapsed(e.date)}</p>}</div><Fav on={e.favourite} onClick={() => save('entries', { id: e.id, favourite: !e.favourite })} /></div>
    <h1 className="mt-3 !text-[clamp(28px,4vw,40px)] [overflow-wrap:anywhere]">{entryTitle(e)}</h1>
    {(e.mood || CATEGORIES[e.category]) && <p className="mt-3 flex flex-wrap items-center gap-2 text-soft">{e.mood && <><MoodMark mood={e.mood} size={26} />{moodName(e.mood)}</>}{CATEGORIES[e.category] && <span className="chip !min-h-8 text-sm">{CATEGORIES[e.category].name}</span>}</p>}
    <div className="mt-6"><Words html={e.html} font={e.font} /></div>
    <div className="mt-9"><PhotoStrip owner={{ entry_id: e.id }} readOnly /></div>
    {e.good && <p className="mt-5"><span className="block text-sm text-soft">One good thing</span>{e.good}</p>}{e.song && <p className="mt-4"><span className="block text-sm text-soft">Playing in the background</span>{e.song}</p>}
    {!!e.tags.length && <p className="mt-5 text-sm text-soft">{e.tags.map(t => `#${t}`).join('  ')}</p>}
    {!!since.length && visiting && <p className="mt-8 border-t border-line pt-5 text-soft">You’ve written {plural(since.length, 'more page', 'more pages')} since then.{latest && e.mood && latest.mood !== e.mood && ` You felt ${moodName(e.mood).toLowerCase()} that day. Most recently, you felt ${moodName(latest.mood).toLowerCase()}.`}</p>}
    {replies.map(r => <div key={r.id} className="mt-6 rounded-xl bg-wash px-5 py-4"><div className="flex items-center justify-between text-sm text-soft">{r.kind === 'reflection' ? 'Reading it again' : 'A reply from later you'}, {fmt(r.date)}<IconBtn icon="bin" label="Remove this reply" onClick={() => remove('replies', r.id, 'Reply removed.')} /></div><p className="whitespace-pre-wrap font-hand text-[21px] leading-snug [overflow-wrap:anywhere]">{r.text}</p></div>)}
    <form className="no-print mt-8 grid gap-3" onSubmit={ev => { ev.preventDefault(); if (!text.trim()) return; save('replies', { entry_id: e.id, kind, text: text.trim(), date: today() }); setText(''); toast('Tucked in beside it. The original stays just as you wrote it.'); }}>
      <div className="flex flex-wrap gap-2"><button type="button" className="chip" aria-pressed={kind === 'reply'} onClick={() => setKind('reply')}>Reply to the me from then</button><button type="button" className="chip" aria-pressed={kind === 'reflection'} onClick={() => setKind('reflection')}>How it feels to read now</button></div>
      <textarea className="field" aria-label={kind === 'reply' ? 'Your reply' : 'Your reflection'} placeholder={kind === 'reply' ? 'Hey, about that thing you were worried about…' : 'Reading this now, I…'} value={text} onChange={x => setText(x.target.value)} />
      <button className="btn ghost justify-self-start" disabled={!text.trim()}>Tuck it in</button>
    </form></article>;
}

/** A whole year on one page. Written days take the colour of their mood. */
export function YearPage({ onWrite }: { onWrite: (date: string) => void }) {
  const entries = useAll('entries'), moods = useAll('moods'), [y, setY] = useState(new Date().getFullYear()), [day, setDay] = useState<string | null>(null);
  const map = useMemo(() => { const m = new Map<string, Entry[]>(); for (const e of entries) if (e.date) m.set(e.date, [...(m.get(e.date) ?? []), e]); return m; }, [entries]);
  const written = [...map.keys()].filter(d => d.startsWith(`${y}-`)).length, now = today();
  return <div><div className="mb-6 flex flex-wrap items-center gap-x-4"><IconBtn icon="left" label={`${y - 1}`} onClick={() => setY(y - 1)} /><h2 className="!text-5xl">{y}</h2><IconBtn icon="right" label={`${y + 1}`} onClick={() => setY(y + 1)} /><p className="text-soft">{written ? `You wrote on ${plural(written, 'day')}.` : 'No pages here yet.'} Pick any day to read or write.</p></div>
    <div className="grid gap-x-9 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 12 }, (_, m) => { const pad = (new Date(y, m, 1).getDay() + 6) % 7, n = new Date(y, m + 1, 0).getDate();
      return <section key={m}><h3 className="mb-2">{new Date(y, m, 1).toLocaleDateString('en-GB', { month: 'long' })}</h3><div className="grid grid-cols-7 gap-1">{Array.from({ length: pad }, (_, i) => <span key={`p${i}`} />)}{Array.from({ length: n }, (_, d) => {
        const key = iso(new Date(y, m, d + 1)), list = map.get(key), mood = list?.find(e => e.mood)?.mood || moods.find(x => x.date === key)?.mood;
        return <button key={key} disabled={key > now && !list} onClick={() => (list ? setDay(key) : onWrite(key))} aria-label={`${fmt(key)}${list ? `, ${plural(list.length, 'page')}` : ''}${mood ? `, ${moodName(mood)}` : ''}`} className={`relative grid aspect-square place-items-center rounded-lg text-sm transition hover:scale-110 ${key === now ? 'outline-2 outline-accent' : ''} ${mood || list ? 'text-ink' : 'text-soft hover:bg-wash disabled:hover:bg-transparent'}`} style={mood || list ? { background: `color-mix(in srgb, ${mood ? MOOD(mood) : 'var(--kraft)'} 58%, var(--paper))` } : undefined}>{d + 1}{list && <i className="absolute bottom-1 size-1 rounded-full bg-current" />}</button>; })}</div></section>; })}</div>
    <p className="mt-6 text-sm text-soft">A dot marks a day you wrote. Colours come from your moods.</p>
    <Modal open={!!day} onClose={() => setDay(null)} title={day ? longDate(day) : ''}>{day && <>{(map.get(day) ?? []).map(e => <EntryLine key={e.id} e={e} />)}<button className="btn ghost mt-5" onClick={() => onWrite(day)}>Write another page for this day</button></>}</Modal></div>;
}
