import { describe, it, expect } from 'vitest';
import { Router } from '../routing/router.js';

const noop = async () => {};

describe('Router', () => {
  it('should match static routes', () => {
    const router = new Router();
    router.add({ method: 'GET', path: '/hello', handler: noop });

    const match = router.match('GET', '/hello');
    expect(match).toBeDefined();
    expect(match!.params).toEqual({});
  });

  it('should match parameterized routes', () => {
    const router = new Router();
    router.add({ method: 'GET', path: '/users/:id', handler: noop });

    const match = router.match('GET', '/users/42');
    expect(match).toBeDefined();
    expect(match!.params).toEqual({ id: '42' });
  });

  it('should match multi-segment params', () => {
    const router = new Router();
    router.add({ method: 'GET', path: '/users/:userId/posts/:postId', handler: noop });

    const match = router.match('GET', '/users/1/posts/99');
    expect(match).toBeDefined();
    expect(match!.params).toEqual({ userId: '1', postId: '99' });
  });

  it('should prefer exact over parameter', () => {
    const router = new Router();
    const exactHandler = async () => {};
    const paramHandler = async () => {};
    router.add({ method: 'GET', path: '/users/me', handler: exactHandler });
    router.add({ method: 'GET', path: '/users/:id', handler: paramHandler });

    const match = router.match('GET', '/users/me');
    expect(match!.route.handler).toBe(exactHandler);

    const match2 = router.match('GET', '/users/42');
    expect(match2!.route.handler).toBe(paramHandler);
  });

  it('should return undefined for unmatched routes', () => {
    const router = new Router();
    router.add({ method: 'GET', path: '/hello', handler: noop });

    expect(router.match('GET', '/world')).toBeUndefined();
    expect(router.match('POST', '/hello')).toBeUndefined();
  });

  it('should throw on duplicate routes', () => {
    const router = new Router();
    router.add({ method: 'GET', path: '/hello', handler: noop });
    expect(() => router.add({ method: 'GET', path: '/hello', handler: noop })).toThrow('Duplicate');
  });

  it('should be case-insensitive for methods', () => {
    const router = new Router();
    router.add({ method: 'get', path: '/test', handler: noop });

    expect(router.match('GET', '/test')).toBeDefined();
  });
});
