import Fastify, { type FastifyRequest, type FastifyReply } from 'fastify';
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

class FastifyHttpRequest implements IHttpRequest {
  readonly method: string;
  readonly url: string;
  readonly path: string;
  readonly params: Record<string, string>;
  readonly query: Record<string, string | string[]>;
  readonly headers: Record<string, string | string[] | undefined>;
  readonly body: unknown;
  readonly ip: string;

  constructor(private readonly raw: FastifyRequest) {
    this.method = raw.method;
    this.url = raw.url;
    this.path = raw.url.split('?')[0];
    this.params = (raw.params as Record<string, string>) ?? {};
    this.query = (raw.query as Record<string, string | string[]>) ?? {};
    this.headers = raw.headers as Record<string, string | string[] | undefined>;
    this.body = raw.body;
    this.ip = raw.ip;
  }

  header(name: string): string | undefined {
    const val = this.headers[name.toLowerCase()];
    if (Array.isArray(val)) return val[0];
    return val;
  }
}

class FastifyHttpResponse implements IHttpResponse {
  statusCode = 200;
  private _sent = false;

  constructor(private readonly raw: FastifyReply) {}

  get sent(): boolean {
    return this._sent || this.raw.sent;
  }

  header(name: string, value: string): this {
    this.raw.header(name, value);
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
    this.raw.status(this.statusCode).send(body);
  }

  send(body?: string | Buffer): void {
    if (this._sent) return;
    this._sent = true;
    this.raw.status(this.statusCode).send(body ?? '');
  }

  redirect(url: string, statusCode = 302): void {
    if (this._sent) return;
    this._sent = true;
    this.raw.status(statusCode).redirect(url);
  }
}

export class FastifyHttpAdapter implements IHttpAdapter {
  readonly name = 'fastify';
  private app: ReturnType<typeof Fastify>;
  private _serviceProvider?: IServiceProvider;

  constructor(options?: Record<string, unknown>) {
    this.app = Fastify(options as any);
  }

  setServiceProvider(provider: IServiceProvider): void {
    this._serviceProvider = provider;
  }

  route(method: string, path: string, handler: HttpHandler, _options?: RouteOptions): void {
    const fastifyPath = path.replace(/:(\w+)/g, ':$1');

    this.app.route({
      method: method.toUpperCase() as any,
      url: fastifyPath,
      handler: async (req: FastifyRequest, reply: FastifyReply) => {
        const request = new FastifyHttpRequest(req);
        const response = new FastifyHttpResponse(reply);

        const scope = this._serviceProvider?.createScope();
        const services = scope?.serviceProvider ?? this._serviceProvider!;

        const ctx = new HttpContext(request, response, services);
        try {
          await handler(ctx);
        } finally {
          scope?.dispose();
        }
      },
    });
  }

  use(handler: MiddlewareHandler): void {
    this.app.addHook('onRequest', async (req: FastifyRequest, reply: FastifyReply) => {
      const request = new FastifyHttpRequest(req);
      const response = new FastifyHttpResponse(reply);
      const ctx = new HttpContext(request, response, this._serviceProvider!);
      await handler(ctx, async () => {});
    });
  }

  async listen(port: number, host = '0.0.0.0'): Promise<void> {
    await this.app.listen({ port, host });
  }

  async close(): Promise<void> {
    await this.app.close();
  }

  getUnderlyingServer(): ReturnType<typeof Fastify> {
    return this.app;
  }
}

export function fastifyAdapter(options?: Record<string, unknown>): FastifyHttpAdapter {
  return new FastifyHttpAdapter(options);
}
