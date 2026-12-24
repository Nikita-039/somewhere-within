'use client';
import { useRef, useState, type PointerEvent } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { photoUrl, remove, save, toast, useAll, useRow } from '@/lib/data/store';
import { download, fmt, today } from '@/lib/util';
import { MOODS } from '@/lib/words';
import { Back, Empty, F, IconBtn, Leaf } from '@/components/ui';
import { Choose, tilt } from '@/components/photos';

/* Positions and sizes are in hundredths of the board's width, so it looks the same on every screen. */
type Item = { id: string; type: 'photo' | 'note' | 'date' | 'sticker'; x: number; y: number; w: number; r: number; photo?: string; text?: string; look?: string };
const HEIGHT = 128, STICKERS = ['leaf', 'seal', 'tape', 'happy', 'excited', 'grateful', 'unmotivated', 'tired'];
const Sticker = ({ look }: { look?: string }) => look === 'leaf' ? <Leaf className="w-full" /> : look === 'tape' ? <span className="relative block aspect-[4/1.2] w-full"><i className="tape !inset-0 !m-0 !h-full !w-full" /></span>
  : look === 'seal' ? <span className="block aspect-square w-full rounded-full bg-[#a9605f] shadow-md"><svg viewBox="0 0 100 100" fill="none" stroke="#ffeede" strokeWidth="4"><path d="M50 72C22 54 32 32 50 45 68 32 78 54 50 72z" /></svg></span>
  : <svg viewBox="0 0 32 32" className="w-full" fill="none" stroke={MOODS[look!]?.colour} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" dangerouslySetInnerHTML={{ __html: MOODS[look!]?.art ?? '' }} />;

