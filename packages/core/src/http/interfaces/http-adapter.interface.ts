import type { IHttpContext } from './http-context.interface.js';

export type HttpHandler = (ctx: IHttpContext) => Promise<void>;
export type MiddlewareHandler = (ctx: IHttpContext, next: () => Promise<void>) => Promise<void>;

export interface RouteOptions {
  metadata?: Record<string, unknown>;
}

export interface IHttpAdapter {
  readonly name: string;
  route(method: string, path: string, handler: HttpHandler, options?: RouteOptions): void;
  use(handler: MiddlewareHandler): void;
  listen(port: number, host?: string): Promise<void>;
  close(): Promise<void>;
  getUnderlyingServer(): unknown;
}
