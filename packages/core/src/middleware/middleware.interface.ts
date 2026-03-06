import type { IHttpContext } from '../http/interfaces/http-context.interface.js';

export type MiddlewareFunction = (ctx: IHttpContext, next: () => Promise<void>) => Promise<void>;

export interface IMiddleware {
  handle(ctx: IHttpContext, next: () => Promise<void>): Promise<void>;
}
