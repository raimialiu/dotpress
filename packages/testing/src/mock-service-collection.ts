import type { IServiceCollection, IServiceProvider, InjectionToken, ServiceImplementation } from '@dotpress/core';
import { ServiceCollection } from '@dotpress/core';

export class MockServiceCollection implements IServiceCollection {
  private inner = new ServiceCollection();
  private mocks: Map<string, any> = new Map();

  addSingleton<T>(key: string | symbol | InjectionToken<T>, implementation: ServiceImplementation<T>): this {
    this.inner.addSingleton(key, implementation);
    return this;
  }

  addScoped<T>(key: string | symbol | InjectionToken<T>, implementation: ServiceImplementation<T>): this {
    this.inner.addScoped(key, implementation);
    return this;
  }

  addTransient<T>(key: string | symbol | InjectionToken<T>, implementation: ServiceImplementation<T>): this {
    this.inner.addTransient(key, implementation);
    return this;
  }

  has(key: string | symbol | InjectionToken<any>): boolean {
    return this.inner.has(key);
  }

  mock<T>(key: string | symbol | InjectionToken<T>, value: T): this {
    const normalizedKey = typeof key === 'object' && 'description' in key ? key.toString() : String(key);
    this.mocks.set(normalizedKey, value);
    this.inner.addSingleton(key, () => value as any);
    return this;
  }

  buildServiceProvider(): IServiceProvider {
    return this.inner.buildServiceProvider();
  }
}
