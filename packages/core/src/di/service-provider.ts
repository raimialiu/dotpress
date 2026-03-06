import { ServiceLifetime } from './service-lifetime.js';
import { InjectionToken } from './injection-token.js';
import type { IServiceProvider } from './interfaces/service-provider.interface.js';
import type { IServiceScope } from './interfaces/service-scope.interface.js';
import type { ServiceDescriptor, ServiceKey } from './interfaces/service-descriptor.interface.js';
import { ServiceScope } from './service-scope.js';

function normalizeKey(key: string | symbol | InjectionToken<any>): ServiceKey {
  if (key instanceof InjectionToken) return key.toString();
  return key;
}

export class ServiceProvider implements IServiceProvider {
  private singletonInstances: Map<ServiceKey, any> = new Map();
  private resolutionStack: Set<ServiceKey> = new Set();

  constructor(protected readonly descriptors: Map<ServiceKey, ServiceDescriptor>) {}

  getService<T>(key: string | symbol | InjectionToken<T>): T | undefined {
    const serviceKey = normalizeKey(key);

    if (this.resolutionStack.has(serviceKey)) {
      throw new Error(`Circular dependency detected: ${String(serviceKey)}`);
    }

    const descriptor = this.descriptors.get(serviceKey);
    if (!descriptor) return undefined;

    this.resolutionStack.add(serviceKey);
    try {
      return this.resolveService(descriptor) as T;
    } finally {
      this.resolutionStack.delete(serviceKey);
    }
  }

  getRequiredService<T>(key: string | symbol | InjectionToken<T>): T {
    const service = this.getService<T>(key);
    if (service === undefined) {
      throw new Error(`Service '${String(key instanceof InjectionToken ? key.toString() : key)}' is not registered`);
    }
    return service;
  }

  getServices<T>(key: string | symbol | InjectionToken<T>): T[] {
    const service = this.getService<T>(key);
    return service !== undefined ? [service] : [];
  }

  createScope(): IServiceScope {
    return new ServiceScope(this.descriptors, this.singletonInstances);
  }

  private resolveService(descriptor: ServiceDescriptor): any {
    switch (descriptor.lifetime) {
      case ServiceLifetime.Singleton:
        return this.resolveSingleton(descriptor);
      case ServiceLifetime.Scoped:
        throw new Error(
          `Cannot resolve scoped service '${String(descriptor.serviceKey)}' from root provider. Use createScope() instead.`,
        );
      case ServiceLifetime.Transient:
        return this.createInstance(descriptor);
      default:
        throw new Error(`Unknown service lifetime: ${descriptor.lifetime}`);
    }
  }

  private resolveSingleton(descriptor: ServiceDescriptor): any {
    if (this.singletonInstances.has(descriptor.serviceKey)) {
      return this.singletonInstances.get(descriptor.serviceKey);
    }
    const instance = this.createInstance(descriptor);
    this.singletonInstances.set(descriptor.serviceKey, instance);
    return instance;
  }

  protected createInstance(descriptor: ServiceDescriptor): any {
    const impl = descriptor.implementation;
    if (typeof impl === 'function' && impl.prototype === undefined) {
      return (impl as Function)(this);
    }
    return new (impl as new (...args: any[]) => any)();
  }
}
