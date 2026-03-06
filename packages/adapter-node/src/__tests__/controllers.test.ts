import 'reflect-metadata';
import { describe, it, expect, afterEach, beforeEach } from 'vitest';
import {
  DotpressApplication,
  ControllerBase,
  Controller,
  Get,
  Post,
  Delete,
  FromBody,
  FromRoute,
  FromQuery,
  Inject,
  Injectable,
  UseFilter,
  FilterOrder,
  ControllerRegistry,
  ErrorOr,
  AppError,
  type IActionResult,
  type IAsyncActionFilter,
  type ActionExecutingContext,
  type ActionExecutedContext,
  BadRequestResult,
} from '@dotpress/core';
import { nodeAdapter } from '../node-adapter.js';
import http from 'node:http';

function request(
  url: string,
  options: { method?: string; body?: unknown } = {},
): Promise<{ status: number; body: any }> {
  return new Promise((resolve, reject) => {
    const data = options.body ? JSON.stringify(options.body) : undefined;
    const req = http.request(
      url,
      {
        method: options.method ?? 'GET',
        headers: data
          ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) }
          : {},
      },
      (res) => {
        let responseData = '';
        res.on('data', (chunk) => (responseData += chunk));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode!, body: JSON.parse(responseData) });
          } catch {
            resolve({ status: res.statusCode!, body: responseData });
          }
        });
      },
    );
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

// === Test Services ===

class GreetingService {
  greet(name: string): string {
    return `Hello, ${name}!`;
  }
}

// === Test Filters ===

class TimingFilter implements IAsyncActionFilter {
  async onActionExecutionAsync(
    context: ActionExecutingContext,
    next: () => Promise<ActionExecutedContext>,
  ): Promise<void> {
    context.httpContext.items.set('timing_start', Date.now());
    const result = await next();
    const duration = Date.now() - (context.httpContext.items.get('timing_start') as number);
    context.httpContext.response.header('X-Duration-Ms', String(duration));
  }
}

// === Test Controllers ===

@Controller('/api/users')
class UsersController extends ControllerBase {
  constructor(@Inject('GreetingService') private greetingService: GreetingService) {
    super();
  }

  @Get('')
  list() {
    return this.Ok([{ id: 1, name: 'Alice' }, { id: 2, name: 'Bob' }]);
  }

  @Get('/:id')
  getById(@FromRoute('id') id: string) {
    if (id === '999') return this.NotFound('User not found');
    return this.Ok({ id, name: 'Alice' });
  }

  @Post('')
  create(@FromBody() body: { name: string; email: string }) {
    return this.Created({ id: '3', ...body }, '/api/users/3');
  }

  @Delete('/:id')
  remove(@FromRoute('id') id: string) {
    return this.NoContent();
  }

  @Get('/greet/:name')
  greetUser(@FromRoute('name') name: string) {
    const message = this.greetingService.greet(name);
    return this.Ok({ message });
  }

  @Get('/search')
  search(@FromQuery('q') q: string, @FromQuery('page') page: string) {
    return this.Ok({ q, page });
  }
}

@Controller('/api/errors')
class ErrorsController extends ControllerBase {
  @Get('/error-or-success')
  errorOrSuccess() {
    const result = ErrorOr.success({ id: '1', name: 'Test' });
    return this.FromErrorOr(result);
  }

  @Get('/error-or-failure')
  errorOrFailure() {
    const result = ErrorOr.failure<{ id: string }>(
      AppError.notFound('USER_NOT_FOUND', 'User was not found'),
    );
    return this.FromErrorOr(result);
  }
}

@Controller('/api/filtered')
@UseFilter(TimingFilter, FilterOrder.Action)
class FilteredController extends ControllerBase {
  @Get('/hello')
  hello() {
    return this.Ok({ message: 'filtered hello' });
  }
}

describe('Phase 2: Controllers with MVC', () => {
  let app: DotpressApplication | null = null;
  let baseUrl: string;

  beforeEach(() => {
    ControllerRegistry.clear();
    // Re-register controllers (clear wipes them)
    ControllerRegistry.register(UsersController);
    ControllerRegistry.register(ErrorsController);
    ControllerRegistry.register(FilteredController);
  });

  afterEach(async () => {
    if (app) {
      await app.stop();
      app = null;
    }
  });

  async function startApp(): Promise<void> {
    const builder = DotpressApplication.createBuilder();
    builder.useHttpAdapter(nodeAdapter());
    builder.services.addScoped('GreetingService', () => new GreetingService());

    app = await builder.build();
    app.mapControllers();
    await app.run(0);

    const server = (app as any).adapter.getUnderlyingServer() as http.Server;
    const address = server.address() as { port: number };
    baseUrl = `http://127.0.0.1:${address.port}`;
  }

  it('should list users via GET /api/users', async () => {
    await startApp();
    const res = await request(`${baseUrl}/api/users`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true, data: [{ id: 1, name: 'Alice' }, { id: 2, name: 'Bob' }] });
  });

  it('should get user by id via GET /api/users/:id', async () => {
    await startApp();
    const res = await request(`${baseUrl}/api/users/42`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true, data: { id: '42', name: 'Alice' } });
  });

  it('should return 404 for unknown user', async () => {
    await startApp();
    const res = await request(`${baseUrl}/api/users/999`);
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ success: false, error: 'NotFound', message: 'User not found' });
  });

  it('should create user via POST /api/users', async () => {
    await startApp();
    const res = await request(`${baseUrl}/api/users`, {
      method: 'POST',
      body: { name: 'Charlie', email: 'charlie@test.com' },
    });
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ success: true, data: { id: '3', name: 'Charlie', email: 'charlie@test.com' } });
  });

  it('should delete user via DELETE /api/users/:id', async () => {
    await startApp();
    const res = await request(`${baseUrl}/api/users/1`, { method: 'DELETE' });
    expect(res.status).toBe(204);
  });

  it('should inject services and use in controller', async () => {
    await startApp();
    const res = await request(`${baseUrl}/api/users/greet/Alice`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true, data: { message: 'Hello, Alice!' } });
  });

  it('should handle query parameters', async () => {
    await startApp();
    const res = await request(`${baseUrl}/api/users/search?q=test&page=2`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true, data: { q: 'test', page: '2' } });
  });

  it('should handle ErrorOr success', async () => {
    await startApp();
    const res = await request(`${baseUrl}/api/errors/error-or-success`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true, data: { id: '1', name: 'Test' } });
  });

  it('should handle ErrorOr failure', async () => {
    await startApp();
    const res = await request(`${baseUrl}/api/errors/error-or-failure`);
    expect(res.status).toBe(404);
  });

  it('should execute filters on controller actions', async () => {
    await startApp();
    const res = await request(`${baseUrl}/api/filtered/hello`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true, data: { message: 'filtered hello' } });
  });
});
