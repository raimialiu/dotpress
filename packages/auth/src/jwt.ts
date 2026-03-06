import type { Claim } from './claims-principal.js';
import { ClaimsPrincipal } from './claims-principal.js';

export interface JwtPayload {
  sub?: string;
  name?: string;
  email?: string;
  role?: string | string[];
  permissions?: string[];
  iat?: number;
  exp?: number;
  iss?: string;
  aud?: string;
  [key: string]: unknown;
}

export function decodeJwtPayload(token: string): JwtPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf-8'));
    return payload;
  } catch {
    return null;
  }
}

export function isTokenExpired(payload: JwtPayload): boolean {
  if (!payload.exp) return false;
  return Date.now() >= payload.exp * 1000;
}

export function payloadToClaims(payload: JwtPayload): Claim[] {
  const claims: Claim[] = [];

  if (payload.sub) claims.push({ type: 'sub', value: payload.sub });
  if (payload.name) claims.push({ type: 'name', value: payload.name });
  if (payload.email) claims.push({ type: 'email', value: payload.email });
  if (payload.iss) claims.push({ type: 'iss', value: payload.iss });
  if (payload.aud) claims.push({ type: 'aud', value: typeof payload.aud === 'string' ? payload.aud : String(payload.aud) });

  // Roles
  if (payload.role) {
    const roles = Array.isArray(payload.role) ? payload.role : [payload.role];
    for (const role of roles) {
      claims.push({ type: 'role', value: role });
    }
  }

  // Permissions
  if (payload.permissions) {
    for (const perm of payload.permissions) {
      claims.push({ type: 'permission', value: perm });
    }
  }

  return claims;
}

export function createPrincipalFromToken(token: string): ClaimsPrincipal {
  const payload = decodeJwtPayload(token);
  if (!payload) return ClaimsPrincipal.anonymous();
  if (isTokenExpired(payload)) return ClaimsPrincipal.anonymous();

  const claims = payloadToClaims(payload);
  return new ClaimsPrincipal(claims, 'Bearer');
}
