/**
 * Example 7: Authentication & Authorization
 *
 * Shows how to use @dotpress/auth with JWT-based authentication:
 *  - auth() plugin auto-parses Bearer tokens
 *  - @Authorize decorator protects controllers/routes
 *  - @AllowAnonymous opens specific routes
 *  - ClaimsPrincipal provides user identity, roles, claims
 *
 * NOTE: This example uses a fake JWT (base64-encoded payload) for
 * demonstration. In production, use a proper JWT library (jsonwebtoken, jose).
 */
import 'reflect-metadata';
import {
  DotpressApplication,
  Controller,
  ControllerBase,
  Get,
  Post,
  FromBody,
} from '@dotpress/core';
import { expressAdapter } from '@dotpress/adapter-express';
import {
  auth,
  Authorize,
  AllowAnonymous,
  getUser,
  ClaimTypes,
} from '@dotpress/auth';

// ─── Fake JWT helper (for demo only) ────────────────────────────────

function createFakeJwt(payload: Record<string, any>): string {
  const header = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify({
    ...payload,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 3600, // 1 hour
  })).toString('base64url');
  return `${header}.${body}.fakesig`;
}

// ─── Controller ──────────────────────────────────────────────────────

@Controller('/api')
class AuthDemoController extends ControllerBase {
  // Public endpoint — generates tokens for testing
  @Get('/token')
  @AllowAnonymous()
  getTokens() {
    return this.Ok({
      instructions: 'Use these tokens in the Authorization header: Bearer <token>',
      tokens: {
        regularUser: createFakeJwt({
          sub: 'user-1',
          name: 'Alice',
          email: 'alice@example.com',
          role: 'user',
        }),
        adminUser: createFakeJwt({
          sub: 'admin-1',
          name: 'Bob Admin',
          email: 'bob@example.com',
          role: 'admin',
        }),
      },
    });
  }

  // Public — no auth required
  @Get('/public')
  @AllowAnonymous()
  publicEndpoint() {
    return this.Ok({ message: 'This is public — no token needed' });
  }

  // Requires any authenticated user
  @Get('/profile')
  @Authorize()
  getProfile() {
    const user = getUser(this.HttpContext);
    if (!user || !user.isAuthenticated) {
      return this.Unauthorized('Not authenticated');
    }

    return this.Ok({
      id: user.findFirst(ClaimTypes.Sub),
      name: user.findFirst(ClaimTypes.Name),
      email: user.findFirst(ClaimTypes.Email),
      roles: user.findAll(ClaimTypes.Role),
      isAuthenticated: user.isAuthenticated,
      allClaims: user.claims.map((c) => ({ type: c.type, value: c.value })),
    });
  }

  // Requires 'admin' role
  @Get('/admin')
  @Authorize('admin')
  adminOnly() {
    const user = getUser(this.HttpContext);
    return this.Ok({
      message: `Welcome, admin ${user?.findFirst(ClaimTypes.Name)}!`,
      secret: 'The launch codes are 12345.',
    });
  }

  // Shows claims-based logic in the handler
  @Get('/dashboard')
  @Authorize()
  dashboard() {
    const user = getUser(this.HttpContext);
    if (!user) return this.Unauthorized();

    const isAdmin = user.isInRole('admin');
    return this.Ok({
      user: user.findFirst(ClaimTypes.Name),
      role: user.findAll(ClaimTypes.Role),
      dashboard: isAdmin ? 'admin-dashboard' : 'user-dashboard',
      features: isAdmin
        ? ['users', 'settings', 'analytics', 'billing']
        : ['profile', 'settings'],
    });
  }
}

// ─── Bootstrap ───────────────────────────────────────────────────────

async function main() {
  const builder = DotpressApplication.createBuilder();
  builder.useHttpAdapter(expressAdapter());
  builder.use(auth({ scheme: 'bearer' }));

  const app = await builder.build();
  app.mapControllers();

  await app.run(3007);
  console.log(`
    Example 7: Authentication & Authorization
    ============================================
    Endpoints:
      GET http://localhost:3007/api/token       (get test tokens)
      GET http://localhost:3007/api/public       (no auth needed)
      GET http://localhost:3007/api/profile      (any authenticated user)
      GET http://localhost:3007/api/admin        (admin role only)
      GET http://localhost:3007/api/dashboard    (any user — content varies by role)

    Steps:
      1. GET /api/token to get test JWT tokens
      2. Use the token:  curl -H "Authorization: Bearer <token>" http://localhost:3007/api/profile

    Press Ctrl+C to stop.
  `);
}

main();
