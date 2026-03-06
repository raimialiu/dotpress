import type { IDotpressPlugin, PluginRegistrationContext, PluginBuildContext } from '@dotpress/core';
import { HandlerRegistry } from '../mediator/handler-registry.js';
import { Mediator } from '../mediator/mediator.js';
import { LoggingBehavior } from '../behaviors/logging.behavior.js';
import { PerformanceBehavior, type PerformanceOptions } from '../behaviors/performance.behavior.js';
import type { IRequest } from '../interfaces/request.interface.js';
import type { IRequestHandler, RequestHandlerConstructor } from '../interfaces/request-handler.interface.js';
import type { INotification, INotificationHandler, NotificationHandlerConstructor } from '../interfaces/notification.interface.js';
import type { PipelineBehaviorConstructor } from '../interfaces/pipeline-behavior.interface.js';
import type { MediatorOptions } from '../interfaces/mediator.interface.js';

export const MediatRToken = 'IMediator';
export const HandlerRegistryToken = 'HandlerRegistry';

export interface MediatRPluginOptions {
  mediatorOptions?: MediatorOptions;
  behaviors?: {
    logging?: boolean;
    validation?: boolean;
    performance?: boolean | PerformanceOptions;
  };
  handlers?: Array<{
    requestType: new (...args: any[]) => any;
    handlerType: RequestHandlerConstructor<any, any>;
  }>;
  notificationHandlers?: Array<{
    notificationType: new (...args: any[]) => any;
    handlerType: NotificationHandlerConstructor<any>;
  }>;
  pipelineBehaviors?: Array<PipelineBehaviorConstructor<any, any>>;
}

export class MediatRPlugin implements IDotpressPlugin {
  readonly name = '@dotpress/mediatr';
  readonly version = '0.1.0';

  private registry = new HandlerRegistry();

  constructor(private readonly options: MediatRPluginOptions = {}) {}

  onRegister(context: PluginRegistrationContext): void {
    // Register handlers
    if (this.options.handlers) {
      for (const { requestType, handlerType } of this.options.handlers) {
        this.registry.registerRequestHandler(requestType, handlerType);
      }
    }

    // Register notification handlers
    if (this.options.notificationHandlers) {
      for (const { notificationType, handlerType } of this.options.notificationHandlers) {
        this.registry.registerNotificationHandler(notificationType, handlerType);
      }
    }

    // Register built-in behaviors
    if (this.options.behaviors?.performance) {
      const perfOpts = typeof this.options.behaviors.performance === 'object'
        ? this.options.behaviors.performance
        : undefined;
      this.registry.registerPipelineBehaviorInstance(new PerformanceBehavior(perfOpts));
    }

    if (this.options.behaviors?.logging) {
      this.registry.registerPipelineBehaviorInstance(new LoggingBehavior());
    }

    // Register custom pipeline behaviors
    if (this.options.pipelineBehaviors) {
      for (const behavior of this.options.pipelineBehaviors) {
        this.registry.registerPipelineBehavior(behavior);
      }
    }

    // Register in DI
    const registry = this.registry;
    const mediatorOptions = this.options.mediatorOptions;

    context.services.addSingleton(HandlerRegistryToken, () => registry);
    context.services.addSingleton(MediatRToken, (provider) => {
      registry.setServiceProvider(provider);
      return new Mediator(registry, mediatorOptions);
    });
  }
}

export function mediatr(options?: MediatRPluginOptions): MediatRPlugin {
  return new MediatRPlugin(options);
}
