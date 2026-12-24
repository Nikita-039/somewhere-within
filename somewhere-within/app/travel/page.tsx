'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { photoUrl, save, saveMany, useAll } from '@/lib/data/store';
import { CHECKLIST } from '@/lib/words';
import { daysBetween, fmt, plural, today as fmtToday, until } from '@/lib/util';
import { Empty, Head, Tabs } from '@/components/ui';
import { TravelMap } from '@/components/Map';

const VIEWS = { trips: 'Trips', been: 'Where I’ve been', map: 'Map' };
export default function Travel() {
  const trips = useAll('trips'), stops = useAll('stops'), links = useAll('photo_links'), photos = useAll('photos'), router = useRouter(), [view, setView] = useState<keyof typeof VIEWS>('trips');
  const start = () => { const t = save('trips', { status: 'dreaming', currency: '₹' }); saveMany('checklist', CHECKLIST.map((text, position) => ({ trip_id: t.id, text, position }))); router.push(`/travel/${t.id}`); };
  const cover = (id: string) => photos.find(p => p.id === links.find(l => l.trip_id === id)?.photo_id), name = (t: (typeof trips)[number]) => t.title || t.destination || 'A trip without a name';
  const been = trips.filter(t => t.status === 'completed').sort((a, b) => (b.start_on ?? '').localeCompare(a.start_on ?? '')), ahead = trips.filter(t => t.status !== 'completed').sort((a, b) => (a.start_on ?? '9').localeCompare(b.start_on ?? '9')), list = view === 'been' ? been : ahead;
  const at = (x: { lat: number | null; lng: number | null }) => x.lat !== null && x.lng !== null, doneIds = new Set(been.map(t => t.id));
  const pins = [...trips.filter(at).map(t => ({ id: `/travel/${t.id}`, lat: t.lat!, lng: t.lng!, label: name(t), colour: doneIds.has(t.id) ? 'var(--deep)' : 'var(--rose)' })), ...stops.filter(at).map(s => ({ id: `/travel/${s.trip_id}`, lat: s.lat!, lng: s.lng!, label: s.name || 'A stop', colour: s.visited || doneIds.has(s.trip_id!) ? 'var(--deep)' : 'var(--rose)' }))];
  return <><Head title="Travel" line="The places you’re dreaming of, and the ones that already changed you a little."><button className="btn" onClick={start}>Plan a trip</button></Head><Tabs label="View" items={VIEWS} value={view} onPick={setView} />
    {view === 'map' ? <div className="mt-6"><TravelMap pins={pins} height={560} onOpen={p => router.push(p.id)} /><p className="mt-3 flex flex-wrap gap-x-6 text-soft"><span className="flex items-center gap-2"><i className="size-3 rounded-full bg-rose" />Hoping to visit</span><span className="flex items-center gap-2"><i className="size-3 rounded-full bg-deep" />Been there</span>{!pins.length && <span>Place a trip on the map and it will show up here.</span>}</p></div>
      : list.length ? <div className="mt-9 grid gap-x-9 gap-y-11 md:grid-cols-2">{list.map((t, i) => { const c = cover(t.id); return <Link key={t.id} href={`/travel/${t.id}`} className="group block"><span className={`block aspect-[16/10] overflow-hidden rounded-[18px] ${['bg-moss', 'bg-blush', 'bg-wash'][i % 3]}`}>{c ? <img src={photoUrl(c)} alt="" loading="lazy" className="size-full object-cover transition duration-700 group-hover:scale-[1.03]" /> : <Hills />}</span><b className="mt-4 block font-serif text-[27px] font-normal leading-tight group-hover:text-accent">{name(t)}</b><span className="text-soft">{t.start_on ? `${fmt(t.start_on)}${t.end_on ? `, ${plural(Math.max(1, daysBetween(t.start_on, t.end_on) + 1), 'day')}` : ''}${t.status !== 'completed' && t.start_on >= fmtToday() ? `, ${until(t.start_on)}` : ''}` : { dreaming: 'Dreaming about it', planned: 'Planned', travelling: 'On the road', completed: 'Been there' }[t.status]}</span></Link>; })}</div>
      : view === 'been' ? <Empty art="leaf" title="No finished trips yet" line="When you mark a trip as completed, its days, photos and notes stay together here." /> : <Empty art="leaf" title="Where to first?" line="It can be the mountains, or the next town over for good coffee."><button className="btn mt-2" onClick={start}>Plan a trip</button></Empty>}</>;
}
const Hills = () => <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" className="size-full" aria-hidden="true"><circle cx="236" cy="58" r="24" fill="var(--glow)" /><path d="M0 130C50 84 90 96 130 118s80-46 120-34 50 30 70 28v88H0z" fill="var(--sage)" opacity=".45" /><path d="M0 158c60-34 110-22 160-8s110-24 160-10v60H0z" fill="var(--sage)" opacity=".7" /><path d="M0 182c70-20 150 6 210-6s80-8 110-4v28H0z" fill="var(--deep)" /></svg>;
