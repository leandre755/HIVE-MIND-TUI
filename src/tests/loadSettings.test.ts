import {
  describe,
  it,
  expect,
  beforeAll,
  beforeEach,
  afterAll,
  afterEach,
  jest,
} from '@jest/globals';
import { join } from 'node:path';
import * as os from 'node:os';
import {
  safeMkdirSync,
  safeMkdtempSync,
  safeRemoveDirectorySync,
  safeWriteFileSync,
} from '../utils/safeFs.js';

describe('loadSettings', () => {
  let home: string;
  let userSettingsPath: string;
  let workspace: string;
  let loadSettings: typeof import('../config/settings.js').loadSettings;

  beforeAll(async () => {
    home = safeMkdtempSync(join(os.tmpdir(), 'hive-home-'));
    userSettingsPath = join(home, '.hivemind', 'settings.json');
    // The user settings path is computed on import: replace the home directory first,
    // so that the real settings of this machine are never read.
    jest.unstable_mockModule('os', () => ({ ...os, homedir: () => home }));
    ({ loadSettings } = await import('../config/settings.js'));
  });

  afterAll(() => {
    safeRemoveDirectorySync(home);
  });

  beforeEach(() => {
    workspace = safeMkdtempSync(join(os.tmpdir(), 'hive-settings-'));
  });

  afterEach(() => {
    safeRemoveDirectorySync(workspace);
    safeRemoveDirectorySync(join(home, '.hivemind'));
  });

  it('loads when the system settings have no file path', () => {
    const settings = loadSettings(workspace);

    expect(settings.user.path).toBe(userSettingsPath);
    expect(settings.system.path).toBe('');
    expect(settings.system.settings).toEqual({});
    expect(settings.merged.general.debugKeystrokeLogging).toBe(false);
  });

  it('has defaults for the sections read by the main screen', () => {
    const { merged } = loadSettings(workspace);

    expect(merged.hooksConfig.notifications).toBe(true);
    expect(merged.ide.hasSeenNudge).toBe(false);
  });

  it('applies the user settings over the defaults', () => {
    safeMkdirSync(join(home, '.hivemind'));
    safeWriteFileSync(userSettingsPath, '{ "general": { "debugKeystrokeLogging": true } }');

    const { merged } = loadSettings(workspace);

    expect(merged.general.debugKeystrokeLogging).toBe(true);
    expect(merged.general.devtools).toBe(false);
  });
});
