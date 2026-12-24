'use client';
import { useMemo } from 'react';
import { all, save, toast, useAll } from './data/store';
import { longest, streak } from './streak';
import { today } from './util';

/* Each day is one row in "reflections", named care:2026-12-24. The choices about it live in a row named care. */
export const HABITS = {
  walk: { name: 'A walk', icon: 'shoe', line: 'Even to the gate and back.' },
  move: { name: 'Exercise', icon: 'weights', line: 'Stretching counts. So does dancing in your room.' },
  meals: { name: 'Three meals', icon: 'bowl', line: 'You deserve to be fed properly.' },
  clean: { name: 'No junk', icon: 'apple', line: 'And if there was cake, there was cake.' },
  water: { name: 'Water', icon: 'drop', line: 'One glass at a time.' },
  novel: { name: 'My novel', icon: 'book', line: 'A few pages, just for you.' },
  study: { name: 'Studying', icon: 'pencil', line: 'One focused sitting is plenty.' },
} as const;
export type Habit = keyof typeof HABITS;
export const MEALS = { b: 'Breakfast', l: 'Lunch', d: 'Dinner' } as const;
export type Meal = keyof typeof MEALS;

export type Choices = { on: Habit[]; water: number; enough: number };
export type Day = { ticks: Habit[]; meals: Meal[]; water: number; done: Habit[]; kept: boolean };
const EMPTY: Day = { ticks: [], meals: [], water: 0, done: [], kept: false };
const KEYS = Object.keys(HABITS) as Habit[], DAY = 'care:';

const newest = (period: string) => all('reflections').filter(r => r.period === period).sort((a, b) => b.updated_at.localeCompare(a.updated_at))[0];
const tidy = (a: any): Choices => {
  const on = Array.isArray(a?.on) ? KEYS.filter(k => a.on.includes(k)) : KEYS;
  return { on, water: Math.min(16, Math.max(1, Number(a?.water) || 8)), enough: Math.min(Math.max(1, on.length), Math.max(1, Number(a?.enough) || 4)) };
};
const judge = (d: Omit<Day, 'done' | 'kept'>, c: Choices): Day => {
  const done = c.on.filter(k => (k === 'meals' ? d.meals.length === 3 : k === 'water' ? d.water >= c.water : d.ticks.includes(k)));
  return { ...d, done, kept: !!c.on.length && done.length >= c.enough };
};

export function useCare() {
  const rows = useAll('reflections'), now = today();
  return useMemo(() => {
    const days = new Map<string, Day>(), seen = new Map<string, string>();
    let choices = tidy(null), when = '';
    for (const r of rows) {
      if (r.period === 'care' && r.updated_at > when) { choices = tidy(r.answers); when = r.updated_at; }
      if (!r.period.startsWith(DAY) || (seen.get(r.period) ?? '') >= r.updated_at) continue;
      seen.set(r.period, r.updated_at); days.set(r.period.slice(DAY.length), { ...EMPTY, ...(r.answers as Partial<Day>) });
    }
    const day = (d: string) => days.get(d) ?? EMPTY, kept = [...days].filter(([, v]) => v.kept).map(([d]) => d);
    const forHabit = (k: Habit) => ({ streak: streak(d => day(d).done.includes(k), now), total: [...days.values()].filter(v => v.done.includes(k)).length });
    return { choices, day, forHabit, now, any: days.size > 0, total: kept.length, streak: streak(d => day(d).kept, now), best: longest(kept) };
  }, [rows, now]);
}

function change(date: string, edit: (d: Day) => Partial<Day>) {
  const row = newest(DAY + date), before: Day = { ...EMPTY, ...(row?.answers as Partial<Day>) }, after = judge({ ...before, ...edit(before) }, tidy(newest('care')?.answers));
  save('reflections', { id: row?.id, period: DAY + date, answers: after });
  if (after.kept && !before.kept && date === today()) toast('That’s enough for a good day. Anything more is a bonus.');
}
const flip = <T,>(l: T[], x: T) => (l.includes(x) ? l.filter(y => y !== x) : [...l, x]);
export const tick = (date: string, k: Habit) => change(date, d => ({ ticks: flip(d.ticks, k) }));
export const eat = (date: string, m: Meal) => change(date, d => ({ meals: flip(d.meals, m) }));
/** Tapping the last full glass empties it again. */
export const drink = (date: string, n: number) => change(date, d => ({ water: d.water === n ? n - 1 : n }));
/** From the home page: one tap is one more of it. */
export function oneMore(k: Habit) {
  const d: Day = { ...EMPTY, ...(newest(DAY + today())?.answers as Partial<Day>) };
  if (k === 'water') drink(today(), d.water + 1);
  else if (k === 'meals') { const next = (Object.keys(MEALS) as Meal[]).find(m => !d.meals.includes(m)); if (next) eat(today(), next); }
  else tick(today(), k);
}
/** New choices apply from today. Days already kept stay kept. */
export function choose(p: Partial<Choices>) {
  const row = newest('care');
  save('reflections', { id: row?.id, period: 'care', answers: tidy({ ...tidy(row?.answers), ...p }) });
  if (newest(DAY + today())) change(today(), () => ({}));
}

const MARKS: Record<number, string> = {
  3: 'Three days. This is how it starts, quietly.', 7: 'A whole week of choosing yourself.', 14: 'Two weeks. It’s becoming something you do.',
  21: 'Three weeks. Look at you, keeping promises to yourself.', 30: 'Thirty days. The you from a month ago would be so proud.', 50: 'Fifty. Most of them weren’t easy, and you came anyway.',
  75: 'Seventy-five days of being on your own side.', 100: 'One hundred days. Please write about this one.', 150: 'One hundred and fifty. This is just who you are now.', 200: 'Two hundred days of care.', 300: 'Three hundred. Nearly a whole year of you.', 365: 'A year of taking care of yourself. Look how far you’ve come.',
};
export const markFor = (n: number) => MARKS[n];
export const nextMark = (n: number) => Object.keys(MARKS).map(Number).find(m => m > n);
