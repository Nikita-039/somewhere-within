'use client';
import { useMemo, useState } from 'react';
import type { Row } from '@/lib/schema';
import { addPhotos, linkPhoto, photoUrl, thumbUrl, remove, save, useAll, usePhotosOf, useRow, type PhotoOwner } from '@/lib/data/store';
import { fmt, has, plural } from '@/lib/util';
import { F, Fav, Icon, Modal, Tags } from './ui';

type Photo = Row<'photos'>;
export const tilt = (i: number) => ({ '--r': `${[-2.4, 1.8, -1.2, 2.6, -.6][i % 5]}deg`, '--tapec': ['var(--rose)', 'var(--sage)', 'var(--kraft)'][i % 3] }) as React.CSSProperties;
export const Polaroid = ({ p, i = 0, onClick, whole, caption }: { p: Photo; i?: number; onClick?: () => void; whole?: boolean; caption?: string }) => {
  const inner = <><i className="tape" /><img src={whole ? photoUrl(p) : thumbUrl(p)} alt={p.caption || 'A photo you kept'} loading="lazy" /><span className="cap">{caption ?? p.caption}</span></>;
  const c = `polaroid ${whole ? 'whole' : ''}`;
  return onClick ? <button type="button" className={`${c} w-full`} style={tilt(i)} onClick={onClick}>{inner}</button> : <figure className={c} style={tilt(i)}>{inner}</figure>;
};

/** Photos belonging to one thing (an entry, a trip, a goal...), with ways to add more. */
export function PhotoStrip({ owner, extra, readOnly, title }: { owner: PhotoOwner; extra?: Partial<Photo>; readOnly?: boolean; title?: string }) {
  const list = usePhotosOf(owner);
  const [open, setOpen] = useState<string | null>(null), [choose, setChoose] = useState(false), [busy, setBusy] = useState(false);
  const take = async (files: File[]) => { if (!files.length) return; setBusy(true); await addPhotos(files, owner, extra); setBusy(false); };
  if (readOnly && !list.length) return null;
  return <section>{title && <h2 className="mb-5">{title}</h2>}
    {!!list.length && <div className="mb-6 grid grid-cols-2 gap-x-5 gap-y-8 pt-3 sm:grid-cols-3 lg:grid-cols-4">{list.map(({ photo, link }, i) => <div key={link.id}><Polaroid p={photo} i={i} onClick={() => setOpen(photo.id)} />{!readOnly && <button className="link mx-auto !flex text-sm" onClick={() => remove('photo_links', link.id, 'Photo taken off. It’s still in your vault.')}>Take off</button>}</div>)}</div>}
    {!readOnly && <div className="flex flex-wrap gap-2" onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); take([...e.dataTransfer.files].filter(f => f.type.startsWith('image/'))); }}><PhotoButton busy={busy} onFiles={take} /><button className="btn ghost" onClick={() => setChoose(true)}>Choose from my vault</button></div>}
    <Choose open={choose} onClose={() => setChoose(false)} skip={list.map(l => l.photo.id)} onPick={p => linkPhoto(p.id, owner)} />
    <PhotoView id={open} onClose={() => setOpen(null)} ids={list.map(l => l.photo.id)} onMove={setOpen} />
  </section>;
}
export const PhotoButton = ({ onFiles, busy, label = 'Add photos', main }: { onFiles: (f: File[]) => void; busy?: boolean; label?: string; main?: boolean }) => (
  <label className={`btn ${main ? '' : 'ghost'} focus-within:outline-2 focus-within:outline-accent`}><Icon name="photo" size={18} />{busy ? 'Developing…' : label}<input type="file" accept="image/*" multiple disabled={busy} className="sr-only" onChange={e => { const f = [...(e.target.files ?? [])]; e.target.value = ''; onFiles(f); }} /></label>
);
export function Choose({ open, onClose, onPick, skip = [], once }: { open: boolean; onClose: () => void; onPick: (p: Photo) => void; skip?: string[]; once?: boolean }) {
  const photos = useAll('photos'), [q, setQ] = useState('');
  const list = useMemo(() => photos.filter(p => !skip.includes(p.id) && has(q, p.caption, p.location, p.tags)).sort((a, b) => b.created_at.localeCompare(a.created_at)), [photos, q, skip]);
  return <Modal open={open} onClose={onClose} title="From your vault" wide><input className="field mb-5" type="search" aria-label="Search photos" placeholder="Search captions, places and tags" value={q} onChange={e => setQ(e.target.value)} />
    {list.length ? <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">{list.slice(0, 100).map(p => <button key={p.id} className="overflow-hidden rounded-lg transition hover:opacity-80" onClick={() => { onPick(p); if (once) onClose(); }}><img src={thumbUrl(p)} alt={p.caption || 'A photo you kept'} loading="lazy" className="aspect-square w-full object-cover" /></button>)}</div> : <p className="text-soft">{photos.length ? 'No other photos here.' : 'Your vault is empty for now. Add a photo first.'}</p>}</Modal>;
}
/** One photograph, large, with everything that can be written on the back of it. */
export function PhotoView({ id, onClose, ids = [], onMove }: { id: string | null; onClose: () => void; ids?: string[]; onMove?: (id: string) => void }) {
  const p = useRow('photos', id), albums = useAll('albums'), links = useAll('photo_links');
  const at = p ? ids.indexOf(p.id) : -1;
  return <Modal open={!!p} onClose={onClose} title={p?.date ? fmt(p.date, { day: 'numeric', month: 'long', year: 'numeric' }) : 'A photograph'} wide>{p && <div className="grid gap-7 md:grid-cols-[1.35fr_1fr]">
    <div><img src={photoUrl(p)} alt={p.caption || 'A photo you kept'} className="mx-auto max-h-[66dvh] rounded-md object-contain" />
      {ids.length > 1 && at >= 0 && <div className="mt-3 flex justify-center gap-3"><button className="btn ghost" disabled={at === 0} onClick={() => onMove?.(ids[at - 1])}>Previous</button><button className="btn ghost" disabled={at === ids.length - 1} onClick={() => onMove?.(ids[at + 1])}>Next</button></div>}</div>
    <div className="grid content-start gap-4"><F table="photos" row={p} k="caption" label="Caption" area className="font-hand !text-xl" /><F table="photos" row={p} k="date" label="Date" /><F table="photos" row={p} k="location" label="Where" />
      <Tags value={p.tags} onChange={tags => save('photos', { id: p.id, tags })} />
      <div><p className="mb-2 text-sm text-soft">Albums</p><div className="flex flex-wrap gap-2">{[...albums].sort((a, b) => (a.position ?? 0) - (b.position ?? 0)).map(a => { const l = links.find(x => x.photo_id === p.id && x.album_id === a.id); return <button key={a.id} className="chip !min-h-8 text-sm" aria-pressed={!!l} onClick={() => (l ? remove('photo_links', l.id, '', { quiet: true }) : linkPhoto(p.id, { album_id: a.id }))}>{a.name}</button>; })}</div></div>
      <div className="flex items-center gap-2"><Fav on={p.favourite} onClick={() => save('photos', { id: p.id, favourite: !p.favourite })} /><button className="link !text-danger" onClick={() => { onClose(); remove('photos', p.id, 'Photo removed.'); }}>Remove from my vault</button></div></div></div>}</Modal>;
}
export const photoCount = (n: number) => (n ? plural(n, 'photo') : 'Empty for now');
