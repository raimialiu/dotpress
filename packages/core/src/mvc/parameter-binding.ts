import 'reflect-metadata';
import type { IHttpContext } from '../http/interfaces/http-context.interface.js';
import {
  getParameterBindings,
  getParameterNames,
  convertToType,
  type ParameterBinding,
} from '../decorators/binding.decorators.js';
import { INJECT_METADATA } from '../constants/symbols.js';
import type { InjectionToken } from '../di/injection-token.js';

export function resolveParameters(
  target: Object,
  methodName: string,
  method: Function,
  ctx: IHttpContext,
): unknown[] {
  // Look on both instance and prototype for bindings
  const proto = Object.getPrototypeOf(target);
  const bindings = getParameterBindings(target, methodName).length > 0
    ? getParameterBindings(target, methodName)
    : getParameterBindings(proto, methodName);
  const paramNames = getParameterNames(method);
  const paramTypes: any[] = (Reflect.getMetadata('design:paramtypes', target, methodName)
    ?? Reflect.getMetadata('design:paramtypes', proto, methodName)
    ?? []);
  const paramCount = method.length;

  const args: unknown[] = new Array(paramCount);

  // First, apply explicit bindings
  for (const binding of bindings) {
    args[binding.index] = resolveBinding(binding, paramNames[binding.index], paramTypes[binding.index], ctx);
  }

  // Fill unbound parameters by inferring from param names
  for (let i = 0; i < paramCount; i++) {
    if (args[i] !== undefined) continue;

    const name = paramNames[i];
    if (!name) continue;

    // Check route params first
    if (ctx.request.params[name] !== undefined) {
      args[i] = convertToType(ctx.request.params[name], paramTypes[i]);
    }
    // Then query params
    else if (ctx.request.query[name] !== undefined) {
      const val = ctx.request.query[name];
      args[i] = typeof val === 'string' ? convertToType(val, paramTypes[i]) : val;
    }
  }

  return args;
}

function resolveBinding(
  binding: ParameterBinding,
  paramName: string | undefined,
  paramType: any,
  ctx: IHttpContext,
): unknown {
  switch (binding.source) {
    case 'body':
      return ctx.request.body;

    case 'route': {
      const name = binding.name ?? paramName ?? '';
      const value = ctx.request.params[name];
      return value !== undefined ? convertToType(value, paramType) : undefined;
    }

    case 'query': {
      const name = binding.name ?? paramName ?? '';
      const value = ctx.request.query[name];
      if (value === undefined) return undefined;
      return typeof value === 'string' ? convertToType(value, paramType) : value;
    }

    case 'header': {
      const name = binding.name ?? '';
      return ctx.request.header(name);
    }

    case 'services': {
      const token = binding.token;
      if (token) {
        return ctx.services.getRequiredService(token as string);
      }
      return ctx.services;
    }
  }
}

export function createInstanceWithDI<T>(
  constructor: new (...args: any[]) => T,
  ctx: IHttpContext,
): T {
  const paramTypes: any[] = Reflect.getMetadata('design:paramtypes', constructor) ?? [];
  const injectTokens: Record<number, string | symbol | InjectionToken<any>> =
    Reflect.getOwnMetadata(INJECT_METADATA, constructor) ?? {};

  // Determine the number of constructor parameters
  const paramCount = Math.max(
    constructor.length,
    paramTypes.length,
    ...Object.keys(injectTokens).map(Number).map((n) => n + 1),
  );

  const args: unknown[] = [];
  for (let index = 0; index < paramCount; index++) {
    // Check for @Inject token
    const token = injectTokens[index];
    if (token) {
      args.push(ctx.services.getRequiredService(token as string));
      continue;
    }

    // Try to resolve by class name from paramTypes
    const type = paramTypes[index];
    if (type && type.name) {
      const service = ctx.services.getService(type.name);
      if (service !== undefined) {
        args.push(service);
        continue;
      }
    }

    args.push(undefined);
  }

  return new constructor(...args);
}
