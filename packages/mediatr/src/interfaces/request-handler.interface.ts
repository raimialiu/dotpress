import type { IRequest } from './request.interface.js';

export interface IRequestHandler<TRequest extends IRequest<TResponse>, TResponse> {
  handle(request: TRequest): Promise<TResponse>;
}

export interface ICommandHandler<TRequest extends IRequest<TResponse>, TResponse> extends IRequestHandler<TRequest, TResponse> {}

export interface IQueryHandler<TRequest extends IRequest<TResponse>, TResponse> extends IRequestHandler<TRequest, TResponse> {}

export type RequestHandlerConstructor<TRequest extends IRequest<TResponse>, TResponse> =
  new (...args: any[]) => IRequestHandler<TRequest, TResponse>;
