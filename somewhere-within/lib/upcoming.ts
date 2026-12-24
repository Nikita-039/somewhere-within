'use client';
import { useMemo } from 'react';
import { useAll, useSettings } from './data/store';
import type { IconName } from '@/components/ui';
import { nextYearly, today } from './util';

export type Upcoming = { id: string; date: string; title: string; href: string; icon: IconName };
/** Everything with a date still ahead of it, soonest first. Goals are left out on purpose. */
export function useUpcoming(): Upcoming[] {
  const trips = useAll('trips'), letters = useAll('letters'), people = useAll('people'), dates = useAll('person_dates'), things = useAll('things'), s = useSettings();
  return useMemo(() => {
    const t = today(), out: Upcoming[] = [];
    for (const x of trips) if (x.start_on && x.start_on >= t && x.status !== 'completed') out.push({ id: x.id, date: x.start_on, title: x.title || x.destination || 'A trip', href: `/travel/${x.id}`, icon: 'map' });
    for (const x of letters) if (x.open_on && x.open_on >= t && !x.opened_on) out.push({ id: x.id, date: x.open_on, title: 'A letter to yourself opens', href: '/journal/letters', icon: 'letter' });
    for (const x of people) if (x.birthday) out.push({ id: x.id, date: nextYearly(x.birthday), title: `${x.name}’s birthday`, href: `/people/${x.id}`, icon: 'heart' });
    for (const x of dates) if (x.date) out.push({ id: x.id, date: nextYearly(x.date), title: `${x.title || 'A date'}, ${people.find(p => p.id === x.person_id)?.name ?? ''}`, href: `/people/${x.person_id}`, icon: 'heart' });
    for (const x of things) if (x.kind === 'looking' && x.date && x.date >= t && !x.done) out.push({ id: x.id, date: x.date, title: x.title, href: '/goals?see=looking', icon: 'star' });
    if (s?.birthday) out.push({ id: 'me', date: nextYearly(s.birthday), title: 'Your birthday', href: '/for-you', icon: 'heart' });
    return out.sort((a, b) => a.date.localeCompare(b.date));
  }, [trips, letters, people, dates, things, s?.birthday]);
}
