// Interfaces
export type { IRequest, IBaseRequest, RequestResponse } from './interfaces/request.interface.js';
export { Request } from './interfaces/request.interface.js';
export type { ICommand, ICommandBase } from './interfaces/command.interface.js';
export { Command } from './interfaces/command.interface.js';
export type { IQuery } from './interfaces/query.interface.js';
export { Query } from './interfaces/query.interface.js';
export type { IRequestHandler, ICommandHandler, IQueryHandler, RequestHandlerConstructor } from './interfaces/request-handler.interface.js';
export type { INotification, INotificationHandler, NotificationHandlerConstructor } from './interfaces/notification.interface.js';
export { Notification, PublishStrategy } from './interfaces/notification.interface.js';
export type { IPipelineBehavior, IGenericPipelineBehavior, RequestHandlerDelegate, PipelineBehaviorConstructor } from './interfaces/pipeline-behavior.interface.js';
export type { IMediator, ISender, IPublisher, MediatorOptions } from './interfaces/mediator.interface.js';

// Mediator
export { Mediator, NoHandlerFoundError } from './mediator/mediator.js';
export { HandlerRegistry } from './mediator/handler-registry.js';

// Behaviors
export { LoggingBehavior } from './behaviors/logging.behavior.js';
export { PerformanceBehavior, type PerformanceOptions } from './behaviors/performance.behavior.js';
export { ValidationBehavior, type ValidationBehaviorOptions } from './behaviors/validation.behavior.js';

// Re-export everything from validation for backward compatibility
export {
  AbstractValidator,
  RuleBuilder,
  ValidationException,
  ValidatorRegistry,
  type IValidator,
  type ValidatorConstructor,
  type ValidationFailure,
  type PropertyValidator,
  type ValidationRule,
} from '@dotpress/validation';

// Plugin
export { MediatRPlugin, mediatr, MediatRToken, HandlerRegistryToken, type MediatRPluginOptions } from './plugin/mediatr.plugin.js';
