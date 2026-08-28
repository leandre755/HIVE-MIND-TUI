/**
 * Cross-Process Standalone TUI Client Runner
 *
 * Exécuté en tant que sous-processus dédié dans le dépôt HIVE-MIND-TUI.
 * Instancie `HiveCoreConnection`, écoute les commandes IPC du processus parent
 * et relaie les événements WebSocket temps réel reçus du daemon HIVE-MIND Core.
 */

import { HiveCoreConnection, type ConnectionStatus } from '../core/connection.js';
import {
  ToolConfirmationOutcome,
  type AgentEvent,
  type ToolCallConfirmationDetails,
} from '../ui/contexts/UIStateContext.js';

interface ClientCommand {
  type: 'CONNECT' | 'DISCONNECT' | 'SEND' | 'CONFIRM' | 'GET_SERVICES' | 'GET_STATUS' | 'ABORT' | 'EXIT';
  text?: string;
  requestId?: string;
  approved?: boolean;
  feedback?: string;
}

interface PendingConfirmation {
  requestId: string;
  onConfirm: (outcome: ToolConfirmationOutcome, payload?: { feedback?: string }) => Promise<void> | void;
}

export class CrossProcessTuiRunner {
  private connection: HiveCoreConnection;
  private pendingConfirmations = new Map<string, PendingConfirmation>();

  constructor() {
    this.connection = new HiveCoreConnection();
    this.setupListeners();
    this.setupIpc();
  }

  public start(): void {
    if (typeof process.send === 'function') {
      process.send({ type: 'PROCESS_READY' });
    }
  }

  private setupListeners(): void {
    this.connection.onStatusChange((status: ConnectionStatus) => {
      this.sendToParent({
        type: 'STATUS_CHANGE',
        status,
      });
    });

    this.connection.subscribe((event: AgentEvent) => {
      if (event.type === 'tool_request' && event.requestId && event.confirmationDetails) {
        const details = event.confirmationDetails as unknown as ToolCallConfirmationDetails;
        this.pendingConfirmations.set(event.requestId, {
          requestId: event.requestId,
          onConfirm: details.onConfirm as (
            outcome: ToolConfirmationOutcome,
            payload?: { feedback?: string },
          ) => Promise<void> | void,
        });
      }

      this.sendToParent({
        type: 'EVENT',
        event,
      });
    });
  }

  private setupIpc(): void {
    process.on('message', async (raw: unknown) => {
      try {
        const cmd = raw as ClientCommand;
        await this.handleCommand(cmd);
      } catch (err: unknown) {
        this.sendToParent({
          type: 'ERROR',
          error: err instanceof Error ? err.message : String(err),
        });
      }
    });

    process.on('SIGTERM', async () => {
      await this.connection.disconnect();
      process.exit(0);
    });

    process.on('SIGINT', async () => {
      await this.connection.disconnect();
      process.exit(0);
    });
  }

  private async handleCommand(cmd: ClientCommand): Promise<void> {
    switch (cmd.type) {
      case 'CONNECT': {
        await this.connection.connect();
        break;
      }
      case 'DISCONNECT': {
        await this.connection.disconnect();
        this.sendToParent({ type: 'DISCONNECTED' });
        break;
      }
      case 'SEND': {
        await this.handleSend(cmd.text || '');
        break;
      }
      case 'CONFIRM': {
        await this.handleConfirm(cmd.requestId || '', Boolean(cmd.approved), cmd.feedback);
        break;
      }
      case 'GET_SERVICES': {
        this.sendToParent({
          type: 'SERVICES_RESULT',
          services: this.connection.getActiveServices(),
        });
        break;
      }
      case 'GET_STATUS': {
        this.sendToParent({
          type: 'STATUS_RESULT',
          status: this.connection.getConnectionStatus(),
        });
        break;
      }
      case 'ABORT': {
        await this.connection.abort();
        break;
      }
      case 'EXIT': {
        await this.connection.disconnect();
        process.exit(0);
        break;
      }
      default: {
        this.sendToParent({
          type: 'ERROR',
          error: `Commande inconnue: ${String(cmd.type)}`,
        });
      }
    }
  }

  private async handleSend(text: string): Promise<void> {
    try {
      const result = await this.connection.send({
        message: {
          content: [{ type: 'text', text }],
        },
      });
      this.sendToParent({
        type: 'SEND_RESULT',
        streamId: result.streamId,
      });
    } catch (err: unknown) {
      this.sendToParent({
        type: 'SEND_ERROR',
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  private async handleConfirm(requestId: string, approved: boolean, feedback?: string): Promise<void> {
    const pending = this.pendingConfirmations.get(requestId);
    if (!pending) {
      this.sendToParent({
        type: 'CONFIRM_ERROR',
        error: `Aucune confirmation en attente pour le requestId: ${requestId}`,
      });
      return;
    }

    this.pendingConfirmations.delete(requestId);
    const outcome = approved ? ToolConfirmationOutcome.Proceed : ToolConfirmationOutcome.Cancel;

    await pending.onConfirm(outcome, { feedback });
    this.sendToParent({
      type: 'CONFIRM_RESOLVED',
      requestId,
      approved,
      feedback,
    });
  }

  private sendToParent(payload: unknown): void {
    if (typeof process.send === 'function') {
      process.send(payload);
    }
  }
}

const runner = new CrossProcessTuiRunner();
runner.start();
