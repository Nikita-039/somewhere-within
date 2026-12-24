'use client';
import Link from 'next/link';
import { HABITS, oneMore, useCare, type Habit } from '@/lib/care';
import { plural } from '@/lib/util';
import { Icon } from './ui';

/** A round habit with a ring that fills as the day goes on. */
export const Ring = ({ k, part, size = 58 }: { k: Habit; part: number; size?: number }) => (
  <span className="habit" data-full={part >= 1 || undefined} style={{ width: size, height: size, '--p': `${Math.min(1, part) * 360}deg` } as React.CSSProperties}><span><Icon name={part >= 1 ? 'check' : HABITS[k].icon} size={size * .4} /></span></span>
);

/** The little version for the home page. */
export function CareToday() {
  const c = useCare(), d = c.day(c.now);
  if (!c.choices.on.length) return null;
  const part = (k: Habit) => (k === 'water' ? d.water / c.choices.water : k === 'meals' ? d.meals.length / 3 : d.ticks.includes(k) ? 1 : 0);
  const count = (k: Habit) => (k === 'water' ? `${d.water} of ${c.choices.water}` : k === 'meals' ? `${d.meals.length} of 3` : '');
  return <section className="mt-14"><div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1"><h2>Taking care of me</h2><Link href="/care" className="link">{c.streak ? `${plural(c.streak, 'day')} in a row` : 'See it all'}<Icon name="right" size={15} /></Link></div>
    <p className="mb-4 text-soft">{d.kept ? 'You’ve done enough for a good day.' : 'Tap whatever you’ve done. Nobody’s checking.'}</p>
    <div className="flex flex-wrap gap-x-1 gap-y-3">{c.choices.on.map(k => { const full = part(k) >= 1, stay = full && (k === 'water' || k === 'meals'); return (
      <button key={k} type="button" aria-pressed={full} aria-label={`${HABITS[k].name}${count(k) && `, ${count(k)}`}`} onClick={() => !stay && oneMore(k)} className="grid w-[88px] content-start justify-items-center gap-1.5 rounded-2xl px-1 py-2 text-sm transition hover:bg-wash"><Ring k={k} part={part(k)} /><span>{HABITS[k].name}</span>{count(k) && <span className="-mt-1.5 text-xs text-soft">{count(k)}</span>}</button>); })}</div>
  </section>;
}
