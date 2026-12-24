'use client';
import { useParams, useRouter } from 'next/navigation';
import { remove, save, toast, useAll, useRow } from '@/lib/data/store';
import { GOAL_KINDS } from '@/lib/words';
import { fmt, today } from '@/lib/util';
import { AddLine, Back, Check, Empty, F, IconBtn, Tabs } from '@/components/ui';
import { PhotoStrip } from '@/components/photos';

const STATUS = { not_started: 'Not started', in_progress: 'In progress', completed: 'Completed', paused: 'Paused' };
export default function Goal() {
  const { id } = useParams<{ id: string }>(), g = useRow('goals', id), router = useRouter(), steps = useAll('milestones').filter(m => m.goal_id === id).sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
  if (!g) return <Empty title="This goal isn’t here" line="It may have been removed." />;
  const setStatus = (status: string) => { save('goals', { id, status, ...(status === 'completed' ? { completed_on: g.completed_on ?? today(), progress: 100 } : { completed_on: null, ...(g.status === 'completed' && { progress: 90 }) }) }); if (status === 'completed' && g.status !== 'completed') toast('You did it. Stay with that for a minute.'); };
  const line = { not_started: 'It can stay a dream for as long as it needs to.', in_progress: 'However far along this is, you’ve begun.', completed: `You did this${g.completed_on ? ` on ${fmt(g.completed_on, { day: 'numeric', month: 'long', year: 'numeric' })}` : ''}.`, paused: 'Resting isn’t quitting. It’ll be here.' }[g.status];
  const moveBar = (steps_: { done: boolean }[]) => { if (steps_.length && g.status !== 'completed') save('goals', { id, progress: steps_.filter(s => s.done).length / steps_.length * 100, ...(g.status === 'not_started' && steps_.some(s => s.done) && { status: 'in_progress' }) }); };
  return <><div className="flex justify-between"><Back href="/goals">Goals and dreams</Back><IconBtn icon="bin" label="Remove this goal" onClick={() => { router.push('/goals'); remove('goals', id, 'Goal removed.'); }} /></div>
    <F bare hide area table="goals" row={g} k="title" label="Goal" placeholder="What are you dreaming of?" className="!min-h-0 resize-none font-serif text-[clamp(30px,4vw,44px)] leading-tight" /><p className="mt-2 text-soft">{line}</p>
    <div className="mt-6"><Tabs label="Status" items={STATUS} value={g.status as keyof typeof STATUS} onPick={setStatus} /></div>
    <div className="mt-9 grid gap-x-14 gap-y-10 lg:grid-cols-[1.4fr_1fr]"><div className="grid content-start gap-7"><F area table="goals" row={g} k="description" label="What would this look like?" />
      <div><div className="flex justify-between"><label htmlFor="pr">How far along it feels</label><span className="text-soft">{g.progress ?? 0}%</span></div><input id="pr" type="range" min={0} max={100} step={5} value={g.progress ?? 0} className="mt-2 w-full accent-accent" onChange={e => { const progress = Number(e.target.value); save('goals', { id, progress, ...(g.status === 'not_started' && progress > 0 && { status: 'in_progress' }) }); }} /></div>
      <section><h2>Little steps</h2><ul className="mt-2">{steps.map(m => <li key={m.id} className="flex items-center gap-2 border-b border-line"><Check on={m.done} label={`Done: ${m.title}`} onChange={done => { save('milestones', { id: m.id, done }); moveBar(steps.map(s => (s.id === m.id ? { done } : s))); }} /><div className="min-w-0 flex-1"><F bare hide table="milestones" row={m} k="title" label="Step" className="min-h-11" /></div><IconBtn icon="bin" label="Remove this step" onClick={() => remove('milestones', m.id)} /></li>)}</ul><div className="mt-3"><AddLine placeholder="One small step" onAdd={title => save('milestones', { goal_id: id, title, position: Date.now() })} /></div>{!!steps.length && <p className="mt-2 text-sm text-soft">Ticking a step moves the bar above. You can always move it yourself.</p>}</section></div>
      <div className="grid content-start gap-5"><F table="goals" row={g} k="category" label="Category" options={Object.fromEntries(Object.entries(GOAL_KINDS).map(([k, v]) => [k, v.name]))} /><F table="goals" row={g} k="target_on" label="A date to aim for, if you want one" /><F table="goals" row={g} k="priority" label="How much it matters right now" options={{ low: 'A little', medium: 'Quite a bit', high: 'A lot' }} />{g.status === 'completed' && <F table="goals" row={g} k="completed_on" label="Finished on" />}<F area table="goals" row={g} k="notes" label="Notes to yourself" /></div></div>
    <div className="mt-12"><PhotoStrip title="Pictures" owner={{ goal_id: id }} extra={{ date: today() }} /></div></>;
}
