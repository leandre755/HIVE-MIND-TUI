import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { symlinkSync } from 'node:fs';
import * as os from 'node:os';
import { join } from 'node:path';
import {
  safeExistsSync,
  safeMkdirSync,
  safeMkdtempSync,
  safeReadFileSync,
  safeRemoveDirectorySync,
  safeWriteFileSync,
} from '../utils/safeFs.js';

describe('HIVE-MIND home', () => {
  let home: string;
  let hiveHome: typeof import('../config/hiveHome.js');
  let settings: typeof import('../config/settings.js');
  let Storage: typeof import('../ui/utils/Storage.js').Storage;
  const savedHomeDir = process.env.HIVE_HOME_DIR;

  const write = (content: string, ...segments: string[]): void => {
    const file = join(home, ...segments);
    safeMkdirSync(join(file, '..'), { recursive: true });
    safeWriteFileSync(file, content);
  };
  const read = (...segments: string[]): string => safeReadFileSync(join(home, ...segments));

  beforeAll(async () => {
    // Never touch the real home of this machine.
    const mockedOs = () => ({ ...os, homedir: () => home });
    jest.unstable_mockModule('os', mockedOs);
    jest.unstable_mockModule('node:os', mockedOs);
    home = safeMkdtempSync(join(os.tmpdir(), 'hive-home-'));
    delete process.env.HIVE_HOME_DIR;
    hiveHome = await import('../config/hiveHome.js');
    settings = await import('../config/settings.js');
    ({ Storage } = await import('../ui/utils/Storage.js'));
    safeRemoveDirectorySync(home);
  });

  beforeEach(() => {
    home = safeMkdtempSync(join(os.tmpdir(), 'hive-home-'));
    delete process.env.HIVE_HOME_DIR;
    delete process.env.HIVE_TUI_TEST_PROBE;
  });

  afterEach(() => {
    safeRemoveDirectorySync(home);
    delete process.env.HIVE_TUI_TEST_PROBE;
    if (savedHomeDir === undefined) delete process.env.HIVE_HOME_DIR;
    else process.env.HIVE_HOME_DIR = savedHomeDir;
  });

  it('keeps every file of the TUI in ~/.hivemind', async () => {
    const storage = new Storage(home);
    await storage.initialize();

    expect(storage.getProjectTempDir().startsWith(join(home, '.hivemind', 'temp'))).toBe(true);
    expect(Storage.getUserKeybindingsPath()).toBe(join(home, '.hivemind', 'keybindings.json'));
    expect(safeExistsSync(storage.getPlansDir())).toBe(true);
    expect(safeExistsSync(join(home, '.hive-mind'))).toBe(false);
  });

  it('follows HIVE_HOME_DIR', () => {
    process.env.HIVE_HOME_DIR = join(home, 'custom');

    expect(Storage.getUserKeybindingsPath()).toBe(join(home, 'custom', 'keybindings.json'));
  });

  it('moves the files of the old folder, then removes it', () => {
    write('[]', '.hive-mind', 'keybindings.json');
    write('ls', '.hive-mind', 'temp', 'abc', 'history.json');

    hiveHome.moveLegacyHome();

    expect(read('.hivemind', 'keybindings.json')).toBe('[]');
    expect(read('.hivemind', 'temp', 'abc', 'history.json')).toBe('ls');
    expect(safeExistsSync(join(home, '.hive-mind'))).toBe(false);
  });

  it('never replaces a file of the new folder', () => {
    write('old', '.hive-mind', 'keybindings.json');
    write('old secret', '.hive-mind', '.env');
    write('new', '.hivemind', 'keybindings.json');
    write('core secret', '.hivemind', '.env');

    hiveHome.moveLegacyHome();

    expect(read('.hivemind', 'keybindings.json')).toBe('new');
    expect(read('.hivemind', '.env')).toBe('core secret');
    expect(read('.hive-mind', 'keybindings.json')).toBe('old');
    expect(read('.hive-mind', '.env')).toBe('old secret');
  });

  it('starts even when the old files cannot be moved', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    write('old', '.hive-mind', 'keybindings.json');
    write('a file, not a folder', '.hivemind');

    expect(() => hiveHome.moveLegacyHome()).not.toThrow();

    expect(warn).toHaveBeenCalled();
    expect(read('.hive-mind', 'keybindings.json')).toBe('old');
    warn.mockRestore();
  });

  const load = (workspace: string): void =>
    settings.loadEnvironment({} as Parameters<typeof settings.loadEnvironment>[0], workspace, () => ({
      isTrusted: true,
      source: undefined,
    }));

  it.each([['project'], ['.hivemind']])('never loads the secrets of the core from %s', (folder) => {
    write('HIVE_TUI_TEST_PROBE=secret', '.hivemind', '.env');
    safeMkdirSync(join(home, folder), { recursive: true });

    load(join(home, folder));

    expect(process.env.HIVE_TUI_TEST_PROBE).toBeUndefined();
  });

  it('recognises the secrets of the core through another path', () => {
    write('HIVE_TUI_TEST_PROBE=secret', 'real', '.env');
    // A junction needs no privilege on Windows; elsewhere the type is ignored.
    symlinkSync(join(home, 'real'), join(home, '.hivemind'), 'junction');

    load(join(home, 'real'));

    expect(process.env.HIVE_TUI_TEST_PROBE).toBeUndefined();
  });

  it('still loads the .env of a project', () => {
    write('HIVE_TUI_TEST_PROBE=project', 'project', '.hivemind', '.env');

    load(join(home, 'project'));

    expect(process.env.HIVE_TUI_TEST_PROBE).toBe('project');
  });
});
