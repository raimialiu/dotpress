import { describe, it, expect } from 'vitest';
import { TestServer } from '../test-server.js';

describe('TestServer', () => {
  it('should handle GET requests', async () => {
    const server = new TestServer();
    server.route('GET', '/hello', async (ctx) => {
      ctx.response.json({ message: 'Hello World' });
    });

    const res = await server.get('/hello');
    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ message: 'Hello World' });
  });

  it('should handle POST with body', async () => {
    const server = new TestServer();
    server.route('POST', '/users', async (ctx) => {
      ctx.response.status(201).json({ created: true, data: ctx.request.body });
    });

    const res = await server.post('/users', { name: 'John' });
    expect(res.statusCode).toBe(201);
    expect(res.body).toEqual({ created: true, data: { name: 'John' } });
  });

  it('should return 404 for unknown routes', async () => {
    const server = new TestServer();
    const res = await server.get('/nonexistent');
    expect(res.statusCode).toBe(404);
  });

  it('should run middlewares in order', async () => {
    const server = new TestServer();
    const order: string[] = [];

    server.use(async (_ctx, next) => {
      order.push('before1');
      await next();
      order.push('after1');
    });
    server.use(async (_ctx, next) => {
      order.push('before2');
      await next();
      order.push('after2');
    });
    server.route('GET', '/test', async (ctx) => {
      order.push('handler');
      ctx.response.json({ ok: true });
    });

    await server.get('/test');
    expect(order).toEqual(['before1', 'before2', 'handler', 'after2', 'after1']);
  });

  it('should support custom headers', async () => {
    const server = new TestServer();
    server.route('GET', '/auth', async (ctx) => {
      const token = ctx.request.header('authorization');
      ctx.response.json({ token });
    });

    const res = await server.get('/auth', { authorization: 'Bearer xyz' });
    expect(res.body).toEqual({ token: 'Bearer xyz' });
  });
});
