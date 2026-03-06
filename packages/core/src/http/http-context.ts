import type { IHttpContext } from './interfaces/http-context.interface.js';
import type { IHttpRequest } from './interfaces/http-request.interface.js';
import type { IHttpResponse } from './interfaces/http-response.interface.js';
import type { IServiceProvider } from '../di/interfaces/service-provider.interface.js';

export class HttpContext implements IHttpContext {
  readonly items: Map<string, unknown> = new Map();

  constructor(
    readonly request: IHttpRequest,
    readonly response: IHttpResponse,
    readonly services: IServiceProvider,
  ) {}
}
