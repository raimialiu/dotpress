import { describe, it, expect } from 'vitest';
import { ServiceCollection } from '../di/service-collection.js';
import { InjectionToken } from '../di/injection-token.js';

describe('ServiceCollection & ServiceProvider', () => {
  it('should register and resolve a singleton', () => {
    const sc = new ServiceCollection();
    let callCount = 0;
    sc.addSingleton('Counter', () => {
      callCount++;
      return { count: callCount };
    });

    const sp = sc.buildServiceProvider();
    const a = sp.getRequiredService<{ count: number }>('Counter');
    const b = sp.getRequiredService<{ count: number }>('Counter');

    expect(a).toBe(b);
    expect(a.count).toBe(1);
    expect(callCount).toBe(1);
  });

  it('should register and resolve a transient', () => {
    const sc = new ServiceCollection();
    let callCount = 0;
    sc.addTransient('Counter', () => {
      callCount++;
      return { count: callCount };
    });

    const sp = sc.buildServiceProvider();
    const a = sp.getRequiredService<{ count: number }>('Counter');
    const b = sp.getRequiredService<{ count: number }>('Counter');

    expect(a).not.toBe(b);
    expect(a.count).toBe(1);
    expect(b.count).toBe(2);
  });

  it('should throw when resolving scoped from root provider', () => {
    const sc = new ServiceCollection();
    sc.addScoped('MySvc', () => ({ value: 1 }));
    const sp = sc.buildServiceProvider();

    expect(() => sp.getRequiredService('MySvc')).toThrow('scoped');
  });

  it('should resolve scoped within a scope', () => {
    const sc = new ServiceCollection();
    let count = 0;
    sc.addScoped('MySvc', () => ({ id: ++count }));
    const sp = sc.buildServiceProvider();

    const scope = sp.createScope();
    const a = scope.serviceProvider.getRequiredService<{ id: number }>('MySvc');
    const b = scope.serviceProvider.getRequiredService<{ id: number }>('MySvc');
    expect(a).toBe(b);

    const scope2 = sp.createScope();
    const c = scope2.serviceProvider.getRequiredService<{ id: number }>('MySvc');
    expect(c).not.toBe(a);

    scope.dispose();
    scope2.dispose();
  });

  it('should detect circular dependencies', () => {
    const sc = new ServiceCollection();
    sc.addSingleton('A', (provider) => {
      provider.getRequiredService('B');
      return {};
    });
    sc.addSingleton('B', (provider) => {
      provider.getRequiredService('A');
      return {};
    });

    const sp = sc.buildServiceProvider();
    expect(() => sp.getRequiredService('A')).toThrow('Circular');
  });

  it('should return undefined for unregistered services', () => {
    const sc = new ServiceCollection();
    const sp = sc.buildServiceProvider();
    expect(sp.getService('Nope')).toBeUndefined();
  });

  it('should throw for unregistered required services', () => {
    const sc = new ServiceCollection();
    const sp = sc.buildServiceProvider();
    expect(() => sp.getRequiredService('Nope')).toThrow('not registered');
  });

  it('should support InjectionToken<T>', () => {
    const TOKEN = new InjectionToken<{ value: number }>('TestToken');
    const sc = new ServiceCollection();
    sc.addSingleton(TOKEN, () => ({ value: 42 }));
    const sp = sc.buildServiceProvider();

    const result = sp.getRequiredService(TOKEN);
    expect(result.value).toBe(42);
  });

  it('should share singletons across scopes', () => {
    const sc = new ServiceCollection();
    sc.addSingleton('Shared', () => ({ id: Math.random() }));
    const sp = sc.buildServiceProvider();

    const fromRoot = sp.getRequiredService<{ id: number }>('Shared');
    const scope = sp.createScope();
    const fromScope = scope.serviceProvider.getRequiredService<{ id: number }>('Shared');

    expect(fromRoot).toBe(fromScope);
    scope.dispose();
  });

  it('should call dispose on scoped instances', () => {
    const sc = new ServiceCollection();
    let disposed = false;
    sc.addScoped('Disposable', () => ({
      dispose() { disposed = true; },
    }));

    const sp = sc.buildServiceProvider();
    const scope = sp.createScope();
    scope.serviceProvider.getRequiredService('Disposable');
    expect(disposed).toBe(false);
    scope.dispose();
    expect(disposed).toBe(true);
  });

  it('should check has()', () => {
    const sc = new ServiceCollection();
    sc.addSingleton('A', () => ({}));
    expect(sc.has('A')).toBe(true);
    expect(sc.has('B')).toBe(false);
  });
});
