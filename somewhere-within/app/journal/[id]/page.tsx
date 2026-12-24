'use client';
import { useEffect, useRef, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { addPhotos, all, get, remove, save, useAll, useRow } from '@/lib/data/store';
import { CATEGORIES, PROMPTS } from '@/lib/words';
import { pick } from '@/lib/util';
import { Back, Empty, F, Fav, IconBtn, MoodPicker, Tags, confirmGently } from '@/components/ui';
import { PhotoStrip } from '@/components/photos';
import { Letter, type Entry } from '@/components/journal';
import { Rich } from '@/components/Rich';

const isBlank = (e: Entry) => !e.title.trim() && !e.text.trim() && !e.mood && !e.good && !e.song && !all('photo_links').some(l => l.entry_id === e.id);
/** Eats the page from the bottom up, with embers along the edge. */
async function burn(page: HTMLElement) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const n = 70, seen = Math.min(100, (innerHeight - page.getBoundingClientRect().top) / page.offsetHeight * 100 + 6);
  const rough = Array.from({ length: n + 1 }, (_, i) => Math.sin(i / 4.3) * 2.6 + Math.sin(i / 1.7) * 1.1 + Math.random() * 1.5);
  const at = (y: number) => `polygon(0 -4%, 100% -4%, ${rough.map((r, i) => `${100 - i / n * 100}% ${Math.max(-4, y + (y > 0 ? r : 0)).toFixed(2)}%`).join(', ')})`;
  page.parentElement!.classList.add('burning');
  await page.animate([{ clipPath: at(seen) }, { clipPath: at(-4) }], { duration: 2600, easing: 'ease-in-out', fill: 'forwards' }).finished;
}

export default function EntryPage() {
  const { id } = useParams<{ id: string }>(), query = useSearchParams(), router = useRouter(), e = useRow('entries', id), trips = useAll('trips');
  const writing = query.has('write'), page = useRef<HTMLDivElement>(null), [prompt, setPrompt] = useState(''), [gone, setGone] = useState(false);
  // A page that was opened but never written on isn't kept.
  useEffect(() => () => { setTimeout(() => { const x = get('entries', id); if (x && isBlank(x) && !location.pathname.endsWith(id)) remove('entries', id, '', { quiet: true }); }, 400); }, [id]);
  if (gone) return <Empty art="leaf" title="Gone" line="You said it, and now you don’t have to carry it. Take a slow breath."><button className="btn mt-2" onClick={() => router.push('/')}>Go home</button></Empty>;
  if (!e) return <Empty title="This page isn’t here" line="It may have been removed."><button className="btn mt-2" onClick={() => router.push('/journal')}>Back to my journal</button></Empty>;
  const up = (p: Partial<Entry>) => save('entries', { id, ...p }), cat = CATEGORIES[e.category];
  const bin = () => { router.push('/journal'); remove('entries', id, 'Page removed.'); };
  if (!writing) return <><div className="mb-5 flex flex-wrap items-center justify-between"><Back href="/journal">My journal</Back><div className="flex items-center gap-1"><button className="btn ghost" onClick={() => router.push(`/journal/${id}?write`)}>Edit</button><IconBtn icon="bin" label="Remove this page" onClick={bin} /></div></div><Letter e={e} /></>;
  const fire = async () => {
    if (!await confirmGently('Burn this page?', 'It won’t be kept anywhere, and it can’t be brought back.', 'Burn it')) return;
    (document.activeElement as HTMLElement)?.blur(); scrollTo({ top: 0 });
    if (page.current) await burn(page.current);
    remove('entries', id, '', { burn: true }); setGone(true);
  };
  return <><div className="mb-5 flex flex-wrap items-center justify-between"><Back href="/journal">My journal</Back><div className="flex items-center gap-1"><Fav on={e.favourite} onClick={() => up({ favourite: !e.favourite })} /><IconBtn icon="bin" label="Remove this page" onClick={bin} /><button className="btn" onClick={() => router.push(isBlank(e) ? '/journal' : `/journal/${id}`)}>Done</button></div></div>
    <div><div ref={page} className="paper mx-auto max-w-[860px] px-5 py-7 sm:px-14 sm:py-11">
      <div className="grid gap-3 sm:grid-cols-[auto_1fr_1fr]"><F table="entries" row={e} k="date" label="Date" /><F table="entries" row={e} k="location" label="Where are you?" placeholder="Optional" /><F table="entries" row={e} k="category" label="Kind of page" options={{ '': 'Just a page', ...Object.fromEntries(Object.entries(CATEGORIES).map(([k, c]) => [k, c.name])) }} /></div>
      <div className="mt-8"><F bare table="entries" row={e} k="title" label="Title" hide placeholder="Give it a name, or don’t" className="font-serif text-[clamp(27px,4vw,38px)] leading-tight" /></div>
      <div className="mt-5"><Rich key={id} html={e.html} font={e.font} hint={cat?.hint ?? 'Rant, ramble, remember. No one else is here.'} autoFocus={!e.text} onChange={(html, text) => up({ html, text })} onFont={font => { localStorage.setItem('font', font); up({ font }); }} onFiles={f => addPhotos(f, { entry_id: id }, { date: e.date })} /></div>
      <p className="mt-3 flex flex-wrap items-center gap-x-4"><button className="link" onClick={() => setPrompt(pick(PROMPTS.filter(p => p !== prompt))!)}>{prompt ? 'Another one' : 'I don’t know what to write'}</button><span className="font-serif italic" aria-live="polite">{prompt}</span></p>
      <div className="mt-6 border-t border-line pt-7"><PhotoStrip owner={{ entry_id: id }} extra={{ date: e.date, location: e.location }} /></div>
      <details className="mt-7 border-t border-line pt-5" open={!!(e.mood || e.tags.length || e.good || e.song || e.trip_id)}><summary className="text-soft">Mood, tags and little extras, if you like</summary><div className="mt-4 grid gap-6"><MoodPicker value={e.mood} onPick={mood => up({ mood })} /><Tags value={e.tags} onChange={tags => up({ tags })} /><div className="grid gap-4 sm:grid-cols-2"><F table="entries" row={e} k="good" label="One good thing, however tiny" /><F table="entries" row={e} k="song" label="Song of the day" /></div>{!!trips.length && <F table="entries" row={e} k="trip_id" label="Part of a trip" options={{ '': 'No', ...Object.fromEntries(trips.map(t => [t.id, t.title || t.destination || 'A trip'])) }} />}</div></details>
      <button className="link mt-7" onClick={fire}>Burn it instead of keeping it</button>
    </div></div></>;
}
