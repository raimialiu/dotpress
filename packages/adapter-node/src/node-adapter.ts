import { createServer, type IncomingMessage, type ServerResponse, type Server } from 'node:http';
import {
  HttpContext,
  Router,
  type IHttpAdapter,
  type HttpHandler,
  type MiddlewareHandler,
  type RouteOptions,
  type IServiceProvider,
} from '@dotpress/core';
import { NodeHttpRequest } from './node-request.js';
import { NodeHttpResponse } from './node-response.js';

export class NodeHttpAdapter implements IHttpAdapter {
  readonly name = 'node';
  private server?: Server;
  private router = new Router();
  private middlewares: MiddlewareHandler[] = [];
  private routeHandlers = new Map<string, HttpHandler>();
  private _serviceProvider?: IServiceProvider;

  /** @internal — set by application before listen */
  setServiceProvider(provider: IServiceProvider): void {
    this._serviceProvider = provider;
  }

  route(method: string, path: string, handler: HttpHandler, _options?: RouteOptions): void {
    const key = `${method.toUpperCase()}:${path}`;
    this.router.add({
      method: method.toUpperCase(),
      path,
      handler,
    });
    this.routeHandlers.set(key, handler);
  }

  use(handler: MiddlewareHandler): void {
    this.middlewares.push(handler);
  }

  async listen(port: number, host = '0.0.0.0'): Promise<void> {
    return new Promise((resolve, reject) => {
      this.server = createServer(async (req, res) => {
        await this.handleRequest(req, res);
      });
      this.server.on('error', reject);
      this.server.listen(port, host, () => resolve());
    });
  }

  async close(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.server) return resolve();
      this.server.close((err) => (err ? reject(err) : resolve()));
    });
  }

  getUnderlyingServer(): Server | undefined {
    return this.server;
  }

  private async handleRequest(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const request = new NodeHttpRequest(req);
    const response = new NodeHttpResponse(res);

    // Parse body for non-GET/HEAD requests
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      const body = await this.readBody(req);
      if (body) {
        request.setBody(body);
      }
    }

    // Route matching
    const match = this.router.match(request.method, request.path);
    if (!match) {
      response.status(404).json({ error: 'Not Found' });
      return;
    }

    // Set params from route match
    request.setParams(match.params);

    // Create scope for this request
    const scope = this._serviceProvider?.createScope();
    const services = scope?.serviceProvider ?? this._serviceProvider!;

    const ctx = new HttpContext(request, response, services);

    try {
      // Execute middleware chain, then route handler
      await this.executeMiddleware(ctx, 0, async () => {
        await match.route.handler(ctx);
      });
    } catch (err: any) {
      if (!response.sent) {
        response.status(500).json({ error: 'Internal Server Error' });
      }
    } finally {
      scope?.dispose();
    }
  }

  private async executeMiddleware(
    ctx: HttpContext,
    index: number,
    final: () => Promise<void>,
  ): Promise<void> {
    if (index >= this.middlewares.length) {
      return final();
    }
    return this.middlewares[index](ctx, () => this.executeMiddleware(ctx, index + 1, final));
  }

  private async readBody(req: IncomingMessage): Promise<unknown> {
    return new Promise((resolve, reject) => {
      const chunks: Buffer[] = [];
      req.on('data', (chunk) => chunks.push(chunk));
      req.on('end', () => {
        const raw = Buffer.concat(chunks).toString('utf-8');
        if (!raw) return resolve(undefined);

        const contentType = req.headers['content-type'] ?? '';
        if (contentType.includes('application/json')) {
          try {
            resolve(JSON.parse(raw));
          } catch {
            resolve(raw);
          }
        } else {
          resolve(raw);
        }
      });
      req.on('error', reject);
    });
  }
}

export function nodeAdapter(): NodeHttpAdapter {
  return new NodeHttpAdapter();
}
