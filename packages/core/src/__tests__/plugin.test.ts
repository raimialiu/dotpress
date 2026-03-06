import { describe, it, expect, vi } from 'vitest';
import { PluginManager } from '../plugin/plugin-manager.js';
import { ConsoleLogger } from '../logging/console-logger.js';
import { LogLevel } from '../logging/logger.interface.js';
import type { IDotpressPlugin } from '../plugin/plugin.interface.js';

const silentLogger = new ConsoleLogger('Test', LogLevel.None);

function createPlugin(name: string, deps?: string[], hooks?: Partial<IDotpressPlugin>): IDotpressPlugin {
  return {
    name,
    version: '1.0.0',
    dependencies: deps,
    onRegister: hooks?.onRegister ?? vi.fn(),
    onBuild: hooks?.onBuild,
    onStart: hooks?.onStart,
    onStop: hooks?.onStop,
  };
}

describe('PluginManager', () => {
  it('should register and call onRegister in order', async () => {
    const order: string[] = [];
    const pm = new PluginManager(silentLogger);

    pm.add(createPlugin('A', undefined, {
      onRegister: async () => { order.push('A'); },
    }));
    pm.add(createPlugin('B', undefined, {
      onRegister: async () => { order.push('B'); },
    }));

    await pm.register({
      services: {} as any,
      configuration: {} as any,
      logger: silentLogger,
    });

    expect(order).toEqual(['A', 'B']);
  });

  it('should resolve dependencies and call in correct order', async () => {
    const order: string[] = [];
    const pm = new PluginManager(silentLogger);

    pm.add(createPlugin('B', ['A'], {
      onRegister: async () => { order.push('B'); },
    }));
    pm.add(createPlugin('A', undefined, {
      onRegister: async () => { order.push('A'); },
    }));

    await pm.register({
      services: {} as any,
      configuration: {} as any,
      logger: silentLogger,
    });

    expect(order).toEqual(['A', 'B']);
  });

  it('should throw on circular dependencies', () => {
    const pm = new PluginManager(silentLogger);
    pm.add(createPlugin('A', ['B']));
    pm.add(createPlugin('B', ['A']));

    expect(pm.register({
      services: {} as any,
      configuration: {} as any,
      logger: silentLogger,
    })).rejects.toThrow('Circular');
  });

  it('should throw on missing dependencies', () => {
    const pm = new PluginManager(silentLogger);
    pm.add(createPlugin('A', ['B']));

    expect(pm.register({
      services: {} as any,
      configuration: {} as any,
      logger: silentLogger,
    })).rejects.toThrow('not registered');
  });

  it('should throw on duplicate plugin names', () => {
    const pm = new PluginManager(silentLogger);
    pm.add(createPlugin('A'));
    expect(() => pm.add(createPlugin('A'))).toThrow('already registered');
  });
});
