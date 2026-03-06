import type { IHttpAdapter, IHttpRequest, IHttpResponse, IServiceProvider, IHttpContext } from '@dotpress/core';
import { HttpContext } from '@dotpress/core';

export interface TestRequestOptions {
  method?: string;
  path?: string;
  headers?: Record<string, string>;
  body?: unknown;
  query?: Record<string, string>;
}

class TestHttpRequest implements IHttpRequest {
  readonly method: string;
  readonly url: string;
  readonly path: string;
  readonly params: Record<string, string>;
  readonly query: Record<string, string | string[]>;
  readonly headers: Record<string, string | string[] | undefined>;
  readonly body: unknown;
  readonly ip: string;

  constructor(options: TestRequestOptions & { params?: Record<string, string> }) {
    this.method = (options.method || 'GET').toUpperCase();
    this.path = options.path || '/';
    this.query = options.query || {};
    this.url = this.path + (Object.keys(this.query).length ? '?' + new URLSearchParams(this.query as Record<string, string>).toString() : '');
    this.params = options.params || {};
    this.headers = options.headers || {};
    this.body = options.body;
    this.ip = '127.0.0.1';
  }

  header(name: string): string | undefined {
    const val = this.headers[name.toLowerCase()];
    if (Array.isArray(val)) return val[0];
    return val;
  }
}

class TestHttpResponse implements IHttpResponse {
  statusCode = 200;
  private _sent = false;
  private _headers: Record<string, string> = {};
  private _body: unknown;

  get sent(): boolean {
    return this._sent;
  }

  get responseHeaders(): Record<string, string> {
    return { ...this._headers };
  }

  get responseBody(): unknown {
    return this._body;
  }

  header(name: string, value: string): this {
    this._headers[name.toLowerCase()] = value;
    return this;
  }

  status(code: number): this {
    this.statusCode = code;
    return this;
  }

  json(body: unknown): void {
    if (this._sent) return;
    this._sent = true;
    this._body = body;
    this._headers['content-type'] = 'application/json';
  }

  send(body?: string | Buffer): void {
    if (this._sent) return;
    this._sent = true;
    this._body = body;
  }

  redirect(url: string, statusCode = 302): void {
    if (this._sent) return;
    this._sent = true;
    this.statusCode = statusCode;
    this._headers['location'] = url;
  }
}

export interface TestResponse {
  statusCode: number;
  headers: Record<string, string>;
  body: unknown;
}

type RouteHandler = (ctx: IHttpContext) => Promise<void>;

export class TestServer {
  private routes: Map<string, RouteHandler> = new Map();
  private middlewares: ((ctx: IHttpContext, next: () => Promise<void>) => Promise<void>)[] = [];

  constructor(private serviceProvider?: IServiceProvider) {}

  route(method: string, path: string, handler: RouteHandler): this {
    this.routes.set(`${method.toUpperCase()}:${path}`, handler);
    return this;
  }

  use(handler: (ctx: IHttpContext, next: () => Promise<void>) => Promise<void>): this {
    this.middlewares.push(handler);
    return this;
  }

  async request(options: TestRequestOptions): Promise<TestResponse> {
    const request = new TestHttpRequest(options);
    const response = new TestHttpResponse();
    const ctx = new HttpContext(request, response, this.serviceProvider as any);

    const key = `${request.method}:${request.path}`;
    const handler = this.routes.get(key);

    // Run middlewares
    let index = 0;
    const runMiddleware = async (): Promise<void> => {
      if (index < this.middlewares.length) {
        const mw = this.middlewares[index++];
        await mw(ctx, runMiddleware);
      } else if (handler) {
        await handler(ctx);
      }
    };

    await runMiddleware();

    if (!handler && !response.sent) {
      response.status(404).json({ error: 'Not Found' });
    }

    return {
      statusCode: response.statusCode,
      headers: response.responseHeaders,
      body: response.responseBody,
    };
  }

  async get(path: string, headers?: Record<string, string>): Promise<TestResponse> {
    return this.request({ method: 'GET', path, headers });
  }

  async post(path: string, body?: unknown, headers?: Record<string, string>): Promise<TestResponse> {
    return this.request({ method: 'POST', path, body, headers });
  }

  async put(path: string, body?: unknown, headers?: Record<string, string>): Promise<TestResponse> {
    return this.request({ method: 'PUT', path, body, headers });
  }

  async delete(path: string, headers?: Record<string, string>): Promise<TestResponse> {
    return this.request({ method: 'DELETE', path, headers });
  }
}
