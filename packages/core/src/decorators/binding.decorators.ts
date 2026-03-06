import 'reflect-metadata';
import { PARAM_METADATA } from '../constants/symbols.js';
import type { InjectionToken } from '../di/injection-token.js';

export type BindingSource = 'body' | 'route' | 'query' | 'header' | 'services';

export interface ParameterBinding {
  index: number;
  source: BindingSource;
  name?: string;
  token?: string | symbol | InjectionToken<any>;
}

function createBindingDecorator(source: BindingSource, nameOrToken?: string | symbol | InjectionToken<any>): ParameterDecorator {
  return (target: Object, propertyKey: string | symbol | undefined, parameterIndex: number) => {
    const key = propertyKey ? `${target.constructor.name}.${String(propertyKey)}` : target.constructor.name;
    const bindings: ParameterBinding[] = Reflect.getOwnMetadata(PARAM_METADATA, target, propertyKey!) ?? [];

    const binding: ParameterBinding = { index: parameterIndex, source };

    if (source === 'services') {
      binding.token = nameOrToken;
    } else if (nameOrToken) {
      binding.name = String(nameOrToken);
    }

    bindings.push(binding);
    Reflect.defineMetadata(PARAM_METADATA, bindings, target, propertyKey!);
  };
}

export function FromBody(): ParameterDecorator {
  return createBindingDecorator('body');
}

export function FromRoute(name?: string): ParameterDecorator {
  return createBindingDecorator('route', name);
}

export function FromQuery(name?: string): ParameterDecorator {
  return createBindingDecorator('query', name);
}

export function FromHeader(name: string): ParameterDecorator {
  return createBindingDecorator('header', name);
}

export function FromServices(token?: string | symbol | InjectionToken<any>): ParameterDecorator {
  return createBindingDecorator('services', token);
}

export function getParameterBindings(target: Object, methodName: string): ParameterBinding[] {
  return Reflect.getOwnMetadata(PARAM_METADATA, target, methodName) ?? [];
}

export function getParameterNames(fn: Function): string[] {
  const str = fn.toString();
  const match = str.match(/\(([^)]*)\)/);
  if (!match) return [];
  return match[1]
    .split(',')
    .map((p) => p.trim().replace(/[:=].*/s, '').trim())
    .filter(Boolean);
}

export function convertToType(value: string, targetType?: any): any {
  if (targetType === Number || targetType === 'number') {
    const num = Number(value);
    return isNaN(num) ? value : num;
  }
  if (targetType === Boolean || targetType === 'boolean') {
    return value === 'true' || value === '1';
  }
  return value;
}
