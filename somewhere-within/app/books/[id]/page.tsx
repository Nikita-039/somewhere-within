'use client';
import { useParams, useRouter } from 'next/navigation';
import { addPhotos, photoUrl, remove, save, usePhotosOf, useRow } from '@/lib/data/store';
import { today } from '@/lib/util';
import { Back, Empty, F, Fav, Icon, IconBtn } from '@/components/ui';
import { PhotoButton } from '@/components/photos';

export default function Book() {
  const { id } = useParams<{ id: string }>(), b = useRow('books', id), router = useRouter(), cover = usePhotosOf({ book_id: id })[0];
  if (!b) return <Empty title="This book isn’t here" line="It may have been removed." />;
  const moved = (status: string) => save('books', { id, ...(status === 'reading' && !b.started_on && { started_on: today() }), ...(status === 'completed' && !b.finished_on && { finished_on: today() }) });
  return <><div className="flex justify-between"><Back href="/books">My bookshelf</Back><div className="flex"><Fav on={b.favourite} onClick={() => save('books', { id, favourite: !b.favourite })} /><IconBtn icon="bin" label="Remove this book" onClick={() => { router.push('/books'); remove('books', id, 'Book removed.'); }} /></div></div>
    <div className="mt-3 grid gap-x-12 gap-y-8 md:grid-cols-[220px_minmax(0,1fr)]"><div><div className="relative mx-auto aspect-[2/3] w-[200px] overflow-hidden rounded-r-lg rounded-l-[3px] bg-deep shadow-xl">{cover ? <img src={photoUrl(cover.photo)} alt="Cover" className="size-full object-cover" /> : <span className="flex size-full flex-col justify-between p-5 text-[#fffaf1]"><b className="line-clamp-6 font-serif text-2xl font-normal leading-tight">{b.title || 'Untitled'}</b>{b.author}</span>}<i className="absolute inset-y-0 left-0 w-3 bg-black/15" /></div><div className="mt-4 grid justify-items-center"><PhotoButton label={cover ? 'Change cover' : 'Add cover'} onFiles={async f => { const got = await addPhotos(f.slice(0, 1), { book_id: id }, { caption: b.title }); if (got.length && cover) remove('photo_links', cover.link.id, '', { quiet: true }); }} /></div></div>
      <div className="grid content-start gap-5"><div><F bare hide table="books" row={b} k="title" label="Title" placeholder="Title" className="font-serif text-[clamp(30px,4vw,44px)] leading-tight" /><F bare hide table="books" row={b} k="author" label="Author" placeholder="Author" className="text-lg text-soft" /></div>
        <div role="group" aria-label="Your rating" className="-ml-2 flex">{[1, 2, 3, 4, 5].map(n => <button key={n} aria-label={`${n} out of 5`} aria-pressed={b.rating === n} className={`grid size-11 place-items-center ${(b.rating ?? 0) >= n ? 'text-[#c98f35]' : 'text-line'}`} onClick={() => save('books', { id, rating: b.rating === n ? null : n })}><Icon name="star" size={27} fill={(b.rating ?? 0) >= n} /></button>)}</div>
        <div className="grid gap-4 sm:grid-cols-3"><F table="books" row={b} k="status" label="Shelf" onSaved={moved} options={{ want: 'Want to read', reading: 'Reading now', completed: 'Finished', abandoned: 'Let go' }} /><F table="books" row={b} k="started_on" label="Started" /><F table="books" row={b} k="finished_on" label="Finished" /></div>
        <F area table="books" row={b} k="feelings" label="What it made me feel" className="f-hand !min-h-44" placeholder="I closed it and just sat there…" /><F area table="books" row={b} k="quotes" label="Lines I want to keep" className="font-serif italic" /><F area table="books" row={b} k="notes" label="Notes and reflections" /></div></div></>;
}
