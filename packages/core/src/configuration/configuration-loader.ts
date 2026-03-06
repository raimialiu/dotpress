import type { IConfiguration } from './configuration.interface.js';

export class Configuration implements IConfiguration {
  constructor(private readonly data: Record<string, unknown>) {}

  get<T = string>(key: string): T {
    const value = this.resolve(key);
    if (value === undefined) {
      throw new Error(`Configuration key '${key}' not found`);
    }
    return value as T;
  }

  getOrDefault<T>(key: string, defaultValue: T): T {
    const value = this.resolve(key);
    return value !== undefined ? (value as T) : defaultValue;
  }

  getSection(key: string): IConfiguration {
    const section = this.resolve(key);
    if (section && typeof section === 'object' && !Array.isArray(section)) {
      return new Configuration(section as Record<string, unknown>);
    }
    return new Configuration({});
  }

  has(key: string): boolean {
    return this.resolve(key) !== undefined;
  }

  private resolve(key: string): unknown {
    const parts = key.split('.');
    let current: unknown = this.data;
    for (const part of parts) {
      if (current === null || current === undefined || typeof current !== 'object') {
        return undefined;
      }
      current = (current as Record<string, unknown>)[part];
    }
    return current;
  }
}
