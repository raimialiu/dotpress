import type { IServiceProvider } from './service-provider.interface.js';

export interface IServiceScope {
  readonly serviceProvider: IServiceProvider;
  dispose(): void;
}
