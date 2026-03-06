import { describe, it, expect, afterEach } from 'vitest';
import { DotpressApplication } from '@dotpress/core';
import { nodeAdapter } from '../node-adapter.js';
import http from 'node:http';

function get(url: string): Promise<{ status: number; body: any }> {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode!, body: JSON.parse(data) });
        } catch {
          resolve({ status: res.statusCode!, body: data });
        }
      });
    }).on('error', reject);
  });
}

function post(url: string, body: unknown): Promise<{ status: number; body: any }> {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(body);
    const req = http.request(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) },
    }, (res) => {
      let responseData = '';
      res.on('data', (chunk) => (responseData += chunk));
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode!, body: JSON.parse(responseData) });
        } catch {
          resolve({ status: res.statusCode!, body: responseData });
        }
      });
    });
    req.on('error', reject);
    req.end(data);
  });
}

describe('Integration: DotpressApplication with NodeAdapter', () => {
  let app: DotpressApplication | null = null;

  afterEach(async () => {
    if (app) {
      await app.stop();
      app = null;
    }
  });

  it('should serve a GET /hello endpoint with JSON response', async () => {
    const builder = DotpressApplication.createBuilder();
    builder.useHttpAdapter(nodeAdapter());

    app = await builder.build();
    app.mapGet('/hello', async (ctx) => {
      ctx.response.json({ message: 'Hello World' });
    });

    await app.run(0);

    const server = (app as any).adapter.getUnderlyingServer() as http.Server;
    const address = server.address() as { port: number };
    const res = await get(`http://127.0.0.1:${address.port}/hello`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ message: 'Hello World' });
  });

  it('should return 404 for unknown routes', async () => {
    const builder = DotpressApplication.createBuilder();
    builder.useHttpAdapter(nodeAdapter());

    app = await builder.build();
    app.mapGet('/hello', async (ctx) => {
      ctx.response.json({ ok: true });
    });

    await app.run(0);

    const server = (app as any).adapter.getUnderlyingServer() as http.Server;
    const address = server.address() as { port: number };
    const res = await get(`http://127.0.0.1:${address.port}/not-found`);

    expect(res.status).toBe(404);
  });

  it('should handle route parameters', async () => {
    const builder = DotpressApplication.createBuilder();
    builder.useHttpAdapter(nodeAdapter());

    app = await builder.build();
    app.mapGet('/users/:id', async (ctx) => {
      ctx.response.json({ userId: ctx.request.params.id });
    });

    await app.run(0);

    const server = (app as any).adapter.getUnderlyingServer() as http.Server;
    const address = server.address() as { port: number };
    const res = await get(`http://127.0.0.1:${address.port}/users/42`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ userId: '42' });
  });

  it('should handle POST with JSON body', async () => {
    const builder = DotpressApplication.createBuilder();
    builder.useHttpAdapter(nodeAdapter());

    app = await builder.build();
    app.mapPost('/echo', async (ctx) => {
      ctx.response.json({ received: ctx.request.body });
    });

    await app.run(0);

    const server = (app as any).adapter.getUnderlyingServer() as http.Server;
    const address = server.address() as { port: number };
    const res = await post(`http://127.0.0.1:${address.port}/echo`, { hello: 'world' });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ received: { hello: 'world' } });
  });

  it('should resolve services from DI', async () => {
    const builder = DotpressApplication.createBuilder();
    builder.useHttpAdapter(nodeAdapter());
    builder.services.addSingleton('Greeter', () => ({
      greet: (name: string) => `Hello, ${name}!`,
    }));

    app = await builder.build();
    app.mapGet('/greet/:name', async (ctx) => {
      const greeter = ctx.services.getRequiredService<{ greet: (n: string) => string }>('Greeter');
      ctx.response.json({ message: greeter.greet(ctx.request.params.name) });
    });

    await app.run(0);

    const server = (app as any).adapter.getUnderlyingServer() as http.Server;
    const address = server.address() as { port: number };
    const res = await get(`http://127.0.0.1:${address.port}/greet/Alice`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ message: 'Hello, Alice!' });
  });

  it('should handle query parameters', async () => {
    const builder = DotpressApplication.createBuilder();
    builder.useHttpAdapter(nodeAdapter());

    app = await builder.build();
    app.mapGet('/search', async (ctx) => {
      ctx.response.json({ q: ctx.request.query.q });
    });

    await app.run(0);

    const server = (app as any).adapter.getUnderlyingServer() as http.Server;
    const address = server.address() as { port: number };
    const res = await get(`http://127.0.0.1:${address.port}/search?q=dotpress`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ q: 'dotpress' });
  });

  it('should work with plugins', async () => {
    const builder = DotpressApplication.createBuilder();
    builder.useHttpAdapter(nodeAdapter());
    builder.use({
      name: 'test-plugin',
      version: '1.0.0',
      onRegister({ services }) {
        services.addSingleton('PluginSvc', () => ({ fromPlugin: true }));
      },
    });

    app = await builder.build();
    app.mapGet('/plugin', async (ctx) => {
      const svc = ctx.services.getRequiredService<{ fromPlugin: boolean }>('PluginSvc');
      ctx.response.json(svc);
    });

    await app.run(0);

    const server = (app as any).adapter.getUnderlyingServer() as http.Server;
    const address = server.address() as { port: number };
    const res = await get(`http://127.0.0.1:${address.port}/plugin`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ fromPlugin: true });
  });
});
