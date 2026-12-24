'use client';
import { useMemo, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAll } from '@/lib/data/store';
import { elapsed, fmt, pick, plural, today } from '@/lib/util';
import { Back, Empty, Tabs } from '@/components/ui';
import { EntryLine, Letter, byDate } from '@/components/journal';
import { Polaroid } from '@/components/photos';

export default function Time() {
  const router = useRouter(), day = useSearchParams().has('day'), all = useAll('entries'), photos = useAll('photos'), now = today();
  const [id, setId] = useState(''), [busy, setBusy] = useState(false), deck = useRef<HTMLDivElement>(null), found = useRef<HTMLDivElement>(null);
  const pool = useMemo(() => { const written = all.filter(e => e.text.trim() || e.title.trim()), old = written.filter(e => e.date && e.date < now); return old.length ? old : written; }, [all, now]);
  const e = all.find(x => x.id === id), same = all.filter(x => x.date && x.date.slice(0, 4) < now.slice(0, 4) && x.date.slice(5) === now.slice(5)).sort(byDate), pics = photos.filter(p => p.date && p.date.slice(0, 4) < now.slice(0, 4) && p.date.slice(5) === now.slice(5));
  const go = async () => {
    setBusy(true); setId('');
    const cards = [...(deck.current?.children ?? [])] as HTMLElement[];
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches && cards.length) {
      const at = (x: number) => `translateX(${x * 48}px) rotate(${x * 5}deg)`, r = () => Math.random() * 6 - 3;
      await Promise.all(cards.map((el, i) => el.animate([{ transform: at(i - 3) }, { transform: at(0) }, { transform: `${at(r())} translateY(-34px)` }, { transform: at(r()) }, { transform: `${at(r())} translateY(26px)` }, { transform: at(0) }, { transform: at(i - 3) }], { duration: 1500, easing: 'ease-in-out' }).finished));
      await pick(cards)!.animate([{}, { translate: '0 -46px' }, { translate: '0 60px', opacity: 0 }], { duration: 650, easing: 'ease-in' }).finished;
    }
    const choice = pool.filter(x => x.id !== id); setId(pick(choice.length ? choice : pool)!.id); setBusy(false);
    setTimeout(() => found.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
  };
  return <><Back href="/journal">My journal</Back><Tabs label="View" items={{ any: 'Somewhere in time', day: 'On this day' }} value={day ? 'day' : 'any'} onPick={v => router.replace(v === 'day' ? '/journal/time?day' : '/journal/time')} />
    {day ? <div className="mt-8"><h1>On this day</h1><p className="mt-2 text-soft">{fmt(now, { day: 'numeric', month: 'long' })}, in other years.</p>
      {same.map(x => <section key={x.id} className="mt-7"><h2 className="text-soft">{x.date!.slice(0, 4)}, {elapsed(x.date!)}</h2><EntryLine e={x} /></section>)}
      {!!pics.length && <div className="mt-12 grid grid-cols-2 gap-6 sm:grid-cols-4">{pics.map((p, i) => <Polaroid key={p.id} p={p} i={i} caption={p.caption || p.date!.slice(0, 4)} />)}</div>}
      {!same.length && !pics.length && <Empty art="leaf" title="Nothing from this day yet" line="If you keep something today, it will be waiting here next year." />}</div>
    : !pool.length ? <Empty title="Nowhere to travel yet" line="Write a few pages first. Later, one of them will find you here." />
    : <div className="mt-8"><div className="text-center"><h1>Take me somewhere in time</h1><p className="mt-2 text-soft">{pool.length === 1 ? 'There’s one page to visit so far.' : `One of your ${plural(pool.length, 'page')} is about to find you.`}</p>
      <div ref={deck} className="deck" aria-hidden="true">{Array.from({ length: 7 }, (_, i) => <span key={i} className="mini" style={{ transform: `translateX(${(i - 3) * 48}px) rotate(${(i - 3) * 5}deg)` }}><i /></span>)}</div><button className="btn" disabled={busy} onClick={go}>{busy ? 'Travelling…' : id ? 'Open another memory' : 'Take me'}</button></div>
      <div ref={found} className="scroll-mt-6 pt-10" aria-live="polite">{e && <div key={e.id} className="unfold"><p className="mb-8 text-center font-serif text-2xl italic">Here’s a little visit to the person you used to be.</p><Letter e={e} visiting /></div>}</div></div>}
  </>;
}
