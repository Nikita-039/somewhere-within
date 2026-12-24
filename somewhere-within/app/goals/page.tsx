'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { thumbUrl, save, useAll } from '@/lib/data/store';
import { GOAL_KINDS } from '@/lib/words';
import { fmt, plural } from '@/lib/util';
import { Bar, Empty, Head, Tabs } from '@/components/ui';
import { ThingList } from '@/components/things';

const VIEWS = { goals: 'Goals', done: 'Things I’ve done', someday: 'Someday', bucket: 'Bucket list', looking: 'Looking forward to' };
export default function Goals() {
  const goals = useAll('goals'), links = useAll('photo_links'), photos = useAll('photos'), router = useRouter();
  const [view, setView] = useState<keyof typeof VIEWS>(() => { const v = new URLSearchParams(location.search).get('see') as keyof typeof VIEWS; return v in VIEWS ? v : 'goals'; });
  const open = goals.filter(g => g.status !== 'completed'), done = goals.filter(g => g.status === 'completed').sort((a, b) => (b.completed_on ?? '').localeCompare(a.completed_on ?? ''));
  const kinds = [...new Set([...Object.keys(GOAL_KINDS), ...open.map(g => g.category)])];
  const add = (category: string) => router.push(`/goals/${save('goals', { title: '', category, priority: 'medium' }).id}`);
  const rank = { in_progress: 0, not_started: 1, paused: 2 } as Record<string, number>;
  return <><Head title="Goals and dreams" line="These are directions, not deadlines. They’ll wait for you."><button className="btn" onClick={() => add('growth')}>Add a goal</button></Head><Tabs label="View" items={VIEWS} value={view} onPick={setView} />
    {view === 'goals' && <div className="mt-10 grid gap-x-14 gap-y-12 md:grid-cols-2">{kinds.map(k => { const l = open.filter(g => g.category === k).sort((a, b) => rank[a.status] - rank[b.status] || a.created_at.localeCompare(b.created_at)); return <section key={k}><div className="flex items-baseline justify-between"><h2>{GOAL_KINDS[k]?.name ?? (k || 'Everything else')}</h2><button className="link text-sm" onClick={() => add(k)}>Add one</button></div>
      <ul className="mt-2">{l.map(g => <li key={g.id}><Link href={`/goals/${g.id}`} className="block border-b border-line py-3.5 transition hover:text-accent"><span className="flex items-baseline justify-between gap-4"><span className="min-w-0">{g.title || 'A goal without a name'}</span><span className="flex-none text-sm text-soft">{g.status === 'paused' ? 'Resting' : g.target_on ? fmt(g.target_on, { month: 'short', year: 'numeric' }) : ''}</span></span>{g.status === 'in_progress' && <span className="mt-2.5 block"><Bar v={g.progress ?? 0} label={`${g.progress ?? 0}% of the way`} /></span>}</Link></li>)}{!l.length && <li className="py-3 text-soft">Nothing here right now.</li>}</ul></section>; })}</div>}
    {view === 'done' && (done.length ? <><p className="mt-8 text-soft">{plural(done.length, 'thing')} you once only hoped to do.</p><div className="mt-6 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">{done.map((g, i) => { const p = photos.find(x => x.id === links.find(l => l.goal_id === g.id)?.photo_id); return <Link key={g.id} href={`/goals/${g.id}`} className="paper block p-6 transition hover:-translate-y-1" style={{ rotate: `${[-.8, .7, -.4][i % 3]}deg` }}><i className="tape" />{p && <img src={thumbUrl(p)} alt="" loading="lazy" className="mb-4 aspect-[4/3] w-full rounded object-cover" />}<b className="block font-serif text-2xl font-normal leading-tight">{g.title}</b><span className="mt-2 block text-soft">{g.completed_on ? fmt(g.completed_on) : ''}</span></Link>; })}</div></> : <Empty art="leaf" title="This shelf is for finished things" line="There’s no rush to fill it. When something lands here, it’ll be worth looking at." />)}
    {(view === 'someday' || view === 'bucket' || view === 'looking') && <ThingList key={view} kind={view} />}</>;
}
