import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { debugLogger } from '../utils/errors.js';
import {
  safeExistsSync,
  safeMkdirSync,
  safeReaddirSync,
  safeRenameSync,
  safeRmdirSync,
} from '../utils/safeFs.js';

export const HIVE_DIR = '.hivemind';
const LEGACY_HIVE_DIR = '.hive-mind';

/** HIVE-MIND home, shared with the core: HIVE_HOME_DIR, otherwise ~/.hivemind. */
export function resolveHiveHome(): string {
  return process.env.HIVE_HOME_DIR?.trim() || join(homedir(), HIVE_DIR);
}

/**
 * Older versions kept the shell history, sessions and key bindings in ~/.hive-mind.
 * Moves them once. A file already present in the new home is never replaced, and a
 * failure never stops the startup. An old `.env` stays where it is: in the new home,
 * that name belongs to the core.
 */
export function moveLegacyHome(): void {
  const legacyHome = join(homedir(), LEGACY_HIVE_DIR);
  if (!safeExistsSync(legacyHome)) return;

  try {
    const legacyTemp = join(legacyHome, 'temp');
    const projects = safeExistsSync(legacyTemp) ? safeReaddirSync(legacyTemp) : [];
    for (const entry of ['keybindings.json', ...projects.map((name) => join('temp', name))]) {
      moveIfAbsent(join(legacyHome, entry), join(resolveHiveHome(), entry));
    }
    removeIfEmpty(legacyTemp);
    removeIfEmpty(legacyHome);
  } catch (error) {
    debugLogger.warn(`Could not move ${legacyHome} to ${resolveHiveHome()}:`, error);
  }
}

function moveIfAbsent(source: string, target: string): void {
  if (!safeExistsSync(source) || safeExistsSync(target)) return;
  safeMkdirSync(dirname(target), { recursive: true });
  safeRenameSync(source, target);
}

function removeIfEmpty(directory: string): void {
  if (safeExistsSync(directory) && safeReaddirSync(directory).length === 0) {
    safeRmdirSync(directory);
  }
}
