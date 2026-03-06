import type { IncomingMessage } from 'node:http';
import type { IHttpRequest } from '@dotpress/core';

export class NodeHttpRequest implements IHttpRequest {
  readonly method: string;
  readonly url: string;
  readonly path: string;
  readonly query: Record<string, string | string[]>;
  readonly headers: Record<string, string | string[] | undefined>;
  readonly ip: string;
  private _body: unknown = undefined;
  private _params: Record<string, string> = {};

  constructor(private readonly raw: IncomingMessage) {
    this.method = (raw.method ?? 'GET').toUpperCase();
    this.url = raw.url ?? '/';
    this.headers = raw.headers as Record<string, string | string[] | undefined>;

    const urlObj = new URL(this.url, `http://${raw.headers.host ?? 'localhost'}`);
    this.path = urlObj.pathname;

    // Parse query string
    const query: Record<string, string | string[]> = {};
    urlObj.searchParams.forEach((value, key) => {
      const existing = query[key];
      if (existing) {
        query[key] = Array.isArray(existing) ? [...existing, value] : [existing, value];
      } else {
        query[key] = value;
      }
    });
    this.query = query;

    this.ip = raw.socket?.remoteAddress ?? '127.0.0.1';
  }

  get body(): unknown {
    return this._body;
  }

  get params(): Record<string, string> {
    return this._params;
  }

  /** @internal */
  setBody(body: unknown): void {
    this._body = body;
  }

  /** @internal */
  setParams(params: Record<string, string>): void {
    this._params = params;
  }

  header(name: string): string | undefined {
    const val = this.headers[name.toLowerCase()];
    if (Array.isArray(val)) return val[0];
    return val;
  }
}
