import { describe, it, expect } from 'vitest';
import { ClaimsPrincipal, ClaimTypes } from '../claims-principal.js';
import { decodeJwtPayload, payloadToClaims, createPrincipalFromToken, isTokenExpired } from '../jwt.js';
import { getAuthMetadata, Authorize, AllowAnonymous, RequirePermission } from '../decorators.js';

describe('ClaimsPrincipal', () => {
  it('should create an authenticated principal', () => {
    const principal = new ClaimsPrincipal(
      [
        { type: 'sub', value: '123' },
        { type: 'name', value: 'John' },
        { type: 'role', value: 'admin' },
      ],
      'Bearer',
    );

    expect(principal.isAuthenticated).toBe(true);
    expect(principal.authenticationType).toBe('Bearer');
    expect(principal.identity).toBe('123');
    expect(principal.name).toBe('John');
    expect(principal.isInRole('admin')).toBe(true);
    expect(principal.isInRole('user')).toBe(false);
  });

  it('should create anonymous principal', () => {
    const anon = ClaimsPrincipal.anonymous();
    expect(anon.isAuthenticated).toBe(false);
    expect(anon.identity).toBeUndefined();
  });

  it('should find claims', () => {
    const principal = new ClaimsPrincipal([
      { type: 'permission', value: 'read' },
      { type: 'permission', value: 'write' },
    ], 'Bearer');

    expect(principal.findFirst('permission')).toBe('read');
    expect(principal.findAll('permission')).toEqual(['read', 'write']);
    expect(principal.hasClaim('permission', 'read')).toBe(true);
    expect(principal.hasClaim('permission', 'delete')).toBe(false);
  });
});

describe('JWT', () => {
  function createTestToken(payload: Record<string, any>): string {
    const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
    const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
    return `${header}.${body}.fake-signature`;
  }

  it('should decode JWT payload', () => {
    const token = createTestToken({ sub: '123', name: 'John', email: 'john@test.com' });
    const payload = decodeJwtPayload(token);

    expect(payload).not.toBeNull();
    expect(payload!.sub).toBe('123');
    expect(payload!.name).toBe('John');
  });

  it('should detect expired tokens', () => {
    const expired = { exp: Math.floor(Date.now() / 1000) - 3600 };
    const valid = { exp: Math.floor(Date.now() / 1000) + 3600 };

    expect(isTokenExpired(expired)).toBe(true);
    expect(isTokenExpired(valid)).toBe(false);
  });

  it('should convert payload to claims', () => {
    const claims = payloadToClaims({
      sub: '123',
      name: 'John',
      role: ['admin', 'user'],
      permissions: ['read', 'write'],
    });

    expect(claims).toContainEqual({ type: 'sub', value: '123' });
    expect(claims).toContainEqual({ type: 'role', value: 'admin' });
    expect(claims).toContainEqual({ type: 'role', value: 'user' });
    expect(claims).toContainEqual({ type: 'permission', value: 'read' });
  });

  it('should create principal from valid token', () => {
    const token = createTestToken({
      sub: '123',
      name: 'John',
      role: 'admin',
      exp: Math.floor(Date.now() / 1000) + 3600,
    });

    const principal = createPrincipalFromToken(token);
    expect(principal.isAuthenticated).toBe(true);
    expect(principal.identity).toBe('123');
    expect(principal.isInRole('admin')).toBe(true);
  });

  it('should return anonymous for expired token', () => {
    const token = createTestToken({
      sub: '123',
      exp: Math.floor(Date.now() / 1000) - 3600,
    });

    const principal = createPrincipalFromToken(token);
    expect(principal.isAuthenticated).toBe(false);
  });
});

describe('Auth decorators', () => {
  it('should detect @Authorize on class', () => {
    @Authorize()
    class TestController {
      doSomething() {}
    }

    const instance = new TestController();
    const meta = getAuthMetadata(instance, 'doSomething');
    expect(meta.requiresAuth).toBe(true);
  });

  it('should detect @AllowAnonymous overriding class @Authorize', () => {
    @Authorize()
    class TestController {
      @AllowAnonymous()
      publicAction() {}
    }

    const instance = new TestController();
    const meta = getAuthMetadata(instance, 'publicAction');
    expect(meta.requiresAuth).toBe(false);
    expect(meta.isAnonymous).toBe(true);
  });

  it('should detect roles', () => {
    @Authorize('admin')
    class TestController {
      doSomething() {}
    }

    const instance = new TestController();
    const meta = getAuthMetadata(instance, 'doSomething');
    expect(meta.requiresAuth).toBe(true);
    expect(meta.roles).toContain('admin');
  });

  it('should detect permissions', () => {
    class TestController {
      @RequirePermission('users:read', 'users:write')
      doSomething() {}
    }

    const instance = new TestController();
    const meta = getAuthMetadata(instance, 'doSomething');
    expect(meta.permissions).toEqual(['users:read', 'users:write']);
  });
});
