import type { IServiceProvider } from './service-provider.interface.js';
import type { InjectionToken } from '../injection-token.js';
import type { ServiceImplementation } from './service-descriptor.interface.js';

export interface IServiceCollection {
  addSingleton<T>(key: string | symbol | InjectionToken<T>, implementation: ServiceImplementation<T>): this;
  addScoped<T>(key: string | symbol | InjectionToken<T>, implementation: ServiceImplementation<T>): this;
  addTransient<T>(key: string | symbol | InjectionToken<T>, implementation: ServiceImplementation<T>): this;
  has(key: string | symbol | InjectionToken<any>): boolean;
  buildServiceProvider(): IServiceProvider;
}
