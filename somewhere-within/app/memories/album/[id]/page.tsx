'use client';
import { useParams, useRouter } from 'next/navigation';
import { remove, useRow } from '@/lib/data/store';
import { today } from '@/lib/util';
import { Back, Empty, F, IconBtn } from '@/components/ui';
import { PhotoStrip } from '@/components/photos';

export default function Album() {
  const { id } = useParams<{ id: string }>(), a = useRow('albums', id), router = useRouter();
  if (!a) return <Empty title="This album isn’t here" line="It may have been removed." />;
  return <><div className="flex justify-between"><Back href="/memories">Memory vault</Back><IconBtn icon="bin" label="Remove this album" onClick={() => { router.push('/memories'); remove('albums', id, 'Album removed. The photos are still in your vault.'); }} /></div>
    <F bare hide table="albums" row={a} k="name" label="Album name" className="font-serif text-[clamp(31px,4vw,46px)]" /><F bare hide area table="albums" row={a} k="note" label="About this album" placeholder="A line about this album" className="mt-1 !min-h-0 resize-none text-soft" />
    <div className="mt-8"><PhotoStrip owner={{ album_id: id }} extra={{ date: today() }} /></div></>;
}
