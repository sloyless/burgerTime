/**
 * In-memory stand-in for the parts of `firebase/firestore` the app uses, so
 * tests never reach the real database. Like Firestore, a transaction commits
 * all of its writes or none, and refuses a read after a write.
 */
type Data = Record<string, unknown>;
type Ref = { id: string; path: string };
type Constraint =
  | { type: 'limit'; count: number }
  | { type: 'orderBy' }
  | { type: 'startAfter'; documentId: string; seconds: number };

const DELETE = Symbol('deleteField');

export const fake = {
  docs: new Map<string, Data>(),
  failCommit: false,
  documentReads: 0,
  reset() {
    this.docs.clear();
    this.failCommit = false;
    this.documentReads = 0;
  },
};

export class Timestamp {
  constructor(
    readonly seconds: number,
    readonly nanoseconds = 0
  ) {}
  static fromDate(date: Date) {
    return Timestamp.fromMillis(date.getTime());
  }
  static fromMillis(ms: number) {
    return new Timestamp(Math.floor(ms / 1000));
  }
  static now() {
    return Timestamp.fromMillis(Date.now());
  }
  toMillis() {
    return this.seconds * 1000;
  }
}

let nextId = 0;

export function collection(_parent: unknown, ...segments: string[]) {
  return { collectionPath: segments.join('/') };
}

export function doc(
  parent: { collectionPath?: string },
  ...segments: string[]
): Ref {
  const path = parent.collectionPath
    ? `${parent.collectionPath}/${segments[0] ?? `new${(nextId += 1)}`}`
    : segments.join('/');
  return { id: path.split('/').at(-1) ?? '', path };
}

function snapshot(ref: Ref) {
  const data = fake.docs.get(ref.path);
  return {
    id: ref.id,
    exists: () => data !== undefined,
    data: () => (data ? { ...data } : undefined),
  };
}

export async function getDoc(ref: Ref) {
  return snapshot(ref);
}

export const deleteField = () => DELETE;
export const documentId = () => '__name__';
export const orderBy = (): Constraint => ({ type: 'orderBy' });
export const limit = (count: number): Constraint => ({ type: 'limit', count });
export const startAfter = (timestamp: Timestamp, id: string): Constraint => ({
  type: 'startAfter',
  documentId: id,
  seconds: timestamp.seconds,
});
export const query = (
  source: { collectionPath: string },
  ...constraints: Constraint[]
) => ({ ...source, constraints });

/** Only supports the newest-first review list. */
export async function getDocs(source: {
  collectionPath: string;
  constraints: Constraint[];
}) {
  const prefix = `${source.collectionPath}/`;
  let rows = [...fake.docs]
    .filter(([path]) => path.startsWith(prefix))
    .map(([path, data]) => ({
      id: path.slice(prefix.length),
      seconds: (data.timestamp as Timestamp).seconds,
      path,
    }))
    .sort((a, b) => b.seconds - a.seconds || (a.id < b.id ? 1 : -1));

  for (const constraint of source.constraints) {
    if (constraint.type === 'startAfter') {
      rows = rows.filter(
        (row) =>
          row.seconds < constraint.seconds ||
          (row.seconds === constraint.seconds && row.id < constraint.documentId)
      );
    } else if (constraint.type === 'limit') {
      rows = rows.slice(0, constraint.count);
    }
  }
  fake.documentReads += rows.length;
  return { docs: rows.map((row) => snapshot(row)), empty: rows.length === 0 };
}

function applyWrite(current: Data, changes: Data): Data {
  const next = { ...current, ...changes };
  for (const [key, value] of Object.entries(next)) {
    if (value === DELETE) delete next[key];
    if (value === undefined) throw new Error(`Unsupported value for ${key}`);
  }
  return next;
}

export async function runTransaction(
  _database: unknown,
  run: (transaction: unknown) => Promise<void>
) {
  const writes: Array<() => void> = [];
  const staged = new Map(fake.docs);

  await run({
    async get(ref: Ref) {
      if (writes.length > 0) throw new Error('Read after write');
      return snapshot(ref);
    },
    set(ref: Ref, data: Data) {
      writes.push(() => staged.set(ref.path, applyWrite({}, data)));
    },
    update(ref: Ref, data: Data) {
      writes.push(() =>
        staged.set(ref.path, applyWrite(staged.get(ref.path) ?? {}, data))
      );
    },
  });

  for (const write of writes) write();
  if (fake.failCommit) throw new Error('Commit failed');
  fake.docs = staged;
}
