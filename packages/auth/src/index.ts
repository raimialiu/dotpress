// Claims
export { ClaimsPrincipal, ClaimTypes, type Claim } from './claims-principal.js';

// JWT
export { decodeJwtPayload, isTokenExpired, payloadToClaims, createPrincipalFromToken, type JwtPayload } from './jwt.js';

// Decorators
export { Authorize, AllowAnonymous, RequirePermission, getAuthMetadata } from './decorators.js';

// Filters
export { authorizeFilter, setUser, getUser, type AuthorizeFilterContext } from './filters/authorize.filter.js';

// Plugin
export { AuthPlugin, auth, type AuthPluginOptions } from './auth.plugin.js';
