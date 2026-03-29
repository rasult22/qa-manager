import { Config } from './types.js';

export interface Migration {
  version: string;
  up(config: Record<string, any>): Record<string, any>;
}

// Add migrations here in order. Each migration transforms config
// from the previous version to the next.
const migrations: Migration[] = [
  // Example for future use:
  // {
  //   version: '1.1.0',
  //   up(config) {
  //     config.newField = 'default';
  //     return config;
  //   },
  // },
];

export function migrateConfig(config: Record<string, any>): Config {
  const currentVersion = config.version || '1.0.0';

  let migrated = { ...config };
  let applying = false;

  for (const migration of migrations) {
    if (applying) {
      migrated = migration.up(migrated);
      migrated.version = migration.version;
      continue;
    }
    if (migration.version === currentVersion) {
      // Already at this version — start applying from the next one
      applying = true;
      continue;
    }
    if (compareVersions(currentVersion, migration.version) < 0) {
      // Current version is older than this migration — apply it
      migrated = migration.up(migrated);
      migrated.version = migration.version;
      applying = true;
    }
  }

  return migrated as Config;
}

export function needsMigration(config: Record<string, any>): boolean {
  if (migrations.length === 0) return false;
  const currentVersion = config.version || '1.0.0';
  const latestVersion = migrations[migrations.length - 1].version;
  return compareVersions(currentVersion, latestVersion) < 0;
}

function compareVersions(a: string, b: string): number {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) {
    if ((pa[i] || 0) < (pb[i] || 0)) return -1;
    if ((pa[i] || 0) > (pb[i] || 0)) return 1;
  }
  return 0;
}

export { migrations, compareVersions };
