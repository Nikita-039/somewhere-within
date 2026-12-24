'use client';
import { useId } from 'react';
import { all, save, useAll } from '@/lib/data/store';
/** Free-writing questions kept together under one month or year. */
export function Reflect({ period, questions, print }: { period: string; questions: Record<string, string>; print?: boolean }) {
  const row = useAll('reflections').find(r => r.period === period), a = (row?.answers ?? {}) as Record<string, string>, id = useId();
  const set = (k: string, v: string) => { const cur = all('reflections').find(r => r.period === period); save('reflections', { id: cur?.id, period, answers: { ...(cur?.answers ?? {}), [k]: v } }); };
  return <div className="grid gap-8">{Object.entries(questions).map(([k, q]) => <div key={k} className={print && !a[k] ? 'blank-answer' : ''}><label htmlFor={id + k} className="mb-2 block font-serif text-2xl">{q}</label><textarea id={id + k} className="field f-hand no-print !min-h-32" value={a[k] ?? ''} onChange={e => set(k, e.target.value)} />{print && <p className="f-hand print-only whitespace-pre-wrap">{a[k]}</p>}</div>)}</div>;
}
