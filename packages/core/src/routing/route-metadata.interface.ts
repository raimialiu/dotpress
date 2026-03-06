import type { HttpHandler } from '../http/interfaces/http-adapter.interface.js';

export interface RouteMetadata {
  method: string;
  path: string;
  handler: HttpHandler;
  controllerClass?: new (...args: any[]) => any;
  actionName?: string;
  metadata?: Record<string, unknown>;
}
