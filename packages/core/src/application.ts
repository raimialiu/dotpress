import 'reflect-metadata';
import type { IServiceProvider } from './di/interfaces/service-provider.interface.js';
import type { IHttpAdapter, HttpHandler } from './http/interfaces/http-adapter.interface.js';
import type { ILogger } from './logging/logger.interface.js';
import type { IConfiguration } from './configuration/configuration.interface.js';
import type { PluginManager } from './plugin/plugin-manager.js';
import type { IActionResult } from './mvc/action-result.js';
import { HttpContext } from './http/http-context.js';
import { RouteTable } from './routing/route-table.js';
import { DotpressApplicationBuilder } from './application-builder.js';
import { HttpMethod } from './http/http-methods.js';
import { ControllerRegistry } from './mvc/controller-registry.js';
import { ControllerBase } from './mvc/controller-base.js';
import { resolveParameters, createInstanceWithDI } from './mvc/parameter-binding.js';
import { FilterPipeline } from './filters/filter-pipeline.js';
import { getFilterMetadata } from './filters/filter.decorators.js';
import { ROUTE_METADATA } from './constants/symbols.js';
import type { RouteDefinition } from './decorators/route.decorators.js';

export class DotpressApplication {
  private readonly routeTable: RouteTable;
  private running = false;

  constructor(
    private readonly _services: IServiceProvider,
    private readonly adapter: IHttpAdapter,
    private readonly pluginManager: PluginManager,
    private readonly logger: ILogger,
    private readonly configuration: IConfiguration,
  ) {
    this.routeTable = new RouteTable();
  }

  static createBuilder(): DotpressApplicationBuilder {
    return DotpressApplicationBuilder.create();
  }

  get services(): IServiceProvider {
    return this._services;
  }

  mapGet(path: string, handler: HttpHandler): this {
    return this.mapRoute(HttpMethod.GET, path, handler);
  }

  mapPost(path: string, handler: HttpHandler): this {
    return this.mapRoute(HttpMethod.POST, path, handler);
  }

  mapPut(path: string, handler: HttpHandler): this {
    return this.mapRoute(HttpMethod.PUT, path, handler);
  }

  mapDelete(path: string, handler: HttpHandler): this {
    return this.mapRoute(HttpMethod.DELETE, path, handler);
  }

  mapPatch(path: string, handler: HttpHandler): this {
    return this.mapRoute(HttpMethod.PATCH, path, handler);
  }

  mapControllers(): this {
    const controllers = ControllerRegistry.getAll();

    for (const controllerClass of controllers) {
      const metadata = ControllerRegistry.getMetadata(controllerClass);
      if (!metadata) continue;

      const routes: RouteDefinition[] =
        Reflect.getOwnMetadata(ROUTE_METADATA, controllerClass) ?? [];

      for (const route of routes) {
        const fullPath = this.joinPaths(metadata.path, route.path);
        this.logger.info(`Mapped ${route.method} ${fullPath} → ${controllerClass.name}.${route.handlerName}`);

        this.adapter.route(route.method, fullPath, async (ctx) => {
          // Create request scope
          const scope = this._services.createScope();
          try {
            const scopedProvider = scope.serviceProvider;
            const scopedCtx = new HttpContext(ctx.request, ctx.response, scopedProvider);

            // Create controller instance with DI
            const controller = createInstanceWithDI(controllerClass, scopedCtx);
            if (controller instanceof ControllerBase) {
              controller.setHttpContext(scopedCtx);
            }

            const method = (controller as any)[route.handlerName];
            if (!method) {
              throw new Error(`Method '${route.handlerName}' not found on ${controllerClass.name}`);
            }

            // Resolve parameters
            const args = resolveParameters(
              controller,
              route.handlerName,
              method,
              scopedCtx,
            );

            // Get filters
            const filters = getFilterMetadata(controllerClass, route.handlerName);

            // Execute filter pipeline + action
            const executingContext = {
              httpContext: scopedCtx,
              controller,
              actionName: route.handlerName,
              actionArguments: args.reduce<Record<string, unknown>>((acc, val, i) => {
                acc[String(i)] = val;
                return acc;
              }, {}),
            };

            const executedContext = await FilterPipeline.execute(
              filters,
              scopedProvider,
              executingContext,
              async () => method.apply(controller, args),
            );

            // Handle result
            const result = executedContext.result;
            if (result && !ctx.response.sent) {
              if (typeof result === 'object' && 'execute' in result && typeof result.execute === 'function') {
                (result as IActionResult).execute(ctx.response);
              } else if (result !== undefined) {
                ctx.response.json(result);
              }
            }

            // Handle unhandled exceptions
            if (executedContext.exception && !executedContext.exceptionHandled) {
              throw executedContext.exception;
            }
          } catch (err: any) {
            this.logger.error(`Error in ${controllerClass.name}.${route.handlerName}: ${err.message}`);
            if (!ctx.response.sent) {
              ctx.response.status(500).json({ error: 'Internal Server Error' });
            }
          } finally {
            scope.dispose();
          }
        });
      }
    }

    return this;
  }

  private joinPaths(...parts: string[]): string {
    return '/' + parts
      .map((p) => p.replace(/^\/|\/$/g, ''))
      .filter(Boolean)
      .join('/');
  }

  private mapRoute(method: string, path: string, handler: HttpHandler): this {
    this.routeTable.add({ method, path, handler });
    this.adapter.route(method, path, async (ctx) => {
      try {
        await handler(ctx);
      } catch (err: any) {
        this.logger.error(`Unhandled error in ${method} ${path}: ${err.message}`);
        if (!ctx.response.sent) {
          ctx.response.status(500).json({ error: 'Internal Server Error' });
        }
      }
    });
    return this;
  }

  async run(port?: number, host?: string): Promise<void> {
    const listenPort = port ?? 3000;
    const listenHost = host ?? '0.0.0.0';

    // Plugin start phase
    await this.pluginManager.start({
      services: this._services,
      adapter: this.adapter,
      logger: this.logger,
    });

    await this.adapter.listen(listenPort, listenHost);
    this.running = true;
    this.logger.info(`Server listening on http://${listenHost}:${listenPort}`);
  }

  async stop(): Promise<void> {
    if (!this.running) return;
    await this.pluginManager.stop();
    await this.adapter.close();
    this.running = false;
    this.logger.info('Server stopped');
  }
}
