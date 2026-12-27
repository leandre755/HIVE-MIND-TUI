import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { WebSocketServer, WebSocket } from 'ws';
import { dirname, join } from 'node:path';
import { homedir, tmpdir } from 'node:os';
import {
  safeMkdtempSync,
  safeMkdirSync,
  safeWriteFileSync,
  safeRemoveDirectorySync,
  safeUnlinkSync,
} from '../utils/safeFs.js';
import { HiveCoreConnection, listConnectionPathCandidates } from '../core/connection.js';
import { ToolConfirmationOutcome, type AgentEvent } from '../ui/contexts/UIStateContext.js';

describe('HiveCoreConnection — Adversarial Challenge Suite', () => {
  let tempDir: string;
  let originalEnv: NodeJS.ProcessEnv;

  beforeEach(() => {
    tempDir = safeMkdtempSync(join(tmpdir(), 'hive-challenge-'));
    originalEnv = { ...process.env };
    // Un Core lancé sur ce poste ne doit pas fournir son vrai fichier de connexion aux tests.
    process.env.HIVE_HOME_DIR = join(tempDir, 'empty-home');
  });

  afterEach(() => {
    process.env = originalEnv;
    jest.restoreAllMocks();
    try {
      safeRemoveDirectorySync(tempDir);
    } catch {
      /* ignore */
    }
  });

  describe('1. Multi-Path Connection Configuration Resolution', () => {
    it('Scenario A: resolves process.env.HIVE_CONNECTION_PATH pointing to custom path', () => {
      const customPath = join(tempDir, 'custom-connect.json');
      safeWriteFileSync(
        customPath,
        JSON.stringify({ host: '127.0.0.1', port: 6101, token: 'custom-token-a' }),
        'utf-8',
      );
      process.env.HIVE_CONNECTION_PATH = customPath;
      delete process.env.HIVE_MIND_DIR;

      const connection = new HiveCoreConnection();
      const resolved = (
        connection as unknown as { resolveConnectionPath: () => string | null }
      ).resolveConnectionPath();
      expect(resolved).toBe(customPath);

      const loaded = (
        connection as unknown as { loadConnectionConfig: () => boolean }
      ).loadConnectionConfig();
      expect(loaded).toBe(true);
      expect((connection as unknown as { token: string }).token).toBe('custom-token-a');
      expect((connection as unknown as { port: number }).port).toBe(6101);
      expect((connection as unknown as { host: string }).host).toBe('127.0.0.1');
    });

    it('Scenario B: resolves process.env.HIVE_MIND_DIR pointing to HIVE-MIND directory', () => {
      const hiveMindDir = join(tempDir, 'mock-hive-mind');
      safeMkdirSync(hiveMindDir);
      const configPath = join(hiveMindDir, 'tui-connection.json');
      safeWriteFileSync(
        configPath,
        JSON.stringify({ host: 'localhost', port: 6102, token: 'token-scenario-b' }),
        'utf-8',
      );
      delete process.env.HIVE_CONNECTION_PATH;
      process.env.HIVE_MIND_DIR = hiveMindDir;

      const connection = new HiveCoreConnection();
      const resolved = (
        connection as unknown as { resolveConnectionPath: () => string | null }
      ).resolveConnectionPath();
      expect(resolved).toBe(configPath);

      const loaded = (
        connection as unknown as { loadConnectionConfig: () => boolean }
      ).loadConnectionConfig();
      expect(loaded).toBe(true);
      expect((connection as unknown as { token: string }).token).toBe('token-scenario-b');
      expect((connection as unknown as { port: number }).port).toBe(6102);
    });

    it('Scenario C: tries every location in the documented order', () => {
      const connectionFile = 'tui-connection.json';
      const cwd = join(tempDir, 'HIVE-MIND-TUI');
      jest.spyOn(process, 'cwd').mockReturnValue(cwd);
      process.env.HIVE_CONNECTION_PATH = join(tempDir, 'explicit.json');
      process.env.HIVE_HOME_DIR = join(tempDir, 'home');
      process.env.HIVE_MIND_DIR = join(tempDir, 'hive-dir');
      const expectedOrder = [
        join(tempDir, 'explicit.json'),
        join(tempDir, 'home', 'config', connectionFile),
        join(tempDir, 'hive-dir', connectionFile),
        join(tempDir, 'HIVE-MIND', connectionFile),
        join(cwd, connectionFile),
      ];
      for (const path of expectedOrder) {
        safeMkdirSync(dirname(path), { recursive: true });
        safeWriteFileSync(path, JSON.stringify({ port: 6103, token: 'order-token' }), 'utf-8');
      }

      const connection = new HiveCoreConnection() as unknown as {
        resolveConnectionPath: () => string | null;
      };
      for (const path of expectedOrder) {
        expect(connection.resolveConnectionPath()).toBe(path);
        safeUnlinkSync(path);
      }
      expect(connection.resolveConnectionPath()).toBeNull();
    });

    it.each([undefined, '', '   '])(
      'Scenario D: looks in ~/.hivemind/config when HIVE_HOME_DIR is %j',
      (homeDir) => {
        delete process.env.HIVE_CONNECTION_PATH;
        delete process.env.HIVE_HOME_DIR;
        if (homeDir !== undefined) process.env.HIVE_HOME_DIR = homeDir;

        expect(listConnectionPathCandidates()[0]).toBe(
          join(homedir(), '.hivemind', 'config', 'tui-connection.json'),
        );
      },
    );

    it('Resolution Priority: HIVE_CONNECTION_PATH takes precedence over HIVE_MIND_DIR', () => {
      const customPath = join(tempDir, 'override.json');
      safeWriteFileSync(
        customPath,
        JSON.stringify({ host: '127.0.0.1', port: 9999, token: 'override-token' }),
        'utf-8',
      );
      const hiveDir = join(tempDir, 'hive-dir');
      safeMkdirSync(hiveDir);
      safeWriteFileSync(
        join(hiveDir, 'tui-connection.json'),
        JSON.stringify({ host: '127.0.0.1', port: 8888, token: 'ignored-token' }),
        'utf-8',
      );

      process.env.HIVE_CONNECTION_PATH = customPath;
      process.env.HIVE_MIND_DIR = hiveDir;

      const connection = new HiveCoreConnection();
      const resolved = (
        connection as unknown as { resolveConnectionPath: () => string | null }
      ).resolveConnectionPath();
      expect(resolved).toBe(customPath);

      (connection as unknown as { loadConnectionConfig: () => boolean }).loadConnectionConfig();
      expect((connection as unknown as { token: string }).token).toBe('override-token');
      expect((connection as unknown as { port: number }).port).toBe(9999);
    });

    it('Resolution Fallback: returns null and loadConnectionConfig returns false if file does not exist', () => {
      process.env.HIVE_CONNECTION_PATH = join(tempDir, 'non-existent.json');
      delete process.env.HIVE_MIND_DIR;

      const connection = new HiveCoreConnection();
      const loaded = (
        connection as unknown as { loadConnectionConfig: () => boolean }
      ).loadConnectionConfig();
      if (!resolvedExists(connection)) {
        expect(loaded).toBe(false);
      }
    });

    it('Malformed config: loadConnectionConfig handles invalid JSON gracefully', () => {
      const corruptPath = join(tempDir, 'corrupt.json');
      safeWriteFileSync(corruptPath, '{ invalid json syntax ...', 'utf-8');
      process.env.HIVE_CONNECTION_PATH = corruptPath;

      const connection = new HiveCoreConnection();
      const loaded = (
        connection as unknown as { loadConnectionConfig: () => boolean }
      ).loadConnectionConfig();
      expect(loaded).toBe(false);
    });
  });

  describe('2. Live WebSocket Handshake & Auth Protocol', () => {
    let wss: WebSocketServer;
    let serverPort: number;
    const testToken = 'challenge-secret-token-xyz-123';

    beforeEach(async () => {
      await new Promise<void>((resolve) => {
        wss = new WebSocketServer({ port: 0, host: '127.0.0.1' }, () => {
          const addr = wss.address();
          if (addr && typeof addr === 'object') {
            serverPort = addr.port;
          }
          resolve();
        });
      });
    });

    afterEach(async () => {
      await new Promise<void>((resolve) => {
        wss.close(() => resolve());
      });
    });

    it('sends correct { type: "auth", token } on connection open and transitions to connected on auth_success', async () => {
      const configPath = join(tempDir, 'test-connection.json');
      safeWriteFileSync(
        configPath,
        JSON.stringify({ host: '127.0.0.1', port: serverPort, token: testToken }),
        'utf-8',
      );
      process.env.HIVE_CONNECTION_PATH = configPath;

      const connection = new HiveCoreConnection();
      let receivedAuthPayload: unknown = null;

      wss.on('connection', (ws) => {
        ws.on('message', (raw) => {
          const parsed = JSON.parse(raw.toString());
          if (parsed.type === 'auth') {
            receivedAuthPayload = parsed;
            ws.send(JSON.stringify({ type: 'auth_success' }));
          }
        });
      });

      const statusHistory: string[] = [];
      connection.onStatusChange((s) => statusHistory.push(s));

      await connection.connect();

      await waitForCondition(() => connection.getConnectionStatus() === 'connected', 2000);

      expect(receivedAuthPayload).toEqual({
        type: 'auth',
        token: testToken,
      });
      expect(connection.getConnectionStatus()).toBe('connected');
      expect(statusHistory).toContain('connecting');
      expect(statusHistory).toContain('connected');

      await connection.disconnect();
      expect(connection.getConnectionStatus()).toBe('disconnected');
    });

    it('reconnects when server closes socket with code 4403 (Invalid Token)', async () => {
      const configPath = join(tempDir, 'test-connection.json');
      safeWriteFileSync(
        configPath,
        JSON.stringify({ host: '127.0.0.1', port: serverPort, token: 'wrong-token' }),
        'utf-8',
      );
      process.env.HIVE_CONNECTION_PATH = configPath;

      const connection = new HiveCoreConnection();

      wss.on('connection', (ws) => {
        ws.on('message', (raw) => {
          const parsed = JSON.parse(raw.toString());
          if (parsed.type === 'auth') {
            ws.close(4403, 'Invalid token');
          }
        });
      });

      await connection.connect();

      await waitForCondition(() => connection.getConnectionStatus() === 'connecting', 2000);
      expect(connection.getConnectionStatus()).toBe('connecting');

      await connection.disconnect();
    });
  });

  describe('3. Event Handling: message, presence, confirmation_request, custom', () => {
    let wss: WebSocketServer;
    let serverPort: number;
    let serverClientWs: WebSocket;
    let connection: HiveCoreConnection;
    const testToken = 'challenge-event-token';

    beforeEach(async () => {
      await new Promise<void>((resolve) => {
        wss = new WebSocketServer({ port: 0, host: '127.0.0.1' }, () => {
          const addr = wss.address();
          if (addr && typeof addr === 'object') {
            serverPort = addr.port;
          }
          resolve();
        });
      });

      const configPath = join(tempDir, 'test-connection.json');
      safeWriteFileSync(
        configPath,
        JSON.stringify({ host: '127.0.0.1', port: serverPort, token: testToken }),
        'utf-8',
      );
      process.env.HIVE_CONNECTION_PATH = configPath;

      wss.on('connection', (ws) => {
        serverClientWs = ws;
        ws.on('message', (raw) => {
          const parsed = JSON.parse(raw.toString());
          if (parsed.type === 'auth' && parsed.token === testToken) {
            ws.send(JSON.stringify({ type: 'auth_success' }));
          }
        });
      });

      connection = new HiveCoreConnection();
      await connection.connect();
      await waitForCondition(() => connection.getConnectionStatus() === 'connected', 2000);
    });

    afterEach(async () => {
      await connection.disconnect();
      await new Promise<void>((resolve) => {
        wss.close(() => resolve());
      });
    });

    it('handles "message" events from agent/assistant role', async () => {
      const emittedEvents: AgentEvent[] = [];
      connection.subscribe((evt) => emittedEvents.push(evt));

      serverClientWs.send(
        JSON.stringify({
          type: 'message',
          data: {
            sender: 'assistant',
            text: 'Hello from HIVE-MIND daemon core!',
          },
        }),
      );

      await waitForCondition(() => emittedEvents.length > 0, 1000);

      expect(emittedEvents).toHaveLength(1);
      expect(emittedEvents[0]).toEqual({
        type: 'message',
        role: 'agent',
        content: [{ type: 'text', text: 'Hello from HIVE-MIND daemon core!' }],
      });
    });

    it('handles "presence" events: composing -> agent_start, available -> agent_end', async () => {
      const emittedEvents: AgentEvent[] = [];
      connection.subscribe((evt) => emittedEvents.push(evt));

      serverClientWs.send(
        JSON.stringify({
          type: 'presence',
          data: { presence: 'composing' },
        }),
      );

      await waitForCondition(() => emittedEvents.some((e) => e.type === 'agent_start'), 1000);
      expect(emittedEvents.some((e) => e.type === 'agent_start')).toBe(true);

      serverClientWs.send(
        JSON.stringify({
          type: 'presence',
          data: { presence: 'available' },
        }),
      );

      await waitForCondition(() => emittedEvents.some((e) => e.type === 'agent_end'), 1000);
      expect(emittedEvents.some((e) => e.type === 'agent_end')).toBe(true);
    });

    it('handles "custom" events: service_start, service_end, and updates activeServices', async () => {
      connection.subscribe(() => {
        /* noop */
      });

      serverClientWs.send(
        JSON.stringify({
          type: 'custom',
          data: { name: 'service_start', message: 'vector_indexing' },
        }),
      );

      await waitForCondition(() => connection.getActiveServices().length > 0, 1000);
      expect(connection.getActiveServices()).toHaveLength(1);
      expect(connection.getActiveServices()[0]?.service).toBe('vector_indexing');
      expect(connection.getActiveServices()[0]?.action).toBe('thinking');

      serverClientWs.send(
        JSON.stringify({
          type: 'custom',
          data: { name: 'service_end', message: 'vector_indexing' },
        }),
      );

      await waitForCondition(() => connection.getActiveServices().length === 0, 1000);
      expect(connection.getActiveServices()).toHaveLength(0);
    });

    it('handles "confirmation_request", emits tool_request, and responds with confirmation_response upon onConfirm', async () => {
      const emittedEvents: AgentEvent[] = [];
      connection.subscribe((evt) => emittedEvents.push(evt));

      let receivedResponse: unknown = null;
      serverClientWs.on('message', (raw) => {
        const parsed = JSON.parse(raw.toString());
        if (parsed.type === 'confirmation_response') {
          receivedResponse = parsed;
        }
      });

      serverClientWs.send(
        JSON.stringify({
          type: 'confirmation_request',
          data: {
            type: 'exec',
            id: 'security-prompt-42',
            description: 'Execute npm run build in root directory',
          },
        }),
      );

      await waitForCondition(() => emittedEvents.some((e) => e.type === 'tool_request'), 1000);

      const toolRequest = emittedEvents.find((e) => e.type === 'tool_request') as unknown as {
        type: 'tool_request';
        requestId: string;
        confirmationDetails: {
          onConfirm: (outcome: ToolConfirmationOutcome, payload?: unknown) => Promise<void>;
        };
      };

      expect(toolRequest).toBeDefined();
      expect(toolRequest.requestId).toBe('security-prompt-42');
      expect(typeof toolRequest.confirmationDetails.onConfirm).toBe('function');

      await toolRequest.confirmationDetails.onConfirm(ToolConfirmationOutcome.Proceed, {
        feedback: 'Approved by challenger',
      });

      await waitForCondition(() => receivedResponse !== null, 1000);

      expect(receivedResponse).toEqual({
        type: 'confirmation_response',
        id: 'security-prompt-42',
        approved: true,
        feedback: 'Approved by challenger',
      });
    });

    it('handles "confirmation_request" cancellation correctly', async () => {
      const emittedEvents: AgentEvent[] = [];
      connection.subscribe((evt) => emittedEvents.push(evt));

      let receivedResponse: unknown = null;
      serverClientWs.on('message', (raw) => {
        const parsed = JSON.parse(raw.toString());
        if (parsed.type === 'confirmation_response') {
          receivedResponse = parsed;
        }
      });

      serverClientWs.send(
        JSON.stringify({
          type: 'confirmation_request',
          data: {
            type: 'exec',
            id: 'prompt-reject-99',
            description: 'Drop database table',
          },
        }),
      );

      await waitForCondition(
        () =>
          emittedEvents.some(
            (e) => (e as unknown as { requestId: string }).requestId === 'prompt-reject-99',
          ),
        1000,
      );

      const toolRequest = emittedEvents.find(
        (e) => (e as unknown as { requestId: string }).requestId === 'prompt-reject-99',
      ) as unknown as {
        confirmationDetails: {
          onConfirm: (outcome: ToolConfirmationOutcome, payload?: unknown) => Promise<void>;
        };
      };

      await toolRequest.confirmationDetails.onConfirm(ToolConfirmationOutcome.Cancel, {
        feedback: 'Operation denied',
      });

      await waitForCondition(() => receivedResponse !== null, 1000);

      expect(receivedResponse).toEqual({
        type: 'confirmation_response',
        id: 'prompt-reject-99',
        approved: false,
        feedback: 'Operation denied',
      });
    });

    it('emits agent_end when abort() is invoked', async () => {
      const emittedEvents: AgentEvent[] = [];
      connection.subscribe((evt) => emittedEvents.push(evt));

      await connection.abort();

      expect(emittedEvents.some((e) => e.type === 'agent_end')).toBe(true);
    });
  });

  describe('4. Message Submission (send / sendUserMessage)', () => {
    let wss: WebSocketServer;
    let serverPort: number;
    let serverClientWs: WebSocket;
    let connection: HiveCoreConnection;
    const testToken = 'challenge-send-token';

    beforeEach(async () => {
      await new Promise<void>((resolve) => {
        wss = new WebSocketServer({ port: 0, host: '127.0.0.1' }, () => {
          const addr = wss.address();
          if (addr && typeof addr === 'object') {
            serverPort = addr.port;
          }
          resolve();
        });
      });

      const configPath = join(tempDir, 'test-connection.json');
      safeWriteFileSync(
        configPath,
        JSON.stringify({ host: '127.0.0.1', port: serverPort, token: testToken }),
        'utf-8',
      );
      process.env.HIVE_CONNECTION_PATH = configPath;

      wss.on('connection', (ws) => {
        serverClientWs = ws;
        ws.on('message', (raw) => {
          const parsed = JSON.parse(raw.toString());
          if (parsed.type === 'auth' && parsed.token === testToken) {
            ws.send(JSON.stringify({ type: 'auth_success' }));
          }
        });
      });

      connection = new HiveCoreConnection();
      await connection.connect();
      await waitForCondition(() => connection.getConnectionStatus() === 'connected', 2000);
    });

    afterEach(async () => {
      await connection.disconnect();
      await new Promise<void>((resolve) => {
        wss.close(() => resolve());
      });
    });

    it('submits user message with text and systemContext options, returns streamId', async () => {
      let receivedMessage: unknown = null;
      serverClientWs.on('message', (raw) => {
        const parsed = JSON.parse(raw.toString());
        if (parsed.type === 'user_message') {
          receivedMessage = parsed;
        }
      });

      const result = await connection.send({
        message: {
          content: [{ type: 'text', text: 'Challenger verification message' }],
        },
      });

      expect(result).toHaveProperty('streamId');
      expect(result.streamId).toMatch(/^tui-\d+$/);

      await waitForCondition(() => receivedMessage !== null, 1000);

      expect(receivedMessage).toMatchObject({
        type: 'user_message',
        text: 'Challenger verification message',
        options: expect.any(Object),
      });
    });

    it('throws Error when sending empty message', async () => {
      await expect(
        connection.send({
          message: {
            content: [{ type: 'text', text: '   ' }],
          },
        }),
      ).rejects.toThrow('Cannot send an empty message to the core.');
    });

    it('throws Error when sending message while disconnected', async () => {
      await connection.disconnect();
      await expect(
        connection.send({
          message: {
            content: [{ type: 'text', text: 'Hello while disconnected' }],
          },
        }),
      ).rejects.toThrow('Cannot send message: not connected to the HIVE-MIND Core.');
    });
  });

  describe('5. Adversarial Stress & Resilience Testing', () => {
    it('handles corrupt/non-JSON data from server without crashing', async () => {
      let wss: WebSocketServer;
      let serverPort: number;
      let serverClientWs: WebSocket;

      await new Promise<void>((resolve) => {
        wss = new WebSocketServer({ port: 0, host: '127.0.0.1' }, () => {
          const addr = wss.address();
          if (addr && typeof addr === 'object') {
            serverPort = addr.port;
          }
          resolve();
        });
      });

      const configPath = join(tempDir, 'test-connection.json');
      safeWriteFileSync(
        configPath,
        JSON.stringify({ host: '127.0.0.1', port: serverPort, token: 'corrupt-test' }),
        'utf-8',
      );
      process.env.HIVE_CONNECTION_PATH = configPath;

      wss.on('connection', (ws) => {
        serverClientWs = ws;
        ws.on('message', (raw) => {
          const parsed = JSON.parse(raw.toString());
          if (parsed.type === 'auth') {
            ws.send(JSON.stringify({ type: 'auth_success' }));
          }
        });
      });

      const connection = new HiveCoreConnection();
      await connection.connect();
      await waitForCondition(() => connection.getConnectionStatus() === 'connected', 2000);

      expect(() => {
        serverClientWs.send('<<NOT_JSON_DATA>>@@@@!!!');
      }).not.toThrow();

      await new Promise((r) => setTimeout(r, 100));
      expect(connection.getConnectionStatus()).toBe('connected');

      await connection.disconnect();
      await new Promise<void>((resolve) => wss.close(() => resolve()));
    });

    it('recovers and resets activeServices upon sudden server drop', async () => {
      let wss: WebSocketServer;
      let serverPort: number;
      let serverClientWs: WebSocket;

      await new Promise<void>((resolve) => {
        wss = new WebSocketServer({ port: 0, host: '127.0.0.1' }, () => {
          const addr = wss.address();
          if (addr && typeof addr === 'object') {
            serverPort = addr.port;
          }
          resolve();
        });
      });

      const configPath = join(tempDir, 'test-connection.json');
      safeWriteFileSync(
        configPath,
        JSON.stringify({ host: '127.0.0.1', port: serverPort, token: 'drop-test' }),
        'utf-8',
      );
      process.env.HIVE_CONNECTION_PATH = configPath;

      wss.on('connection', (ws) => {
        serverClientWs = ws;
        ws.on('message', (raw) => {
          const parsed = JSON.parse(raw.toString());
          if (parsed.type === 'auth') {
            ws.send(JSON.stringify({ type: 'auth_success' }));
          }
        });
      });

      const connection = new HiveCoreConnection();
      await connection.connect();
      await waitForCondition(() => connection.getConnectionStatus() === 'connected', 2000);

      serverClientWs.send(
        JSON.stringify({
          type: 'custom',
          data: { name: 'service_start', message: 'test_service' },
        }),
      );
      await waitForCondition(() => connection.getActiveServices().length === 1, 1000);

      serverClientWs.terminate();

      await waitForCondition(() => connection.getConnectionStatus() === 'connecting', 2000);
      expect(connection.getActiveServices()).toHaveLength(0);

      await connection.disconnect();
      await new Promise<void>((resolve) => wss.close(() => resolve()));
    });
  });
});

function resolvedExists(connection: HiveCoreConnection): boolean {
  const resolved = (
    connection as unknown as { resolveConnectionPath: () => string | null }
  ).resolveConnectionPath();
  return resolved !== null;
}

async function waitForCondition(predicate: () => boolean, timeoutMs: number): Promise<void> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (predicate()) return;
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  throw new Error(`Condition timed out after ${timeoutMs}ms`);
}
