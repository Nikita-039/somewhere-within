'use client';
import { useState } from 'react';
import Link from 'next/link';
import { HABITS, MEALS, choose, drink, eat, markFor, nextMark, tick, useCare, type Habit, type Meal } from '@/lib/care';
import { useAll } from '@/lib/data/store';
import { addDays, asDate, fmt, plural } from '@/lib/util';
import { Pick } from '@/components/Pick';
import { Ring } from '@/components/Care';
import { Check, Head, Icon, Leaf, Modal } from '@/components/ui';

const numbers = (from: number, to: number, w: string) => Array.from({ length: to - from + 1 }, (_, i) => [String(from + i), plural(from + i, w)] as const);
export default function Care() {
  const c = useCare(), { now, choices } = c, [picked, setPicked] = useState(now), [mine, setMine] = useState(false), books = useAll('books');
  const date = picked > now ? now : picked, d = c.day(date), left = choices.enough - d.done.length, reading = books.find(b => b.status === 'reading');
  const vine = Array.from({ length: 14 }, (_, i) => addDays(now, i - 13)), week = vine.slice(-7), next = nextMark(c.streak), mark = c.day(now).kept ? markFor(c.streak) : undefined;
  const say = c.streak ? (c.day(now).kept ? 'Today is in. See you tomorrow.' : 'Still going. Today is yours whenever you’re ready.') : c.total ? `There’s always another morning. You’ve shown up ${plural(c.total, 'day')} in all, and those stay yours.` : 'Day one can be any day. Even a Thursday.';

  const row = (k: Habit) => {
    const h = HABITS[k], part = k === 'water' ? d.water / choices.water : k === 'meals' ? d.meals.length / 3 : d.ticks.includes(k) ? 1 : 0, simple = k !== 'water' && k !== 'meals';
    const words = <span className="min-w-0 flex-1 basis-44"><span className="block text-lg">{h.name}</span><span className="block text-sm text-soft">{k === 'novel' && reading ? `Now reading ${reading.title}` : h.line}</span></span>;
    return <li key={k} className="border-b border-line py-3.5">
      {simple ? <button type="button" aria-pressed={part === 1} onClick={() => tick(date, k)} className="group flex w-full items-center gap-4 text-left"><Ring k={k} part={part} />{words}</button>
        : <div className="flex flex-wrap items-center gap-x-4 gap-y-3"><Ring k={k} part={part} />{words}
          {k === 'meals' ? <div className="flex flex-wrap gap-2" role="group" aria-label="Meals">{(Object.entries(MEALS) as [Meal, string][]).map(([m, n]) => <button type="button" key={m} className="chip !min-h-11" aria-pressed={d.meals.includes(m)} onClick={() => eat(date, m)}>{n}</button>)}</div>
            : <div className="flex flex-wrap" role="group" aria-label="Glasses of water">{Array.from({ length: Math.max(choices.water, d.water) }, (_, i) => i + 1).map(n => <button type="button" key={n} aria-label={plural(n, 'glass', 'glasses')} aria-pressed={n <= d.water} onClick={() => drink(date, n)} className="glass"><i /></button>)}</div>}</div>}
    </li>;
  };

  return <><Head title="Taking care of me" line="Small things, most days. That’s all consistency ever was."><button className="btn ghost" onClick={() => setMine(true)}>Make it mine</button></Head>
    <section className="relative overflow-hidden rounded-[20px] bg-moss px-6 py-8 sm:px-10"><Leaf className="absolute -right-3 -top-6 h-64 rotate-[24deg] opacity-40" />
      <div className="relative flex flex-wrap items-end gap-x-6 gap-y-1"><span data-streak={c.streak} className="font-serif text-[86px] leading-[.85]">{c.streak}</span><span className="pb-1 font-serif text-2xl">{c.streak === 1 ? 'day' : 'days'} in a row<span className="block font-sans text-base text-soft">{c.best > c.streak ? `Your longest is ${plural(c.best, 'day')}. ` : ''}{c.total > 0 && `${plural(c.total, 'good day')} in all.`}</span></span></div>
      <p className="relative mt-5 max-w-[52ch] text-lg">{say}</p>
      <div className="vine relative mt-7" role="group" aria-label="The last two weeks">{vine.map((x, i) => { const v = c.day(x); return <button type="button" key={x} aria-pressed={x === date} data-kept={v.kept || undefined} data-some={(!v.kept && !!v.done.length) || undefined} data-up={i % 2 === 0 || undefined} aria-label={`${fmt(x, { weekday: 'long', day: 'numeric', month: 'long' })}: ${v.kept ? 'a good day' : v.done.length ? 'a little' : 'quiet'}`} onClick={() => setPicked(x)}><svg viewBox="0 0 24 34" aria-hidden="true"><path d="M12 33C1 25 1 11 12 1c11 10 11 24 0 32z" /></svg><small>{asDate(x).getDate()}</small></button>; })}</div>
      <p className="relative mt-3 text-sm text-soft">One quiet day in a week won’t break your streak. Forgot to tick something? Tap that day’s leaf.</p></section>
    {mark && <section className="paper mx-auto mt-10 max-w-xl px-8 py-9 text-center"><i className="tape" /><p className="font-script text-4xl text-accent">{plural(c.streak, 'day')}</p><p className="mt-3 font-serif text-2xl italic">{mark}</p></section>}

    <div className="mt-12 grid gap-x-14 gap-y-12 lg:grid-cols-[1.35fr_1fr]">
      <section><div className="flex flex-wrap items-baseline justify-between gap-3"><h2>{date === now ? 'Today' : fmt(date, { weekday: 'long', day: 'numeric', month: 'long' })}</h2>{date !== now && <button className="link" onClick={() => setPicked(now)}>Back to today</button>}</div>
        <p className="mt-1 text-soft" role="status">{!choices.on.length ? 'Nothing chosen yet. “Make it mine” has the list.' : left > 0 ? `${left === choices.enough ? `Any ${left}` : `${left} more`} of these ${left === 1 && choices.enough > 1 ? 'makes' : 'make'} it a good day.` : d.done.length === choices.on.length ? 'Every single one. How lovely.' : 'That’s enough for a good day. The rest is a bonus.'}</p>
        <ul className="mt-3">{choices.on.map(row)}</ul></section>
      <section><h2>The last seven days</h2><ul className="mt-4 grid gap-5">{choices.on.map(k => { const h = c.forHabit(k), n = week.filter(x => c.day(x).done.includes(k)).length; return <li key={k}><p className="flex justify-between gap-3"><span>{HABITS[k].name}</span><span className="text-soft">{h.streak > 1 ? `${h.streak} in a row` : n ? `${n} of 7` : 'whenever you like'}</span></p><div className="mt-2 flex gap-1.5" role="img" aria-label={`${n} of the last 7 days`}>{week.map(x => <i key={x} title={fmt(x)} className={`h-2.5 flex-1 rounded-full ${c.day(x).done.includes(k) ? 'bg-sage' : 'bg-wash'}`} />)}</div></li>; })}</ul>
        <p className="mt-6 text-soft">{next ? `Your next little milestone is ${next} days.` : 'You’re past every milestone I had. Make up your own.'} {choices.on.includes('novel') && <Link href="/books" className="underline">Open my bookshelf</Link>}</p></section>
    </div>

    <Modal open={mine} onClose={() => setMine(false)} title="Make it mine"><p className="mb-4 text-soft">Keep only what helps right now. Changes start from today, and past days stay as they were.</p>
      <div className="grid sm:grid-cols-2">{(Object.keys(HABITS) as Habit[]).map(k => <Check key={k} on={choices.on.includes(k)} onChange={y => choose({ on: y ? [...choices.on, k] : choices.on.filter(x => x !== k) })}><Icon name={HABITS[k].icon} size={18} />{HABITS[k].name}</Check>)}</div>
      <div className="mt-5 grid gap-4 sm:grid-cols-2"><div><label htmlFor="cw" className="mb-1 block text-sm text-soft">Water in a day</label><Pick id="cw" value={String(choices.water)} options={numbers(4, 14, 'glass').map(([k]) => [k, plural(+k, 'glass', 'glasses')] as const)} onChange={v => choose({ water: +v })} /></div>
        {!!choices.on.length && <div><label htmlFor="ce" className="mb-1 block text-sm text-soft">Enough for a good day</label><Pick id="ce" value={String(choices.enough)} options={numbers(1, choices.on.length, 'thing')} onChange={v => choose({ enough: +v })} /></div>}</div>
      <button className="btn mt-7" onClick={() => setMine(false)}>Done</button></Modal></>;
}