export default function Board() {
  const { id } = useParams<{ id: string }>(), b = useRow('boards', id), photos = useAll('photos'), router = useRouter();
  const box = useRef<HTMLDivElement>(null), [sel, setSel] = useState<string | null>(null), [choose, setChoose] = useState(false), drag = useRef<{ dx: number; dy: number; id: string } | null>(null), [live, setLive] = useState<Item | null>(null);
  if (!b) return <Empty title="This board isn’t here" line="It may have been removed." />;
  const items: Item[] = Array.isArray(b.items) ? b.items : [], put = (next: Item[]) => save('boards', { id, items: next });
  const add = (p: Partial<Item>) => { const n = items.length, it = { id: crypto.randomUUID(), type: 'note', x: 12 + n * 17 % 56, y: 10 + n * 23 % 70, w: 24, r: [-4, 3, -2, 5][n % 4], ...p } as Item; put([...items, it]); setSel(it.id); };
  const edit = (p: Partial<Item>) => put(items.map(i => (i.id === sel ? { ...i, ...p } : i))), cur = items.find(i => i.id === sel);
  const clamp = (i: Item) => ({ ...i, x: Math.min(94, Math.max(-4, i.x)), y: Math.min(HEIGHT - 6, Math.max(-3, i.y)) });
  const point = (e: PointerEvent) => { const r = box.current!.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * 100, y: (e.clientY - r.top) / r.width * 100 }; };
  const grab = (e: PointerEvent, it: Item) => { if ((e.target as HTMLElement).tagName === 'TEXTAREA' && sel === it.id) return; const p = point(e); drag.current = { dx: p.x - it.x, dy: p.y - it.y, id: it.id }; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); setSel(it.id); };
  const move = (e: PointerEvent, it: Item) => { if (drag.current?.id !== it.id) return; const p = point(e); setLive(clamp({ ...it, x: p.x - drag.current.dx, y: p.y - drag.current.dy })); };
  const drop = () => { drag.current = null; if (live) { put(items.map(i => (i.id === live.id ? live : i))); setLive(null); } };
  const picture = async () => { setSel(null); await new Promise(r => setTimeout(r, 60)); try { const { toBlob } = await import('html-to-image'); const blob = await toBlob(box.current!, { pixelRatio: 2 }); if (!blob) throw 0; download(blob, `${b.name || 'board'}.png`); } catch { toast('I couldn’t make that picture. Try again in a moment.'); } };
  return <><div className="flex flex-wrap items-center justify-between gap-2"><Back href="/memories">Memory vault</Back><div className="flex"><button className="btn ghost" onClick={picture}>Save as a picture</button><IconBtn icon="bin" label="Remove this board" onClick={() => { router.push('/memories'); remove('boards', id, 'Board removed.'); }} /></div></div>
    <F bare hide table="boards" row={b} k="name" label="Board name" className="font-serif text-4xl" />
    <div className="my-5 flex flex-wrap items-center gap-2"><button className="btn ghost" onClick={() => setChoose(true)}>Add a photo</button><button className="btn ghost" onClick={() => add({ text: '' })}>Add a note</button><button className="btn ghost" onClick={() => add({ type: 'date', text: fmt(today(), { day: 'numeric', month: 'long', year: 'numeric' }), w: 26 })}>Add a date</button>{STICKERS.map(s => <button key={s} aria-label={`Add a ${s} decoration`} className="grid size-11 place-items-center overflow-hidden rounded-xl p-2 hover:bg-wash [&>.leaf]:h-8" onClick={() => add({ type: 'sticker', look: s, w: s === 'tape' ? 16 : 9 })}><Sticker look={s} /></button>)}</div>
    {cur && <div className="no-print sticky top-2 z-20 mb-3 flex w-max max-w-full flex-wrap items-center gap-1 rounded-2xl bg-paper px-2 shadow-md"><button className="link px-2" onClick={() => edit({ w: Math.min(70, cur.w * 1.15) })}>Bigger</button><button className="link px-2" onClick={() => edit({ w: Math.max(5, cur.w / 1.15) })}>Smaller</button><button className="link px-2" onClick={() => edit({ r: cur.r - 4 })}>Turn left</button><button className="link px-2" onClick={() => edit({ r: cur.r + 4 })}>Turn right</button><button className="link px-2" onClick={() => put([...items.filter(i => i.id !== sel), cur])}>To the front</button><button className="link px-2 !text-danger" onClick={() => { put(items.filter(i => i.id !== sel)); setSel(null); }}>Take off</button></div>}
    <div ref={box} onPointerDown={e => { if (e.target === e.currentTarget) setSel(null); }} className="relative w-full overflow-hidden rounded-[14px] bg-wash shadow-inner [container-type:inline-size]" style={{ aspectRatio: `100/${HEIGHT}`, backgroundImage: 'radial-gradient(var(--line) 1.5px, transparent 1.5px)', backgroundSize: '3cqw 3cqw' }}>
      {items.map((raw, n) => { const i = live?.id === raw.id ? live : raw, p = photos.find(x => x.id === i.photo); return <div key={i.id} tabIndex={0} role="group" aria-label={`${i.type}. Drag it, or use the arrow keys to move it.`} onFocus={() => setSel(i.id)} onPointerDown={e => grab(e, i)} onPointerMove={e => move(e, i)} onPointerUp={drop} onPointerCancel={drop}
        onKeyDown={e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (d && (e.target as HTMLElement).tagName !== 'TEXTAREA') { e.preventDefault(); put(items.map(x => (x.id === i.id ? clamp({ ...x, x: x.x + d[0], y: x.y + d[1] }) : x))); } }}
        className={`absolute cursor-grab touch-none select-none active:cursor-grabbing ${sel === i.id ? 'outline-2 outline-dashed outline-offset-4 outline-accent' : ''}`} style={{ left: `${i.x}%`, top: `${i.y}cqw`, width: `${i.w}cqw`, transform: `rotate(${i.r}deg)`, zIndex: n + 1 }}>
        {i.type === 'photo' ? (p ? <figure className="polaroid whole !p-[1cqw] !pb-0" style={{ ...tilt(n), '--r': '0deg' } as any}><i className="tape" /><img draggable={false} src={photoUrl(p)} alt={p.caption || 'A photo on this board'} /><figcaption className="cap !min-h-[3cqw] !p-[.8cqw] !text-[clamp(11px,2cqw,22px)]">{p.caption}</figcaption></figure> : <div className="bg-paper p-3 text-center text-sm text-soft">This photo was removed</div>)
          : i.type === 'sticker' ? <Sticker look={i.look} />
          : <textarea aria-label={i.type === 'date' ? 'Date' : 'Note'} rows={i.type === 'date' ? 1 : 3} placeholder="Write something" value={i.text ?? ''} onChange={e => put(items.map(x => (x.id === i.id ? { ...x, text: e.target.value } : x)))} className={`block w-full cursor-[inherit] resize-none overflow-hidden border-0 outline-none [field-sizing:content] ${i.type === 'date' ? 'bg-transparent text-center font-script text-[clamp(15px,3.2cqw,34px)]' : 'bg-[#fdf3dc] p-[1.6cqw] font-hand text-[clamp(13px,2.4cqw,26px)] leading-snug text-[#3b2a20] shadow-md'}`} />}</div>; })}
      {!items.length && <p className="absolute inset-x-6 top-1/3 text-center font-hand text-2xl text-soft">Start with a photo, then scatter things around it</p>}
    </div><Choose once open={choose} onClose={() => setChoose(false)} onPick={p => add({ type: 'photo', photo: p.id, w: 30 })} /></>;
}
