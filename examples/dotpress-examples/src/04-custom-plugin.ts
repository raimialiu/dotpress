/**
 * Example 4: Custom Plugin
 *
 * Shows how to create your own dotpress plugin with the full lifecycle:
 *  - onRegister() — register services
 *  - onBuild()    — attach middleware, configure adapter
 *  - onStart()    — run startup logic
 *  - onStop()     — cleanup
 */
import 'reflect-metadata';
import {
  DotpressApplication,
  Controller,
  ControllerBase,
  Get,
  FromServices,
  type IDotpressPlugin,
  type PluginRegistrationContext,
  type PluginBuildContext,
  type PluginStartContext,
} from '@dotpress/core';
import { expressAdapter } from '@dotpress/adapter-express';

// ─── Plugin 1: Request Counter ───────────────────────────────────────
// Tracks how many requests the server has handled.

class RequestCounter {
  private count = 0;
  increment() { return ++this.count; }
  getCount() { return this.count; }
}

class RequestCounterPlugin implements IDotpressPlugin {
  readonly name = 'request-counter';
  readonly version = '1.0.0';

  private counter = new RequestCounter();

  onRegister(context: PluginRegistrationContext): void {
    // Make counter available via DI
    context.services.addSingleton('RequestCounter', () => this.counter);
    context.logger.info('[RequestCounter] Plugin registered');
  }

  onBuild(context: PluginBuildContext): void {
    // Add middleware that counts every request
    context.adapter.use(async (ctx, next) => {
      this.counter.increment();
      await next();
    });
    context.logger.info('[RequestCounter] Middleware attached');
  }

  onStart(context: PluginStartContext): void {
    context.logger.info('[RequestCounter] Ready to count requests');
  }

  onStop(): void {
    console.log(`[RequestCounter] Final count: ${this.counter.getCount()} requests`);
  }
}

// ─── Plugin 2: Request Timing ────────────────────────────────────────
// Adds X-Response-Time header to every response.

class RequestTimingPlugin implements IDotpressPlugin {
  readonly name = 'request-timing';
  readonly version = '1.0.0';

  onRegister(): void {}

  onBuild(context: PluginBuildContext): void {
    context.adapter.use(async (ctx, next) => {
      const start = performance.now();
      await next();
      const ms = (performance.now() - start).toFixed(2);
      ctx.response.header('X-Response-Time', `${ms}ms`);
    });
  }
}

// ─── Plugin 3: API Key Gate ──────────────────────────────────────────
// Simple API key middleware — rejects requests without a valid key.

interface ApiKeyPluginOptions {
  headerName?: string;
  validKeys: string[];
  excludePaths?: string[];
}

class ApiKeyPlugin implements IDotpressPlugin {
  readonly name = 'api-key-gate';
  readonly version = '1.0.0';

  constructor(private options: ApiKeyPluginOptions) {}

  onRegister(): void {}

  onBuild(context: PluginBuildContext): void {
    const header = this.options.headerName || 'x-api-key';
    const exclude = new Set(this.options.excludePaths || []);

    context.adapter.use(async (ctx, next) => {
      // Skip excluded paths
      if (exclude.has(ctx.request.path)) {
        return next();
      }

      const key = ctx.request.header(header);
      if (!key || !this.options.validKeys.includes(key)) {
        ctx.response.status(401).json({ error: 'Invalid or missing API key' });
        return;
      }
      await next();
    });

    context.logger.info(`[ApiKeyGate] Protecting routes via ${header} header`);
  }
}

// ─── Controller ──────────────────────────────────────────────────────

@Controller('/api')
class DemoController extends ControllerBase {
  @Get('/stats')
  stats(@FromServices('RequestCounter') counter: RequestCounter) {
    return this.Ok({
      totalRequests: counter.getCount(),
      uptime: process.uptime(),
    });
  }

  @Get('/data')
  getData() {
    return this.Ok({ items: ['apple', 'banana', 'cherry'] });
  }
}

// ─── Bootstrap ───────────────────────────────────────────────────────

async function main() {
  const builder = DotpressApplication.createBuilder();
  builder.useHttpAdapter(expressAdapter());

  // Register plugins — order matters for middleware
  builder.use(new RequestTimingPlugin());
  builder.use(new RequestCounterPlugin());
  builder.use(new ApiKeyPlugin({
    validKeys: ['my-secret-key', 'dev-key-123'],
    excludePaths: ['/api/stats'], // stats endpoint is public
  }));

  const app = await builder.build();
  app.mapControllers();

  await app.run(3004);
  console.log(`
    Example 4: Custom Plugins
    ===========================
    Endpoints:
      GET http://localhost:3004/api/stats              (public — no API key needed)
      GET http://localhost:3004/api/data               (protected — needs API key)
      GET http://localhost:3004/api/data               (with header: x-api-key: my-secret-key)

    Try:
      curl http://localhost:3004/api/stats
      curl http://localhost:3004/api/data                          # 401
      curl -H "x-api-key: my-secret-key" http://localhost:3004/api/data  # 200

    Notice the X-Response-Time header in responses.
    Press Ctrl+C to stop.
  `);
}

main();
