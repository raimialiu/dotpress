import 'reflect-metadata';
import { INJECT_METADATA } from '../constants/symbols.js';
import type { InjectionToken } from '../di/injection-token.js';

export function Inject(token: string | symbol | InjectionToken<any>): ParameterDecorator {
  return (target: Object, _propertyKey: string | symbol | undefined, parameterIndex: number) => {
    const existing: Record<number, string | symbol | InjectionToken<any>> =
      Reflect.getOwnMetadata(INJECT_METADATA, target) ?? {};
    existing[parameterIndex] = token;
    Reflect.defineMetadata(INJECT_METADATA, existing, target);
  };
}
