import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import * as WebSocket from 'ws';
import { OcppMessageHandler } from './ocpp-message.handler';

@Injectable()
export class OcppGateway implements OnModuleInit {
  private readonly logger = new Logger('OcppGateway');
  private clients = new Map<string, WebSocket>(); // ocppIdentity -> ws
  private wss: WebSocket.Server;

  constructor(
    private readonly adapterHost: HttpAdapterHost,
    private readonly messageHandler: OcppMessageHandler,
  ) {}

  onModuleInit() {
    const server = this.adapterHost.httpAdapter.getHttpServer();

    this.wss = new WebSocket.Server({ noServer: true });

    server.on('upgrade', (request: any, socket: any, head: any) => {
      const url = request.url || '';
      // Match /ocpp/<chargerIdentity>
      if (url.startsWith('/ocpp/')) {
        this.wss.handleUpgrade(request, socket, head, (ws) => {
          const identity = url.replace('/ocpp/', '').split('?')[0];
          this.handleConnection(ws, identity);
        });
      } else {
        socket.destroy();
      }
    });

    this.logger.log('OCPP WebSocket server initialized on /ocpp/:identity');
  }

  private handleConnection(client: WebSocket, identity: string) {
    this.clients.set(identity, client);
    this.logger.log(`Charger connected: ${identity}`);

    client.on('message', (raw: WebSocket.Data) => {
      try {
        const message = JSON.parse(raw.toString());
        this.handleOcppMessage(identity, client, message);
      } catch (e) {
        this.logger.error(`Invalid JSON from ${identity}: ${raw}`);
      }
    });

    client.on('close', () => {
      this.clients.delete(identity);
      this.logger.log(`Charger disconnected: ${identity}`);
      this.messageHandler.handleDisconnect(identity);
    });
  }

  private async handleOcppMessage(identity: string, client: WebSocket, message: any[]) {
    // OCPP 1.6 JSON format:
    // Call: [2, "uniqueId", "Action", {payload}]
    // CallResult: [3, "uniqueId", {payload}]
    // CallError: [4, "uniqueId", "errorCode", "errorDescription", {errorDetails}]

    const messageTypeId = message[0];
    const uniqueId = message[1];

    if (messageTypeId === 2) {
      const action = message[2];
      const payload = message[3] || {};

      this.logger.log(`[${identity}] <- ${action}: ${JSON.stringify(payload)}`);

      let response: any;
      try {
        response = await this.messageHandler.handleCall(identity, action, payload);
      } catch (error) {
        this.logger.error(`[${identity}] Error handling ${action}: ${error.message}`, error.stack);
        response = {};
      }

      const result = JSON.stringify([3, uniqueId, response]);
      client.send(result);
      this.logger.log(`[${identity}] -> Response: ${result}`);
    }
  }

  sendToCharger(identity: string, action: string, payload: any): string | null {
    const client = this.clients.get(identity);
    if (!client) return null;

    const uniqueId = `srv-${Date.now()}`;
    const message = JSON.stringify([2, uniqueId, action, payload]);
    client.send(message);
    this.logger.log(`[${identity}] -> ${action}: ${JSON.stringify(payload)}`);
    return uniqueId;
  }

  isChargerConnected(identity: string): boolean {
    return this.clients.has(identity);
  }

  getConnectedChargers(): string[] {
    return Array.from(this.clients.keys());
  }
}
