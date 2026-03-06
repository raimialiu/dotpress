import type { IDotpressPlugin, PluginRegistrationContext, PluginStartContext } from '@dotpress/core';
import { ConnectionManager, type WsClient } from './connection.js';
import { getGatewayMetadata, getMessageHandlers, type MessageHandlerMetadata } from './decorators.js';

export interface WebSocketPluginOptions {
  path?: string;
  gateways?: (new (...args: any[]) => any)[];
}

export interface WsContext {
  client: WsClient;
  connections: ConnectionManager;
  data: any;
}

let idCounter = 0;
function generateClientId(): string {
  return `ws-${++idCounter}-${Date.now().toString(36)}`;
}

export class WebSocketPlugin implements IDotpressPlugin {
  readonly name = '@dotpress/websockets';
  readonly version = '0.1.0';

  private connections = new ConnectionManager();
  private gatewayInstances: any[] = [];
  private messageHandlerMap: Map<string, { instance: any; method: string }[]> = new Map();

  constructor(private options: WebSocketPluginOptions = {}) {}

  onRegister(context: PluginRegistrationContext): void {
    context.services.addSingleton('ConnectionManager', () => this.connections);
  }

  async onStart(context: PluginStartContext): Promise<void> {
    // Instantiate gateways and build event→handler map
    if (this.options.gateways) {
      for (const GatewayClass of this.options.gateways) {
        const instance = new GatewayClass();
        this.gatewayInstances.push(instance);

        const handlers = getMessageHandlers(GatewayClass);
        for (const h of handlers) {
          if (!this.messageHandlerMap.has(h.event)) {
            this.messageHandlerMap.set(h.event, []);
          }
          this.messageHandlerMap.get(h.event)!.push({ instance, method: h.methodName });
        }
      }
    }

    // Try to attach WebSocket to the underlying server
    try {
      const ws = await import('ws');
      const server = context.adapter.getUnderlyingServer();
      const httpServer = this.extractHttpServer(server);

      if (httpServer) {
        const wss = new ws.WebSocketServer({
          server: httpServer,
          path: this.options.path || '/ws',
        });

        wss.on('connection', (socket) => {
          const clientId = generateClientId();
          const client: WsClient = {
            id: clientId,
            send: (data) => socket.send(data),
            close: (code, reason) => socket.close(code, reason),
            get readyState() { return socket.readyState; },
          };

          this.connections.add(client);
          this.dispatchEvent('connection', { client, connections: this.connections, data: null });

          socket.on('message', (raw) => {
            try {
              const parsed = JSON.parse(raw.toString());
              const event = parsed.event || 'message';
              const data = parsed.data;
              this.dispatchEvent(event, { client, connections: this.connections, data });
            } catch {
              this.dispatchEvent('message', { client, connections: this.connections, data: raw.toString() });
            }
          });

          socket.on('close', () => {
            this.dispatchEvent('disconnect', { client, connections: this.connections, data: null });
            this.connections.remove(clientId);
          });
        });

        context.logger.info(`[WebSocket] Listening on ${this.options.path || '/ws'}`);
      }
    } catch {
      context.logger.warn('[WebSocket] ws package not available, WebSocket support disabled');
    }
  }

  private extractHttpServer(server: any): any {
    if (server?.server) return server.server; // Fastify
    if (server?.listener) return server.listener; // Custom
    if (typeof server?.listen === 'function' && typeof server?.on === 'function') return server;
    return null;
  }

  private dispatchEvent(event: string, ctx: WsContext): void {
    const handlers = this.messageHandlerMap.get(event);
    if (handlers) {
      for (const h of handlers) {
        h.instance[h.method](ctx);
      }
    }
  }

  getConnections(): ConnectionManager {
    return this.connections;
  }
}

export function websockets(options?: WebSocketPluginOptions): WebSocketPlugin {
  return new WebSocketPlugin(options);
}
