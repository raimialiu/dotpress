import type { IDotpressPlugin, PluginRegistrationContext, PluginBuildContext } from '@dotpress/core';
import { ClaimsPrincipal } from './claims-principal.js';
import { createPrincipalFromToken } from './jwt.js';
import { setUser } from './filters/authorize.filter.js';

export interface AuthPluginOptions {
  scheme?: 'bearer';
  headerName?: string;
}

export class AuthPlugin implements IDotpressPlugin {
  readonly name = '@dotpress/auth';
  readonly version = '0.1.0';

  constructor(private options: AuthPluginOptions = {}) {}

  onRegister(_context: PluginRegistrationContext): void {
    // No DI registrations needed for basic auth
  }

  onBuild(context: PluginBuildContext): void {
    const headerName = this.options.headerName || 'authorization';
    const scheme = this.options.scheme || 'bearer';

    // Add authentication middleware to the adapter
    context.adapter.use(async (ctx, next) => {
      const authHeader = ctx.request.header(headerName);
      let user = ClaimsPrincipal.anonymous();

      if (authHeader) {
        const prefix = `${scheme} `;
        if (authHeader.toLowerCase().startsWith(prefix.toLowerCase())) {
          const token = authHeader.slice(prefix.length);
          user = createPrincipalFromToken(token);
        }
      }

      setUser(ctx, user);
      await next();
    });
  }
}

export function auth(options?: AuthPluginOptions): AuthPlugin {
  return new AuthPlugin(options);
}
