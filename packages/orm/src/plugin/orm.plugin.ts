import fs from 'node:fs';
import path from 'node:path';
import { DataSource, type DataSourceOptions, EntitySchema } from 'typeorm';
import type { IDotpressPlugin, PluginRegistrationContext, PluginBuildContext, PluginStartContext } from '@dotpress/core';
import { ModelBuilder } from '../builders/model.builder.js';
import { EntitySchemaFactory } from '../builders/entity-schema.factory.js';
import type { IEntityTypeConfiguration } from '../interfaces/entity-type-configuration.interface.js';
import type { DbContext } from '../db-context.js';

export const DataSourceToken = 'DataSource';
export const DbContextToken = 'DbContext';

export interface ConfigurationDirOptions {
  recursive?: boolean;
  filePattern?: RegExp;
  exclude?: string[];
}

export interface OrmPluginOptions {
  type: string;
  host?: string;
  port?: number;
  database?: string;
  username?: string;
  password?: string;
  synchronize?: boolean;
  logging?: boolean;
  poolSize?: number;
  configurations?: IEntityTypeConfiguration<any>[];
  entities?: (new (...args: any[]) => any)[];
  configurationDir?: string;
  configurationDirOptions?: ConfigurationDirOptions;
  dbContext?: new (dataSource: DataSource) => DbContext;
  dbContextToken?: string;
  dbContextLifetime?: 'scoped' | 'transient';
}

export class OrmPlugin implements IDotpressPlugin {
  readonly name = '@dotpress/orm';
  readonly version = '0.1.0';

  private dataSource?: DataSource;
  private modelBuilder = new ModelBuilder();
  private loadedConfigurations: IEntityTypeConfiguration<any>[] = [];

  constructor(private options: OrmPluginOptions) {}

  /**
   * Async factory that scans a directory for entity configurations before creating the plugin.
   */
  static async create(options: OrmPluginOptions): Promise<OrmPlugin> {
    const plugin = new OrmPlugin(options);

    if (options.configurationDir) {
      plugin.loadedConfigurations = await plugin.scanConfigurationDir(
        options.configurationDir,
        options.configurationDirOptions,
      );
    }

    return plugin;
  }

  onRegister(context: PluginRegistrationContext): void {
    // Apply inline configurations
    if (this.options.configurations) {
      for (const config of this.options.configurations) {
        this.modelBuilder.applyConfiguration(config);
      }
    }

    // Apply directory-scanned configurations
    for (const config of this.loadedConfigurations) {
      this.modelBuilder.applyConfiguration(config);
    }

    // Build entity schemas from fluent configs
    const schemas = this.modelBuilder.getConfigurations().map((config) =>
      EntitySchemaFactory.createSchema(config),
    );

    // Combine with explicit entity classes
    const allEntities: (EntitySchema<any> | (new (...args: any[]) => any))[] = [
      ...schemas,
      ...(this.options.entities || []),
    ];

    const dataSourceOptions: DataSourceOptions = {
      type: this.options.type as any,
      host: this.options.host,
      port: this.options.port,
      database: this.options.database,
      username: this.options.username,
      password: this.options.password,
      synchronize: this.options.synchronize ?? false,
      logging: this.options.logging ?? false,
      entities: allEntities,
      ...(this.options.poolSize ? { extra: { max: this.options.poolSize } } : {}),
    };

    this.dataSource = new DataSource(dataSourceOptions);

    // Register DataSource as singleton
    context.services.addSingleton(DataSourceToken, () => this.dataSource!);

    // Register DbContext if provided
    if (this.options.dbContext) {
      const token = this.options.dbContextToken || DbContextToken;
      const DbContextClass = this.options.dbContext;
      const lifetime = this.options.dbContextLifetime ?? 'transient';

      if (lifetime === 'scoped') {
        context.services.addScoped(token, () => new DbContextClass(this.dataSource!));
      } else {
        context.services.addTransient(token, () => new DbContextClass(this.dataSource!));
      }
    }
  }

  async onStart(context: PluginStartContext): Promise<void> {
    if (this.dataSource && !this.dataSource.isInitialized) {
      await this.dataSource.initialize();
      context.logger.info(`[ORM] DataSource initialized (${this.options.type})`);
    }
  }

  async onStop(): Promise<void> {
    if (this.dataSource?.isInitialized) {
      await this.dataSource.destroy();
    }
  }

  private async scanConfigurationDir(
    dir: string,
    options?: ConfigurationDirOptions,
  ): Promise<IEntityTypeConfiguration<any>[]> {
    const absoluteDir = path.resolve(dir);
    const recursive = options?.recursive ?? false;
    const filePattern = options?.filePattern ?? /\.(configuration|config)\.(ts|js)$/i;
    const exclude = (options?.exclude ?? ['ientitytypeconfiguration', 'index']).map((e) => e.toLowerCase());

    const files = this.collectFiles(absoluteDir, recursive, filePattern, exclude);
    const configurations: IEntityTypeConfiguration<any>[] = [];

    for (const filePath of files) {
      const mod = await import(filePath);

      for (const exportKey of Object.keys(mod)) {
        const exported = mod[exportKey];
        if (typeof exported === 'function' && this.isEntityTypeConfiguration(exported)) {
          const instance = new exported();
          configurations.push(instance);
        }
      }
    }

    return configurations;
  }

  private collectFiles(
    dir: string,
    recursive: boolean,
    filePattern: RegExp,
    exclude: string[],
  ): string[] {
    if (!fs.existsSync(dir)) return [];

    const results: string[] = [];
    const entries = fs.readdirSync(dir, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);

      if (entry.isDirectory() && recursive) {
        results.push(...this.collectFiles(fullPath, recursive, filePattern, exclude));
      } else if (entry.isFile() && filePattern.test(entry.name)) {
        const baseName = path.basename(entry.name, path.extname(entry.name)).toLowerCase();
        const baseWithoutExt = baseName.replace(/\.(configuration|config)$/i, '').toLowerCase();
        if (!exclude.includes(baseName) && !exclude.includes(baseWithoutExt)) {
          results.push(fullPath);
        }
      }
    }

    return results;
  }

  private isEntityTypeConfiguration(ctor: new (...args: any[]) => any): boolean {
    try {
      const proto = ctor.prototype;
      return typeof proto.configure === 'function' && typeof proto.objectClass === 'function';
    } catch {
      return false;
    }
  }
}

export function orm(options: OrmPluginOptions): OrmPlugin {
  return new OrmPlugin(options);
}
