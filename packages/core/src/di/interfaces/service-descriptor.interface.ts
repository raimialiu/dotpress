import { ServiceLifetime } from '../service-lifetime.js';
import type { IServiceProvider } from './service-provider.interface.js';

export type ServiceKey = string | symbol;

export type ServiceImplementation<T = any> =
  | (new (...args: any[]) => T)
  | ((provider: IServiceProvider) => T);

export interface ServiceDescriptor<T = any> {
  serviceKey: ServiceKey;
  lifetime: ServiceLifetime;
  implementation: ServiceImplementation<T>;
}
