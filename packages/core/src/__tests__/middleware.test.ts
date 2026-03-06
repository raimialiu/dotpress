import { describe, it, expect } from 'vitest';
import { MiddlewarePipeline } from '../middleware/middleware-pipeline.js';
import type { IHttpContext } from '../http/interfaces/http-context.interface.js';

function createMockContext(): IHttpContext {
  return {
    request: {} as any,
    response: {} as any,
    services: {} as any,
    items: new Map(),
  };
}

describe('MiddlewarePipeline', () => {
  it('should execute middlewares in order', async () => {
    const order: number[] = [];
    const pipeline = new MiddlewarePipeline();

    pipeline.use(async (_ctx, next) => {
      order.push(1);
      await next();
      order.push(4);
    });
    pipeline.use(async (_ctx, next) => {
      order.push(2);
      await next();
      order.push(3);
    });

    const handler = pipeline.build();
    await handler(createMockContext());

    expect(order).toEqual([1, 2, 3, 4]);
  });

  it('should allow short-circuiting', async () => {
    const order: number[] = [];
    const pipeline = new MiddlewarePipeline();

    pipeline.use(async (_ctx, _next) => {
      order.push(1);
      // Not calling next — short circuits
    });
    pipeline.use(async (_ctx, next) => {
      order.push(2);
      await next();
    });

    const handler = pipeline.build();
    await handler(createMockContext());

    expect(order).toEqual([1]);
  });
});
