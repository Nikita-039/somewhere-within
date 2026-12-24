// The single description of everything the app stores. The database SQL, the local
// file store, validation, backups and cascading deletes are all driven from here.
export type ColType = 'text' | 'date' | 'int' | 'num' | 'bool' | 'tags' | 'json';
export type Col = { t: ColType; ref?: string; oneOf?: readonly string[]; max?: number; min?: number };

const text = { t: 'text' } as const;
const date = { t: 'date' } as const;
const int = { t: 'int' } as const;
const num = { t: 'num' } as const;
const bool = { t: 'bool' } as const;
const tags = { t: 'tags' } as const;
const json = { t: 'json' } as const;
const ref = (table: string) => ({ t: 'text' as const, ref: table });
const oneOf = (...v: string[]) => ({ t: 'text' as const, oneOf: v });

export const SCHEMA = {
  settings: {
    name: text, birthday: date, photo_id: text, mode: text, accent: text, envelope: bool, mood_on: bool,
    remind: bool, intention: text, intention_on: date, seeded: bool,
  },
  reminders: { text, favourite: bool },
  moods: { date, mood: text, note: text },
  trips: {
    title: text, destination: text, start_on: date, end_on: date, people: text, budget: num, currency: text,
    status: oneOf('dreaming', 'planned', 'travelling', 'completed'), notes: text, lat: num, lng: num,
  },
  books: {
    title: text, author: text, status: oneOf('want', 'reading', 'completed', 'abandoned'), started_on: date,
    finished_on: date, rating: { t: 'int', min: 0, max: 5 }, favourite: bool, quotes: text, notes: text, feelings: text,
  },
  entries: {
    title: text, html: text, text, date, location: text, mood: text, category: text, tags, font: text,
    favourite: bool, song: text, good: text, trip_id: ref('trips'),
  },
  replies: { entry_id: ref('entries'), kind: oneOf('reply', 'reflection'), text, date },
  letters: { recipient: text, title: text, html: text, text, written_on: date, open_on: date, opened_on: date },
  goals: {
    title: text, description: text, category: text, target_on: date, priority: oneOf('low', 'medium', 'high'),
    progress: { t: 'int', min: 0, max: 100 }, status: oneOf('not_started', 'in_progress', 'completed', 'paused'),
    notes: text, completed_on: date,
  },
  milestones: { goal_id: ref('goals'), title: text, done: bool, position: num },
  stops: {
    trip_id: ref('trips'), day: int, position: num, kind: oneOf('place', 'activity', 'food', 'hotel', 'transport'),
    name: text, time: text, travel_time: text, cost: num, link: text, notes: text, lat: num, lng: num, visited: bool,
  },
  checklist: { trip_id: ref('trips'), text, done: bool, position: num },
  expenses: { trip_id: ref('trips'), title: text, amount: num, date },
  routines: { name: text, days: tags, remind_at: text, active: bool, position: num },
  routine_logs: { routine_id: ref('routines'), date },
  people: { name: text, relation: text, birthday: date, remind: bool, memories: text, notes: text, gifts: text, remember: text },
  person_dates: { person_id: ref('people'), title: text, date },
  notes: { title: text, text, folder: text, tags, pinned: bool },
  comforts: { category: text, text, favourite: bool },
  things: {
    kind: oneOf('someday', 'bucket', 'happy', 'looking', 'overcome', 'moment'), title: text, note: text, type: text,
    date, done: bool, done_on: date,
  },
  reflections: { period: text, answers: json },
  albums: { name: text, note: text, position: num },
  boards: { name: text, items: json },
  photos: { path: text, thumb: text, caption: text, date, location: text, tags, favourite: bool, width: int, height: int },
  photo_links: {
    photo_id: ref('photos'), album_id: ref('albums'), entry_id: ref('entries'), trip_id: ref('trips'),
    goal_id: ref('goals'), person_id: ref('people'), book_id: ref('books'), position: num,
  },
} as const satisfies Record<string, Record<string, Col>>;

export type Table = keyof typeof SCHEMA;
export const TABLES = Object.keys(SCHEMA) as Table[];

type Value<C> = C extends { t: 'int' | 'num' } ? number | null
  : C extends { t: 'bool' } ? boolean
  : C extends { t: 'tags' } ? string[]
  : C extends { t: 'json' } ? any
  : C extends { t: 'date' } ? string | null
  : C extends { ref: string } ? string | null
  : string;
export type Row<T extends Table> = { id: string; created_at: string; updated_at: string } &
  { -readonly [K in keyof (typeof SCHEMA)[T]]: Value<(typeof SCHEMA)[T][K]> };
export type AnyRow = { id: string; created_at: string; updated_at: string; [k: string]: any };

export const cols = (t: Table) => Object.entries(SCHEMA[t]) as unknown as [string, Col][];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export const isId = (v: unknown): v is string => typeof v === 'string' && UUID.test(v);

const blank = (c: Col) =>
  c.t === 'bool' ? false : c.t === 'tags' ? [] : c.t === 'json' ? null
  : c.oneOf ? c.oneOf[0] : c.t === 'text' && !c.ref ? '' : null;

/** Turns anything into a valid row, keeping only known columns. Throws a readable message if it can't. */
export function cleanRow(table: Table, raw: any): AnyRow {
  if (!raw || !isId(raw.id)) throw new Error('That item has no valid id.');
  const stamp = (v: any) => (typeof v === 'string' && !Number.isNaN(Date.parse(v)) ? v : new Date().toISOString());
  const row: AnyRow = { id: raw.id, created_at: stamp(raw.created_at), updated_at: stamp(raw.updated_at) };
  for (const [k, c] of cols(table)) {
    const v = raw[k];
    if (v === undefined || v === null || v === '') { row[k] = blank(c); continue; }
    if (c.ref) { if (!isId(v)) throw new Error('That link looks broken.'); row[k] = v; }
    else if (c.oneOf) row[k] = c.oneOf.includes(String(v)) ? String(v) : c.oneOf[0];
    else if (c.t === 'text') row[k] = String(v).slice(0, 2_000_000);
    else if (c.t === 'date') {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(v))) throw new Error('One of the dates looks wrong.');
      row[k] = v;
    } else if (c.t === 'int' || c.t === 'num') {
      let n = Number(v);
      if (!Number.isFinite(n)) throw new Error('One of the numbers looks wrong.');
      if (c.t === 'int') n = Math.round(n);
      row[k] = Math.min(c.max ?? Infinity, Math.max(c.min ?? -Infinity, n));
    } else if (c.t === 'bool') row[k] = v === true;
    else if (c.t === 'tags') row[k] = Array.isArray(v) ? [...new Set(v.map(x => String(x).trim().slice(0, 80)).filter(Boolean))] : [];
    else row[k] = v;
  }
  return row;
}

/** Every column, in any table, that points at the given table. */
export const childrenOf = (table: Table) =>
  TABLES.flatMap(t => cols(t).filter(([, c]) => c.ref === table).map(([k]) => ({ table: t, key: k, keep: t === 'entries' })));
