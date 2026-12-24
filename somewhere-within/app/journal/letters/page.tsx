'use client';
import { useState } from 'react';
import { remove, save, toast, useAll, useSettings } from '@/lib/data/store';
import { RECIPIENTS } from '@/lib/words';
import { addDays, elapsed, fmt, longDate, nextYearly, today, until } from '@/lib/util';
import { DateBox, Pick } from '@/components/Pick';
import { Back, Empty, Head, IconBtn, Modal, confirmGently } from '@/components/ui';
import { Rich, Words } from '@/components/Rich';

const KEY = 'letter-draft';
const fresh = { recipient: RECIPIENTS[0], title: '', html: '', text: '', open_on: '' };
export default function Letters() {
  const letters = useAll('letters'), s = useSettings(), now = today();
  const [writing, setWriting] = useState(false), [id, setId] = useState<string | null>(null);
  const [d, setD] = useState<typeof fresh>(() => { try { return { ...fresh, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return fresh; } });
  const change = (p: Partial<typeof fresh>) => setD(o => { const n = { ...o, ...p }; localStorage.setItem(KEY, JSON.stringify(n)); return n; });
  const suggest = (r: string) => (r === RECIPIENTS[2] ? (s?.birthday ? nextYearly(s.birthday) : '') : r === RECIPIENTS[3] ? addDays(now, 365) : '');
  const ready = (l: { open_on: string | null; opened_on: string | null }) => !!l.opened_on || !l.open_on || l.open_on <= now;
  const list = [...letters].sort((a, b) => Number(ready(b)) - Number(ready(a)) || (a.open_on ?? '').localeCompare(b.open_on ?? '')), l = letters.find(x => x.id === id);
  const open = async (x: (typeof letters)[number]) => {
    if (!ready(x)) { if (!await confirmGently('Not yet', `You sealed this to open on ${longDate(x.open_on!)}, ${until(x.open_on!)}.`, 'Open it early')) return; }
    if (!x.opened_on) save('letters', { id: x.id, opened_on: now });
    setId(x.id);
  };
  const seal = () => { save('letters', { ...d, open_on: d.open_on || null, written_on: now }); localStorage.removeItem(KEY); setD(fresh); setWriting(false); toast(d.open_on ? `Sealed until ${fmt(d.open_on)}.` : 'Letter kept.'); };
  return <><Back href="/journal">My journal</Back><Head title="Letters to myself" line="Write to someone you used to be, or someone you haven’t met yet."><button className="btn" onClick={() => setWriting(true)}>{d.text ? 'Finish your letter' : 'Write a letter'}</button></Head>
    {list.length ? <div className="grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">{list.map(x => <button key={x.id} onClick={() => open(x)} className="group grid justify-items-center gap-3 text-center"><span className="mini !h-[132px] !w-[200px] transition group-hover:-translate-y-1 group-hover:rotate-1">{!x.opened_on && <i />}</span><span><b className="block font-serif text-xl font-normal">{x.recipient}</b><span className="text-soft">{x.opened_on ? `Opened ${fmt(x.opened_on)}` : ready(x) ? 'Ready to open' : `Opens ${fmt(x.open_on)}`}</span></span></button>)}</div>
      : <Empty title="No letters yet" line="Tell next year’s you what right now feels like."><button className="btn mt-2" onClick={() => setWriting(true)}>Write the first one</button></Empty>}
    <Modal wide open={writing} onClose={() => setWriting(false)} title="A letter to myself"><div className="grid gap-4 sm:grid-cols-2"><div><label htmlFor="lr" className="mb-1 block text-sm text-soft">Who is it for?</label><Pick id="lr" value={d.recipient} options={RECIPIENTS} onChange={recipient => change({ recipient, open_on: suggest(recipient) })} /></div><div><label htmlFor="lo" className="mb-1 block text-sm text-soft">Keep it sealed until (optional)</label><DateBox id="lo" min={now} value={d.open_on} onChange={open_on => change({ open_on })} /></div></div>
      {d.recipient === RECIPIENTS[2] && !s?.birthday && <p className="mt-2 text-sm text-soft">Add your birthday in Settings and I’ll fill in the date.</p>}
      <input aria-label="Title" className="bare mt-6 font-serif text-3xl" placeholder="Dear me," value={d.title} onChange={e => change({ title: e.target.value })} /><div className="mt-4"><Rich html={d.html} font="serif" hint="I hope by the time you read this…" onFont={() => {}} onChange={(html, text) => change({ html, text })} /></div>
      <button className="btn mt-5" disabled={!d.text.trim()} onClick={seal}>{d.open_on ? 'Seal it' : 'Keep it'}</button></Modal>
    <Modal wide open={!!l} onClose={() => setId(null)} title={l?.title || (l ? l.recipient : '')}>{l && <><p className="mb-6 text-soft">Written {fmt(l.written_on)}{l.written_on && `, ${elapsed(l.written_on)}`}</p><Words html={l.html} font="serif" /><div className="mt-7 border-t border-line pt-3"><IconBtn icon="bin" label="Remove this letter" onClick={() => { setId(null); remove('letters', l.id, 'Letter removed.'); }} /></div></>}</Modal>
  </>;
}
