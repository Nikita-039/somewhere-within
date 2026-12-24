'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { thumbUrl, save, useAll } from '@/lib/data/store';
import { has, pick, today } from '@/lib/util';
import { Empty, Head, Tabs } from '@/components/ui';

const VIEWS = { all: 'All shelves', reading: 'Reading now', want: 'Want to read', completed: 'Finished', favourite: 'Favourites', abandoned: 'Let go' };
const SHELVES = { reading: 'Reading now', want: 'Want to read', completed: 'Finished', abandoned: 'Let go, and that’s fine' };
const INK = ['#5f7050', '#8f5a57', '#6b4a36', '#a57a3f', '#7f8a68', '#a87c74', '#4d5a4a', '#9a7b60'];
export default function Books() {
  const books = useAll('books'), links = useAll('photo_links'), photos = useAll('photos'), router = useRouter();
  const [view, setView] = useState<keyof typeof VIEWS>('all'), [q, setQ] = useState(''), [idea, setIdea] = useState('');
  const want = books.filter(b => b.status === 'want'), chosen = books.find(b => b.id === idea), found = books.filter(b => has(q, b.title, b.author));
  const add = () => router.push(`/books/${save('books', { status: view === 'all' || view === 'favourite' ? 'want' : view, started_on: view === 'reading' ? today() : null, favourite: view === 'favourite' }).id}`);
  const Shelf = ({ name, list }: { name: string; list: typeof books }) => !list.length ? null : <section className="mt-12"><h2 className="mb-5">{name}</h2><div className="grid grid-cols-[repeat(auto-fill,minmax(112px,1fr))] items-end gap-x-5 gap-y-9">{list.map((b, i) => { const c = photos.find(p => p.id === links.find(l => l.book_id === b.id)?.photo_id); return <Link key={b.id} href={`/books/${b.id}`} className="group block border-b-[7px] border-[var(--kraft2)]"><span className="relative mx-auto block aspect-[2/3] w-[88%] overflow-hidden rounded-r-md rounded-l-[2px] shadow-lg transition group-hover:-translate-y-2" style={{ background: INK[(b.title.length + i) % INK.length] }}>{c ? <img src={thumbUrl(c)} alt={b.title} loading="lazy" className="size-full object-cover" /> : <span className="flex size-full flex-col justify-between p-3 text-[#fffaf1]"><b className="line-clamp-5 font-serif text-lg font-normal leading-tight [overflow-wrap:anywhere]">{b.title || 'Untitled'}</b><span className="line-clamp-2 text-xs">{b.author}</span></span>}<i className="absolute inset-y-0 left-0 w-2 bg-black/15" /></span></Link>; })}</div></section>;
  return <><Head title="My bookshelf" line="Stories you’re in the middle of, and stories that stayed."><button className="btn" onClick={add}>Add a book</button></Head>
    {!books.length ? <Empty title="An empty shelf is full of possibility" line="Which novel do you keep recommending to people? Start there."><button className="btn mt-2" onClick={add}>Add a book</button></Empty> : <>
      <div className="flex flex-wrap items-center gap-3"><Tabs label="Shelf" items={VIEWS} value={view} onPick={setView} /><input type="search" className="field sm:!w-60" aria-label="Search books" placeholder="Search books" value={q} onChange={e => setQ(e.target.value)} /></div>
      {!!want.length && <div className="mt-7 flex flex-wrap items-center gap-5 rounded-[20px] bg-blush px-6 py-5"><button className="btn" onClick={() => setIdea((pick(want.filter(b => b.id !== idea)) ?? want[0]).id)}>{chosen ? 'Another one' : 'What should I read next?'}</button><p key={idea} className="arrive min-w-0 flex-1 font-serif text-xl" aria-live="polite">{chosen ? <Link href={`/books/${chosen.id}`} className="underline decoration-line underline-offset-4">{chosen.title}{chosen.author && ` by ${chosen.author}`}</Link> : 'Picked from your own list.'}</p></div>}
      {view === 'all' ? Object.entries(SHELVES).map(([k, n]) => <Shelf key={k} name={n} list={found.filter(b => b.status === k)} />) : <Shelf name={VIEWS[view]} list={found.filter(b => (view === 'favourite' ? b.favourite : b.status === view))} />}
      {!found.some(b => view === 'all' || (view === 'favourite' ? b.favourite : b.status === view)) && <p className="py-14 text-center text-soft">No books here yet.</p>}</>}</>;
}
