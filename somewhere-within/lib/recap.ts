'use client';
import { useAll } from './data/store';
export type Moment = { id: string; date: string; title: string; kind: string; href: string; note?: string; photo?: string };

/** The story so far, gathered only from what was actually recorded. */
export function useTimeline(): Moment[] {
  const entries = useAll('entries'), goals = useAll('goals'), trips = useAll('trips'), books = useAll('books'), things = useAll('things'), links = useAll('photo_links'), photos = useAll('photos');
  const pic = (k: 'entry_id' | 'goal_id' | 'trip_id' | 'book_id', id: string) => links.find(l => l[k] === id)?.photo_id ?? undefined;
  return [
    ...things.filter(t => t.kind === 'moment' && t.date).map(t => ({ id: t.id, date: t.date!, title: t.title, note: t.note, kind: 'Moment', href: '' })),
    ...things.filter(t => t.kind === 'overcome' && t.date).map(t => ({ id: t.id, date: t.date!, title: t.title, note: t.note, kind: 'Came through', href: '/for-you' })),
    ...things.filter(t => (t.kind === 'bucket' || t.kind === 'someday') && t.done && t.done_on).map(t => ({ id: t.id, date: t.done_on!, title: t.title, note: t.note, kind: 'New experience', href: '/goals?see=bucket' })),
    ...entries.filter(e => e.date && (e.favourite || e.category === 'wins')).map(e => ({ id: e.id, date: e.date!, title: e.title || e.text.slice(0, 90) || 'A page', kind: e.category === 'wins' ? 'Little win' : 'Favourite page', href: `/journal/${e.id}`, photo: pic('entry_id', e.id) })),
    ...goals.filter(g => g.status === 'completed' && g.completed_on).map(g => ({ id: g.id, date: g.completed_on!, title: g.title, kind: 'Goal', href: `/goals/${g.id}`, photo: pic('goal_id', g.id) })),
    ...trips.filter(t => t.status === 'completed' && t.start_on).map(t => ({ id: t.id, date: t.start_on!, title: t.title || t.destination, kind: 'Trip', href: `/travel/${t.id}`, photo: pic('trip_id', t.id) })),
    ...books.filter(b => b.status === 'completed' && b.finished_on).map(b => ({ id: b.id, date: b.finished_on!, title: `Finished ${b.title}`, kind: 'Book', href: `/books/${b.id}`, photo: pic('book_id', b.id) })),
    ...photos.filter(p => p.favourite && p.date).map(p => ({ id: p.id, date: p.date!, title: p.caption || 'A favourite photo', kind: 'Photo', href: '/memories', photo: p.id })),
  ].sort((a, b) => b.date.localeCompare(a.date));
}
