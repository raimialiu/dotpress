import type { IRequest } from '../interfaces/request.interface.js';
import type { IMediator, MediatorOptions } from '../interfaces/mediator.interface.js';
import { type INotification, PublishStrategy } from '../interfaces/notification.interface.js';
import type { RequestHandlerDelegate } from '../interfaces/pipeline-behavior.interface.js';
import type { HandlerRegistry } from './handler-registry.js';

export class NoHandlerFoundError extends Error {
  constructor(requestType: string) {
    super(`No handler found for request: ${requestType}`);
    this.name = 'NoHandlerFoundError';
  }
}

export class Mediator implements IMediator {
  private options: Required<MediatorOptions>;

  constructor(
    private registry: HandlerRegistry,
    options?: MediatorOptions,
  ) {
    this.options = {
      defaultPublishStrategy: options?.defaultPublishStrategy ?? PublishStrategy.Parallel,
      throwOnNoHandler: options?.throwOnNoHandler ?? true,
      throwOnNoNotificationHandlers: options?.throwOnNoNotificationHandlers ?? false,
    };
  }

  async send<TResponse>(request: IRequest<TResponse>): Promise<TResponse> {
    const handler = this.registry.getRequestHandler<IRequest<TResponse>, TResponse>(request);

    if (!handler) {
      if (this.options.throwOnNoHandler) {
        throw new NoHandlerFoundError(request.constructor.name);
      }
      return undefined as TResponse;
    }

    const behaviors = this.registry.getPipelineBehaviors<IRequest<TResponse>, TResponse>();
    const handlerDelegate: RequestHandlerDelegate<TResponse> = () => handler.handle(request);

    if (behaviors.length === 0) return handlerDelegate();

    const pipeline = behaviors.reduceRight<RequestHandlerDelegate<TResponse>>(
      (next, behavior) => () => behavior.handle(request, next),
      handlerDelegate,
    );

    return pipeline();
  }

  async publish(notification: INotification, strategy?: PublishStrategy): Promise<void> {
    const handlers = this.registry.getNotificationHandlers(notification);
    const publishStrategy = strategy ?? this.options.defaultPublishStrategy;

    if (handlers.length === 0) {
      if (this.options.throwOnNoNotificationHandlers) {
        throw new Error(`No handlers found for notification: ${notification.constructor.name}`);
      }
      return;
    }

    switch (publishStrategy) {
      case PublishStrategy.Parallel:
        await Promise.allSettled(handlers.map((h) => h.handle(notification)));
        break;
      case PublishStrategy.Sequential:
        for (const handler of handlers) await handler.handle(notification);
        break;
      case PublishStrategy.FireAndForget:
        for (const handler of handlers) handler.handle(notification).catch(() => {});
        break;
      case PublishStrategy.StopOnFirstError:
        for (const handler of handlers) await handler.handle(notification);
        break;
      default:
        await Promise.allSettled(handlers.map((h) => h.handle(notification)));
    }
  }

  getRegistry(): HandlerRegistry {
    return this.registry;
  }
}
