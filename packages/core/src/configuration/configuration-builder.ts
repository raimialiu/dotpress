import { Configuration } from './configuration-loader.js';
import type { IConfiguration } from './configuration.interface.js';

export interface IConfigurationBuilder {
  addYamlFile(path: string, optional?: boolean): this;
  addJsonFile(path: string, optional?: boolean): this;
  addEnvironmentVariables(prefix?: string): this;
  addInMemory(values: Record<string, unknown>): this;
  build(): IConfiguration;
}

export enum ConfigSourceType {
  JSON = 'json',
  YAML = 'yaml',
  ENV = 'env',
  IN_MEMORY = 'memory',
  TOML = 'toml',
  INI = 'ini',
  PROPERTIES = 'properties',
  XML = 'xml',
  CONFIG = 'config'
}

interface ConfigSource {
  type: ConfigSourceType
  path?: string;
  optional?: boolean;
  prefix?: string;
  values?: Record<string, unknown>;
}

export class ConfigurationBuilder implements IConfigurationBuilder {
  private sources: ConfigSource[] = [];

  addYamlFile(path: string, optional = false): this {
    this.sources.push({ type: ConfigSourceType.YAML, path, optional });
    return this;
  }

  addFile(
    options: {
      type: ConfigSourceType
      path: string;
      optional?: boolean;
    }
  ): this {
    this.sources.push({ type: options.type, path: options.path, optional: options.optional });
    return this;
  }

  addJsonFile(path: string, optional = false): this {
    this.sources.push({ type: ConfigSourceType.JSON, path, optional });
    return this;
  }

  addYmlFile(path: string, optional = false): this {
    this.sources.push({ type: ConfigSourceType.YAML, path, optional });
    return this;
  }

  addEnvironmentVariables(prefix?: string): this {
    this.sources.push({ type: ConfigSourceType.ENV, prefix });
    return this;
  }

  addInMemory(values: Record<string, unknown>): this {
    this.sources.push({ type: ConfigSourceType.IN_MEMORY, values });
    return this;
  }

  build(): IConfiguration {
    let data: Record<string, unknown> = {};

    for (const source of this.sources) {
      switch (source.type) {
        case ConfigSourceType.JSON:
          data = deepMerge(data, this.loadJsonFile(source.path!, source.optional));
          break;
        case ConfigSourceType.ENV:
          data = deepMerge(data, this.loadEnvVars(source.prefix));
          break;
        case ConfigSourceType.IN_MEMORY:
          data = deepMerge(data, source.values ?? {});
          break;
        case ConfigSourceType.YAML:
          // YAML support deferred — requires optional dependency
          break;
      }
    }

    // Substitute ${VAR_NAME} patterns with environment variables
    data = substituteEnvVars(data) as Record<string, unknown>;
    return new Configuration(data);
  }

  private loadJsonFile(path: string, optional?: boolean): Record<string, unknown> {
    try {
      const fs = require('fs');
      const content = fs.readFileSync(path, 'utf-8');
      return JSON.parse(content);
    } catch (err: any) {
      if (optional && err.code === 'ENOENT') return {};
      throw err;
    }
  }

  private loadEnvVars(prefix?: string): Record<string, unknown> {
    const result: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(process.env)) {
      if (value === undefined) continue;
      if (prefix && !key.startsWith(prefix)) continue;
      const cleanKey = prefix ? key.slice(prefix.length) : key;
      // Convert DOTPRESS__DB__HOST to db.host
      const path = cleanKey.toLowerCase().replace(/__/g, '.');
      setNestedValue(result, path, value);
    }
    return result;
  }
}

function loadPropertiesFile(obj: Record<string, unknown>, path: string) {

}

function setNestedValue(obj: Record<string, unknown>, path: string, value: unknown): void {
  const parts = path.split('.');
  let current: any = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    if (!(parts[i] in current) || typeof current[parts[i]] !== 'object') {
      current[parts[i]] = {};
    }
    current = current[parts[i]];
  }
  current[parts[parts.length - 1]] = value;
}

function deepMerge(target: Record<string, unknown>, source: Record<string, unknown>): Record<string, unknown> {
  const result = { ...target };
  for (const [key, value] of Object.entries(source)) {
    if (value && typeof value === 'object' && !Array.isArray(value) && result[key] && typeof result[key] === 'object' && !Array.isArray(result[key])) {
      result[key] = deepMerge(result[key] as Record<string, unknown>, value as Record<string, unknown>);
    } else {
      result[key] = value;
    }
  }
  return result;
}

function substituteEnvVars(obj: unknown): unknown {
  if (typeof obj === 'string') {
    return obj.replace(/\$\{([^}]+)\}/g, (_, varName) => process.env[varName] ?? '');
  }
  if (Array.isArray(obj)) {
    return obj.map(substituteEnvVars);
  }
  if (obj && typeof obj === 'object') {
    const result: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(obj)) {
      result[key] = substituteEnvVars(value);
    }
    return result;
  }
  return obj;
}
