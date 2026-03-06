// Application
export { DotpressApplication } from './application.js';
export { DotpressApplicationBuilder } from './application-builder.js';

// DI
export { ServiceCollection } from './di/service-collection.js';
export { ServiceProvider } from './di/service-provider.js';
export { ServiceScope } from './di/service-scope.js';
export { ServiceLifetime } from './di/service-lifetime.js';
export { InjectionToken } from './di/injection-token.js';
export type { IServiceCollection } from './di/interfaces/service-collection.interface.js';
export type { IServiceProvider } from './di/interfaces/service-provider.interface.js';
export type { IServiceScope } from './di/interfaces/service-scope.interface.js';
export type { ServiceDescriptor, ServiceKey, ServiceImplementation } from './di/interfaces/service-descriptor.interface.js';

// HTTP
export { HttpContext } from './http/http-context.js';
export { HttpMethod } from './http/http-methods.js';
export type { IHttpAdapter, HttpHandler, MiddlewareHandler, RouteOptions } from './http/interfaces/http-adapter.interface.js';
export type { IHttpContext } from './http/interfaces/http-context.interface.js';
export type { IHttpRequest } from './http/interfaces/http-request.interface.js';
export type { IHttpResponse } from './http/interfaces/http-response.interface.js';

// Routing
export { Router } from './routing/router.js';
export { RouteTable } from './routing/route-table.js';
export type { RouteMetadata } from './routing/route-metadata.interface.js';
export type { RouteMatch } from './routing/router.js';

// Middleware
export { MiddlewarePipeline } from './middleware/middleware-pipeline.js';
export type { IMiddleware, MiddlewareFunction } from './middleware/middleware.interface.js';

// Decorators
export { Controller, type ControllerOptions, type ControllerMetadata } from './decorators/controller.decorator.js';
export { Get, Post, Put, Delete, Patch, type RouteDefinition } from './decorators/route.decorators.js';
export { Injectable } from './decorators/injectable.decorator.js';
export { Inject } from './decorators/inject.decorator.js';
export {
  FromBody,
  FromRoute,
  FromQuery,
  FromHeader,
  FromServices,
  type ParameterBinding,
  type BindingSource,
} from './decorators/binding.decorators.js';

// MVC
export { ControllerBase } from './mvc/controller-base.js';
export { ControllerRegistry } from './mvc/controller-registry.js';
export {
  type IActionResult,
  ActionResult,
  OkResult,
  CreatedResult,
  NoContentResult,
  BadRequestResult,
  UnauthorizedResult,
  ForbiddenResult,
  NotFoundResult,
  ConflictResult,
  UnprocessableEntityResult,
  InternalServerErrorResult,
  StatusCodeResult,
} from './mvc/action-result.js';
export { resolveParameters, createInstanceWithDI } from './mvc/parameter-binding.js';

// Filters
export type {
  IActionFilter,
  IAsyncActionFilter,
  ActionExecutingContext,
  ActionExecutedContext,
} from './filters/interfaces/action-filter.interface.js';
export { FilterPipeline } from './filters/filter-pipeline.js';
export {
  UseFilter,
  SkipFilter,
  createFilterDecorator,
  getFilterMetadata,
  FilterOrder,
  type FilterMetadata,
} from './filters/filter.decorators.js';
export { ValidateModelFilter } from './filters/builtin/validate-model.filter.js';
export { LoggingFilter } from './filters/builtin/logging.filter.js';

// Plugin
export { PluginManager } from './plugin/plugin-manager.js';
export type {
  IDotpressPlugin,
  PluginRegistrationContext,
  PluginBuildContext,
  PluginStartContext,
} from './plugin/plugin.interface.js';

// Configuration
export type { IConfiguration } from './configuration/configuration.interface.js';
export { ConfigurationBuilder, type IConfigurationBuilder } from './configuration/configuration-builder.js';
export { Configuration } from './configuration/configuration-loader.js';
export { Options, type IOptions } from './configuration/options.js';

// Errors
export { ErrorOr } from './errors/error-or.js';
export { AppError, ErrorType } from './errors/app-error.js';

// Logging
export { ConsoleLogger } from './logging/console-logger.js';
export { LogLevel, type ILogger } from './logging/logger.interface.js';

// Constants
export {
  CONTROLLER_METADATA,
  ROUTE_METADATA,
  PARAM_METADATA,
  INJECTABLE_METADATA,
  INJECT_METADATA,
  FILTER_METADATA,
  SKIP_FILTER_METADATA,
} from './constants/symbols.js';
