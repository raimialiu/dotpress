export interface INotification {
  readonly _notificationMarker?: never;
}

export abstract class Notification implements INotification {
  readonly _notificationMarker?: never;
}

export interface INotificationHandler<TNotification extends INotification> {
  handle(notification: TNotification): Promise<void>;
}

export type NotificationHandlerConstructor<TNotification extends INotification> =
  new (...args: any[]) => INotificationHandler<TNotification>;

export enum PublishStrategy {
  Parallel = 'Parallel',
  Sequential = 'Sequential',
  FireAndForget = 'FireAndForget',
  StopOnFirstError = 'StopOnFirstError',
}
