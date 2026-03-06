import { ServiceLifetime } from './service-lifetime.js';
import { InjectionToken } from './injection-token.js';
import type { IServiceProvider } from './interfaces/service-provider.interface.js';
import type { IServiceScope } from './interfaces/service-scope.interface.js';
import type { ServiceDescriptor, ServiceKey } from './interfaces/service-descriptor.interface.js';

function normalizeKey(key: string | symbol | InjectionToken<any>): ServiceKey {
  if (key instanceof InjectionToken) return key.toString();
  return key;
}

class ScopedServiceProvider implements IServiceProvider {
  private resolutionStack: Set<ServiceKey> = new Set();

  constructor(
    private readonly descriptors: Map<ServiceKey, ServiceDescriptor>,
    private readonly singletonInstances: Map<ServiceKey, any>,
    private readonly scopedInstances: Map<ServiceKey, any>,
  ) {}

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
        return this.resolveCached(descriptor, this.singletonInstances);
      case ServiceLifetime.Scoped:
        return this.resolveCached(descriptor, this.scopedInstances);
      case ServiceLifetime.Transient:
        return this.createInstance(descriptor);
      default:
        throw new Error(`Unknown service lifetime: ${descriptor.lifetime}`);
    }
  }

  private resolveCached(descriptor: ServiceDescriptor, cache: Map<ServiceKey, any>): any {
    if (cache.has(descriptor.serviceKey)) {
      return cache.get(descriptor.serviceKey);
    }
    const instance = this.createInstance(descriptor);
    cache.set(descriptor.serviceKey, instance);
    return instance;
  }

  private createInstance(descriptor: ServiceDescriptor): any {
    const impl = descriptor.implementation;
    if (typeof impl === 'function' && impl.prototype === undefined) {
      return (impl as Function)(this);
    }
    return new (impl as new (...args: any[]) => any)();
  }
}

export class ServiceScope implements IServiceScope {
  private scopedInstances: Map<ServiceKey, any> = new Map();
  private scopedProvider: ScopedServiceProvider;
  private disposed = false;

  constructor(
    descriptors: Map<ServiceKey, ServiceDescriptor>,
    singletonInstances: Map<ServiceKey, any>,
  ) {
    this.scopedProvider = new ScopedServiceProvider(
      descriptors,
      singletonInstances,
      this.scopedInstances,
    );
  }

  get serviceProvider(): IServiceProvider {
    if (this.disposed) {
      throw new Error('Cannot access ServiceProvider on disposed scope');
    }
    return this.scopedProvider;
  }

  dispose(): void {
    if (this.disposed) return;

    for (const instance of this.scopedInstances.values()) {
      if (instance && typeof instance.dispose === 'function') {
        instance.dispose();
      }
    }

    this.scopedInstances.clear();
    this.disposed = true;
  }
}
