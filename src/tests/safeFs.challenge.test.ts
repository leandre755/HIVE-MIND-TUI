import { describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import {
  safePath,
  resolveWithinRoot,
  safeReadFile,
  safeReadFileBuffer,
  safeReadFileSync,
  safeReadFileSyncBuffer,
  safeRenameSync,
  safeExistsSync,
  safeMkdirSync,
  safeMkdir,
  safeWriteFileSync,
  safeWriteFile,
  safeAppendFile,
  safeUnlinkSync,
  safeUnlink,
  safeStatSync,
  safeRealPathSync,
  safeStat,
  safeReaddir,
  safeReaddirSync,
  safeCreateReadStream,
  safeCreateWriteStream,
  safeMkdtempSync,
  safeRmdirSync,
  safeRemoveDirectorySync,
  safeLstatSync,
  safeSymlinkSync,
} from '../utils/safeFs.js';

describe('Empirical Challenge: safeFs.ts', () => {
  let testRoot: string;

  beforeEach(() => {
    // Create an isolated temporary sandbox directory for each test
    const prefix = join(tmpdir(), 'hive-safefs-test-');
    testRoot = safeMkdtempSync(prefix);
  });

  afterEach(() => {
    // Clean up temporary test sandbox directory
    if (safeExistsSync(testRoot)) {
      safeRemoveDirectorySync(testRoot);
    }
  });

  describe('Path Traversal Prevention (resolveWithinRoot)', () => {
    it('allows valid relative and nested paths within allowed root', () => {
      const p1 = resolveWithinRoot(testRoot, 'file.txt');
      expect(p1).toBe(resolve(testRoot, 'file.txt'));

      const p2 = resolveWithinRoot(testRoot, 'a/b/c/nested.json');
      expect(p2).toBe(resolve(testRoot, 'a/b/c/nested.json'));

      const p3 = resolveWithinRoot(testRoot, '.');
      expect(p3).toBe(resolve(testRoot));

      const p4 = resolveWithinRoot(testRoot, 'folder/../folder/file.txt');
      expect(p4).toBe(resolve(testRoot, 'folder/file.txt'));
    });

    it('allows valid paths using a subfolder basePath within root', () => {
      const subDir = join(testRoot, 'subdir');
      safeMkdirSync(subDir);

      const resolved = resolveWithinRoot(testRoot, 'subfile.txt', subDir);
      expect(resolved).toBe(join(subDir, 'subfile.txt'));
    });

    it('blocks simple parent directory traversal (../)', () => {
      expect(() => {
        resolveWithinRoot(testRoot, '../escape.txt');
      }).toThrow(/Path outside allowed root/);
    });

    it('blocks deep directory traversal attempts (../../../../etc/passwd)', () => {
      expect(() => {
        resolveWithinRoot(testRoot, '../../../../etc/passwd');
      }).toThrow(/Path outside allowed root/);

      expect(() => {
        resolveWithinRoot(testRoot, 'sub/../../../../etc/shadow');
      }).toThrow(/Path outside allowed root/);
    });

    it('blocks absolute paths outside allowed root', () => {
      expect(() => {
        resolveWithinRoot(testRoot, '/etc/passwd');
      }).toThrow(/Path outside allowed root/);

      expect(() => {
        resolveWithinRoot(testRoot, '/tmp');
      }).toThrow(/Path outside allowed root/);
    });

    it('blocks sibling prefix collision attacks (/root vs /root_escape)', () => {
      const siblingDir = `${testRoot}_escape`;
      expect(() => {
        resolveWithinRoot(testRoot, siblingDir);
      }).toThrow(/Path outside allowed root/);
    });

    it('blocks external basePath parameter outside root', () => {
      expect(() => {
        resolveWithinRoot(testRoot, 'target.txt', '/etc');
      }).toThrow(/Path outside allowed root/);
    });
  });

  describe('Path Resolution (safePath)', () => {
    it('resolves relative paths to absolute paths', () => {
      const rel = 'test-file.txt';
      expect(safePath(rel)).toBe(resolve(rel));
    });
  });

  describe('Synchronous File Operations', () => {
    it('performs synchronous write, read, exists, buffer read, and unlink operations', () => {
      const filePath = join(testRoot, 'sync-test.txt');
      const testContent = 'HIVE-MIND Standalone TUI Test Payload — 2026';

      expect(safeExistsSync(filePath)).toBe(false);

      // Write
      safeWriteFileSync(filePath, testContent, 'utf-8');
      expect(safeExistsSync(filePath)).toBe(true);

      // Read String
      const readContent = safeReadFileSync(filePath, 'utf-8');
      expect(readContent).toBe(testContent);

      // Read Buffer
      const buffer = safeReadFileSyncBuffer(filePath);
      expect(Buffer.isBuffer(buffer)).toBe(true);
      expect(buffer.toString('utf-8')).toBe(testContent);

      // Stat
      const stats = safeStatSync(filePath);
      expect(stats.isFile()).toBe(true);
      expect(stats.size).toBe(Buffer.byteLength(testContent, 'utf-8'));

      // RealPath
      const realPath = safeRealPathSync(filePath);
      expect(realPath).toBe(resolve(filePath));

      // Unlink
      safeUnlinkSync(filePath);
      expect(safeExistsSync(filePath)).toBe(false);
    });

    it('performs synchronous directory operations (mkdir, readdir, rmdir)', () => {
      const dirPath = join(testRoot, 'sync-dir', 'nested');
      safeMkdirSync(dirPath, { recursive: true });
      expect(safeExistsSync(dirPath)).toBe(true);

      const file1 = join(dirPath, 'file1.txt');
      const file2 = join(dirPath, 'file2.txt');
      safeWriteFileSync(file1, '1');
      safeWriteFileSync(file2, '2');

      const entries = safeReaddirSync(dirPath);
      expect(entries.sort()).toEqual(['file1.txt', 'file2.txt']);

      // Clean up files
      safeUnlinkSync(file1);
      safeUnlinkSync(file2);

      safeRmdirSync(dirPath);
      expect(safeExistsSync(dirPath)).toBe(false);
    });

    it('handles rename operations synchronously', () => {
      const srcPath = join(testRoot, 'orig.txt');
      const dstPath = join(testRoot, 'renamed.txt');

      safeWriteFileSync(srcPath, 'rename-content');
      expect(safeExistsSync(srcPath)).toBe(true);
      expect(safeExistsSync(dstPath)).toBe(false);

      safeRenameSync(srcPath, dstPath);
      expect(safeExistsSync(srcPath)).toBe(false);
      expect(safeExistsSync(dstPath)).toBe(true);
      expect(safeReadFileSync(dstPath)).toBe('rename-content');
    });

    it('handles symlinks and lstat correctly', () => {
      const targetFile = join(testRoot, 'target.txt');
      const linkPath = join(testRoot, 'symlink.txt');

      safeWriteFileSync(targetFile, 'symlink-payload');
      safeSymlinkSync(targetFile, linkPath);

      expect(safeExistsSync(linkPath)).toBe(true);
      const lstats = safeLstatSync(linkPath);
      expect(lstats.isSymbolicLink()).toBe(true);

      const targetStats = safeStatSync(linkPath);
      expect(targetStats.isFile()).toBe(true);
    });
  });

  describe('Asynchronous File Operations', () => {
    it('performs async write, read, stat, readdir, and unlink operations', async () => {
      const filePath = join(testRoot, 'async-test.txt');
      const initialContent = 'Line 1\n';

      // Async Write
      await safeWriteFile(filePath, initialContent);
      expect(safeExistsSync(filePath)).toBe(true);

      // Async Read
      const read1 = await safeReadFile(filePath, 'utf-8');
      expect(read1).toBe(initialContent);

      // Async Read Buffer
      const buf = await safeReadFileBuffer(filePath);
      expect(buf.toString('utf-8')).toBe(initialContent);

      // Async Stat
      const stats = await safeStat(filePath);
      expect(stats.isFile()).toBe(true);

      // Async Readdir
      const list = (await safeReaddir(testRoot)) as string[];
      expect(list).toContain('async-test.txt');

      // Async Unlink
      await safeUnlink(filePath);
      expect(safeExistsSync(filePath)).toBe(false);
    });

    it('appends data asynchronously with safeAppendFile', async () => {
      const filePath = join(testRoot, 'async-append.txt');
      await safeWriteFile(filePath, 'initial');
      await safeAppendFile(filePath, '-appended');
      const content = await safeReadFile(filePath, 'utf-8');
      expect(content).toBe('initial-appended');
    });

    it('creates directories asynchronously with safeMkdir', async () => {
      const dirPath = join(testRoot, 'async-dir-tree', 'deep');
      await safeMkdir(dirPath, { recursive: true });
      expect(safeExistsSync(dirPath)).toBe(true);
    });
  });

  describe('Stream Creation', () => {
    it('creates functional read and write streams', async () => {
      const srcFile = join(testRoot, 'stream-src.txt');
      const dstFile = join(testRoot, 'stream-dst.txt');
      const payload = 'Stream Test Data Block 1234567890\n';

      safeWriteFileSync(srcFile, payload);

      const readStream = safeCreateReadStream(srcFile);
      const writeStream = safeCreateWriteStream(dstFile);

      await new Promise<void>((resolvePromise, rejectPromise) => {
        readStream.pipe(writeStream);
        writeStream.on('finish', () => resolvePromise());
        writeStream.on('error', (err) => rejectPromise(err));
        readStream.on('error', (err) => rejectPromise(err));
      });

      expect(safeExistsSync(dstFile)).toBe(true);
      expect(safeReadFileSync(dstFile)).toBe(payload);
    });
  });

  describe('Error Handling and Failure Modes', () => {
    it('throws ENOENT when reading a non-existent file synchronously', () => {
      const nonExistent = join(testRoot, 'does-not-exist.txt');
      expect(() => {
        safeReadFileSync(nonExistent);
      }).toThrow(/ENOENT/);
    });

    it('rejects with ENOENT when reading a non-existent file asynchronously', async () => {
      const nonExistent = join(testRoot, 'does-not-exist-async.txt');
      await expect(safeReadFile(nonExistent)).rejects.toThrow(/ENOENT/);
    });

    it('throws ENOENT when unlinking a non-existent file synchronously', () => {
      const nonExistent = join(testRoot, 'missing-to-unlink.txt');
      expect(() => {
        safeUnlinkSync(nonExistent);
      }).toThrow(/ENOENT/);
    });

    it('throws ENOENT when stating a non-existent file synchronously', () => {
      const nonExistent = join(testRoot, 'missing-stat.txt');
      expect(() => {
        safeStatSync(nonExistent);
      }).toThrow(/ENOENT/);
    });
  });
});
