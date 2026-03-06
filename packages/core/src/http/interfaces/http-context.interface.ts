import type { IHttpRequest } from './http-request.interface.js';
import type { IHttpResponse } from './http-response.interface.js';
import type { IServiceProvider } from '../../di/interfaces/service-provider.interface.js';

export interface IHttpContext {
  readonly request: IHttpRequest;
  readonly response: IHttpResponse;
  readonly services: IServiceProvider;
  readonly items: Map<string, unknown>;
}
