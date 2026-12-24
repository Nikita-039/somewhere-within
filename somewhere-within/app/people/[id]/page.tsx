'use client';
import { useParams, useRouter } from 'next/navigation';
import { remove, save, toast, useAll, useRow } from '@/lib/data/store';
import { nextYearly, today, until } from '@/lib/util';
import { AddLine, Back, Check, Empty, F, IconBtn } from '@/components/ui';
import { PhotoStrip } from '@/components/photos';

export default function Person() {
  const { id } = useParams<{ id: string }>(), p = useRow('people', id), router = useRouter(), dates = useAll('person_dates').filter(d => d.person_id === id);
  if (!p) return <Empty title="This page isn’t here" line="It may have been removed." />;
  return <><div className="flex justify-between"><Back href="/people">People</Back><IconBtn icon="bin" label="Remove this person" onClick={() => { router.push('/people'); remove('people', id, 'Page removed.'); }} /></div>
    <F bare hide table="people" row={p} k="name" label="Name" placeholder="Their name" className="font-serif text-[clamp(32px,5vw,52px)]" /><F bare hide table="people" row={p} k="relation" label="Who they are to you" placeholder="Who they are to you" className="text-lg text-soft" />
    <div className="mt-8 grid gap-x-14 gap-y-9 lg:grid-cols-[1.5fr_1fr]"><div className="grid content-start gap-6"><F area table="people" row={p} k="memories" label="Favourite memories together" className="f-hand !min-h-40" /><F area table="people" row={p} k="remember" label="Things I want to remember" placeholder="How they take their coffee. What they’re nervous about." /><F area table="people" row={p} k="notes" label="Notes" /></div>
      <div className="grid content-start gap-6"><div><F table="people" row={p} k="birthday" label="Birthday" />{p.birthday && <><p className="mt-2 text-soft">Comes round {until(nextYearly(p.birthday))}.</p><Check on={p.remind} onChange={remind => { save('people', { id, remind }); if (remind) toast('I’ll remind you on the day, if reminders are on in Settings.'); }}>Remind me on the day</Check></>}</div>
        <section><h3>Other dates that matter</h3>{dates.map(d => <div key={d.id} className="mt-2 grid grid-cols-[1fr_150px_auto] items-center gap-2"><F hide bare table="person_dates" row={d} k="title" label="What for" className="min-h-11" /><F hide table="person_dates" row={d} k="date" label="Date" /><IconBtn icon="bin" label="Remove this date" onClick={() => remove('person_dates', d.id)} /></div>)}<div className="mt-3"><AddLine placeholder="The day we met" onAdd={title => save('person_dates', { person_id: id, title })} /></div></section>
        <F area table="people" row={p} k="gifts" label="Gift ideas" placeholder="They mentioned it once and thought you forgot." /></div></div>
    <div className="mt-12"><PhotoStrip title="Photos together" owner={{ person_id: id }} extra={{ date: today() }} /></div></>;
}
