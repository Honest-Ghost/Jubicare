/** Seeds the mock IndexedDB on first run and re-seeds when SEED_VERSION changes (02 §3). */
import { TABLE_ORDER, type JubicareDb } from '../db';
import { todayIst } from '../lib/dates';
import { generateSeed, SEED_VERSION } from './generate';

const VERSION_KEY = 'seedVersion';
const SEEDED_ON_KEY = 'seededOn';

let seeding: Promise<void> | null = null;

/** Ensures the database holds the current seed. Safe to call concurrently. */
export function ensureSeeded(db: JubicareDb): Promise<void> {
  seeding ??= (async () => {
    const version = await db.meta.get(VERSION_KEY);
    if (version?.value !== String(SEED_VERSION)) await writeSeed(db);
  })().finally(() => (seeding = null));
  return seeding;
}

/** Prototype tooling (/__demo): wipe everything and seed again anchored to today. */
export async function resetDemoData(db: JubicareDb): Promise<void> {
  await writeSeed(db);
}

export async function seededOn(db: JubicareDb): Promise<string | null> {
  return (await db.meta.get(SEEDED_ON_KEY))?.value ?? null;
}

async function writeSeed(db: JubicareDb): Promise<void> {
  const seed = await generateSeed({ today: todayIst() });
  await db.transaction('rw', db.tables, async () => {
    await Promise.all(db.tables.map((t) => t.clear()));
    for (const table of TABLE_ORDER) {
      const rows = seed.tables[table].map((row) =>
        table === 'attachments' && 'id' in row
          ? withBlob(row, seed.attachmentSvg.get(row.id as number))
          : row,
      );
      await db.table(table).bulkAdd(rows);
    }
    await db.meta.bulkPut([
      { key: VERSION_KEY, value: String(SEED_VERSION) },
      { key: SEEDED_ON_KEY, value: todayIst() },
    ]);
  });
}

function withBlob<T extends object>(row: T, svg: string | undefined): T {
  return svg ? { ...row, blob: new Blob([svg], { type: 'image/svg+xml' }) } : row;
}
