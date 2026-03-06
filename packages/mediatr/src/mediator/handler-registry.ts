import type { IRequest } from '../interfaces/request.interface.js';
import type { IRequestHandler, RequestHandlerConstructor } from '../interfaces/request-handler.interface.js';
import type { INotification, INotificationHandler, NotificationHandlerConstructor } from '../interfaces/notification.interface.js';
import type { IPipelineBehavior, PipelineBehaviorConstructor, IGenericPipelineBehavior } from '../interfaces/pipeline-behavior.interface.js';
import type { IServiceProvider } from '@dotpress/core';

export class HandlerRegistry {
  private requestHandlers = new Map<string, RequestHandlerConstructor<any, any>>();
  private notificationHandlers = new Map<string, NotificationHandlerConstructor<any>[]>();
  private pipelineBehaviorCtors: Array<PipelineBehaviorConstructor<any, any> | (new (...args: any[]) => IGenericPipelineBehavior)> = [];
  private handlerInstances = new Map<string, IRequestHandler<any, any>>();
  private behaviorInstances: IPipelineBehavior<any, any>[] = [];

  constructor(private serviceProvider?: IServiceProvider) {}

  registerRequestHandler<TRequest extends IRequest<TResponse>, TResponse>(
    requestType: new (...args: any[]) => TRequest,
    handlerType: RequestHandlerConstructor<TRequest, TResponse>,
  ): void {
    this.requestHandlers.set(requestType.name, handlerType);
  }

  registerNotificationHandler<TNotification extends INotification>(
    notificationType: new (...args: any[]) => TNotification,
    handlerType: NotificationHandlerConstructor<TNotification>,
  ): void {
    const key = notificationType.name;
    const handlers = this.notificationHandlers.get(key) ?? [];
    handlers.push(handlerType);
    this.notificationHandlers.set(key, handlers);
  }

  registerPipelineBehavior(
    behaviorType: PipelineBehaviorConstructor<any, any> | (new (...args: any[]) => IGenericPipelineBehavior),
  ): void {
    this.pipelineBehaviorCtors.push(behaviorType);
  }

  registerPipelineBehaviorInstance(instance: IPipelineBehavior<any, any>): void {
    this.behaviorInstances.push(instance);
  }

  getRequestHandler<TRequest extends IRequest<TResponse>, TResponse>(
    request: TRequest,
  ): IRequestHandler<TRequest, TResponse> | undefined {
    const key = request.constructor.name;

    if (this.handlerInstances.has(key)) {
      return this.handlerInstances.get(key);
    }

    const HandlerType = this.requestHandlers.get(key);
    if (!HandlerType) return undefined;

    let handler: IRequestHandler<TRequest, TResponse>;
    if (this.serviceProvider) {
      const svc = this.serviceProvider.getService<IRequestHandler<TRequest, TResponse>>(HandlerType.name);
      handler = svc ?? new HandlerType();
    } else {
      handler = new HandlerType();
    }

    this.handlerInstances.set(key, handler);
    return handler;
  }

  getNotificationHandlers<TNotification extends INotification>(
    notification: TNotification,
  ): INotificationHandler<TNotification>[] {
    const key = notification.constructor.name;
    const handlerTypes = this.notificationHandlers.get(key) ?? [];

    return handlerTypes.map((HandlerType) => {
      if (this.serviceProvider) {
        const svc = this.serviceProvider.getService<INotificationHandler<TNotification>>(HandlerType.name);
        if (svc) return svc;
      }
      return new HandlerType();
    });
  }

  getPipelineBehaviors<TRequest extends IRequest<TResponse>, TResponse>(): IPipelineBehavior<TRequest, TResponse>[] {
    if (this.pipelineBehaviorCtors.length > 0) {
      const newInstances = this.pipelineBehaviorCtors.map((BehaviorType) => {
        if (this.serviceProvider) {
          try {
            return this.serviceProvider.getRequiredService<IPipelineBehavior<any, any>>(BehaviorType.name);
          } catch {
            return new BehaviorType() as IPipelineBehavior<any, any>;
          }
        }
        return new BehaviorType() as IPipelineBehavior<any, any>;
      });
      this.behaviorInstances.push(...newInstances);
      this.pipelineBehaviorCtors = [];
    }
    return this.behaviorInstances as IPipelineBehavior<TRequest, TResponse>[];
  }

  setServiceProvider(serviceProvider: IServiceProvider): void {
    this.serviceProvider = serviceProvider;
    this.handlerInstances.clear();
    this.behaviorInstances = [];
  }

  hasRequestHandler(requestType: new (...args: any[]) => any): boolean {
    return this.requestHandlers.has(requestType.name);
  }

  clear(): void {
    this.requestHandlers.clear();
    this.notificationHandlers.clear();
    this.pipelineBehaviorCtors = [];
    this.handlerInstances.clear();
    this.behaviorInstances = [];
  }
}
