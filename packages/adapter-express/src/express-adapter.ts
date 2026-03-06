import express, { type Express, type Request, type Response, type NextFunction } from 'express';
import { createServer, type Server } from 'node:http';
import {
  HttpContext,
  type IHttpAdapter,
  type IHttpRequest,
  type IHttpResponse,
  type HttpHandler,
  type MiddlewareHandler,
  type RouteOptions,
  type IServiceProvider,
} from '@dotpress/core';

class ExpressHttpRequest implements IHttpRequest {
  readonly method: string;
  readonly url: string;
  readonly path: string;
  readonly params: Record<string, string>;
  readonly query: Record<string, string | string[]>;
  readonly headers: Record<string, string | string[] | undefined>;
  readonly body: unknown;
  readonly ip: string;

  constructor(private readonly raw: Request) {
    this.method = raw.method;
    this.url = raw.originalUrl;
    this.path = raw.path;
    this.params = raw.params as Record<string, string>;
    this.query = raw.query as Record<string, string | string[]>;
    this.headers = raw.headers as Record<string, string | string[] | undefined>;
    this.body = raw.body;
    this.ip = raw.ip ?? raw.socket?.remoteAddress ?? '127.0.0.1';
  }

  header(name: string): string | undefined {
    const val = this.raw.get(name);
    return val;
  }
}

class ExpressHttpResponse implements IHttpResponse {
  statusCode = 200;
  private _sent = false;

  constructor(private readonly raw: Response) {}

  get sent(): boolean {
    return this._sent || this.raw.headersSent;
  }

  header(name: string, value: string): this {
    this.raw.set(name, value);
    return this;
  }

  status(code: number): this {
    this.statusCode = code;
    this.raw.status(code);
    return this;
  }

  json(body: unknown): void {
    if (this._sent) return;
    this._sent = true;
    this.raw.status(this.statusCode).json(body);
  }

  send(body?: string | Buffer): void {
    if (this._sent) return;
    this._sent = true;
    this.raw.status(this.statusCode).send(body ?? '');
  }

  redirect(url: string, statusCode = 302): void {
    if (this._sent) return;
    this._sent = true;
    this.raw.redirect(statusCode, url);
  }
}

export class ExpressHttpAdapter implements IHttpAdapter {
  readonly name = 'express';
  private app: Express;
  private server?: Server;
  private _serviceProvider?: IServiceProvider;

  constructor() {
    this.app = express();
    this.app.use(express.json());
  }

  setServiceProvider(provider: IServiceProvider): void {
    this._serviceProvider = provider;
  }

  route(method: string, path: string, handler: HttpHandler, _options?: RouteOptions): void {
    const expressPath = path.replace(/:(\w+)/g, ':$1');
    const lowerMethod = method.toLowerCase() as 'get' | 'post' | 'put' | 'delete' | 'patch';

    this.app[lowerMethod](expressPath, async (req: Request, res: Response) => {
      const request = new ExpressHttpRequest(req);
      const response = new ExpressHttpResponse(res);

      const scope = this._serviceProvider?.createScope();
      const services = scope?.serviceProvider ?? this._serviceProvider!;

      const ctx = new HttpContext(request, response, services);
      try {
        await handler(ctx);
      } finally {
        scope?.dispose();
      }
    });
  }

  use(handler: MiddlewareHandler): void {
    this.app.use(async (req: Request, res: Response, next: NextFunction) => {
      const request = new ExpressHttpRequest(req);
      const response = new ExpressHttpResponse(res);
      const ctx = new HttpContext(request, response, this._serviceProvider!);
      try {
        await handler(ctx, async () => next());
      } catch (err) {
        next(err);
      }
    });
  }

  async listen(port: number, host = '0.0.0.0'): Promise<void> {
    return new Promise((resolve) => {
      this.server = createServer(this.app);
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
}

export function expressAdapter(): ExpressHttpAdapter {
  return new ExpressHttpAdapter();
}
