import type { IServiceScope } from './service-scope.interface.js';
import type { InjectionToken } from '../injection-token.js';

export interface IServiceProvider {
  getService<T>(key: string | symbol | InjectionToken<T>): T | undefined;
  getRequiredService<T>(key: string | symbol | InjectionToken<T>): T;
  getServices<T>(key: string | symbol | InjectionToken<T>): T[];
  createScope(): IServiceScope;
}
