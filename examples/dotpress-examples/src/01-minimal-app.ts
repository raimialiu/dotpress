/**
 * Example 1: Minimal Application
 *
 * The smallest possible dotpress app — just an HTTP adapter and
 * inline route handlers. No controllers, no plugins, no DI.
 */
import 'reflect-metadata';
import { DotpressApplication } from '@dotpress/core';
import { expressAdapter } from '@dotpress/adapter-express';

async function main() {
  const builder = DotpressApplication.createBuilder();
  builder.useHttpAdapter(expressAdapter());

  const app = await builder.build();

  // Inline route handlers — like Express, but through the dotpress API
  app.mapGet('/health', async (ctx) => {
    ctx.response.json({ status: 'ok', uptime: process.uptime() });
  });

  app.mapGet('/hello/:name', async (ctx) => {
    const name = ctx.request.params.name;
    ctx.response.json({ message: `Hello, ${name}!` });
  });

  app.mapPost('/echo', async (ctx) => {
    const body = ctx.request.body;
    ctx.response.json({ received: body });
  });

  // Math API
  app.mapGet('/add', async (ctx) => {
    const a = Number(ctx.request.query.a ?? 0);
    const b = Number(ctx.request.query.b ?? 0);
    ctx.response.json({ result: a + b });
  });

  await app.run(3001);
  console.log(`
    Example 1: Minimal Application
    ================================
    Try these endpoints:
      GET  http://localhost:3001/health
      GET  http://localhost:3001/hello/World
      POST http://localhost:3001/echo  (with JSON body)
      GET  http://localhost:3001/add?a=5&b=3

    Press Ctrl+C to stop.
  `);
}

main();
