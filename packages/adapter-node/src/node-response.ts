import type { ServerResponse } from 'node:http';
import type { IHttpResponse } from '@dotpress/core';

export class NodeHttpResponse implements IHttpResponse {
  statusCode = 200;
  private _sent = false;

  constructor(private readonly raw: ServerResponse) {}

  get sent(): boolean {
    return this._sent;
  }

  header(name: string, value: string): this {
    this.raw.setHeader(name, value);
    return this;
  }

  status(code: number): this {
    this.statusCode = code;
    return this;
  }

  json(body: unknown): void {
    if (this._sent) return;
    this._sent = true;
    this.raw.writeHead(this.statusCode, { 'Content-Type': 'application/json' });
    this.raw.end(JSON.stringify(body));
  }

  send(body?: string | Buffer): void {
    if (this._sent) return;
    this._sent = true;
    this.raw.writeHead(this.statusCode);
    this.raw.end(body);
  }

  redirect(url: string, statusCode = 302): void {
    if (this._sent) return;
    this._sent = true;
    this.raw.writeHead(statusCode, { Location: url });
    this.raw.end();
  }
}
