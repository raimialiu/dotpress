import { ServiceCollection } from './di/service-collection.js';
import { ConfigurationBuilder, type IConfigurationBuilder } from './configuration/configuration-builder.js';
import { ConsoleLogger } from './logging/console-logger.js';
import { PluginManager } from './plugin/plugin-manager.js';
import type { IServiceCollection } from './di/interfaces/service-collection.interface.js';
import type { IHttpAdapter } from './http/interfaces/http-adapter.interface.js';
import type { IDotpressPlugin } from './plugin/plugin.interface.js';
import type { ILogger } from './logging/logger.interface.js';
import type { IConfiguration } from './configuration/configuration.interface.js';
import { DotpressApplication } from './application.js';

export class DotpressApplicationBuilder {
  private readonly _services: ServiceCollection;
  private readonly _configuration: ConfigurationBuilder;
  private readonly _logger: ILogger;
  private readonly _pluginManager: PluginManager;
  private _httpAdapter?: IHttpAdapter;

  private constructor() {
    this._services = new ServiceCollection();
    this._configuration = new ConfigurationBuilder();
    this._logger = new ConsoleLogger('Dotpress');
    this._pluginManager = new PluginManager(this._logger);
  }

  static create(): DotpressApplicationBuilder {
    return new DotpressApplicationBuilder();
  }

  get services(): IServiceCollection {
    return this._services;
  }

  get configuration(): IConfigurationBuilder {
    return this._configuration;
  }

  useHttpAdapter(adapter: IHttpAdapter): this {
    this._httpAdapter = adapter;
    return this;
  }

  use(plugin: IDotpressPlugin): this {
    this._pluginManager.add(plugin);
    return this;
  }

  async build(): Promise<DotpressApplication> {
    // Build configuration
    const config = this._configuration.build();

    // Register core services
    this._services.addSingleton<IConfiguration>('IConfiguration', () => config);
    this._services.addSingleton<ILogger>('ILogger', () => this._logger);

    // Register all plugins (onRegister phase)
    await this._pluginManager.register({
      services: this._services,
      configuration: config,
      logger: this._logger,
    });

    // Build service provider
    const serviceProvider = this._services.buildServiceProvider();

    // Resolve adapter: plugin might have registered one, or use provided one
    const adapter = this._httpAdapter ?? serviceProvider.getService<IHttpAdapter>('IHttpAdapter');
    if (!adapter) {
      throw new Error(
        'No HTTP adapter configured. Use builder.useHttpAdapter() or register an adapter plugin.',
      );
    }

    // Plugin build phase
    await this._pluginManager.build({
      services: serviceProvider,
      configuration: config,
      adapter,
      logger: this._logger,
    });

    // Allow adapter to receive the service provider for scope creation
    if ('setServiceProvider' in adapter && typeof (adapter as any).setServiceProvider === 'function') {
      (adapter as any).setServiceProvider(serviceProvider);
    }

    return new DotpressApplication(
      serviceProvider,
      adapter,
      this._pluginManager,
      this._logger,
      config,
    );
  }
}
