import { ServiceLifetime } from './service-lifetime.js';
import { InjectionToken } from './injection-token.js';
import type { IServiceCollection } from './interfaces/service-collection.interface.js';
import type { IServiceProvider } from './interfaces/service-provider.interface.js';
import type { ServiceDescriptor, ServiceImplementation, ServiceKey } from './interfaces/service-descriptor.interface.js';
import { ServiceProvider } from './service-provider.js';

function normalizeKey(key: string | symbol | InjectionToken<any>): ServiceKey {
  if (key instanceof InjectionToken) return key.toString();
  return key;
}

export class ServiceCollection implements IServiceCollection {
  private descriptors: Map<ServiceKey, ServiceDescriptor> = new Map();

  addSingleton<T>(
    key: string | symbol | InjectionToken<T>,
    implementation: ServiceImplementation<T>,
  ): this {
    const serviceKey = normalizeKey(key);
    this.descriptors.set(serviceKey, {
      serviceKey,
      lifetime: ServiceLifetime.Singleton,
      implementation,
    });
    return this;
  }

  addScoped<T>(
    key: string | symbol | InjectionToken<T>,
    implementation: ServiceImplementation<T>,
  ): this {
    const serviceKey = normalizeKey(key);
    this.descriptors.set(serviceKey, {
      serviceKey,
      lifetime: ServiceLifetime.Scoped,
      implementation,
    });
    return this;
  }

  addTransient<T>(
    key: string | symbol | InjectionToken<T>,
    implementation: ServiceImplementation<T>,
  ): this {
    const serviceKey = normalizeKey(key);
    this.descriptors.set(serviceKey, {
      serviceKey,
      lifetime: ServiceLifetime.Transient,
      implementation,
    });
    return this;
  }

  has(key: string | symbol | InjectionToken<any>): boolean {
    return this.descriptors.has(normalizeKey(key));
  }

  buildServiceProvider(): IServiceProvider {
    return new ServiceProvider(new Map(this.descriptors));
  }

  getDescriptors(): Map<ServiceKey, ServiceDescriptor> {
    return new Map(this.descriptors);
  }
}
