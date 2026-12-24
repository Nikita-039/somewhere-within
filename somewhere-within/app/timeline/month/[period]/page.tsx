'use client';
import { useParams } from 'next/navigation';
import { useAll } from '@/lib/data/store';
import { MONTHLY } from '@/lib/words';
import { monthName, plural } from '@/lib/util';
import { Back, Empty, Head } from '@/components/ui';
import { EntryLine, byDate } from '@/components/journal';
import { Reflect } from '@/components/Reflect';

export default function Month() {
  const { period } = useParams<{ period: string }>(), entries = useAll('entries');
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(period)) return <Empty title="That month isn’t here" line="Try another from your timeline." />;
  const l = entries.filter(e => e.date?.startsWith(period)).sort(byDate);
  return <><Back href="/timeline">My life timeline</Back><Head title={monthName(period)} line="Answer one, or all of them, or none. It saves as you write." /><div className="grid gap-12 lg:grid-cols-[1.3fr_1fr]"><Reflect period={period} questions={MONTHLY} /><section><h2>To jog your memory</h2>{l.length ? <><p className="text-soft">You wrote {plural(l.length, 'page')} that month.</p>{l.slice(0, 8).map(e => <EntryLine key={e.id} e={e} />)}</> : <p className="mt-2 text-soft">No pages from this month. That’s okay, you still remember it.</p>}</section></div></>;
}
