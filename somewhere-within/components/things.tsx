'use client';
import { useState } from 'react';
import type { Row } from '@/lib/schema';
import { remove, save, useAll } from '@/lib/data/store';
import { HAPPY_TYPES } from '@/lib/words';
import { fmt, pick, today, until } from '@/lib/util';
import { Pick } from './Pick';
import { AddLine, Check, Empty, F, IconBtn } from './ui';

type Kind = Row<'things'>['kind'];
const TEXT: Record<string, { line: string; add: string; empty: string; note: string }> = {
  someday: { line: 'No dates, no pressure. Only things you’d like to do someday.', add: 'Someday I want to…', empty: 'What’s one small thing you’ve always wanted to try?', note: 'Why this one?' },
  bucket: { line: 'Experiences to have in this lifetime.', add: 'Before I’m old and grey…', empty: 'Go big. Nobody’s checking.', note: 'Tell it how you imagine it' },
  looking: { line: 'Plans, trips, parcels, dinners, long weekends.', add: 'I’m looking forward to…', empty: 'Even a good breakfast counts.', note: 'A little more about it' },
  happy: { line: 'Small things that make a day better.', add: 'Something that makes me happy', empty: 'A song, a corner table, the first rain. Start anywhere.', note: 'Why it works' },
  overcome: { line: 'Things you got through. Only you can add these.', add: 'I got through…', empty: 'When you’re ready, write down something you survived. It’s good to have on a hard day.', note: 'What helped?' },
};
export function ThingList({ kind }: { kind: Kind }) {
  const list = useAll('things').filter(t => t.kind === kind), t = TEXT[kind], tick = kind === 'someday' || kind === 'bucket' || kind === 'looking', dated = kind === 'looking' || kind === 'overcome';
  const [open, setOpen] = useState(''), [idea, setIdea] = useState(''), [type, setType] = useState(HAPPY_TYPES[0]), left = list.filter(x => !x.done), chosen = left.find(x => x.id === idea);
  const row = (x: Row<'things'>) => <li key={x.id} className="border-b border-line py-1"><div className="flex items-center gap-2">{tick && <Check on={x.done} label={`Done: ${x.title}`} onChange={done => save('things', { id: x.id, done, done_on: done ? today() : null })} />}<div className="min-w-0 flex-1"><F bare hide table="things" row={x} k="title" label="Title" className={`min-h-11 ${x.done ? 'text-soft' : ''}`} /></div>{x.done && x.done_on ? <span className="flex-none text-sm text-soft">{fmt(x.done_on)}</span> : x.date && <span className="flex-none text-sm text-soft">{kind === 'looking' ? until(x.date) : fmt(x.date)}</span>}<IconBtn icon={open === x.id ? 'up' : 'down'} label={open === x.id ? 'Close details' : 'Details'} onClick={() => setOpen(open === x.id ? '' : x.id)} /><IconBtn icon="bin" label={`Remove ${x.title}`} onClick={() => remove('things', x.id)} /></div>
    {open !== x.id && x.note && <p className={`pb-3 text-soft ${tick ? 'pl-8' : ''}`}>{x.note}</p>}{open === x.id && <div className="arrive grid gap-3 pb-4 sm:grid-cols-[1fr_190px]"><F area table="things" row={x} k="note" label={t.note} />{dated && <F table="things" row={x} k="date" label="When" />}{kind === 'happy' && <F table="things" row={x} k="type" label="Kind" options={Object.fromEntries(HAPPY_TYPES.map(h => [h, h]))} />}</div>}</li>;
  return <div className="mt-8"><p className="mb-4 text-soft">{t.line}</p><div className="flex max-w-2xl flex-wrap gap-2 sm:flex-nowrap">{kind === 'happy' && <Pick label="Kind" className="field !w-auto" value={type} options={HAPPY_TYPES} onChange={setType} />}<AddLine placeholder={t.add} onAdd={title => save('things', { kind, title, ...(kind === 'happy' && { type }) })} /></div>
    {(kind === 'someday' || kind === 'bucket') && left.length > 0 && <div className="mt-7 flex flex-wrap items-center gap-5 rounded-[20px] bg-moss px-6 py-5"><button className="btn" onClick={() => setIdea((pick(left.filter(x => x.id !== idea)) ?? left[0]).id)}>{chosen ? 'Another idea' : 'Give me an adventure'}</button><p key={idea} className="arrive min-w-0 flex-1 font-serif text-xl" aria-live="polite">{chosen ? `How about: ${chosen.title}` : 'Bored? Pick one from your own list.'}</p></div>}
    {!list.length ? <Empty art="leaf" title="Nothing here yet" line={t.empty} /> : kind === 'happy' ? HAPPY_TYPES.filter(h => list.some(x => (x.type || HAPPY_TYPES.at(-1)) === h)).map(h => <section key={h} className="mt-8"><h3>{h}</h3><ul>{list.filter(x => (x.type || HAPPY_TYPES.at(-1)) === h).map(row)}</ul></section>)
      : <><ul className="mt-6">{left.sort((a, b) => (a.date ?? '9').localeCompare(b.date ?? '9')).map(row)}</ul>{list.some(x => x.done) && <section className="mt-10"><h2>{kind === 'looking' ? 'It happened' : 'You did these'}</h2><ul className="mt-2">{list.filter(x => x.done).map(row)}</ul></section>}</>}</div>;
}
