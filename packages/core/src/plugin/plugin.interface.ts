import type { IServiceCollection } from '../di/interfaces/service-collection.interface.js';
import type { IServiceProvider } from '../di/interfaces/service-provider.interface.js';
import type { IHttpAdapter } from '../http/interfaces/http-adapter.interface.js';
import type { IConfiguration } from '../configuration/configuration.interface.js';
import type { ILogger } from '../logging/logger.interface.js';

export interface PluginRegistrationContext {
  readonly services: IServiceCollection;
  readonly configuration: IConfiguration;
  readonly logger: ILogger;
}

export interface PluginBuildContext {
  readonly services: IServiceProvider;
  readonly configuration: IConfiguration;
  readonly adapter: IHttpAdapter;
  readonly logger: ILogger;
}

export interface PluginStartContext {
  readonly services: IServiceProvider;
  readonly adapter: IHttpAdapter;
  readonly logger: ILogger;
}

export interface IDotpressPlugin {
  readonly name: string;
  readonly version: string;
  readonly dependencies?: string[];

  onRegister(context: PluginRegistrationContext): void | Promise<void>;
  onBuild?(context: PluginBuildContext): void | Promise<void>;
  onStart?(context: PluginStartContext): void | Promise<void>;
  onStop?(): void | Promise<void>;
}
