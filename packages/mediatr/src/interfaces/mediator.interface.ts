import type { IRequest } from './request.interface.js';
import type { INotification, PublishStrategy } from './notification.interface.js';

export interface ISender {
  send<TResponse>(request: IRequest<TResponse>): Promise<TResponse>;
}

export interface IPublisher {
  publish(notification: INotification, strategy?: PublishStrategy): Promise<void>;
}

export interface IMediator extends ISender, IPublisher {}

export interface MediatorOptions {
  defaultPublishStrategy?: PublishStrategy;
  throwOnNoHandler?: boolean;
  throwOnNoNotificationHandlers?: boolean;
}
