'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAll } from '@/lib/data/store';
import { CATEGORIES, moodName } from '@/lib/words';
import { has, monthName } from '@/lib/util';
import { DateBox, Pick } from '@/components/Pick';
import { Empty, Head, Icon, MoodMark, Tabs } from '@/components/ui';
import { EntryLine, YearPage, byDate, newEntry, type Entry } from '@/components/journal';

export default function Journal() {
  const router = useRouter(), entries = useAll('entries');
  const [view, setView] = useState<'pages' | 'year'>('pages'), [more, setMore] = useState(false), [count, setCount] = useState(60);
  const [f, set] = useState({ q: '', category: '', mood: '', tag: '', from: '', to: '', fav: false });
  const write = (date?: string) => router.push(`/journal/${newEntry({ ...(date && { date }), category: f.category }).id}?write`);
  const moods = [...new Set(entries.map(e => e.mood).filter(Boolean))], tags = [...new Set(entries.flatMap(e => e.tags))].sort();
  const list = useMemo(() => entries.filter(e => (!f.category || e.category === f.category) && (!f.mood || e.mood === f.mood) && (!f.tag || e.tags.includes(f.tag)) && (!f.from || (e.date ?? '') >= f.from) && (!f.to || (e.date ?? '') <= f.to) && (!f.fav || e.favourite) && has(f.q, e.title, e.text, e.tags, e.location)).sort(byDate), [entries, f]);
  const months = useMemo(() => { const m = new Map<string, Entry[]>(); for (const e of list.slice(0, count)) { const k = (e.date ?? '').slice(0, 7); m.set(k, [...(m.get(k) ?? []), e]); } return [...m]; }, [list, count]);
  const filtered = Object.values(f).some(Boolean);
  return <>
    <Head title="My journal" line="Five hundred words or five. It’s all welcome."><Link href="/journal/time" className="btn ghost"><Icon name="shuffle" size={18} />Take me somewhere in time</Link><button className="btn" onClick={() => write()}>Write</button></Head>
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><Tabs label="View" items={{ pages: 'Pages', year: 'My year' }} value={view} onPick={setView} /><Link href="/journal/letters" className="link"><Icon name="letter" size={18} />Letters to myself</Link></div>
    {view === 'year' ? <YearPage onWrite={write} /> : !entries.length ? <Empty title="The first page is always the strangest" line="It doesn’t need to be important. What did you eat? What did the sky look like?"><button className="btn mt-2" onClick={() => write()}>Write the first page</button></Empty> : <>
      <div className="flex flex-wrap gap-2"><input type="search" className="field sm:!w-80" aria-label="Search your journal" placeholder="Search titles, words and tags" value={f.q} onChange={e => set({ ...f, q: e.target.value })} />
        <Pick label="Category" className="field !w-auto" value={f.category} options={{ '': 'Everything', ...Object.fromEntries(Object.entries(CATEGORIES).map(([k, c]) => [k, c.name])) }} onChange={category => set({ ...f, category })} />
        <button className="btn ghost" aria-expanded={more} onClick={() => setMore(!more)}>Filters</button>{filtered && <button className="link" onClick={() => set({ q: '', category: '', mood: '', tag: '', from: '', to: '', fav: false })}>Clear</button>}</div>
      {more && <div className="arrive mt-3 flex flex-wrap items-center gap-x-4 gap-y-2"><Pick label="Mood" className="field !w-auto" value={f.mood} options={{ '': 'Any mood', ...Object.fromEntries(moods.map(m => [m, moodName(m)])) }} mark={m => <MoodMark mood={m} size={22} />} onChange={mood => set({ ...f, mood })} /><Pick label="Tag" className="field !w-auto" value={f.tag} options={[['', 'Any tag'], ...tags.map(t => [t, t] as const)]} onChange={tag => set({ ...f, tag })} />
        <span className="flex items-center gap-2 text-soft"><label htmlFor="jf">From</label><DateBox id="jf" className="field !w-auto" value={f.from} onChange={from => set({ ...f, from })} /></span><span className="flex items-center gap-2 text-soft"><label htmlFor="jt">to</label><DateBox id="jt" className="field !w-auto" value={f.to} onChange={to => set({ ...f, to })} /></span><button className="chip" aria-pressed={f.fav} onClick={() => set({ ...f, fav: !f.fav })}>Favourites</button></div>}
      {months.map(([k, l]) => <section key={k} className="mt-9"><h2 className="mb-1 text-soft">{k ? monthName(k) : 'No date'}</h2>{l.map(e => <EntryLine key={e.id} e={e} />)}</section>)}
      {!list.length && <p className="py-14 text-center text-soft">No pages match that. Try fewer words.</p>}{list.length > count && <button className="btn ghost mx-auto mt-8 !flex" onClick={() => setCount(count + 60)}>Show older pages</button>}
    </>}
  </>;
}
