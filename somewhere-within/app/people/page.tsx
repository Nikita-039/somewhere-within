'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { thumbUrl, save, useAll } from '@/lib/data/store';
import { asDate, fmt, has, nextYearly, until } from '@/lib/util';
import { Empty, Head, Tabs } from '@/components/ui';

export default function People() {
  const people = useAll('people'), links = useAll('photo_links'), photos = useAll('photos'), router = useRouter(), [view, setView] = useState<'all' | 'birthdays'>('all'), [q, setQ] = useState('');
  const add = () => router.push(`/people/${save('people', { remind: true }).id}`), face = (id: string) => photos.find(p => p.id === links.find(l => l.person_id === id)?.photo_id);
  const Face = ({ id, name, size }: { id: string; name: string; size: string }) => { const p = face(id); return p ? <img src={thumbUrl(p)} alt="" loading="lazy" className={`${size} rounded-full object-cover`} /> : <span className={`${size} grid place-items-center rounded-full bg-blush font-serif text-4xl`}>{name[0]?.toUpperCase() || '?'}</span>; };
  const months = Array.from({ length: 12 }, (_, i) => (new Date().getMonth() + i) % 12), list = [...people].filter(p => has(q, p.name, p.relation, p.notes)).sort((a, b) => a.name.localeCompare(b.name));
  return <><Head title="People" line="The ones who make life feel like yours. Only you can see this."><button className="btn" onClick={add}>Add someone</button></Head>
    {!people.length ? <Empty title="Who’s the first person you’d call?" line="Keep their birthday, the gift ideas, and the small things you never want to forget."><button className="btn mt-2" onClick={add}>Add someone</button></Empty> : <><div className="flex flex-wrap items-center gap-3"><Tabs label="View" items={{ all: 'Everyone', birthdays: 'Birthdays' }} value={view} onPick={setView} />{view === 'all' && people.length > 6 && <input type="search" className="field sm:!w-60" aria-label="Search people" placeholder="Search" value={q} onChange={e => setQ(e.target.value)} />}</div>
      {view === 'all' ? <div className="mt-10 grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 lg:grid-cols-4">{list.map(p => <Link key={p.id} href={`/people/${p.id}`} className="group grid justify-items-center text-center"><span className="transition group-hover:-translate-y-1"><Face id={p.id} name={p.name} size="size-32" /></span><b className="mt-3 font-serif text-xl font-normal group-hover:text-accent">{p.name || 'Someone'}</b><span className="text-sm text-soft">{[p.relation, p.birthday && fmt(nextYearly(p.birthday), { day: 'numeric', month: 'long' })].filter(Boolean).join(', ')}</span></Link>)}</div>
        : <div className="mt-9 grid gap-x-12 gap-y-8 md:grid-cols-2">{months.map(m => { const l = people.filter(p => p.birthday && asDate(p.birthday).getMonth() === m).sort((a, b) => a.birthday!.slice(8).localeCompare(b.birthday!.slice(8))); return l.length ? <section key={m}><h2>{new Date(2000, m, 1).toLocaleDateString('en-GB', { month: 'long' })}</h2>{l.map(p => <Link key={p.id} href={`/people/${p.id}`} className="flex items-center gap-4 border-b border-line py-3 hover:text-accent"><b className="w-9 text-center font-serif text-3xl font-normal">{asDate(p.birthday!).getDate()}</b><span className="flex-1">{p.name}</span><span className="text-soft">{until(nextYearly(p.birthday!))}</span></Link>)}</section> : null; })}{!people.some(p => p.birthday) && <p className="text-soft">Add a birthday to someone’s page and it will show here.</p>}</div>}</>}</>;
}
