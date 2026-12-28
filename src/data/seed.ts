import type { AppSettings } from '@/domain/schemas';
import { currentPeriodInPortOfSpain } from '@/domain/calendar';
import { BUNDLED_RATE_TABLES } from '@/domain/rates/schedules';
import { db, type AppDatabase } from './db';

export function createDefaultSettings(now: Date = new Date()): AppSettings {
  return {
    id: 'default',
    space: 'linen',
    sidebarOpen: typeof window !== 'undefined' ? window.innerWidth >= 1200 : true,
    view: 'studio',
    period: currentPeriodInPortOfSpain(now),
    selectedEmployeeId: null,
    paper: 'A4',
    payeMethod: 'cumulative',
    belowFloorHS: 'ird',
    lastBackupAt: null,
    setupDismissed: false,
    updatedAt: now.toISOString(),
  };
}

export async function seedDatabase(database: AppDatabase = db, now: Date = new Date()): Promise<void> {
  const iso = now.toISOString();
  await database.transaction('rw', database.rateTables, database.settings, async () => {
    for (const table of BUNDLED_RATE_TABLES) {
      const existing = await database.rateTables.get(table.id);
      if (!existing) {
        await database.rateTables.add({ ...table, createdAt: iso });
      }
    }
    const settings = await database.settings.get('default');
    if (!settings) {
      await database.settings.add(createDefaultSettings(now));
    }
  });
}
