export interface IHttpResponse {
  statusCode: number;
  header(name: string, value: string): this;
  status(code: number): this;
  json(body: unknown): void;
  send(body?: string | Buffer): void;
  redirect(url: string, statusCode?: number): void;
  readonly sent: boolean;
}
