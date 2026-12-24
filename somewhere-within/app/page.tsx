'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { remove, save, setSettings, useAll, useSettings } from '@/lib/data/store';
import { GREETINGS } from '@/lib/words';
import { useUpcoming } from '@/lib/upcoming';
import { elapsed, fmt, ofTheDay, pick, today, until } from '@/lib/util';
import { AddLine, Fav, Icon, IconBtn, Leaf, Modal, MoodPicker } from '@/components/ui';
import { Polaroid } from '@/components/photos';
import { entryTitle, newEntry } from '@/components/journal';
import { CareToday } from '@/components/Care';

function greet() {
  const h = new Date().getHours(), list = GREETINGS[h < 5 ? 'night' : h < 12 ? 'morning' : h < 17 ? 'afternoon' : h < 22 ? 'evening' : 'night'];
  const last = localStorage.getItem('greeting'), g = pick(list.filter(x => x !== last))!;
  localStorage.setItem('greeting', g); return g;
}
export default function Home() {
  const router = useRouter(), s = useSettings(), now = today();
  const [hello] = useState(greet), [tend, setTend] = useState(false);
  const reminders = useAll('reminders'), entries = useAll('entries'), photos = useAll('photos'), goals = useAll('goals'), moods = useAll('moods'), things = useAll('things'), links = useAll('photo_links'), up = useUpcoming();
  const [startId] = useState(() => { const last = localStorage.getItem('reminder'); const r = pick(reminders.filter(x => x.id !== last)) ?? reminders[0]; if (r) localStorage.setItem('reminder', r.id); return r?.id; });
  const [rid, setRid] = useState(startId), reminder = reminders.find(r => r.id === rid) ?? ofTheDay(reminders);
  // One real memory per visit: an older page or photograph, never anything invented.
  const [mem] = useState(() => { const pool = [...entries.filter(e => e.date && e.date < now).map(e => ({ entry: e.id, photo: '' })), ...photos.filter(p => p.date && p.date < now).map(p => ({ entry: '', photo: p.id }))]; return pick(pool); });
  const memEntry = entries.find(e => e.id === mem?.entry), memPhoto = photos.find(p => p.id === (mem?.photo || links.find(l => l.entry_id && l.entry_id === mem?.entry)?.photo_id));
  const mine = photos.find(p => p.id === s?.photo_id), mood = moods.find(m => m.date === now);
  const current = useMemo(() => goals.filter(g => g.status === 'in_progress').slice(0, 4), [goals]);
  const looking = things.filter(t => t.kind === 'looking' && !t.done && (!t.date || t.date >= now)), sameDay = entries.filter(e => e.date && e.date < now && e.date.slice(5) === now.slice(5)).length + photos.filter(p => p.date && p.date.slice(0, 4) < now.slice(0, 4) && p.date.slice(5) === now.slice(5)).length;
  const write = () => router.push(`/journal/${newEntry().id}?write`);
  return <>
    <section className="grid items-center gap-12 lg:grid-cols-[1.5fr_1fr]">
      <div className="paper px-6 py-9 sm:px-12 sm:py-12"><i className="tape" />
        <p className="text-soft">{fmt(now, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        <h1 className="mt-3 max-w-[16ch]">{hello}</h1>
        {reminder && <div className="mt-5 flex items-start gap-2"><p className="max-w-[38ch] font-serif text-[21px] italic leading-snug text-soft">{reminder.text}</p></div>}
        <div className="-ml-3 mt-1 flex items-center"><IconBtn icon="shuffle" label="Another reminder" onClick={() => setRid(pick(reminders.filter(r => r.id !== reminder?.id))?.id ?? rid)} />{reminder && <Fav on={reminder.favourite} onClick={() => save('reminders', { id: reminder.id, favourite: !reminder.favourite })} />}<button className="link px-2 text-sm" onClick={() => setTend(true)}>Your reminders</button></div>
        <button onClick={write} className="lined mt-6 block h-[108px] w-full text-left font-hand text-[25px] leading-[36px] text-soft transition hover:text-accent">Dear diary…</button>
      </div>
      <div className="relative mx-auto w-[min(290px,78%)] py-4"><Leaf className="absolute -right-16 -top-4 h-[108%] rotate-12 opacity-50" />
        {memPhoto || memEntry ? <Link href={memEntry ? `/journal/${memEntry.id}` : '/memories'} className="relative block">
          {memPhoto ? <Polaroid p={memPhoto} i={1} caption={memEntry ? entryTitle(memEntry) : memPhoto.caption} /> : <div className="paper rotate-2 p-7"><i className="tape" /><p className="font-serif text-2xl leading-tight">{entryTitle(memEntry!)}</p><p className="mt-3 line-clamp-5 text-soft">{memEntry!.text}</p></div>}
          <p className="relative mt-5 text-center text-soft">A little memory from {elapsed((memEntry?.date ?? memPhoto?.date)!)}</p></Link>
          : mine ? <Polaroid p={mine} i={1} caption="hi, you" />
          : <Link href="/settings" className="paper relative block rotate-2 p-7 text-center"><i className="tape" /><span className="mx-auto grid aspect-square place-items-center rounded bg-wash text-soft"><Icon name="photo" size={42} /></span><p className="mt-4 font-hand text-xl">a photo of you could live here</p></Link>}
      </div>
    </section>

    {s?.mood_on !== false && <section className="mt-14"><h2>How are you, really?</h2><p className="mb-4 text-soft">{mood ? 'Noted. You don’t have to explain it.' : 'Only if you feel like saying. No reasons needed.'}</p>
      <MoodPicker value={mood?.mood ?? ''} onPick={m => (m ? save('moods', { id: mood?.id, date: now, mood: m }) : mood && remove('moods', mood.id, '', { quiet: true }))} /></section>}

    <CareToday />

    <section className="mt-14 grid gap-x-14 gap-y-12 md:grid-cols-2">
      <div><h2>One small intention</h2><input aria-label="Today’s intention" className="bare mt-3 min-h-12 !border-line font-hand text-[23px]" placeholder="Today I’d like to…" maxLength={200} value={s?.intention_on === now ? s.intention : ''} onChange={e => setSettings({ intention: e.target.value, intention_on: now })} />
        <h2 className="mt-12">Something to look forward to</h2>{looking.length ? <ul className="mt-3">{looking.slice(0, 3).map(t => <li key={t.id} className="flex justify-between gap-4 border-b border-line py-3"><span className="min-w-0">{t.title}</span>{t.date && <span className="flex-none text-soft">{until(t.date)}</span>}</li>)}</ul> : <p className="mt-2 text-soft">A trip, a parcel, a Sunday. It can be tiny.</p>}
        <div className="mt-4"><AddLine placeholder="I’m looking forward to…" onAdd={title => save('things', { kind: 'looking', title })} /></div></div>
      <div><h2>Coming up</h2>{up.length ? <ul className="mt-3">{up.slice(0, 4).map(u => <li key={u.id}><Link href={u.href} className="flex min-h-12 items-center gap-3 border-b border-line py-2 hover:text-accent"><span className="text-rose"><Icon name={u.icon} size={18} /></span><span className="min-w-0 flex-1">{u.title}</span><span className="text-soft">{until(u.date)}</span></Link></li>)}</ul> : <p className="mt-2 text-soft">Nothing planned. An open calendar is nice too.</p>}
        <h2 className="mt-12">Growing slowly</h2>{current.length ? <ul className="mt-3">{current.map(g => <li key={g.id}><Link href={`/goals/${g.id}`} className="block border-b border-line py-3 hover:text-accent">{g.title}</Link></li>)}</ul> : <p className="mt-2 text-soft">When you begin a goal, it will sit here quietly. <Link href="/goals" className="underline">See them all</Link></p>}</div>
    </section>

    <section className="mt-16 flex flex-wrap items-center justify-between gap-6 rounded-[20px] bg-moss px-6 py-8 sm:px-10"><div><h2>Take me somewhere in time</h2><p className="mt-1 text-soft">{sameDay ? `You also kept ${sameDay === 1 ? 'something' : `${sameDay} things`} on this day in the past.` : 'Open an old page at random and visit the person you used to be.'}</p></div><div className="flex flex-wrap gap-2"><Link className="btn" href="/journal/time">Take me</Link>{!!sameDay && <Link className="btn ghost" href="/journal/time?day">On this day</Link>}</div></section>

    <Modal open={tend} onClose={() => setTend(false)} title="Your reminders"><AddLine placeholder="Something you want to be told" onAdd={text => save('reminders', { text })} /><ul className="mt-4">{[...reminders].sort((a, b) => Number(b.favourite) - Number(a.favourite) || a.created_at.localeCompare(b.created_at)).map(r => <li key={r.id} className="flex items-center border-b border-line"><textarea aria-label="Reminder" rows={1} className="bare min-h-0 resize-none py-3 [field-sizing:content]" value={r.text} onChange={e => save('reminders', { id: r.id, text: e.target.value })} /><Fav on={r.favourite} onClick={() => save('reminders', { id: r.id, favourite: !r.favourite })} /><IconBtn icon="bin" label="Remove this reminder" onClick={() => remove('reminders', r.id, 'Reminder removed.')} /></li>)}</ul></Modal>
  </>;
}
