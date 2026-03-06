import type { IHttpContext } from '@dotpress/core';
import { getAuthMetadata } from '../decorators.js';
import type { ClaimsPrincipal } from '../claims-principal.js';

const AUTH_USER_KEY = 'auth:user';

export interface AuthorizeFilterContext {
  httpContext: IHttpContext;
  controller: any;
  actionName: string;
  result?: { statusCode: number; body?: any };
}

export function setUser(ctx: IHttpContext, user: ClaimsPrincipal): void {
  ctx.items.set(AUTH_USER_KEY, user);
}

export function getUser(ctx: IHttpContext): ClaimsPrincipal | undefined {
  return ctx.items.get(AUTH_USER_KEY) as ClaimsPrincipal | undefined;
}

export async function authorizeFilter(context: AuthorizeFilterContext): Promise<boolean> {
  const { httpContext, controller, actionName } = context;
  const meta = getAuthMetadata(controller, actionName);

  if (!meta.requiresAuth) return true;

  const user = getUser(httpContext);

  if (!user || !user.isAuthenticated) {
    context.result = { statusCode: 401, body: { error: 'Unauthorized' } };
    return false;
  }

  // Check roles
  if (meta.roles.length > 0) {
    const hasRole = meta.roles.some((role) => user.isInRole(role));
    if (!hasRole) {
      context.result = { statusCode: 403, body: { error: 'Forbidden', message: 'Insufficient role' } };
      return false;
    }
  }

  // Check permissions
  if (meta.permissions.length > 0) {
    const hasPermission = meta.permissions.every((perm) => user.hasClaim('permission', perm));
    if (!hasPermission) {
      context.result = { statusCode: 403, body: { error: 'Forbidden', message: 'Insufficient permissions' } };
      return false;
    }
  }

  return true;
}
