import { describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { safeMkdtempSync, safeRemoveDirectorySync } from '../utils/safeFs.js';
import { loadSettings } from '../config/settings.js';

describe('loadSettings', () => {
  let workspace: string;

  beforeEach(() => {
    workspace = safeMkdtempSync(join(tmpdir(), 'hive-settings-'));
  });

  afterEach(() => {
    safeRemoveDirectorySync(workspace);
  });

  it('loads when the system settings have no file path', () => {
    const settings = loadSettings(workspace);

    expect(settings.system.path).toBe('');
    expect(settings.system.settings).toEqual({});
    expect(settings.merged.general.debugKeystrokeLogging).toBe(false);
  });
});
